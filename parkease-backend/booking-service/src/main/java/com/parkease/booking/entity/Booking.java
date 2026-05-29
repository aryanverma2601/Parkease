package com.parkease.booking.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer bookingId;

    @Column(nullable = false)
    private Integer userId;

    @Column(nullable = false)
    private Integer lotId;

    @Column(nullable = false)
    private Integer spotId;

    private String vehiclePlate;
    private String vehicleType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingType bookingType;

    @Column(nullable = false)
    private LocalDateTime startTime;

    @Column(nullable = false)
    private LocalDateTime endTime;

    private LocalDateTime checkInTime;
    private LocalDateTime checkOutTime;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private BookingStatus status = BookingStatus.RESERVED;

    private Double totalAmount;

    @Builder.Default
    private Boolean expiryReminderSent = false;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum BookingType {
        PRE_BOOKING, WALK_IN
    }

    public enum BookingStatus {
        RESERVED, ACTIVE, COMPLETED, CANCELLED
    }
}
