package com.finintelligence.history;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AnalysisView(UUID id, UUID documentId, String title, String status,
                           String summary, String originalFilename, long fileSize,
                           OffsetDateTime createdAt, OffsetDateTime completedAt) { }
