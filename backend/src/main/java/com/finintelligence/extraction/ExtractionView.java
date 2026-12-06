package com.finintelligence.extraction;

import java.util.List;
import java.util.UUID;

public record ExtractionView(UUID analysisId, String filename, int pageCount,
                             List<PageView> pages, List<TableView> tables) {
    public record PageView(int pageNumber, String text) { }
    public record TableView(int pageNumber, int tableNumber, List<List<String>> rows) { }
}
