# G1456: Harpoon Interferometer

A 2D fantasy adventure & wave-interference puzzle game built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **Phaser 3 (Arcade Physics)**.

## Features
- **Two Playable Levels:**
  - **Level 1: The Cloud Temple** — Beginner-friendly platforming, obstacles, collectibles, wind hazards, mid-level checkpoint, and a single-target Harpoon Interferometer puzzle.
  - **Level 2: The Sky-Whale Temple** — Advanced platforming, tighter timing, stronger wind hazards, and a dual-target Harpoon Interferometer puzzle.
- **Playable Explorer Character:** Procedural 14-frame `64×64` sprite sheet with `idle`, `run`, `jump`, `fall`, `land`, `slide`, and `hit` animations.
- **Harpoon Interferometer Puzzle:** Deterministic wave-interference simulation where players operate a winch-tether mechanism to position wave-splitters and cancel destructive ripples.
- **Audio & Settings:** Procedural Web Audio API background music and sound effects with Master, Music, SFX volume controls, and Mute toggle.

## Controls
- `A` / `D` or `Left` / `Right`: Move
- `W` / `Up` / `Space`: Jump
- `S` / `Down`: Slide
- `Esc`: Pause / Resume
- `R`: Restart Level
- **Mobile:** On-screen touch controls

## Running Locally
Because the game uses standard static HTML/JS/CSS and Phaser 3, you can run it with any static HTTP server:

```bash
# Option 1: Using Python
python -m http.server 8080

# Option 2: Using Node.js (if installed)
npx serve .
```

Then open `http://localhost:8080` in Chrome or any modern browser.

## Static Web Hosting Deployment
Upload `index.html`, `style.css`, and the `src/` directory to any static host (GitHub Pages, Netlify, Vercel, or Cloudflare Pages). No backend or build step is required.
