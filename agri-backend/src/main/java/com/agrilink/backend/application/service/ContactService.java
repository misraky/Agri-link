package com.agrilink.backend.application.service;

import com.agrilink.backend.api.mapper.DtoMapper;
import com.agrilink.common.dto.ContactDtos.ContactMessageRequest;
import com.agrilink.common.dto.ContactDtos.ContactMessageResponse;
import com.agrilink.common.error.ApiError.FieldErrorDetail;
import com.agrilink.domain.exception.ConflictException;
import com.agrilink.domain.exception.ValidationException;
import com.agrilink.domain.model.ContactMessage;
import com.agrilink.domain.port.ContactMessageRepositoryPort;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {
    private final ContactMessageRepositoryPort contactRepo;

    public ContactService(ContactMessageRepositoryPort contactRepo) {
        this.contactRepo = contactRepo;
    }

    @Transactional
    public ContactMessageResponse submit(ContactMessageRequest request) {
        String fullName = trimOrEmpty(request.fullName());
        String email = trimOrEmpty(request.email());
        String subject = trimOrEmpty(request.subject());
        String message = trimOrEmpty(request.message());
        String token = request.submissionToken() != null && !request.submissionToken().isBlank()
                ? request.submissionToken().trim()
                : null;

        List<FieldErrorDetail> fieldErrors = new ArrayList<>();
        if (fullName.length() < 2) {
            fieldErrors.add(new FieldErrorDetail("fullName", "Full name must be at least 2 characters."));
        }
        if (subject.length() < 3) {
            fieldErrors.add(new FieldErrorDetail("subject", "Subject must be at least 3 characters."));
        }
        if (message.length() < 10) {
            fieldErrors.add(new FieldErrorDetail("message", "Message must be at least 10 characters."));
        }
        if (!fieldErrors.isEmpty()) {
            throw new ValidationException("One or more fields are invalid.", fieldErrors);
        }

        if (token != null && contactRepo.existsBySubmissionToken(token)) {
            throw new ConflictException("DUPLICATE_SUBMISSION", "This message has already been submitted.");
        }

        ContactMessage saved = contactRepo.save(new ContactMessage(
                UUID.randomUUID(),
                fullName,
                email,
                subject,
                message,
                token,
                Instant.now()
        ));
        return DtoMapper.toContactMessageResponse(saved);
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}
