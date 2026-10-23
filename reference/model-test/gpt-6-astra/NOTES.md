# AFTERLIGHT — The last signal

## Run

Double-click **index.html**, then click **ENTER THE STATION**. Use a desktop browser with WebGL enabled. No server, installation, internet connection, npm, build process, or downloaded assets are needed. Keep `index.html`, `style.css`, `renderer.js`, and `game.js` together.

## Your objective

Restore the **Garden**, **Foundry**, and **Archive** relays in any order. Follow their amber world markers, or open the station map. Approach a relay and press **E** when the interaction prompt appears. Once all three are online, reach the green **UPLINK** marker at the northern extraction gate to win. Losing all suit integrity ends the expedition; the ending screen offers a fresh attempt.

Security drones patrol the station, pursue you through its passages, and fire visible projectiles after charging their orange cores. Use cover, shoot them, or dash past their fire. Relay activation attracts reinforcements.

## Controls

| Input | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look |
| Left mouse, hold or click | Fire pulse carbine |
| Shift | Sprint |
| Space | Directional dash; forward if stationary |
| E | Restore a nearby relay / extract at the gate |
| R | Recharge the weapon |
| Tab | Toggle the live map; combat continues |
| Esc | Pause and release the mouse |
| M | Toggle sound |

The pause screen includes Resume, Restart, sound, quality, and controls. Switching away from the browser pauses the game. If a browser refuses mouse capture, the game automatically enables **right-button drag to look**, with left mouse still firing; an on-screen message explains this fallback. Resume attempts normal capture again.

## Field notes

- The carbine has 12 shots and unlimited rechargeable energy. An empty cell recharges automatically. A partially used cell also recharges after a short idle period. Manual recharging takes 1.3 seconds.
- Dashing moves roughly four metres, grants brief protection, and recharges in 3.3 seconds. It respects walls and obstacles.
- Green pickups restore 24 integrity. Relays restore 25 integrity, refill the cell, and release a pulse that damages nearby drones.
- After eight seconds without damage, suit integrity slowly recovers up to 50. Pickups and relays can restore it to 100.
- The map marks nearby enemies. The world markers show relay distances. Active relays have green vertical beacons.
- Select LOW quality in the title or pause screen if needed. Audio starts only after a user gesture and can be muted.

## What was built

An original, complete first-person salvage shooter in a deserted science-fiction station beneath an eclipse. The level includes an arrival platform, a monumental animated antenna, an overgrown garden, a capacitor foundry, an archive courtyard, and a final uplink gate. All areas are connected and collidable. The level includes two drone variants, reinforcements, health pickups, a modeled animated weapon, recoil, hit confirmation, sparks, pulse rings, projectile trails, damage feedback, mission notices, a live map, menus, and win/loss statistics.

The setting, name, art direction, layout, combat rules, balance, and controls were chosen autonomously as requested. Everything was authored within this workspace. No engines, libraries, models, textures, sounds, web tutorials, or other projects were used.

## Renderer

`renderer.js` implements a raw **WebGL 1** renderer from scratch:

- Custom vectors, column-major matrices, projection, camera transforms, and inverse-transpose normal transforms.
- Procedural cubes, beveled boxes, cylinders, cones, octahedra, and toruses. The environment is baked into one vertex buffer containing **19,124 triangles**. Dynamic objects use shared meshes and individual model transforms.
- Custom GLSL shaders for directional diffuse lighting, specular highlights, ambient fill, relay point lights, a camera-mounted light, emissive surfaces, and distance fog.
- A 2048 × 2048 packed-depth shadow map for the static environment, with filtered shadow comparisons. No extension-dependent depth textures are required.
- Shader-generated stone grain, panel seams, floor tiles, sand variation, and an eclipse sky. The interface grain uses inline procedural SVG noise; no image asset is loaded.
- Off-screen scene rendering, quarter-resolution bright extraction and separable bloom, followed by edge-aware smoothing, color adjustment, vignette, grain, and damage/dash effects.
- A separate depth-cleared weapon pass. The high-quality resolution is capped at 1.5× device scale; LOW reduces resolution further.

`game.js` implements the procedural level, game state, input, audio, and simulation. Player and enemy movement use circle-versus-box collision with small movement substeps to prevent tunneling, including during dashes. A grid search routes alerted drones through open passages. Shooting uses ray/sphere intersections limited by ray/box wall hits. Enemy bolts test the swept movement segment against walls and the player.

All sound is synthesized with Web Audio oscillators, filtered generated noise, gain envelopes, and stereo panning. There are no recordings or audio files. Scripts load with ordinary script tags; the game uses no fetch, XHR, modules, or external requests.

## Verification

Tested from a **local `file://` URL in Microsoft Edge**, using only an optional Node built-in DevTools-protocol test harness:

- Native mouse capture, real browser movement/look/fire input, map, pause, and resume.
- The right-drag mouse fallback was also exercised in headless Chromium, which rejected native pointer capture in this environment; looking and firing still worked.
- All three relays and the extraction gate reachable by navigation paths.
- Solid wall collision, including a 100-metre attempted movement and wall-limited rays.
- Weapon damage, recharging, dash distance, and dash protection.
- Real enemy projectiles damaging and eventually defeating an idle player.
- Relay activation cannot be counted twice; victory, loss, and restarting reset correctly.
- A full simulated expedition using movement, navigation, and combat completed all three relays and reached extraction **without teleporting or replenishing health through test code**.
- High/low graphics modes, a 1280 × 640 laptop layout, and 1440 × 900 captures.
- No JavaScript exceptions or WebGL errors during the checks. The browser displayed approximately 60 FPS in the inspected scenes; performance depends on hardware.

`verification-results.json` contains the recorded main run; `verification-fallback.json` records the fallback input check. `preview-menu.png`, `preview-game.png`, `preview-win.png`, and `preview-laptop.png` are browser captures. `verify.mjs` is an optional developer test utility, not a game dependency. It connects to an already-running test browser on local debugging port 9223, or the port in `CDP_PORT`. The mutation hooks exist only when the game URL has `?test` appended.

## Unfinished / intentional limits

No required features are unfinished. This is one self-contained desktop keyboard-and-mouse level. Touch controls, saved progress, multiplayer, and additional levels are outside its scope. Static scenery casts mapped shadows; moving enemies and effects do not cast additional dynamic shadows. Browser compatibility was exercised in Edge, not every WebGL-capable browser. Loss of the WebGL device displays a reload message.

Temporary `.browser-test` and `.browser-native-test` folders remain from verification because automatic approval review blocked their recursive deletion. Both test browsers were closed. These profiles are not used by the game.
