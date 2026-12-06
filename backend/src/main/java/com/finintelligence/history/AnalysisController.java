package com.finintelligence.history;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finintelligence.document.DocumentService;
import com.finintelligence.extraction.ExtractionView;
import org.springframework.http.HttpStatus;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.nio.file.Path;
import java.util.Map;
import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/analyses")
public class AnalysisController {
    private static final String SELECT = "SELECT a.id, a.document_id, a.analysis_title, a.analysis_status, a.executive_summary, d.original_filename, d.file_size, a.created_at, a.completed_at FROM financial_analyses a JOIN documents d ON d.id=a.document_id ";
    private final JdbcTemplate jdbc;
    private final Path uploadDirectory;
    private final AnalysisDeletionService deletionService;
    private final DocumentService documentService;
    private final ObjectMapper objectMapper;

    public AnalysisController(JdbcTemplate jdbc, @Value("${app.upload-dir}") String uploadDirectory,
                              AnalysisDeletionService deletionService, DocumentService documentService,
                              ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
        this.deletionService = deletionService;
        this.documentService = documentService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/recent")
    public List<AnalysisView> recent() {
        return jdbc.query(SELECT + "WHERE a.analysis_status='COMPLETED' ORDER BY a.completed_at DESC, a.created_at DESC LIMIT 5", this::map);
    }

    @GetMapping("/{id}")
    public AnalysisView get(@PathVariable UUID id) {
        return jdbc.query(SELECT + "WHERE a.id=? AND a.analysis_status='COMPLETED'", this::map, id)
                .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Analysis not found."));
    }

    @DeleteMapping("/{id}")
    public Map<String, Integer> deleteOne(@PathVariable UUID id) {
        return Map.of("deleted", deletionService.delete(List.of(id)));
    }

    @DeleteMapping
    public Map<String, Integer> deleteMany(@RequestBody DeleteRequest request) {
        if (request == null || request.ids() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide one or more analysis IDs.");
        return Map.of("deleted", deletionService.delete(request.ids()));
    }

    public record DeleteRequest(List<UUID> ids) { }

    @PostMapping("/{id}/extract")
    public Map<String, String> extractExisting(@PathVariable UUID id) {
        documentService.extractExisting(id);
        return Map.of("status", "completed");
    }

    @GetMapping("/{id}/extraction")
    public ExtractionView extraction(@PathVariable UUID id) {
        List<SourceDocument> documents = jdbc.query("SELECT d.id, d.original_filename FROM financial_analyses a " +
                        "JOIN documents d ON d.id=a.document_id WHERE a.id=? AND a.analysis_status='COMPLETED'",
                (rs, row) -> new SourceDocument(rs.getObject("id", UUID.class), rs.getString("original_filename")), id);
        if (documents.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Analysis not found.");
        SourceDocument source = documents.getFirst();
        List<ExtractionView.PageView> pages = jdbc.query("SELECT page_number, page_text FROM extracted_pages " +
                        "WHERE document_id=? ORDER BY page_number",
                (rs, row) -> new ExtractionView.PageView(rs.getInt("page_number"), repairMojibake(rs.getString("page_text"))), source.id());
        List<ExtractionView.TableView> tables = jdbc.query("SELECT page_number, table_number, table_data " +
                        "FROM extracted_tables WHERE document_id=? ORDER BY page_number, table_number",
                (rs, row) -> new ExtractionView.TableView(rs.getInt("page_number"), rs.getInt("table_number"),
                        readRows(rs.getString("table_data"))), source.id());
        return new ExtractionView(id, source.filename(), pages.size(), pages, tables);
    }

    private List<List<String>> readRows(String json) {
        try {
            List<List<String>> rows = objectMapper.readValue(json, new TypeReference<>() { });
            return rows.stream().map(row -> row.stream().map(this::repairMojibake).toList()).toList();
        }
        catch (Exception e) { throw new IllegalStateException("Stored table extraction is invalid.", e); }
    }

    private String repairMojibake(String value) {
        if (value == null || (value.indexOf('\u00c3') < 0 && value.indexOf('\u00c2') < 0 && value.indexOf('\u00e2') < 0))
            return value;
        try {
            ByteBuffer encoded = StandardCharsets.ISO_8859_1.newEncoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .encode(CharBuffer.wrap(value));
            byte[] bytes = new byte[encoded.remaining()];
            encoded.get(bytes);
            String repaired = StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
            return mojibakeMarkers(repaired) < mojibakeMarkers(value) ? repaired : value;
        } catch (CharacterCodingException ignored) {
            return value;
        }
    }

    private int mojibakeMarkers(String value) {
        return (int) value.chars().filter(character -> character == '\u00c3' || character == '\u00c2' || character == '\u00e2').count();
    }

    private record SourceDocument(UUID id, String filename) { }

    @GetMapping("/{id}/document")
    public ResponseEntity<Resource> document(@PathVariable UUID id) {
        String storedName = jdbc.query(SELECT + "WHERE a.id=? AND a.analysis_status='COMPLETED'", rs ->
                rs.next() ? rs.getString("document_id") + ".pdf" : null, id);
        if (storedName == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Analysis not found.");
        Path file = uploadDirectory.resolve(storedName).normalize();
        if (!file.startsWith(uploadDirectory) || !java.nio.file.Files.isRegularFile(file))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Source PDF not found.");
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"document.pdf\"")
                .body(new FileSystemResource(file));
    }

    private AnalysisView map(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        String summary = rs.getString("executive_summary");
        if (summary != null) summary = summary.replace(" Financial interpretation is not implemented yet.", "");
        return new AnalysisView(rs.getObject("id", UUID.class), rs.getObject("document_id", UUID.class),
                rs.getString("analysis_title"), rs.getString("analysis_status"), summary,
                rs.getString("original_filename"), rs.getLong("file_size"),
                rs.getObject("created_at", java.time.OffsetDateTime.class),
                rs.getObject("completed_at", java.time.OffsetDateTime.class));
    }
}
