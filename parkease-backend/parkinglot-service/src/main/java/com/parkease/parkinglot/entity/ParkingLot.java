package com.parkease.parkinglot.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalTime;

@Entity
@Table(name = "parking_lots")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParkingLot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer lotId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String city;

    private Double latitude;
    private Double longitude;

    @Column(nullable = false)
    private Integer totalSpots;

    private Integer availableSpots;

    @Column(nullable = false)
    private Integer managerId;

    @Builder.Default
    @JsonProperty("isOpen")
    private boolean isOpen = true;

    @Builder.Default
    @JsonProperty("isApproved")
    private boolean isApproved = false;

    private LocalTime openTime;
    private LocalTime closeTime;

    private String imageUrl;

    private String description;
}
