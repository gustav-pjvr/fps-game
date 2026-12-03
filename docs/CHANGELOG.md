# Changelog

Version shown in the main menu (bottom-right, see `src/core/version.ts`) is derived from this
history. **Scheme (semver-ish):**
- **Major** - a genuine identity or architecture shift (multiplayer's introduction, the rename +
  hosting migration).
- **Minor** - a new feature or game mode.
- **Patch** - a bug fix or small tweak.

Grouped by release-worthy chunks of work, not one entry per commit - see `git log` for the full,
granular history if you need it.

## v5.3.1 (current)

Goose explosions no longer freeze the game, and look like real explosions, 2026-12-03.

- **The freeze.** Every goose blast added a light to the scene and took it away again; each change of
  the light count made the graphics card recompile every lit material, so the first blast of a match
  froze the game for seconds, and again whenever a new number of blasts went off at once (a Horde
  wave). The blast light is now made once at match start and shared with the grenades, so a match
  has no more lights than before. Measured in a test browser: one blast went
  from 15 new shader programs and a 2.3 s frame to none and 0.9 s (that browser's quiet frames are
  0.6 s); three at once from 16 programs and 2.9 s to none and 1.1 s.
- **A real explosion.** Goose blasts (wandering geese, Goose Toss, the Goose Launcher, Horde geese,
  Second Wind) now use the frag's explosion: a white-orange flash, a short fireball, a dark smoke column
  that rises and thins, dirt thrown up, a dust ring, sparks, tumbling debris and a scorch mark, sized to
  the blast's radius. The old glowing sphere and brown cubes are gone.
- **Feathers.** A burst of white and grey feathers is thrown out and drifts down for a few seconds,
  then lies on the ground and fades.
- Tools: `window.__gameDebug.explodeGoose()` and `getProgramCount()`, and `scripts/explosionStall.mjs`
  to measure a blast's frame stall.

## v5.3.0

Rejoin, and the game server built in (switched off until it is hosted), 2026-11-17. As built:
`docs/server-relay-design.md` (section 13.1 is the build status), `server/deploy/README.md`.

- **Rejoin.** A guest whose match ends because the connection dropped gets a "Rejoin Room CODE" button on
  the end screen, and the Multiplayer menu shows "Rejoin CODE" for 90 seconds (the host's reservation),
  returning to the same slot and score. Works for today's peer-to-peer games.
- **The game server (relay), built but off.** A small Node server in `server/` can carry multiplayer
  instead of the host's browser: rooms, codes, slots, routing, rate limits, an access code for invited
  players, and a 30-second resume when a connection drops. Independent security audit done and its
  findings fixed. The live build has no server address yet, so every server control stays hidden and
  play is peer-to-peer exactly as before. Going live is setting the address and deploying, once the
  Oracle server exists.
- **Access code field** on the Multiplayer and Join Room screens (only shown when a server is set).

## v5.2.0

Smoother multiplayer, visible attachments, error reporting, 2026-11-17. As built: `docs/multiplayer.md`,
`docs/attachments.md`, `docs/architecture/core.md` section 7.

- **Other players move smoothly.** Match telemetry showed position updates arriving in uneven gaps (95th
  percentile 83 to 103 ms) and 7 to 34 freezes a minute. Other players are now drawn a moment in the past
  (50 to 150 ms, adapting to the connection) and move between real updates, guessing ahead for at most
  100 ms only when updates stop. Position updates also go out at an even rate when the frame rate dips.
- **Attachments show on other players' guns,** like skins already did.
- **Anonymous error reporting.** Crashes, browser errors, lost graphics and freezes over a second are sent
  to the game's own store (kept 30 days): no name, no room code. Dev builds report nothing.
- **New telemetry number:** visible freezes of other players per minute, the measure for the smoothing.
- `scripts/telemetry-report.mjs` summarises matches, connection quality and errors.

## v5.1.0

Released to the live game on 2026-11-11.

Spatial sound and glass windows, built on `feature/sound-and-glass`. As built: `docs/sound.md`,
`docs/glass.md`. Handover: `docs/sound-glass-handover.md`.

**Sound, rebuilt**

- **Sounds have a place.** Every sound in the world is heard from where it is: left, right, in front,
  behind, above, below. 3D audio for headphones (HRTF) is on by default, with a setting to turn it off.
- **Loud and soft mean something.** Each kind of sound carries its own distance: a gunshot is heard
  across the valley, a footstep for thirty metres. Far sounds are duller and arrive late, and a
  distant shot is mostly its echo.
- **Buildings matter.** A wall between you and a sound makes it quiet and muffled, more for more
  walls; a window muffles less; an open door or a broken window lets it through. Inside a house
  sounds ring in the room, the wind drops, and the outside is dull.
- **A mix that holds.** Weapons, movement, the world, voices and the interface each have a level, a
  limiter keeps a firefight from clipping, and a near explosion pulls the rest down for a moment.
- **Every sound redone or kept on purpose,** and new ones: enemy footsteps and melee, bullets
  striking earth, wood, metal, concrete and glass, bullets passing close, casings, footsteps by
  surface and pace, wind. Every gun has its own report.
- **Settings:** Effects Volume, 3D Audio, Night Mode (evens out loud and quiet).
- **A sound test page** (`/soundlab.html`, linked from Settings, Audio): every sound, from anywhere.

**Glass windows**

- **Every window of a Valley house has glass.** A round leaves a hole where it struck with cracks
  running from it; enough rounds break the pane (six from a pistol, two from a sniper, one shotgun
  blast), and a blade, a frag or an exploding goose breaks it at once. The shards fly, fall and lie
  on the sill and the floor, and the window is open.
- **Glass in play:** bullets pass through and hole it, an intact pane stops a thrown grenade and
  muffles sound, and broken glass crunches underfoot.
- **The same for every player,** including one who joins late, and a house keeps its windows as
  they were left.

## v5.0.0

Released to the live game on 2026-11-11.

The rebuild of the modes, the arsenal and skins, 2026-11-10. As built: `docs/arsenal.md`,
`docs/skins.md`, `docs/king-of-the-hill.md`, `docs/goose-horde.md`, `docs/coop.md`,
`docs/uplink.md`, `docs/showdown.md`. Decisions and their reasons: `docs/fable-rebuild-decisions.md`.

**The arsenal**

- **Nineteen weapons, each its own.** Seven primaries (VR-4 Assault Rifle, Wasp SMG, Kestrel Battle
  Rifle, R60 Light Machine Gun, K14 Marksman Rifle, H12 Shotgun, L7 Sniper Rifle), five secondaries
  (P9 Pistol, S5 Burst SMG, Rook .44 Revolver, Hornet Machine Pistol, Stub 12 Sawn-off), six blades
  (Combat Knife, Talon Karambit, Bushline Machete, Kiri Tanto, Trail Hatchet, Trench Spike) and the
  Goose Launcher. Twelve are new; the old seven were remodelled. All names are fictional.
- **Every model is made in code.** A modelling kit builds each weapon from profiles and solids, with
  moving parts, hands and sights; no weapon model file is loaded any more.
- **Handling that tells them apart.** Damage falls off with distance, recoil kicks up and to a side,
  heavy weapons aim more slowly and slow the player a little. Each weapon has its own reload and
  inspect animation (inspect with G, or D-pad down).
- **Attachments and the Workbench.** A laser sight and a weapon torch, each one designed unit that
  looks the same under every skin, fit only the guns with a rail or a bare barrel for them (nine of
  the thirteen; the pistol carries one at a time). The laser puts a red dot where the gun points;
  the torch moves the player's light from the shoulder to the gun. Neither changes handling, and
  other players do not see them yet. The Skins screen is replaced by the Workbench, one page per
  weapon: the weapon large and turned with the mouse, skins and attachments as two sections under
  it, the rack, in-hand, sights and inspect views over it, and no scrollbars (docs/attachments.md).
- **Reloads keep each hand on its own side.** On the assault rifle, the battle rifle and the
  machine gun the left hand used to pass through the gun to reach a handle on the top or the right.
  The rifle's left hand now slaps the bolt catch on the left of the receiver; the other two are
  racked by the right hand while the left holds the handguard (docs/arsenal-modelling.md).
- **Grenades rebuilt.** A throw is an overarm lob that carries properly; a grenade bounces a few
  times, each lower, then rolls and stops, rolls down a slope and off an edge, and flies the same
  at any frame rate. A frag kills in the open out to about 3.5 m and wounds to 9 m; cover now
  takes its share (legs, chest and head are judged separately) instead of all or nothing, and the
  distance is to the nearest part of the body. The explosion is a flash, a dirt fountain, a dust
  ring along the ground, fragments, clods and a smoke column that hangs for some five seconds
  (docs/grenades.md).
- **Spread and recoil by the kind of gun.** Aimed and still, a gun shoots as straight as the real
  thing (half a minute of angle for the sniper rifle, about four for the assault rifle); the hip,
  movement and a long burst open it up. A burst climbs for its first rounds, then settles and weaves
  from side to side in a pattern that can be learned, and each kick is sized to its cartridge and
  the weight behind it. Shotgun patterns are tighter and barely change when aimed. `docs/gun-handling.md`.
- **Hand and weapon animation fixes.** The inspect (G) no longer swings a forearm across the screen:
  the gun rolls onto its side, then tips muzzle-up, with both hands on it. A knife slash keeps the
  forearm coming from the corner. Sprinting carries the weapon low and to the side where it swung
  across the view. A weapon being put away no longer keeps its sprint tilt.
- **The stray piece beside the guns is gone.** Every gun carried the old torch body (a plain dark
  cylinder with a lens) on its outer group, so it stayed still while the gun turned in a reload or
  an inspect. It is removed; the torch light is unchanged. A unit test now fails if any weapon
  model has a piece floating free of it (`floatingGeometry.test.ts`).
- **Blades have two attacks.** A click and an aimed click are different strikes with their own
  damage, reach, speed and swing; a strike hits each target once (the knife no longer kills in one
  clean hit).
- **New sounds.** Gunshots, reloads and blade swings are synthesised per weapon; the sampled files
  were removed.
- **Others see what you hold.** The weapon and skin in your hand show in other players' view of you.
- **Gun Game** draws from all twelve guns; **Knife Only** uses the blade you have equipped.

**Skins**

- **Six looks for every weapon:** Service, Ranger, Whiteout, Ember, Gilded Goose and Pulse. A skin
  can change colour, material, shape (wraps, a ported muzzle, engraving and a medallion, light lines,
  a peep or reflex sight) and the inspect animation.
- **Aiming never breaks.** A test builds all 114 weapon and skin combinations and checks the sight
  line of each; a browser test photographs every aimed view.
- **A Skins screen** in the main menu to browse, preview (on the rack, in hand, down the sights) and
  equip per weapon. Kept in the browser; other players see your skin.
- **The Loadout** shows all weapons in a grid in the skin each wears.

**King of the Hill**

- **The hill moves.** Stand on it alone to score a point a second; with an enemy on it nobody
  scores. It moves every minute, with a warning. First to 120 wins; kills score nothing.
- **The golden goose is the crown.** It lies in the middle of each new hill: wearing it doubles your
  points, stops you sprinting, and it drops where you die.
- **Four players play two against two.** A team holds and scores together and cannot hurt each other.
- **Final Push** when a side reaches 75%: a smaller hill that moves faster.

**Goose Horde**

- **Twelve waves with an ending,** the same for solo and co-op and sized to the number of players.
  Red brutes take real damage to stop; Mother Goose leads wave 6 and the Matriarch wave 12.
- **Supply drops** earned by the squad's kills: health, a grenade, and in a room ammunition.
- **Co-op: down, not out.** A fallen teammate can be revived (hold E beside them) for 25 seconds,
  and everyone gets back up when the next wave starts. The run is lost only when the whole squad is
  down at once. This replaces the two respawns each player had.
- **Solo: Second Wind** saves you from one death and clears the geese around you; you earn another
  every four waves. Surviving wave 12 wins on an end screen with your numbers.
- **The scoreboard** shows each player's kills.

**Co-op layer**

- **Pings.** Press V (middle mouse, or LB) to mark what you are looking at for your side.
- **Down and revive,** with the fallen player's own small panel instead of a death screen.

**Uplink mission**

- **Operation Uplink, four stages:** breach the first terminal, fetch the data core and carry it to
  the relay, defend the upload against three waves (the last led by the Warden), then extract
  before the timer runs out. An alert level rises through the run and sizes the waves.
- **Two redeploys** before the signal is lost, and a graded end screen.

**Showdown (the Director mode)**

- **Five acts and a finale.** Each act is harder than the last and ends in a breather with a supply
  crate; the fifth ends with the Warden and its escorts. Killing them wins.
- **A score with a multiplier** that climbs while you stay in the fight, two redeploys, and a graded
  end screen.

**Under the hood**

- New network messages: `kothState`, `kothCrownClaim`, `hordeState`, `reviveEvent`, `ping`; two
  optional snapshot fields for the weapon and skin in hand. The game server branch needs a routing
  class for each (listed in `docs/fable-rebuild-handover.md`).
- New browser tests for the modes over several browsers at once (group `modes`), for the skins
  (group `skins`), and for Showdown.

## v4.7.1

Connection telemetry, 2026-11-05. As built: `docs/architecture/core.md` section 7.

- **Multiplayer matches report connection quality.** The anonymous match-end beacon now also
  carries the connection type, the number of players, the median and 95th percentile ping, the 95th
  percentile gap between position updates, freezes per minute, and (for a guest) how long joining
  took. Still no username, room code or anything else that identifies a player.
- **Stored for the first time.** The `MATCH_TELEMETRY` store is now connected on the live site, so
  these numbers become the before-and-after baseline for the planned game server.

## v4.7.0

The underground lab, 2026-11-05. Design and as built: `docs/underground-lab.md`.

- **A door into every watch tower.** The steel door on each tower's core opens (E, synced in
  multiplayer, never opened by enemies) into an old concrete room: a flickering caged bulb, a fallen
  shelf, a crate, a rusted "B3" sign, and a hole in the floor.
- **Dark stairs down.** Three flights (up to five where the ground dips) lead about 10 m below the
  valley through an unlit stairwell. The torch works underground in every weather, Dusk included.
- **The lab.** A reactor hall with two pulsing reactors and a catwalk, a test wing with creatures in
  glass tanks (one tank cracked and empty) and one strapped to an operating table, and a control room
  with glowing consoles. Every tower has its own lab, varied by the map seed. Three pickups wait in a
  full lab.
- **Built to fit every map.** Each lab's direction and depth come from the seed so no two labs
  overlap and every lab stays under at least a metre of earth (full labs on 95.6 percent of towers
  over 500 seeds, smaller fallbacks for the rest). Tower positions are unchanged.
- **Below ground feels buried.** The outdoor light fades, a cold dark haze closes in, the echo
  tightens, a low reactor hum rises near the reactors, and shots across the surface sound muffled.
  The minimap shows players below ground as hollow rings.
- **Rules.** Enemies stay on the surface and wait at the door, and the Director pauses after you have
  been below ground for three seconds. No King of the Hill points underground; uplinks and the
  extraction count only on the surface.
- **Safety.** A player who ever falls below the world is put back outside the nearest tower door.

## v4.6.2

Fog fix, 2026-11-05.

- **Fog matches draw the world again.** On Medium and High graphics a Fog match showed only the sky:
  the torch starts switched off in Fog and never drew its shadow map, yet every lit surface samples
  it, so WebGL rejected every lit draw call ("Mismatch between texture format and sampler type").
  The torch now draws its shadow map once even while off. A unit test fails on the old code.
  The bug dates from v4.4.0, when the Fog torch was added.

## v4.6.1

Watch tower rails and first-person arms, 2026-11-05.

- **No more invisible walls on the watch towers.** Every guard rail running north to south (the
  deck's east and west edges, the west side of the stairwell, and one outer side of each corner
  landing) was solid but drawn as a 20 cm stub with two posts, because the rail drawing assumed a
  rail runs east to west. Those rails are now laid out along their run, so they are drawn full
  length exactly where the player is stopped. Nothing moved: every rail keeps its position and size.
  A unit test fails if a tower rail would be drawn short again.
- **First-person arms wear your suit.** The arms holding every gun, the knife and a grenade were a
  flat olive sleeve and a near-black glove. They now match the player character (the spacesuit):
  a dark suit with warm grey armour plates and cyan-lit trim on the sleeves, and cyan-lit gloves,
  in the suit's own colours read from its model.

## v4.6.0

Menus and aiming, 2026-11-04. As built in `docs/ui-lobby.md` ("Loadout and menus") and
`docs/weapons-combat.md` (last section).

- **Aiming no longer hides the crosshair.** Every gun except the sniper has open iron sights: a
  rear notch and a thin front post whose glowing tip sits on the crosshair, with nothing else above
  the line of aim. The gun also sits a little further from the eye when aimed. A unit test fails if
  any part of a gun rises into the line of aim again.
- **Loadout stacked.** Primary, Secondary, Melee, Reward only and Grenade sit one under the other,
  each with its label on the left. Tiles are landscape and always show the weapon's name.
- **Clearer weapon names.** VR-4 Assault Rifle, H12 Shotgun, L7 Sniper Rifle, P9 Pistol, S5 Burst
  SMG, Combat Knife (was VR-4 Fieldhand, Hedgerow 12, Marchand Longview, Kestrel P9, Sable MP-5,
  Bicknell Trench Knife).
- **Settings in tabs.** General, Audio, Keyboard and Controller, so the panel never scrolls. Sliders
  show their values, the controller options are switches, each graphics preset says what it does,
  and the controller map lists one button per entry.
- **Match Setup.** One Mode choice of four cards (Elimination, Goose Horde, Director, Uplink
  mission) replaces three checkboxes; Enemies and Targets have minus and plus buttons; Cancel and
  Start Match are the same size.
- **Click outside closes a popup** (Match Setup, Settings, Multiplayer, Join Room before joining,
  and the pause menu, which resumes). A room lobby does not, so a stray click never drops a player.
- **No visible scrollbars** anywhere in the game.

## v4.5.0

Music, 2026-11-04. Details and the licence in `docs/music.md`.

- **Lobby music.** Seven recorded tracks play in every menu and the lobby, shuffled so a track you
  have not heard yet always comes before one you have. A new visit picks up where the last one
  left off, and nothing plays twice in a row. It fades in on the first click and out when a match
  starts, and follows the master and music volume sliders.
- **Indoor match music.** A softer recorded track loops under every Facility match and fades with
  pausing and death. The Facility no longer plays the synthesized combat mix on top of it.
- The music files are kept out of the public repository on purpose (the pack's licence forbids
  distributing them); the deployed game carries them.

## v4.4.0

Squad, arsenal and night, 2026-10-26. The design is in `docs/squad-arsenal-night.md`, with the
as-built details in `docs/grenades.md`, `docs/pickups.md`, `docs/enterable-buildings.md`,
`docs/facility-map.md` (sections 12 and 13) and `docs/multiplayer.md` (last section). Planned as
three releases, shipped as one because every part was finished and tested together.

- **3 and 4 players, properly.** Late joiners and rejoiners now get the whole match state (King of
  the Hill carrier, Horde eliminations, live geese and grenades, doors, lamps, the scoreboard). Fixed:
  players joining at the same time missing each other, a player who left during loading staying as
  a ghost, zero-score players missing from the scoreboard, King of the Hill carriers disagreeing,
  Gun Game skipping the launcher finisher, and the host dropping a player who was still loading,
  dead, or stalled on their first frames. Guests now also link to each other directly for movement,
  shots and footsteps (falling back to the host when a link cannot open), and the ping line shows a
  measured ping per opponent. A four-player browser test covers it.
- **Peers can no longer cheat or crash the room.** The host ignores host-only messages from guests,
  every message about a player must come from that player, and numbers are bounded (damage, scores,
  positions, grenade throws, house ids, hello fields).
- **Controller support.** Analog move and look, the full mapping (RT fire, LT aim, A jump, B
  interact, X reload, Y and the D-pad weapons, RB grenade, D-pad up torch, Start pause), play without
  pointer lock, every menu navigable with the pad, pad button prompts, aim slowdown, vibration, and
  settings for sensitivity, invert Y, aim assist and vibration.
- **Grenades.** Pick a frag or a flash in the Loadout; Q (pad RB) throws it, hold to cook with an
  arc preview. Frags bounce, explode with a fireball, smoke, sparks and a scorch, shoot out nearby
  Facility lamps and are blocked by walls. Flashes white out and deafen whoever faces them and blind
  enemies. A danger marker shows enemy frags near you. On in Default, Elimination, Director, Horde,
  Goose Horde, Mission and King of the Hill.
- **Facility doors and breakers.** Sliding doors you open and close with E (enemies and geese open
  them too), and a breaker panel per power zone that kills or restores its lights (emergency lamps
  stay on).
- **Pickups.** Health packs, ammo boxes and grenade crates on both maps, respawning, synced by the
  host.
- **Night.** The torch works on the Valley at Night and in Fog, and solo players can pick the
  weather. Enemies see less in the dark (a light meter by your health shows how visible you are);
  firing, your torch beam or a flash reveal you.
- **Every mode on the Facility.** Goose Toss, King of the Hill, Goose Horde, Horde and Mission.
- **Enterable Valley buildings.** All three house designs have doors, rooms, furniture, real windows,
  stairs in the two-storey block and lamps you can shoot out; enemies and geese come in through the
  doors; the map shows a house's plan once you enter it.
- **Loadout.** Weapons are square tiles showing just the weapon: hover for the name, click for the
  stats; a smaller Grenade section below.

Checks: every part had an independent review by area (networking, grenades, world and AI,
controller and UI) and a re-check of its fixes; all 1237 unit tests pass; each feature's browser test
passed on its branch; the merged build was released without a further browser run (Gustav's call).

## v4.3.1

Facility lamp fix, 2026-10-24.

- **A shot-out lamp stops glowing.** Its light already left the room, but the lamp itself kept
  glowing white: the tint that dims each lamp's glow sat behind a shader define three.js only sets
  in the vertex shader, so it never ran. Lamps now go black when shot out, and live lamps show
  their warm or cool tint instead of plain white. A unit test checks the define against three.js.

## v4.3.0

The Facility, 2026-10-24. The full design is in `docs/facility-map.md`.

- **A new indoor map, the Facility.** Pick it in the solo match setup or, as the host, in Create
  Room. Every match builds a new layout from the match seed: about 16 rooms of different sizes and
  heights around a pillared atrium, looping corridors, crates for cover and a few dark rooms. Every
  player in a multiplayer match gets the same layout. Solo: Elimination and Director. Multiplayer:
  Default, 1 Shot 1 Kill, Sniper Duel, Gun Game and Knife Only (Goose Toss, King of the Hill, Goose
  Horde, Horde and Mission stay on the Valley).
- **Lit like the Kepler Deep test game.** Lamp light is baked into the walls and floors with
  shadows and darkened corners, so rooms have pools of light and dark stretches between them, with
  glowing lamps, light shafts in the tall halls and drifting dust. Players and enemies take the
  light of the room they stand in.
- **A torch on the gun.** On by default on the Facility; F turns it on and off. Other players'
  torches light the rooms too.
- **Shoot out the lights.** Any lamp can be shot out: sparks and glass fall and its light really
  leaves the room, so a room can be made almost pitch dark. Every player sees the same dark rooms,
  including someone who joins late. A solo Restart turns them all back on.
- **The map in the top right shows the facility.** The plan turns with you, rooms you have entered
  show brighter, and in solo moving enemies show as red dots.
- **The knife is a knife.** Alternating slashes, a stab while aiming and a flip when you draw it,
  with a whoosh and a thud on a hit. No more bullet trail, camera kick or gunshot, and other players
  hear a swing instead of a shot.
- **Aiming and FOV fixed.** The gun is now drawn with its own fixed lens, so the FOV setting and the
  aim zoom no longer stretch, magnify or shift it, and every weapon aims down its own sight onto the
  crosshair.

## v4.2.0

Smoother multiplayer, 2026-10-24.

- **Less rubber-banding.** Player positions now travel on their own fast channel that never waits
  for a lost packet to be resent; a lost update is simply replaced by the next one. Kills, damage,
  pickups and score stay on the guaranteed channel. A late position update can no longer pull a
  player back to where they died.
- **Other players are shown closer to where they really are.** Their recent movement and the
  measured ping are used to draw them a little ahead (at most 0.12 s), so moving targets are easier
  to hit.
- **Ping on the HUD.** Under the room code: your ping to the host (the host sees its slowest
  player), with "relay" added when the connection goes through the relay server.

## v4.1.0

The world redesign, 2026-10-24: new towers, houses and terrain, and simpler menu text. The full
record is in `docs/world-redesign.md`.

- **New watch towers.** A concrete core with five steel flights of real stairs around it, flat
  landings at every turn, a grated lookout deck over the whole tower and a roof on posts with a mast
  and a red warning light. The stairs climb cleanly now: the old landings stood half a metre above
  the ramps and two flights leaned into the wall. Towers also stand further apart.
- **New houses.** Three prefab outpost buildings (a bunkhouse, a two-storey block and a workshop)
  in concrete, ribbed cladding and corrugated roofing, with lit windows and lamps at the doors, on
  the same footprints as before. Shots stop exactly where the walls and roofs are.
- **New terrain.** Broad rises and basins, winding spurs and a few ridgelines for cover, with every
  slope walkable. Towns, towers and the spawn sit level in the ground instead of in pits or behind
  steep banks. The ground now shows grass, bare soil, rock on steep banks and gravel round the towns
  and towers.
- **Simpler menus.** Shorter labels, status lines and mode briefings; "Reset Play" is now "Restart",
  and ticking a mode in the match setup greys out the counts it replaces.

## v4.0.0

The visual overhaul, built on 2026-10-23 after Gustav reviewed a three-model 3D game test. A new
identity: a well-made, focused shooter at dusk instead of a goose joke (the goose modes stay
playable). The full record is in `docs/visual-overhaul.md`.

- **A new look: stylised dusk.** A deep teal sky over an amber horizon, a low sun with long
  shadows, haze that takes the horizon's colour, and muted surfaces, so the only strong colour is
  light: weapon glow, objectives, tracers, lit windows. Medium and High add bloom, a colour grade
  and anti-aliasing, and High adds ambient occlusion; Low keeps the palette without the extra
  passes. Night and fog get their own versions of the look.
- **A new arsenal.** Every weapon is rebuilt in one design language: dark gunmetal, brushed
  barrels, hazard trim and cyan glow strips that dim as the magazine empties and turn amber when it
  runs low. The magazine drops out during a reload and the gun tucks in when you sprint. Names,
  stats and saved loadouts are unchanged.
- **New HUD and menus.** An objective panel, a compass with contact ticks, world markers with
  distance, damage direction arcs, a restyled minimap, kill feed and hotbar, and a title screen that
  drifts over the real valley.
- **Uplink, a solo mission.** Bring three watch-tower uplinks online, hold each tower for 40 s
  while waves come for you, then reach extraction. Beams over the towers show what is pending,
  uploading and online, and an end screen sums up your time, kills and damage taken.
- **Detail in the world.** Shaded terrain, soft shadows under every tree, rock, house and tower,
  and windows that glow at dusk and night. Watch towers no longer cut into towns.
- **Sound with depth.** Gunshots and explosions echo off the valley, combat music follows the
  fight in Director and Uplink matches (with its own volume slider), and a heartbeat warns you at
  low health.
- **Full-size characters.** Enemies are SWAT troopers with red visors, other players wear
  spacesuits lit cyan, with real animations: gun up at rest, walking or running by speed, a shot
  for every round fired and a proper death.
- **Fair hitboxes.** Hits are measured against the character you see: the old boxes were nearly
  twice as wide, so near misses counted. Multiplayer now has headshots too, at three times the
  damage, as against enemies.
- **Tracers that fit.** Rounds fly as glowing streaks with a hot core and a fading tail.
- **Accessibility.** Menus are labelled for screen readers and fully usable by keyboard, and
  announcements are spoken.

## v3.10.0

Enemy AI v2 for solo play, built at Gustav's request on 2026-09-15. The full record (plan,
decisions, measurements, and what each step changed) is in `docs/enemy-ai-v2.md`.

- **Enemies take a moment to notice you.** An awareness meter fills while an enemy can see you in
  its view cone: about 0.6 s up close, about 1.5 s at the edge of its range, faster if you sprint.
  They do not see behind them, so you can stand behind one unnoticed.
- **They share what they know.** A sighting, a gunshot, a hit or a comrade's death is shared with
  the squad, and louder weapons carry farther (pistol 30 m up to sniper 60 m).
- **They fight as a squad.** At most two shoot at you at once, one works round your side for a
  crossfire, and the rest hold back and take over when a shooter drops.
- **They use cover.** Enemies pick spots behind tree trunks and house corners within their weapon's
  range, hide there and step out to fire, instead of standing in the open. Rush one and it stands
  and fights instead of backing off to cover.
- **They hunt for you when they lose you.** A search grid tracks where you could have gone, and
  searchers pair up and sweep the likeliest ground for up to 30 s instead of walking to one point
  and waiting.
- **You can read them.** Short radio chirps from the enemy's direction call out "spotted",
  "flanking" and "lost them"; a Ridge Walker lining up a long shot shows a glint and a faint ting
  first; a hit of 25 damage or more staggers an enemy for half a second.
- **New solo mode: Director.** A Match Setup checkbox, off by default. The match starts with two
  enemies and a pacing director sends waves in from behind you and out of sight, reads how hot the
  fight is, and gives you a breather after each peak.
- **Performance:** the AI costs about 0.3 ms per tick at 20 enemies and 0.4 ms at 30. A
  once-a-second performance log is built in (F4, or `?perflog` in the address).

## v3.9.4

Five fixes Gustav asked for on 2026-09-14:

- **Bullets no longer stop in empty air above house roofs.** Each house used to have one collision
  box running all the way up to the roof ridge. Colliders now follow the real roof slopes, measured
  from the house models themselves, so shots that visibly clear a roof pass over it and a player on
  a roof stands on the slope instead of hovering at ridge height.
- **Bushes and rocks spawn again.** They silently stopped appearing after a vegetation density
  change; they now get their own random roll again.
- **Spawn points no longer land inside houses or watch towers.** Every spawn (single-player,
  single-player Goose Horde, multiplayer match start, respawns, the pause-menu unstick respawn, and
  late joiners) steps off any structure. Single-player's fixed spawn point was inside a town on
  about 6% of maps.
- **A kill-limit race can no longer give two different winners.** The host now decides who reached
  the kill limit (or King of the Hill's points) and tells everyone, including the final scoreboard,
  so every player sees the same podium.
- **The single-player smoke tests** are updated for the three-slot loadout (rifle, pistol, knife).

## v3.9.3

Four small fixes from the independent review of v3.9.2:

- A death landing in the brief moment between a respawn and the next game tick (for example a goose
  explosion right at the new spawn point) is now handled like any other death, instead of being
  silently skipped.
- Removing a timed-out player no longer runs the disconnect path twice (which sent a duplicate
  "player left" message).
- A player joining mid-match no longer receives scores for players they can't see, which used to
  make a departed player's score silently drop off that joiner's podium.
- If the mid-match Loadout page ever fails to build, the pause menu's Loadout button can be clicked
  again instead of staying dead for the rest of the match.

## v3.9.2

Multiplayer connection fix plus a verified bug sweep (2026-09-14). Full diagnosis of the connection
problem in `docs/multiplayer.md` ("Players can't join my lobby").

**Connecting to a lobby:**
- Root cause of "other players can't join my lobby": the game had no working TURN relay. PeerJS's
  public relay (`turn.peerjs.com`) no longer exists and the Metered.ca relay was never configured, so
  players on strict networks (managed devices, work/school firewalls, carrier-grade NAT) had no path
  to each other. The dead relay entries are removed; a real relay still needs the Metered.ca
  environment variables set in Cloudflare Pages (see README, "Deployment").
- A join that can't get through now gives up after 25 seconds with a clear "your network is blocking
  peer-to-peer play" message, instead of hanging on "Connecting…" and then claiming "The host
  disconnected."
- The host's lobby explains a failed join instead of showing PeerJS's raw error text, and the host
  automatically re-registers the room code if its connection to the matchmaking server drops
  (previously the code silently stopped working until a reload).
- A dropped matchmaking-server connection no longer ends a guest's running match.
- Messages between players now arrive in the order they were sent.

**Multiplayer fixes:**
- A guest killed by a goose or horde-goose explosion now gets a real death (death screen, kill feed,
  Goose Horde life used). Previously they froze for 3 seconds and silently respawned, so guests in
  Goose Horde effectively had infinite lives.
- Winning multiplayer Goose Horde now ends the match for guests too, not just the host.
- The mode briefing can no longer leave a slower-loading player frozen forever: readiness is re-sent
  until everyone has it.
- King of the Hill: two players pressing E at the same moment no longer deadlocks the golden goose.
- Goose Horde: an eliminated player leaving no longer ends the run while a teammate is still alive,
  and the last survivor leaving now correctly ends it.
- Start Match is no longer locked for 90 seconds after a guest leaves the lobby, and a player who
  left no longer comes back as a frozen "ghost" at match start, on a rematch, or for a late joiner.
- A new player who takes a departed player's slot starts at zero instead of inheriting their score.
- A player who reloads and rejoins before the host notices keeps their slot and score instead of
  being treated as a stranger (or refused as "room full").
- A backgrounded, timed-out player is now actually disconnected (they can rejoin) instead of staying
  invisible while still dealing damage.
- A guest on the podium returns to the lobby if the host closes their tab.
- Kill credit only goes to someone who damaged you in the last 8 seconds.
- Horde geese and ammo crates ignore dead players.
- Gun Game with a kill limit of 1 no longer forces everyone onto the Goose Launcher from spawn.
- Goose Toss: two players grabbing the same goose can no longer orphan a thrown goose mid-air.

**Gameplay fixes:**
- The golden goose's Goose Launcher reward now works after changing loadout mid-match, and its blasts
  (and thrown geese) now damage enemies and targets in single-player.
- Single-player Goose Horde waves now spawn around your respawn point, not your first spawn point.
- A shotgun blast plays one hit-confirm, not up to eight.
- The hotbar and weapon caption update when the Goose Launcher is granted or Gun Game upgrades you.
- The scope and zoom no longer stay up behind the pause menu and death screen.
- The mid-match Loadout page is only built when opened, instead of on every match start.

## v3.9.1

Three fixes from live playtesting of v3.9.0:

- High graphics quality no longer overexposes the scene - the sky environment-map fill was still
  bright enough (even after an earlier reduction) to lift every shadowed surface toward white and
  flatten contrast next to Medium; its intensity is halved again (0.4 -> 0.2).
- The weapon view model now compensates for the FOV setting - the hip/ADS positions were tuned at
  the old fixed 75° FOV, so wider FOVs rendered the gun smaller and visibly floating in front of
  the player instead of held. The offset now scales toward the camera by the FOV tangent ratio,
  keeping the gun's on-screen size and placement as tuned at any FOV. Weapons with a real ADS zoom
  are unaffected while aiming (their authored zoom FOV was already the ADS tuning baseline).
- The Loadout page's rotating character no longer clips against its frame's edges - the preview
  camera is pulled back (~20% smaller on screen); the frame itself is unchanged and the character's
  proportions/idle animation stay identical to in-match.

## v3.9.0

A full 9-phase fix/improvement pass following a comprehensive code review (`docs/CODE_REVIEW.md`),
covering multiplayer stability, enemy AI, Goose Horde balance, architecture, test coverage, design
consistency, new features, and repo hygiene.

**Multiplayer stability fixes:**
- Fixed a real bug where a relayed message's transport-level sender slot was used instead of its
  own embedded `senderSlot`, misattributing position/respawn/goose/score updates from a 3rd/4th
  player to the wrong opponent in 3+ player matches.
- Golden goose now auto-drops when its carrier disconnects, instead of vanishing with them.
- A guest's `Escape`/disconnect during matchmaking no longer corrupts the host's slot bookkeeping;
  disconnected slots are now reliably swept and reused instead of leaking.
- Slot allocation now reuses the lowest freed slot instead of allocating past the 4-player cap.
- Fixed a mode-briefing deadlock where a late-joining player could raise the "everyone ready"
  threshold past what remaining players could ever satisfy.
- Multiplayer Goose Horde now actually ends the match on a co-op win - previously only showed a
  cosmetic toast with no real match-end.
- Dead/eliminated players are no longer targeted by the horde.

**Enemy AI:** added threat perception (enemies react to nearby gunshots and nearby deaths, not just
direct line-of-sight), a fairer aim-error model (wider spread while a target is moving or just
acquired, narrowing the longer an enemy holds aim), and a light flinch response on taking damage -
aimed at reducing the "aimless bot" feel while staying balanced against the player.

**Goose Horde:** fixed flyers diving at their spawn point instead of the live player position, fixed
the horde targeting already-eliminated players, and widened the concurrent-goose cap so later waves
scale further before hitting the cap.

**Architecture:** `Game.ts` shrunk from 2,738 to 2,165 lines by extracting the network message
router (`MatchMessageRouter`), per-mode controllers (Goose Toss, King of the Hill, Gun Game),
`MultiplayerMatchState` (scoreboard/respawn/win-condition), and positional-audio/debug-API helpers
into their own modules.

**Test coverage:** unit tests grew from 66 to 132, adding coverage for weapon ammo/reserve/burst-fire
accounting, the win-condition scan, Horde-elimination convergence, `HordeGooseManager` wave
progression, road-network MST generation, and enemy patrol RNG determinism.

**Design consistency:** the dark tactical/chamfered/accent-green design system (previously only on
a few screens) is now applied consistently across the pause menu, settings, play setup, multiplayer
menu, main menu, and death screen, plus the full HUD (health bars, hotbar, kill feed, announcements,
scoreboard); added a "(you)" scoreboard label so identifying your own row doesn't rely on color
alone; added a `prefers-reduced-motion` guard; added small-viewport layout clamps for the
create-room and loadout screens; added keyboard focus-visible styling and Escape/Enter handling on
menus.

**New features:**
- FOV setting in Settings (previously hardcoded) - also fixed two related bugs found while wiring
  it in: weapon aim was silently overriding any FOV setting every frame, and mouse sensitivity
  scaling used a stale constant instead of the live setting.
- A minimal, privacy-light match-end telemetry beacon (mode, wave/kills, duration, version - no
  player-identifying data) via a new Cloudflare Pages Function.
- Lobby per-player "ready" check before Start Match is enabled.
- `hordeSyncRequest`, closing a gap where a player joining mid-Horde-match had no way to learn the
  current wave/live goose state.

**Repo hygiene:** removed the legacy Netlify hosting config and serverless function (hosting has
been on Cloudflare Pages since v3.0.0); deleted dead exports and a couple of small cleanups
(explicit `void` on a fire-and-forget call, a real `kill()` method instead of a magic-number
`takeDamage(0, -1)`, skipping the now-pointless `gooseSyncRequest` round trip in Horde mode).

## v3.8.1

Same-day fixes/adjustments to v3.8.0's Loadout system, per live feedback:

- Fixed the MP5 firing only one round instead of a 3-round burst - the follow-up rounds were
  routed through the same cooldown gate the opening shot uses to pace *between* bursts, which
  silently blocked them. Now uses a dedicated path that only checks reload/ammo.
- Loadout page: click to equip a weapon instead of dragging it.
- The character preview's circular rim is now a taller rectangle, sized to comfortably fit the
  whole spinning character.
- The equipped Primary/Secondary/Melee readout moved into its own column between the weapon list
  and the character, instead of overlaying the character's rim.
- The weapon list's scrollbar is hidden; a soft fade + chevron now hints when there's more to
  scroll to instead.

## v3.8.0

New Loadout system, replacing the old read-only Inventory panel: a dedicated full page (character
rotating inside a slotted rim, guns listed by category on the left) where players drag weapons into
Primary/Secondary/Melee slots to build their own loadout, which persists locally (same mechanism as
the saved username) and now actually drives which 3 weapons a player spawns with in Default, King
of the Hill, and Goose Horde - single-player and multiplayer alike. A "Loadout" button on the pause
menu lets a player change it mid-match for those same modes, taking effect on their next respawn
rather than instantly. Also new: a burst-fire SMG (MP5, 3 rounds per trigger pull) with its own
distinct procedural model, and a reworked Goose Launcher model (was one cylinder and one box, now a
proper multi-part shape) - see `docs/weapons-combat.md` and `docs/ui-lobby.md` for the full detail
on both.

## v3.7.0

New pre-match mode-briefing screen, per explicit user request: every mode except Default (both
single-player Goose Horde and every multiplayer mode) now shows a 3-4 step explanation of that
mode's rules before the match actually goes live, using a small reusable set of geometric icons
(no sourced screenshots - matches this project's existing "procedural, no external assets for
non-hero elements" precedent) styled to the game's own dark/chamfered/accent-green identity. In
multiplayer, every connected player must individually click Skip - the live "N/M ready" count
shows right on the button itself - before the briefing disappears for anyone; in single-player it
dismisses on the first click, since there's nobody else to wait on. While any player's briefing is
up, `Game.update()`'s new `worldBriefingActive` gate freezes all simulation the same way a finished
match does - no enemy/goose AI, no wave spawner, nothing moves - so the world is only ever truly
"live" once every player has actually entered it. A late join/rejoin mid-match (see
`MultiplayerSession.showModeExplanation`) never shows this screen - only a genuinely fresh match
start or rematch does, since re-gating an already-running match for everyone else would be a
regression, not a feature.

## v3.6.0

- Fixed multiplayer Goose Horde's guest wave counter never updating: `HordeGooseManager.
  currentWave` derived from `waveIndex`, which a follower (guest) client never advances - it now
  mirrors the host's wave number instead, driven by the same `hordeWaveStarted`/`hordeReset`
  broadcasts that already drive the wave-incoming toast.
- Fixed multiplayer Goose Horde never actually ending after every player exhausted their 2
  respawns, letting waves continue indefinitely: a permanently-eliminated player's client stops
  broadcasting `playerSnapshot` (by design, it's done playing), which within
  `MULTIPLAYER_CONNECTION_TIMEOUT_MS` tripped the host's stale-connection sweep into treating that
  silence as a dropped connection - force-removing them from the opponent roster and desyncing the
  "how many total players" count every client uses to detect "everyone's out." Eliminated slots are
  now excluded from that sweep.
- The bonus "golden goose" (the ambient wandering goose that grants the Goose Launcher) is now
  restricted to the default game mode only - previously it spawned in every mode except Goose Toss
  and Goose Horde.
- New Gun Game-specific golden goose variant: whoever is exactly one kill from that match's win
  threshold is forced onto the Goose Launcher and must land the winning kill with it - re-granted
  automatically if they empty its 4 shots without scoring and fall back to their previous gun.

## v3.5.1

- Fixed a real regression from v3.5.0: multiplayer Goose Horde was still resetting wave progress
  to wave 1 on every ordinary death, same as before the limited-respawns/lives system was added -
  which made that system pointless, since a respawn (even with lives left) wiped the run anyway.
  An ordinary respawn now just returns the player to the current wave; only single-player, which
  has no lives system, still resets to wave 1 on death.

## v3.5.0

Multiplayer Goose Horde overhaul, per explicit user request:

- **Harder, longer**: multiplayer now runs its own 15-wave table, noticeably steeper than
  single-player's 10-wave one at every comparable wave (higher starting counts, faster speed ramp,
  jumpers/flyers introduced earlier) - a co-op squad can bring more firepower to bear than a single
  player, so it needed to actually feel that way.
- **Always-visible wave counter**: a persistent "Wave X / Y" indicator, single-player and
  multiplayer alike, instead of only the fading spawn toast.
- **Limited lives**: each player gets 2 respawns (3 lives total) before being permanently
  eliminated for the rest of the run; once every currently-connected player is eliminated, the
  whole co-op run ends in a loss.
- **No accidental co-op scoring**: friendly fire (or any player-vs-player death) no longer awards
  points or a free heal in this mode - there's no kill-limit win condition here anyway, and
  rewarding a teammate's death was never the intent.
- **Limited ammo + ammo drops**: multiplayer Horde weapons now carry a finite reserve beyond their
  first magazine (reloads draw from it instead of refilling for free) instead of the unlimited
  reloads every other mode keeps. Green ammo crates spawn near players (never more than 3 at once,
  slow-ish cadence), auto-collected by walking over one, refilling whatever weapon is currently
  held - shown on both players' minimaps as green dots.

## v3.4.4

- Multiplayer Goose Horde co-op now matches single-player: any player's death immediately restarts
  the whole run from wave 1 for everyone (host-authoritative, broadcast so every client clears its
  own view of the current flock rather than waiting for stray geese to be cleaned up one at a
  time). Previously multiplayer just respawned the fallen player and kept the run going.

## v3.4.3

Goose Horde cleanup pass, per user request:

- Single-player Horde no longer spawns the regular enemy/target roster (was already correct, but
  re-verified alongside this batch since it's the same "only the wave attacks you" premise).
- Single-player Horde now spawns the player at a random point on the map instead of the fixed
  single-player spawn ("not the middle") - both at match start and every time `resetPlay()` runs
  (the death screen's Respawn button/pause menu's Reset Play).
- Neither the ambient wandering goose flock nor the bonus golden goose spawn during Goose Horde
  anymore, single-player or multiplayer - "only the waves" now holds in both.
- Dying in single-player Horde now restarts the whole challenge from wave 1 (clearing any
  in-progress wave immediately) instead of continuing wherever the run left off.

## v3.4.2

- Widened the lobby Inventory panel into two side-by-side columns (4 weapons on the left, the rest
  on the right) instead of one long vertical list requiring scrolling - same widen-not-lengthen
  fix already applied to CreateRoomScreen earlier, per user request.

## v3.4.1

- The Goose Launcher wasn't visually distinguished from a normal loadout weapon in the lobby
  Inventory screen. Added a gold rim/glow and a "★ REWARD WEAPON" badge to its card so it reads as
  something earned, not picked. Also removed Goose Toss's zero-damage/no-model 'unarmed'
  placeholder from the Inventory list entirely (it was rendering as an empty card with nothing to
  show - it was never meant to be a real showcased weapon).
- The bonus golden goose's gold tint was applying to every material on its mesh, including its
  black eyes, so at a glance it could read as a featureless gold blob rather than a recognizable
  bird. Eyes now stay dark; everything else (body, wings, beak, legs) is gold.

## v3.4.0

- Added the bonus "golden goose" - single-player and multiplayer alike, every mode except Goose
  Toss (whose unarmed loadout has no way to shoot it). Exactly one lives on the map at a time,
  spawning at a random point after a random delay, with a big center-screen banner announcing it.
  It still takes 2 hits to kill like any wandering goose, but doesn't explode or deal damage on
  death - instead, whoever lands the FINAL hit is instantly equipped with a new weapon: the Goose
  Launcher. In multiplayer, hit attribution is tracked properly even when two different players
  land the two hits - only the second (killing) shot's player gets the reward.
- Added the Goose Launcher: a real ballistic weapon (not instant hitscan) that fires exploding
  geese, reusing the same flight/explosion machinery Goose Toss's pickup-and-throw already proved
  out. Exactly 4 shots, no reload - once empty, it automatically disappears and whatever weapon was
  equipped before returns. Deliberately powerful (a near-guaranteed kill within its blast radius),
  since it's a rare, hard-earned, strictly limited reward. Kills with it count toward the shooter's
  score in multiplayer through the normal damage/kill-credit pipeline, exactly like a Goose Toss
  throw - but (per explicit design intent) dying to an ordinary wandering goose on the field still
  never counts, unchanged.

## v3.3.1

- Fixed a real bug: switching weapons (scroll wheel or number key) could fire an unintended,
  ammo-costing shot on the newly-drawn weapon with no actual button press. Root cause: the
  switch-in-progress flag flips false the same tick its holster/draw animation finishes, and fire
  was checked again immediately afterward that same tick - if the player was still holding the
  fire button from before the switch (e.g. scrolling weapons while the mouse button is still down
  from the previous one), an automatic weapon's "is fire held" check read true with no fresh press
  at all. Weapon switches (and Gun Game's kill-upgrade) now lock fire on the new weapon until the
  button is actually released.
- Fixed invisible, disruptive collision around houses - the collider was sized from the house
  model's raw bounding box, which includes roof eaves/overhangs extending past the walls a player
  actually perceives as "the house," so both movement and bullets were blocked by empty-looking air
  a short distance past the visible structure. Shrunk the collider footprint 15% so it sits inside
  the walls instead of at the outermost roof edge. (Watch towers were audited too - their colliders
  already match their visual geometry exactly, no equivalent fix needed there.)
- Shotgun rebalance per user feedback ("not great"): damage per pellet raised 10 → 13 (max per-shot
  damage 80 → 104, now capable of a point-blank one-shot kill where most/all 8 pellets land, still
  situational at range where only a fraction connect) and reload time cut 2.6s → 1.8s (previously
  the slowest reload of any weapon, compounding on top of the already-low 6-round magazine and
  short effective range for no real balance reason).

## v3.3.0

Four new features landed together as one batch - minor bump (new modes/mechanics, not a bug fix).

- **Explosion knockback**: every goose explosion (Goose Toss throws, a wandering goose's own
  death, and Goose Horde's contact explosions below) now physically pushes nearby players back,
  with strength falling off linearly by distance like damage already does. The player controller
  is a kinematic capsule with no dynamic-body physics to lean on, so this is a manually-decaying
  knockback velocity layered on top of normal movement (`Player.applyKnockback`), not a real
  Rapier impulse - same shape as how recoil already layers a temporary camera kick on top of aim.
- **Match weather** (multiplayer host setting, Day/Night/Fog): purely cosmetic/atmospheric, picked
  alongside kill limit/goose difficulty/game mode. Night dims and cools the sun, hides the
  procedural Sky mesh in favor of a flat dark background (the Sky shader has no day/night uniform
  to swap), and raises ambient fill so it stays playable. Fog swaps in a second, much denser
  `FogExp2` - deliberately not a retune of the existing distance-culling fog, which is tuned for a
  different job (concealing the world edge, not atmosphere).
- **King of the Hill mode** (multiplayer): players spawn with the full arsenal, equidistant from a
  golden goose at the map's exact center (the same ring `pickMultiplayerSpawnPoints` already
  builds around that point). Picking it up (E) locks out firing - not reloading, aiming, or
  switching - until it's dropped with the fire button or the carrier dies, at which point it's
  left at that spot for anyone to grab. Holding it scores 1 point/second, shown as a live point bar
  on the HUD (first to 90 wins).
- **Goose Horde mode** (single-player toggle + multiplayer co-op): 10 progressively harder waves of
  aggressive geese that chase the player(s) down and explode on contact instead of wandering
  passively. Each wave escalates count, chase speed, and the mix of three flavors - plain walkers,
  "jumpers" that burst into a fast lunge within close range, and "flyers" that dive straight down
  from the sky - climaxing at wave 10 (30 geese, double base speed, 60%/40% jumper/flyer mix). A
  horde goose dies in exactly one hit from any weapon, unlike the normal wandering goose's two.
  Multiplayer reuses the same host-authoritative spawn/snapshot/hit/explode pattern already proven
  for Goose Toss's ambient flock, so every player sees the same geese in the same place.

## v3.2.2

- Fixed a real multiplayer bug: a guest whose connection dropped could leave a permanently stuck
  RemotePlayer standing in the match, un-killable and un-removable, because the host relied
  entirely on the browser's own WebRTC disconnect detection, which doesn't always fire promptly
  (or at all) for an abrupt tab close. The host now also tracks each opponent's last received
  message and proactively treats prolonged silence as a disconnect.
- Fixed `HostRoster.sweepExpiredReservations`'s return value being silently discarded, meaning a
  fully-expired rejoin reservation never broadcast final cleanup.

## v3.2.1

- Fixed the knife's inventory thumbnail rendering blank - it has no sourced `.glb` model (built
  procedurally, like the lobby goose), and the thumbnail renderer only handled loaded GLTF models.

## v3.2.0

- Multiplayer kill limit is now a free number input (1-100) instead of a fixed 10/15/25 preset
  list, in both the room-creation screen and the post-match rematch panel.

## v3.1.0

- Fixed multiplayer opponent gunshots all sounding like the same generic noise regardless of
  weapon - the network message was sending the weapon's display name instead of its internal id.
- Added a "Respawn" button to the multiplayer pause menu - an unstuck escape hatch for a player
  spawned inside geometry. Gated behind 5 continuous seconds of the pause menu being open (closing
  it resets the timer) so it can't be used to instantly escape a losing fight, and deliberately
  doesn't touch health/ammo/score.

## v3.0.0 - Rename to Hunter 'n Goose, migrate off Netlify

- Renamed the game (main menu title, browser tab, README) from "FPS Game"/"Goose-Buster" to
  **Hunter 'n Goose**.
- Migrated hosting from Netlify (ran out of free build credit) to Cloudflare Pages, including
  porting the TURN-credential serverless function to Cloudflare's Pages Functions format and
  fixing a `package-lock.json`/`npm ci` mismatch along the way.
- Added a wandering decorative goose (same mesh as the in-match one) to the lobby scene, walking a
  continuous loop around the character.
- `docs/NOTES.md`'s single 2500+ line chronological log split into one file per system
  (world-generation, enemy-ai, weapons-combat, multiplayer, goose-buster, ui-lobby, performance,
  changelog-foundations) plus a proper `README.md`.
- UI fixes from live playtesting: illegible white-on-white dropdown option lists (missing
  `color-scheme:dark`), a match that opened on the pause menu instead of already playable, and the
  Create Room screen requiring scrolling (widened + reorganized into two columns).

## v2.3.0 - Post-launch playtest batch

- Root-caused and fixed a severe bug where returning to the lobby after a multiplayer match could
  leave the page permanently broken until reload (a Rapier WASM double-dispose crash).
- Added a "Nuke" goose explosion difficulty tier (near-guaranteed instant death) and rebalanced the
  other three tiers.
- Added four multiplayer game modes, host-picked pre-match: 1 Shot 1 Kill, Sniper Duel, Gun Game,
  Knife Only.
- Multiplayer opponent gunshots given their own, more generous audio falloff range so close-range
  fights sound as loud as they should; added networked footstep sounds.
- A motion/animation pass across every lobby and HUD screen (panel entrance sweeps, podium
  stagger, HUD hit-flash, minimap pulse), replacing what had been a completely static UI.

## v2.2.0 - Goose-Buster mini-game

- Added the exploding goose mini-game: a wandering NPC that takes exactly 2 hits to kill, then
  explodes with distance-based falloff damage. Spawns at match start and again whenever a player
  dies. Host picks an explosion difficulty (Easy/Normal/Extreme) for multiplayer.
- Host-authoritative multiplayer sync for the goose (the first networked NPC this project had),
  plus playtest fixes: guests missing the initial goose spawn, the pause menu freezing the
  simulation in multiplayer, and a real performance bug (uncached expensive terrain-height sampling
  per goose per frame).
- Denser world generation; the old crate-stack roof-climb exploit removed entirely.

## v2.1.0 - Multiplayer polish and 4-player lobbies

- Extended multiplayer from strictly 1v1 to host-relay star-topology lobbies of up to 4 players,
  with mid-match rejoin support.
- Fixed a multiplayer opponent skin bug and a pause-menu invincibility exploit.
- Added a TURN server fallback (via a serverless proxy) so players behind stricter NATs can
  actually connect to each other.
- Added standalone watch towers, real usernames, a podium match-end screen, and positional gunshot
  audio.
- Tightened the map for closer-range engagements; random (not fixed) multiplayer spawn points.

## v2.0.0 - Multiplayer

- Multiplayer introduced: room-code connection layer over WebRTC (PeerJS), shared world/movement
  sync, combat sync (damage/death/respawn/scoring), win condition, match-end screen, and rematch.

## v1.5.0 - Lobby redesign, performance tooling, visual realism

- Redesigned the lobby UI with a tactical-shooter visual language (dark theme, chamfered panels,
  accent green, Chakra Petch display font) instead of a generic dark web-app look.
- Added an in-game FPS overlay and a local performance-check script/doc, since this project's own
  dev sandbox renders via software GPU and can't answer real performance questions itself.
- A visual realism pass: shadows, image-based lighting, PBR terrain, muzzle flash, a proper death
  sequence, weapon motion, plus a Graphics Quality setting (Low/Medium/High) applied live.
- Long-shot hit callouts (50m+); tree canopies now actually stop bullets via sensor colliders.

## v1.4.0 - Enemy AI overhaul

- A full enemy AI rework across five phases: goal-directed patrol, aggro/line-of-sight state
  transitions (idle/alert/chase/search), fair ranged combat, a player knife weapon plus an
  upgraded universal enemy melee fallback, and measurement-driven combat tuning.
- Per-archetype enemy loadouts (kiter/rusher/generalist), each with distinct behavior.

## v1.3.0 - World generation systems

- Deterministic zone-based world generation: towns and forests placed per-seed, guaranteed minimum
  counts, roads connecting town buildings, ladder climbing.
- Random per-match world seed; denser forests/towns; larger inventory previews.

## v1.2.0 - Pre-match lobby, world bounds, vegetation and buildings

- A real pre-match lobby: match settings, an inventory showcase, configurable enemy/target counts.
- World bounds, ground texture, sky shader, and fog; instanced vegetation (trees, bushes, rocks);
  non-enterable buildings from a modular Kenney kit.
- Fixed the respawn/death flow, added a Return to Lobby option, auto-reload, and real weapon sound
  effects (several of which had been swapped/mislabeled).

## v1.1.0 - Content pass and real assets

- Real CC0 weapon/enemy/target assets in place of placeholder geometry.
- Hotbar, per-weapon visuals, visible tracers, player health/death, enemies that fight back, hit
  confirmation, a reload visual cue, and a practice-reset (T key) for fresh entities/ammo/health.
- The first Playwright e2e suite, which immediately caught a critical player self-hit bug.

## v1.0.0 - Initial single-player FPS

- The foundational build, phase by phase: pointer-lock free-fly camera, Rapier physics with a
  grounded player controller, procedural terrain, chunk-streamed open world, the first hitscan
  weapon, aim-down-sights/scope, weapon switching, and shootable targets/enemies.
