package com.agrilink.common.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class ContactDtos {
    private ContactDtos() {}

    public record ContactMessageRequest(
            @NotBlank(message = "Full name is required.")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters.")
            String fullName,

            @NotBlank(message = "Email address is required.")
            @Email(message = "Please enter a valid email address.")
            @Size(max = 180, message = "Email address must not exceed 180 characters.")
            String email,

            @NotBlank(message = "Subject is required.")
            @Size(min = 3, max = 180, message = "Subject must be between 3 and 180 characters.")
            String subject,

            @NotBlank(message = "Message is required.")
            @Size(min = 10, max = 2000, message = "Message must be between 10 and 2000 characters.")
            String message,

            @Size(max = 100, message = "Submission token must not exceed 100 characters.")
            String submissionToken
    ) {}

    public record ContactMessageResponse(
            UUID id,
            String fullName,
            String email,
            String subject,
            String message,
            Instant createdAt
    ) {}
}
