package com.parkease.notification.repository;

import com.parkease.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Integer> {
    List<Notification> findByRecipientIdOrderBySentAtDesc(Integer recipientId);
    List<Notification> findByRecipientIdAndIsRead(Integer recipientId, boolean isRead);
    long countByRecipientIdAndIsRead(Integer recipientId, boolean isRead);
    List<Notification> findByType(Notification.NotificationType type);
    List<Notification> findByRelatedId(Integer relatedId);
    void deleteByNotificationId(Integer notificationId);
}
