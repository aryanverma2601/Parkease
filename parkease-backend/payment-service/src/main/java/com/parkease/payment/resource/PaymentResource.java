package com.parkease.payment.resource;

import com.parkease.payment.entity.Payment;
import com.parkease.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentResource {

    private final PaymentService service;

    @PostMapping
    public ResponseEntity<?> process(@RequestBody Payment payment) {
        try {
            return ResponseEntity.ok(service.processPayment(payment));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/gateway/order")
    public ResponseEntity<?> createGatewayOrder(@RequestBody Payment payment) {
        try {
            return ResponseEntity.ok(service.createGatewayOrder(payment));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/gateway/verify")
    public ResponseEntity<?> verifyGatewayPayment(@RequestBody Map<String, String> payload) {
        try {
            return ResponseEntity.ok(service.verifyGatewayPayment(payload));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/gateway/config")
    public ResponseEntity<?> gatewayConfig() {
        return ResponseEntity.ok(Map.of("keyId", service.getGatewayKeyId()));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<?> getByBooking(@PathVariable Integer bookingId) {
        return service.getByBooking(bookingId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Payment>> getByUser(@PathVariable Integer userId) {
        return ResponseEntity.ok(service.getByUser(userId));
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<List<Payment>> getHistory(@PathVariable Integer userId) {
        return ResponseEntity.ok(service.getTransactionHistory(userId));
    }

    @GetMapping
    public ResponseEntity<List<Payment>> getAll() {
        return ResponseEntity.ok(service.getAllPayments());
    }

    @PostMapping("/{id}/refund")
    public ResponseEntity<?> refund(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(service.refundPayment(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/status")
    public ResponseEntity<?> getStatus(@PathVariable Integer id) {
        return ResponseEntity.ok(Map.of("status", service.getPaymentStatus(id)));
    }

    @GetMapping("/{id}/receipt")
    public ResponseEntity<?> getReceipt(@PathVariable Integer id) {
        return ResponseEntity.ok(Map.of("receipt", service.generateReceipt(id)));
    }

    @GetMapping(value = "/{id}/receipt.pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> getReceiptPdf(@PathVariable Integer id) {
        byte[] pdf = service.generateReceiptPdf(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=parkease-receipt-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/revenue/{lotId}")
    public ResponseEntity<?> getRevenue(@PathVariable Integer lotId) {
        return ResponseEntity.ok(Map.of("totalRevenue", service.getTotalRevenue(lotId)));
    }
}
