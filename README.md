<div align="center">

<img src="public/icons/icon-192.png" width="72" alt="AIOMobile icon">

# AIOMobile

**Your AIOStreams dashboard, made for your phone.**

Streams, Usenet, bandwidth and logs in an installable web app.<br>
Connects to your existing [AIOStreams](https://github.com/Viren070/AIOStreams) instance using its admin login.

[Get started](#get-started) · [User guide](docs/usage.md) · [Changelog](CHANGELOG.md)

</div>

## A look inside

Select any screenshot to view it at full size.

| Overview | Streams | Stream details |
| :---: | :---: | :---: |
| <a href="docs/screenshots/readme/overview.jpg"><img src="docs/screenshots/readme/overview.jpg" width="260" alt="Active stream count, client throughput trend and Usenet health"></a> | <a href="docs/screenshots/readme/streams.jpg"><img src="docs/screenshots/readme/streams.jpg" width="260" alt="Episode title, media format and furthest file position"></a> | <a href="docs/screenshots/readme/stream-details.jpg"><img src="docs/screenshots/readme/stream-details.jpg" width="260" alt="Live speed chart with a gap for missing samples"></a> |

| Usenet | Live connections | Logs |
| :---: | :---: | :---: |
| <a href="docs/screenshots/readme/usenet.jpg"><img src="docs/screenshots/readme/usenet.jpg" width="260" alt="Provider throughput, peak speed, article count and errors"></a> | <a href="docs/screenshots/readme/connections.jpg"><img src="docs/screenshots/readme/connections.jpg" width="260" alt="Providers grouped by priority with open and active connection counts"></a> | <a href="docs/screenshots/readme/logs.jpg"><img src="docs/screenshots/readme/logs.jpg" width="260" alt="Live log messages with search, level and module filters"></a> |

<details>
<summary>Indexers and settings</summary>

| Indexers | Settings · Paper |
| :---: | :---: |
| <img src="docs/screenshots/readme/indexers.png" width="240" alt="Indexer import outcomes, grab shares and success rates"> | <img src="docs/screenshots/readme/settings.png" width="240" alt="Light theme, appearance choices and Show all transfers setting"> |

<sub>These two examples use synthetic demo data.</sub>

</details>

## What you can do

- **See what’s streaming.** Follow live speeds and file positions, or search past sessions. Stream cards show episode names and use matching Media Info records for video and audio details.
- **Watch Usenet activity.** Provider priority groups, live connections, throughput and retained usage charts.
- **Check imports and health.** Indexer outcomes, success rates, addon error/response-time charts, background tasks and media information.
- **Make it yours.** Six themes, customizable layouts for Overview, Streams and Usenet and a Home Screen app on iPhone.

Static frontend, no separate backend. Monitoring data stays out of the offline cache.

## Get started

You need an HTTPS AIOStreams instance with admin access and the [supported dashboard APIs](docs/api-contract.md).

1. Follow the **[installation guide](deploy/INSTALL.md#install-from-source-with-traefik)** for Docker + Traefik, or [use another reverse proxy](deploy/INSTALL.md#other-reverse-proxies).
2. Open **`https://YOUR-AIOSTREAMS-HOST/mobile/`**, leave **AIOStreams base URL** blank, and sign in.
3. On iPhone, use Safari’s **Share → Add to Home Screen**. Sign in again inside the installed app if needed.

Already installed? Follow the [update guide](deploy/INSTALL.md#updating-an-existing-deployment), then tap **Update** when the app prompts you.

## Development

Requires Node.js **22.18+** and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173/mobile/`. Set `AIO_DEV_TARGET=https://aio.example.com` to proxy an instance during development; production cookies are separate from localhost.

```sh
npm run lint
npm test
npm run build
npx playwright install chrome webkit
npm run test:e2e
```

The build writes `dist/`. Browser tests use synthetic fixtures. Chromium tests use stable Google Chrome with its sandbox enabled. Keep Chrome up to date. See [validation](docs/validation.md) and [release packaging](deploy/INSTALL.md#building-release-archives) for details.

---

[User guide & troubleshooting](docs/usage.md) · [API contract](docs/api-contract.md) · [AGPL-3.0 license](LICENSE) · [Attribution](NOTICE)
