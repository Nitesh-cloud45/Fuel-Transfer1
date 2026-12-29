# Architecture

- `index.html` — Canvas host and menu/modal overlays.
- `css/style.css` — Responsive 16:9 stage, menu styling, focus states, and fade transitions.
- `js/main.js` — HiDPI canvas setup and UI bindings.
- `js/game.js` — Game loop, docking, fuel transfer, stability, damage, and win/loss flow.
- `js/renderer.js` — HUD bars, transfer beam, damage flash, explosion, and end overlays.
- `js/audio.js` — Synthesized Web Audio API SFX and ambient music.
- `js/progress.js` — `localStorage` campaign progression manager.
- `js/levels.js` — Five-level campaign data.
- `js/entities/` — `fuelShip.js`, `receiverShip.js`, `obstacle.js`, `spaceBackground.js`.
