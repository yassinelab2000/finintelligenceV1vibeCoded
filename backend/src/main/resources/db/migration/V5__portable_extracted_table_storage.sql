ALTER TABLE extracted_tables
    ALTER COLUMN table_data TYPE TEXT USING table_data::text;
