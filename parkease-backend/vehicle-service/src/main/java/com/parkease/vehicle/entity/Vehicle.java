package com.parkease.vehicle.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "vehicles")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer vehicleId;

    @Column(nullable = false)
    private Integer ownerId;

    @Column(nullable = false)
    private String licensePlate;

    private String make;
    private String model;
    private String color;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VehicleType vehicleType;

    @Builder.Default
    @JsonProperty("isEV")
    private boolean isEV = false;

    @Builder.Default
    private LocalDate registeredAt = LocalDate.now();

    @Builder.Default
    @JsonProperty("isActive")
    private boolean isActive = true;

    public enum VehicleType {
        TWO_WHEELER, FOUR_WHEELER, HEAVY
    }
}
