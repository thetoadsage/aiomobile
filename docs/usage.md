# Using AIOMobile

[Install](../deploy/INSTALL.md) · [Streams](#streams) · [Usenet](#usenet) · [Logs](#log-filters) · [Troubleshooting](#updates-and-troubleshooting)

Open `https://YOUR-AIOSTREAMS-HOST/mobile/` and sign in as an AIOStreams administrator. Leave **AIOStreams base URL** blank when the app shares your instance’s address.

## Add to your iPhone Home Screen

1. Open the app in Safari and tap **Share → Add to Home Screen**.
2. Turn on **Open as Web App** if offered, then tap **Add**.
3. Launch AIOMobile from the Home Screen. Sign in again if prompted.

## Overview and alerts

Tap **Active streams** to open Streams. Tap **Throughput** to open bandwidth history. The small graph shows up to 30 recent samples of data sent to clients. It starts fresh after an interruption.

**One active stream and 0 B/s?** A player can keep a session open while paused or playing from its buffer. Usenet measures downloads from providers, so its speed can differ from the rate sent to clients.

- Expand **Needs attention** to see affected providers and indexers. Tap a source to investigate. Some alerts describe failures in the past 24 hours.
- Dismiss one alert or use **×** to dismiss the group on this device for up to 24 hours. [When alerts return](monitoring-tools.md#needs-attention)
- Tap a **Recent warning** to open Logs with its level and module when available.
- In **AIOStreams version**, expand **Build & updates** to compare your server with GitHub releases. This check runs on request and never installs an update.

## Customize your screens

Tap **Customize** on Overview, Streams or Usenet. Each screen has its own saved layout.

| To do this | Use |
| --- | --- |
| Hide or bring back a section | Its checkbox |
| Keep a section at the top | **Pin** |
| Reorder sections within the same group | Up and down arrows |
| Show everything in the original order | **Restore default layout** |

Changes save immediately. Tap **Done** to close the controls. If you hide everything, **Customize** stays available.

## Streams

Tap an active session for its speed chart, transfer totals and connection details. **Stop** interrupts playback and asks for confirmation.

### How titles and file positions work

- AIOMobile reads movie years and episode numbers from release names. Alternate numbering can differ from a TV guide.
- Visible entries can use stored Media Info for titles, video and audio details. A match needs the same filename and byte size. The app never starts a probe.
- Expand **Connection details** on a running stream for its original filename.
- **Furthest file position** is the highest point in the file seen during this visit. A seek or a player checking the end of a file can make it reach 100% well before playback finishes. **Bytes served** includes repeated reads.

### Find a past stream

Open **Streams → Stream history**. Search by original filename or username, filter by transport and choose newest or oldest first. Expand a session for request counts and timing. For usage totals, go to **More → History & Bandwidth**.

### Show small transfers

By default, transfers under 64 KiB (shown as 64 KB) stay out of active cards, Overview counts and history. They still count toward throughput and bandwidth.

- **For this visit**, tap **Show this visit** or **Include small transfers this visit**. Both affect the Streams tab only.
- **For all screens**, turn on **More → Settings → Streams → Show all transfers**.

A history page can contain few or no visible sessions after filtering. Choose **Next** if available to continue searching.

## Usenet

**Live connections** groups providers by priority. Providers sharing a priority can balance the load. An open connection can be idle. Tap a provider for its live speed and recorded statistics.

**Capacity & cache** shows downloads in progress, queued work and segment cache use. **Usenet engine** appears on servers that expose engine status.

**Recorded activity** shows data, articles and errors for the selected period. Provider details share that selection. Opening a provider from an Overview alert starts at 24 hours and leaves the Usenet tab’s selection alone.

## Reading charts

Live graphs follow incoming samples. A gap marks interrupted monitoring. For historical graphs, tap or drag to inspect an interval, or focus the slider and use the arrow keys.

A recorded zero means the server measured no activity. A missing interval means it supplied no reading. Retention and resets can limit the available history.

## Log filters

Search messages and metadata. Choose **Warn & up** for warnings, errors and fatal events, or **Error & up** for errors and fatal events. The module list grows as entries arrive.

- Open **Filters** to combine levels, select several modules or use a regular expression. On short landscape screens, use this menu instead of the quick selectors.
- Tap **Pause** to read while entries collect. Use **Latest** to return to the newest lines when scrolled up.
- The viewer and clipboard preserve what AIOStreams sends, including any secrets. Expand a row to copy it. **Redact sensitive data in exports** starts checked each time you open **Log actions**. Uncheck it for a raw download. The actions menu exports matching retained entries, including entries outside the visible list. Both export formats contain one record per line. Narrow the filters if the download exceeds 20 MiB.

**Clear retained logs** removes the server’s entire retained buffer, even with filters applied. It asks for confirmation. Review copied or exported logs before sharing them because automatic masking can miss private details.

## More

### Bandwidth and addon health

**History & Bandwidth** shows global and per-user usage. Choose **7D** for daily activity or **Accounting period** to compare usage with limits. Your server determines whether that period rolls over 30 days or resets monthly.

**Addon health** ranks addons by error count or error rate and shows average response times. Search applies across the charts and cards. Select **View data** for exact values. **All rollups** includes every retained daily summary. Opening this page never calls the addons.

### Indexers

Compare grabs, import outcomes and success rates. Successful and degraded imports both count toward success. An indexer with no grabs has no success percentage. Sort the cards by grabs, success rate or failures.

### Library and Media Info

- **Usenet Library** lets you search releases, filter by availability and inspect files, failures and recheck dates. You can also open it from **Usenet → Browse library**.
- **Media Info** shows queued probes, attempts and stored tracks. When available, coverage counts eligible results with metadata over 24 hourly buckets. Repeated results count again and a server process restart resets the counters.
- **Background tasks** shows schedules and recent results. Opening these screens never starts imports, probes or tasks.

## Preferences and refresh

Under **More → Settings**, [choose a theme](themes.md) or change transfer visibility. Both save immediately. Use **Save preferences** for compact spacing, reduced motion and changes under **Advanced settings**.

The refresh button requests new data. You can also pull down at the top of most screens. Live feeds pause in the background and reconnect when you return.

## Returning to a screen

Use **Back** from a stream or provider to return to the list. The app remembers filters, sorting, pages and scroll positions during a visit. A session that ended may no longer be there.

Reloading or switching instances resets visit controls. Preferences and alert dismissals are stored locally. The app uses your browser’s login session and keeps monitoring results in memory.

## Updates and troubleshooting

| What you see | What to check |
| --- | --- |
| Sign-in prompt or permission error | Sign in as an administrator inside the browser or Home Screen app you’re using. |
| Cannot connect | Check the instance address and **More → Settings → Show diagnostics**. |
| Periodic updates | Reports refresh on a timer. If live screens show **REST fallback**, check [proxy buffering](../deploy/INSTALL.md#other-reverse-proxies). |
| Empty chart | Wait for samples. A chart needs more than one reading to draw a line. |
| Missing section | Check **Customize**. Some features also require [server support](api-contract.md). |
| Offline | The cached interface can open, but fresh data requires a connection. |
| Update available | Tap **Update** to load the new AIOMobile build. |

Hosting the app? See [updates and rollback](../deploy/INSTALL.md#updating-an-existing-deployment).
