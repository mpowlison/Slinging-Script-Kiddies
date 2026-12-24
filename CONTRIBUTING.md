# Contributing to Slinging Script Kiddies

## Local setup

Use Node.js 22.12+ or 24 with npm. From the directory containing `package.json`, run:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. See the [README code map](README.md#code-map) for where gameplay, rendering and packaging live.

## Making changes

- Keep each change focused. For a gameplay fix, include the level, character, input sequence and expected result so others can reproduce it.
- For campaign changes, check starting stability and add a reproducible clear to `tests/simulation.ts`. Check both pointer and touch input for interface changes.
- Keep the standalone game playable without network access. Bundle required assets and their license notices. Workshop campaigns are exchanged as local JSON files, not through a hosted community service.
- When changing persistence, test existing saves as well as new ones. Check Settings save backups separately from Workshop campaign exports. Use a disposable browser profile for reset and import tests.

## Verification

Run the simulation suite, browser checks and build before testing the standalone file:

```sh
npm test
npm run test:browser -- --edge
npm run build
```

With Microsoft Edge installed, the 2.0.0 offline test command is:

```sh
npm run test:offline -- --edge
```


The test opens `dist/Slinging-Script-Kiddies.html` offline, wins the first level and checks for browser errors and unexpected requests. Rebuild after source changes so the test exercises the latest code.

For Playwright Chromium instead of Edge, run `npx playwright install chromium` once, then use `npm run test:browser` and `node tests/offline.mjs` without Edge flags.

## Submitting a change

Describe what changed, why, and which checks you ran. Note any skipped checks and include screenshots for visible changes. Update the [README](README.md) and [changelog](CHANGELOG.md) when player-facing behavior changes.
