# Cyberly

Cyberly is a mobile-first browser game that helps people practise spotting and responding to common cyber-fraud attempts. Its scenarios use fictional accounts, numbers, messages, and reporting flows.

> **Prototype status:** The home screen, hero selection, level map, and Level 1 are present. Level 1 is the only playable level; the remaining levels are planned in [`GAME_DESIGN.md`](GAME_DESIGN.md). Level 1 is still awaiting its unbriefed-player acceptance test.

## Screenshots

Current app screens at a 360px mobile viewport:

| Home | Hero selection |
| --- | --- |
| ![Cyberly home screen](docs/screenshots/home-mobile.png) | ![Hero selection screen](docs/screenshots/hero-selection-mobile.png) |

| Level map | Level 1 incoming call |
| --- | --- |
| ![Level map](docs/screenshots/level-map-mobile.png) | ![Level 1 incoming practice call](docs/screenshots/level-1-call-mobile.png) |

## Features

- Mobile-first home, hero selection, and chapter map.
- A simulated Level 1 phone call with fictional caller details, choices, meters, score, stars, and a scam card.
- English and Hindi UI and Level 1 text.
- Local-only progress: completed levels, best scores and stars, unlocked levels, and earned scam cards are saved in the browser.
- No backend, real calls, external scenario links, or transmission of player data.
- Responsive layouts, keyboard-operable controls, and reduced-motion support in the existing screens.

## Tech stack

- Vite 6
- TypeScript
- Plain HTML and CSS, rendered with browser DOM APIs
- JSON for level and localized content
- `localStorage` for on-device progress and preferences

The project has no runtime package dependencies. Vite and TypeScript are development dependencies.

## Requirements

- Node.js 20 or newer
- npm (the repository includes `package-lock.json`)

## Install and run

```bash
git clone https://github.com/PratikPawar020403/cyberly.git
cd cyberly
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173/`.

To test from a phone on the same Wi-Fi network, start Vite with:

```bash
npm run dev -- --host 0.0.0.0
```

Then open `http://<computer-LAN-address>:5173/` on the phone. Vite prints the available network URL when it starts.

## Build and preview

```bash
npm run build
npm run preview
```

`npm run build` runs the TypeScript project build and creates the production bundle in `dist/`. `npm run preview` serves that bundle locally. `dist/` is generated output and is not committed.

## Project structure

```text
content/
  level-map.json                 Chapter and level map data
public/
  content/levels/                Level rules and scene flow
  content/level-text/en/         English scenario text
  content/level-text/hi/         Hindi scenario text
  images/                        Runtime artwork
  fonts/                         Bundled font
src/
  content/ui-copy.ts             Shared English and Hindi UI labels
  home-screen.ts                 Home screen
  level-engine.ts                Generic JSON-driven level engine
  main.ts                        Navigation and screen integration
  progress-store.ts              Local progress persistence
  style.css                      Responsive app styles
docs/screenshots/                README screenshots
GAME_DESIGN.md                   Game design and build tracker
```

## Contributing

1. Read [`GAME_DESIGN.md`](GAME_DESIGN.md) before changing game content or rules.
2. Keep level flow and consequences in JSON, with player-facing English and Hindi text in the matching language files.
3. Keep scenarios fictional. Do not add real personal or financial data, real links, real phone calls, or network reporting.
4. Keep changes focused and avoid committing generated output, local browser traces, credentials, or `.env` files.
5. Before opening a pull request, run `npm ci` and `npm run build`. Check changed screens at a 360px viewport and include updated screenshots when a visible screen changes.

GitHub Actions runs the production build for pushes and pull requests. There is not yet a separate automated unit-test or lint script.

## License

No license has been selected for this repository yet. Until one is added, do not assume that the code or artwork is available for reuse.
