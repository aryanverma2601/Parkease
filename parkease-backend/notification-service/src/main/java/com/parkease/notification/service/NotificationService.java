package com.parkease.notification.service;

import com.parkease.notification.entity.Notification;
import java.util.List;

public interface NotificationService {
    Notification send(Notification notification);
    void sendBulk(List<Integer> recipientIds, String title, String message);
    void markAsRead(Integer notificationId);
    void markAllRead(Integer recipientId);
    List<Notification> getByRecipient(Integer recipientId);
    long getUnreadCount(Integer recipientId);
    void deleteNotification(Integer notificationId);
    void sendEmail(String to, String subject, String body);
    void sendSMS(String to, String message);
    List<Notification> getAll();
}
