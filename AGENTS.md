# Browser test instructions

- Maintain a local `memory.md` for project context; keep it Git-ignored and exclude it from commits and release archives.
- Always use `npm run test:e2e` for browser tests.
- Chromium tests use current stable Google Chrome (`channel: 'chrome'`) with `chromiumSandbox: true`. Keep Chrome updated. Do not fall back to bundled Chromium or disable its sandbox to fix launch failures.
- Install test browsers with `npx playwright install chrome webkit`.
- Codex’s execution restrictions and Chromium’s sandbox are separate protections. Do not add persistent permission rules that bypass Codex’s restrictions for browser tests. If macOS prevents a launch, report the failure and use a specifically reviewed one-time run when authorized.
