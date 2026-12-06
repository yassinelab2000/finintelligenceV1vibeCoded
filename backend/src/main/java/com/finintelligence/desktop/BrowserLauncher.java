package com.finintelligence.desktop;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.awt.Desktop;
import java.net.URI;

public final class BrowserLauncher {
    private static final Logger logger = LoggerFactory.getLogger(BrowserLauncher.class);

    private BrowserLauncher() {}

    public static void open(int port) {
        open(URI.create("http://127.0.0.1:" + port));
    }

    public static void open(URI uri) {
        try {
            if (Desktop.isDesktopSupported()) {
                Desktop.getDesktop().browse(uri);
                return;
            }
        } catch (Exception e) {
            logger.debug("Desktop browser launch failed; trying the Windows URL handler", e);
        }
        if (System.getProperty("os.name", "").toLowerCase().contains("win")) {
            try {
                new ProcessBuilder("rundll32.exe", "url.dll,FileProtocolHandler", uri.toString()).start();
                return;
            } catch (Exception e) {
                logger.warn("Could not open the FinIntelligence workspace in a browser at {}", uri, e);
            }
        }
        logger.info("Open FinIntelligence at {}", uri);
    }
}
