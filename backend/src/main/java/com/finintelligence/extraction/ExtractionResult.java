package com.finintelligence.extraction;

import java.util.List;

public record ExtractionResult(List<ExtractedPage> pages, List<ExtractedTable> tables) {
    public record ExtractedPage(int pageNumber, String text) { }
    public record ExtractedTable(int pageNumber, int tableNumber, List<List<String>> rows) { }
}
