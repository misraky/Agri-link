package com.agrilink.domain.model;

import java.time.Instant;
import java.util.UUID;

public record ContactMessage(
        UUID id,
        String fullName,
        String email,
        String subject,
        String message,
        String submissionToken,
        Instant createdAt
) {}
