package com.parkease.notification.service;

import com.parkease.common.messaging.NotificationEvent;
import com.parkease.notification.entity.Notification;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationEventListener {

    private final NotificationService notificationService;

    @RabbitListener(queues = "${parkease.rabbitmq.notification-queue:parkease.notifications.queue}")
    public void handleNotificationEvent(NotificationEvent event) {
        Integer recipientId = event.getRecipientId();
        if (recipientId == null) {
            log.warn("Skipping notification event without recipientId: {}", event);
            return;
        }

        Notification notification = Notification.builder()
                .recipientId(recipientId)
                .type(asNotificationType(event.getType()))
                .title(asString(event.getTitle(), "ParkEase update"))
                .message(asString(event.getMessage(), "You have a new ParkEase notification."))
                .channel(asChannel(event.getChannel()))
                .relatedId(event.getRelatedId())
                .relatedType(asString(event.getRelatedType(), null))
                .build();

        notificationService.send(notification);
        log.info("Consumed notification event for recipient {}", recipientId);
    }

    private String asString(Object value, String fallback) {
        return value == null ? fallback : String.valueOf(value);
    }

    private Notification.NotificationType asNotificationType(Object value) {
        try {
            return Notification.NotificationType.valueOf(asString(value, "SYSTEM").toUpperCase());
        } catch (Exception e) {
            return Notification.NotificationType.SYSTEM;
        }
    }

    private Notification.Channel asChannel(Object value) {
        try {
            return Notification.Channel.valueOf(asString(value, "APP").toUpperCase());
        } catch (Exception e) {
            return Notification.Channel.APP;
        }
    }
}
