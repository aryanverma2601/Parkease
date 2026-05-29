package com.parkease.analytics.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "occupancy_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OccupancyLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer logId;

    @Column(nullable = false)
    private Integer lotId;

    private Integer spotId;

    @Column(nullable = false)
    private LocalDateTime timestamp;

    private Double occupancyRate;
    private Integer availableSpots;
    private Integer totalSpots;
    private String vehicleType;
}
