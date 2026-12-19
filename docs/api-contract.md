# AIOStreams API reference

AIOMobile uses the existing admin session. Serve it at `/mobile/` on the AIOStreams origin so the browser can send the session cookie. Sign-in goes through `/login`. A different origin can prevent cookies from working even when the server allows cross-origin requests.

Compatibility depends on the routes and fields below. The [client](../src/api/client.ts) checks incoming snapshots before rendering. See the [core types](../src/api/types.ts), [monitoring checks](../src/api/monitoring.ts) and [usage checks](../src/api/usage.ts) for exact shapes.

## Endpoints used

Paths in the tables are relative to `/api/v1/dashboard`. Requests use GET unless shown otherwise. REST responses use the `{ success, data, error }` envelope. Live server-sent events (SSE) normally carry raw snapshots. Logs and library notifications have their own event formats.

### Streams and usage

| Route | Purpose |
| --- | --- |
| `/streams/live` and `/streams/live/stream` | Session list and summary. Overview uses `summary.totalBytesPerSec` for client throughput. |
| `/streams/history` | Session records and total. Accepts `q`, `username`, `transport`, `limit` and `offset`. |
| `/streams/bandwidth` | Totals and global or per-user series. Windows are `24h`, `7d` and `30d`. |
| `DELETE /streams/sessions/:id` | Stop one session after confirmation. A missing session returns 404. |
| `/analytics/addons` | Preset requests, errors, latency and separate custom endpoint totals. Ranges are `24h`, `7d` and `all`. |

**Session counts.** Overview counts visible sessions, including paused players. The default filter hides transfers below 65,536 bytes. It leaves bandwidth totals and throughput unchanged.

**History.** The server has no minimum-size filter. The [history scanner](../src/api/streamHistory.ts) reads up to five batches of 100 rows to fill a page of 20. Oldest-first traversal starts with a count lookup. Cursors include skipped records. New sessions or retention changes can shift offsets.

**File position.** During an active read, the app clamps `(start + currentBytes) / size` to the file range. It holds the highest valid observation across backward seeks and idle periods. Removing a session, changing its start time, reloading or switching instances clears that state. Repeated reads can make `bytesServed` exceed the file size.

**Accounting.** The `30d` window follows the server’s rolling or monthly accounting period. Compare limits with `periodTotal`. The seven-day activity strip uses UTC days. A combined user series and a series with no username have different meanings. Missing intervals stay distinct from recorded zeroes.

### Usenet and library

| Route | Purpose |
| --- | --- |
| `/usenet/live` and `/usenet/live/stream` | Current rates, pool connections, download capacity and segment cache |
| `/usenet/stats` | Provider and indexer statistics and recorded activity for `24h`, `7d`, `30d` or `all` |
| `/engine/status` | Optional engine state, version, route, tunnel, library and disk summaries. A 404 hides the card. |
| `/engine/library` | Usenet releases with `kind=usenet`, `states`, search and pagination |
| `/engine/library/stream` | Change notifications trigger batched refreshes while the library is open. |
| `/usenet/library/:hash/files` | File list for an expanded engine release |
| `/usenet/library` | Fallback when the engine list returns 404. Uses `statuses` and embeds files in entries. |

Engine pages use `items` and millisecond timestamps. The fallback uses `entries` and ISO dates for `addedAt` and `lastUsedAt`. Availability counts cover the entire library, independent of the current search.

A provider can hold connections without transferring bytes. Live provider charts use samples from the pool. Recorded statistics use the selected window. Overview alerts start at 24 hours. Indexer success includes degraded imports. Zero grabs leaves the success rate undefined.

### System and media

| Route | Purpose |
| --- | --- |
| `/system` and `/system/stream` | CPU, memory, disk and uptime on Overview |
| `/tasks` | Latest task results and schedules |
| `/media-info` | Stored files, probe outcomes, timings, ffprobe and optional lookup coverage |
| `/media-info/live` and `/media-info/live/stream` | Queue and active jobs |
| `/media-info/probes` | Recorded attempts with paging, search and outcome filters |
| `/media-info/files` | Stored names, sizes, container and tracks. Returns `items`, `total` and `capped`. |

The Media Info screen checks the summary before opening its other feeds. Lookup coverage counts eligible results over 24 hourly buckets on the reporting process. Repeated results count again. A restart resets the counters.

#### Stream title matching

Visible [stream entries](../src/components/StreamName.tsx) can query stored files independently of the Media Info screen. For a Usenet target with a 40-digit hexadecimal hash, the query uses `q=nh1:<hash>` with a limit of 100. Otherwise it searches by filename with a limit of 20. The full target key stays out of the query.

The [matcher](../src/lib/streamMedia.ts) requires one exact basename and positive byte-size match. It skips capped or incomplete results. Without a match, the app falls back to release-name parsing. It never submits a probe or calls an external title service.

At most two lookups run together. The in-memory cache holds up to 100 results for the current instance. Matches expire after five minutes and misses after one minute. An unsupported route stops further lookups until the app reloads or the instance changes.

## Live logs

| Route | Behavior |
| --- | --- |
| `/logs` | Initial view requests 200 records in ascending order. Overview requests five recent warnings, errors or fatal entries. |
| `/logs/stream` | Each event carries a sequence ID and a raw log line. Replayed sequences are deduplicated. |
| `/logs/export` | Both `format=log` and `format=json` return newline-delimited records. The client masks lines by default on export only and limits the response to 20 MiB. |
| `POST /logs/clear` | After confirmation, sends `{"confirm":true}` and clears the whole server buffer regardless of filters. |

Search uses `q`, optional `regex=true` and comma-separated `level` and `module` values. The viewer derives module names from received entries. Exports use the current filters against retained server records.

The initial `nextSeq` includes nonmatching records. The `since` cursor is exclusive. The server’s ring buffer and sequence counters belong to the running process. Refresh or reopen Logs after a restart if entries stop arriving. See [log types](../src/api/logTypes.ts) and [feed handling](../src/hooks/useLogs.ts).

## Refresh and storage

- The stream and Usenet feeds persist across tabs. Live charts retain 30, 60 or 120 samples. A lost connection or suspension starts a new segment.
- The default REST fallback interval is 15 seconds. Historical views refresh every 60 seconds by default. Logs have their own reconnect and polling rules.
- A 401 means sign-in is required. A 403 means access was denied. See [connection labels](../src/hooks/useConnection.ts) for partial and stale states.
- The service worker caches static files under `/mobile/`. Browser storage holds preferences and alert dismissals. Monitoring snapshots and log entries stay in memory.

## Version checks

`GET /api/v1/status` sits outside the dashboard prefix. It supplies version, channel and optional build details. An explicit release check fetches one page of up to 100 releases from the public GitHub API for `Viren070/AIOStreams` without cookies or referrer. Incomplete results can yield a lower bound or an inconclusive comparison.

## Source attribution

The [original upstream snapshot](https://github.com/Viren070/AIOStreams/tree/70ffb17a7bb99dd73dbab257af040b04f56eaa42) supplied the interfaces and masking patterns credited in [NOTICE](../NOTICE).

- Stream and Usenet queries live under `packages/frontend/src/app/dashboard/{streams,usenet}/queries.ts`.
- Dashboard routes live under `packages/server/src/routes/api/dashboard/`. Session checks use `packages/server/src/middlewares/auth.ts`.
- Log records and masking come from `packages/core/src/logging/{ring-buffer,logger,redact}.ts`.
- Version and coverage fields were checked against [v2.36.0](https://github.com/Viren070/AIOStreams/tree/ce6244454ee131bf0945b2bd6abc670a449b224d). Engine Library support was checked separately on the December 3, 2026 nightly.

[Earlier contract notes and detailed source references](https://github.com/thetoadsage/aiomobile/blob/df1077ca8844783678bde8ba02b7fc2b2ff6384c/docs/api-contract.md)
