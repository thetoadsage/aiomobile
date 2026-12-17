# Testing AIOMobile

Run these commands from a clean checkout with Node.js 22.18 or newer and npm.

```sh
npm ci
npm run lint
npm test
npm run build
```

The build checks TypeScript, bundles the app into `dist/` and generates the service worker. Build again after source changes so browser tests exercise the latest files.

## Browser setup

```sh
npx playwright install chrome webkit
npm run test:e2e
```

The suite serves the built app with synthetic dashboard responses. It uses WebKit and stable Google Chrome with `chromiumSandbox: true`. Keep Chrome current. If a host blocks startup, report the restriction and run on a permitted host with the sandbox enabled.

For a focused check, run `npm run test:e2e -- stream-media.spec.ts --project=webkit`. The [Playwright configuration](../playwright.config.ts) defines both browser projects.

### Screenshot tests

Some tests write screenshots into the checkout. Review `git status --short` after a run. The [gallery test](../tests/e2e/readme-screenshots.spec.ts) generates fixture PNGs, including the Indexers and Settings examples. The six main README screenshots are separate device JPEGs. Check for usernames, identifiers, credentials and private addresses before publishing new captures.

## Check a deployment

- Verify the [public route and asset types](../deploy/INSTALL.md#check-the-installation). A healthy container alone cannot confirm proxy routing.
- Sign in on the target device. Open a stream and compare its title and track details with the original filename and stored Media Info.
- Switch tabs, background the app and return. Check that live readings resume and interrupted charts leave a gap.
- Check that a saved layout survives reopening the app. Verify the Home Screen app separately from Safari.

Use fixtures for **Stop** and **Clear retained logs**. Both affect other users on a real server.

## Recorded checks

| Build | Evidence |
| --- | --- |
| `98649d02d8483989` · Dec 17, 2026 | Lint, type checks, production build, 96 unit tests and nine focused WebKit checks passed. The deployed files matched the build. The operator confirmed live playback labels on a phone. |
| `03719f73411a3626` · Dec 16, 2026 | Full fixture runs passed 129 Chrome and 128 WebKit tests. WebKit skipped one duplicate screenshot case. |

These counts belong to specific builds. [Earlier test results and deployment records](https://github.com/thetoadsage/aiomobile/blob/df1077ca8844783678bde8ba02b7fc2b2ff6384c/docs/validation.md) remain available in Git history.
