package com.agrilink.persistence.adapter;

import com.agrilink.domain.model.ContactMessage;
import com.agrilink.domain.port.ContactMessageRepositoryPort;
import com.agrilink.persistence.entity.ContactMessageEntity;
import com.agrilink.persistence.jpa.ContactMessageJpaRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Transactional
public class ContactMessageRepositoryAdapter implements ContactMessageRepositoryPort {
    private final ContactMessageJpaRepository contactJpa;

    public ContactMessageRepositoryAdapter(ContactMessageJpaRepository contactJpa) {
        this.contactJpa = contactJpa;
    }

    @Override
    public ContactMessage save(ContactMessage m) {
        ContactMessageEntity entity = new ContactMessageEntity();
        entity.setId(m.id());
        entity.setFullName(m.fullName());
        entity.setEmail(m.email());
        entity.setSubject(m.subject());
        entity.setMessage(m.message());
        entity.setSubmissionToken(m.submissionToken());
        entity.setCreatedAt(m.createdAt());
        ContactMessageEntity saved = contactJpa.save(entity);
        return new ContactMessage(
                saved.getId(),
                saved.getFullName(),
                saved.getEmail(),
                saved.getSubject(),
                saved.getMessage(),
                saved.getSubmissionToken(),
                saved.getCreatedAt()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsBySubmissionToken(String submissionToken) {
        return contactJpa.existsBySubmissionToken(submissionToken);
    }
}
