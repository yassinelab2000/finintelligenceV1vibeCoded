package com.finintelligence.history;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class AnalysisDeletionService {
    private static final long RETENTION_LOCK = 734928104;
    private final JdbcTemplate jdbc;
    private final Path uploadDirectory;

    public AnalysisDeletionService(JdbcTemplate jdbc, @Value("${app.upload-dir}") String uploadDirectory) {
        this.jdbc = jdbc;
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    @Transactional
    public int delete(List<UUID> requestedIds) {
        if (requestedIds == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide one or more analysis IDs.");
        List<UUID> ids = requestedIds.stream().distinct().toList();
        if (ids.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one record.");

        // Share the retention lock so a concurrent upload cannot race a user deletion.
        jdbc.query("SELECT lock_id FROM app_locks WHERE lock_id=? FOR UPDATE", rs -> { }, RETENTION_LOCK);
        List<DeletedFiles> files = new ArrayList<>();
        for (UUID id : ids) {
            List<DeletedFiles> found = jdbc.query("SELECT a.id, a.document_id, a.report_file_path, d.stored_filename " +
                            "FROM financial_analyses a JOIN documents d ON d.id=a.document_id " +
                            "WHERE a.id=? AND a.analysis_status='COMPLETED'",
                    (rs, row) -> new DeletedFiles(rs.getObject("id", UUID.class),
                            rs.getObject("document_id", UUID.class), rs.getString("report_file_path"),
                            rs.getString("stored_filename")), id);
            if (found.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "An analysis was not found or is no longer retained.");
            files.add(found.getFirst());
        }

        for (DeletedFiles file : files) {
            jdbc.update("DELETE FROM financial_analyses WHERE id=?", file.analysisId());
            jdbc.update("DELETE FROM documents WHERE id=?", file.documentId());
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCommit() {
                files.forEach(file -> {
                    deleteQuietly(uploadDirectory.resolve(file.storedFilename()).normalize());
                    if (file.reportPath() != null && !file.reportPath().isBlank()) {
                        try { deleteQuietly(Path.of(file.reportPath()).toAbsolutePath().normalize()); }
                        catch (RuntimeException ignored) { }
                    }
                });
            }
        });
        return files.size();
    }

    private void deleteQuietly(Path path) {
        try { Files.deleteIfExists(path); } catch (IOException ignored) { }
    }

    private record DeletedFiles(UUID analysisId, UUID documentId, String reportPath, String storedFilename) { }
}
