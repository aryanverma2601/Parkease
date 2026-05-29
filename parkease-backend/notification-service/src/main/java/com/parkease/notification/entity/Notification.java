package com.parkease.notification.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer notificationId;

    @Column(nullable = false)
    private Integer recipientId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NotificationType type;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Channel channel = Channel.APP;

    private Integer relatedId;
    private String relatedType;

    @Builder.Default
    @JsonProperty("isRead")
    private boolean isRead = false;

    @Builder.Default
    private LocalDateTime sentAt = LocalDateTime.now();

    public enum NotificationType {
        BOOKING, CHECKIN, EXPIRY, CHECKOUT, PAYMENT, PROMO, SYSTEM
    }

    public enum Channel {
        APP, EMAIL, SMS
    }
}
