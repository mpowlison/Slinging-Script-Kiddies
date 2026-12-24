# Slinging Script Kiddies

**Defense was never this offensive.**

[Play online](https://mpowlison.github.io/Slinging-Script-Kiddies/) · [Download the offline game](https://github.com/mpowlison/Slinging-Script-Kiddies/releases/latest/download/Slinging-Script-Kiddies.html) · [Releases](https://github.com/mpowlison/Slinging-Script-Kiddies/releases)

Slinging Script Kiddies is a physics arcade game for desktop and mobile browsers. Launch your security team from a slingshot, topple forts, and knock out every hacker before you run out of defenders.

**Version 2.0.0** features 35 levels across 7 worlds, from the Basement of Doom to Orbital Help Desk. Each of the 8 playable characters has a different power. Use Dave’s espresso boost to punch through a wall, split Priya into three response pods to cover a wider area, or send Gary straight down through a roof.

See the [changelog](CHANGELOG.md) for the release overview.

## Run the game

### Play offline

If you have `dist/Slinging-Script-Kiddies.html`, open it directly in a modern browser and select **Play**. The file includes the game, artwork, fonts, audio, and license notices. You can share it on its own. No installation, server, account, or internet connection is required to play.

If you only have the source code, follow the steps below to run the game or build the offline file.

### Run from source

Install [Node.js](https://nodejs.org/) 22.12+ or 24 with npm. Open a terminal in the project folder containing `package.json` and run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite in your browser. Leave the terminal running while you play. Press `Ctrl+C` to stop the server.

### Build a shareable copy

After `npm ci`, run:

```sh
npm run build
```

The build checks the TypeScript code and produces two ways to play:

- **Standalone file:** Open or share `dist/Slinging-Script-Kiddies.html`.
- **Hosted site:** Serve the entire `dist/` folder, using `index.html` as the entry point. Run `npm run preview` to try the site locally.

## How to play

Choose **Visit Dr. Quack** on the main menu for a voluntary consultation. Walk-ins return you to the menu without changing your progress or replacing a campaign appointment.

Under **Settings → Preferences → Psychiatric Consultation Frequency**, choose:

- **Mandatory Therapy** — Visit before every campaign attempt, including level 1, retries and replays.
- **New Incidents Only** (default) — Visit once before each new campaign level after the first. Pick a reply, then choose **Ignore Advice & Launch** to complete the appointment.
- **Performance Review** — Get advice after each win or loss, then continue to the results. Watching a recording does not trigger another review.
- **Decline Treatment** — Turn off automatic visits. Walk-ins are still available.

1. **Aim:** Drag left from anywhere on the playfield. Pull farther for more power or down for a higher arc.
2. **Launch:** Release to fire your defender.
3. **Activate your power:** Click, tap, or press Space during flight. For Mel, wait for her first bounce, then tap a target to redirect her.

Choose a lead defender in **Crew**. The rest of the team depends on the world. Earn 15 stars to unlock the Intern. Clear all 35 levels to unlock Dr. Quack. His **Breakthrough Session** breaks nearby defenses before he dives toward the nearest hacker.

From the campaign result screen, choose the option to **watch the last replay** to see how your shots played out. Restart the level instead if you want to take the shots yourself.

### Home → MORE

- **Workshop:** Choose **New campaign**, place props and targets, then use **Test level** to try the current layout or **Play campaign** to play the full sequence. **Sandbox ∞** lets you switch defenders and reset individual props or the whole layout. Use **Export JSON** and **Import JSON** to exchange custom campaigns offline. There is no hosted community service.
- **Statistics:** Review campaign totals, including launches and one-shot wins.
- **Clinic History:** Revisit your answers and Dr. Quack’s advice from completed consultations.
- **Challenges:** Choose a level, then try a timed run, fewer shots, disabled abilities, no guides, an Intern-only team, data recovery, a score target, or a five-level winning streak. Choose a level in any of the first six completed worlds for a boss rematch with alternate defenses. In local pass-and-play, two players take turns on the same device. A clear beats a loss, then the higher score wins.

Workshop, replays, and challenges do not advance the campaign. The editor includes network cables, conference phones, shredders, sprinklers, rolling chairs, AC units and delayed UPS explosions.

### Controls

| Action | Keyboard / pointer |
| --- | --- |
| Elevation | Up / Down |
| Power | Left / Right |
| Launch | Enter |
| Ability | Click / tap / Space |
| Zoom | Wheel / pinch |
| Pause or resume | P / Esc |
| Restart | R |
| Master mute | M |

Try a direct hit on a coffee dispenser, printer or overhead counterweight. Collect data and ducks by breaking their bodies. Fast hits raise the multiplier up to 8×. One shot always earns three stars. Otherwise use at most half the team (rounded up) and complete the secondary objective or hit the score target (9,000 times the initial enemy count plus 9,000). Unused defenders and completed objectives earn bonus points. Replay the tutorial from Settings → How to play.

### Settings: saves and preferences

Progress is saved in your browser. Switching browsers, using private browsing, changing the site URL, or moving the offline file may make your save unavailable. Before switching devices, use **Settings → Saves → Export save** to back up progress as JSON. Choose **Import save** to restore it. Export custom campaigns separately in **Workshop**. To erase your local progress, choose **Settings → Reset progress**.

Settings also lets you adjust music, effects, character sounds and camera shake, or toggle mute, the trajectory guide, reduced motion and high contrast.

Under **Settings → Preferences**, remap keys, adjust speed, text and particles, enable tap aiming or automatic powers, show the last shot, or change consultation frequency. Use **Inspect** to see the three-star goals and pan before firing. Tap an object or use Space to examine its condition, then press Enter to return to the sling. After Mel bounces, select a target with the arrow keys and press Enter.

## Verification

- `npm test` runs the Matter.js simulation directly: preview accuracy, stable starting layouts, defender powers, defeat, progression, and a reproducible clear for every level.
- `npm run test:browser -- --edge` exercises desktop and emulated touch controls, navigation, win/loss, keyboard, repeated restarts, storage, and reset in installed Microsoft Edge. For Playwright Chromium use `npx playwright install chromium` once and run `npm run test:browser`.
- After `npm run build`, the 2.0.0 offline check is `npm run test:offline -- --edge`. It opens the standalone file in Edge with networking disabled and checks that the first level can be won without external requests or browser errors.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow.

## Code map

`src/main.ts` coordinates screens and the animation loop. `src/levels.ts` defines the campaign as stacks of bays, free payloads, platforms and suspended props. `src/physics.ts` runs at 120 Hz; `src/materials.ts` and `src/abilities.ts` define impacts and powers. `src/progress.ts` handles scoring, achievements and persistence. Canvas art is in `src/cast.ts`, `src/worlds.ts`, `src/props.ts`, `src/effects.ts` and `src/skyline.ts`; title illustrations are in `public/`. `src/audio.ts` synthesizes the music and effects. `scripts/offline.mjs` packages the Vite output and license notices.

## License

Michael Powlison licenses the original code, artwork, audio, and documentation under the [MIT License](LICENSE). You may modify and redistribute the game, including commercially, provided you include the copyright and permission notices in copies or substantial portions of the work.

Matter.js and the bundled fonts retain their own licenses. The build includes all notices in `dist/NOTICE.txt` and embeds them in the standalone HTML file.
