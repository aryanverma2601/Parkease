package com.parkease.auth.entity;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer userId;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    private String passwordHash;

    @Transient
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private String vehiclePlate;

    @Column(nullable = false)
    @Builder.Default
    @JsonProperty("isActive")
    private boolean isActive = true;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    private String profilePicUrl;

    private String oauthProvider;
    private String oauthProviderId;

    @Column(nullable = false)
    @Builder.Default
    @JsonProperty("isEmailVerified")
    private boolean isEmailVerified = false;

    private String emailVerificationToken;
    private String emailVerificationOtp;
    private LocalDateTime emailVerificationOtpExpiresAt;

    public enum Role {
        DRIVER, MANAGER, ADMIN
    }
}
