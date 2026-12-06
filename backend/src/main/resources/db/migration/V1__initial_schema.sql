CREATE TABLE documents (
    id UUID PRIMARY KEY,
    original_filename VARCHAR(512) NOT NULL,
    stored_filename VARCHAR(80) NOT NULL UNIQUE,
    content_type VARCHAR(128) NOT NULL,
    file_size BIGINT NOT NULL CHECK (file_size > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE financial_analyses (
    id UUID PRIMARY KEY,
    document_id UUID NOT NULL UNIQUE REFERENCES documents(id) ON DELETE CASCADE,
    analysis_title VARCHAR(512) NOT NULL,
    analysis_status VARCHAR(24) NOT NULL CHECK (analysis_status IN ('PROCESSING', 'COMPLETED', 'FAILED')),
    executive_summary TEXT,
    analysis_result JSONB NOT NULL DEFAULT '{}'::jsonb,
    report_file_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX financial_analyses_recent_idx ON financial_analyses (completed_at DESC, created_at DESC)
    WHERE analysis_status = 'COMPLETED';
