package com.parkease.auth.service;

import com.parkease.auth.config.JwtUtil;
import com.parkease.auth.entity.User;
import com.parkease.auth.exception.BusinessException;
import com.parkease.auth.exception.ResourceNotFoundException;
import com.parkease.auth.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link AuthServiceImpl}.
 * Covers registration, login, password hashing, and exception paths.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AuthService Unit Tests")
class AuthServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtUtil jwtUtil;
    @Mock private ObjectProvider<JavaMailSender> mailSenderProvider;

    private AuthServiceImpl authService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        when(mailSenderProvider.getIfAvailable()).thenReturn(null);
        authService = new AuthServiceImpl(userRepository, passwordEncoder, jwtUtil, mailSenderProvider);

        sampleUser = User.builder()
                .userId(1)
                .fullName("Rahul Sharma")
                .email("rahul@example.com")
                .passwordHash("hashed_password")
                .role(User.Role.DRIVER)
                .isEmailVerified(true)
                .build();
        // Lombok's setter for `private boolean isActive` is `setActive()`
        sampleUser.setActive(true);
    }

    // ---------- register ----------

    @Test
    @DisplayName("register() should encode password and save user when email is new")
    void register_savesEncodedUser_whenEmailNew() {
        User input = User.builder()
                .fullName("New User")
                .email("new@example.com")
                .passwordHash("plain_password")
                .role(User.Role.DRIVER)
                .build();

        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("plain_password")).thenReturn("encoded_hash");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(input);

        assertEquals("encoded_hash", result.getPasswordHash(), "Password should be encoded");
        verify(passwordEncoder).encode("plain_password");
        verify(userRepository).save(input);
    }

    @Test
    @DisplayName("register() should also accept password field and store encoded passwordHash")
    void register_acceptsPasswordAlias() {
        User input = User.builder()
                .fullName("New User")
                .email("new@example.com")
                .password("plain_password")
                .role(User.Role.DRIVER)
                .build();

        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("plain_password")).thenReturn("encoded_hash");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(input);

        assertEquals("encoded_hash", result.getPasswordHash());
        assertNull(result.getPassword());
    }

    @Test
    @DisplayName("register() should reject requests without a password")
    void register_throws_whenPasswordMissing() {
        User input = User.builder()
                .fullName("New User")
                .email("new@example.com")
                .role(User.Role.DRIVER)
                .build();

        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> authService.register(input));
        assertEquals("Password is required", ex.getMessage());
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("register() should throw BusinessException when email is already registered")
    void register_throws_whenEmailExists() {
        User input = User.builder().email("dup@example.com").passwordHash("x").build();
        User existing = User.builder().email("dup@example.com").isEmailVerified(true).build();
        when(userRepository.findByEmail("dup@example.com")).thenReturn(Optional.of(existing));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> authService.register(input));
        assertTrue(ex.getMessage().contains("Email already registered"));
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("register() should default role to DRIVER when none provided")
    void register_defaultsRoleToDriver_whenNull() {
        User input = User.builder()
                .email("x@x.com").passwordHash("p").role(null).build();
        when(userRepository.findByEmail("x@x.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("enc");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.register(input);

        assertEquals(User.Role.DRIVER, result.getRole());
    }

    // ---------- login ----------

    @Test
    @DisplayName("login() should return JWT token on valid credentials")
    void login_returnsToken_onValidCredentials() {
        when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("correct", "hashed_password")).thenReturn(true);
        when(jwtUtil.generateToken(1, "rahul@example.com", "DRIVER")).thenReturn("mock.jwt.token");

        String token = authService.login("rahul@example.com", "correct");

        assertEquals("mock.jwt.token", token);
        verify(jwtUtil).generateToken(1, "rahul@example.com", "DRIVER");
    }

    @Test
    @DisplayName("login() should throw ResourceNotFoundException when email does not exist")
    void login_throws_whenUserMissing() {
        when(userRepository.findByEmail("ghost@example.com")).thenReturn(Optional.empty());

        ResourceNotFoundException ex = assertThrows(ResourceNotFoundException.class,
                () -> authService.login("ghost@example.com", "anything"));
        assertTrue(ex.getMessage().contains("ghost@example.com"));
    }

    @Test
    @DisplayName("login() should throw BadCredentialsException on wrong password")
    void login_throws_onWrongPassword() {
        when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("wrong", "hashed_password")).thenReturn(false);

        assertThrows(BadCredentialsException.class,
                () -> authService.login("rahul@example.com", "wrong"));
        verify(jwtUtil, never()).generateToken(any(), any(), any());
    }

    @Test
    @DisplayName("login() should throw BusinessException when account is deactivated")
    void login_throws_whenAccountDeactivated() {
        sampleUser.setActive(false);
        when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(sampleUser));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> authService.login("rahul@example.com", "any"));
        assertTrue(ex.getMessage().toLowerCase().contains("deactivated"));
    }

    // ---------- getUserById / getUserByEmail ----------

    @Test
    @DisplayName("getUserById() should return user when found")
    void getUserById_returnsUser() {
        when(userRepository.findById(1)).thenReturn(Optional.of(sampleUser));
        User result = authService.getUserById(1);
        assertEquals("Rahul Sharma", result.getFullName());
    }

    @Test
    @DisplayName("getUserById() should throw when user is missing")
    void getUserById_throws_whenMissing() {
        when(userRepository.findById(999)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> authService.getUserById(999));
    }

    @Test
    @DisplayName("getAllUsers() should delegate to repository")
    void getAllUsers_returnsList() {
        when(userRepository.findAll()).thenReturn(List.of(sampleUser));
        List<User> result = authService.getAllUsers();
        assertEquals(1, result.size());
    }

    // ---------- updateProfile ----------

    @Test
    @DisplayName("updateProfile() should patch only non-null fields")
    void updateProfile_patchesOnlyProvidedFields() {
        when(userRepository.findById(1)).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User patch = User.builder().fullName("Rahul Updated").phone("+919999999999").build();
        User result = authService.updateProfile(1, patch);

        assertEquals("Rahul Updated", result.getFullName());
        assertEquals("+919999999999", result.getPhone());
        // Original email stays the same
        assertEquals("rahul@example.com", result.getEmail());
    }

    // ---------- changePassword ----------

    @Test
    @DisplayName("changePassword() should re-encode on valid old password")
    void changePassword_reEncodes_onValidOldPassword() {
        when(userRepository.findById(1)).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("old", "hashed_password")).thenReturn(true);
        when(passwordEncoder.encode("new")).thenReturn("new_hash");

        authService.changePassword(1, "old", "new");

        verify(userRepository).save(argThat(u -> "new_hash".equals(u.getPasswordHash())));
    }

    @Test
    @DisplayName("changePassword() should throw when old password is wrong")
    void changePassword_throws_onWrongOldPassword() {
        when(userRepository.findById(1)).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches(anyString(), anyString())).thenReturn(false);

        assertThrows(RuntimeException.class,
                () -> authService.changePassword(1, "wrong", "new"));
        verify(userRepository, never()).save(any());
    }

    // ---------- deactivate ----------

    @Test
    @DisplayName("deactivateAccount() should set isActive to false")
    void deactivate_setsInactive() {
        when(userRepository.findById(1)).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        authService.deactivateAccount(1);

        verify(userRepository).save(argThat(u -> !u.isActive()));
    }

    // ---------- oauth ----------

    @Test
    @DisplayName("registerOrLoginOAuth() should create a driver account for a new OAuth user")
    void registerOrLoginOAuth_createsUser_whenNewOAuthIdentity() {
        when(userRepository.findByOauthProviderAndOauthProviderId("google", "google-123"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("oauth@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.registerOrLoginOAuth(
                "Google",
                "google-123",
                "OAUTH@EXAMPLE.COM",
                "OAuth User",
                "https://example.com/avatar.png");

        assertEquals("oauth@example.com", result.getEmail());
        assertEquals("OAuth User", result.getFullName());
        assertEquals(User.Role.DRIVER, result.getRole());
        assertEquals("google", result.getOauthProvider());
        assertEquals("google-123", result.getOauthProviderId());
        assertEquals("https://example.com/avatar.png", result.getProfilePicUrl());
        assertTrue(result.isActive());
    }

    @Test
    @DisplayName("registerOrLoginOAuth() should link an existing email to the OAuth provider")
    void registerOrLoginOAuth_linksExistingUserByEmail() {
        when(userRepository.findByOauthProviderAndOauthProviderId("github", "99"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("rahul@example.com")).thenReturn(Optional.of(sampleUser));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User result = authService.registerOrLoginOAuth(
                "GitHub",
                "99",
                "rahul@example.com",
                "Rahul GitHub",
                "https://example.com/rahul.png");

        assertSame(sampleUser, result);
        assertEquals("github", result.getOauthProvider());
        assertEquals("99", result.getOauthProviderId());
        assertEquals("Rahul GitHub", result.getFullName());
        assertEquals("https://example.com/rahul.png", result.getProfilePicUrl());
        verify(userRepository).save(sampleUser);
    }

    @Test
    @DisplayName("registerOrLoginOAuth() should reject providers that do not return an email")
    void registerOrLoginOAuth_throws_whenEmailMissing() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> authService.registerOrLoginOAuth("github", "99", null, "Rahul", null));

        assertTrue(ex.getMessage().contains("verified email"));
        verify(userRepository, never()).save(any());
    }
}
