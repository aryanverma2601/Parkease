package com.parkease.web.resource;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * API Gateway — forwards requests to the right microservice.
 * Use the direct service endpoints (ports 8081-8088) for local testing
 * OR hit parkease-web (:8080) and let this gateway route them.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Slf4j
public class GatewayController {

    private final RestTemplate restTemplate;

    @Value("${service.auth.url}")
    private String authUrl;
    @Value("${service.lot.url}")
    private String lotUrl;
    @Value("${service.spot.url}")
    private String spotUrl;
    @Value("${service.booking.url}")
    private String bookingUrl;
    @Value("${service.payment.url}")
    private String paymentUrl;
    @Value("${service.notification.url}")
    private String notificationUrl;
    @Value("${service.vehicle.url}")
    private String vehicleUrl;
    @Value("${service.analytics.url}")
    private String analyticsUrl;

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "parkease-api-gateway",
                "version", "1.0.0"
        ));
    }

    @GetMapping("/gateway/routes")
    public ResponseEntity<?> routes() {
        Map<String, String> routes = new LinkedHashMap<>();
        routes.put("/api/v1/auth/**", authUrl);
        routes.put("/api/v1/lots/**", lotUrl);
        routes.put("/api/v1/spots/**", spotUrl);
        routes.put("/api/v1/bookings/**", bookingUrl);
        routes.put("/api/v1/payments/**", paymentUrl);
        routes.put("/api/v1/notifications/**", notificationUrl);
        routes.put("/api/v1/vehicles/**", vehicleUrl);
        routes.put("/api/v1/analytics/**", analyticsUrl);
        return ResponseEntity.ok(Map.of(
                "service", "parkease-api-gateway",
                "port", 8080,
                "routes", routes
        ));
    }

    // ========== AUTH ROUTES ==========
    @RequestMapping(value = "/auth/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> auth(@RequestBody(required = false) Object body,
                                  @RequestHeader(value = "Authorization", required = false) String auth,
                                  jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, authUrl);
    }

    // ========== LOTS ROUTES ==========
    @RequestMapping(value = "/lots/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> lots(@RequestBody(required = false) Object body,
                                  @RequestHeader(value = "Authorization", required = false) String auth,
                                  jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, lotUrl);
    }

    // ========== SPOTS ROUTES ==========
    @RequestMapping(value = "/spots/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> spots(@RequestBody(required = false) Object body,
                                   @RequestHeader(value = "Authorization", required = false) String auth,
                                   jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, spotUrl);
    }

    // ========== BOOKINGS ROUTES ==========
    @RequestMapping(value = "/bookings/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> bookings(@RequestBody(required = false) Object body,
                                      @RequestHeader(value = "Authorization", required = false) String auth,
                                      jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, bookingUrl);
    }

    // ========== PAYMENTS ROUTES ==========
    @RequestMapping(value = "/payments/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> payments(@RequestBody(required = false) Object body,
                                      @RequestHeader(value = "Authorization", required = false) String auth,
                                      jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, paymentUrl);
    }

    @GetMapping(value = "/payments/{id}/receipt.pdf")
    public ResponseEntity<byte[]> paymentReceiptPdf(@RequestHeader(value = "Authorization", required = false) String auth,
                                                    jakarta.servlet.http.HttpServletRequest req) {
        return forwardBytes(req, auth, paymentUrl);
    }

    // ========== NOTIFICATIONS ROUTES ==========
    @RequestMapping(value = "/notifications/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> notifications(@RequestBody(required = false) Object body,
                                           @RequestHeader(value = "Authorization", required = false) String auth,
                                           jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, notificationUrl);
    }

    // ========== VEHICLES ROUTES ==========
    @RequestMapping(value = "/vehicles/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> vehicles(@RequestBody(required = false) Object body,
                                      @RequestHeader(value = "Authorization", required = false) String auth,
                                      jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, vehicleUrl);
    }

    // ========== ANALYTICS ROUTES ==========
    @RequestMapping(value = "/analytics/**", method = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.PATCH, RequestMethod.DELETE})
    public ResponseEntity<?> analytics(@RequestBody(required = false) Object body,
                                       @RequestHeader(value = "Authorization", required = false) String auth,
                                       jakarta.servlet.http.HttpServletRequest req) {
        return forward(req, body, auth, analyticsUrl);
    }

    // ---------- helper ----------
    private ResponseEntity<?> forward(jakarta.servlet.http.HttpServletRequest req,
                                      Object body, String authHeader, String targetBase) {
        String path = req.getRequestURI();
        String query = req.getQueryString();
        String url = targetBase + path + (query != null ? "?" + query : "");
        log.info("Gateway forwarding {} {} -> {}", req.getMethod(), path, url);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (authHeader != null) headers.set("Authorization", authHeader);

        HttpMethod method = HttpMethod.valueOf(req.getMethod());
        HttpEntity<?> entity = new HttpEntity<>(body, headers);
        try {
            ResponseEntity<Object> r = restTemplate.exchange(url, method, entity, Object.class);
            return ResponseEntity.status(r.getStatusCode()).body(r.getBody());
        } catch (org.springframework.web.client.HttpStatusCodeException e) {
            return ResponseEntity.status(e.getStatusCode()).body(e.getResponseBodyAsString());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("error", "Service unavailable: " + e.getMessage()));
        }
    }

    private ResponseEntity<byte[]> forwardBytes(jakarta.servlet.http.HttpServletRequest req,
                                                String authHeader, String targetBase) {
        String path = req.getRequestURI();
        String query = req.getQueryString();
        String url = targetBase + path + (query != null ? "?" + query : "");
        log.info("Gateway forwarding bytes {} {} -> {}", req.getMethod(), path, url);

        HttpHeaders headers = new HttpHeaders();
        if (authHeader != null) headers.set("Authorization", authHeader);

        try {
            ResponseEntity<byte[]> r = restTemplate.exchange(
                    url,
                    HttpMethod.valueOf(req.getMethod()),
                    new HttpEntity<>(headers),
                    byte[].class
            );

            HttpHeaders responseHeaders = new HttpHeaders();
            MediaType contentType = r.getHeaders().getContentType();
            responseHeaders.setContentType(contentType != null ? contentType : MediaType.APPLICATION_OCTET_STREAM);
            String disposition = r.getHeaders().getFirst(HttpHeaders.CONTENT_DISPOSITION);
            if (disposition != null) {
                responseHeaders.set(HttpHeaders.CONTENT_DISPOSITION, disposition);
            }
            return ResponseEntity.status(r.getStatusCode()).headers(responseHeaders).body(r.getBody());
        } catch (org.springframework.web.client.HttpStatusCodeException e) {
            return ResponseEntity.status(e.getStatusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(e.getResponseBodyAsByteArray());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(("{\"error\":\"Service unavailable: " + e.getMessage().replace("\"", "\\\"") + "\"}")
                            .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        }
    }
}
