package com.parkease.parkinglot.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.parkease.common.messaging.NotificationEvent;
import com.parkease.parkinglot.entity.ParkingLot;
import com.parkease.parkinglot.repository.ParkingLotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ParkingLotServiceImpl implements ParkingLotService {

    private final ParkingLotRepository repository;
    private final ObjectMapper objectMapper;
    private final RabbitTemplate rabbitTemplate;

    @Value("${service.auth.url:http://localhost:8081}")
    private String authServiceUrl;

    @Value("${parkease.rabbitmq.notification-exchange:parkease.notifications}")
    private String notificationExchange;

    @Value("${parkease.rabbitmq.notification-routing-key:notification.created}")
    private String notificationRoutingKey;

    @Override
    @Transactional
    public ParkingLot createLot(ParkingLot lot) {
        lot.setAvailableSpots(lot.getTotalSpots());
        lot.setApproved(false);
        ParkingLot saved = repository.save(lot);
        notifyAdmins("Lot approval needed",
                "New lot '" + saved.getName() + "' in " + saved.getCity() + " is waiting for approval.",
                saved.getLotId());
        return saved;
    }

    @Override
    public Optional<ParkingLot> getLotById(Integer lotId) {
        return repository.findByLotId(lotId);
    }

    @Override
    public List<ParkingLot> getLotsByCity(String city) {
        return repository.findByCityIgnoreCaseAndIsApprovedTrue(city);
    }

    @Override
    public List<ParkingLot> getNearbyLots(double lat, double lng, double radiusKm) {
        return repository.findNearby(lat, lng, radiusKm);
    }

    @Override
    public List<ParkingLot> getLotsByManager(Integer managerId) {
        return repository.findByManagerId(managerId);
    }

    @Override
    @Transactional
    public ParkingLot updateLot(Integer lotId, ParkingLot updated) {
        ParkingLot existing = repository.findByLotId(lotId)
                .orElseThrow(() -> new RuntimeException("Lot not found: " + lotId));
        if (updated.getName() != null) existing.setName(updated.getName());
        if (updated.getAddress() != null) existing.setAddress(updated.getAddress());
        if (updated.getCity() != null) existing.setCity(updated.getCity());
        if (updated.getLatitude() != null) existing.setLatitude(updated.getLatitude());
        if (updated.getLongitude() != null) existing.setLongitude(updated.getLongitude());
        if (updated.getOpenTime() != null) existing.setOpenTime(updated.getOpenTime());
        if (updated.getCloseTime() != null) existing.setCloseTime(updated.getCloseTime());
        if (updated.getImageUrl() != null) existing.setImageUrl(updated.getImageUrl());
        if (updated.getDescription() != null) existing.setDescription(updated.getDescription());
        return repository.save(existing);
    }

    @Override
    @Transactional
    public void toggleOpen(Integer lotId) {
        ParkingLot lot = repository.findByLotId(lotId)
                .orElseThrow(() -> new RuntimeException("Lot not found: " + lotId));
        lot.setOpen(!lot.isOpen());
        repository.save(lot);
    }

    @Override
    @Transactional
    public void deleteLot(Integer lotId) {
        repository.deleteByLotId(lotId);
    }

    @Override
    @Transactional
    public void decrementAvailable(Integer lotId) {
        ParkingLot lot = repository.findByLotId(lotId)
                .orElseThrow(() -> new RuntimeException("Lot not found: " + lotId));
        if (lot.getAvailableSpots() > 0) {
            lot.setAvailableSpots(lot.getAvailableSpots() - 1);
            repository.save(lot);
        }
    }

    @Override
    @Transactional
    public void incrementAvailable(Integer lotId) {
        ParkingLot lot = repository.findByLotId(lotId)
                .orElseThrow(() -> new RuntimeException("Lot not found: " + lotId));
        if (lot.getAvailableSpots() < lot.getTotalSpots()) {
            lot.setAvailableSpots(lot.getAvailableSpots() + 1);
            repository.save(lot);
        }
    }

    @Override
    public List<ParkingLot> searchLots(String query) {
        return repository.searchLots(query);
    }

    @Override
    @Transactional
    public ParkingLot approveLot(Integer lotId) {
        ParkingLot lot = repository.findByLotId(lotId)
                .orElseThrow(() -> new RuntimeException("Lot not found: " + lotId));
        lot.setApproved(true);
        ParkingLot saved = repository.save(lot);
        sendNotification(saved.getManagerId(), "SYSTEM", "Lot approved",
                "Your parking lot '" + saved.getName() + "' is now approved and visible to drivers.",
                saved.getLotId(), "LOT");
        return saved;
    }

    @Override
    public List<ParkingLot> getPendingLots() {
        return repository.findByIsApprovedFalse();
    }

    @Override
    public List<ParkingLot> getAllLots() {
        return repository.findAll();
    }

    private void notifyAdmins(String title, String message, Integer lotId) {
        for (Integer adminId : getAdminIds()) {
            sendNotification(adminId, "SYSTEM", title, message, lotId, "LOT");
        }
    }

    private List<Integer> getAdminIds() {
        try {
            HttpRequest.Builder requestBuilder = HttpRequest.newBuilder(
                            URI.create(authServiceUrl + "/api/v1/auth/users"))
                    .GET();
            HttpRequest request = withAuthorization(requestBuilder).build();
            HttpResponse<String> response = HttpClient.newHttpClient().send(
                    request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8)
            );
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                return List.of();
            }
            List<Map<String, Object>> users = objectMapper.readValue(
                    response.body(),
                    new TypeReference<List<Map<String, Object>>>() {}
            );
            return users.stream()
                    .filter(user -> "ADMIN".equals(String.valueOf(user.get("role"))))
                    .map(user -> user.get("userId"))
                    .filter(Number.class::isInstance)
                    .map(Number.class::cast)
                    .map(Number::intValue)
                    .toList();
        } catch (Exception e) {
            return List.of();
        }
    }

    private void sendNotification(Integer recipientId, String type, String title, String message,
                                  Integer relatedId, String relatedType) {
        if (recipientId == null) {
            return;
        }
        try {
            NotificationEvent event = new NotificationEvent(
                    recipientId, type, title, message, "APP", relatedId, relatedType);
            rabbitTemplate.convertAndSend(notificationExchange, notificationRoutingKey, event);
        } catch (Exception ignored) {
            // Lot operations should not fail because notification publishing is unavailable.
        }
    }

    private HttpRequest.Builder withAuthorization(HttpRequest.Builder requestBuilder) {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs == null) {
            return requestBuilder;
        }
        String authHeader = attrs.getRequest().getHeader("Authorization");
        if (authHeader == null || authHeader.isBlank()) {
            return requestBuilder;
        }
        return requestBuilder.header("Authorization", authHeader);
    }
}
