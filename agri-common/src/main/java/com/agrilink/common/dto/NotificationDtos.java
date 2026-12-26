package com.agrilink.common.dto;

import com.agrilink.common.enums.NotificationType;
import java.time.Instant;
import java.util.UUID;

public final class NotificationDtos {
    private NotificationDtos() {}

    public record NotificationResponse(
            UUID id,
            NotificationType type,
            String title,
            String message,
            String referenceType,
            UUID referenceId,
            boolean read,
            Instant createdAt,
            UUID actorId,
            String actorName
    ) {}

    public record UnreadCountResponse(long unreadCount) {}
}
