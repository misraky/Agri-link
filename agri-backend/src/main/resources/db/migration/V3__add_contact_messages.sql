CREATE TABLE contact_messages (
    id UUID PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    subject VARCHAR(180) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    submission_token VARCHAR(100) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_contact_messages_created ON contact_messages(created_at DESC);
