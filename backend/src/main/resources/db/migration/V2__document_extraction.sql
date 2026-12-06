CREATE TABLE extracted_pages (
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL CHECK (page_number > 0),
    page_text TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (document_id, page_number)
);

CREATE TABLE extracted_tables (
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL CHECK (page_number > 0),
    table_number INTEGER NOT NULL CHECK (table_number > 0),
    table_data JSONB NOT NULL,
    PRIMARY KEY (document_id, table_number)
);

CREATE INDEX extracted_tables_document_page_idx ON extracted_tables (document_id, page_number, table_number);
