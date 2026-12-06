package com.finintelligence.document;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Removes only incomplete uploads and their unreferenced files when the app starts. */
@Component
public class InterruptedUploadRecovery implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(InterruptedUploadRecovery.class);
    private static final long UPLOAD_RECOVERY_LOCK = 810047923;

    private final JdbcTemplate jdbc;
    private final Path uploadDirectory;

    public InterruptedUploadRecovery(JdbcTemplate jdbc, @Value("${app.upload-dir}") String uploadDirectory) {
        this.jdbc = jdbc;
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // Uploads take this lock before writing a file, so startup recovery cannot race a live upload.
        jdbc.query("SELECT lock_id FROM app_locks WHERE lock_id=? FOR UPDATE", rs -> { }, UPLOAD_RECOVERY_LOCK);
        List<IncompleteUpload> incomplete = jdbc.query(
                "SELECT a.id, a.document_id, a.report_file_path, d.stored_filename " +
                        "FROM financial_analyses a JOIN documents d ON d.id=a.document_id " +
                        "WHERE a.analysis_status IN ('PROCESSING', 'FAILED')",
                (rs, row) -> new IncompleteUpload(rs.getObject("id", UUID.class),
                        rs.getObject("document_id", UUID.class), rs.getString("stored_filename"),
                        rs.getString("report_file_path")));

        List<Path> cleanup = new ArrayList<>();
        for (IncompleteUpload upload : incomplete) {
            jdbc.update("DELETE FROM financial_analyses WHERE id=?", upload.analysisId());
            jdbc.update("DELETE FROM documents WHERE id=?", upload.documentId());
            addSafeUploadPath(cleanup, upload.storedFilename());
            addSafeReportPath(cleanup, upload.reportPath());
        }

        Set<String> referencedFiles = new HashSet<>(jdbc.query(
                "SELECT stored_filename FROM documents", (rs, row) -> rs.getString(1)));
        try {
            Files.createDirectories(uploadDirectory);
            try (var files = Files.list(uploadDirectory)) {
                files.filter(Files::isRegularFile)
                        .filter(this::isGeneratedPdf)
                        .filter(path -> !referencedFiles.contains(path.getFileName().toString()))
                        .forEach(cleanup::add);
            }
        } catch (IOException e) {
            logger.warn("Could not scan the upload directory for interrupted-upload leftovers", e);
        }

        List<Path> uniqueCleanup = cleanup.stream().distinct().toList();
        if (!uniqueCleanup.isEmpty()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    uniqueCleanup.forEach(InterruptedUploadRecovery.this::deleteQuietly);
                    logger.info("Startup recovery removed {} incomplete upload record(s) and {} leftover file(s)",
                            incomplete.size(), uniqueCleanup.size());
                }
            });
        }
    }

    private boolean isGeneratedPdf(Path path) {
        String name = path.getFileName().toString();
        if (!name.matches("(?i)[0-9a-f-]{36}\\.pdf")) return false;
        try {
            UUID.fromString(name.substring(0, name.length() - 4));
            return true;
        } catch (IllegalArgumentException ignored) {
            return false;
        }
    }

    private void addSafeUploadPath(List<Path> paths, String filename) {
        if (filename == null || filename.isBlank()) return;
        Path path = uploadDirectory.resolve(filename).normalize();
        if (path.startsWith(uploadDirectory) && isGeneratedPdf(path)) paths.add(path);
    }

    private void addSafeReportPath(List<Path> paths, String reportPath) {
        if (reportPath == null || reportPath.isBlank()) return;
        try {
            Path path = Path.of(reportPath).toAbsolutePath().normalize();
            if (path.startsWith(uploadDirectory)) paths.add(path);
        } catch (RuntimeException ignored) {
            // Ignore invalid stored paths rather than deleting outside the upload directory.
        }
    }

    private void deleteQuietly(Path path) {
        try {
            if (path.startsWith(uploadDirectory)) Files.deleteIfExists(path);
        } catch (IOException e) {
            logger.warn("Could not remove interrupted-upload file {}", path, e);
        }
    }

    private record IncompleteUpload(UUID analysisId, UUID documentId, String storedFilename, String reportPath) { }
}
