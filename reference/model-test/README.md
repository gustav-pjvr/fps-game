# Model test reference copies

Copied on 2026-10-23 from `C:\Users\HP 865 G10\Desktop\Model Test - 3D Game`, Gustav's head-to-head test of three models each building a raw-WebGL shooter. The originals there are left untouched; anything this repo ports from them is copied here first, and only these copies are read or edited.

| Folder | Source build | What Hunter 'n Goose takes from it |
|---|---|---|
| `opus-5.5/` | Opus 5.5, "Kepler Deep" | The pulse rifle's design (`models.js`, viewmodel block), its procedural gunmetal, brushed-pipe, hazard-trim and glow materials (`textures.js`), the viewmodel animation (bob, sprint pose, reload mag drop, ammo-reactive glow in `game.js` `renderViewmodel`), and the composite grade (ACES, vignette, grain in `renderer.js`) |
| `gpt-6-astra/` | GPT 6 Astra, "AFTERLIGHT" | The art direction: the dusk palette, the fog matched to the sky, the glowing accents, and the HUD and menu typography (`style.css`, `index.html`, preview screenshots) |

Antigravity's build is not copied: nothing is taken from it.

None of this folder is built or shipped (`tsconfig.json` includes only `src/`). The ported TypeScript lives under `src/`, and `docs/visual-overhaul.md` records what came from where.
