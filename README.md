# CarePulse Mobile App

Installable mobile-first PWA for offline vitals tracking, medication adherence, and background sync.

## Architecture

```mermaid
flowchart TB
  UI["Mobile Touch UI (public/index.html, app.js)"] --> Store["CarePulseStore (src/storage/offline-store.js)"]
  UI --> SW["Service Worker (public/sw.js)"]
  SW -->|Cache-First| Static["App Shell & Manifest"]
  SW -->|Network-First| Server["PWA HTTP Server (src/server.js)"]
```

## Quickstart

```bash
npm test
node src/server.js
```
