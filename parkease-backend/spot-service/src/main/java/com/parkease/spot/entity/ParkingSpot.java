package com.parkease.spot.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "parking_spots")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParkingSpot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer spotId;

    @Column(nullable = false)
    private Integer lotId;

    @Column(nullable = false)
    private String spotNumber;

    private Integer floor;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SpotType spotType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VehicleType vehicleType;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private SpotStatus status = SpotStatus.AVAILABLE;

    @Builder.Default
    @JsonProperty("isHandicapped")
    private boolean isHandicapped = false;

    @Builder.Default
    @JsonProperty("isEVCharging")
    private boolean isEVCharging = false;

    @Column(nullable = false)
    private Double pricePerHour;

    public enum SpotType {
        COMPACT, STANDARD, LARGE, MOTORBIKE, EV
    }

    public enum VehicleType {
        TWO_WHEELER, FOUR_WHEELER, HEAVY
    }

    public enum SpotStatus {
        AVAILABLE, RESERVED, OCCUPIED
    }
}
