package com.parkease.notification.service;

import com.parkease.notification.entity.Notification;
import com.parkease.notification.repository.NotificationRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link NotificationServiceImpl}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("NotificationService Unit Tests")
class NotificationServiceImplTest {

    @Mock private NotificationRepository repository;
    @Mock private JavaMailSender mailSender;
    @InjectMocks private NotificationServiceImpl service;

    @Test
    @DisplayName("send() should persist the notification")
    void send_persistsNotification() {
        Notification n = Notification.builder()
                .recipientId(1).title("Welcome").message("Hi")
                .type(Notification.NotificationType.SYSTEM).build();
        when(repository.save(any(Notification.class))).thenAnswer(inv -> {
            Notification saved = inv.getArgument(0);
            saved.setNotificationId(1);
            return saved;
        });

        Notification result = service.send(n);

        assertEquals(1, result.getNotificationId());
        verify(repository).save(n);
    }

    @Test
    @DisplayName("getUnreadCount() should query repository for unread")
    void getUnreadCount_queriesRepo() {
        when(repository.countByRecipientIdAndIsRead(1, false)).thenReturn(3L);
        assertEquals(3L, service.getUnreadCount(1));
    }

    @Test
    @DisplayName("markAsRead() should flip isRead flag on a notification")
    void markAsRead_flipsFlag() {
        Notification n = Notification.builder()
                .notificationId(1).recipientId(1).build();
        n.setRead(false);
        when(repository.findById(1)).thenReturn(Optional.of(n));
        when(repository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        service.markAsRead(1);

        verify(repository).save(argThat(Notification::isRead));
    }

    @Test
    @DisplayName("sendBulk() should create a Notification per recipient")
    void sendBulk_createsManyNotifications() {
        service.sendBulk(List.of(1, 2, 3), "Announcement", "Body");
        verify(repository, times(3)).save(any(Notification.class));
    }
}
