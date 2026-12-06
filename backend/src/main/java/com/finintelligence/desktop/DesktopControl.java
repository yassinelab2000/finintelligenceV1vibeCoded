package com.finintelligence.desktop;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.awt.Graphics2D;
import java.awt.MenuItem;
import java.awt.PopupMenu;
import java.awt.SystemTray;
import java.awt.TrayIcon;
import java.awt.image.BufferedImage;

/** Opens the local workspace and provides a simple tray menu for desktop installs. */
@Component
public class DesktopControl {
    private static final Logger logger = LoggerFactory.getLogger(DesktopControl.class);
    @Value("${server.port:8081}")
    private int serverPort;
    private final ConfigurableApplicationContext context;
    private TrayIcon trayIcon;

    public DesktopControl(ConfigurableApplicationContext context) {
        this.context = context;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void startDesktopControls() {
        if (java.awt.GraphicsEnvironment.isHeadless()) return;
        installTrayIcon();
        openWorkspace();
    }

    private void installTrayIcon() {
        if (!SystemTray.isSupported()) return;
        try {
            PopupMenu menu = new PopupMenu();
            MenuItem open = new MenuItem("Open FinIntelligence");
            open.addActionListener(event -> openWorkspace());
            MenuItem quit = new MenuItem("Quit FinIntelligence");
            quit.addActionListener(event -> {
                if (trayIcon != null) SystemTray.getSystemTray().remove(trayIcon);
                context.close();
                System.exit(0);
            });
            menu.add(open);
            menu.addSeparator();
            menu.add(quit);
            trayIcon = new TrayIcon(createTrayImage(), "FinIntelligence", menu);
            trayIcon.setImageAutoSize(true);
            SystemTray.getSystemTray().add(trayIcon);
        } catch (Exception e) {
            logger.warn("Could not create the FinIntelligence tray menu", e);
        }
    }

    private void openWorkspace() {
        BrowserLauncher.open(serverPort);
    }

    private BufferedImage createTrayImage() {
        BufferedImage image = new BufferedImage(32, 32, BufferedImage.TYPE_INT_ARGB);
        Graphics2D graphics = image.createGraphics();
        graphics.setColor(new java.awt.Color(17, 40, 43));
        graphics.fillRoundRect(1, 1, 30, 30, 8, 8);
        graphics.setColor(new java.awt.Color(87, 190, 151));
        graphics.drawRoundRect(1, 1, 29, 29, 8, 8);
        graphics.setFont(new java.awt.Font("SansSerif", java.awt.Font.BOLD, 19));
        graphics.drawString("F", 10, 23);
        graphics.dispose();
        return image;
    }
}
