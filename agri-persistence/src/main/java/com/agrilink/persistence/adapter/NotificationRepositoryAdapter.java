package com.agrilink.persistence.adapter;

import com.agrilink.domain.model.Notification;
import com.agrilink.domain.port.NotificationRepositoryPort;
import com.agrilink.persistence.entity.NotificationEntity;
import com.agrilink.persistence.jpa.NotificationJpaRepository;
import com.agrilink.persistence.jpa.UserJpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Transactional
public class NotificationRepositoryAdapter implements NotificationRepositoryPort {
    private final NotificationJpaRepository notifJpa;
    private final UserJpaRepository userJpa;

    public NotificationRepositoryAdapter(NotificationJpaRepository notifJpa, UserJpaRepository userJpa) {
        this.notifJpa = notifJpa;
        this.userJpa = userJpa;
    }

    @Override
    public Notification save(Notification n) {
        NotificationEntity e = notifJpa.findById(n.id()).orElseGet(NotificationEntity::new);
        e.setId(n.id());
        e.setRecipient(userJpa.getReferenceById(n.recipientId()));
        e.setType(n.type());
        e.setTitle(n.title());
        e.setMessage(n.message());
        e.setReferenceType(n.referenceType());
        e.setReferenceId(n.referenceId());
        e.setRead(n.read());
        e.setCreatedAt(n.createdAt());
        e.setActorId(n.actorId());
        e.setActorName(n.actorName());
        return toDomain(notifJpa.save(e));
    }

    @Override
    public List<Notification> findByRecipientId(UUID recipientId, boolean unreadOnly) {
        List<NotificationEntity> list = unreadOnly
                ? notifJpa.findByRecipientIdAndReadFalseOrderByCreatedAtDesc(recipientId)
                : notifJpa.findByRecipientIdOrderByCreatedAtDesc(recipientId);
        return list.stream().map(this::toDomain).toList();
    }

    @Override
    public long countUnread(UUID recipientId) {
        return notifJpa.countByRecipientIdAndReadFalse(recipientId);
    }

    @Override
    public Optional<Notification> findById(UUID id) {
        return notifJpa.findById(id).map(this::toDomain);
    }

    @Override
    public void markAllRead(UUID recipientId) {
        notifJpa.markAllReadByRecipientId(recipientId);
    }

    @Override
    public void deleteById(UUID id) {
        notifJpa.deleteById(id);
    }

    private Notification toDomain(NotificationEntity e) {
        return new Notification(
                e.getId(), e.getRecipient().getId(), e.getType(), e.getTitle(),
                e.getMessage(), e.getReferenceType(), e.getReferenceId(),
                e.isRead(), e.getCreatedAt(), e.getActorId(), e.getActorName()
        );
    }
}
