# Contributing to Fuel Transfer

Thank you for checking out **Fuel Transfer**!

## Local Development
1. Clone the repository.
2. Start a local static HTTP server in the project root (for example, `python -m http.server 8000` or VS Code **Live Server**).
3. Open `http://localhost:8000` in your browser.

## Project Structure
- `index.html` — Entry point and menu/modal markup.
- `css/style.css` — Layout, menu, modal, and transition styles.
- `js/main.js` — Canvas HiDPI setup and menu UI bindings.
- `js/game.js` — Main loop, physics, docking, fuel transfer, and level flow.
- `js/levels.js` — Five-level campaign definitions.
- `js/entities/` — Spacecraft, obstacles, and cached space background.
- `js/audio.js` — Synthesized Web Audio API sound effects and ambient drone.
- `js/progress.js` — `localStorage` campaign progression manager.
