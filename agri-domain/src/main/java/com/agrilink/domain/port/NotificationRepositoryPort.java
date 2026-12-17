package com.agrilink.domain.port;

import com.agrilink.domain.model.Notification;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepositoryPort {
    Notification save(Notification notification);
    List<Notification> findByRecipientId(UUID recipientId, boolean unreadOnly);
    long countUnread(UUID recipientId);
    Optional<Notification> findById(UUID id);
    void markAllRead(UUID recipientId);
    void deleteById(UUID id);
}
