# Changelog

## Unreleased

### Dashboard and navigation

- Customize Overview, Streams and Usenet independently. Show, hide, pin or reorder sections. Reset one page without changing the others.
- Overview pairs active sessions with client throughput and a small trend graph. Live charts follow incoming samples and leave gaps after interruptions. Recorded charts retain touch and keyboard inspection.
- Return to filtered lists with sorting, pagination and scroll position intact. Keep the installed tab bar in place when resizing.
- Open alerts at the affected provider or indexer. Dismiss alerts locally for up to 24 hours. Jump from a recent warning to filtered logs.

### Streams and media

- Show movie and episode names on stream cards, in history and in details. Use matching stored Media Info for technical details. Keep original filenames in connection details.
- Search past sessions by filename, username and transport. Browse newest or oldest first.
- Hide transfers below 64 KiB by default. Include them temporarily in Streams or save the preference in Settings.
- Hold the furthest observed file position across seeks and idle periods. Restore focus after cancelling a stop.

### Usenet and reporting

- Group connections by provider priority. Show capacity, segment cache use, retained activity and provider history.
- Browse the Usenet library with search and availability filters. Support Engine Library changes and fall back to the older library route.
- Compare indexer outcomes, grab shares and success rates. Rank addons by error count, error rate or response time.
- Inspect daily bandwidth activity, per-user trends and accounting limits.

### Monitoring and reliability

- Add system readings, background tasks, server version checks, Media Info coverage, probe history and stored tracks.
- Follow, pause, search and export server logs. Mask sensitive headers and limit downloads to 20 MiB. Clearing the retained buffer requires confirmation.
- Report stale data and access problems per screen. Suspend background monitoring and skip hidden Overview requests for System, Recent warnings and Bandwidth.
- Add six themes, device appearance support, compact spacing and updated setup and troubleshooting guides.

## 0.1.0 — 2026-10-03

First tested release of AIOMobile, a standalone mobile-first AIOStreams monitoring PWA.

- Overview, active streams and stream details, including live throughput charts.
- Usenet metrics, provider connections/details, and indexer outcomes.
- Bandwidth windows, per-user usage, stream history filters and pagination.
- Confirmed single-stream stop action, with cancellation and error handling.
- Same-origin session cookies, credentialed SSE, bounded REST fallback and background suspension.
- Dark cards, bottom navigation, safe-area layout, pull-to-refresh and reduced-motion preferences.
- Installable manifest, app icons, static-only offline cache and explicit update activation.
- Portable static deployment/source archives, pinned Nginx image and SHA-256 checksums.
