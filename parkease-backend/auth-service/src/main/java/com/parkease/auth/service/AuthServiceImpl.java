package com.parkease.auth.service;

import com.parkease.auth.config.JwtUtil;
import com.parkease.auth.entity.User;
import com.parkease.auth.exception.BusinessException;
import com.parkease.auth.exception.ResourceNotFoundException;
import com.parkease.auth.repository.UserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final JavaMailSender mailSender;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${spring.mail.username:}")
    private String mailFrom;

    public AuthServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil,
                           ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.mailSender = mailSenderProvider.getIfAvailable();
    }

    @Override
    @Transactional
    public User register(User user) {
        if (StringUtils.hasText(user.getEmail())) {
            user.setEmail(user.getEmail().trim().toLowerCase(Locale.ROOT));
        }
        Optional<User> existing = userRepository.findByEmail(user.getEmail());
        if (existing.isPresent() && !existing.get().isEmailVerified()) {
            refreshVerificationOtp(existing.get());
            throw new BusinessException("Email already registered but not verified. We sent a new OTP.");
        }
        if (existing.isPresent()) {
            throw new BusinessException("Email already registered: " + user.getEmail());
        }
        String rawPassword = StringUtils.hasText(user.getPasswordHash())
                ? user.getPasswordHash()
                : user.getPassword();
        if (!StringUtils.hasText(rawPassword)) {
            throw new BusinessException("Password is required");
        }
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setPassword(null);
        user.setRole(User.Role.DRIVER);
        user.setEmailVerified(false);
        setVerificationOtp(user);
        User saved = userRepository.save(user);
        sendVerificationOtpEmail(saved);
        return saved;
    }

    @Override
    public String login(String email, String password) {
        String normalizedEmail = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        if (!user.isActive()) {
            throw new BusinessException("Account is deactivated. Please contact support.");
        }
        if (!user.isEmailVerified()) {
            throw new BusinessException("Please verify your email before signing in.");
        }
        if (!StringUtils.hasText(user.getPasswordHash()) || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }
        return jwtUtil.generateToken(user.getUserId(), user.getEmail(), user.getRole().name());
    }

    @Override
    public void logout(String token) {
        // Stateless JWT - client discards token. Could add to blacklist with Redis.
    }

    @Override
    public boolean validateToken(String token) {
        return jwtUtil.isTokenValid(token);
    }

    @Override
    public String refreshToken(String token) {
        if (!jwtUtil.isTokenValid(token)) {
            throw new RuntimeException("Invalid token");
        }
        String email = jwtUtil.extractEmail(token);
        User user = getUserByEmail(email);
        return jwtUtil.generateToken(user.getUserId(), user.getEmail(), user.getRole().name());
    }

    @Override
    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found: " + email));
    }

    @Override
    public User getUserById(Integer id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    @Transactional
    public User updateProfile(Integer id, User updatedUser) {
        User existing = getUserById(id);
        if (updatedUser.getFullName() != null) existing.setFullName(updatedUser.getFullName());
        if (updatedUser.getPhone() != null) existing.setPhone(updatedUser.getPhone());
        if (updatedUser.getProfilePicUrl() != null) existing.setProfilePicUrl(updatedUser.getProfilePicUrl());
        if (updatedUser.getVehiclePlate() != null) existing.setVehiclePlate(updatedUser.getVehiclePlate());
        return userRepository.save(existing);
    }

    @Override
    @Transactional
    public User updateRole(Integer id, User.Role role) {
        if (role == null) {
            throw new BusinessException("Role is required");
        }
        User existing = getUserById(id);
        existing.setRole(role);
        return userRepository.save(existing);
    }

    @Override
    @Transactional
    public void changePassword(Integer id, String oldPassword, String newPassword) {
        User user = getUserById(id);
        if (!passwordEncoder.matches(oldPassword, user.getPasswordHash())) {
            throw new RuntimeException("Old password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void deactivateAccount(Integer id) {
        User user = getUserById(id);
        user.setActive(false);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void verifyEmail(String token) {
        if (!StringUtils.hasText(token)) {
            throw new BusinessException("Verification token is required");
        }
        User user = userRepository.findByEmailVerificationToken(token)
                .orElseThrow(() -> new BusinessException("Invalid or expired verification link"));
        user.setEmailVerified(true);
        user.setEmailVerificationToken(null);
        user.setEmailVerificationOtp(null);
        user.setEmailVerificationOtpExpiresAt(null);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void verifyEmailOtp(String email, String otp) {
        if (!StringUtils.hasText(email)) {
            throw new BusinessException("Email is required");
        }
        if (!StringUtils.hasText(otp)) {
            throw new BusinessException("OTP is required");
        }
        User user = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        if (user.isEmailVerified()) {
            throw new BusinessException("Email is already verified");
        }
        if (!otp.trim().equals(user.getEmailVerificationOtp())) {
            throw new BusinessException("Invalid OTP");
        }
        if (user.getEmailVerificationOtpExpiresAt() == null
                || user.getEmailVerificationOtpExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BusinessException("OTP expired. Please resend OTP.");
        }

        user.setEmailVerified(true);
        user.setEmailVerificationToken(null);
        user.setEmailVerificationOtp(null);
        user.setEmailVerificationOtpExpiresAt(null);
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void resendVerificationEmail(String email) {
        String normalizedEmail = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        if (user.isEmailVerified()) {
            throw new BusinessException("Email is already verified");
        }
        refreshVerificationOtp(user);
    }

    @Override
    @Transactional
    public User registerOrLoginOAuth(
            String provider,
            String providerId,
            String email,
            String fullName,
            String profilePicUrl
    ) {
        if (!StringUtils.hasText(provider)) {
            throw new BusinessException("OAuth provider is required");
        }
        if (!StringUtils.hasText(providerId)) {
            throw new BusinessException("OAuth provider id is required");
        }
        if (!StringUtils.hasText(email)) {
            throw new BusinessException("OAuth provider did not return a verified email address");
        }

        String normalizedProvider = provider.toLowerCase(Locale.ROOT);
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        return userRepository.findByOauthProviderAndOauthProviderId(normalizedProvider, providerId)
                .map(user -> updateOAuthUser(user, normalizedProvider, providerId, normalizedEmail, fullName, profilePicUrl))
                .orElseGet(() -> userRepository.findByEmail(normalizedEmail)
                        .map(user -> updateOAuthUser(user, normalizedProvider, providerId, normalizedEmail, fullName, profilePicUrl))
                        .orElseGet(() -> createOAuthUser(normalizedProvider, providerId, normalizedEmail, fullName, profilePicUrl)));
    }

    @Override
    public Integer extractUserIdFromToken(String token) {
        return jwtUtil.extractUserId(token);
    }

    @Override
    public String extractEmailFromToken(String token) {
        return jwtUtil.extractEmail(token);
    }

    private User createOAuthUser(
            String provider,
            String providerId,
            String email,
            String fullName,
            String profilePicUrl
    ) {
        User user = User.builder()
                .email(email)
                .fullName(defaultFullName(fullName, email))
                .role(User.Role.DRIVER)
                .passwordHash(generatedPasswordHash())
                .oauthProvider(provider)
                .oauthProviderId(providerId)
                .profilePicUrl(profilePicUrl)
                .isActive(true)
                .isEmailVerified(true)
                .build();
        return userRepository.save(user);
    }

    private User updateOAuthUser(
            User user,
            String provider,
            String providerId,
            String email,
            String fullName,
            String profilePicUrl
    ) {
        if (!user.isActive()) {
            throw new BusinessException("Account is deactivated. Please contact support.");
        }
        user.setOauthProvider(provider);
        user.setOauthProviderId(providerId);
        user.setEmailVerified(true);
        user.setEmailVerificationToken(null);
        user.setEmailVerificationOtp(null);
        user.setEmailVerificationOtpExpiresAt(null);
        if (!StringUtils.hasText(user.getPasswordHash())) {
            setGeneratedPassword(user);
        }
        if (!StringUtils.hasText(user.getFullName()) || StringUtils.hasText(fullName)) {
            user.setFullName(defaultFullName(fullName, email));
        }
        if (StringUtils.hasText(profilePicUrl)) {
            user.setProfilePicUrl(profilePicUrl);
        }
        return userRepository.save(user);
    }

    private void setGeneratedPassword(User user) {
        user.setPasswordHash(generatedPasswordHash());
    }

    private String generatedPasswordHash() {
        return passwordEncoder.encode("oauth-" + UUID.randomUUID());
    }

    private void refreshVerificationOtp(User user) {
        setVerificationOtp(user);
        User saved = userRepository.save(user);
        sendVerificationOtpEmail(saved);
    }

    private void setVerificationOtp(User user) {
        user.setEmailVerificationToken(UUID.randomUUID().toString());
        user.setEmailVerificationOtp(String.format("%06d", secureRandom.nextInt(1_000_000)));
        user.setEmailVerificationOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
    }

    private void sendVerificationOtpEmail(User user) {
        String otp = user.getEmailVerificationOtp();
        if (mailSender == null || !StringUtils.hasText(mailFrom)) {
            System.out.println("ParkEase email verification OTP for " + user.getEmail() + ": " + otp);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(user.getEmail());
            message.setSubject("Verify your ParkEase email");
            message.setText("Hi " + user.getFullName() + ",\n\n"
                    + "Your ParkEase verification OTP is: " + otp + "\n\n"
                    + "This OTP expires in 10 minutes.\n\n"
                    + "If you did not create this account, you can ignore this email.");
            mailSender.send(message);
        } catch (Exception e) {
            System.out.println("Could not send verification email. OTP for "
                    + user.getEmail() + ": " + otp);
        }
    }

    private String defaultFullName(String fullName, String email) {
        if (StringUtils.hasText(fullName)) {
            return fullName;
        }
        int atIndex = email.indexOf('@');
        return atIndex > 0 ? email.substring(0, atIndex) : email;
    }
}
