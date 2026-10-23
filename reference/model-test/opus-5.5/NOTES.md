# Kepler Deep

A first-person sci-fi shooter that runs in the browser on a WebGL2 renderer written from scratch.
It uses no libraries, has no build step and loads no external files. Every texture, mesh and sound is generated in code.

**To start:** double-click `index.html`. It needs a browser with WebGL2 (current Chrome, Edge or Firefox).
Loading takes a second or two while the textures are generated and the lighting is baked.

## How to play

Main power on the derelict research station Kepler Deep is down, and its security machines have turned hostile.

1. **Restore power at the three reactor consoles:** one each in the Cargo Bay, the Coolant Lab and the Reactor Chamber.
   Walk up to a console, face it and press **E**. Each console sets off the alarm, and reinforcements arrive from out of sight.
2. Once all three are online, **the sealed security door** on the east side of the Central Atrium opens.
3. **Reach the extraction lift** in the Extraction room and step onto the glowing pad. You win.

You lose if your vitals reach 0. Health regenerates slowly, but only up to 30. Health packs (white boxes with a red cross) restore 35.
Ammo cells (glowing cyan canisters) add 45 charges. Destroyed enemies sometimes drop either one.

The radar in the top right is a motion tracker. It maps the rooms you have explored and shows moving hostiles as red blips.
It also shows console objectives as cyan diamonds, and the lift as a green square once it opens. Objective markers stick to the rim when they are out of range, so they always point the way.

There are two enemy types:
- **Sentry drones** hover at medium range, strafe, and fire slow plasma bolts that you can dodge.
  Their eye flares red and they beep just before they fire. Shooting the eye does extra damage.
- **Stalkers** are fast six-legged crawlers. They rear up and screech, then lunge. Back-pedal and shoot, or jump onto a crate.
  Head shots do extra damage.

There are three difficulties on the title screen: Recruit, Operative (normal) and Veteran.
At the end you see your time, kills, accuracy, damage taken and a rating.

## Controls

| Key | Action |
|---|---|
| Mouse | Look |
| W A S D / arrow keys | Move |
| Shift | Sprint (can't fire while sprinting) |
| Space | Jump (you can climb onto low crates) |
| Left mouse | Fire the pulse rifle (fully automatic) |
| R | Reload / recharge |
| E | Use a console |
| F | Toggle the flashlight |
| Esc or P | Pause (settings, restart, quit) |

The settings cover mouse sensitivity, FOV, volume, invert Y, bloom, render quality and an FPS counter. They are saved in localStorage.

## How the renderer works (`js/renderer.js`, `js/glutil.js`, `js/math.js`)

- **Maths:** a small hand-written library (`math.js`) of vectors, column-major 4x4 matrices, perspective and FPS view matrices, and a seeded PRNG.
- **One vertex format** with 22 floats per vertex: position, normal, tangent, UV, material layer, baked light, baked light direction, AO and emissive colour.
  Every lit mesh uses it, so one shader draws the whole scene.
- **Materials** are two `TEXTURE_2D_ARRAY`s with 16 layers of 256x256:
  - albedo in sRGB, with an emissive mask in the alpha channel
  - tangent-space normal, with gloss in the alpha channel

  They are generated procedurally (`textures.js`) from tileable value-noise fBm plus painted shapes: bevelled panels, rivets, tread plates, hazard stripes, vents, grating and so on.
  Normal maps are derived from the height fields. The textures use mipmaps and anisotropic filtering.
- **Baked lighting** (`levelgeo.js`): the level is built from subdivided patches, about 76k vertices.
  At load time each vertex gathers light from about 70 static point lights, with shadows found by ray-marching through the level's solid geometry.
  It also gets ambient occlusion from 14 hemisphere rays, and a fill term that stands in for bounced light.
  Each vertex stores a dominant light direction as well, so normal maps and Blinn-Phong specular still react to the baked lights (a "directional lightmap", but per vertex).
  The whole level is a single draw call.
- **Dynamic lighting:** the shader handles up to 16 per-pixel point lights per draw (muzzle flashes, plasma bolts, drone eyes, consoles, the reactor and explosions) plus the player's flashlight as a spotlight.
  Dynamic objects also receive the static lights that can see them, found with a ray check and cached.
- **Pipeline:** the scene renders to a 4x MSAA RGBA16F buffer, which is resolved.
  A bright pass then feeds a three-level separable Gaussian bloom.
  The final composite applies ACES tone mapping, vignette, film grain, chromatic aberration and a red edge pulse on damage, desaturation on death, and fades.
- **Other passes:**
  - the weapon viewmodel, drawn after clearing depth, with its own projection
  - instanced billboard particles: sparks stretched along their velocity, tracers, smoke, plasma, dust motes
  - additive "volumetric" light-shaft cones under the lamps in the tall rooms
- **Fallbacks:** if float render targets are missing, it falls back to RGBA8. If multisampled float buffers are rejected, it drops MSAA.

## What else is in it

- **Collision** (`level.js`): the player is a circle against grid walls, door slabs and axis-aligned boxes.
  It slides along walls, steps up small heights, and can stand on crates. There are ceilings, gravity and jumping.
- **AI** (`enemies.js`):
  - a breadth-first flow field towards the player, recomputed when the player changes cell, so enemies path through doors
  - line-of-sight checks, a view cone and hearing (gunfire wakes nearby enemies)
  - idle wandering
  - drone range-keeping, strafing and telegraphed shots
  - stalker weaving, wind-up and lunge
  - enemies open doors when they chase you
- **Animated doors** split and slide into the walls. The security door glows red until it unlocks.
- **Animated set dressing:** the reactor core and lift pulse, console holograms, procedurally animated stalker legs, debris physics.
- **Sound** (`audio.js`): everything is synthesised with Web Audio.
  - 3D HRTF panning and a generated convolution reverb
  - weapon, reload, impacts, explosions, doors, footsteps, drone hums, stalker screeches, alarms and UI
  - an ambient drone with distant metallic clanks, a combat pulse that rises as enemies hunt you, and a heartbeat at low health
- **HUD and menus:** objective list and timer, vitals and ammo panels, a dynamic crosshair, hit and kill markers, damage direction arcs, a room-name banner, messages and an interaction prompt.
  There are loading, title (with a slow fly-through behind it), pause, settings and end screens.

## Testing

I was not allowed to open the game in a browser, so I tested it in Node with these scripts in `tools/`. None of them is needed to play.

- **`smoke_test.js`** loads every game script against mocked WebGL2, DOM and Web Audio, then plays scripted sessions:
  - walking and shooting
  - aimed kills on a drone and a stalker
  - activating all three consoles and the waves they trigger
  - walking through the unlocked security door
  - winning on the lift
  - dying
  - a long AI run

  It also rejects any non-finite value passed to GL.
- **`bake_test.js`** checks the map: it prints it as ASCII, checks that every cell is reachable and that no spawn is inside an obstacle, and prints lighting statistics per room.
- **`dump_images.js`** writes PNGs of the generated textures and of the baked floor lighting. I inspected them by eye.

## Decisions I made on my own

- **Setting:** a sci-fi station with a three-console objective, then extraction. The goal is clear, and the alarm waves give tension.
- **WebGL2 only.** Texture arrays, MSAA renderbuffers, instancing and float targets made the renderer much simpler. Without WebGL2 the game shows an error.
- **Baked per-vertex lighting** with a dominant direction instead of shadow maps. This gives soft shadows and AO from about 70 lights at almost no runtime cost.
- **The FOV setting is horizontal at 16:9** and is converted to a vertical FOV.
- **Health regenerates only up to 30**, so health packs still matter.

## Known limitations and unfinished parts

- **The shaders have never compiled on a real GPU** in this environment. I reviewed them by hand, and all the JavaScript ran headlessly, but the final look (exposure, light balance, bloom strength) was tuned by calculation, not by eye.
  If a shader fails to compile, the loading screen shows the error, and the browser console shows the shader source with line numbers.
  Exposure is set in `Game.render` (`exposure: 1.45`).
- **Dynamic lights cast no shadows**, so a muzzle flash can faintly light the far side of a thin wall. Static lights do cast shadows.
- **Opening a door doesn't change the baked lighting**, which treats doors as open.
- **No crouch, no weapon switching and no save games**: there is one level and one weapon.
- **The level is a single floor.** Height variety comes from different ceiling heights, crates and the reactor.
- **Smoke particles aren't depth-sorted.** They are dim, so it's rarely visible.
