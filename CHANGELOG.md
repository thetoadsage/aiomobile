# Changelog

## Unreleased

### Mobile navigation and monitoring

- Return to a list with its filters, sort order, page and scroll position intact during the current visit. Back and Forward remember where a detail view opened.
- Live charts follow the latest sample automatically. Historical charts retain drag and keyboard inspection.
- Customize Streams and Usenet independently with the same visibility, pinning and ordering controls as Overview.
- See active streams and client throughput together on Overview with a compact, theme-aware sparkline.
- Read movie and episode titles across stream cards, details and history. Matching stored Media Info supplies track details. The original filename remains available in Connection details.
- Jump from Overview activity readings to the relevant screen, see affected sources in collapsed alerts and open warnings with matching log filters.
- Filter logs quickly by severity and observed module. Show small transfers temporarily in Streams while keeping your saved preference.

### Reliability and performance

- Show connection and access problems for the current screen. Break live charts across interruptions and show seconds on short time ranges.
- Open provider alerts with the same 24-hour period as Overview. Restore keyboard focus after cancelling a stream stop.
- Mask full cookie and authorization header lines in log messages, copies and downloads. Process downloads incrementally with the existing 20 MiB limit.
- Skip requests for hidden System, Recent warnings and Bandwidth sections. Keep sample history only for live charts and cancel pending monitoring reads when the app goes into the background.
- Refresh Library results promptly during imports, batch availability counts and return to a valid page when results shrink.

### Streams

- Hide transfers below 64 KiB (shown as 64 KB in the app) from active cards, Overview counts and history by default. **More → Settings → Streams → Show all transfers** restores them, with a saved preference and a current-visit fallback when storage is unavailable. Throughput, bandwidth totals and server records are unchanged.
- Keep the highest observed **Furthest file position** across Overview, stream cards and details during the current visit. It holds between reads and backward seeks, and resets on reload, instance change or session removal. Buffering and seeking can put it ahead of playback.
- Open Streams with active sessions, followed by searchable, transport-filtered history with newest/oldest paging. Filtered history scans bounded batches and offers continuation through long runs of tiny transfers.
- Remove the relative “Started … ago” line from stream cards; absolute start times remain in details.

### Overview and monitoring

- Add a tappable seven-day bandwidth activity strip, switch addon rankings between recorded error count and rate, and filter the Usenet Library from an availability breakdown.

- Keep the Home Screen tab bar anchored while the display changes size and content scrolls.
- Pack visible Overview tiles into regular rows on wide displays, including iPhone Duo in landscape.
- Give Logs more reading space on short landscape screens and pair System with Recent warnings on mid-width portrait screens such as the iPhone Duo inner display. Keep navigation and dialogs clear of side safe areas.
- Add average addon response times as ranked horizontal bars with a shared millisecond axis, inline values and a View data table.
- Add an Error rate by addon section matching the response-time chart: solid bars, inline percentages, shared 0–100% axis and a View data table with error/request counts. Highest error rate first for the selected period and search.
- Add compact live activity readings for visible sessions, client throughput and Usenet throughput, with feed freshness for both sources. Buffered/paused and idle sessions remain eligible for the count.
- Hide and restore Overview sections while preserving their pins and order; restore defaults shows all sections.
- Group Usenet connections into separate Primary, Secondary and Backup cards with configured priorities, shared load-balancing labels, layered connection capacity bars and per-connection speeds.
- Add indexer import completion, stacked OK/degraded/failed outcomes, proportional grab-share tiles with a full name/value key, and individual success-rate bars. Success includes degraded imports; no-grab and unavailable states stay explicit.
- Sort indexer detail cards by Grabs, Success rate or Failures with a separate ascending/descending control.
- Add cumulative Usenet and global/per-user bandwidth graphs with touch and keyboard bucket inspection. Missing buckets remain distinct from recorded zeroes; Usenet errors use dated counts.
- Dismiss health alerts on this device for up to 24 hours; new or increased failures bring them back.
- Show AIOStreams version/build information with an explicit GitHub release check and clear incomplete/unavailable results.
- Add Media Info enrichment coverage, source totals and richer video/audio/subtitle details, with compatibility states for older servers.

### Documentation

- Simplify the README with refreshed mobile screenshots, a short feature overview and direct setup links. Move detailed usage and troubleshooting into a user guide, and consolidate source installation steps in the deployment guide.
- Update the API contract and validation notes for transfer filtering, held file positions and the Settings toggle.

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

Validation: TypeScript, lint, production build, seven unit tests and fourteen Chromium/WebKit tests pass. The operator reported that live testing passed. Authenticated live data and physical iPhone behavior were not independently verified by the agent.
