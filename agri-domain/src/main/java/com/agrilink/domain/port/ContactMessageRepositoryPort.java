package com.agrilink.domain.port;

import com.agrilink.domain.model.ContactMessage;

public interface ContactMessageRepositoryPort {
    ContactMessage save(ContactMessage contactMessage);
    boolean existsBySubmissionToken(String submissionToken);
}
