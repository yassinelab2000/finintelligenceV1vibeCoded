package com.finintelligence.document;

import com.finintelligence.history.AnalysisView;
import com.finintelligence.extraction.ExtractionResult;
import com.finintelligence.extraction.PdfExtractionClient;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class DocumentService {
    private static final long RETENTION_LOCK = 734928104;
    private static final long UPLOAD_RECOVERY_LOCK = 810047923;
    private final JdbcTemplate jdbc;
    private final Path uploadDirectory;
    private final PdfExtractionClient extractionClient;
    private final ObjectMapper objectMapper;

    public DocumentService(JdbcTemplate jdbc, @Value("${app.upload-dir}") String uploadDirectory,
                           PdfExtractionClient extractionClient, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
        this.extractionClient = extractionClient;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AnalysisView store(MultipartFile file) {
        UUID documentId = UUID.randomUUID();
        UUID analysisId = UUID.randomUUID();
        String storedName = documentId + ".pdf";
        Path storedPath = uploadDirectory.resolve(storedName).normalize();
        if (!storedPath.startsWith(uploadDirectory)) throw new IllegalStateException("Invalid upload path");
        try {
            // Keep startup recovery from mistaking a live upload's not-yet-committed PDF for an orphan.
            jdbc.query("SELECT lock_id FROM app_locks WHERE lock_id=? FOR UPDATE", rs -> { }, UPLOAD_RECOVERY_LOCK);
            byte[] bytes = file.getBytes();
            if (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-')
                throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "The uploaded file is not a PDF.");
            Files.createDirectories(uploadDirectory);
            Files.write(storedPath, bytes);
            String originalName = Path.of(file.getOriginalFilename()).getFileName().toString();
            jdbc.update("INSERT INTO documents(id, original_filename, stored_filename, content_type, file_size) VALUES (?, ?, ?, ?, ?)",
                    documentId, originalName, storedName, "application/pdf", bytes.length);

            OffsetDateTime createdAt = OffsetDateTime.now();
            jdbc.update("INSERT INTO financial_analyses(id, document_id, analysis_title, analysis_status, created_at) VALUES (?, ?, ?, 'PROCESSING', ?)",
                    analysisId, documentId, originalName, Timestamp.from(createdAt.toInstant()));

            ExtractionResult extraction = extractionClient.extract(originalName, bytes);
            if (extraction.pages().isEmpty())
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "No pages could be extracted from this PDF.");
            saveExtraction(documentId, extraction);
            OffsetDateTime completedAt = OffsetDateTime.now();
            long pagesWithoutSelectableText = extraction.pages().stream().filter(page -> page.text().isBlank()).count();
            String summary = "PDF text extraction complete: " + extraction.pages().size() + " pages; " +
                    pagesWithoutSelectableText + " pages without selectable text.";
            jdbc.update("UPDATE financial_analyses SET analysis_status='COMPLETED', executive_summary=?, " +
                            "analysis_result=?, completed_at=? WHERE id=?",
                    summary, analysisResult(extraction), Timestamp.from(completedAt.toInstant()), analysisId);

            // Serialize completed uploads only after extraction succeeds.
            jdbc.query("SELECT lock_id FROM app_locks WHERE lock_id=? FOR UPDATE", rs -> { }, RETENTION_LOCK);

            List<OldFile> oldFiles = jdbc.query("SELECT a.id, a.document_id, a.report_file_path, d.stored_filename FROM financial_analyses a JOIN documents d ON d.id=a.document_id WHERE a.analysis_status='COMPLETED' ORDER BY a.completed_at DESC, a.created_at DESC OFFSET 5",
                    (rs, row) -> new OldFile(rs.getObject("id", UUID.class), rs.getObject("document_id", UUID.class), rs.getString("report_file_path"), rs.getString("stored_filename")));
            for (OldFile old : oldFiles) {
                jdbc.update("DELETE FROM financial_analyses WHERE id = ?", old.analysisId());
                jdbc.update("DELETE FROM documents WHERE id = ?", old.documentId());
            }
            if (!oldFiles.isEmpty()) TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() {
                    oldFiles.forEach(old -> {
                        deleteQuietly(uploadDirectory.resolve(old.storedFilename()));
                        if (old.reportPath() != null) deleteQuietly(Path.of(old.reportPath()));
                    });
                }
            });
            return new AnalysisView(analysisId, documentId, originalName, "COMPLETED",
                    summary, originalName, bytes.length, createdAt, completedAt);
        } catch (ResponseStatusException e) {
            deleteQuietly(storedPath);
            throw e;
        } catch (IOException e) {
            deleteQuietly(storedPath);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store the uploaded PDF.", e);
        } catch (RuntimeException e) {
            deleteQuietly(storedPath);
            throw e;
        }
    }

    @Transactional
    public void extractExisting(UUID analysisId) {
        List<StoredDocument> documents = jdbc.query("SELECT d.id, d.original_filename, d.stored_filename " +
                        "FROM financial_analyses a JOIN documents d ON d.id=a.document_id " +
                        "WHERE a.id=? AND a.analysis_status='COMPLETED'",
                (rs, row) -> new StoredDocument(rs.getObject("id", UUID.class),
                        rs.getString("original_filename"), rs.getString("stored_filename")), analysisId);
        if (documents.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Completed analysis not found.");
        StoredDocument document = documents.getFirst();
        Path storedPath = uploadDirectory.resolve(document.storedFilename()).normalize();
        if (!storedPath.startsWith(uploadDirectory) || !Files.isRegularFile(storedPath))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Source PDF not found.");
        try {
            ExtractionResult extraction = extractionClient.extract(document.originalFilename(), Files.readAllBytes(storedPath));
            if (extraction.pages().isEmpty())
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "No pages could be extracted from this PDF.");
            jdbc.update("DELETE FROM extracted_pages WHERE document_id=?", document.id());
            jdbc.update("DELETE FROM extracted_tables WHERE document_id=?", document.id());
            saveExtraction(document.id(), extraction);
            long pagesWithoutSelectableText = extraction.pages().stream().filter(page -> page.text().isBlank()).count();
            String summary = "PDF text extraction complete: " + extraction.pages().size() + " pages; " +
                    pagesWithoutSelectableText + " pages without selectable text.";
            jdbc.update("UPDATE financial_analyses SET executive_summary=?, " +
                            "analysis_result=?, completed_at=now() WHERE id=?",
                    summary, analysisResult(extraction), analysisId);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not read the stored PDF.", e);
        }
    }

    private void saveExtraction(UUID documentId, ExtractionResult extraction) {
        for (ExtractionResult.ExtractedPage page : extraction.pages()) {
            jdbc.update("INSERT INTO extracted_pages(document_id, page_number, page_text) VALUES (?, ?, ?)",
                    documentId, page.pageNumber(), page.text());
        }
        for (ExtractionResult.ExtractedTable table : extraction.tables()) {
            try {
                String json = objectMapper.writeValueAsString(table.rows());
                jdbc.update("INSERT INTO extracted_tables(document_id, page_number, table_number, table_data) VALUES (?, ?, ?, ?)",
                        documentId, table.pageNumber(), table.tableNumber(), json);
            } catch (JsonProcessingException e) {
                throw new IllegalStateException("Could not store extracted table data.", e);
            }
        }
    }

    private String analysisResult(ExtractionResult extraction) {
        try {
            return objectMapper.writeValueAsString(java.util.Map.of(
                    "extractedPageCount", extraction.pages().size(),
                    "detectedTableCount", extraction.tables().size()));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not prepare extraction metadata.", e);
        }
    }

    private static void deleteQuietly(Path path) {
        try { Files.deleteIfExists(path); } catch (IOException ignored) { }
    }

    private record OldFile(UUID analysisId, UUID documentId, String reportPath, String storedFilename) { }
    private record StoredDocument(UUID id, String originalFilename, String storedFilename) { }
}
