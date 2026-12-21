package com.agrilink.persistence.jpa;

import com.agrilink.persistence.entity.ContactMessageEntity;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactMessageJpaRepository extends JpaRepository<ContactMessageEntity, UUID> {
    boolean existsBySubmissionToken(String submissionToken);
}
