package com.agrilink.domain.model;

import com.agrilink.common.enums.NotificationType;
import java.time.Instant;
import java.util.UUID;

public record Notification(
        UUID id,
        UUID recipientId,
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
