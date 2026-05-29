package com.parkease.booking.resource;

import com.parkease.booking.entity.Booking;
import com.parkease.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/bookings")
@RequiredArgsConstructor
public class BookingResource {

    private final BookingService service;

    @PostMapping
    public ResponseEntity<?> createBooking(@RequestBody Booking booking) {
        try {
            return ResponseEntity.ok(service.createBooking(booking));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Integer id) {
        return service.getBookingById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Booking>> getByUser(@PathVariable Integer userId) {
        return ResponseEntity.ok(service.getBookingsByUser(userId));
    }

    @GetMapping("/lot/{lotId}")
    public ResponseEntity<List<Booking>> getByLot(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getBookingsByLot(lotId));
    }

    @GetMapping("/lot/{lotId}/active")
    public ResponseEntity<List<Booking>> getActive(@PathVariable Integer lotId) {
        return ResponseEntity.ok(service.getActiveBookings(lotId));
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<List<Booking>> getHistory(@PathVariable Integer userId) {
        return ResponseEntity.ok(service.getBookingHistory(userId));
    }

    @GetMapping
    public ResponseEntity<List<Booking>> getAll() {
        return ResponseEntity.ok(service.getAllBookings());
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(@PathVariable Integer id) {
        try {
            service.cancelBooking(id);
            return ResponseEntity.ok(Map.of("message", "Booking cancelled"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/checkin")
    public ResponseEntity<?> checkIn(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(service.checkIn(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/checkout")
    public ResponseEntity<?> checkOut(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(service.checkOut(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/extend")
    public ResponseEntity<?> extend(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        try {
            LocalDateTime newEnd = LocalDateTime.parse(body.get("newEndTime"));
            return ResponseEntity.ok(service.extendBooking(id, newEnd));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/amount")
    public ResponseEntity<?> calculateAmount(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(Map.of("amount", service.calculateAmount(id)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
