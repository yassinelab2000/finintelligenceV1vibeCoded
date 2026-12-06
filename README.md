# FinIntelligence

FinIntelligence extracts selectable text from financial PDFs and presents source-linked highlights in English or French. It runs locally and does not send documents to an AI service.

## Install for Windows users

Build the per-user Windows installer on a Windows build machine with JDK 25, Maven, and Inno Setup 7 installed:

```powershell
powershell -ExecutionPolicy Bypass -File .\packaging\build-windows-installer.ps1
```

The installer is written to `dist\FinIntelligence-Setup-0.1.2.exe`. Share that file with users. They run it once, then start FinIntelligence from the Start menu. They do not need Docker, Java, Python, Maven, or administrator access. The app opens in their browser and shows a tray icon with an Open/Quit menu.

Each Windows account stores its database and uploaded PDFs under `%LOCALAPPDATA%\FinIntelligence`. Uninstalling removes the program but keeps those reports and PDFs.

## Developer run with Docker

Requires Docker Desktop. From this directory:

```powershell
docker compose up --build
```

Then open `http://localhost:8080`. Docker Compose keeps the development database and PDF uploads in separate persistent volumes. The Windows installer uses an embedded H2 database and a bundled Java runtime instead.

## PDF handling and report limits

PDFBox extracts selectable text page by page. Image-only scanned PDFs need OCR before their text can be analyzed. Financial figures and topic highlights are based on extracted labels, keywords, and source passages; the report links back to source pages. This is evidence review, not an AI-generated opinion or investment advice.
