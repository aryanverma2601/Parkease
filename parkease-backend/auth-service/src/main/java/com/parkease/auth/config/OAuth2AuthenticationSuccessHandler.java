package com.parkease.auth.config;

import com.parkease.auth.entity.User;
import com.parkease.auth.service.AuthService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Map;

@Component
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private final AuthService authService;
    private final JwtUtil jwtUtil;
    private final ParkEaseOAuth2Properties oAuth2Properties;

    public OAuth2AuthenticationSuccessHandler(
            AuthService authService,
            JwtUtil jwtUtil,
            ParkEaseOAuth2Properties oAuth2Properties
    ) {
        this.authService = authService;
        this.jwtUtil = jwtUtil;
        this.oAuth2Properties = oAuth2Properties;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        if (!(authentication instanceof OAuth2AuthenticationToken oauthToken)) {
            redirectWithError(response, "Unsupported OAuth2 authentication");
            return;
        }

        try {
            OAuth2User oauth2User = oauthToken.getPrincipal();
            String provider = oauthToken.getAuthorizedClientRegistrationId();
            OAuthProfile profile = OAuthProfile.from(provider, oauth2User.getAttributes());

            User user = authService.registerOrLoginOAuth(
                    provider,
                    profile.providerId(),
                    profile.email(),
                    profile.fullName(),
                    profile.profilePicUrl());
            String token = jwtUtil.generateToken(user.getUserId(), user.getEmail(), user.getRole().name());

            String redirectUrl = UriComponentsBuilder.fromUriString(oAuth2Properties.getSuccessRedirectUri())
                    .queryParam("token", token)
                    .queryParam("type", "Bearer")
                    .queryParam("provider", provider)
                    .build()
                    .encode()
                    .toUriString();
            response.sendRedirect(redirectUrl);
        } catch (RuntimeException ex) {
            redirectWithError(response, ex.getMessage());
        }
    }

    private void redirectWithError(HttpServletResponse response, String message) throws IOException {
        String redirectUrl = UriComponentsBuilder.fromUriString(oAuth2Properties.getSuccessRedirectUri())
                .queryParam("error", message)
                .build()
                .encode()
                .toUriString();
        response.sendRedirect(redirectUrl);
    }

    private record OAuthProfile(String providerId, String email, String fullName, String profilePicUrl) {
        private static OAuthProfile from(String provider, Map<String, Object> attributes) {
            if ("google".equals(provider)) {
                return new OAuthProfile(
                        asString(attributes.get("sub")),
                        asString(attributes.get("email")),
                        firstNonBlank(asString(attributes.get("name")), asString(attributes.get("email"))),
                        asString(attributes.get("picture")));
            }

            if ("github".equals(provider)) {
                String login = asString(attributes.get("login"));
                String email = asString(attributes.get("email"));
                return new OAuthProfile(
                        asString(attributes.get("id")),
                        email,
                        firstNonBlank(asString(attributes.get("name")), login, email),
                        asString(attributes.get("avatar_url")));
            }

            throw new IllegalArgumentException("Unsupported OAuth provider: " + provider);
        }

        private static String asString(Object value) {
            return value == null ? null : value.toString();
        }

        private static String firstNonBlank(String... values) {
            for (String value : values) {
                if (StringUtils.hasText(value)) {
                    return value;
                }
            }
            return null;
        }
    }
}
