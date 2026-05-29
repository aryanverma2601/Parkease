package com.parkease.auth.service;

import com.parkease.auth.entity.User;
import java.util.List;

public interface AuthService {
    User register(User user);
    String login(String email, String password);
    void logout(String token);
    boolean validateToken(String token);
    String refreshToken(String token);
    User getUserByEmail(String email);
    User getUserById(Integer id);
    List<User> getAllUsers();
    User updateProfile(Integer id, User updatedUser);
    User updateRole(Integer id, User.Role role);
    void changePassword(Integer id, String oldPassword, String newPassword);
    void deactivateAccount(Integer id);
    void verifyEmail(String token);
    void verifyEmailOtp(String email, String otp);
    void resendVerificationEmail(String email);
    User registerOrLoginOAuth(String provider, String providerId, String email, String fullName, String profilePicUrl);
    Integer extractUserIdFromToken(String token);
    String extractEmailFromToken(String token);
}
