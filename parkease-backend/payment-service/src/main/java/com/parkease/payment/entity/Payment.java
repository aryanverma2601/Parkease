package com.parkease.payment.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer paymentId;

    @Column(nullable = false)
    private Integer bookingId;

    @Column(nullable = false)
    private Integer userId;

    @Column(nullable = false)
    private Double amount;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMode mode;

    private String transactionId;

    private String gatewayProvider;
    private String gatewayOrderId;
    private String gatewayPaymentId;
    private String gatewaySignature;

    @Builder.Default
    private String currency = "INR";

    @Builder.Default
    private LocalDateTime paidAt = LocalDateTime.now();

    private LocalDateTime refundedAt;

    private String description;

    public enum PaymentStatus {
        PENDING, PAID, REFUNDED, FAILED
    }

    public enum PaymentMode {
        CARD, UPI, WALLET, CASH
    }
}
