package com.finintelligence.extraction;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Extracts selectable PDF text in-process, so desktop installs need no Python service. */
@Component
public class PdfExtractionClient {
    private static final int MAX_PAGES = 250;

    public ExtractionResult extract(String filename, byte[] contents) {
        try (PDDocument document = Loader.loadPDF(contents)) {
            int pageCount = document.getNumberOfPages();
            if (pageCount > MAX_PAGES)
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                        "PDF has " + pageCount + " pages; the maximum is " + MAX_PAGES + ".");

            PDFTextStripper stripper = new PDFTextStripper();
            List<ExtractionResult.ExtractedPage> pages = new ArrayList<>(pageCount);
            for (int page = 1; page <= pageCount; page++) {
                stripper.setStartPage(page);
                stripper.setEndPage(page);
                String text = stripper.getText(document).strip();
                pages.add(new ExtractionResult.ExtractedPage(page, text));
            }
            return new ExtractionResult(pages, List.of());
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Could not extract this PDF. Check that it is readable and try again.", e);
        }
    }
}
