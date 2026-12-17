# Investigate a dashboard alert

## Needs attention

Open **Overview → Needs attention** and tap a source. A provider opens its details. An indexer opens a filtered view. Choose **Show all indexers** to compare it with the rest.

| Signal | How to interpret it |
| --- | --- |
| Idle provider | An idle connection alone does not trigger an alert. Check current connection errors and the recent failure rate. |
| Failed indexer imports | The count covers the last 24 hours. A previous error message alone does not flag the indexer. |
| Unavailable check | Retry or sign in. Missing data cannot confirm that an issue cleared. |

### When a dismissed alert returns

Dismissals expire after 24 hours and apply to one instance on this device. A new problem, a higher failure count or a newer indexer error can bring an alert back sooner. So can a problem the app saw clear and then recur.

Dismissing an alert leaves the server untouched. The browser saves opaque identifiers, thresholds and expiry times. If storage is unavailable, the dismissal lasts for the visit.

## Find a stream

Use [Stream history](usage.md#find-a-past-stream) for filename, username and transport filters. Check [small transfer visibility](usage.md#show-small-transfers) if a short session is missing.

## Make Overview yours

[Customize](usage.md#customize-your-screens) lets you hide, pin and reorder sections. The activity summary and alerts stay above the customizable sections.

## Advanced settings

Open **More → Settings → Advanced settings**. The default fallback interval is 15 seconds, historical refresh is 60 seconds and live charts retain 60 samples. These are separate controls. Changing the fallback interval does not change the live server feed.
