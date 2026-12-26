package com.agrilink.backend.application.service;

import com.agrilink.backend.api.mapper.DtoMapper;
import com.agrilink.common.dto.NotificationDtos.NotificationResponse;
import com.agrilink.common.enums.NotificationType;
import com.agrilink.domain.exception.ConflictException;
import com.agrilink.domain.exception.ForbiddenException;
import com.agrilink.domain.exception.NotFoundException;
import com.agrilink.domain.model.Notification;
import com.agrilink.domain.port.NotificationRepositoryPort;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {
    private final NotificationRepositoryPort notifRepo;

    public NotificationService(NotificationRepositoryPort notifRepo) {
        this.notifRepo = notifRepo;
    }

    @Transactional
    public void create(UUID recipientId, NotificationType type, String title, String message,
                       String referenceType, UUID referenceId) {
        create(recipientId, type, title, message, referenceType, referenceId, null, null);
    }

    @Transactional
    public void create(UUID recipientId, NotificationType type, String title, String message,
                       String referenceType, UUID referenceId, UUID actorId, String actorName) {
        notifRepo.save(new Notification(
                UUID.randomUUID(), recipientId, type, title, message,
                referenceType, referenceId, false, Instant.now(), actorId, actorName
        ));
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> listForUser(UUID userId, boolean unreadOnly) {
        return notifRepo.findByRecipientId(userId, unreadOnly).stream()
                .map(DtoMapper::toNotificationResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(UUID userId) {
        return notifRepo.countUnread(userId);
    }

    @Transactional
    public NotificationResponse markRead(UUID userId, UUID notificationId) {
        Notification n = notifRepo.findById(notificationId)
                .orElseThrow(() -> new NotFoundException("Notification not found."));
        if (!n.recipientId().equals(userId)) {
            throw new ForbiddenException("Cannot update another user's notification.");
        }
        Notification updated = notifRepo.save(new Notification(
                n.id(), n.recipientId(), n.type(), n.title(), n.message(),
                n.referenceType(), n.referenceId(), true, n.createdAt(),
                n.actorId(), n.actorName()
        ));
        return DtoMapper.toNotificationResponse(updated);
    }

    @Transactional
    public void markAllRead(UUID userId) {
        notifRepo.markAllRead(userId);
    }

    @Transactional
    public void deleteNotification(UUID userId, UUID notificationId) {
        Notification n = notifRepo.findById(notificationId)
                .orElseThrow(() -> new NotFoundException("Notification not found."));
        if (!n.recipientId().equals(userId)) {
            throw new ForbiddenException("Cannot remove another user's notification.");
        }
        if (!n.read()) {
            throw new ConflictException("NOTIFICATION_UNREAD", "Please mark this notification as read before removing it.");
        }
        notifRepo.deleteById(notificationId);
    }
}
