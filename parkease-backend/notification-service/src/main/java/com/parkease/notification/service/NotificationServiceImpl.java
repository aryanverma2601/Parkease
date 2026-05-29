package com.parkease.notification.service;

import com.parkease.notification.entity.Notification;
import com.parkease.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository repository;
    private final JavaMailSender mailSender;

    @Override
    @Transactional
    public Notification send(Notification notification) {
        Notification saved = repository.save(notification);
        log.info("Sent notification {} to recipient {}", saved.getNotificationId(), saved.getRecipientId());
        return saved;
    }

    @Override
    @Transactional
    public void sendBulk(List<Integer> recipientIds, String title, String message) {
        for (Integer id : recipientIds) {
            Notification n = Notification.builder()
                    .recipientId(id)
                    .type(Notification.NotificationType.SYSTEM)
                    .title(title)
                    .message(message)
                    .channel(Notification.Channel.APP)
                    .build();
            repository.save(n);
        }
    }

    @Override
    @Transactional
    public void markAsRead(Integer notificationId) {
        Notification n = repository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        n.setRead(true);
        repository.save(n);
    }

    @Override
    @Transactional
    public void markAllRead(Integer recipientId) {
        List<Notification> list = repository.findByRecipientIdAndIsRead(recipientId, false);
        list.forEach(n -> n.setRead(true));
        repository.saveAll(list);
    }

    @Override
    public List<Notification> getByRecipient(Integer recipientId) {
        return repository.findByRecipientIdOrderBySentAtDesc(recipientId);
    }

    @Override
    public long getUnreadCount(Integer recipientId) {
        return repository.countByRecipientIdAndIsRead(recipientId, false);
    }

    @Override
    @Transactional
    public void deleteNotification(Integer notificationId) {
        repository.deleteByNotificationId(notificationId);
    }

    @Override
    public void sendEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            log.info("Email sent to {}", to);
        } catch (Exception e) {
            log.error("Failed to send email: {}", e.getMessage());
        }
    }

    @Override
    public void sendSMS(String to, String message) {
        // Integrate Twilio here in production
        log.info("SMS to {}: {}", to, message);
    }

    @Override
    public List<Notification> getAll() {
        return repository.findAll();
    }
}
