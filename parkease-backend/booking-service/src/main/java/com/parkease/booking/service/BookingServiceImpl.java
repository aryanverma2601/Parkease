package com.parkease.booking.service;

import com.parkease.booking.entity.Booking;
import com.parkease.booking.repository.BookingRepository;
import com.parkease.common.messaging.NotificationEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingServiceImpl implements BookingService {

    private final BookingRepository repository;
    private final RestTemplate restTemplate;
    private final RabbitTemplate rabbitTemplate;

    @Value("${service.spot.url}")
    private String spotServiceUrl;

    @Value("${service.lot.url}")
    private String lotServiceUrl;

    @Value("${parkease.rabbitmq.notification-exchange:parkease.notifications}")
    private String notificationExchange;

    @Value("${parkease.rabbitmq.notification-routing-key:notification.created}")
    private String notificationRoutingKey;

    @Override
    @Transactional
    public Booking createBooking(Booking booking) {
        booking.setStatus(Booking.BookingStatus.RESERVED);
        booking.setCreatedAt(LocalDateTime.now());
        booking.setExpiryReminderSent(false);
        booking.setTotalAmount(computeFare(booking));

        // Reserve the spot
        try {
            restTemplate.put(spotServiceUrl + "/api/v1/spots/" + booking.getSpotId() + "/reserve", null);
            restTemplate.put(lotServiceUrl + "/api/v1/lots/" + booking.getLotId() + "/decrement", null);
        } catch (Exception e) {
            throw new RuntimeException("Failed to reserve spot: " + e.getMessage());
        }

        Booking saved = repository.save(booking);
        notifyDriver(saved, "BOOKING", "Booking confirmed",
                "Your booking #" + saved.getBookingId() + " is confirmed for spot " + saved.getSpotId() + ".");
        notifyManager(saved, "BOOKING", "New booking at your lot",
                "Booking #" + saved.getBookingId() + " has been made for spot " + saved.getSpotId() + ".");
        return saved;
    }

    @Override
    public Optional<Booking> getBookingById(Integer bookingId) {
        return repository.findByBookingId(bookingId).map(this::refreshFareIfNeeded);
    }

    @Override
    public List<Booking> getBookingsByUser(Integer userId) {
        return repository.findByUserId(userId).stream()
                .map(this::refreshFareIfNeeded)
                .toList();
    }

    @Override
    public List<Booking> getBookingsByLot(Integer lotId) {
        return repository.findByLotId(lotId).stream()
                .map(this::refreshFareIfNeeded)
                .toList();
    }

    @Override
    public List<Booking> getActiveBookings(Integer lotId) {
        return repository.findByLotId(lotId).stream()
                .filter(b -> b.getStatus() == Booking.BookingStatus.ACTIVE ||
                             b.getStatus() == Booking.BookingStatus.RESERVED)
                .map(this::refreshFareIfNeeded)
                .toList();
    }

    @Override
    @Transactional
    public void cancelBooking(Integer bookingId) {
        Booking booking = findOrThrow(bookingId);
        if (booking.getStatus() == Booking.BookingStatus.COMPLETED) {
            throw new RuntimeException("Cannot cancel a completed booking");
        }
        booking.setStatus(Booking.BookingStatus.CANCELLED);
        repository.save(booking);
        notifyDriver(booking, "SYSTEM", "Booking cancelled",
                "Booking #" + booking.getBookingId() + " has been cancelled.");

        // Release the spot
        try {
            restTemplate.put(spotServiceUrl + "/api/v1/spots/" + booking.getSpotId() + "/release", null);
            restTemplate.put(lotServiceUrl + "/api/v1/lots/" + booking.getLotId() + "/increment", null);
        } catch (Exception e) {
            log.error("Failed to release spot after cancellation: {}", e.getMessage());
        }
    }

    @Override
    @Transactional
    public Booking checkIn(Integer bookingId) {
        Booking booking = findOrThrow(bookingId);
        if (booking.getStatus() != Booking.BookingStatus.RESERVED) {
            throw new RuntimeException("Booking is not in RESERVED state");
        }
        booking.setStatus(Booking.BookingStatus.ACTIVE);
        booking.setCheckInTime(LocalDateTime.now());

        // Occupy spot
        try {
            restTemplate.put(spotServiceUrl + "/api/v1/spots/" + booking.getSpotId() + "/occupy", null);
        } catch (Exception e) {
            log.error("Failed to occupy spot: {}", e.getMessage());
        }

        Booking saved = repository.save(booking);
        notifyDriver(saved, "CHECKIN", "Check-in confirmed",
                "You checked in to booking #" + saved.getBookingId() + ".");
        return saved;
    }

    @Override
    @Transactional
    public Booking checkOut(Integer bookingId) {
        Booking booking = findOrThrow(bookingId);
        if (booking.getStatus() != Booking.BookingStatus.ACTIVE) {
            throw new RuntimeException("Booking is not ACTIVE");
        }
        booking.setStatus(Booking.BookingStatus.COMPLETED);
        booking.setCheckOutTime(LocalDateTime.now());
        booking.setTotalAmount(computeFare(booking));

        // Release spot
        try {
            restTemplate.put(spotServiceUrl + "/api/v1/spots/" + booking.getSpotId() + "/release", null);
            restTemplate.put(lotServiceUrl + "/api/v1/lots/" + booking.getLotId() + "/increment", null);
        } catch (Exception e) {
            log.error("Failed to release spot on checkout: {}", e.getMessage());
        }

        Booking saved = repository.save(booking);
        notifyDriver(saved, "CHECKOUT", "Checkout complete",
                "Booking #" + saved.getBookingId() + " is complete. Fare: INR "
                        + String.format("%.2f", saved.getTotalAmount()) + ".");
        if (saved.getCheckOutTime() != null && saved.getCheckOutTime().isBefore(saved.getEndTime())) {
            notifyManager(saved, "CHECKOUT", "Early checkout",
                    "Booking #" + saved.getBookingId() + " checked out before the reserved end time.");
        }
        return saved;
    }

    @Override
    @Transactional
    public Booking extendBooking(Integer bookingId, LocalDateTime newEndTime) {
        Booking booking = findOrThrow(bookingId);
        if (newEndTime.isBefore(booking.getEndTime())) {
            throw new RuntimeException("New end time must be after current end time");
        }
        booking.setEndTime(newEndTime);
        booking.setExpiryReminderSent(false);
        booking.setTotalAmount(computeFare(booking));
        Booking saved = repository.save(booking);
        notifyDriver(saved, "BOOKING", "Booking extended",
                "Booking #" + saved.getBookingId() + " has been extended.");
        notifyManager(saved, "BOOKING", "Extended stay",
                "Booking #" + saved.getBookingId() + " has been extended.");
        return saved;
    }

    @Override
    public double calculateAmount(Integer bookingId) {
        Booking booking = findOrThrow(bookingId);
        return computeFare(booking);
    }

    @Override
    public List<Booking> getBookingHistory(Integer userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::refreshFareIfNeeded)
                .toList();
    }

    @Override
    public List<Booking> getAllBookings() {
        return repository.findAll().stream()
                .map(this::refreshFareIfNeeded)
                .toList();
    }

    // Auto-cancel expired pre-bookings every 5 minutes
    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void cancelExpiredBookings() {
        LocalDateTime graceCutoff = LocalDateTime.now().minusMinutes(30);
        List<Booking> expired = repository.findByStatusAndEndTimeBefore(
                Booking.BookingStatus.RESERVED, graceCutoff);

        for (Booking b : expired) {
            b.setStatus(Booking.BookingStatus.CANCELLED);
            repository.save(b);
            notifyDriver(b, "EXPIRY", "Booking expired",
                    "Booking #" + b.getBookingId() + " was cancelled because check-in was missed within the grace period.");
            try {
                restTemplate.put(spotServiceUrl + "/api/v1/spots/" + b.getSpotId() + "/release", null);
                restTemplate.put(lotServiceUrl + "/api/v1/lots/" + b.getLotId() + "/increment", null);
            } catch (Exception e) {
                log.error("Error releasing spot for expired booking {}: {}", b.getBookingId(), e.getMessage());
            }
            log.info("Auto-cancelled expired booking: {}", b.getBookingId());
        }
    }

    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void sendExpiryReminders() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime reminderWindow = now.plusMinutes(15);
        List<Booking> active = repository.findByStatusAndEndTimeBetween(
                Booking.BookingStatus.ACTIVE, now, reminderWindow);
        List<Booking> reserved = repository.findByStatusAndEndTimeBetween(
                Booking.BookingStatus.RESERVED, now, reminderWindow);

        for (Booking booking : active) {
            sendExpiryReminderIfNeeded(booking);
        }
        for (Booking booking : reserved) {
            sendExpiryReminderIfNeeded(booking);
        }
    }

    private double computeFare(Booking booking) {
        LocalDateTime from = booking.getStartTime();
        LocalDateTime to = booking.getEndTime();

        if (booking.getBookingType() == Booking.BookingType.WALK_IN) {
            from = booking.getCheckInTime() != null ? booking.getCheckInTime() : booking.getStartTime();
            if (booking.getCheckOutTime() != null) {
                to = booking.getCheckOutTime();
            } else if (booking.getCheckInTime() != null && booking.getStatus() == Booking.BookingStatus.ACTIVE) {
                to = LocalDateTime.now();
            }
        } else {
            LocalDateTime actualEnd = booking.getCheckOutTime();
            if (actualEnd == null && booking.getStatus() == Booking.BookingStatus.ACTIVE) {
                actualEnd = LocalDateTime.now();
            }
            if (actualEnd != null && actualEnd.isAfter(to)) {
                to = actualEnd;
            }
        }

        double hours = Math.max(1.0, Duration.between(from, to).toMinutes() / 60.0);
        double pricePerHour = getSpotPricePerHour(booking.getSpotId());
        return Math.round(hours * pricePerHour * 100.0) / 100.0;
    }

    private double getSpotPricePerHour(Integer spotId) {
        try {
            Map<?, ?> spot = restTemplate.getForObject(spotServiceUrl + "/api/v1/spots/" + spotId, Map.class);
            if (spot != null && spot.get("pricePerHour") instanceof Number price) {
                return price.doubleValue();
            }
        } catch (Exception e) {
            log.warn("Using fallback price for spot {} because spot service lookup failed: {}", spotId, e.getMessage());
        }
        return 50.0;
    }

    private void sendExpiryReminderIfNeeded(Booking booking) {
        if (Boolean.TRUE.equals(booking.getExpiryReminderSent())) {
            return;
        }
        notifyDriver(booking, "EXPIRY", "Booking ending soon",
                "Booking #" + booking.getBookingId() + " ends within 15 minutes.");
        booking.setExpiryReminderSent(true);
        repository.save(booking);
    }

    private void notifyDriver(Booking booking, String type, String title, String message) {
        sendNotification(booking.getUserId(), type, title, message, booking.getBookingId(), "BOOKING");
    }

    private void notifyManager(Booking booking, String type, String title, String message) {
        Integer managerId = getLotManagerId(booking.getLotId());
        if (managerId != null) {
            sendNotification(managerId, type, title, message, booking.getBookingId(), "BOOKING");
        }
    }

    private Integer getLotManagerId(Integer lotId) {
        try {
            Map<?, ?> lot = restTemplate.getForObject(lotServiceUrl + "/api/v1/lots/" + lotId, Map.class);
            if (lot != null && lot.get("managerId") instanceof Number managerId) {
                return managerId.intValue();
            }
        } catch (Exception e) {
            log.warn("Could not resolve manager for lot {}: {}", lotId, e.getMessage());
        }
        return null;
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
        } catch (Exception e) {
            log.warn("Could not publish notification '{}' to recipient {}: {}", title, recipientId, e.getMessage());
        }
    }

    private Booking refreshFareIfNeeded(Booking booking) {
        if (booking.getStatus() == Booking.BookingStatus.CANCELLED) {
            return booking;
        }
        double recalculated = computeFare(booking);
        if (booking.getTotalAmount() == null || Math.abs(booking.getTotalAmount() - recalculated) >= 0.01) {
            booking.setTotalAmount(recalculated);
            return repository.save(booking);
        }
        return booking;
    }

    private Booking findOrThrow(Integer bookingId) {
        return repository.findByBookingId(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found: " + bookingId));
    }
}
