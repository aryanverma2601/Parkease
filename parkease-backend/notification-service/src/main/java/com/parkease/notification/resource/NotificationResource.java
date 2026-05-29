package com.parkease.notification.resource;

import com.parkease.notification.entity.Notification;
import com.parkease.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationResource {

    private final NotificationService service;

    @PostMapping
    public ResponseEntity<Notification> send(@RequestBody Notification n) {
        return ResponseEntity.ok(service.send(n));
    }

    @GetMapping("/recipient/{id}")
    public ResponseEntity<List<Notification>> getByRecipient(@PathVariable Integer id) {
        return ResponseEntity.ok(service.getByRecipient(id));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Integer id) {
        service.markAsRead(id);
        return ResponseEntity.ok(Map.of("message", "Marked as read"));
    }

    @PutMapping("/recipient/{id}/read-all")
    public ResponseEntity<?> markAllRead(@PathVariable Integer id) {
        service.markAllRead(id);
        return ResponseEntity.ok(Map.of("message", "All marked as read"));
    }

    @GetMapping("/recipient/{id}/unread-count")
    public ResponseEntity<?> unreadCount(@PathVariable Integer id) {
        return ResponseEntity.ok(Map.of("unread", service.getUnreadCount(id)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Integer id) {
        service.deleteNotification(id);
        return ResponseEntity.ok(Map.of("message", "Deleted"));
    }

    @PostMapping("/bulk")
    public ResponseEntity<?> sendBulk(@RequestBody Map<String, Object> body) {
        @SuppressWarnings("unchecked")
        List<Integer> recipients = (List<Integer>) body.get("recipients");
        service.sendBulk(recipients, (String) body.get("title"), (String) body.get("message"));
        return ResponseEntity.ok(Map.of("message", "Bulk dispatched"));
    }

    @GetMapping
    public ResponseEntity<List<Notification>> getAll() {
        return ResponseEntity.ok(service.getAll());
    }
}
