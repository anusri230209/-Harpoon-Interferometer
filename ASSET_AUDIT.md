# G1456: Harpoon Interferometer — Visual Asset Audit

## Current Status
All current textures (`adventurer`, `stone_tile`, `obs_barrier`, `obs_pillar`, `obs_trap`, `col_crystal`, `col_token`, `col_fragment`, `temple_gate`, `sky_whale`, `cloud_bank`, `wind_streak`, `dust_dot`) are **procedurally generated via HTML5 Canvas** in `src/phaser/SpriteGenerator.js`.

## Missing / Needed Illustrated Assets
To achieve the target hand-painted 2D fantasy adventure look (*Ori* / *Hollow Knight* inspired), replace the procedural canvas textures with transparent PNG/WebP sprite sheets and painted parallax layers in:
- `assets/backgrounds/` — Painted sky, distant mountain ranges, and atmospheric haze layers for Level 1 & Level 2.
- `assets/environments/` — Detailed floating temple islands, waterfalls, ancient arches, and sky-whale cloud docks.
- `assets/characters/` — High-resolution transparent PNG sprite sheet for the explorer (Idle, Run, Jump, Fall, Land, Slide, Damage, Puzzle Interaction).
- `assets/platforms/` — Illustrated stone platforms, broken bridges, and suspended walkways.
- `assets/obstacles/` — Detailed pillars, traps, and ancient mechanical obstacles.
- `assets/collectibles/` — Illustrated energy crystals, golden tokens, and fragments.
- `assets/puzzle/` — Illustrated harpoon winch, tether cables, wave splitters, and receivers.
- `assets/ui/` — Illustrated fantasy buttons, crest/logo, and HUD frames.
