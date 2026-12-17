# AIOMobile Product

<!-- impeccable:product-schema 1 -->

## Platform

web

AIOMobile is an iPhone-first progressive web app, usable in Safari and installed through Add to Home Screen. It also adapts to larger browser viewports. Its implementation and design language are web-based.

## Users

Self-hosted AIOStreams administrators checking their instance from a phone, often while troubleshooting playback.

## Product Purpose

Make it easy to see what’s playing, spot a failure and open the relevant details. Label stale data and missing readings clearly. Keep actions that affect other users deliberate.

## Positioning

AIOMobile is a static React and TypeScript app built with Vite. It uses the existing dashboard API and admin session. It needs no additional backend or credential store.

## Operating Context

- Serve the app at `/mobile/` on the AIOStreams HTTPS origin. Leave the base URL blank for this setup. Other origins require compatible cookie and CORS policies.
- Support browser tabs and installed Home Screen apps. Each may require its own sign-in.
- Use live events where available, periodic reads for history and bounded polling on connection failures. Pause monitoring while hidden or offline.

## Capabilities and Constraints

| Screen | Main task |
| --- | --- |
| Overview | Check visible sessions, client throughput, provider health, alerts and system readings. |
| Streams | Inspect active sessions and search history. Separate file position from playback progress. |
| Usenet | Check provider connections, capacity, cache and retained activity. |
| Logs | Follow, pause, filter, copy and export retained records. |
| More | Review bandwidth, indexers, addons, tasks, library and media. Change preferences. |

Use stored Media Info only for unambiguous matches. Keep release parsing useful on servers without probe records. Preserve access to the original filename.

- Require confirmation before stopping playback or clearing the entire retained log buffer.
- Keep provider tests, grabs, probes and instance configuration changes out of automatic monitoring.
- Keep monitoring data and logs in memory. Cache only static assets. Persist nonsecret preferences and alert acknowledgements locally.
- Mask sensitive log values on display, copy and download. Remind users to review anything they share.
- Keep credentials out of instance URLs. Apply a new address only after the user saves it.
- Preserve AGPL-3.0 licensing and upstream attribution in `LICENSE` and `NOTICE`.

## Brand Commitments

Use AIOMobile for the app and AIOStreams for the server. Keep the Flow mark consistent across themes and installation assets.

## Evidence on Hand

- [User workflows](docs/usage.md) and [dashboard API reference](docs/api-contract.md)
- [Deployment](deploy/INSTALL.md) and [testing](docs/validation.md)
- [README gallery](README.md#a-look-inside) with redacted device captures and separate fixture examples

## Product Principles

Prioritize the information needed during playback. Keep the three customizable screens independent. Preserve filters and scroll position when returning from details. Distinguish idle, unavailable and failed states.

## Accessibility & Inclusion

Support touch, keyboard navigation, visible focus, skip navigation and reduced motion. Keep status text readable without relying on color. Check narrow screens, landscape and large displays in light and dark themes.
