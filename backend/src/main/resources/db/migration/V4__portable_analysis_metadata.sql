ALTER TABLE financial_analyses
    ALTER COLUMN analysis_result TYPE TEXT USING analysis_result::text;
