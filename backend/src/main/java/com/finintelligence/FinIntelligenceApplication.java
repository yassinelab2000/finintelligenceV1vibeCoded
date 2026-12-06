package com.finintelligence;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import com.finintelligence.desktop.BrowserLauncher;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootApplication
public class FinIntelligenceApplication {
    public static void main(String[] args) {
        if (openExistingWorkspace()) return;
        configureLocalDataDirectory();
        SpringApplication.run(FinIntelligenceApplication.class, args);
    }

    private static boolean openExistingWorkspace() {
        int port = configuredPort();
        URI uri = URI.create("http://127.0.0.1:" + port);
        try {
            HttpRequest request = HttpRequest.newBuilder(uri.resolve("/api/health"))
                    .timeout(Duration.ofSeconds(1)).GET().build();
            HttpResponse<String> response = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofMillis(500)).build()
                    .send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200 && response.body().contains("\"status\":\"ok\"")) {
                BrowserLauncher.open(uri);
                return true;
            }
        } catch (Exception ignored) {
            // No existing FinIntelligence instance is ready; start a new one below.
        }
        return false;
    }

    private static int configuredPort() {
        String port = System.getProperty("server.port");
        if (port == null || port.isBlank()) port = System.getenv("SERVER_PORT");
        if (port == null || port.isBlank()) port = "8081";
        try {
            return Integer.parseInt(port);
        } catch (NumberFormatException ignored) {
            return 8081;
        }
    }

    private static void configureLocalDataDirectory() {
        String configured = System.getenv("FININTELLIGENCE_DATA_DIR");
        String localAppData = System.getenv("LOCALAPPDATA");
        Path dataDirectory = configured != null && !configured.isBlank()
                ? Path.of(configured)
                : Path.of(localAppData == null || localAppData.isBlank()
                        ? System.getProperty("user.home") : localAppData, "FinIntelligence");
        try {
            Files.createDirectories(dataDirectory);
        } catch (IOException e) {
            throw new IllegalStateException("Could not create the local FinIntelligence data folder.", e);
        }
        System.setProperty("finintelligence.data-dir", dataDirectory.toAbsolutePath().normalize().toString().replace('\\', '/'));
    }
}
