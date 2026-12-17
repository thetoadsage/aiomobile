<div align="center">

<img src="public/icons/icon-192.png" width="72" alt="AIOMobile icon">

# AIOMobile

**Your AIOStreams dashboard, made for your phone.**

See what’s playing, check provider health and follow live logs.<br>
Connects to your existing [AIOStreams](https://github.com/Viren070/AIOStreams) instance using its admin login.

[Get started](#get-started) · [Screenshots](#a-look-inside) · [User guide](docs/usage.md) · [Changelog](CHANGELOG.md)

</div>

## Get started

You need admin access to an HTTPS instance with the [AIOStreams dashboard APIs](docs/api-contract.md). AIOMobile serves static files alongside it. There’s no separate database or account to set up.

**Already installed?** Open `https://YOUR-AIOSTREAMS-HOST/mobile/` and sign in. Leave **AIOStreams base URL** blank. On iPhone, [add it to your Home Screen](docs/usage.md#add-to-your-iphone-home-screen).

**Setting it up?** Choose the instructions that match your server.

- [Docker Compose with Traefik](deploy/INSTALL.md#install-from-source-with-traefik)
- [Nginx or another reverse proxy](deploy/INSTALL.md#other-reverse-proxies)
- [Update an existing installation](deploy/INSTALL.md#updating-an-existing-deployment)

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

- **Follow a stream.** See the episode, audio and video format, transfer speed and file position. Search past sessions by filename or user.
- **Check Usenet.** Compare provider connections, throughput and errors. Open the library to check a release.
- **Investigate a problem.** Jump from an alert to a provider or indexer, filter logs, or compare addon errors and response times.
- **Set up your dashboard.** Choose from [six themes](docs/themes.md). Show, hide, pin and reorder sections independently on Overview, Streams and Usenet.

The app caches its interface for offline use. You need a connection for monitoring. [Read the user guide](docs/usage.md) for chart meanings, controls and troubleshooting.

## Development

Requires Node.js **22.18+** and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:5173/mobile/`. For live data, start Vite with `AIO_DEV_TARGET=https://aio.example.com npm run dev` instead. This proxies `/api` and `/login`. Use a trusted development network because the dev server listens on all interfaces.

Run the checks from the repository root. The browser suite starts its own fixture server.

```sh
npm run lint
npm test
npm run build
npx playwright install chrome webkit
npm run test:e2e
```

The build writes `dist/`. Browser tests use synthetic data, WebKit and sandboxed stable Chrome. [Testing guide](docs/validation.md) · [Package a release](deploy/INSTALL.md#building-release-archives)

---

[Documentation](docs/README.md) · [Report a security issue](https://github.com/thetoadsage/aiomobile/security/advisories/new) · [AGPL-3.0 license](LICENSE) · [Attribution](NOTICE)
