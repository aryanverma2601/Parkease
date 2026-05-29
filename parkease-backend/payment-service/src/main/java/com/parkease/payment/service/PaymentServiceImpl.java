package com.parkease.payment.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.parkease.common.messaging.NotificationEvent;
import com.parkease.payment.entity.Payment;
import com.parkease.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository repository;
    private final ObjectMapper objectMapper;
    private final RabbitTemplate rabbitTemplate;

    @Value("${razorpay.key.id:}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret:}")
    private String razorpayKeySecret;

    @Value("${service.booking.url:http://localhost:8084}")
    private String bookingServiceUrl;

    @Value("${parkease.rabbitmq.notification-exchange:parkease.notifications}")
    private String notificationExchange;

    @Value("${parkease.rabbitmq.notification-routing-key:notification.created}")
    private String notificationRoutingKey;

    @Override
    @Transactional
    public Payment processPayment(Payment payment) {
        rejectOpenPayment(payment.getBookingId(), null);
        resolveBookingAmount(payment.getBookingId()).ifPresent(payment::setAmount);
        payment.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        payment.setGatewayProvider(payment.getMode() == Payment.PaymentMode.CASH ? "CASH" : "MANUAL");
        payment.setStatus(Payment.PaymentStatus.PAID);
        payment.setPaidAt(LocalDateTime.now());
        Payment saved = repository.save(payment);
        notifyPaymentReceipt(saved);
        return saved;
    }

    @Override
    @Transactional
    public Map<String, Object> createGatewayOrder(Payment payment) {
        if (!isRazorpayConfigured()) {
            throw new RuntimeException("Razorpay is not configured. Add real RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET values.");
        }
        rejectOpenPayment(payment.getBookingId(), null);
        resolveBookingAmount(payment.getBookingId()).ifPresent(payment::setAmount);
        if (payment.getAmount() == null || payment.getAmount() <= 0) {
            throw new RuntimeException("Payment amount must be greater than zero");
        }

        String currency = valueOrDash(payment.getCurrency()).equals("-") ? "INR" : payment.getCurrency();
        int amountInPaise = (int) Math.round(payment.getAmount() * 100);

        Map<String, Object> orderRequest = new LinkedHashMap<>();
        orderRequest.put("amount", amountInPaise);
        orderRequest.put("currency", currency);
        orderRequest.put("receipt", "booking_" + payment.getBookingId() + "_" + System.currentTimeMillis());
        orderRequest.put("payment_capture", 1);

        Map<String, Object> notes = new LinkedHashMap<>();
        notes.put("bookingId", String.valueOf(payment.getBookingId()));
        notes.put("userId", String.valueOf(payment.getUserId()));
        orderRequest.put("notes", notes);

        try {
            String auth = Base64.getEncoder().encodeToString(
                    (razorpayKeyId + ":" + razorpayKeySecret).getBytes(StandardCharsets.UTF_8)
            );
            HttpRequest request = HttpRequest.newBuilder(URI.create("https://api.razorpay.com/v1/orders"))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(orderRequest)))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient().send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new RuntimeException("Razorpay order creation failed: " + response.body());
            }

            Map<String, Object> order = objectMapper.readValue(
                    response.body(),
                    new TypeReference<Map<String, Object>>() {}
            );
            String orderId = String.valueOf(order.get("id"));

            payment.setStatus(Payment.PaymentStatus.PENDING);
            payment.setPaidAt(null);
            payment.setCurrency(currency);
            payment.setGatewayProvider("RAZORPAY");
            payment.setGatewayOrderId(orderId);
            payment.setTransactionId(null);
            Payment saved = repository.save(payment);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("keyId", razorpayKeyId);
            result.put("localPaymentId", saved.getPaymentId());
            result.put("orderId", orderId);
            result.put("amount", amountInPaise);
            result.put("currency", currency);
            result.put("name", "ParkEase");
            result.put("description", payment.getDescription());
            return result;
        } catch (Exception e) {
            throw new RuntimeException(e.getMessage());
        }
    }

    @Override
    @Transactional
    public Payment verifyGatewayPayment(Map<String, String> payload) {
        String localPaymentId = payload.get("localPaymentId");
        String orderId = payload.get("razorpay_order_id");
        String gatewayPaymentId = payload.get("razorpay_payment_id");
        String signature = payload.get("razorpay_signature");

        if (isBlank(localPaymentId) || isBlank(orderId) || isBlank(gatewayPaymentId) || isBlank(signature)) {
            throw new RuntimeException("Missing Razorpay verification fields");
        }

        Payment payment = findOrThrow(Integer.valueOf(localPaymentId));
        if (!orderId.equals(payment.getGatewayOrderId())) {
            throw new RuntimeException("Razorpay order does not match this payment");
        }
        if (payment.getStatus() == Payment.PaymentStatus.PAID) {
            throw new RuntimeException("Payment is already verified");
        }
        if (payment.getStatus() != Payment.PaymentStatus.PENDING) {
            throw new RuntimeException("Payment is not pending verification");
        }
        rejectOpenPayment(payment.getBookingId(), payment.getPaymentId());

        String expectedSignature = hmacSha256(orderId + "|" + gatewayPaymentId, razorpayKeySecret);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8))) {
            payment.setStatus(Payment.PaymentStatus.FAILED);
            repository.save(payment);
            throw new RuntimeException("Razorpay signature verification failed");
        }

        payment.setGatewayPaymentId(gatewayPaymentId);
        payment.setGatewaySignature(signature);
        payment.setTransactionId(gatewayPaymentId);
        payment.setStatus(Payment.PaymentStatus.PAID);
        payment.setPaidAt(LocalDateTime.now());
        Payment saved = repository.save(payment);
        notifyPaymentReceipt(saved);
        return saved;
    }

    @Override
    public String getGatewayKeyId() {
        return razorpayKeyId;
    }

    @Override
    public Optional<Payment> getByBooking(Integer bookingId) {
        return findLatestByBookingId(bookingId).map(this::syncAmountFromBooking);
    }

    @Override
    public List<Payment> getByUser(Integer userId) {
        return repository.findByUserId(userId).stream()
                .map(this::syncAmountFromBooking)
                .toList();
    }

    @Override
    @Transactional
    public Payment refundPayment(Integer paymentId) {
        Payment payment = findOrThrow(paymentId);
        if (payment.getStatus() != Payment.PaymentStatus.PAID) {
            throw new RuntimeException("Payment is not in PAID state, cannot refund");
        }
        payment.setStatus(Payment.PaymentStatus.REFUNDED);
        payment.setRefundedAt(LocalDateTime.now());
        Payment saved = repository.save(payment);
        sendNotification(saved.getUserId(), "PAYMENT", "Payment refunded",
                "Payment #" + saved.getPaymentId() + " has been refunded.",
                saved.getPaymentId(), "PAYMENT");
        return saved;
    }

    @Override
    public String getPaymentStatus(Integer paymentId) {
        return findOrThrow(paymentId).getStatus().name();
    }

    @Override
    @Transactional
    public void updateStatus(Integer paymentId, String status) {
        Payment payment = findOrThrow(paymentId);
        payment.setStatus(Payment.PaymentStatus.valueOf(status.toUpperCase()));
        repository.save(payment);
    }

    @Override
    public String generateReceipt(Integer paymentId) {
        Payment p = syncAmountFromBooking(findOrThrow(paymentId));
        requirePaidPayment(p);
        return String.format("RECEIPT | PaymentId: %d | BookingId: %d | Amount: INR %.2f | Mode: %s | TxnId: %s | PaidAt: %s",
                p.getPaymentId(), p.getBookingId(), p.getAmount(), p.getMode(), p.getTransactionId(), p.getPaidAt());
    }

    @Override
    public byte[] generateReceiptPdf(Integer paymentId) {
        Payment p = syncAmountFromBooking(findOrThrow(paymentId));
        requirePaidPayment(p);
        return buildReceiptPdf(p);
    }

    @Override
    public Double getTotalRevenue(Integer lotId) {
        // This is a simplified revenue query; for full implementation use analytics-service
        return repository.findAll().stream()
                .filter(p -> p.getStatus() == Payment.PaymentStatus.PAID)
                .mapToDouble(Payment::getAmount)
                .sum();
    }

    @Override
    public List<Payment> getTransactionHistory(Integer userId) {
        return repository.findByUserId(userId).stream()
                .map(this::syncAmountFromBooking)
                .toList();
    }

    @Override
    public List<Payment> getAllPayments() {
        return repository.findAll().stream()
                .map(this::syncAmountFromBooking)
                .toList();
    }

    private Payment findOrThrow(Integer paymentId) {
        return repository.findById(paymentId)
                .orElseThrow(() -> new RuntimeException("Payment not found: " + paymentId));
    }

    private void rejectOpenPayment(Integer bookingId, Integer currentPaymentId) {
        repository.findAllByBookingId(bookingId).stream()
                .filter(p -> currentPaymentId == null || !currentPaymentId.equals(p.getPaymentId()))
                .filter(p -> p.getStatus() == Payment.PaymentStatus.PAID
                        || p.getStatus() == Payment.PaymentStatus.PENDING)
                .findAny()
                .ifPresent(payment -> {
                    if (payment.getStatus() == Payment.PaymentStatus.PAID) {
                        throw new RuntimeException("Booking is already paid");
                    }
                    throw new RuntimeException("Payment is already pending for this booking");
                });
    }

    private Optional<Payment> findLatestByBookingId(Integer bookingId) {
        return repository.findAllByBookingId(bookingId).stream()
                .max(Comparator.comparing(Payment::getPaymentId));
    }

    private Payment syncAmountFromBooking(Payment payment) {
        resolveBookingAmount(payment.getBookingId())
                .filter(amount -> payment.getAmount() == null || Math.abs(payment.getAmount() - amount) >= 0.01)
                .ifPresent(amount -> {
                    payment.setAmount(amount);
                    repository.save(payment);
                });
        return payment;
    }

    private Optional<Double> resolveBookingAmount(Integer bookingId) {
        if (bookingId == null) {
            return Optional.empty();
        }
        try {
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder(
                            URI.create(bookingServiceUrl + "/api/v1/bookings/" + bookingId))
                    .GET();
            HttpRequest request = withAuthorization(requestBuilder).build();
            HttpResponse<String> response = HttpClient.newHttpClient().send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return Optional.empty();
            }
            Map<String, Object> booking = objectMapper.readValue(
                    response.body(),
                    new TypeReference<Map<String, Object>>() {}
            );
            if (booking.get("totalAmount") instanceof Number amount && amount.doubleValue() > 0) {
                return Optional.of(amount.doubleValue());
            }
        } catch (Exception ignored) {
            return Optional.empty();
        }
        return Optional.empty();
    }

    private void notifyPaymentReceipt(Payment payment) {
        sendNotification(payment.getUserId(), "PAYMENT", "Payment receipt ready",
                "Payment of INR " + String.format("%.2f", payment.getAmount())
                        + " for booking #" + payment.getBookingId() + " was successful. Your PDF receipt is ready.",
                payment.getPaymentId(), "PAYMENT");
    }

    private void sendNotification(Integer recipientId, String type, String title, String message,
                                  Integer relatedId, String relatedType) {
        if (recipientId == null) {
            return;
        }
        try {
            NotificationEvent event = new NotificationEvent(
                    recipientId, type, title, message, "APP", relatedId, relatedType);
            rabbitTemplate.convertAndSend(notificationExchange, notificationRoutingKey, event);
        } catch (Exception ignored) {
            // Payment should not fail because notification publishing is unavailable.
        }
    }

    private boolean isRazorpayConfigured() {
        return !isBlank(razorpayKeyId)
                && !isBlank(razorpayKeySecret)
                && !"rzp_test_YOUR_KEY_ID".equals(razorpayKeyId)
                && !"YOUR_RAZORPAY_SECRET".equals(razorpayKeySecret);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private void requirePaidPayment(Payment payment) {
        if (payment.getStatus() != Payment.PaymentStatus.PAID) {
            throw new RuntimeException("Receipt is available only after successful payment");
        }
    }

    private String hmacSha256(String value, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder out = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                out.append(String.format("%02x", b));
            }
            return out.toString();
        } catch (Exception e) {
            throw new RuntimeException("Could not verify Razorpay signature");
        }
    }

    private String valueOrDash(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }

    private String formatDate(LocalDateTime value) {
        return value == null ? "-" : value.format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    private byte[] buildReceiptPdf(Payment p) {
        try {
            BufferedImage image = renderReceiptImage(p);
            ByteArrayOutputStream imageOut = new ByteArrayOutputStream();
            ImageIO.write(image, "jpg", imageOut);
            return buildImagePdf(imageOut.toByteArray());
        } catch (Exception e) {
            throw new RuntimeException("Could not generate receipt PDF");
        }
    }

    private BufferedImage renderReceiptImage(Payment p) {
        int width = 1190;
        int height = 1684;
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

        Color ink = new Color(28, 28, 28);
        Color muted = new Color(92, 92, 92);
        Color paper = new Color(255, 255, 255);
        Color page = new Color(247, 247, 244);
        Color soft = new Color(245, 245, 240);
        Color accent = new Color(232, 255, 74);
        Color line = new Color(222, 222, 214);

        g.setColor(page);
        g.fillRect(0, 0, width, height);
        g.setColor(paper);
        g.fillRoundRect(70, 60, 1050, 1540, 22, 22);

        Map<String, Object> booking = fetchBookingDetails(p.getBookingId()).orElse(Map.of());
        String amount = String.format("%.2f", p.getAmount());
        String description = valueOrDash(p.getDescription());
        String vehicleNumber = valueOrDash(asString(booking.get("vehiclePlate")));
        String vehicleType = valueOrDash(asString(booking.get("vehicleType")));
        String parkingLocation = "Lot #" + valueOrDash(asString(booking.get("lotId")));
        String parkingSlot = "Spot #" + valueOrDash(asString(booking.get("spotId")));
        String duration = parkingDuration(booking);

        g.setColor(accent);
        g.fillRoundRect(110, 118, 76, 76, 18, 18);
        g.setColor(ink);
        g.fillRoundRect(122, 106, 76, 76, 18, 18);
        g.setColor(accent);
        drawText(g, "P", 142, 162, 48, Font.BOLD, accent);
        drawText(g, "ParkEase", 225, 148, 48, Font.BOLD, ink);
        drawText(g, "Smart Parking Solutions", 228, 184, 24, Font.PLAIN, muted);
        drawRightText(g, "PAYMENT RECEIPT", 1060, 150, 36, Font.BOLD, ink);
        g.setColor(accent);
        g.fillRoundRect(924, 178, 136, 48, 24, 24);
        drawCenteredText(g, "PAID", 924, 178, 136, 48, 24, Font.BOLD, ink);
        g.setColor(ink);
        g.fillRect(110, 275, 970, 3);
        g.setColor(accent);
        g.fillRect(110, 282, 180, 7);

        drawSectionTitle(g, "RECEIPT DETAILS", 110, 365, ink, accent);
        int detailY = 425;
        detailY = drawKeyValue(g, "Receipt No.", "PE-" + p.getPaymentId(), 110, detailY, 220, ink, muted, line);
        detailY = drawKeyValue(g, "Booking ID", "#" + p.getBookingId(), 110, detailY, 220, ink, muted, line);
        detailY = drawKeyValue(g, "Transaction ID", valueOrDash(p.getTransactionId()), 110, detailY, 220, ink, muted, line);
        detailY = drawKeyValue(g, "Payment Method", String.valueOf(p.getMode()), 110, detailY, 220, ink, muted, line);
        detailY = drawKeyValue(g, "Date & Time", formatDisplayDate(p.getPaidAt()), 110, detailY, 220, ink, muted, line);
        drawKeyValue(g, "Status", "SUCCESS", 110, detailY, 220, ink, muted, line);

        g.setColor(soft);
        g.fillRoundRect(690, 350, 370, 335, 24, 24);
        drawCenteredText(g, "AMOUNT PAID", 690, 395, 370, 34, 25, Font.BOLD, ink);
        drawCenteredFitText(g, "INR " + amount, 710, 472, 330, 70, 56, 38, Font.BOLD, ink);
        g.setColor(accent);
        g.fillRoundRect(795, 568, 160, 8, 4, 4);
        drawCenteredText(g, "Currency", 690, 615, 370, 26, 22, Font.PLAIN, muted);
        drawCenteredText(g, valueOrDash(p.getCurrency()), 690, 652, 370, 32, 28, Font.BOLD, ink);

        drawPanel(g, 110, 735, 950, 120, soft);
        drawSectionTitle(g, "DESCRIPTION", 145, 790, ink, accent);
        g.setColor(paper);
        g.fillRoundRect(145, 815, 880, 32, 8, 8);
        drawText(g, truncate(description, 86), 165, 838, 21, Font.PLAIN, ink);

        drawPanel(g, 110, 910, 950, 300, soft);
        drawSectionTitle(g, "BOOKING DETAILS", 145, 970, ink, accent);
        int leftY = 1025;
        leftY = drawSimpleRow(g, "Parking Location", parkingLocation, 145, leftY, 220, 360, ink, muted, line);
        leftY = drawSimpleRow(g, "Vehicle Number", vehicleNumber, 145, leftY, 220, 360, ink, muted, line);
        leftY = drawSimpleRow(g, "Vehicle Type", vehicleType, 145, leftY, 220, 360, ink, muted, line);
        drawSimpleRow(g, "Parking Slot", parkingSlot, 145, leftY, 220, 360, ink, muted, line);

        int rightY = 1025;
        rightY = drawSimpleRow(g, "Duration", duration, 610, rightY, 165, 365, ink, muted, line);
        rightY = drawSimpleRow(g, "Amount Paid", "INR " + amount, 610, rightY, 165, 365, ink, muted, line);
        rightY = drawSimpleRow(g, "Tax", "INR 0.00", 610, rightY, 165, 365, ink, muted, line);
        g.setColor(ink);
        g.fillRect(610, rightY + 12, 365, 2);
        drawText(g, "Total", 610, rightY + 60, 27, Font.BOLD, ink);
        drawRightText(g, "INR " + amount, 975, rightY + 60, 27, Font.BOLD, ink);

        g.setColor(new Color(28, 28, 28));
        g.fillRoundRect(110, 1275, 950, 92, 22, 22);
        g.setColor(ink);
        g.fillOval(145, 1299, 48, 48);
        g.setColor(accent);
        g.fillOval(145, 1299, 48, 48);
        drawCenteredText(g, "OK", 145, 1299, 48, 48, 18, Font.BOLD, ink);
        drawText(g, "Thank you for using ParkEase!", 215, 1317, 28, Font.BOLD, paper);
        drawText(g, "We appreciate your trust and look forward to serving you again.", 215, 1349, 21, Font.PLAIN, new Color(218, 218, 210));

        g.setColor(ink);
        g.fillRect(70, 1450, 1050, 70);
        drawText(g, "www.parkease.com", 140, 1494, 22, Font.PLAIN, accent);
        drawText(g, "support@parkease.com", 430, 1494, 22, Font.PLAIN, accent);
        drawText(g, "+91 98765 43210", 780, 1494, 22, Font.PLAIN, accent);
        drawCenteredText(g, "This is a computer generated receipt and does not require a signature.",
                70, 1545, 1050, 36, 20, Font.PLAIN, muted);

        g.dispose();
        return image;
    }

    private byte[] buildImagePdf(byte[] imageBytes) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        write(out, "%PDF-1.4\n");

        offsets.add(out.size());
        write(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
        offsets.add(out.size());
        write(out, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
        offsets.add(out.size());
        write(out, "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
        offsets.add(out.size());
        write(out, "4 0 obj\n<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + imageBytes.length + " >>\nstream\n");
        out.writeBytes(imageBytes);
        write(out, "\nendstream\nendobj\n");
        String content = "q\n595 0 0 842 0 0 cm\n/Im1 Do\nQ\n";
        byte[] contentBytes = content.getBytes(StandardCharsets.US_ASCII);
        offsets.add(out.size());
        write(out, "5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
        out.writeBytes(contentBytes);
        write(out, "endstream\nendobj\n");

        int xref = out.size();
        write(out, "xref\n0 6\n0000000000 65535 f \n");
        for (Integer offset : offsets) {
            write(out, String.format("%010d 00000 n \n", offset));
        }
        write(out, "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
        return out.toByteArray();
    }

    private void drawPanel(Graphics2D g, int x, int y, int width, int height, Color fill) {
        g.setColor(fill);
        g.fillRoundRect(x, y, width, height, 18, 18);
    }

    private void drawSectionTitle(Graphics2D g, String text, int x, int y, Color ink, Color accent) {
        drawText(g, text, x, y, 28, Font.BOLD, ink);
        g.setColor(accent);
        g.fillRoundRect(x, y + 12, 92, 6, 3, 3);
    }

    private int drawKeyValue(Graphics2D g, String label, String value, int x, int y, int labelWidth,
                             Color ink, Color muted, Color line) {
        drawText(g, label, x, y, 23, Font.BOLD, ink);
        drawText(g, ":", x + labelWidth, y, 23, Font.BOLD, muted);
        drawText(g, truncate(value, 28), x + labelWidth + 34, y, 23, Font.PLAIN, ink);
        g.setColor(line);
        g.fillRect(x, y + 14, Math.max(300, labelWidth + 260), 2);
        return y + 52;
    }

    private int drawSimpleRow(Graphics2D g, String label, String value, int x, int y, int labelWidth, int lineWidth,
                              Color ink, Color muted, Color line) {
        drawText(g, label, x, y, 21, Font.BOLD, ink);
        drawText(g, truncate(value, 24), x + labelWidth, y, 21, Font.PLAIN, ink);
        g.setColor(line);
        g.fillRect(x, y + 14, lineWidth, 2);
        return y + 48;
    }

    private void drawText(Graphics2D g, String text, int x, int y, int size, int style, Color color) {
        g.setFont(new Font("SansSerif", style, size));
        g.setColor(color);
        g.drawString(text, x, y);
    }

    private void drawCenteredText(Graphics2D g, String text, int x, int y, int width, int height,
                                  int size, int style, Color color) {
        g.setFont(new Font("SansSerif", style, size));
        FontMetrics metrics = g.getFontMetrics();
        int textX = x + (width - metrics.stringWidth(text)) / 2;
        int textY = y + ((height - metrics.getHeight()) / 2) + metrics.getAscent();
        g.setColor(color);
        g.drawString(text, textX, textY);
    }

    private void drawCenteredFitText(Graphics2D g, String text, int x, int y, int width, int height,
                                     int maxSize, int minSize, int style, Color color) {
        int size = maxSize;
        Font font = new Font("SansSerif", style, size);
        g.setFont(font);
        FontMetrics metrics = g.getFontMetrics();
        while (metrics.stringWidth(text) > width && size > minSize) {
            size -= 2;
            font = new Font("SansSerif", style, size);
            g.setFont(font);
            metrics = g.getFontMetrics();
        }
        int textX = x + (width - metrics.stringWidth(text)) / 2;
        int textY = y + ((height - metrics.getHeight()) / 2) + metrics.getAscent();
        g.setColor(color);
        g.drawString(text, textX, textY);
    }

    private void drawRightText(Graphics2D g, String text, int rightX, int y, int size, int style, Color color) {
        g.setFont(new Font("SansSerif", style, size));
        FontMetrics metrics = g.getFontMetrics();
        g.setColor(color);
        g.drawString(text, rightX - metrics.stringWidth(text), y);
    }

    private void write(ByteArrayOutputStream out, String value) {
        out.writeBytes(value.getBytes(StandardCharsets.US_ASCII));
    }

    private String truncate(String value, int maxLength) {
        if (value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength - 3) + "...";
    }

    private Optional<Map<String, Object>> fetchBookingDetails(Integer bookingId) {
        if (bookingId == null) {
            return Optional.empty();
        }
        try {
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder(
                            URI.create(bookingServiceUrl + "/api/v1/bookings/" + bookingId))
                    .GET();
            HttpRequest request = withAuthorization(requestBuilder).build();
            HttpResponse<String> response = HttpClient.newHttpClient().send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return Optional.empty();
            }
            return Optional.of(objectMapper.readValue(
                    response.body(),
                    new TypeReference<Map<String, Object>>() {}
            ));
        } catch (Exception ignored) {
            return Optional.empty();
        }
    }

    private String asString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private String parkingDuration(Map<String, Object> booking) {
        try {
            LocalDateTime start = parseDate(asString(booking.get("checkInTime")))
                    .orElseGet(() -> parseDate(asString(booking.get("startTime"))).orElse(null));
            LocalDateTime end = parseDate(asString(booking.get("checkOutTime")))
                    .orElseGet(() -> parseDate(asString(booking.get("endTime"))).orElse(null));
            if (start == null || end == null || end.isBefore(start)) {
                return "-";
            }
            long minutes = Math.max(1, Duration.between(start, end).toMinutes());
            long hours = minutes / 60;
            long remainingMinutes = minutes % 60;
            if (hours == 0) {
                return remainingMinutes + " Minutes";
            }
            if (remainingMinutes == 0) {
                return hours + " Hours";
            }
            return hours + " Hours " + remainingMinutes + " Minutes";
        } catch (Exception e) {
            return "-";
        }
    }

    private Optional<LocalDateTime> parseDate(String value) {
        if (value == null || value.isBlank()) {
            return Optional.empty();
        }
        try {
            return Optional.of(LocalDateTime.parse(value));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private HttpRequest.Builder withAuthorization(HttpRequest.Builder requestBuilder) {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) {
            return requestBuilder;
        }
        String authHeader = attrs.getRequest().getHeader("Authorization");
        if (authHeader == null || authHeader.isBlank()) {
            return requestBuilder;
        }
        return requestBuilder.header("Authorization", authHeader);
    }

    private String formatDisplayDate(LocalDateTime value) {
        return value == null ? "-" : value.format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"));
    }
}
