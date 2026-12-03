import * as THREE from 'three';
import { Renderer } from './Renderer.ts';
import { InputManager } from '../input/InputManager.ts';
import { Loop } from './Loop.ts';
import { PhysicsWorld } from '../physics/PhysicsWorld.ts';
import { Player } from '../entities/Player.ts';
import { RemotePlayer } from '../entities/RemotePlayer.ts';
import { EntityManager } from '../entities/EntityManager.ts';
import { GooseManager } from '../entities/GooseManager.ts';
import { ThrownGoose, throwSegmentBlocked } from '../entities/ThrownGoose.ts';
import { HillView } from '../entities/HillView.ts';
import { KothHud } from '../ui/kothHud.ts';
import { AmmoDropManager } from '../entities/AmmoDropManager.ts';
import { HordeGooseManager } from '../entities/HordeGooseManager.ts';
import { HORDE_BOSSES, SECOND_WIND_RULES, SUPPLY_CRATE, type HordeBossId } from '../entities/hordeRules.ts';
import { SquadController } from './modeControllers/SquadController.ts';
import { DownedOverlay } from '../ui/downedOverlay.ts';
import { BonusGooseManager } from '../entities/BonusGooseManager.ts';
import { BuildingManager } from '../world/BuildingManager.ts';
import { RoadManager } from '../world/RoadManager.ts';
import { getWatchTowerPositions, isPointInsideWatchTower, WatchTowerManager } from '../world/WatchTowerManager.ts';
import { WATCH_TOWER_ROOF_TOP } from '../world/towerDesign.ts';
import { computeTowerLabs } from '../world/towerUnderground.ts';
import { towerDoorId } from '../world/houses/valleyHouseIds.ts';
import { valleyFallRecovery } from './valleyFallRecovery.ts';
import { ChunkManager } from '../world/ChunkManager.ts';
import { VegetationManager } from '../world/VegetationManager.ts';
import { sampleHeight, setHeightOverride } from '../world/TerrainGenerator.ts';
import { clearUnderground, floorBelow, isBelowGround, isUnderground, setCutZones } from '../world/underground.ts';
import { UndergroundLights, easeUndergroundAmount, undergroundLightTarget, undergroundLook, undergroundVisible } from '../world/undergroundLights.ts';
import { FacilityWorld } from '../world/facility/FacilityBuilder.ts';
import { LampBreakEffect } from '../world/facility/lampBreakEffect.ts';
import {
  cellCentre,
  encounterPoints,
  generateFacilityLayout,
  isSpawnBlocked as isFacilitySpawnBlocked,
  OPEN,
  playerStart,
  type FacilityLayout,
} from '../world/facility/facilityLayout.ts';
import { FacilityNav } from '../world/facility/facilityNav.ts';
import { FacilityObjects } from '../world/facility/FacilityObjects.ts';
import { FacilityInteraction } from './facilityInteraction.ts';
import { Enemy, setEnemyDoorGate, setEnemyEntrance, setEnemyFloor, setEnemyNavigator } from '../entities/enemies/Enemy.ts';
import { crossesClosedDoor, facilityBlocksThrow, facilityCeilingAt, facilityFloorPoints, facilityGoosePlacement, facilityHordeSite } from '../world/facility/facilityModes.ts';
import { WeaponManager } from '../weapons/WeaponManager.ts';
import { WEAPON_DEFINITIONS } from '../weapons/definitions.ts';
import { encodeAttachments, loadStoredAttachments } from './attachments.ts';
import { loadStoredSkins } from './skins.ts';
import { ImpactMarkers } from '../combat/ImpactMarkers.ts';
import { LaserDot } from '../combat/LaserDot.ts';
import { MuzzleFlash } from '../combat/MuzzleFlash.ts';
import { setTorchLensLit } from '../weapons/models/attachments.ts';
import { Tracers } from '../combat/Tracers.ts';
import { ExplosionEffect } from '../combat/ExplosionEffect.ts';
import { Hud } from '../ui/hud.ts';
import { DamageArcs } from '../ui/damageArcs.ts';
import { WorldMarkers } from '../ui/worldMarkers.ts';
import { MissionState, missionMapMarkers, REDEPLOYS, type MissionEvent, type MissionPlayer, type MissionView } from './mission/missionState.ts';
import { missionGrade } from './mission/missionGrade.ts';
import { MISSION_HEADLINES, MISSION_MARKER_LABELS, missionObjective, redeployScreen } from './mission/missionText.ts';
import { UplinkBeacons } from '../world/UplinkBeacons.ts';
import { CONSOLE_STAND_RADIUS, CORE_HOVER_HEIGHT, facilityOperationSites, facilityStandBlocked, standPointNear, TOWER_STAND_RADIUS, valleyOperationSites } from '../world/missionSites.ts';
import { applyArchetypeLook } from '../entities/enemies/archetypeLook.ts';
import { FACILITY_CONSOLE_HEIGHT } from '../world/facility/facilityConsoles.ts';
import { bearingDeg } from '../ui/compass.ts';
import { Hotbar } from '../ui/hotbar.ts';
import { ScopeOverlay } from '../ui/scope.ts';
import { HitMarker } from '../ui/hitMarker.ts';
import { DamageVignette } from '../ui/damageVignette.ts';
import { DeathScreen, type MissionResult } from '../ui/deathScreen.ts';
import type { MultiplayerMatchEndResult } from '../ui/matchEndScreen.ts';
import { WeaponCaption } from '../ui/weaponCaption.ts';
import { LongShotCallout } from '../ui/longShotCallout.ts';
import { KillFeed } from '../ui/killFeed.ts';
import { GooseAnnouncement } from '../ui/gooseAnnouncement.ts';
import { BigAnnouncement } from '../ui/bigAnnouncement.ts';
import { HordeHud } from '../ui/hordeHud.ts';
import { ShowdownHud } from '../ui/showdownHud.ts';
import { ShowdownState, type ShowdownEvent } from '../entities/enemies/director/showdown.ts';
import { ModeExplanationScreen } from '../ui/modeExplanationScreen.ts';
import { Minimap, type MinimapPlayerDot } from '../ui/minimap.ts';
import { ValleyHouseMapLayer } from '../ui/valleyHouseMapLayer.ts';
import { FACILITY_MAP_RADIUS, FacilityMapLayer } from '../ui/facilityMapLayer.ts';
import { MultiplayerHud, scoreboardRows } from '../ui/multiplayerHud.ts';
import { PauseMenu } from '../ui/menu/PauseMenu.ts';
import { SettingsPanel } from '../ui/menu/SettingsPanel.ts';
import { castHitscan } from '../combat/hitscan.ts';
import { isDamageable } from '../combat/damage.ts';
import { computeExplosionDamage, computeKnockbackStrength } from '../combat/explosion.ts';
import { INDOOR_MATCH_TRACK, SoundEngine } from '../audio/SoundEngine.ts';
import { FpsMeter } from './FpsMeter.ts';
import { PerfOverlay } from '../ui/perfOverlay.ts';
import { PerfLogger, type PerfContext } from './perfStats.ts';
import { ObstacleRegistry } from '../entities/enemies/tactics/obstacleRegistry.ts';
import { GlintMarkers } from '../combat/GlintMarkers.ts';
import { PacingDirector, type DirectorOptions, type WaveBias } from '../entities/enemies/director/pacingDirector.ts';
import { pickReinforcementSpawns, type SpawnOptions } from '../entities/enemies/director/reinforcementSpawner.ts';
import { archetypeNamed, WARDEN, type EnemyArchetype } from '../entities/enemies/archetypes.ts';
import { ENEMY_HEAD_OFFSET_Y } from '../entities/enemies/EnemyBody.ts';
import { mulberry32 } from '../utils/rng.ts';
import {
  ENEMY_DIRECTOR_DECAY_PER_SECOND,
  ENEMY_DIRECTOR_FADE_EXIT,
  ENEMY_DIRECTOR_INITIAL_COUNT,
  ENEMY_DIRECTOR_INTENSITY_PER_DAMAGE,
  ENEMY_DIRECTOR_INTENSITY_PER_KILL,
  ENEMY_DIRECTOR_KILL_RADIUS,
  ENEMY_DIRECTOR_MAX_ALIVE,
  ENEMY_DIRECTOR_PEAK_MAX,
  ENEMY_DIRECTOR_PEAK_MIN,
  ENEMY_DIRECTOR_PEAK_THRESHOLD,
  ENEMY_DIRECTOR_RELAX_MAX,
  ENEMY_DIRECTOR_RELAX_MIN,
  ENEMY_DIRECTOR_RETRY_DELAY,
  ENEMY_DIRECTOR_RUSHER_WAVE_SHARE,
  ENEMY_DIRECTOR_SNIPER_WAVE_SHARE,
  ENEMY_DIRECTOR_SPAWN_BEHIND_HALF_ANGLE_DEG,
  ENEMY_DIRECTOR_SPAWN_CANDIDATES,
  ENEMY_DIRECTOR_SPAWN_MAX_RADIUS,
  ENEMY_DIRECTOR_SPAWN_MIN_RADIUS,
  ENEMY_DIRECTOR_SPAWN_MIN_SPACING,
  ENEMY_DIRECTOR_SPAWN_RAYS,
  ENEMY_DIRECTOR_SPAWN_VIEW_MARGIN_DEG,
  ENEMY_DIRECTOR_WAVE_INTERVAL,
  ENEMY_DIRECTOR_WAVE_SIZE,
  ENEMY_GLINT_LEAD_TIME,
  ENEMY_HEIGHT,
  WORLD_EDGE_RAMP_START,
  ZONE_EDGE_MARGIN,
} from './config.ts';
import type {} from './gameDebugApi.ts';
import {
  ENEMY_RANGED_TRACER_COLOR,
  ENEMY_RING_BASE_RADIUS,
  type GooseExplosionDifficulty,
  GOOSE_MAX_CONCURRENT,
  GOOSE_RADIUS,
  GOOSE_THROW_MAX_LIFETIME_SECONDS,
  GOOSE_TOSS_EXPLOSION_KNOCKBACK_STRENGTH,
  GOOSE_TOSS_EXPLOSION_MAX_DAMAGE,
  GOOSE_TOSS_EXPLOSION_RADIUS,
  GOOSE_TOSS_MAX_CONCURRENT,
  GOOSE_TOSS_SPAWN_INTERVAL_SECONDS,
  GOOSE_LAUNCHER_EXPLOSION_KNOCKBACK_STRENGTH,
  GOOSE_LAUNCHER_EXPLOSION_MAX_DAMAGE,
  GOOSE_LAUNCHER_EXPLOSION_RADIUS,
  GOOSE_LAUNCHER_PROJECTILE_SPEED,
  HORDE_AMMO_DROP_PICKUP_RADIUS,
  HORDE_PLAYER_SPAWN_MAX_RADIUS,
  HORDE_PLAYER_SPAWN_MIN_RADIUS,
  HORDE_STARTING_RESERVE_MAGAZINES,
  HORDE_WAVE_TABLE,
  KOTH_POINTS_TO_WIN,
  HILL_SITE_SEED_OFFSET,
  type MatchWeather,
  type MatchMap,
  MULTIPLAYER_CONNECTION_POLL_INTERVAL,
  MULTIPLAYER_KILL_CREDIT_WINDOW_MS,
  MULTIPLAYER_MAX_PLAYERS,
  MULTIPLAYER_RESPAWN_DELAY,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  PLAYER_SNAPSHOT_SEND_INTERVAL,
  SPAWN_STRUCTURE_CLEARANCE,
  SPAWN_X,
  SPAWN_Z,
  SUN_SHADOW_LIGHT_DISTANCE,
  SUN_SHADOW_BIAS,
  SUN_SHADOW_CAMERA_FAR,
  SUN_SHADOW_NORMAL_BIAS,
  SUN_SHADOW_ORTHO_HALF_EXTENT,
  APP_VERSION,
} from './config.ts';
import { getWorldSeed, randomizeWorldSeed, setWorldSeed } from './worldSeed.ts';
import { findClearSpawnPoint, pickRandomRespawnPoint, type SpawnBlockedCheck } from './multiplayerSpawn.ts';
import { isOpponentSilent, restartOpponentForRejoin } from './opponentLiveness.ts';
import { DEFAULT_GAME_MODE, grenadesEnabled, resolveWeaponLoadout, modeUsesCustomLoadout, type GameMode } from './gameModes.ts';
import { GrenadeSystem } from '../combat/grenades/GrenadeSystem.ts';
import { GrenadeEffects } from '../combat/grenades/GrenadeEffects.ts';
import { grenadeNetworkFor } from '../combat/grenades/grenadeNetwork.ts';
import { withBlastTargets } from '../combat/grenades/grenadeTargets.ts';
import { MISSION_EXPLANATION, MODE_EXPLANATIONS, SHOWDOWN_EXPLANATION } from './modeExplanations.ts';
import { equippedGrenade, loadStoredLoadout } from './loadout.ts';
import { LoadoutScreen } from '../ui/menu/LoadoutScreen.ts';
import { Settings } from '../settings/Settings.ts';
import { probeOcclusion, probeStats } from '../world/soundProbe.ts';
import { poseFromQuaternion, type Vec3Like } from '../audio/spatial.ts';
import type { ListenerSpace } from '../audio/occlusion.ts';
import type { Surface } from '../audio/surfaces.ts';
import { BREAK_POWER, hitPower } from '../world/glass/glassPane.ts';
import { GlassSyncTracker } from '../network/glassSync.ts';
import { GRAPHICS_QUALITY_PRESETS, type GraphicsQualityPreset } from '../settings/graphicsQuality.ts';
import type { MultiplayerMatchStartParams, MultiplayerSession } from '../network/MultiplayerSession.ts';
import { DAMAGE_EVENT_MAX_AMOUNT, HOST_SLOT, helloSupportsMap, type PlayerSlot } from '../network/protocol.ts';
import { LampSyncTracker, parseLampList } from '../network/lampSync.ts';
import { summarizeConnection } from '../network/connectionStats.ts';
import { createSendClock } from '../network/stateOrder.ts';
import type { ActiveMultiplayer, RemoteOpponent } from '../network/multiplayerMatchTypes.ts';
import { routeMatchMessage, type MatchMessageContext } from '../network/MatchMessageRouter.ts';
import { MatchTelemetryAccumulator, buildMultiplayerTelemetryExtras, renderStallsPerMinute, type MatchTelemetryExtras } from '../network/matchTelemetry.ts';
import { isHordeAllEliminated, MultiplayerMatchState } from '../network/MultiplayerMatchState.ts';
import { GooseTossController } from './modeControllers/GooseTossController.ts';
import { KingOfTheHillController } from './modeControllers/KingOfTheHillController.ts';
import { playsInTeams, spreadSites, type HillPlayer, type HillSite } from './modeControllers/hillState.ts';
import { GunGameController } from './modeControllers/GunGameController.ts';
import { FACILITY_LOOK, type LookPreset } from '../render/look.ts';
import { Flashlight, RemoteTorches, remoteTorchesAvailable, torchAvailable, torchCastsShadow, torchOnByDefault } from '../render/Flashlight.ts';
import { flashLightsPlayer, visibility } from '../entities/enemies/playerVisibility.ts';
import { createMatchPickups } from '../pickups/createMatchPickups.ts';
import { grenadeSupplyFrom } from '../pickups/pickupEffects.ts';
import type { PickupSystem } from '../pickups/PickupSystem.ts';

const SPAWN_HEIGHT_OFFSET = 2;
/** What updateUndergroundLight reads on a Facility match, which builds no watch towers. */
const NO_TOWERS: readonly never[] = [];
const NO_LAMPS: readonly never[] = [];

/** The pacing director's own seeded stream (enemy AI v2 step 6), at the offset the design reserved
 * for it: clear of every other world-seed offset (see EntityManager's COORDINATOR_SEED_OFFSET). It
 * drives both the director's rolls and where its reinforcements are drawn. */
const DIRECTOR_SEED_OFFSET = 419;
/** Reinforcements stay inside the same bound every other spawn keeps (zones, towers, the encounter
 * ring): short of the world's edge ramp, never on the edge mountain or past the last chunk. */
const DIRECTOR_SPAWN_MAX_WORLD_RADIUS = WORLD_EDGE_RAMP_START - ZONE_EDGE_MARGIN;
const DIRECTOR_OPTIONS: DirectorOptions = {
  intensityPerDamage: ENEMY_DIRECTOR_INTENSITY_PER_DAMAGE,
  intensityPerKill: ENEMY_DIRECTOR_INTENSITY_PER_KILL,
  decayPerSecond: ENEMY_DIRECTOR_DECAY_PER_SECOND,
  peakThreshold: ENEMY_DIRECTOR_PEAK_THRESHOLD,
  peakMin: ENEMY_DIRECTOR_PEAK_MIN,
  peakMax: ENEMY_DIRECTOR_PEAK_MAX,
  fadeExit: ENEMY_DIRECTOR_FADE_EXIT,
  relaxMin: ENEMY_DIRECTOR_RELAX_MIN,
  relaxMax: ENEMY_DIRECTOR_RELAX_MAX,
  maxAlive: ENEMY_DIRECTOR_MAX_ALIVE,
  waveSize: ENEMY_DIRECTOR_WAVE_SIZE,
  waveInterval: ENEMY_DIRECTOR_WAVE_INTERVAL,
  retryDelay: ENEMY_DIRECTOR_RETRY_DELAY,
  rusherWaveShare: ENEMY_DIRECTOR_RUSHER_WAVE_SHARE,
  sniperWaveShare: ENEMY_DIRECTOR_SNIPER_WAVE_SHARE,
};
const DIRECTOR_SPAWN_OPTIONS: SpawnOptions = {
  minRadius: ENEMY_DIRECTOR_SPAWN_MIN_RADIUS,
  maxRadius: ENEMY_DIRECTOR_SPAWN_MAX_RADIUS,
  behindHalfAngleDeg: ENEMY_DIRECTOR_SPAWN_BEHIND_HALF_ANGLE_DEG,
  candidates: ENEMY_DIRECTOR_SPAWN_CANDIDATES,
  rays: ENEMY_DIRECTOR_SPAWN_RAYS,
  // The sight check aims at an enemy's head: capsule centre above the ground, plus the head offset.
  headHeight: ENEMY_HEIGHT / 2 + ENEMY_HEAD_OFFSET_Y,
  minSpacing: ENEMY_DIRECTOR_SPAWN_MIN_SPACING,
};

/** One reinforcement as getDirectorDebug reports it. */
interface DirectorSpawnRecord {
  readonly x: number;
  readonly z: number;
  readonly playerX: number;
  readonly playerZ: number;
  readonly forwardX: number;
  readonly forwardZ: number;
  /** The spawner's verdict: no clear line from the player's eye when it was checked. */
  readonly hidden: boolean;
  /** Fresh check once placed: inside the player's view and with a clear line to its real head. */
  readonly onScreen: boolean;
}
const TARGET_RING_BASE_RADIUS = 15;
/** Facility encounters keep this far from the player's start (docs/facility-map.md). */
const FACILITY_ENCOUNTER_AVOID_RADIUS = 14;
/** How fast the hemisphere fill follows the baked probe under the camera, per second. */
const FACILITY_PROBE_DAMP_RATE = 4;

/** A Facility match's world (docs/facility-map.md): the built geometry with its baked light, the
 * layout it came from, and the single-player start that every reset returns to. */
interface FacilityMatch {
  readonly world: FacilityWorld;
  readonly layout: FacilityLayout;
  readonly start: { x: number; z: number };
  /** The minimap's plan of the layout (section 8). */
  readonly mapLayer: FacilityMapLayer;
  /** Sparks and glass from shot-out lamps (section 11). */
  readonly lampBreak: LampBreakEffect;
  /** Doors and breaker panels (section 12). */
  readonly objects: FacilityObjects;
}
/** No opponents: the single-player Facility minimap only shows the plan and enemy blips. */
const NO_OPPONENTS: ReadonlyMap<PlayerSlot, MinimapPlayerDot> = new Map();
/** Desired arc distance between neighboring spawns once a ring's base radius is too cramped for its count. */
const RING_SPACING = 2.2;
/** Entities spawned per batch before yielding a frame, so large match sizes don't spawn as one long stall. */
const SPAWN_BATCH_SIZE = 4;
/** While this client has clicked Skip on the mode briefing and is still waiting on others, it
 * re-broadcasts its readiness this often (see resendModeExplanationReady). */
const MODE_EXPLANATION_READY_RESEND_SECONDS = 1;

export interface MatchConfig {
  enemyCount: number;
  targetCount: number;
  gooseDifficulty: GooseExplosionDifficulty;
  map: MatchMap;
  /** Single-player's weather choice (PlaySetupModal); a multiplayer match reads it from its session. */
  weather: MatchWeather;
  /** Single-player only (see PlaySetupModal) - multiplayer's equivalent is gameMode==='gooseHorde'
   * instead (unused/false here for a multiplayer match, same as enemyCount/targetCount's zeros). */
  hordeMode: boolean;
  /** Single-player only (see PlaySetupModal): the pacing director runs the enemies (enemy AI v2
   * step 6). Never together with hordeMode; always false for a multiplayer match. */
  directorMode: boolean;
  /** Single-player only (see PlaySetupModal): the Uplink mission (docs/visual-overhaul.md, phase 4),
   * which runs the pacing director too. Never together with hordeMode or directorMode. */
  missionMode: boolean;
}

function waitForNextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Single-player Goose Horde's own spawn point - a random location on the map rather than the
 * fixed single-player spawn, per explicit user request ("not the middle"). Plain Math.random(),
 * not a seeded RNG - single-player has no other client that needs to agree on this. */
function pickRandomHordeSpawnPoint(isBlocked: SpawnBlockedCheck): THREE.Vector2 {
  const angle = Math.random() * Math.PI * 2;
  const radius = HORDE_PLAYER_SPAWN_MIN_RADIUS + Math.random() * (HORDE_PLAYER_SPAWN_MAX_RADIUS - HORDE_PLAYER_SPAWN_MIN_RADIUS);
  // This annulus overlaps towns and towers, so step off any structure the random point landed on.
  const clear = findClearSpawnPoint({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius }, isBlocked);
  return new THREE.Vector2(clear.x, clear.z);
}

/** Single-player's fixed spawn, stepped off any house. The world seed is random per match and towns
 * are NOT kept clear of this point: measured across 2000 seeds, (SPAWN_X, SPAWN_Z) sat inside a
 * town in 123 of them (about 6%), so on those maps the player started inside or against a house and
 * every shot hit its wall. The target/enemy rings stay centred on the nominal spawn. */
function clearFixedSpawnPoint(isBlocked: SpawnBlockedCheck): THREE.Vector2 {
  const clear = findClearSpawnPoint({ x: SPAWN_X, z: SPAWN_Z }, isBlocked);
  return new THREE.Vector2(clear.x, clear.z);
}

/** Every player spawn path goes through this: "is (x, z) inside, or within SPAWN_STRUCTURE_CLEARANCE
 * of, a house or a watch tower?" Spawns used terrain height alone, so a point landing on a house or
 * a tower's stairs put the player inside its collider (the reason the multiplayer pause menu has an
 * unstick "Respawn" button at all). */
function makeSpawnBlockedCheck(buildings: BuildingManager): SpawnBlockedCheck {
  return (x, z) => buildings.isPointInsideBuilding(x, z, SPAWN_STRUCTURE_CLEARANCE) || isPointInsideWatchTower(x, z, SPAWN_STRUCTURE_CLEARANCE);
}

/** Score lives in a shared mutable holder, not a Game field - EntityManager.create() (async) is
 * awaited before a Game instance exists, so its onKilled callback can't close over `this`. */
interface ScoreState {
  value: number;
}

/** A frag breaks the windows within this many metres, an exploding goose within this many (docs/glass.md). */
const FRAG_GLASS_RADIUS = 7;
const GOOSE_GLASS_RADIUS = 6;
/** A bullet passing within this many metres of the head is heard going by, when it was fired from
 * farther than the second distance. An impact this close to the head is not voiced apart from it. */
const WHIZZ_RADIUS = 3;
const WHIZZ_MIN_SHOOTER_DISTANCE = 8;
const WHIZZ_SKIP_IMPACT_WITHIN = 1.2;
/** Bullet impacts voiced in one simulation tick: a shotgun's pellets all land in the same one. */
const MAX_IMPACT_SOUNDS_PER_TICK = 3;

export class Game {
  private readonly loop: Loop;
  private lastActiveWeaponIndex: number;
  private readonly fpsMeter = new FpsMeter();
  private lastRenderTime = performance.now();
  /** Once-a-second performance rows (see perfStats.ts) - prints with `?perflog` in the URL or after
   * F4, always readable via window.__gameDebug.getPerfLog(). */
  private readonly perfLogger = new PerfLogger({
    consoleEnabled: new URLSearchParams(window.location.search).has('perflog'),
  });
  /** Stamped once, at this exact Game instance's construction - the match-end telemetry beacon's
   * durationMs (see sendMatchTelemetry) is just `performance.now() - matchStartedAt` at whichever
   * moment the match actually ends. A field default rather than a constructor parameter since
   * there's nothing to pass in - "now, at construction time" is the only meaningful value this
   * could ever have. */
  private readonly matchStartedAt = performance.now();
  /** Multiplayer only in practice: the HUD ping samples and snapshot gaps of this match, summarised
   * into the match-end beacon (see sendMatchTelemetry and network/matchTelemetry.ts). Bounded memory. */
  private readonly matchTelemetry = new MatchTelemetryAccumulator();
  /** Render stalls of opponents who already left this match (the live ones are read at match end). */
  private departedRenderStalls = 0;
  /** Bumped by resetPlay/dispose to cancel any in-flight spawnEncountersAsync loop - its batches
   * yield to requestAnimationFrame, so without this a second rapid reset kept both loops spawning
   * (entity count overshooting the configured match size), and returning to the lobby mid-spawn
   * had the surviving loop calling createRigidBody on an already-freed WASM world. */
  private spawnGeneration = 0;
  /** Enemy AI v2 step 6: the pacing director and its seeded stream, in a Director match only (see
   * updateDirector); null in every other match. */
  private readonly director: PacingDirector | null;
  /** Showdown (docs/showdown.md): the director's acts, finale and score. Null outside the solo
   * Director mode. Rebuilt with each new run. */
  private showdown: ShowdownState | null = null;
  private showdownHud: ShowdownHud | null = null;
  /** How many of Showdown's finale squad are still to be placed (none yet: nowhere hidden to put them). */
  private showdownFinalePending = 0;
  private readonly directorRng: () => number;
  /** Player health at the director's last look, so it can tell damage taken per tick. */
  private directorLastHealth = 0;
  /** The Uplink mission and its visuals, set up after construction by startMission; null in every
   * other mode. */
  private mission: MissionState | null = null;
  private uplinkBeacons: UplinkBeacons | null = null;
  private worldMarkers: WorldMarkers | null = null;
  private missionKills = 0;
  private missionDamageTaken = 0;
  private missionLastHealth = 0;
  private missionClock = 0;
  /** True from the operation's end with the player alive (the win, or the extraction missed) until
   * Respawn restarts it: the world freezes behind the end screen. */
  private missionWon = false;
  private readonly missionMarkerPosition = new THREE.Vector3();
  /** Where the data core hovers while nobody carries it: at its site, or where its carrier fell. */
  private readonly missionCorePosition = new THREE.Vector3();
  /** The one player the solo operation feeds its state machine, updated in place each tick. */
  private readonly missionPlayers: { x: number; z: number; alive: boolean; underground: boolean }[] = [{ x: 0, z: 0, alive: true, underground: false }];
  /** secondsSinceShot at the mission's last look: a shot shows as that clock not having advanced. */
  private missionLastShotAge = Infinity;
  /** The compass markers now shown, as their ids joined, so they are only rebuilt on a change. */
  private missionMarkerKey = '';
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** The last wave's reinforcements, for getDirectorDebug. */
  private directorLastSpawns: DirectorSpawnRecord[] = [];
  /** Damage requested via the debug API, applied inside the next update tick (see installDebugApi). */
  private pendingDebugDamage = 0;
  /** Damage from a network `damageEvent`, applied inside the next update tick rather than
   * immediately in the WebRTC message callback, so it lands in tick order with everything else.
   * Death detection no longer depends on that ordering (see deathHandled), since goose explosions
   * still apply damage straight from a network callback. */
  private pendingNetworkDamage = 0;
  /** True once the current death has been processed (death screen, playerDied broadcast, horde life,
   * KOTH drop); cleared the first tick the player is alive again. Replaces the old per-tick
   * `wasDead` comparison, which missed any death caused BETWEEN ticks: a guest killed by a goose or
   * horde explosion (applied directly from the gooseExploded/hordeGooseExploded message callback)
   * was already dead when the next tick captured wasDead, so no death screen, no playerDied and no
   * horde life lost; they froze for 3s and silently respawned. */
  private deathHandled = false;
  /** Fixed-step tick counter, used to collapse several hit confirmations in the same tick (a
   * shotgun's 8 pellets) into one hit marker and one sound. */
  private tickCount = 0;
  private lastHitConfirmTick = -1;
  /** Compared alongside lastActiveWeaponIndex: a Goose Launcher grant or a Gun Game upgrade swaps
   * the weapon inside the SAME slot, which the index alone never noticed (stale hotbar, no caption). */
  private lastActiveWeaponId = '';
  private modeExplanationResendAccumulator = 0;
  /** Set after construction (same forward-reference pattern as modeExplanationScreen); only needed
   * to build the mid-match Loadout page lazily, the first time the pause menu opens it. */
  private hudRoot: HTMLElement | null = null;
  private readonly hudForward = new THREE.Vector3();
  private secondsSinceShot = Infinity;
  /** Test-only clock hold (gameDebugApi holdTime, stepTime): see render. */
  private debugClockHeld = false;
  private debugClockStep = 0;
  /** The laser sight's dot, made with the match (see updateLaser). */
  private laserDot: LaserDot | null = null;
  private readonly laserForward = new THREE.Vector3();
  private readonly playerVisibility = { value: 1, torchOn: false, eye: new THREE.Vector3(), aim: new THREE.Vector3() };
  private loadoutScreenLoading = false;
  private disposed = false;
  /** See makeSpawnBlockedCheck on the Valley; the layout's own check on the Facility. Built in
   * create() and handed to the constructor. */
  private readonly isSpawnBlocked: SpawnBlockedCheck;
  /** The probe under the camera, damped (see updateFacilityLight); primed on the first frame. */
  private readonly facilityProbe = new THREE.Color(0, 0, 0);
  private facilityProbePrimed = false;
  private readonly facilityTint = new THREE.Color();
  private undergroundAmount = 0;
  private readonly opponentPositions = new Map<PlayerSlot, { x: number; z: number; underground: boolean }>();
  private readonly reactorLabs: { lab: ReturnType<typeof computeTowerLabs>[number]; cores: THREE.Vector3[] }[];
  private readonly undergroundLights: UndergroundLights | null;
  /** Single-player on the Facility (docs/facility-map.md, section 8): the plan and enemy blips. A
   * multiplayer match's minimap lives on `multiplayer` instead. Assigned in create(). */
  private soloMinimap: Minimap | null = null;
  /** Health, ammo and grenade pickups (docs/pickups.md); assigned in create() once the Game exists. */
  private pickups: PickupSystem | null = null;
  /** The Facility's doors and breakers as gameplay (core/facilityInteraction.ts); null on the Valley. */
  private facilityInteraction: FacilityInteraction | null = null;
  /** Host only: set once when it announces a scoreboard winner (see endedMatchVerdict). */
  private hostDeclaredWinner: PlayerSlot | null = null;
  private connectionPollAccumulator = 0;
  /** When this client re-broadcasts its dead Facility lamps (see network/lampSync.ts). */
  private readonly lampSync = new LampSyncTracker();
  /** When this client re-broadcasts its hit window panes (see network/glassSync.ts). */
  private readonly glassSync = new GlassSyncTracker();
  /** The sound listener (the camera) and scratch vectors for a bullet passing by. */
  private readonly listenerPosition = new THREE.Vector3();
  private readonly listenerQuaternion = new THREE.Quaternion();
  private readonly whizzScratch = new THREE.Vector3();
  private readonly whizzPoint = new THREE.Vector3();
  private impactSoundTick = -1;
  private impactSoundsThisTick = 0;
  /** Bumped by every add and remove of an opponent's slot: an add whose model load finishes after a
   * newer add or a removal for that slot (a playerLeft during the load) is dropped, not shown. */
  private readonly opponentGenerations = new Map<PlayerSlot, number>();
  /** Stamps `t` on this player's snapshots, deaths and respawns (see network/stateOrder.ts). */
  private readonly sendClock = createSendClock();
  private connectionPollInFlight = false;
  /** Set when death is detected while the pause menu is open (multiplayer only - single-player
   * can never die while paused, see the early-return above isPaused's own comment) - per user
   * request, the death/respawn screen must never visually overlay the pause menu. The death ITSELF
   * (network broadcast, scoreboard credit, goose spawn) still happens immediately regardless of
   * pause; only this UI reveal + pointer-lock release wait for the player to resume/close the
   * pause menu, checked at the top of update() every tick until it does. */
  private pendingDeathScreenReveal = false;
  /** True exactly while DeathScreen is actually shown - distinct from `player.isDead` now that a
   * dead player can exist for a while with the death screen deliberately not yet revealed (see
   * pendingDeathScreenReveal above). Drives `isPaused` below instead of `isDead` directly, so the
   * pause menu correctly stays visible through that deferral window instead of auto-hiding the
   * instant the player dies. */
  private deathScreenVisible = false;
  /** Goose Toss mode only - every ThrownGoose currently in flight, own throws and every other
   * player's alike (see ThrownGoose.ts's class comment on thrower-only authority). */
  private readonly thrownGeese = new Map<string, ThrownGoose>();
  /** Host-only (see update()'s Goose Toss ambient-supply block): throttles
   * GooseManager.spawnRandomOnMap to GOOSE_TOSS_SPAWN_INTERVAL_SECONDS instead of every frame. */
  private gooseTossSpawnAccumulator = 0;
  /** Goose Toss mode's own pickup/throw controller (see modeControllers/GooseTossController.ts) -
   * assigned once in create() right after construction, same forward-reference pattern as
   * modeExplanationScreen/loadoutScreen below. Null for every mode but Goose Toss. */
  private gooseTossController: GooseTossController | null = null;
  /** Frag and flash grenades (combat/grenades/GrenadeSystem.ts); set in create(). */
  grenades: GrenadeSystem | null = null;
  /** The grenades' view-model arm, arc preview, HUD marks, white-out and deafness; set in create(). */
  private grenadeEffects: GrenadeEffects | null = null;
  /** King of the Hill's own claim/drop/scoring controller (see
   * modeControllers/KingOfTheHillController.ts). Null for every mode but King of the Hill. */
  private kingOfTheHillController: KingOfTheHillController | null = null;
  /** The shared co-op layer (modeControllers/SquadController.ts): pings, and in the co-op modes the
   * fallen and their revives. Null in single-player. */
  private squad: SquadController | null = null;
  /** Solo Goose Horde: the Second Winds left (entities/hordeRules.ts), and whether the run is won. */
  private hordeSecondWinds: number = SECOND_WIND_RULES.start;
  private hordeWon = false;
  /** The supply crates that have a marker and a map dot now (see updateHordeSupplies). */
  private readonly shownSupplyIds = new Set<string>();
  /** Gun Game's own "one kill from winning" Goose Launcher grant controller (see
   * modeControllers/GunGameController.ts). Null for every mode but Gun Game. */
  private gunGameController: GunGameController | null = null;
  /** Owns the running scoreboard/death-count maps, the win-condition scan, and the "has the match
   * ended" flag (see network/MultiplayerMatchState.ts) - constructed unconditionally (harmlessly
   * unused in single-player, which has no scoreboard/match-end concept). */
  private readonly multiplayerMatchState = new MultiplayerMatchState();
  /** True from the moment a non-default-mode match is created until every player has dismissed the
   * mode-briefing screen (see ui/modeExplanationScreen.ts) - freezes all simulation (enemies, wave
   * spawners, everything) the same way `matchEnded` does, per explicit user request: "the world is
   * only truly active once all players or player is in the world." False for `default` mode
   * (nothing to explain) and for a mid-match late join/rejoin (see MultiplayerSession.
   * showModeExplanation). */
  private worldBriefingActive = false;
  /** Multiplayer only - every slot that has clicked Skip on the mode-briefing screen (own slot
   * included), populated by the self-reported/relayed `modeExplanationReady` message - same
   * "converge independently, no host adjudication" pattern as hordeEliminatedSlots. Unused (stays
   * empty) in single-player, which has nobody else to wait on. */
  private readonly modeExplanationReadySlots = new Set<PlayerSlot>();
  /** Snapshot of every slot actually present when the briefing began (own slot + every opponent at
   * that moment) - captured once in beginModeExplanation and only ever shrinks afterward (see
   * removeMultiplayerOpponent), never grows. A mid-briefing joiner's `showModeExplanation` is
   * always false (see MultiplayerSession's own comment), so they never send a ready signal - if the
   * required total instead tracked `opponents.size + 1` live, a joiner arriving before everyone
   * else had clicked Skip would permanently raise the bar past what the room could ever satisfy.
   * Confirmed bug, fixed in the 2026-07-10 review. */
  private modeExplanationParticipants = new Set<PlayerSlot>();
  private modeExplanationScreen: ModeExplanationScreen | null = null;
  /** Mid-match Loadout page, opened from the pause menu for unrestricted modes only (see
   * PauseMenu's own showLoadoutButton flag) - a separate instance from the lobby's own LoadoutScreen
   * (App.ts owns that one), mirroring how SettingsPanel is already duplicated per-match rather than
   * reused across the lobby/gameplay boundary. */
  private loadoutScreen: LoadoutScreen | null = null;
  /** Set when the mid-match Loadout page closes (see loadoutScreen's onClose) - applied at the next
   * respawn, not instantly (per explicit user request: "it only updates/changes their guns in
   * their hand on their next respawn"). Checked and cleared by applyPendingLoadoutIfNeeded. */
  private pendingLoadoutRebuild = false;
  /** Same weapon-building closure the initial WeaponManager.create() call used - assigned once,
   * right after construction (see create()'s own comment on this forward-reference), so
   * applyPendingLoadoutIfNeeded can call it again later with a *different* set of weaponIds without
   * duplicating every callback WeaponManager.create() needs. */
  private rebuildWeaponManagerFn:
    | ((weaponIds: string[], damageOverrides?: Readonly<Record<string, number>>, reserveAmmo?: Readonly<Record<string, number>>) => Promise<WeaponManager>)
    | null = null;

  private constructor(
    private readonly renderer: Renderer,
    private readonly input: InputManager,
    private readonly physics: PhysicsWorld,
    private readonly player: Player,
    // The Valley's world managers; null on the Facility, which builds none of them.
    private readonly chunkManager: ChunkManager | null,
    private readonly buildings: BuildingManager | null,
    private readonly watchTowers: WatchTowerManager | null,
    /** Null on the Valley. */
    private readonly facility: FacilityMatch | null,
    private readonly torch: Flashlight | null,
    private readonly remoteTorches: RemoteTorches | null,
    private readonly matchWeather: MatchWeather,
    isSpawnBlocked: SpawnBlockedCheck,
    private readonly entityManager: EntityManager,
    // Mutable, not readonly: a mid-match Loadout change rebuilds this entirely at the player's next
    // respawn (see applyPendingLoadoutIfNeeded) rather than mutating WeaponManager's own internals.
    private weaponManager: WeaponManager,
    private readonly impactMarkers: ImpactMarkers,
    private readonly tracers: Tracers,
    private readonly muzzleFlash: MuzzleFlash,
    private readonly glintMarkers: GlintMarkers,
    private readonly gooseManager: GooseManager,
    private readonly hordeGooseManager: HordeGooseManager | null,
    private readonly bonusGooseManager: BonusGooseManager | null,
    private readonly ammoDropManager: AmmoDropManager | null,
    private readonly gooseAnnouncement: GooseAnnouncement,
    private readonly bigAnnouncement: BigAnnouncement,
    private readonly hordeHud: HordeHud | null,
    private readonly explosionEffect: ExplosionEffect,
    private readonly hud: Hud,
    private readonly hotbar: Hotbar,
    private readonly hitMarker: HitMarker,
    private readonly damageVignette: DamageVignette,
    private readonly damageArcs: DamageArcs,
    private readonly deathScreen: DeathScreen,
    private readonly weaponCaption: WeaponCaption,
    private readonly longShotCallout: LongShotCallout,
    private readonly killFeed: KillFeed,
    private readonly scopeOverlay: ScopeOverlay,
    private readonly pauseMenu: PauseMenu,
    private readonly settingsPanel: SettingsPanel,
    private readonly perfOverlay: PerfOverlay,
    private readonly sound: SoundEngine,
    private readonly scoreState: ScoreState,
    private readonly matchConfig: MatchConfig,
    private readonly sun: THREE.DirectionalLight,
    private readonly fillLight: THREE.HemisphereLight,
    private multiplayer: ActiveMultiplayer | null,
    private readonly onMultiplayerMatchEnd?: (result: MultiplayerMatchEndResult) => void,
    /** Fired when a matchStart message arrives *after* this Game already exists - the guest's
     * signal that the host clicked Rematch (see MatchEndScreen / App.restartMultiplayerMatch); the
     * initial matchStart is always consumed by the room screen before Game.create() ever attaches
     * its own message handler, so any matchStart Game itself sees is necessarily this case. */
    private readonly onMultiplayerRematchReceived?: (params: MultiplayerMatchStartParams) => void,
    /** Fired when a hostLeftRoom message arrives - the guest's signal that the host clicked
     * "Return to Lobby" from the match-end screen (see protocol.ts's HostLeftRoomMessage). Only
     * ever received by the guest; the host is the one sending it, never the recipient. */
    private readonly onOpponentLeftRoom?: () => void,
  ) {
    this.lastActiveWeaponIndex = weaponManager.activeWeaponIndex;
    this.undergroundLights = facility ? null : new UndergroundLights(renderer.scene);
    this.reactorLabs = facility ? [] : computeTowerLabs().map(lab => ({
      lab,
      cores: lab.interiors.flatMap(({ design, matrix }) => design.reactorCores.map(core =>
        core.clone().applyMatrix4(matrix).add(new THREE.Vector3(lab.x, lab.groundY, lab.z)))),
    }));
    this.lastActiveWeaponId = weaponManager.activeWeaponId;
    this.isSpawnBlocked = isSpawnBlocked;
    this.directorRng = mulberry32(getWorldSeed() + DIRECTOR_SEED_OFFSET);
    this.director = !multiplayer && (matchConfig.directorMode || matchConfig.missionMode) && !matchConfig.hordeMode ? new PacingDirector(DIRECTOR_OPTIONS, this.directorRng) : null;
    this.directorLastHealth = player.currentHealth;
    this.showdown = this.director && matchConfig.directorMode ? new ShowdownState(this.director, DIRECTOR_OPTIONS) : null;
    hud.setObjective(this.showdown ? 'SHOWDOWN' : this.director ? 'DIRECTOR' : matchConfig.hordeMode ? 'GOOSE HORDE' : 'ELIMINATION', matchConfig.hordeMode ? 'Survive twelve waves' : this.showdown ? 'Five acts, then the finale' : this.director ? 'Survive the waves' : facility ? 'Clear the facility' : 'Clear the valley');
    hud.compass.setSunDirection(renderer.currentLook.sunDirection);
    // Every positioned sound asks once, as it starts, what lies between it and the listener
    // (docs/sound.md): walls and ground from physics, intact window panes from the glass.
    const glass = buildings?.houses.glass;
    sound.setWorldProbe((listener, source) => probeOcclusion(physics.world, listener, source,
      glass ? { glassBetween: (from, to) => glass.intactBetween(from, to) } : undefined));
    buildings?.houses.setGlassReflections(GRAPHICS_QUALITY_PRESETS[Settings.getGraphicsQuality()].postProcessing);
    this.loop = new Loop(this.update, this.render);
    document.addEventListener('keydown', this.onDebugKeyDown);
    this.installDebugApi();
  }

  /** Re-centers the shadow camera's ortho box on the player every frame (see the
   * SUN_SHADOW_* comment in config.ts) - keeps the box small/high-res while still covering
   * wherever the player currently is in the 400x400m world. Target/position offset snaps to
   * shadow-texel increments so shadow edges don't visibly crawl ("swim") as the player moves a
   * sub-texel distance between frames. */
  private updateSunFollow(): void {
    const texelSize = (2 * SUN_SHADOW_ORTHO_HALF_EXTENT) / this.sun.shadow.mapSize.width;
    const playerPos = this.player.position;
    const snappedX = Math.round(playerPos.x / texelSize) * texelSize;
    const snappedZ = Math.round(playerPos.z / texelSize) * texelSize;
    this.sun.target.position.set(snappedX, playerPos.y, snappedZ);
    const toSun = this.renderer.currentLook.sunDirection;
    this.sun.position.set(
      snappedX + toSun.x * SUN_SHADOW_LIGHT_DISTANCE,
      playerPos.y + toSun.y * SUN_SHADOW_LIGHT_DISTANCE,
      snappedZ + toSun.z * SUN_SHADOW_LIGHT_DISTANCE,
    );
    this.sun.target.updateMatrixWorld();
  }

  private updateUndergroundLight(dt: number): void {
    const { scene, camera, currentLook } = this.renderer;
    const at = camera.position;
    this.undergroundAmount = easeUndergroundAmount(this.undergroundAmount, undergroundLightTarget(at.x, at.y, at.z), dt);
    const look = undergroundLook(currentLook, scene.environment !== null, this.undergroundAmount);
    this.sun.intensity = look.sunIntensity;
    this.fillLight.intensity = look.hemiIntensity;
    scene.environmentIntensity = look.environmentIntensity;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = look.fogNear;
      scene.fog.far = look.fogFar;
      scene.fog.color.setHex(look.fogColor);
    }
    const towers = this.watchTowers?.getUndergroundTowers() ?? NO_TOWERS;
    for (const tower of towers) tower.group.visible = undergroundVisible(at, tower, this.undergroundAmount);
    this.undergroundLights?.update(at, this.undergroundAmount, this.watchTowers?.getUndergroundLamps() ?? NO_LAMPS);
  }

  private reactorDistance(): number {
    const at = this.renderer.camera.position;
    if (this.facility || !isBelowGround(at.x, at.y, at.z)) return Infinity;
    for (const { lab, cores } of this.reactorLabs) {
      for (const volume of lab.volumes) {
        if (at.x < volume.minX || at.x > volume.maxX || at.z < volume.minZ || at.z > volume.maxZ ||
            at.y < volume.floorY - 0.5 || at.y > volume.ceilY) continue;
        let distance = Infinity;
        for (const core of cores) distance = Math.min(distance, at.distanceTo(core));
        return distance;
      }
    }
    return Infinity;
  }

  private torchAvailableAt(at: THREE.Vector3Like): boolean {
    return torchAvailable(this.facility ? 'facility' : 'valley', this.matchWeather,
      !this.facility && isUnderground(at.x, at.y, at.z));
  }

  /** Where the listener stands, for the reverb every sound rings in and the wind (docs/sound.md). */
  private listenerSpace(): ListenerSpace {
    if (this.facility) return 'hall';
    const at = this.player.position;
    if (isBelowGround(at.x, at.y, at.z)) return 'underground';
    return this.buildings?.houses.nav.isInside(at.x, at.z) ? 'room' : 'outdoor';
  }

  /** What a foot lands on at a body's position `at` (its centre): the Facility's concrete, a lab's
   * steel deck, the shards under a broken window, a house's boards, or the valley's earth. */
  private stepSurfaceAt(at: Vec3Like): Surface {
    if (this.facility) return 'concrete';
    if (isBelowGround(at.x, at.y, at.z)) return 'metal';
    const houses = this.buildings?.houses;
    if (!houses) return 'earth';
    if (houses.glass.debrisUnderfoot(at.x, at.y - PLAYER_HEIGHT / 2, at.z)) return 'glass';
    return houses.nav.isInside(at.x, at.z) ? 'wood' : 'earth';
  }

  /** What a bullet struck at `point`. Colliders carry no material, so it is read from where the
   * point is: a body, the Facility or a lab, the ground itself, a house's wall, or (everything
   * else that stands in the valley: trees, towers, crates) wood. */
  private impactSurfaceAt(point: Vec3Like, isEntityHit: boolean): Surface {
    if (isEntityHit) return 'flesh';
    if (this.facility) return 'concrete';
    if (isBelowGround(point.x, point.y, point.z)) return 'metal';
    if (point.y - sampleHeight(point.x, point.z) < 0.2) return 'earth';
    return this.buildings?.isPointInsideBuilding(point.x, point.z, 0.4) ? 'concrete' : 'wood';
  }

  /** The sound of a bullet landing at `point`. A shotgun's pellets land in one tick: only the first
   * few are voiced. */
  private impactSound(point: Vec3Like, isEntityHit: boolean): void {
    if (this.impactSoundTick !== this.tickCount) {
      this.impactSoundTick = this.tickCount;
      this.impactSoundsThisTick = 0;
    }
    if (this.impactSoundsThisTick++ >= MAX_IMPACT_SOUNDS_PER_TICK) return;
    this.sound.playImpact(this.impactSurfaceAt(point, isEntityHit), point);
  }

  /** Someone else's shot went from `origin` to `end` (an enemy's miss, another player's round): it
   * is heard landing, and heard going by when its path comes close to the listener's head. */
  private shotPassed(origin: THREE.Vector3, end: THREE.Vector3): void {
    const ear = this.renderer.camera.getWorldPosition(this.listenerPosition);
    if (end.distanceTo(ear) > WHIZZ_SKIP_IMPACT_WITHIN) this.impactSound(end, false);
    const path = this.whizzScratch.subVectors(end, origin);
    const lengthSq = path.lengthSq();
    if (lengthSq < 1 || origin.distanceTo(ear) < WHIZZ_MIN_SHOOTER_DISTANCE) return;
    const along = this.whizzPoint.subVectors(ear, origin).dot(path) / lengthSq;
    // Before the muzzle or stopped short of the listener: nothing went by.
    if (along <= 0.02 || along >= 0.98) return;
    const nearest = this.whizzPoint.copy(origin).addScaledVector(path, along);
    if (nearest.distanceTo(ear) <= WHIZZ_RADIUS) this.sound.playBulletWhizz(nearest);
  }

  /** Every intact pane on a ray takes the hit (docs/glass.md): this player's round or blade, or an
   * enemy's round on the client that runs the enemies. The round itself passes through and carries
   * on to its physics hit unchanged. */
  private shootGlass(origin: Vec3Like, direction: Vec3Like, distance: number, power: number): void {
    const glass = this.buildings?.houses.glass;
    if (!glass) return;
    for (const hit of glass.rayHits(origin, direction, distance)) this.hitGlass(hit.pane.id, hit.u, hit.v, power, hit.side, true);
  }

  /** A hit on a pane: it cracks or breaks for this client, with its sound where it stands.
   * `broadcast` for a hit this client decided (the others then apply the same glassHit). */
  private hitGlass(id: number, u: number, v: number, power: number, side: 1 | -1, broadcast: boolean): void {
    const houses = this.buildings?.houses;
    if (!houses) return;
    const outcome = houses.glass.hit(id, u, v, power, side);
    if (outcome === 'none') return;
    const pane = houses.glass.pane(id);
    if (pane) {
      if (outcome === 'broke') this.sound.playGlassBreak(pane);
      else this.sound.playGlassHit({ x: pane.x + pane.ux * u, y: pane.y + v, z: pane.z + pane.uz * u });
    }
    if (broadcast && this.multiplayer) {
      this.multiplayer.session.connection.send({ type: 'glassHit', senderSlot: this.multiplayer.session.ownSlot, pane: id, u, v, power, side });
    }
  }

  /** A blast at `position` breaks every intact pane within `radius`, blown away from the blast. */
  private breakGlassNear(position: Vec3Like, radius: number, broadcast: boolean): void {
    const glass = this.buildings?.houses.glass;
    if (!glass) return;
    for (const pane of glass.intactNear(position, radius)) {
      const outside = (position.x - pane.x) * pane.nx + (position.z - pane.z) * pane.nz > 0;
      this.hitGlass(pane.id, 0, 0, BREAK_POWER, outside ? -1 : 1, broadcast);
    }
  }

  private sendGlassSync(): void {
    const glass = this.buildings?.houses.glass;
    if (glass && this.multiplayer) this.multiplayer.session.connection.send({ type: 'glassSync', senderSlot: this.multiplayer.session.ownSlot, panes: glass.snapshot().map((entry) => ({ ...entry, h: [...entry.h] })) });
  }

  /** A player's own ranged pellet (docs/facility-map.md, section 11): a live lamp nearer than the
   * pellet's physics hit is shot out. The pellet itself carries on to that hit unchanged. On the
   * Valley the same ray, and a blade's (`melee`), also strikes the windows' glass (docs/glass.md). */
  private handleHitscanRay(origin: THREE.Vector3, direction: THREE.Vector3, distance: number, melee = false): void {
    if (!this.facility) {
      // A Valley house's ceiling lamp (docs/enterable-buildings.md), synced like a Facility lamp.
      const lamp = melee ? null : this.buildings?.houses.shootRay(origin, direction, distance);
      if (lamp) this.houseLampBroken(lamp.id, lamp, true);
      const definition = WEAPON_DEFINITIONS[this.weaponManager.activeWeaponId];
      this.shootGlass(origin, direction, distance, melee ? BREAK_POWER : hitPower(definition?.damage ?? 0));
      return;
    }
    if (melee) return;
    const lamp = this.facility.world.rayHitLamp(origin, direction, distance);
    if (lamp >= 0) this.destroyFacilityLamp(lamp, true);
  }

  /** Shoots out a Facility lamp: its light leaves the room, sparks and glass fall and it breaks
   * audibly where it hung. `broadcast` for this player's own shot (other clients then do the same
   * on lampDestroyed). False when there is no such live lamp. */
  private destroyFacilityLamp(lamp: number, broadcast: boolean): boolean {
    const position = this.facility?.world.killLamp(lamp);
    if (!this.facility || !position) return false;
    this.facility.lampBreak.spawn(position);
    this.sound.playLampBreak(position);
    if (broadcast && this.multiplayer) {
      this.multiplayer.session.connection.send({ type: 'lampDestroyed', senderSlot: this.multiplayer.session.ownSlot, lamp });
    }
    return true;
  }

  /** Shoots out Valley house lamp `id` (another player's lampDestroyed, or the debug API): dark for
   * good, with sparks and its sound when streamed in. False when it is no lamp or already dark. */
  private destroyHouseLamp(id: number, broadcast: boolean): boolean {
    const houses = this.buildings?.houses;
    if (!houses || !houses.isLampId(id) || houses.lights.isDead(id)) return false;
    this.houseLampBroken(id, houses.lights.killLamp(id), broadcast);
    return true;
  }

  /** A house lamp just broke (`at` where it hangs, null when not streamed in): its sound, and for
   * this player's own shot the lampDestroyed send. */
  private houseLampBroken(id: number, at: { x: number; y: number; z: number } | null, broadcast: boolean): void {
    if (at) this.sound.playLampBreak(at);
    if (broadcast && this.multiplayer) {
      this.multiplayer.session.connection.send({ type: 'lampDestroyed', senderSlot: this.multiplayer.session.ownSlot, lamp: id });
    }
  }

  /** This map's shot-out lamps as lampSync carries them: Facility indices, or Valley house lamp ids. */
  private readonly deadLampIds = (): readonly number[] =>
    this.facility?.world.deadLampIndices() ?? this.buildings?.houses.lights.deadLampIds() ?? [];

  /** Another player's whole dead-lamp set (lampSync): every listed lamp still lit goes dark
   * quietly, with no sparks or sound (it broke a while ago, out of this client's hearing). */
  private syncFacilityLamps(lamps: unknown): void {
    if (!this.facility) {
      this.buildings?.houses.killLampsQuietly(lamps);
      return;
    }
    this.facility.world.killLamps(parseLampList(lamps, this.facility.world.lampCount));
  }

  /** A playerSnapshot from `slot` on the Facility or the Valley: the first one sends them the doors
   * (host) and this client's dead lamps, which they may have missed while loading (see
   * network/lampSync.ts). */
  private noteOpponentInMatch(slot: PlayerSlot): void {
    if (!this.facility && !this.buildings) return;
    this.facilityInteraction?.opponentInMatch(slot);
    const lamps = this.lampSync.opponentSnapshot(slot, this.deadLampIds);
    if (lamps) this.sendLampSync(lamps);
    const glass = this.buildings?.houses.glass;
    if (glass && this.glassSync.opponentSnapshot(slot, glass.revision)) this.sendGlassSync();
  }

  private sendLampSync(lamps: number[]): void {
    if (this.multiplayer) this.multiplayer.session.connection.send({ type: 'lampSync', senderSlot: this.multiplayer.session.ownSlot, lamps });
  }

  /** The Facility's light for moving things (docs/facility-map.md, section 6): the hemisphere fill
   * takes the baked probe under the camera, damped so walking from a lit room into a dark corridor
   * fades rather than snaps, tinted by the probe's colour over the look's neutral-warm base. It
   * lights players, enemies and the gun the way the baked light lights the walls around them. Also
   * drifts the facility's dust around the camera. */
  private updateFacilityLight(dt: number): void {
    const facility = this.facility!;
    const camera = this.renderer.camera;
    facility.world.update(camera, dt);
    const [r, g, b] = facility.world.probeAt(camera.position.x, camera.position.z);
    const probe = this.facilityProbe;
    const blend = this.facilityProbePrimed ? 1 - Math.exp(-FACILITY_PROBE_DAMP_RATE * dt) : 1;
    this.facilityProbePrimed = true;
    probe.setRGB(probe.r + (r - probe.r) * blend, probe.g + (g - probe.g) * blend, probe.b + (b - probe.b) * blend);
    const peak = Math.max(probe.r, probe.g, probe.b);
    const look = this.renderer.currentLook;
    if (peak > 1e-6) {
      this.facilityTint.setRGB(probe.r / peak, probe.g / peak, probe.b / peak);
      this.fillLight.color.setHex(look.hemiSkyColor).multiply(this.facilityTint);
      this.fillLight.groundColor.setHex(look.hemiGroundColor).multiply(this.facilityTint);
    }
    this.fillLight.intensity = look.hemiIntensity * peak;
  }

  /** The laser sight's dot (docs/attachments.md): on whatever the camera's forward meets, while the
   * gun in hand carries a laser. One ray a frame, and none without the attachment. */
  private updateLaser(): void {
    const { laserDot } = this;
    if (!laserDot) return;
    if (!this.weaponManager.laserOn || this.player.isDead) {
      laserDot.update(this.renderer.camera, null);
      return;
    }
    const camera = this.renderer.camera;
    camera.getWorldDirection(this.laserForward);
    const hit = castHitscan(this.physics, camera.position, this.laserForward, laserDot.range, this.player.ownCollider);
    laserDot.update(camera, hit ? hit.distance : null);
  }

  /** The match's torches, after the camera's interpolation:
   * the player's own from the front of the gun or from the shoulder, and one
   * pooled light per opponent, dark while their torch is off or they are dead. */
  private updateTorches(): void {
    const { torch, remoteTorches } = this;
    // The lens of a fitted weapon torch glows only while the torch is on.
    setTorchLensLit(torch?.isOn ?? false);
    if (!torch) return;
    if (torch.isOn && !this.torchAvailableAt(this.player.position)) torch.setOn(false);
    torch.update(this.renderer.camera, this.weaponManager.torchOnGun);
    if (!remoteTorches) return;
    const sources = this.multiplayer
      ? Array.from(this.multiplayer.opponents.values(), (opponent) => ({
          position: opponent.remotePlayer.position,
          yaw: opponent.remotePlayer.lookYaw,
          pitch: opponent.remotePlayer.lookPitch,
          on: opponent.remotePlayer.torchOn && !opponent.isDead && this.torchAvailableAt(opponent.remotePlayer.position),
        }))
      : [];
    remoteTorches.update(sources);
  }

  private installDebugApi(): void {
    window.__gameDebug = {
      getScore: () => this.scoreState.value,
      getPlayerHealth: () => this.player.currentHealth,
      getPlayerPosition: () => {
        const p = this.player.position;
        return { x: p.x, y: p.y, z: p.z };
      },
      getAmmo: () => this.weaponManager.ammo,
      getWeaponName: () => this.weaponManager.weaponName,
      getEntityCount: () => this.entityManager.count,
      isPointerLocked: () => this.input.isLocked,
      lookAt: (x, y, z) => this.player.debugLookAt(new THREE.Vector3(x, y, z)),
      teleport: (x, y, z) => this.player.debugTeleport(new THREE.Vector3(x, y, z)),
      getLiveEntityPositions: () =>
        this.entityManager.getLiveEntityPositions().map((p) => ({ x: p.x, y: p.y, z: p.z })),
      getLiveEntityStates: () => this.entityManager.getLiveEntityStates(),
      getLiveEntityArchetypes: () => this.entityManager.getLiveEntityArchetypes(),
      raycastForward: () => {
        const origin = this.renderer.camera.position.clone();
        const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.renderer.camera.quaternion);
        // Excludes the player's own capsule, exactly like a real shot (WeaponManager.firePellet): the
        // eye sits inside the capsule, so without this every probe reported a hit at distance 0.
        const hit = castHitscan(this.physics, origin, direction, 500, this.player.ownCollider);
        if (!hit) return { hit: false };
        return {
          hit: true,
          isEntity: isDamageable(this.physics.getEntity(hit.colliderHandle)),
          distance: hit.distance,
          point: { x: hit.point.x, y: hit.point.y, z: hit.point.z },
        };
      },
      getCameraFov: () => this.renderer.camera.fov,
      holdTime: (held: boolean) => {
        this.debugClockHeld = held;
        this.loop.setHeld(held);
      },
      stepTime: (seconds: number) => {
        this.debugClockStep += seconds;
        this.loop.step(seconds);
      },
      getShotLog: () => this.weaponManager.recentShots.map((shot) => ({ ...shot })),
      getCameraChildrenDebug: () =>
        this.renderer.camera.children.map((child) => ({
          type: child.type,
          visible: child.visible,
          position: { x: child.position.x, y: child.position.y, z: child.position.z },
          childCount: child.children.length,
          grandchildInfo: child.children.map((gc) => ({
            type: gc.type,
            visible: gc.visible,
            scale: { x: gc.scale.x, y: gc.scale.y, z: gc.scale.z },
          })),
        })),
      getNearEyeObjects: (radius = 3) => {
        const camera = this.renderer.camera;
        const found: { path: string; kind: string; cam: number[]; screen: number[]; size: number[] }[] = [];
        const box = new THREE.Box3();
        const centre = new THREE.Vector3();
        const size = new THREE.Vector3();
        const round = (v: THREE.Vector3): number[] => [v.x, v.y, v.z].map((n) => Math.round(n * 1000) / 1000);
        this.renderer.scene.traverseVisible((object) => {
          const drawn = object as THREE.Mesh;
          if (!drawn.geometry && !(object as THREE.Sprite).isSprite) return;
          box.setFromObject(object);
          if (box.isEmpty()) return;
          box.getCenter(centre);
          box.getSize(size);
          const sizeOut = round(size);
          const inCamera = camera.worldToLocal(centre.clone());
          if (inCamera.length() > radius) return;
          const path: string[] = [];
          for (let node: THREE.Object3D | null = object; node && node !== this.renderer.scene; node = node.parent) path.unshift(node.name || node.type);
          found.push({ path: path.join('/'), kind: object.type, cam: round(inCamera), screen: round(centre.project(camera)), size: sizeOut });
        });
        return found;
      },
      getWorldSeed: () => getWorldSeed(),
      // Queued, not applied immediately, so debug damage takes the exact same within-tick path enemy
      // damage takes (death handling itself copes with either, see deathHandled).
      damagePlayer: (amount) => {
        this.pendingDebugDamage += amount;
      },
      getActiveBuildingCount: () => this.buildings?.getActiveBuildingCount() ?? 0,
      getActiveTowerPositions: () => this.watchTowers?.getActiveTowerPositions() ?? [],
      getFrameStats: () => this.fpsMeter.getStats(),
      getPerfLog: () => [...this.perfLogger.log],
      getLiveEnemyDebug: () => this.entityManager.getLiveEnemyDebug(),
      getSquadDebug: () => this.entityManager.getSquadDebug(),
      placeEnemy: (index, x, z) => this.entityManager.placeEnemy(index, x, z),
      commandEnemy: (index, target) => this.entityManager.commandEnemy(index, target),
      getCoverNear: (x, z, radius) => this.entityManager.getCoverNear(x, z, radius),
      damageEnemy: (index, amount) => this.entityManager.damageEnemy(index, amount),
      getDirectorDebug: () =>
        this.director
          ? {
              phase: this.director.phase,
              intensity: this.director.intensity,
              totalSpawned: this.director.totalSpawned,
              lastSpawns: [...this.directorLastSpawns],
            }
          : null,
      getMissionDebug: () => {
        if (!this.mission) return null;
        const view = this.mission.view(this.missionPlayerList());
        const core = this.missionCorePosition;
        return {
          ...view,
          won: view.phase === 'won',
          kills: this.missionKills,
          damageTaken: this.missionDamageTaken,
          carrying: view.core.carrier === 0,
          corePosition: { x: core.x, y: core.y, z: core.z },
        };
      },
      completeMissionStage: () => {
        if (this.mission) this.handleMissionEvents(this.mission.completeStage());
      },
      advanceMission: (seconds) => {
        // In one second steps with the player where they stand, so waves and timers fire as in play.
        for (let t = 0; t < seconds && this.mission && !this.missionWon; t++) {
          this.handleMissionEvents(this.mission.update({ dt: Math.min(1, seconds - t), players: this.missionPlayerList(), interact: null, kills: 0, shots: 0 }));
        }
      },
      getHordeDebug: () => {
        const horde = this.hordeGooseManager;
        if (!horde) return null;
        const view = horde.view;
        return {
          wave: view.wave, totalWaves: view.totalWaves, phase: view.phase, nextIn: view.nextIn, left: view.left,
          meter: view.meter, need: view.need, boss: view.boss,
          kills: Array.from(view.kills, ([slot, kills]) => ({ slot, kills })),
          geese: horde.listForSync(),
          crates: this.ammoDropManager?.listForSync() ?? [],
          own: this.squad?.ownState ?? 'up',
          fallen: this.multiplayer ? [...this.multiplayer.hordeEliminatedSlots] : [],
          secondWinds: this.multiplayer ? 0 : this.hordeSecondWinds,
        };
      },
      setHordeWave: (wave: number) => this.hordeGooseManager?.debugSkipToWave(wave),
      killHordeGeese: () => this.hordeGooseManager?.debugKillAll(),
      holdHordeWave: (held: boolean) => {
        if (this.hordeGooseManager) this.hordeGooseManager.debugWaveHeld = held;
      },
      getFacilityDebug: () => {
        if (!this.facility) return null;
        const { layout, world } = this.facility;
        let openCells = 0;
        for (const kind of layout.kinds) if (kind === OPEN) openCells++;
        return {
          map: 'facility',
          seed: layout.seed,
          rooms: layout.rooms.length,
          openCells,
          lamps: layout.lamps.length,
          bakeMs: world.bakeMs,
          vertexCount: world.vertexCount,
          torchOn: this.torch?.isOn ?? false,
          deadLamps: world.deadLampIndices().length,
          ...this.facility.objects.counts(),
        };
      },
      getTorchDebug: () => ({ available: this.torch !== null, on: this.torch?.isOn ?? false, weather: this.matchWeather, facility: this.facility !== null }),
      facilityDoor: (index) => this.facility?.objects.debugDoor(index) ?? null,
      setFacilityDoor: (index, open) => this.facilityInteraction?.requestState('door', index, open) ?? false,
      facilityBreaker: (index) => this.facility?.objects.debugBreaker(index) ?? null,
      setFacilityBreaker: (index, on) => this.facilityInteraction?.requestState('breaker', index, on) ?? false,
      facilityLookTarget: () => this.facilityInteraction?.lookTarget() ?? null,
      getValleyHouses: () => this.buildings?.houses.debugHouses() ?? [],
      setValleyDoor: (id, open) => (this.buildings ? this.facilityInteraction?.requestState('door', id, open) ?? false : false),
      getUndergroundDebug: () => {
        const at = this.player.position;
        return {
          amount: this.undergroundAmount,
          underground: !this.facility && isUnderground(at.x, at.y, at.z),
          torchAvailable: this.torchAvailableAt(at),
          labs: this.reactorLabs.map(({ lab }) => ({
            index: lab.index, kind: lab.kind, x: lab.x, z: lab.z, groundY: lab.groundY, floorY: lab.floorY,
            route: lab.route.map(p => ({ x: lab.x + p.x, y: lab.groundY + p.y, z: lab.z + p.z })),
            doorId: towerDoorId(lab.index),
          })),
        };
      },
      setTowerDoor: (index, open) => (this.buildings ? this.facilityInteraction?.requestState('door', towerDoorId(index), open) ?? false : false),
      getGlassDebug: (radius) => {
        const houses = this.buildings?.houses;
        if (!houses) return null;
        const at = this.player.position;
        return {
          streamed: houses.glass.streamedCount,
          revision: houses.glass.revision,
          drawn: houses.glassCounts(),
          panes: houses.glass.streamed()
            .filter((pane) => radius === undefined || Math.hypot(pane.x - at.x, pane.z - at.z) <= radius)
            .map((pane) => {
              const state = houses.glass.stateOf(pane.id);
              return { id: pane.id, x: pane.x, y: pane.y, z: pane.z, ux: pane.ux, uz: pane.uz, nx: pane.nx, nz: pane.nz, halfWidth: pane.halfWidth, halfHeight: pane.halfHeight, damage: state.damage, broken: state.broken, holes: [...state.holes] };
            }),
        };
      },
      hitGlass: (id, u, v, power) => {
        const houses = this.buildings?.houses;
        if (!houses?.isPaneId(id) || houses.glass.stateOf(id).broken) return false;
        this.hitGlass(id, u, v, power, -1, true);
        return true;
      },
      restreamChunkAt: (x, z) => this.chunkManager?.debugRestream(x, z) ?? false,
      getSoundDebug: () => ({ voices: { ...this.sound.stats }, probe: { ...probeStats }, space: this.listenerSpace() }),
      getHouseLights: () => this.buildings?.houses.lights.debug() ?? null,
      shootLamp: (index) => (this.facility ? this.destroyFacilityLamp(index, true) : this.destroyHouseLamp(index, true)),
      lampPosition: (index) => this.facility?.world.lampPosition(index) ?? null,
      getPickups: () => this.pickups?.views() ?? [],
      setPickupRespawnSeconds: (seconds) => this.pickups?.setRespawnSeconds(seconds),
      getGrenadeDebug: () => this.grenades?.debugState() ?? null,
      throwGrenade: (direction) => this.grenades?.debugThrow(direction) ?? null,
      explodeGoose: () => this.gooseManager.debugKillOne(),
      getProgramCount: () => this.renderer.webgl.info.programs?.length ?? 0,
      setPlayerInvulnerable: (invulnerable) => {
        this.player.debugInvulnerable = invulnerable;
      },
      // e2e coverage predates 4-player support and only ever exercises 2-player matches - "the
      // opponent" there unambiguously means the one other player, i.e. the first (only) entry.
      getOpponentPosition: () => {
        const opponent = this.multiplayer?.opponents.values().next().value;
        if (!opponent) return null;
        const p = opponent.remotePlayer.position;
        return { x: p.x, y: p.y, z: p.z };
      },
      getNetworkDebug: () => ({
        transport: this.multiplayer?.session.connection.kind ?? 'p2p',
        fastChannelsReady: this.multiplayer?.session.connection.fastChannelReadyCount() ?? 0,
        pingLabel: this.multiplayer?.multiplayerHud.connectionText ?? '',
        directLinksReady: this.multiplayer?.session.connection.directLinksReady() ?? 0,
      }),
      getOpponentPositions: () =>
        Array.from(this.multiplayer?.opponents.values() ?? [], ({ slot, remotePlayer: { position: p } }) => ({ slot, x: p.x, y: p.y, z: p.z })).sort(
          (a, b) => a.slot - b.slot,
        ),
      getKothDebug: () => this.kingOfTheHillController?.snapshot ?? null,
      holdKothHill: (held: boolean) => this.kingOfTheHillController?.debugHoldHill(held),
      setShowdownAct: (act: number) => this.showdown?.debugSkipToAct(act),
      forceDirectorPeak: () => this.director?.forcePeak(),
      killEnemies: () => {
        for (let index = this.entityManager.count - 1; index >= 0; index--) this.entityManager.damageEnemy(index, 100000);
      },
      getShowdownDebug: () => {
        if (!this.showdown) return null;
        const view = this.showdown.view();
        return {
          act: view.act, totalActs: view.totalActs, stage: view.stage, phase: view.phase, score: view.score,
          multiplier: view.multiplier, bestMultiplier: view.bestMultiplier, kills: view.kills, redeploysLeft: view.redeploysLeft,
          alive: this.entityManager.enemyCounts().alive,
          crates: this.ammoDropManager?.listForSync() ?? [],
          warden: this.entityManager.getLiveEntityArchetypes().includes(WARDEN.name),
        };
      },
      getOpponentWeapons: () =>
        Array.from(this.multiplayer?.opponents.values() ?? [], ({ slot, remotePlayer }) => ({
          slot, weaponId: remotePlayer.heldWeaponId, skinId: remotePlayer.heldSkinId,
        })).sort((a, b) => a.slot - b.slot),
      getHeldWeapon: () => ({ weaponId: this.weaponManager.activeWeaponId, skinId: this.weaponManager.activeSkinId }),
      getScoreboardRows: () => {
        if (!this.multiplayer) return [];
        const { ownSlot } = this.multiplayer.session;
        const names = this.multiplayer.usernames;
        return scoreboardRows(ownSlot, names.get(ownSlot) ?? 'You', this.multiplayer.opponents.keys(), names, this.multiplayerMatchState.scoreboard);
      },
      getOpponentScore: () => {
        const opponent = this.multiplayer?.opponents.keys().next().value;
        return opponent !== undefined ? this.multiplayerMatchState.scoreboard.get(opponent) ?? 0 : 0;
      },
      isMultiplayerMatchEnded: () => this.multiplayerMatchState.hasEnded,
      getOpponentCount: () => this.multiplayer?.opponents.size ?? 0,
      debugDisconnect: () => this.multiplayer?.session.connection.dispose(),
    };
  }

  static async create(
    container: HTMLElement,
    hudRoot: HTMLElement,
    matchConfig: MatchConfig,
    onProgress?: (status: string, ratio: number) => void,
    onReturnToLobby?: () => void,
    multiplayer?: MultiplayerSession,
    onMultiplayerMatchEnd?: (result: MultiplayerMatchEndResult) => void,
    onMultiplayerRematchReceived?: (params: MultiplayerMatchStartParams) => void,
    onOpponentLeftRoom?: () => void,
  ): Promise<Game> {
    clearUnderground();
    onProgress?.('Initializing world…', 0);
    // Goose Horde: single-player's own toggle (matchConfig.hordeMode) or multiplayer's co-op mode
    // (gameMode==='gooseHorde') - computed once, up front, since it now also gates the player's own
    // spawn point (random, not the fixed single-player spawn) and every other goose spawn trigger
    // (ambient wandering flock, bonus golden goose) below, not just HordeGooseManager's own
    // construction further down.
    const isHordeMode = matchConfig.hordeMode || multiplayer?.gameMode === 'gooseHorde';
    // Single-player has no gameMode concept (per user request) and is always effectively 'default'
    // unless the horde toggle is on - used both to resolve the starting loadout below and to gate
    // the pause menu's Loadout button (see modeUsesCustomLoadout) to only the three modes that
    // don't already restrict/manage weapons themselves.
    const currentGameMode: GameMode = multiplayer?.gameMode ?? (isHordeMode ? 'gooseHorde' : DEFAULT_GAME_MODE);
    // Single-player: a new seed per match (not per practice-reset) so each new game generates a
    // different world. Multiplayer: both sides use the exact same externally-generated seed (see
    // MULTIPLAYER_PLAN.md §1) - never randomizeWorldSeed() here, or the two players' worlds would
    // diverge. Either way the seed then stays fixed for the rest of this match.
    if (multiplayer) {
      setWorldSeed(multiplayer.seed);
    } else {
      randomizeWorldSeed();
    }
    // Initial value only - the pause menu's Settings panel can change this live afterward (see
    // applyGraphicsQuality), this is just what a freshly created match starts with.
    const quality = GRAPHICS_QUALITY_PRESETS[Settings.getGraphicsQuality()];
    const renderer = new Renderer(container, quality);
    const input = new InputManager(renderer.canvas);
    const physics = await PhysicsWorld.create();

    // Host-chosen in multiplayer (see CreateRoomScreen), picked in single-player's PlaySetupModal. Applied
    // once here, before anything compiles, not live-toggleable like graphics quality - see
    // Renderer.setMatchWeather. The lights then take the same look.
    // The Facility (docs/facility-map.md) is indoors: weather does not apply, it has its own look.
    const isFacility = (multiplayer?.map ?? matchConfig.map) === 'facility';
    const matchWeather: MatchWeather = multiplayer?.weather ?? matchConfig.weather;
    if (isFacility) renderer.setMatchLook(FACILITY_LOOK);
    else renderer.setMatchWeather(matchWeather);
    const { sun, fillLight } = Game.addLighting(renderer.scene, quality, renderer.currentLook);
    const map = isFacility ? 'facility' : 'valley';
    const torch = new Flashlight(renderer.scene, torchCastsShadow(map, matchWeather, quality.shadowsEnabled));
    torch?.setOn(torchOnByDefault(map, matchWeather));
    const remoteTorches = torch && multiplayer && remoteTorchesAvailable(map, matchWeather)
      ? new RemoteTorches(renderer.scene, MULTIPLAYER_MAX_PLAYERS - 1) : null;

    // Cover for enemy position picking (enemy AI v2 step 3): trees and houses register themselves
    // here as their chunks load (the Facility's crates and pillars once, when it is built), and
    // EntityManager's enemies read it.
    const obstacles = new ObstacleRegistry();
    let chunkManager: ChunkManager | null = null;
    let buildings: BuildingManager | null = null;
    let watchTowers: WatchTowerManager | null = null;
    let facility: FacilityMatch | null = null;
    let isSpawnBlocked: SpawnBlockedCheck;
    if (isFacility) {
      // The Facility builds none of the outdoor world: its floor is flat at y = 0 for every height
      // query, and enemies route through its doors (both cleared in dispose).
      onProgress?.('Building the facility…', 0.02);
      await waitForNextFrame();
      const layout = generateFacilityLayout(getWorldSeed());
      setHeightOverride(() => 0);
      const nav = new FacilityNav(layout);
      setEnemyNavigator((fromX, fromZ, toX, toZ) => nav.nextWaypoint(fromX, fromZ, toX, toZ));
      onProgress?.('Baking light…', 0.03);
      await waitForNextFrame();
      const world = FacilityWorld.build(layout, {
        scene: renderer.scene,
        physics,
        obstacles,
        lightShafts: quality.postProcessing,
        dust: quality.postProcessing,
      });
      const objects = FacilityObjects.build(layout, world, nav, { scene: renderer.scene, physics });
      // Single-player starts in a room other than the atrium; plain Math.random like the other
      // single-player spawn picks (nobody else has to agree on it).
      facility = {
        objects,
        world,
        layout,
        start: playerStart(layout, Math.random),
        mapLayer: new FacilityMapLayer(layout, objects),
        lampBreak: new LampBreakEffect(renderer.scene),
      };
      // A late joiner starts with the lamps the others already shot out (section 11), quietly.
      // Their rebakes are queued and run one per frame (FacilityWorld.update).
      world.killLamps(parseLampList(multiplayer?.deadLamps, world.lampCount));
      isSpawnBlocked = (x, z) => isFacilitySpawnBlocked(layout, x, z);
    } else {
      // A failed Facility create could have left these set; the Valley always runs without them.
      setHeightOverride(null);
      setCutZones(getWatchTowerPositions().map(({ x, z }) => ({ cx: x, cz: z, halfX: 2.7, halfZ: 2.7 })));
      setEnemyNavigator(null);
      setEnemyDoorGate(null);
      setEnemyFloor(null);
      setEnemyEntrance(null);
      onProgress?.('Growing vegetation…', 0.02);
      const vegetation = await VegetationManager.create(renderer.scene, physics, obstacles);
      onProgress?.('Constructing buildings…', 0.04);
      // Houses' ceiling lamps are lit at Night and in Fog (docs/enterable-buildings.md).
      const valleyBuildings = await BuildingManager.create(renderer.scene, physics, obstacles, { lampsOn: matchWeather !== 'day' });
      const roads = RoadManager.create(renderer.scene, valleyBuildings);
      const valleyTowers = WatchTowerManager.create(renderer.scene, physics);

      chunkManager = new ChunkManager(renderer.scene, physics, {
        onChunkLoaded: (cx, cz, originX, originZ, size) => {
          vegetation.placeForChunk(cx, cz, originX, originZ, size);
          valleyBuildings.placeForChunk(cx, cz, originX, originZ, size);
          roads.placeForChunk(cx, cz, originX, originZ, size);
          valleyTowers.placeForChunk(cx, cz, originX, originZ, size);
        },
        onChunkUnloaded: (cx, cz) => {
          vegetation.removeChunk(cx, cz);
          valleyBuildings.removeChunk(cx, cz);
          roads.removeChunk(cx, cz);
          valleyTowers.removeChunk(cx, cz);
        },
      });
      buildings = valleyBuildings;
      // A late joiner starts with the house lamps the others already shot out, quietly.
      valleyBuildings.houses.killLampsQuietly(multiplayer?.deadLamps);
      // Enemies walk into and out of the houses on their walk grids (docs/enterable-buildings.md).
      setEnemyNavigator(valleyBuildings.houses.nav.navigate);
      setEnemyFloor(valleyBuildings.houses.nav.floorAt);
      setEnemyEntrance(valleyBuildings.houses.nav.entranceAt);
      watchTowers = valleyTowers;
      isSpawnBlocked = makeSpawnBlockedCheck(valleyBuildings);
    }

    // Multiplayer: each client spawns at its own designated point (one per roster slot, looked up
    // by slot rather than a fixed host/guest pair now that there can be up to 4), not the shared
    // single-player one.
    const ownSpawnPoint = multiplayer?.spawns.find((s) => s.slot === multiplayer.ownSlot)?.point;
    // Single-player Goose Horde spawns somewhere random on the map instead of the fixed
    // single-player spawn ("the middle") - per explicit user request. Multiplayer already spawns
    // every player at their own per-slot point regardless of mode, so this only ever applies to
    // the single-player (!multiplayer) branch.
    // The host picked every slot's point before any world existed (pickMultiplayerSpawnPoints on a
    // fixed ring), so this client steps its OWN point off any house/tower it landed on. Other
    // clients still place this player's RemotePlayer at the host-picked point, but the first
    // playerSnapshot (~33 ms) corrects it, same as a late join. On the Facility the same search
    // steps it off the walls instead. Single-player on the Facility starts at the layout's start.
    const clearOwnSpawnPoint = ownSpawnPoint ? findClearSpawnPoint(ownSpawnPoint, isSpawnBlocked) : null;
    const ownSpawn = clearOwnSpawnPoint
      ? new THREE.Vector2(clearOwnSpawnPoint.x, clearOwnSpawnPoint.z)
      : facility
        ? new THREE.Vector2(facility.start.x, facility.start.z)
        : isHordeMode && !multiplayer
          ? pickRandomHordeSpawnPoint(isSpawnBlocked)
          : clearFixedSpawnPoint(isSpawnBlocked);

    // Seed enough chunks around spawn up front so the player never spawns over an ungenerated gap.
    if (chunkManager) {
      for (let i = 0; i < 30; i++) {
        chunkManager.update(ownSpawn.x, ownSpawn.y);
      }
    }

    const sound = await SoundEngine.create();
    if (facility) void sound.startBedMusic(INDOOR_MATCH_TRACK);
    document.addEventListener('click', () => sound.resume(), { once: true });

    const damageVignette = new DamageVignette(hudRoot);
    const damageArcs = new DamageArcs(hudRoot);
    const hud = new Hud(hudRoot);
    const spawnY = sampleHeight(ownSpawn.x, ownSpawn.y) + SPAWN_HEIGHT_OFFSET;
    const player = new Player(physics, renderer.camera, new THREE.Vector3(ownSpawn.x, spawnY, ownSpawn.y), {
      onDamaged: (sourcePosition) => {
        input.vibrate('damage');
        sound.playPlayerHurt();
        damageVignette.trigger();
        if (sourcePosition) {
          const bearing = bearingDeg(sourcePosition.x - player.position.x, sourcePosition.z - player.position.z);
          damageArcs.trigger(bearing);
          hud.compass.addContact(bearing);
        }
      },
      onFootstep: (sprinting) => {
        sound.playFootstep(game.stepSurfaceAt(player.position), sprinting ? 'run' : 'walk');
        // Per user request: other players should hear each other's footsteps, not just gunfire -
        // the receiving end positions/attenuates it the same way opponent gunshots already are
        // (see the 'footstepEvent' case below). `player` isn't assigned in this outer scope until
        // after this very call resolves, but this callback only fires later, during gameplay - by
        // then it's safely assigned, same as every other closure captured in this constructor call.
        multiplayer?.connection.send({
          type: 'footstepEvent',
          senderSlot: multiplayer.ownSlot,
          x: player.position.x,
          y: player.position.y,
          z: player.position.z,
        });
      },
    });

    const killFeed = new KillFeed(hudRoot);
    const scoreState: ScoreState = { value: 0 };

    const impactMarkers = new ImpactMarkers(renderer.scene);
    const tracers = new Tracers(renderer.scene);
    const muzzleFlash = new MuzzleFlash(renderer.scene);
    // The Ridge Walker's long-shot warning (enemy AI v2 step 5).
    const glintMarkers = new GlintMarkers(renderer.scene);
    const scopeOverlay = new ScopeOverlay(hudRoot);
    const hitMarker = new HitMarker(hudRoot);
    const longShotCallout = new LongShotCallout(hudRoot);

    onProgress?.('Loading weapons…', 0.05);
    // The stored loadout is only ever consumed for the three unrestricted modes (see
    // modeUsesCustomLoadout) - harmless to always read/pass it in otherwise, every restricted
    // mode's own branch ignores the third parameter entirely.
    const storedLoadout = loadStoredLoadout();
    const loadout = resolveWeaponLoadout(currentGameMode, Math.random, storedLoadout);
    // Goose Horde multiplayer's limited ammo economy (per explicit user request) - every other
    // mode omits this entirely, keeping the existing unlimited-reload behavior unchanged.
    const isHordeMultiplayer = isHordeMode && !!multiplayer;
    const initialReserveAmmo = isHordeMultiplayer
      ? Object.fromEntries(
          loadout.weaponIds.map((id) => [id, (WEAPON_DEFINITIONS[id]?.magazineSize ?? 0) * HORDE_STARTING_RESERVE_MAGAZINES]),
        )
      : undefined;
    // Extracted into a reusable closure (not just called once inline) - a mid-match Loadout change
    // (see applyPendingLoadoutIfNeeded) needs to rebuild a fresh WeaponManager from a *new* set of
    // weaponIds at the player's next respawn, using the exact same callbacks the original match
    // start already wires up. Every callback below reads `game.weaponManager`/`game.thrownGeese`
    // (the instance's *current* fields) rather than closing over a specific WeaponManager instance,
    // so a later rebuild doesn't leave stale closures pointing at the disposed one - `game` isn't
    // assigned in this outer scope until after the very first call resolves, but none of these
    // callbacks fire until real gameplay ticks later, by which point it's always assigned.
    const buildWeaponManager = (
      weaponIds: string[],
      damageOverrides?: Readonly<Record<string, number>>,
      reserveAmmo?: Readonly<Record<string, number>>,
    ) =>
      WeaponManager.create(
        renderer.camera,
        physics,
        weaponIds,
        scopeOverlay,
        (point, isEntityHit) => {
          impactMarkers.spawn(point, isEntityHit);
          // A blade has its own sound (playKnifeHit below); only rounds strike like bullets.
          if (WEAPON_DEFINITIONS[game.weaponManager.activeWeaponId]?.kind !== 'melee') game.impactSound(point, isEntityHit);
          // Once per tick: this fires per pellet, so a shotgun blast stacked up to 8 hit sounds.
          if (isEntityHit && game.lastHitConfirmTick !== game.tickCount) {
            game.lastHitConfirmTick = game.tickCount;
            hitMarker.trigger();
            sound.playHitConfirm();
            if (WEAPON_DEFINITIONS[game.weaponManager.activeWeaponId]?.kind === 'melee') sound.playKnifeHit();
          }
        },
        (start, end) => {
          tracers.spawn(start, end);
          // Purely cosmetic on the receiving end (MULTIPLAYER_PLAN.md §3) - the shot itself already
          // resolved locally (damage, if any, is reported separately via the hit pipeline below).
          multiplayer?.connection.send({
            type: 'fireEvent',
            senderSlot: multiplayer.ownSlot,
            originX: start.x,
            originY: start.y,
            originZ: start.z,
            endX: end.x,
            endY: end.y,
            endZ: end.z,
            // activeWeaponId, not weaponSlotNames[activeWeaponIndex] - the latter returns the
            // display name (e.g. "P9 Pistol"), which playGunshot's sound profile lookup never
            // matches, silently falling through to its default sound. This is why every
            // multiplayer opponent's gunshot once sounded the same regardless of weapon.
            weaponId: game.weaponManager.activeWeaponId,
          });
        },
        (origin, weaponId) => {
          sound.playKnifeSwing(weaponId);
          multiplayer?.connection.send({
            type: 'fireEvent',
            senderSlot: multiplayer.ownSlot,
            originX: origin.x,
            originY: origin.y,
            originZ: origin.z,
            endX: origin.x,
            endY: origin.y,
            endZ: origin.z,
            weaponId,
          });
        },
        (weaponId) => {
          input.vibrate(WEAPON_DEFINITIONS[weaponId]?.automatic ? 'automatic' : 'fire');
          if (WEAPON_DEFINITIONS[weaponId]?.kind !== 'melee') {
            sound.playGunshot(weaponId);
            sound.playCasing(game.stepSurfaceAt(player.position));
          }
        },
        (weaponId) => sound.playReloadClick(weaponId),
        (distance) => longShotCallout.show(distance),
        (point, weaponId) => {
          muzzleFlash.spawn(point);
          game.secondsSinceShot = 0;
          // Threat perception (2026-07-10 review, enemy AI phase A): a real gunshot alerts nearby
          // idle enemies toward roughly where it came from, same as a real firefight - previously
          // enemies had no hearing at all, only reacting once the player walked inside their much
          // shorter detection bubble. The weapon id sets how far it carries (enemy AI v2 step 1).
          // Harmless no-op in multiplayer (no Enemy instances exist there).
          entityManager.notifyGunshot(point, weaponId);
        },
        // Goose Launcher's isProjectile firing path (see WeaponManager.fireShot) - spawns a real
        // ballistic ThrownGoose instead of instant hitscan, reusing the exact same thrownGeese map/
        // updateThrownGeese loop Goose Toss's pickup-and-throw already uses (see ThrownGoose.ts's
        // class comment on why the two share one plumbing).
        (origin, _muzzleWorld, direction) => {
          const id = crypto.randomUUID();
          const spawnPoint = origin.clone().addScaledVector(direction, 0.6);
          const velocity = direction.clone().multiplyScalar(GOOSE_LAUNCHER_PROJECTILE_SPEED);
          const ownSlot = multiplayer?.ownSlot ?? null;
          const thrown = new ThrownGoose(id, ownSlot, 'gooseLauncher', spawnPoint, velocity);
          renderer.scene.add(thrown.mesh);
          game.thrownGeese.set(id, thrown);
          if (multiplayer) {
            multiplayer.connection.send({
              type: 'gooseThrown',
              senderSlot: multiplayer.ownSlot,
              id,
              originX: spawnPoint.x,
              originY: spawnPoint.y,
              originZ: spawnPoint.z,
              velX: velocity.x,
              velY: velocity.y,
              velZ: velocity.z,
              source: 'gooseLauncher',
            });
          }
        },
        damageOverrides,
        reserveAmmo,
        // Facility lamps are not physics colliders: each ranged pellet's ray is tested against them.
        (origin, direction, distance, melee) => game.handleHitscanRay(origin, direction, distance, melee),
        // Read fresh on every build, so a skin equipped mid-match shows from the next respawn.
        loadStoredSkins(),
        loadStoredAttachments(),
      );
    const weaponManager = await buildWeaponManager(loadout.weaponIds, loadout.damageOverrides, initialReserveAmmo);

    onProgress?.('Loading combatants…', 0.1);
    const entityManager = await EntityManager.create(
      renderer.scene,
      physics,
      (label) => {
        scoreState.value += 1;
        killFeed.show(label);
      },
      {
        // hitPlayer damage/hurt-sound already happens inside Enemy.fireRangedShot via
        // player.takeDamage (which itself triggers Player's onDamaged hook) - this callback is
        // purely the cosmetic side (tracer/impact/gunshot), matching WeaponManager's own onFire wiring.
        onRangedShotFired: (origin, end, hitPlayer) => {
          tracers.spawn(origin, end, ENEMY_RANGED_TRACER_COLOR);
          impactMarkers.spawn(end, hitPlayer);
          // Placed where the enemy stands: the engine works out distance, direction and what
          // lies between (docs/sound.md). A miss that passes close is heard going by.
          sound.playGunshot('enemy-rifle', origin);
          if (!hitPlayer) game.shotPassed(origin, end);
          // An enemy's round holes a window on its way, as a player's does (docs/glass.md).
          const reach = origin.distanceTo(end);
          if (reach > 0.01) game.shootGlass(origin, end.clone().sub(origin).divideScalar(reach), reach, 1);
        },
        // `position` is at the feet; stepSurfaceAt takes a body's centre.
        onFootstep: (position, running) => sound.playFootstep(
          game.stepSurfaceAt({ x: position.x, y: position.y + PLAYER_HEIGHT / 2, z: position.z }), running ? 'run' : 'walk', position, true),
        onMeleeSwing: (origin) => sound.playMeleeSwing(origin),
        // Enemy AI v2 step 5: the squad's voiced callout for this tick, and visual cues - both
        // attenuated and panned like enemy gunshots, so they read as coming from that enemy.
        onCallout: (event) => {
          if (event.kind === 'glint' || event.kind === 'staggered') return;
          const origin = new THREE.Vector3(event.x, event.y, event.z);
          sound.playCallout(event.kind, origin);
        },
        onCue: (event) => {
          if (event.kind !== 'glint') return;
          const origin = new THREE.Vector3(event.x, event.y, event.z);
          glintMarkers.spawn(origin, ENEMY_GLINT_LEAD_TIME);
          sound.playGlint(origin);
        },
      },
      // Enemies may not pick a spot inside a house or a watch tower - the same check spawns use.
      { obstacles, isBlocked: isSpawnBlocked },
    );

    // Multiplayer matches are pure PvP (MULTIPLAYER_PLAN.md's premise: the bot/enemy system is
    // single-player "training" only) - never spawn AI encounters here, regardless of matchConfig.
    // Goose Horde also skips this (single-player's own hordeMode toggle) - the horde flock below
    // is the only thing attacking the player in that mode, not the regular enemy roster.
    if (!multiplayer && !matchConfig.hordeMode) {
      const counts = Game.encounterCounts(matchConfig);
      await Game.spawnEncountersAsync(entityManager, counts.targets, counts.enemies, facility, (status, spawnRatio) => {
        onProgress?.(status, 0.15 + spawnRatio * 0.85);
      });
    }

    const gooseAnnouncement = new GooseAnnouncement(hudRoot);
    const bigAnnouncement = new BigAnnouncement(hudRoot);
    // Under the scoreboard in a room; in its place when playing alone.
    const hordeHud = isHordeMode ? new HordeHud(hudRoot, multiplayer ? 170 : 122) : null;
    // A mode with a panel top centre takes its headlines below the crosshair.
    if (isHordeMode || multiplayer?.gameMode === 'kingOfTheHill' || (matchConfig.directorMode && !multiplayer)) bigAnnouncement.moveBelowCrosshair();
    const explosionEffect = new ExplosionEffect(renderer.scene, renderer.camera, {
      world: physics.world,
      floor: facility ? undefined : (x, y, z) => floorBelow(physics.world, x, y, z),
    });
    // Single-player and the multiplayer host run every goose authoritative (see GooseManager's
    // class comment); a guest only ever mirrors what the host broadcasts, never spawns/adjudicates
    // on its own - onNetworkSpawn/onNetworkSnapshot/onNetworkExplosion are host-only (undefined,
    // and therefore never invoked, for single-player and guests), onLocalHitReported is guest-only.
    const gooseManager = new GooseManager(renderer.scene, physics, {
      onGooseSpawned: () => gooseAnnouncement.show('A goose has appeared!'),
      onExplosion: (position, radius) => {
        if (position.distanceTo(player.position) <= 10) input.vibrate('explosion');
        explosionEffect.spawn(position, radius);
        sound.playExplosion(position);
        game.breakGlassNear(position, GOOSE_GLASS_RADIUS, false);
      },
      onNetworkSpawn:
        multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'gooseSpawned', id, x, y, z }) : undefined,
      onNetworkSnapshot:
        multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'gooseSnapshot', id, x, y, z }) : undefined,
      onNetworkExplosion:
        multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'gooseExploded', id, x, y, z }) : undefined,
      onLocalHitReported:
        multiplayer?.role === 'guest' ? (id) => multiplayer.connection.send({ type: 'gooseHitEvent', senderSlot: multiplayer.ownSlot, id }) : undefined,
    }, multiplayer?.gameMode === 'gooseToss' ? GOOSE_TOSS_MAX_CONCURRENT : GOOSE_MAX_CONCURRENT,
    // Indoors every goose lands on clear floor (docs/facility-map.md, "Modes on the Facility").
    facility ? facilityGoosePlacement(facility.layout, Math.random, facility.objects) : null);
    // Guests don't spawn anything themselves - they wait for the host's own initial-batch
    // gooseSpawned broadcasts (sent from this same call on the host's client) to arrive.
    // Goose Horde is excluded (per explicit user request "no other goose must spawn that are not
    // part of the wave") - the ambient wandering flock is a different mode's feature entirely.
    // No ambient flock on the Facility either (docs/facility-map.md, section 1), except Goose Toss's
    // pickups, which are the whole mode.
    if ((!facility || multiplayer?.gameMode === 'gooseToss') && !isHordeMode && (!multiplayer || multiplayer.role === 'host')) {
      gooseManager.spawnInitialBatch(ownSpawn.x, ownSpawn.y);
    }

    // One table of twelve waves for solo and co-op (entities/hordeRules.ts scales it to the squad).
    // Host-authoritative in multiplayer (same split as GooseManager); single-player is always
    // "authoritative" since there's no one else to defer to.
    const hordeWaveTable = HORDE_WAVE_TABLE;
    // The manager starts its first wave as it is built, before the Game (and the live roster) exist:
    // these are filled in further down, once they do.
    let hordeEvents: {
      waveStart(wave: number, boss: HordeBossId | undefined): void;
      waveCleared(wave: number): void;
      cleared(): void;
      supplyEarned(): void;
    } | null = null;
    let hordeSquadSize: () => number = () => multiplayer?.roster.length ?? 1;
    const hordeGooseManager = isHordeMode
      ? new HordeGooseManager(
          renderer.scene,
          physics,
          {
            onWaveStart: (wave, boss) => {
              if (boss) {
                bigAnnouncement.show(HORDE_BOSSES[boss].name);
                sound.playObjectiveCue('alert');
              } else {
                gooseAnnouncement.show(`Wave ${wave} of ${hordeWaveTable.length} incoming...`);
              }
              hordeEvents?.waveStart(wave, boss);
            },
            onWaveCleared: (wave) => hordeEvents?.waveCleared(wave),
            onCleared: () => {
              gooseAnnouncement.show('The horde is broken. You survived!');
              hordeEvents?.cleared();
            },
            onSupplyEarned: () => hordeEvents?.supplyEarned(),
            onExplosion: (position, stats) => {
              if (position.distanceTo(player.position) <= 10) input.vibrate('explosion');
              explosionEffect.spawn(position, stats.blastRadius);
              const distance = position.distanceTo(player.position);
              sound.playExplosion(position);
              game.breakGlassNear(position, GOOSE_GLASS_RADIUS, false);
              // Every client independently checks its OWN player against the blast (self-
              // authoritative over own health, same trust model as every other explosion in this
              // project) - this callback fires identically whether the local client decided the
              // explosion (authoritative side) or is just mirroring one via applyExplosion
              // (follower side), so no separate multiplayer-specific damage path is needed.
              const damage = computeExplosionDamage(distance, stats.blastRadius, stats.blastDamage);
              if (damage > 0) player.takeDamage(damage);
              const knockback = computeKnockbackStrength(distance, stats.blastRadius, stats.knockback);
              if (knockback > 0) player.applyKnockback(player.position.clone().sub(position), knockback);
            },
            onNetworkSpawn:
              multiplayer?.role === 'host'
                ? (id, x, y, z, flavor, boss) => multiplayer.connection.send({ type: 'hordeGooseSpawned', id, x, y, z, flavor, ...(boss ? { boss } : {}) })
                : undefined,
            onNetworkSnapshot:
              multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'hordeGooseSnapshot', id, x, y, z }) : undefined,
            onNetworkExplosion:
              multiplayer?.role === 'host'
                ? (id, x, y, z, stomp) => multiplayer.connection.send({ type: 'hordeGooseExploded', id, x, y, z, ...(stomp ? { stomp } : {}) })
                : undefined,
            onNetworkRemove: multiplayer?.role === 'host' ? (id) => multiplayer.connection.send({ type: 'hordeGooseRemoved', id }) : undefined,
            onNetworkWaveStart: multiplayer?.role === 'host' ? (wave) => multiplayer.connection.send({ type: 'hordeWaveStarted', wave }) : undefined,
            onNetworkCleared: multiplayer?.role === 'host' ? () => multiplayer.connection.send({ type: 'hordeCleared' }) : undefined,
            onNetworkReset: multiplayer?.role === 'host' ? () => multiplayer.connection.send({ type: 'hordeReset' }) : undefined,
            onNetworkState: multiplayer?.role === 'host' ? (state) => multiplayer.connection.send({ type: 'hordeState', ...state }) : undefined,
            onLocalHitReported:
              multiplayer?.role === 'guest'
                ? (id, damage) => multiplayer.connection.send({ type: 'hordeGooseHitEvent', senderSlot: multiplayer.ownSlot, id, damage: Math.min(DAMAGE_EVENT_MAX_AMOUNT, Math.max(0, damage)) })
                : undefined,
          },
          // Centered on this client's own spawn point (random in single-player, this client's own
          // slot point in multiplayer) rather than a fixed world origin - now that single-player
          // horde spawns the player somewhere random on the map (not the middle), geese should
          // still emerge near wherever the player actually starts, not a fixed point that could be
          // far away. Only the host's own value matters in multiplayer (guests never spawn geese
          // themselves - see isAuthoritative below).
          ownSpawn.x,
          ownSpawn.y,
          hordeWaveTable,
          !multiplayer || multiplayer.role === 'host',
          // Indoors they come in through rooms away from every player (docs/facility-map.md).
          facility ? facilityHordeSite(facility.layout) : null,
          () => hordeSquadSize(),
          multiplayer?.ownSlot ?? 0,
        )
      : null;

    // Bonus golden goose - per a later explicit request, restricted to the default mode only (every
    // other mode either has its own reason the ambient goose doesn't fit - Goose Toss's unarmed
    // loadout can't shoot anything, Goose Horde already has its own wave geese and "no other goose
    // must spawn that are not part of the wave" - or, for Gun Game specifically, gets its own
    // distinct golden-goose variant instead, see the "1 kill from winning" grant in
    // updateMultiplayer). Single-player has no gameMode concept and is always effectively
    // 'default' (every other GameMode value is multiplayer-only, chosen in CreateRoomScreen, never
    // single-player's PlaySetupModal), so it keeps the ambient goose too, same as before. Single-
    // player and the multiplayer host run the spawn-timer/hit-attribution state machine themselves;
    // a guest is a pure follower (see BonusGooseManager's own isAuthoritative comment).
    // Never on the Facility (docs/facility-map.md, section 1).
    const isBonusGooseEnabled = !facility && !isHordeMode && (!multiplayer || multiplayer.gameMode === 'default');
    const bonusGooseManager = isBonusGooseEnabled
      ? new BonusGooseManager(
          renderer.scene,
          physics,
          {
            onSpawned: () => bigAnnouncement.show('A GOLDEN GOOSE HAS APPEARED!'),
            onKilled: (killerSlot) => {
              // null killerSlot only in single-player (no slot concept) - always this client there.
              const isMine = !multiplayer || killerSlot === multiplayer.ownSlot;
              if (!isMine) return;
              gooseAnnouncement.show('You claimed the Goose Launcher!');
              // game.weaponManager, not the create()-local `weaponManager`: a mid-match Loadout change
              // rebuilds it at the next respawn, and the stale capture granted the launcher to the
              // disposed instance (a frozen launcher model on screen, the live gun unchanged).
              void game.weaponManager.grantBonusWeapon('gooseLauncher', game.weaponManager.activeWeaponId);
            },
            onNetworkSpawn:
              multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'bonusGooseSpawned', id, x, y, z }) : undefined,
            onNetworkSnapshot:
              multiplayer?.role === 'host' ? (id, x, y, z) => multiplayer.connection.send({ type: 'bonusGooseSnapshot', id, x, y, z }) : undefined,
            onNetworkKilled:
              multiplayer?.role === 'host' ? (killerSlot) => multiplayer.connection.send({ type: 'bonusGooseKilled', killerSlot }) : undefined,
            onLocalHitReported:
              multiplayer?.role === 'guest' ? (id) => multiplayer.connection.send({ type: 'bonusGooseHitEvent', senderSlot: multiplayer.ownSlot, id }) : undefined,
          },
          !multiplayer || multiplayer.role === 'host',
          multiplayer?.ownSlot ?? null,
        )
      : null;

    // Goose Horde's supply crates (docs/goose-horde.md): earned by the squad's kills, placed by the
    // authoritative side (the host, or single-player itself). Indoors a crate lands on clear floor
    // near the player it is for.
    const supplyFloor = facility ? facilityFloorPoints(facility.layout, 1) : null;
    const ammoDropManager = isHordeMode || (matchConfig.directorMode && !multiplayer)
      ? new AmmoDropManager(renderer.scene, {
          // `activeMultiplayer` isn't assigned in this outer scope until later in this same
          // function, but this callback only ever fires during later gameplay ticks (a supply
          // drop, which never comes until the whole create() call has resolved) - same
          // forward-reference pattern already used for `game`/`weaponManager` elsewhere here.
          onNetworkSpawn:
            multiplayer?.role === 'host'
              ? (id, x, y, z) => {
                  multiplayer.connection.send({ type: 'hordeAmmoDropSpawned', id, x, y, z });
                  activeMultiplayer?.minimap.addItemDot(id);
                }
              : undefined,
        }, facility ? undefined : (x, y, z) => floorBelow(physics.world, x, y, z),
        supplyFloor
          ? (anchor) => {
              const near = supplyFloor.filter((point) => {
                const distance = Math.hypot(point.x - anchor.x, point.z - anchor.z);
                return distance >= 3 && distance <= 9;
              });
              return near.length > 0 ? near[Math.floor(Math.random() * near.length)]! : null;
            }
          : undefined)
      : null;

    // Every OTHER roster slot gets a RemotePlayer, positioned at its own match-start spawn point
    // (or the local player's own spawn as a harmless placeholder for a late-join/rejoin, where
    // other players' *current* positions aren't known yet - their next playerSnapshot corrects it
    // within one send interval, imperceptibly). Both sides already know where every player starts,
    // so no RemotePlayer needs to wait for a first network snapshot to appear in the right place.
    let activeMultiplayer: ActiveMultiplayer | null = null;
    if (multiplayer) {
      const ownUsername = multiplayer.roster.find((r) => r.slot === multiplayer.ownSlot)?.username ?? 'You';
      const roomCode = multiplayer.roomCode;
      const opponents = new Map<PlayerSlot, RemoteOpponent>();
      const usernames = new Map<PlayerSlot, string>([[multiplayer.ownSlot, ownUsername]]);
      const minimap = new Minimap(hudRoot, facility
        ? { worldRadius: FACILITY_MAP_RADIUS, layer: facility.mapLayer }
        : buildings ? { layer: new ValleyHouseMapLayer(buildings.houses) } : undefined);
      const multiplayerHud = new MultiplayerHud(hudRoot, multiplayer.ownSlot, ownUsername, roomCode);

      for (const entry of multiplayer.roster) {
        if (entry.slot === multiplayer.ownSlot) continue;
        const spawnPoint = multiplayer.spawns.find((s) => s.slot === entry.slot)?.point ?? { x: ownSpawn.x, z: ownSpawn.y };
        const remotePlayer = await RemotePlayer.create(
          physics,
          renderer.scene,
          new THREE.Vector3(spawnPoint.x, sampleHeight(spawnPoint.x, spawnPoint.z) + SPAWN_HEIGHT_OFFSET, spawnPoint.z),
          // The target's own client is what actually applies this to its health - see the class
          // comment on RemotePlayer and the DamageEventMessage comment in protocol.ts.
          (amount) =>
            multiplayer.connection.send({ type: 'damageEvent', senderSlot: multiplayer.ownSlot, targetSlot: entry.slot, amount, weaponId: game.weaponManager.activeWeaponId }),
        );
        opponents.set(entry.slot, { slot: entry.slot, remotePlayer, username: entry.username, health: player.maxHealth, lastMessageAt: performance.now(), firstSnapshotAt: null, isDead: false });
        usernames.set(entry.slot, entry.username);
        minimap.addDot(entry.slot);
        multiplayerHud.addOpponentRow(entry.slot, entry.username);
      }

      activeMultiplayer = {
        session: multiplayer,
        opponents,
        usernames,
        minimap,
        multiplayerHud,
        killLimit: multiplayer.killLimit,
        gooseDifficulty: multiplayer.gooseDifficulty,
        gameMode: multiplayer.gameMode,
        weather: multiplayer.weather,
        map: multiplayer.map,
        hostRoster: multiplayer.role === 'host' ? multiplayer.hostRoster ?? null : null,
        snapshotAccumulator: 0,
        hostSweepAccumulator: 0,
        deathTimer: 0,
        lastDamageSourceSlot: null,
        lastDamageSourceAt: 0,
        hordeEliminatedSlots: new Set<PlayerSlot>(),
        awaySlots: new Set<PlayerSlot>(),
      };
    }

    if (activeMultiplayer) {
      // MultiplayerHud (constructed above, alongside the rest of activeMultiplayer) shows both
      // players' health/score in different positions - the single-player-shaped elements here
      // would just be a redundant, incomplete (own-only) duplicate.
      hud.setScoreVisible(false);
      hud.setHealthVisible(false);
    }
    const hotbar = new Hotbar(hudRoot);
    hotbar.setSlots(weaponManager.weaponSlotNames);
    const weaponCaption = new WeaponCaption(hudRoot);

    // DeathScreen/PauseMenu click handlers need to call back into `game`, but it doesn't exist
    // until after construction - same circular-dependency shape as scoreState above, forward-ref instead.
    const gameRef: { current: Game | null } = { current: null };
    const deathScreen = new DeathScreen(
      hudRoot,
      () => void gameRef.current?.resetPlay(),
      () => onReturnToLobby?.(),
    );
    // PauseMenu is created before SettingsPanel so the settings overlay (later DOM sibling)
    // paints above it - opening Settings from the pause menu must show over it, not behind it.
    const pauseMenu = new PauseMenu(
      hudRoot,
      {
        onResume: () => input.resume(),
        onSettings: () => settingsPanel.show(),
        onResetPlay: () => void gameRef.current?.resetPlay(),
        onReturnToLobby: () => onReturnToLobby?.(),
        onRespawn: () => gameRef.current?.manualRespawn(),
        onLoadout: () => gameRef.current?.openLoadoutScreen(),
      },
      multiplayer !== undefined,
      modeUsesCustomLoadout(currentGameMode),
    );
    const settingsPanel = new SettingsPanel(
      hudRoot,
      () => settingsPanel.hide(),
      (value) => sound.setMasterVolume(value),
      (quality) => gameRef.current?.applyGraphicsQuality(GRAPHICS_QUALITY_PRESETS[quality]),
      (value) => gameRef.current?.applyFov(value),
      () => sound.applySettings(),
    );
    const perfOverlay = new PerfOverlay(hudRoot);

    const game = new Game(
      renderer,
      input,
      physics,
      player,
      chunkManager,
      buildings,
      watchTowers,
      facility,
      torch,
      remoteTorches,
      matchWeather,
      isSpawnBlocked,
      entityManager,
      weaponManager,
      impactMarkers,
      tracers,
      muzzleFlash,
      glintMarkers,
      gooseManager,
      hordeGooseManager,
      bonusGooseManager,
      ammoDropManager,
      gooseAnnouncement,
      bigAnnouncement,
      hordeHud,
      explosionEffect,
      hud,
      hotbar,
      hitMarker,
      damageVignette,
      damageArcs,
      deathScreen,
      weaponCaption,
      longShotCallout,
      killFeed,
      scopeOverlay,
      pauseMenu,
      settingsPanel,
      perfOverlay,
      sound,
      scoreState,
      matchConfig,
      sun,
      fillLight,
      activeMultiplayer,
      onMultiplayerMatchEnd,
      onMultiplayerRematchReceived,
      onOpponentLeftRoom,
    );
    gameRef.current = game;
    game.modeExplanationScreen = new ModeExplanationScreen(hudRoot, () => gameRef.current?.handleModeExplanationSkipClicked());
    game.rebuildWeaponManagerFn = buildWeaponManager;
    // A separate per-match instance from App.ts's own lobby LoadoutScreen (same duplication
    // SettingsPanel already has) - only ever opened from the pause menu, and only for the three
    // unrestricted modes (see PauseMenu's showLoadoutButton).
    // Built lazily on first open (see openLoadoutScreen) rather than here: most matches never open it,
    // and each instance used to cost several WebGL contexts (thumbnails plus a live preview) on every
    // match start, restricted modes included.
    game.hudRoot = hudRoot;
    game.pickups = createMatchPickups({
      scene: renderer.scene,
      mode: currentGameMode,
      facility: facility ? { layout: facility.layout, start: facility.start } : null,
      buildings,
      multiplayer: activeMultiplayer,
      player,
      weaponManager: () => game.weaponManager,
      // A grenade crate tops up the match's grenade carry (docs/pickups.md); built further down.
      grenades: grenadeSupplyFrom(() => game.grenades),
      onPickedUp: (kind, line) => {
        gooseAnnouncement.show(line);
        sound.playPickup(kind);
      },
    });
    if (facility && !activeMultiplayer) {
      game.soloMinimap = new Minimap(hudRoot, { worldRadius: FACILITY_MAP_RADIUS, layer: facility.mapLayer });
    }
    // Doors and breakers (docs/facility-map.md, section 12): a late joiner starts with the host's.
    // A door never closes on a living enemy or goose either.
    const others = () => ({
      enemies: entityManager.liveEnemyMotion(),
      geese: [...gooseManager.listForSync(), ...(hordeGooseManager?.listForSync() ?? [])],
    });
    if (facility) {
      const interaction = new FacilityInteraction({ objects: facility.objects, physics, camera: renderer.camera, player, hud, sound, multiplayer: activeMultiplayer, others });
      interaction.applyInitial(multiplayer?.worldObjects);
      setEnemyDoorGate(interaction.enemyGate, interaction.forgetEnemy);
      game.facilityInteraction = interaction;
    } else if (buildings) {
      // The Valley houses' doors (docs/enterable-buildings.md) run through the same interaction and
      // messages; enemies open them through the same gate as the Facility's.
      const interaction = new FacilityInteraction({ objects: buildings.houses.doors, physics, camera: renderer.camera, player, hud, sound, multiplayer: activeMultiplayer, others });
      interaction.applyInitial(multiplayer?.worldObjects);
      setEnemyDoorGate(interaction.enemyGate, interaction.forgetEnemy);
      game.facilityInteraction = interaction;
    }
    if (matchConfig.missionMode && !activeMultiplayer) game.startMission(hudRoot);
    if (game.showdown) {
      // The supply crates of its breathers carry a world marker.
      game.worldMarkers ??= new WorldMarkers(hudRoot);
      game.showdownHud = new ShowdownHud(hudRoot);
      // A match option, not a GameMode: its briefing opens through the same gate the mission's does.
      game.worldBriefingActive = true;
      game.modeExplanationParticipants = new Set();
      game.modeExplanationScreen.show(SHOWDOWN_EXPLANATION.title, SHOWDOWN_EXPLANATION.steps, 1);
    }
    if (hordeGooseManager) {
      game.worldMarkers ??= new WorldMarkers(hudRoot);
      if (activeMultiplayer) {
        const live = activeMultiplayer;
        hordeSquadSize = () => live.opponents.size + 1;
      }
      hordeEvents = {
        waveStart: () => game.onHordeWaveStart(),
        waveCleared: (wave) => game.onHordeWaveCleared(wave),
        cleared: () => game.onHordeCleared(),
        supplyEarned: () => game.dropHordeSupplies(),
      };
    }
    // The shared co-op layer (docs/coop.md): pings for a player's own side in every mode that has
    // sides, and the fallen and their revives in the co-op modes.
    if (multiplayer && activeMultiplayer) {
      const live = activeMultiplayer;
      game.worldMarkers ??= new WorldMarkers(hudRoot);
      game.squad = new SquadController({
        session: multiplayer,
        usernames: live.usernames,
        markers: game.worldMarkers,
        downed: new DownedOverlay(hudRoot, 'You are back when the next wave starts'),
        revives: currentGameMode === 'gooseHorde',
        isTeammate: (slot) => currentGameMode === 'gooseHorde' || (game.kingOfTheHillController?.isTeammate(slot) ?? false),
        positionOf: (slot) => live.opponents.get(slot)?.remotePlayer.position ?? null,
        aimPoint: () => game.aimPoint(),
        setPrompt: (text) => hud.setPrompt('interact', text),
        notify: (text) => killFeed.show(text),
        cue: (kind) => (kind === 'ping' ? sound.playPing() : sound.playObjectiveCue(kind)),
        setRowTag: (slot, tag) => live.multiplayerHud.setRowTag(slot, tag),
        reviveOwn: (health) => game.reviveOwnPlayer(health),
      });
    }

    // Per-mode controllers (see core/modeControllers/) - each mode gets at most one, matching its
    // own gameMode. Constructed here rather than earlier alongside their underlying managers
    // (goldenGooseManager, etc.) because GunGameController needs game.multiplayerMatchState, which
    // only exists once `game` itself does - same forward-reference shape as modeExplanationScreen/
    // loadoutScreen above.
    if (multiplayer?.gameMode === 'gooseToss') {
      game.gooseTossController = new GooseTossController(renderer.camera, renderer.scene, gooseManager, game.thrownGeese, multiplayer);
    }
    if (multiplayer?.gameMode === 'kingOfTheHill' && activeMultiplayer) {
      game.worldMarkers ??= new WorldMarkers(hudRoot);
      // Only the host places the hill: its sites, their order and whether four players make teams.
      const hostRng = mulberry32(getWorldSeed() + HILL_SITE_SEED_OFFSET);
      const sites = multiplayer.role === 'host' ? Game.hillSites(facility, isSpawnBlocked, hostRng) : null;
      game.kingOfTheHillController = new KingOfTheHillController(
        {
          session: multiplayer,
          matchState: game.multiplayerMatchState,
          view: new HillView(renderer.scene, (x, z) => sampleHeight(x, z)),
          hud: new KothHud(hudRoot),
          markers: game.worldMarkers,
          players: () => game.hillPlayers(),
          usernames: activeMultiplayer.usernames,
          announce: (text) => bigAnnouncement.show(text),
          notify: (text) => killFeed.show(text),
          cue: (kind) => sound.playObjectiveCue(kind),
          setPrompt: (text) => hud.setPrompt('interact', text),
          setSprintAllowed: (allowed) => player.setSprintAllowed(allowed),
        },
        sites,
        hostRng,
        playsInTeams(multiplayer.roster.length),
        // The Facility's rooms are small: a hill of 8 m would reach through their walls.
        facility ? 0.65 : 1,
      );
    }
    if (multiplayer?.gameMode === 'gunGame') {
      game.gunGameController = new GunGameController(multiplayer, game.multiplayerMatchState, gooseAnnouncement);
    }
    // Grenades: the system owns the carry, flight and blasts; these are its hooks into the match.
    game.grenades = new GrenadeSystem({
      scene: renderer.scene,
      physics,
      camera: renderer.camera,
      player,
      enabled: grenadesEnabled(currentGameMode),
      // One blast light for goose blasts and grenades alike: the light count never changes mid-match.
      blastLight: explosionEffect.light,
      // The loadout's grenade at match start; a mid-match Loadout change does not touch it.
      kind: equippedGrenade(storedLoadout),
      sound,
      targets: withBlastTargets(entityManager, hordeGooseManager),
      network: activeMultiplayer ? grenadeNetworkFor(activeMultiplayer) : null,
      // Goose Horde is co-op: a frag never hurts or pushes a teammate.
      friendlyFire: currentGameMode !== 'gooseHorde',
      // King of the Hill with four players is two against two: a frag spares your own side.
      isTeammate: (slot) => game.kingOfTheHillController?.isTeammate(slot) ?? false,
      floor: facility ? undefined : (x, y, z) => floorBelow(physics.world, x, y, z),
      canStartThrow: () => game.weaponManager.canStartThrow,
      onHandChange: (state) => (state === 'thrown' ? game.weaponManager.beginThrowLower() : game.weaponManager.setGrenadeInHand(state === 'cooking')),
      shootLampsNear: (position, radius) => {
        if (!facility) return;
        for (let i = 0; i < facility.world.lampCount; i++) {
          const lamp = facility.world.lampPosition(i);
          if (lamp && !facility.world.isLampDead(i) && position.distanceTo(new THREE.Vector3(lamp.x, lamp.y, lamp.z)) <= radius) game.destroyFacilityLamp(i, true);
        }
      },
      glass: buildings ? {
        sweep: (from, to, radius) => {
          const hit = buildings.houses.glass.sweep(from, to, radius);
          // The pane's normal on the side the grenade came from.
          return hit && { fraction: hit.at, normal: { x: -hit.pane.nx * hit.side, y: 0, z: -hit.pane.nz * hit.side }, pane: hit.pane.id, u: hit.u, v: hit.v, side: hit.side };
        },
        knock: (contact) => game.hitGlass(contact.pane, contact.u, contact.v, 1, contact.side, true),
        blast: (position) => game.breakGlassNear(position, FRAG_GLASS_RADIUS, true),
      } : undefined,
    });
    game.grenadeEffects = new GrenadeEffects({ system: game.grenades, camera: renderer.camera, scene: renderer.scene, hud, hudRoot, sound });
    game.laserDot = new LaserDot(renderer.scene);

    // Seed this match's running scoreboard from whatever a late join/rejoin was handed (empty for
    // a normal fresh match start - see MultiplayerSession.initialScoreboard's own comment).
    if (multiplayer) {
      game.multiplayerMatchState.seedFrom(multiplayer.initialScoreboard);
    }

    // Takes over from the room screen's own connection callbacks (which only knew how to update
    // now-hidden UI) - see PeerConnection.setCallbacks. Relay (host-only, transparent pass-through
    // of gameplay messages to every other connected guest) happens once here, before the
    // slot-aware local-application switch below - see the class comment on why this is safe to do
    // unconditionally rather than per message type.
    if (activeMultiplayer) {
      // Everything the network message router needs from this Game/create() closure, handed over as
      // one explicit context object (see MatchMessageRouter.ts) so the ~270-line message switch no
      // longer has to live inline in this method. Most members are the create()-local managers/
      // systems directly; the method-shaped ones wrap the handful of Game-private operations a
      // message case performs.
      const routerContext: MatchMessageContext = {
        multiplayer: activeMultiplayer,
        scene: renderer.scene,
        player,
        sound,
        stepSurfaceAt: (position) => game.stepSurfaceAt(position),
        shotPassed: (origin, end) => game.shotPassed(origin, end),
        tracers,
        muzzleFlash,
        explosionEffect,
        killFeed,
        gooseAnnouncement,
        gooseManager,
        // Getter, not a captured reference: a mid-match Loadout change rebuilds game.weaponManager,
        // and a stale capture would target the disposed instance (see game.weaponManager's comment).
        get weaponManager() {
          return game.weaponManager;
        },
        isHordeMode,
        thrownGeese: game.thrownGeese,
        scoreboard: game.multiplayerMatchState.scoreboard,
        deathCounts: game.multiplayerMatchState.deathCounts,
        get kingOfTheHill() {
          return game.kingOfTheHillController;
        },
        hordeGooseManager,
        get squad() {
          return game.squad;
        },
        hordeWaveStarted: () => game.onHordeWaveStart(),
        bonusGooseManager,
        ammoDropManager,
        applyNetworkDamage: (amount, sourceSlot, weaponId) => {
          game.pendingNetworkDamage += amount;
          activeMultiplayer.lastDamageSourceSlot = sourceSlot;
          activeMultiplayer.lastDamageSourceAt = performance.now();
          activeMultiplayer.lastDamageSourceWeaponId = weaponId;
        },
        healLocalPlayerToFull: () => game.healLocalPlayerToFull(),
        applyHostMatchEnd: (winnerSlot, scoreboard) => game.applyHostMatchEnd(winnerSlot, scoreboard),
        endedMatchVerdict: () => game.endedMatchVerdict(),
        checkHordeAllEliminated: () => game.checkHordeAllEliminated(),
        matchHasEnded: () => game.multiplayerMatchState.hasEnded,
        endLostHordeRun: () => game.endMultiplayerMatch(false, 'hordeWipe'),
        receiveModeExplanationReady: (slot) => game.receiveModeExplanationReady(slot),
        removeMultiplayerOpponent: (slot) => game.removeMultiplayerOpponent(slot),
        addMultiplayerOpponent: (slot, username) => game.addMultiplayerOpponent(slot, username),
        onRematchReceived: (params) => game.onMultiplayerRematchReceived?.(params),
        onOpponentLeftRoom: () => game.onOpponentLeftRoom?.(),
        destroyLamp: (lamp) => void (game.facility ? game.destroyFacilityLamp(lamp, false) : game.destroyHouseLamp(lamp, false)),
        syncLamps: (lamps) => game.syncFacilityLamps(lamps),
        glassHit: (pane, u, v, power, side) => {
          if (game.buildings?.houses.isPaneId(pane)) game.hitGlass(pane, u, v, power, side, false);
        },
        syncGlass: (panes) => game.buildings?.houses.syncGlass(panes),
        opponentInMatch: (slot) => game.noteOpponentInMatch(slot),
        noteSnapshotApplied: (slot, receivedAt) => game.matchTelemetry.recordSnapshot(slot, receivedAt),
        // Getter: assigned right after construction, before any message can arrive.
        get pickups() {
          return game.pickups;
        },
        worldInteract: (slot, kind, id) => game.facilityInteraction?.receiveInteract(slot, kind, id),
        worldObjectState: (doors, breakers, valleyDoors) => game.facilityInteraction?.receiveState(doors, breakers, valleyDoors),
        get grenades() {
          return game.grenades;
        },
      };

      activeMultiplayer.session.connection.setCallbacks({
        onConnected: () => {}, // side effects for a mid-match join/rejoin live in onHostHello below, not here
        // Guest: its one connection (to the host) closing always ends the match - star topology
        // gives it no path to any other guest without the host relaying, so losing the host is
        // unrecoverable for it (it can still rejoin the same room code later, per the
        // WelcomeMessage.activeMatch path in JoinRoomScreen - just not by staying on this screen).
        // Host: one guest's connection closing does NOT end the match - the remaining players keep
        // playing (per user decision), and everyone else just needs that slot's RemotePlayer/HUD/
        // minimap removed.
        onPeerDisconnected: (slot) => {
          if (activeMultiplayer.session.role === 'guest') {
            // Already on the podium: endMultiplayerMatch is a no-op once ended, so a host who closed
            // the tab (instead of clicking Return to Lobby, which sends hostLeftRoom) left the guest
            // stranded there forever. Treat it the same as hostLeftRoom.
            if (game.multiplayerMatchState.hasEnded) {
              game.onOpponentLeftRoom?.();
              return;
            }
            game.endMultiplayerMatch(false, 'opponentDisconnected');
            return;
          }
          activeMultiplayer.awaySlots.delete(slot);
          activeMultiplayer.hostRoster?.handleDisconnect(slot, performance.now());
          game.removeMultiplayerOpponent(slot);
          activeMultiplayer.session.connection.send({ type: 'playerLeft', slot });
        },
        // A dropped connection can surface as a WebRTC/PeerJS error rather than a clean 'close'
        // event (e.g. an abrupt network loss instead of a graceful page unload) - from a guest's
        // perspective that's the same "match is over" outcome; from the host's perspective there's
        // no specific slot to react to here (a genuinely per-guest error still fires that guest's
        // own connection 'close' separately, handled by onPeerDisconnected above).
        // Except a lost broker websocket ('brokerLost'): the data channel to the host doesn't use the
        // broker once open, so ending the match on it threw guests out of perfectly healthy games.
        onError: (_message, kind) => {
          if (kind === 'serverLost') {
            game.endMultiplayerMatch(false, 'serverLost');
            return;
          }
          if (activeMultiplayer.session.role === 'guest' && kind !== 'brokerLost') game.endMultiplayerMatch(false, 'opponentDisconnected');
        },
        onReservationExpired: (slot) => {
          if (activeMultiplayer.session.role !== 'host') return;
          activeMultiplayer.hostRoster?.release(slot);
          activeMultiplayer.session.connection.send({ type: 'playerLeft', slot });
        },
        // Server resume (docs/server-relay-design.md section 5.6): a player's connection dropped and
        // the server holds its slot while it reconnects. Not a disconnect: a notice, and the host's
        // staleness sweep leaves the slot alone until it is back.
        onPeerAway: (slot) => {
          activeMultiplayer.awaySlots.add(slot);
          killFeed.show(`${activeMultiplayer.usernames.get(slot) ?? 'A player'} reconnecting…`);
        },
        onPeerBack: (slot) => {
          activeMultiplayer.awaySlots.delete(slot);
          killFeed.show(`${activeMultiplayer.usernames.get(slot) ?? 'A player'} is back`);
        },
        onMessage: (message, senderSlot) => {
          if (message.type === 'gooseThrowExploded'
            && player.position.distanceTo(new THREE.Vector3(message.x, message.y, message.z)) <= 10) input.vibrate('explosion');
          routeMatchMessage(routerContext, message, senderSlot);
        },
        // Host-only - resolves a mid-match join/rejoin's hello into the exact reply to send back,
        // and (for anything past a normal pre-match lobby join, i.e. isMatchInProgress) performs
        // the actual "add this player to the running match" side effects (RemotePlayer/HUD row/
        // minimap dot + telling everyone else) before returning that reply - see HostRoster.ts and
        // protocol.ts's WelcomeMessage/PlayerJoinedMatchMessage docs for the full design.
        onHostHello: async ({ username, rejoinToken, features, peerId, assigned }) => {
          const hostRoster = activeMultiplayer.hostRoster;
          if (!hostRoster) return 'full'; // guest never receives a hello to resolve in the first place
          // An older build would load the Valley inside a Facility match: turned away before it takes a slot.
          if (!helloSupportsMap(features, activeMultiplayer.map)) return 'outdated';
          if (assigned !== null) hostRoster.adopt(assigned, username, rejoinToken, peerId);
          const outcome = assigned ?? hostRoster.handleHello(username, rejoinToken, performance.now(), peerId);
          if (outcome.outcome === 'full') return 'full';

          if (outcome.outcome === 'joined') {
            // A brand-new player may be handed a departed player's slot; don't let them inherit that
            // score (see the matching reset in MatchMessageRouter's playerJoinedMatch case).
            game.multiplayerMatchState.scoreboard.delete(outcome.slot);
            game.multiplayerMatchState.deathCounts.delete(outcome.slot);
          }
          if (hostRoster.isMatchInProgress()) {
            const otherPositions = Array.from(activeMultiplayer.opponents.values(), (o) => ({ x: o.remotePlayer.position.x, z: o.remotePlayer.position.z }));
            otherPositions.push({ x: player.position.x, z: player.position.z });
            const spawnPoint = pickRandomRespawnPoint(otherPositions, game.isSpawnBlocked);
            await game.addMultiplayerOpponent(outcome.slot, username);
            // The add was cancelled while the model loaded (removeMultiplayerOpponent ran for this slot,
            // e.g. another hello took it over): announcing it now would give the other guests a ghost.
            // A joiner whose own connection dropped meanwhile is not caught here: PeerConnection sees
            // that close and, once this returns, reports the slot through onPeerDisconnected instead
            // of sending the welcome, which takes the player out again and sends playerLeft.
            if (!activeMultiplayer.opponents.has(outcome.slot)) return 'full';
            // Read after the await: another player joining while this one's model loaded is in the
            // roster now, though its playerJoinedMatch went out before this player was connected.
            // Connected slots only: a slot in its rejoin grace period would be a frozen ghost here.
            const roster = hostRoster.connectedRoster();
            activeMultiplayer.session.connection.send({
              type: 'playerJoinedMatch',
              slot: outcome.slot,
              username,
              isRejoin: outcome.outcome === 'rejoined',
              peerId: hostRoster.peerIdOf(outcome.slot),
            });
            return {
              type: 'welcome',
              yourSlot: outcome.slot,
              isRejoin: outcome.outcome === 'rejoined',
              hostUsername: activeMultiplayer.usernames.get(HOST_SLOT) ?? 'Host',
              roster,
              activeMatch: {
                seed: getWorldSeed(),
                killLimit: activeMultiplayer.killLimit,
                gooseDifficulty: activeMultiplayer.gooseDifficulty,
                gameMode: activeMultiplayer.gameMode,
                weather: activeMultiplayer.weather,
                map: activeMultiplayer.map,
                // Only slots in the roster handed over above: the joiner learns usernames from that
                // roster alone, so a reserved or departed slot's score would sit in its scoreboard with
                // no name and silently drop off its podium (which iterates known usernames).
                scoreboard: Array.from(game.multiplayerMatchState.scoreboard, ([slot, score]) => ({ slot, score })).filter((entry) =>
                  roster.some((rosterEntry) => rosterEntry.slot === entry.slot),
                ),
                spawnPoint: { x: spawnPoint.x, z: spawnPoint.z },
                ...(game.facility ? { deadLamps: game.facility.world.deadLampIndices(), worldObjects: game.facility.objects.wire() } : {}),
                ...(game.buildings ? { deadLamps: game.buildings.houses.lights.deadLampIds(), worldObjects: game.buildings.houses.doors.wire() } : {}),
              },
            };
          }

          return {
            type: 'welcome',
            yourSlot: outcome.slot,
            isRejoin: outcome.outcome === 'rejoined',
            hostUsername: activeMultiplayer.usernames.get(HOST_SLOT) ?? 'Host',
            roster: hostRoster.connectedRoster(),
          };
        },
      });

      // A guest's own callbacks (above) are only ready to receive gooseSpawned/etc. from this
      // exact point on - the host's initial-batch broadcasts (sent much earlier in this same
      // create() call, while this client was still loading assets) may well have already been
      // sent and lost. Rather than guess at timing, just ask: covers both a guest that missed the
      // initial batch and a late-joiner/rejoiner that missed everything before it connected (see
      // GooseSyncRequestMessage's own comment).
      if (activeMultiplayer.session.role === 'guest') {
        // gooseSyncRequest/hordeSyncRequest are each mode-specific - the ambient ("wild") flock
        // gooseSyncRequest asks about never spawns in Goose Horde, and vice versa, so each is only
        // sent for its own mode to avoid a pointless round trip the host would just no-op anyway.
        if (activeMultiplayer.gameMode !== 'gooseHorde') {
          activeMultiplayer.session.connection.send({ type: 'gooseSyncRequest', senderSlot: activeMultiplayer.session.ownSlot });
        } else {
          activeMultiplayer.session.connection.send({ type: 'hordeSyncRequest', senderSlot: activeMultiplayer.session.ownSlot });
        }
      }
    }

    // Mode-briefing gate (per explicit user request - see worldBriefingActive's own comment):
    // every mode except 'default' gets a pre-match explanation the world waits on. Skipped
    // entirely for a late join/rejoin (multiplayer.showModeExplanation === false - see its own
    // comment on MultiplayerSession), which drops straight into an already-live match.
    if (!multiplayer || multiplayer.showModeExplanation) {
      const effectiveMode: GameMode = multiplayer?.gameMode ?? (isHordeMode ? 'gooseHorde' : 'default');
      const totalPlayers = activeMultiplayer ? activeMultiplayer.opponents.size + 1 : 1;
      game.beginModeExplanation(effectiveMode, totalPlayers);
    }

    // Compile hidden lab materials with the match's full light pool before the first descent.
    const undergroundGroups = watchTowers?.getUndergroundTowers() ?? NO_TOWERS;
    const visibility = undergroundGroups.map(tower => tower.group.visible);
    try {
      for (const tower of undergroundGroups) tower.group.visible = true;
      if (undergroundGroups.length > 0) renderer.webgl.compile(renderer.scene, renderer.camera);
    } finally {
      undergroundGroups.forEach((tower, index) => { tower.group.visible = visibility[index]!; });
    }
    return game;
  }

  /** Requesting pointer lock here (rather than leaving the player to click "Resume" on the pause
   * menu that isPaused's own formula shows whenever input isn't locked) lets a match start already
   * playable instead of paused-by-default. Still gated on the browser's pointer-lock user-gesture
   * requirement like every other call site (resetPlay, multiplayerRespawn) - this only succeeds
   * when start() runs close enough behind the click that triggered match creation (Play/Start
   * Match for whoever clicked it) to still carry that gesture's activation forward through
   * Game.create()'s async loading. If it doesn't (a slow load, or a guest whose match start arrived
   * over the network with no local click at all), it fails silently and the existing pause menu
   * click-to-resume gate is exactly today's fallback - never worse than before. */
  start(): void {
    this.loop.start();
    // A host that dropped while this guest was still loading fired its close event on the room
    // screen's callbacks (or App's silenced ones during a rematch), never on Game's, so the guest
    // would otherwise play on alone against a dead connection forever.
    if (this.multiplayer?.session.role === 'guest' && !this.multiplayer.session.connection.isConnectedTo(HOST_SLOT)) {
      this.endMultiplayerMatch(false, 'opponentDisconnected');
      return;
    }
    // A locked pointer hides the OS cursor - the player couldn't actually see/click the mode
    // briefing's Skip button if it were requested here while worldBriefingActive is still true.
    // dismissModeExplanation() requests it instead, once the briefing actually closes.
    if (!this.worldBriefingActive) this.input.resume();
  }

  /** Tears down everything this Game instance owns - WebGL context, DOM-appended HUD/menu
   * elements, and input listeners - so App can cleanly return to the lobby and later start a
   * fresh match without leaking GL contexts or stacking duplicate HUD nodes.
   *
   * `keepConnectionAlive` (MULTIPLAYER_PLAN.md §7 phase 4): set when App is tearing this Game down
   * to immediately create a fresh one on the same room for a rematch - the underlying
   * PeerConnection must survive the swap, or there'd be no connection left for the new Game to use. */
  dispose(options?: { keepConnectionAlive?: boolean }): void {
    this.disposed = true;
    this.loop.stop();
    // Before the renderer and the physics world go: the facility removes its own body and frees its
    // GPU resources. The height override and the enemy navigator are module-level, and the lobby
    // samples the valley again after this match.
    this.facility?.world.dispose();
    this.facility?.objects.dispose();
    this.facilityInteraction?.dispose();
    this.buildings?.houses.dispose();
    this.facility?.lampBreak.dispose();
    this.torch?.dispose();
    this.remoteTorches?.dispose();
    this.undergroundLights?.dispose();
    clearUnderground();
    setHeightOverride(null);
    setEnemyNavigator(null);
    setEnemyDoorGate(null);
    setEnemyFloor(null);
    setEnemyEntrance(null);
    document.removeEventListener('keydown', this.onDebugKeyDown);
    this.input.dispose();
    this.renderer.dispose();
    this.hud.dispose();
    this.hotbar.dispose();
    this.hitMarker.dispose();
    this.damageVignette.dispose();
    this.damageArcs.dispose();
    this.uplinkBeacons?.dispose();
    this.worldMarkers?.dispose();
    this.deathScreen.dispose();
    this.weaponCaption.dispose();
    this.longShotCallout.dispose();
    this.killFeed.dispose();
    this.gooseAnnouncement.dispose();
    this.bigAnnouncement.dispose();
    this.hordeHud?.dispose();
    this.showdownHud?.dispose();
    this.squad?.dispose();
    this.modeExplanationScreen?.dispose();
    this.loadoutScreen?.dispose();
    this.explosionEffect.dispose();
    this.grenadeEffects?.dispose();
    this.grenades?.dispose();
    this.glintMarkers.dispose();
    this.laserDot?.dispose();
    this.gooseManager.dispose();
    this.kingOfTheHillController?.dispose();
    this.hordeGooseManager?.dispose();
    this.bonusGooseManager?.dispose();
    this.ammoDropManager?.dispose();
    this.pickups?.dispose();
    for (const thrown of this.thrownGeese.values()) thrown.dispose(this.renderer.scene);
    this.thrownGeese.clear();
    this.gooseTossController?.dispose();
    this.scopeOverlay.dispose();
    this.pauseMenu.dispose();
    this.settingsPanel.dispose();
    this.perfOverlay.dispose();
    this.sound.dispose();
    if (this.multiplayer) {
      for (const opponent of this.multiplayer.opponents.values()) opponent.remotePlayer.dispose(this.renderer.scene);
    }
    this.multiplayer?.minimap.dispose();
    this.soloMinimap?.dispose();
    this.multiplayer?.multiplayerHud.dispose();
    if (!options?.keepConnectionAlive) {
      this.multiplayer?.session.connection.dispose();
    }
    this.multiplayer = null;
    // Invalidate any in-flight spawnEncountersAsync loop *before* freeing the physics world -
    // its frame-yielded batches would otherwise call createRigidBody on freed WASM memory.
    this.spawnGeneration++;
    this.physics.dispose();
    window.__gameDebug = undefined;
  }

  /** Practice-reset (T key, or the death screen's Respawn button): fresh targets/enemies, full
   * ammo on every weapon, full health, score back to 0 - a clean slate without needing a page
   * reload. Works even while dead. Reuses the enemy/target counts chosen at match setup, not the
   * class defaults. Also re-requests pointer lock, since it may be the death screen calling this
   * after releasePointerLock() freed the mouse to make its buttons clickable.
   *
   * Multiplayer: routes to multiplayerRespawn() instead, and only while actually dead - pressing T
   * (or clicking the death screen's Respawn button, which calls this same method) mid-match while
   * still alive must stay a no-op, or it'd let a losing player escape a fight by teleporting home
   * on demand. Auto-respawn (MULTIPLAYER_RESPAWN_DELAY after death, see updateMultiplayer) already
   * calls multiplayerRespawn() on its own, so this is just a way to skip that wait, not a separate
   * reset path - it must never touch matchConfig/entityManager (there's no AI to reset, and
   * spawnEncountersAsync must never run in a multiplayer match at all). */
  private async resetPlay(): Promise<void> {
    if (this.multiplayer) {
      if (this.player.isDead) void this.multiplayerRespawn();
      return;
    }

    // A mid-match Loadout change (see handleLoadoutScreenClosed) takes effect right here - the
    // single-player equivalent of "the next respawn" (both an actual death-respawn and a manual
    // "Restart" restart count, since both put the player back at a fresh spawn point). Awaited
    // before resetAllAmmo() below so that call always targets the *current* WeaponManager, not one
    // about to be disposed.
    await this.applyPendingLoadoutIfNeeded();

    // Goose Horde: dying restarts the whole challenge from wave 1 (per explicit user request) at a
    // fresh random point on the map, not the fixed single-player spawn, and skips respawning
    // enemies/targets/the ambient goose flock entirely - none of those are part of this mode.
    // The Facility puts the player back at the same start every time.
    const spawnPoint = this.facility
      ? new THREE.Vector2(this.facility.start.x, this.facility.start.z)
      : this.hordeGooseManager
        ? pickRandomHordeSpawnPoint(this.isSpawnBlocked)
        : clearFixedSpawnPoint(this.isSpawnBlocked);
    const spawnY = sampleHeight(spawnPoint.x, spawnPoint.y) + SPAWN_HEIGHT_OFFSET;
    this.player.respawn(new THREE.Vector3(spawnPoint.x, spawnY, spawnPoint.y));
    this.grenades?.resetMatch();
    this.grenadeEffects?.resetMatch();
    this.explosionEffect.clear();
    // Re-arm death handling at the respawn itself, not on the next tick: this runs after an await,
    // so a goose explosion landing between here and that tick would otherwise kill the player with
    // deathHandled still true from the previous death, skipping the whole death sequence.
    this.deathHandled = false;
    this.weaponManager.resetAllAmmo();
    this.entityManager.clearAll();
    this.director?.reset();
    this.directorLastHealth = this.player.currentHealth;
    this.directorLastSpawns = [];
    if (this.showdown && this.director) {
      // A new run: act 1 again, the score and the redeploys back.
      this.showdown = new ShowdownState(this.director, DIRECTOR_OPTIONS);
      this.showdownFinalePending = 0;
      this.ammoDropManager?.clearAll();
    }
    if (this.mission) this.restartMission();
    if (this.hordeGooseManager) {
      this.hordeSecondWinds = SECOND_WIND_RULES.start;
      this.hordeWon = false;
      this.ammoDropManager?.clearAll();
      this.hordeGooseManager.recenter(spawnPoint.x, spawnPoint.y);
      this.hordeGooseManager.resetToWaveOne();
    } else {
      this.gooseManager.clearAll();
      if (!this.facility) this.gooseManager.spawnInitialBatch(SPAWN_X, SPAWN_Z);
      const generation = ++this.spawnGeneration;
      const counts = Game.encounterCounts(this.matchConfig);
      void Game.spawnEncountersAsync(
        this.entityManager,
        counts.targets,
        counts.enemies,
        this.facility,
        undefined,
        () => this.spawnGeneration !== generation,
      );
    }
    this.impactMarkers.clear();
    this.tracers.clear();
    // Every lamp shot out in the last run is lit again (section 11).
    this.facility?.world.relightAll();
    this.facilityInteraction?.reset();
    this.facility?.lampBreak.clear();
    this.pickups?.resetAll();
    this.scoreState.value = 0;
    this.deathScreen.hide();
    this.deathScreenVisible = false;
    this.pendingDeathScreenReveal = false;
    this.input.resume();
  }

  /** The hemisphere fill is always created (so applyGraphicsQuality can toggle its intensity live)
   * but is only non-zero on Low/Medium - on High, Renderer assigns scene.environment (a PMREM of
   * the sky) for sky/ground-bounced fill instead (VISUAL_REALISM.md §5). Image-based lighting is
   * disabled on Low/Medium (ruinous on the software-rendered e2e sandbox - see
   * GraphicsQualityPreset.environmentLighting), so the hemisphere stands in there: sky-coloured
   * from above, ground-coloured from below, so surfaces facing away from the low sun still read
   * their shape instead of going flat. Colours and strengths come from the match's look. */
  private static addLighting(
    scene: THREE.Scene,
    quality: GraphicsQualityPreset,
    look: LookPreset,
  ): { sun: THREE.DirectionalLight; fillLight: THREE.HemisphereLight } {
    // Indoors the fill is never zeroed: it is the light for moving things (see updateFacilityLight).
    const fillLight = new THREE.HemisphereLight(look.hemiSkyColor, look.hemiGroundColor, quality.environmentLighting && !look.indoor ? 0 : look.hemiIntensity);
    scene.add(fillLight);

    const sun = new THREE.DirectionalLight(look.sunColor, look.sunIntensity);
    sun.position.copy(look.sunDirection).multiplyScalar(SUN_SHADOW_LIGHT_DISTANCE);
    // Renderer's shadowMap.enabled already gates the whole shadow pass on Low - this additionally
    // keeps the light itself from ever being asked to cast, rather than relying solely on the
    // renderer-level switch.
    // Indoors the sun is off (intensity 0 from the look) and casts nothing.
    sun.castShadow = quality.shadowsEnabled && !look.indoor;
    sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    sun.shadow.camera.left = -SUN_SHADOW_ORTHO_HALF_EXTENT;
    sun.shadow.camera.right = SUN_SHADOW_ORTHO_HALF_EXTENT;
    sun.shadow.camera.top = SUN_SHADOW_ORTHO_HALF_EXTENT;
    sun.shadow.camera.bottom = -SUN_SHADOW_ORTHO_HALF_EXTENT;
    sun.shadow.camera.far = SUN_SHADOW_CAMERA_FAR;
    sun.shadow.bias = SUN_SHADOW_BIAS;
    sun.shadow.normalBias = SUN_SHADOW_NORMAL_BIAS;
    scene.add(sun);
    scene.add(sun.target);
    return { sun, fillLight };
  }

  /** Everything a Graphics Quality change affects outside Renderer (see Renderer.applyQuality) -
   * called live from the pause menu's Settings panel, so changing the setting takes effect on the
   * very next frame rather than requiring a fresh match. Shadow map resolution is the one part
   * that can't just be reassigned: an already-rendered shadow map is a GPU render target sized at
   * creation, so a size change disposes it and clears the reference, which makes three.js allocate
   * a fresh one at the new size the next time the shadow pass runs. */
  private applyGraphicsQuality(quality: GraphicsQualityPreset): void {
    this.renderer.applyQuality(quality);
    this.buildings?.houses.setGlassReflections(quality.postProcessing);
    // On the Facility the fill follows the probe every frame (updateFacilityLight) and the sun is off.
    if (!this.facility) this.fillLight.intensity = quality.environmentLighting ? 0 : this.renderer.currentLook.hemiIntensity;
    this.sun.castShadow = quality.shadowsEnabled && !this.facility;
    this.torch?.setCastShadow(torchCastsShadow(this.facility ? 'facility' : 'valley', this.matchWeather, quality.shadowsEnabled));
    if (this.sun.shadow.mapSize.width !== quality.shadowMapSize) {
      this.sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  /** Fire-and-forget match-end telemetry beacon (docs/CODE_REVIEW.md's Phase 8 roadmap;
   * functions/api/telemetry.ts is the receiving end) - called once from each mode's own natural
   * match-end funnel (the death-detection block below for single-player, endMultiplayerMatch for
   * multiplayer). Deliberately minimal and non-identifying, matching the roadmap item's own stated
   * scope: which mode, wave reached (Goose Horde) or kill count (every other mode), how long the
   * match ran, and this build's version - no username, no room code, nothing that identifies the
   * player. `keepalive: true` lets the request survive the page-unload/navigation that a match end
   * often immediately triggers (returning to the lobby, closing the tab). A multiplayer match adds
   * `extras` (transport, roster size, ping and snapshot-gap stats, join time: connection quality
   * only, still nothing identifying); solo sends none. Never awaited and never allowed to throw back
   * into its caller - a telemetry failure must not affect, delay, or block the actual match-end UI
   * in any way. */
  private sendMatchTelemetry(mode: GameMode, waveOrKills: number, durationMs: number, extras: MatchTelemetryExtras = {}): void {
    try {
      const body = JSON.stringify({ mode, waveOrKills, durationMs, version: APP_VERSION, ...extras });
      void fetch('/api/telemetry', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    } catch {
      // Same "never affect the caller" contract as the .catch above - covers the synchronous throw
      // path (e.g. fetch not defined at all in some exotic environment) that a .catch alone can't.
    }
  }

  /** Settings panel's Field of View slider (see SettingsPanel's onFovChange) - applies straight to
   * the live camera for instant visual feedback while the panel is open. WeaponManager.updateAim
   * independently re-reads Settings.getFov() every frame once gameplay resumes and isn't frozen
   * behind the pause menu anymore (see its own comment), so this is a one-time nudge for the
   * preview, not the only place this setting ever takes effect. */
  private applyFov(value: number): void {
    this.renderer.camera.fov = value;
    this.renderer.camera.updateProjectionMatrix();
  }

  /** Ring radius that keeps a fixed base size for small counts but grows for large ones so spawns don't stack. */
  private static ringRadius(count: number, baseRadius: number): number {
    if (count <= 1) return baseRadius;
    const spacingRadius = (count * RING_SPACING) / (Math.PI * 2);
    return Math.max(baseRadius, spacingRadius);
  }

  /** What a match spawns at the start: its chosen counts, or in a Director match (enemy AI v2 step 6)
   * just ENEMY_DIRECTOR_INITIAL_COUNT enemies and no targets, the director sending the rest. */
  private static encounterCounts(config: MatchConfig): { targets: number; enemies: number } {
    return config.directorMode || config.missionMode ? { targets: 0, enemies: ENEMY_DIRECTOR_INITIAL_COUNT } : { targets: config.targetCount, enemies: config.enemyCount };
  }

  /** Enemy AI v2 step 6: feeds the pacing director this tick's damage taken, close kills and enemy
   * counts, and brings in any wave it calls for. Runs after the entity update, so a spawn never
   * changes the entity list mid-loop. */
  private updateDirector(dt: number): void {
    const director = this.director;
    if (!director) return;
    const health = this.player.currentHealth;
    const damageTaken = Math.max(0, this.directorLastHealth - health);
    this.directorLastHealth = health;
    const position = this.player.position;
    const nearbyKills = this.entityManager.killsThisTick.filter(
      (kill) => Math.hypot(kill.x - position.x, kill.z - position.z) <= ENEMY_DIRECTOR_KILL_RADIUS,
    ).length;
    const counts = this.entityManager.enemyCounts();
    const livingPositions = this.player.isDead ? [] : [position];
    for (const opponent of this.multiplayer?.opponents.values() ?? []) {
      if (!opponent.isDead) livingPositions.push(opponent.remotePlayer.position);
    }
    const allPlayersUnderground = !this.facility && livingPositions.length > 0 &&
      livingPositions.every(at => isBelowGround(at.x, at.y, at.z));
    const signals = { dt, damageTaken, nearbyKills, engagedEnemies: counts.engaged, aliveEnemies: counts.alive, allPlayersUnderground };
    // Showdown runs the director itself: its acts retune it, and its finale replaces the last breather.
    if (this.showdown) {
      for (const event of this.showdown.update({ ...signals, kills: this.entityManager.killsThisTick.length })) this.onShowdownEvent(event);
      if (this.showdownFinalePending > 0) this.placeShowdownFinale();
      this.showdownHud?.set(this.showdown.view());
      return;
    }
    const command = director.update(signals);
    if (command.kind === 'spawnWave') director.confirmSpawned(this.spawnDirectorWave(command.count, command.bias));
  }

  /** Showdown (docs/showdown.md): acts on what the run's rules just decided. */
  private onShowdownEvent(event: ShowdownEvent): void {
    const showdown = this.showdown;
    if (!showdown) return;
    switch (event.kind) {
      case 'spawnWave':
        showdown.confirmSpawned(this.spawnDirectorWave(event.count, event.bias));
        break;
      case 'actStarted':
        this.bigAnnouncement.show(`ACT ${event.act}`);
        this.sound.playObjectiveCue('alert');
        break;
      case 'actCleared':
        this.gooseAnnouncement.show(`Act ${event.act} survived  +${event.bonus}`);
        this.sound.playObjectiveCue('gain');
        // The breather's reward: a supply crate near the player.
        if (!this.player.isDead) this.ammoDropManager?.dropFor([this.player.position]);
        break;
      case 'finaleStarted':
        this.bigAnnouncement.show('FINALE: THE WARDEN');
        this.sound.playObjectiveCue('alert');
        // The Warden and its escorts, placed as one wave with the Warden first.
        this.showdownFinalePending = event.escorts + 1;
        break;
      case 'multiplier':
        this.killFeed.show(`Multiplier x${event.value}`);
        break;
      case 'won':
        this.sendMatchTelemetry(DEFAULT_GAME_MODE, showdown.view().score, performance.now() - this.matchStartedAt);
        this.showShowdownResult();
        this.deathScreenVisible = true;
        this.input.releasePointerLock();
        break;
    }
  }

  /** Places Showdown's finale squad. Nothing placed (nowhere hidden to put it) tries again next tick. */
  private placeShowdownFinale(): void {
    const placed = this.spawnDirectorWave(this.showdownFinalePending, 'mixed', WARDEN);
    if (placed === 0) return;
    this.showdownFinalePending = 0;
    this.showdown?.confirmFinalePlaced();
  }

  /** Showdown's end screen, for a win or a loss. Respawn starts a new run from act 1. */
  private showShowdownResult(): void {
    const showdown = this.showdown;
    if (!showdown) return;
    const view = showdown.view();
    const won = view.stage === 'won';
    const seconds = Math.floor((performance.now() - this.matchStartedAt) / 1000);
    this.deathScreen.showResult(
      won ? 'Showdown won' : 'Showdown lost',
      won ? `Grade ${showdown.grade()}` : `You fell in act ${view.act} of ${view.totalActs}  |  Grade ${showdown.grade()}`,
      [
        ['SCORE', view.score.toLocaleString('en-US')],
        ['KILLS', String(view.kills)],
        ['BEST MULTIPLIER', `x${view.bestMultiplier}`],
        ['TIME', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`],
      ],
    );
  }

  /** Showdown: a death with a redeploy left does not end the run. The player is put back at a
   * clear point away from the fight with full health and a moment's shield; the enemies and the act
   * stay as they are, and the multiplier starts again. */
  private tryShowdownRedeploy(): void {
    const showdown = this.showdown;
    if (!showdown || showdown.over) return;
    if (showdown.playerFell() === 'lost') return;
    const spawnPoint = this.facility ? new THREE.Vector2(this.facility.start.x, this.facility.start.z) : clearFixedSpawnPoint(this.isSpawnBlocked);
    this.player.respawn(new THREE.Vector3(spawnPoint.x, sampleHeight(spawnPoint.x, spawnPoint.y) + SPAWN_HEIGHT_OFFSET, spawnPoint.y));
    this.player.revive(this.player.maxHealth, 3);
    this.directorLastHealth = this.player.currentHealth;
    this.grenades?.resetForSpawn();
    this.bigAnnouncement.show(`REDEPLOYED  |  ${showdown.view().redeploysLeft} LEFT`);
    this.sound.playObjectiveCue('lose');
  }

  /** Operation Uplink (docs/uplink.md): the world markers live for the whole match, the operation
   * itself restarts with each Respawn. */
  private startMission(root: HTMLElement): void {
    this.worldMarkers = new WorldMarkers(root);
    this.restartMission();
    // The mission is a match option, not a GameMode, so it opens its own briefing through the gate
    // beginModeExplanation uses: the world waits until it is skipped.
    this.worldBriefingActive = true;
    this.modeExplanationParticipants = new Set();
    this.modeExplanationScreen?.show(MISSION_EXPLANATION.title, MISSION_EXPLANATION.steps, 1);
  }

  /** Respawn after a death with a redeploy left puts the player back into the running operation;
   * any other Respawn starts a new one. */
  private restartMission(): void {
    if (this.mission?.waitingForRedeploy) {
      this.redeployMission(this.mission);
      return;
    }
    this.uplinkBeacons?.dispose();
    for (const id of Object.keys(MISSION_MARKER_LABELS)) {
      this.hud.compass.removeMarker(id);
      this.worldMarkers?.remove(id);
    }
    this.missionMarkerKey = '';

    const position = this.player.position;
    // On the Facility four rooms' consoles stand in for the watch towers (docs/facility-map.md).
    const facility = this.facility;
    const operation = facility ? facilityOperationSites(facility.layout, facility.start) : valleyOperationSites({ x: position.x, z: position.z });
    this.mission = new MissionState(operation.sites);
    this.uplinkBeacons = new UplinkBeacons(this.renderer.scene, operation.sites, operation.consoles, facility
      ? { physics: this.physics, ceilingAt: (x, z) => facilityCeilingAt(facility.layout, x, z) }
      : null);
    this.missionCorePosition.set(operation.sites.core.x, operation.coreY, operation.sites.core.z);
    this.missionKills = 0;
    this.missionDamageTaken = 0;
    this.missionLastHealth = this.player.currentHealth;
    this.missionLastShotAge = this.secondsSinceShot;
    this.missionClock = 0;
    this.missionWon = false;
    this.player.setSprintAllowed(true);
    // The panel names the operation from the start, behind the briefing too.
    this.updateMissionHud(this.mission.view(this.missionPlayerList()));
  }

  /** Spends a redeploy: the stage starts over and the player stands beside the site of the last
   * finished stage (at the start in Breach, where resetPlay has already put them). */
  private redeployMission(mission: MissionState): void {
    const site = mission.redeploy();
    const facility = this.facility;
    if (site) {
      const stand = facility
        ? standPointNear(site, CONSOLE_STAND_RADIUS, (x, z) => facilityStandBlocked(facility.layout, x, z))
        : standPointNear(site, TOWER_STAND_RADIUS, this.isSpawnBlocked);
      this.player.debugTeleport(new THREE.Vector3(stand.x, sampleHeight(stand.x, stand.z) + SPAWN_HEIGHT_OFFSET, stand.z));
    }
    this.missionLastHealth = this.player.currentHealth;
    this.missionLastShotAge = this.secondsSinceShot;
    this.player.setSprintAllowed(true);
    const left = mission.view(this.missionPlayerList()).redeploys;
    this.bigAnnouncement.show(left === 0 ? 'REDEPLOYED: LAST CHANCE' : `REDEPLOYED: ${left} LEFT`);
  }

  /** The solo operation's one player, as the state machine wants it. */
  private missionPlayerList(): readonly MissionPlayer[] {
    const at = this.player.position;
    const own = this.missionPlayers[0]!;
    own.x = at.x;
    own.z = at.z;
    own.alive = !this.player.isDead;
    own.underground = !this.facility && isBelowGround(at.x, at.y, at.z);
    return this.missionPlayers;
  }

  /** Feeds the mission this tick's position and interact press, and acts on what it asks for: waves
   * through the director's own reinforcement spawner, announcements, and the win screen. Runs right
   * after updateDirector, while killsThisTick still describes this tick. */
  private updateMission(dt: number): void {
    const mission = this.mission;
    if (!mission) return;
    this.missionClock += dt;
    const health = this.player.currentHealth;
    this.missionDamageTaken += Math.max(0, this.missionLastHealth - health);
    this.missionLastHealth = health;
    const kills = this.entityManager.killsThisTick.length;
    this.missionKills += kills;
    // Noise raises the alert. A shot resets secondsSinceShot, so that clock not having advanced
    // since the last look means one was fired.
    const shots = Number.isFinite(this.secondsSinceShot) && this.secondsSinceShot <= this.missionLastShotAge ? 1 : 0;
    this.missionLastShotAge = this.secondsSinceShot;
    this.handleMissionEvents(mission.update({
      dt,
      players: this.missionPlayerList(),
      interact: this.input.consumeJustPressed('interact') ? 0 : null,
      kills,
      shots,
    }));
  }

  /** Acts on what the operation asks for: waves through the director's own reinforcement spawner,
   * headlines, the core changing hands, and the end screen. */
  private handleMissionEvents(events: readonly MissionEvent[]): void {
    for (const event of events) {
      if (event.kind === 'waveRequested') {
        // A Warden comes on top of the wave's count.
        this.spawnDirectorWave(event.warden ? event.count + 1 : event.count, event.bias, event.warden ? WARDEN : undefined);
        if (event.warden) {
          this.bigAnnouncement.show('WARDEN INBOUND');
          this.sound.playObjectiveCue('alert');
        }
      } else if (event.kind === 'stageStarted') {
        this.player.setSprintAllowed(true);
        this.bigAnnouncement.show(MISSION_HEADLINES[event.stage]);
        this.sound.playObjectiveCue('gain');
      } else if (event.kind === 'corePicked') {
        // The core is heavy: its carrier walks.
        this.player.setSprintAllowed(false);
        this.gooseAnnouncement.show('Data core taken: no sprinting');
        this.sound.playObjectiveCue('gain');
      } else if (event.kind === 'coreDropped') {
        const at = this.player.position;
        this.missionCorePosition.set(at.x, at.y - PLAYER_HEIGHT / 2 + CORE_HOVER_HEIGHT, at.z);
        this.player.setSprintAllowed(true);
        this.gooseAnnouncement.show('Data core dropped');
      } else if (event.kind === 'alertRaised') {
        this.gooseAnnouncement.show(`Alert level ${event.level}`);
        this.sound.playObjectiveCue('alert');
      } else if (event.kind === 'won' || (event.kind === 'lost' && event.reason === 'extractionMissed')) {
        // Both end with the player alive; a death's loss is shown by showDeathScreen.
        this.missionWon = true;
        this.hud.setPrompt('interact', null);
        this.sound.playObjectiveCue(event.kind === 'won' ? 'gain' : 'lose');
        this.deathScreen.showMission(this.missionResult(event.kind === 'won'));
        this.deathScreenVisible = true;
        this.input.releasePointerLock();
      }
    }
  }

  private missionResult(won: boolean): MissionResult {
    // The killing blow lands on a tick updateMission no longer runs on, so settle it here.
    this.missionDamageTaken += Math.max(0, this.missionLastHealth - this.player.currentHealth);
    this.missionLastHealth = this.player.currentHealth;
    const view = this.mission?.view(this.missionPlayerList());
    const redeploysUsed = REDEPLOYS - (view?.redeploys ?? REDEPLOYS);
    return {
      won,
      grade: won ? missionGrade({ seconds: this.missionClock, damageTaken: this.missionDamageTaken, redeploysUsed }) : null,
      loss: view?.loss ?? null,
      seconds: this.missionClock,
      kills: this.missionKills,
      damageTaken: this.missionDamageTaken,
      stage: view?.stageNumber ?? 1,
      redeploysUsed,
      redeploys: REDEPLOYS,
      alert: view?.alert ?? 1,
    };
  }

  /** The death screen. In Operation Uplink a death with a redeploy left shows "Operative down"
   * (Respawn redeploys into the same operation); with none left it shows "Signal lost" (Respawn
   * starts a new one). */
  private showDeathScreen(): void {
    if (this.mission) {
      this.handleMissionEvents(this.mission.update({ dt: 0, players: this.missionPlayerList(), interact: null, kills: 0, shots: 0 }));
      const view = this.mission.view(this.missionPlayerList());
      if (view.awaitingRedeploy) {
        const screen = redeployScreen(view);
        this.deathScreen.showResult(screen.title, screen.line, screen.stats, 'Redeploy');
      } else {
        this.sound.playObjectiveCue('lose');
        this.deathScreen.showMission(this.missionResult(false));
      }
    } else if (this.hordeGooseManager && !this.multiplayer) {
      this.showHordeResult(false);
    } else if (this.showdown) {
      this.showShowdownResult();
    } else {
      this.deathScreen.show(this.scoreState.value);
    }
  }

  /** Solo Goose Horde's end screen, for a win or a loss. Respawn starts a new run from wave 1. */
  private showHordeResult(won: boolean): void {
    const horde = this.hordeGooseManager;
    if (!horde) return;
    const view = horde.view;
    const seconds = Math.floor((performance.now() - this.matchStartedAt) / 1000);
    this.deathScreen.showResult(
      won ? 'The horde is broken' : 'Overrun',
      won ? 'Every wave survived' : `You fell on wave ${view.wave} of ${view.totalWaves}`,
      [
        ['WAVES SURVIVED', `${won ? view.totalWaves : view.wave - 1} / ${view.totalWaves}`],
        ['GEESE KILLED', String(view.kills.get(0) ?? 0)],
        ['TIME', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`],
      ],
    );
  }

  /** Solo Goose Horde: spends a Second Wind on a death that has not been handled yet. The player
   * stands where they fell with a little health and a moment's shield, and the geese on top of
   * them are blown away. */
  private trySecondWind(): void {
    if (this.multiplayer || !this.hordeGooseManager || this.hordeWon || this.hordeSecondWinds <= 0) return;
    this.hordeSecondWinds--;
    this.player.revive(SECOND_WIND_RULES.health, SECOND_WIND_RULES.shield);
    this.hordeGooseManager.clearAround(this.player.position, SECOND_WIND_RULES.clearRadius);
    this.explosionEffect.spawn(this.player.position.clone(), SECOND_WIND_RULES.clearRadius);
    this.sound.playObjectiveCue('gain');
    this.bigAnnouncement.show('SECOND WIND');
  }

  /** Goose Horde: a wave begins. In a room, a player who is down or out gets back up with it. */
  private onHordeWaveStart(): void {
    if (!this.multiplayer || !this.player.isDead || this.multiplayerMatchState.hasEnded) return;
    this.standOwnPlayerUp();
    void this.multiplayerRespawn();
  }

  /** Goose Horde, authoritative side: a wave is survived. Solo earns a Second Wind every few waves. */
  private onHordeWaveCleared(wave: number): void {
    this.gooseAnnouncement.show(`Wave ${wave} survived`);
    if (this.multiplayer || wave % SECOND_WIND_RULES.everyWaves !== 0 || this.hordeSecondWinds >= SECOND_WIND_RULES.max) return;
    this.hordeSecondWinds++;
    this.killFeed.show('Second Wind ready');
  }

  /** Goose Horde, authoritative side: the last wave is survived. A room ends its match from the
   * update loop (every client sees the cleared state); a solo run ends here. */
  private onHordeCleared(): void {
    if (this.multiplayer) return;
    this.hordeWon = true;
    this.sendMatchTelemetry('gooseHorde', this.hordeGooseManager?.totalWaves ?? 0, performance.now() - this.matchStartedAt);
    this.showHordeResult(true);
    this.deathScreenVisible = true;
    this.input.releasePointerLock();
  }

  /** Goose Horde, authoritative side: the squad's kills earned a supply drop, a crate near every
   * standing player. */
  private dropHordeSupplies(): void {
    if (!this.ammoDropManager) return;
    const standing: THREE.Vector3[] = [];
    if (!this.player.isDead) standing.push(this.player.position);
    for (const opponent of this.multiplayer?.opponents.values() ?? []) {
      if (opponent.isDead || this.multiplayer!.hordeEliminatedSlots.has(opponent.slot)) continue;
      standing.push(opponent.remotePlayer.position);
    }
    if (this.ammoDropManager.dropFor(standing) > 0) {
      this.gooseAnnouncement.show('Supply drop');
      this.sound.playObjectiveCue('gain');
    }
  }

  /** The point in the world under the crosshair, for a ping; null when it is the sky. */
  private aimPoint(): THREE.Vector3 | null {
    const camera = this.renderer.camera;
    const direction = camera.getWorldDirection(new THREE.Vector3());
    // From just beyond this player's own body, which the ray would otherwise start inside.
    const origin = camera.position.clone().addScaledVector(direction, 0.8);
    return castHitscan(this.physics, origin, direction, 150)?.point ?? null;
  }

  /** Co-op: this player is on its feet again, for everyone's count of the fallen. */
  private standOwnPlayerUp(): void {
    if (!this.multiplayer) return;
    this.multiplayer.hordeEliminatedSlots.delete(this.multiplayer.session.ownSlot);
    this.squad?.ownStoodUp();
  }

  /** Co-op: a teammate's revive reached this player. It stands up where it fell with `health`,
   * the ammo it had, and a moment's shield, and tells everyone with an ordinary respawnEvent. */
  private reviveOwnPlayer(health: number): void {
    if (!this.multiplayer || !this.player.isDead || this.multiplayerMatchState.hasEnded) return;
    this.player.revive(health, 2);
    this.deathHandled = false;
    this.multiplayer.deathTimer = 0;
    this.multiplayer.lastDamageSourceSlot = null;
    this.standOwnPlayerUp();
    const at = this.player.position;
    this.multiplayer.session.connection.send({ type: 'respawnEvent', senderSlot: this.multiplayer.session.ownSlot, x: at.x, y: at.y, z: at.z, t: this.sendClock() });
  }

  /** The objective panel, the interaction prompt, the beams and the world markers for this tick. */
  private updateMissionHud(view: MissionView): void {
    const hud = this.hud;
    const objective = missionObjective(view);
    hud.setObjective(objective.label, objective.text);
    hud.setScoreLine(objective.line);
    hud.setPrompt('interact', this.missionWon ? null : view.prompt);
    this.uplinkBeacons?.update(view, this.missionCorePosition, this.missionClock, this.reducedMotion.matches);
    // Where the stage sends the player: on the Facility's map (the only single-player one), on the
    // compass and in the world.
    const wanted = missionMapMarkers(view);
    this.soloMinimap?.setMarkers(wanted);
    const key = wanted.map((marker) => marker.id).join(',');
    if (key !== this.missionMarkerKey) {
      this.missionMarkerKey = key;
      for (const id of Object.keys(MISSION_MARKER_LABELS)) {
        this.hud.compass.removeMarker(id);
        if (!wanted.some((marker) => marker.id === id)) this.worldMarkers?.remove(id);
      }
      for (const marker of wanted) {
        // The core's marker reads the live position, so it follows a core dropped somewhere new.
        const point = marker.id === 'core' ? this.missionCorePosition : marker;
        this.hud.compass.addMarker(marker.id, () => bearingDeg(point.x - this.player.position.x, point.z - this.player.position.z));
      }
    }

    const markers = this.worldMarkers;
    if (!markers) return;
    for (const { id, x, z } of wanted) {
      if (id === 'core') this.missionMarkerPosition.copy(this.missionCorePosition).y += 0.7;
      else this.missionMarkerPosition.set(x, sampleHeight(x, z) + (this.facility ? FACILITY_CONSOLE_HEIGHT + 1 : id === 'extract' ? 2 : WATCH_TOWER_ROOF_TOP + 3), z);
      markers.set(id, this.missionMarkerPosition, MISSION_MARKER_LABELS[id]!);
    }
  }

  /** Places up to `count` reinforcements behind the player and off their screen, hidden ones first
   * (see reinforcementSpawner.ts), returning how many it placed. Each is recorded for
   * getDirectorDebug with a fresh on-screen check against its real head, which guards this wiring;
   * the spawner's own rules are unit-tested. */
  private spawnDirectorWave(count: number, bias: WaveBias, leader?: EnemyArchetype): number {
    const player = this.player;
    const forwardX = -Math.sin(player.facingYaw);
    const forwardZ = -Math.cos(player.facingYaw);
    const viewHalfAngleDeg = this.viewHalfAngleDeg();
    const { points } = pickReinforcementSpawns(
      {
        player: { x: player.position.x, z: player.position.z, forwardX, forwardZ },
        viewHalfAngleDeg,
        isBlocked: (x, z) => this.isSpawnBlocked(x, z) || Math.hypot(x, z) > DIRECTOR_SPAWN_MAX_WORLD_RADIUS,
        heightAt: sampleHeight,
        canPlayerSee: (x, y, z) => this.entityManager.playerCanSee(player, x, y, z),
        rng: this.directorRng,
      },
      count,
      bias === 'sniper',
      DIRECTOR_SPAWN_OPTIONS,
    );
    this.directorLastSpawns = points.map((point, index) => {
      // A wave with a `leader` (the Warden) puts it first; the rest are the wave's usual mix.
      const enemy = this.entityManager.spawnEnemy(new THREE.Vector3(point.x, point.y + 1, point.z), index === 0 && leader ? leader : Game.waveArchetype(bias, index));
      // An elite stands out: bigger and in its own colour (no-op for the rank and file).
      applyArchetypeLook(enemy.mesh, enemy.archetype);
      // A reinforcement is sent, not scattered: it comes looking for the player, already suspicious,
      // rather than patrolling behind them unnoticed through a quiet build-up (final review).
      enemy.dispatchToward(player.position);
      const head = enemy.mesh.position;
      const dx = head.x - player.position.x;
      const dz = head.z - player.position.z;
      const inView = (dx * forwardX + dz * forwardZ) / Math.hypot(dx, dz) > Math.cos((viewHalfAngleDeg * Math.PI) / 180);
      const lineClear = this.entityManager.playerCanSee(player, head.x, head.y + ENEMY_HEAD_OFFSET_Y, head.z, enemy.excludeRigidBody);
      return {
        x: point.x,
        z: point.z,
        playerX: player.position.x,
        playerZ: player.position.z,
        forwardX,
        forwardZ,
        hidden: point.hidden,
        onScreen: inView && lineClear,
      };
    });
    return points.length;
  }

  /** Half the camera's horizontal field of view plus ENEMY_DIRECTOR_SPAWN_VIEW_MARGIN_DEG, in
   * degrees: the director treats anything inside it as on screen. */
  private viewHalfAngleDeg(): number {
    const camera = this.renderer.camera;
    const halfVertical = (camera.fov * Math.PI) / 360;
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
    return (halfHorizontal * 180) / Math.PI + ENEMY_DIRECTOR_SPAWN_VIEW_MARGIN_DEG;
  }

  /** A Rush Job wave is all Rush Jobs and a sniper wave leads with a Ridge Walker (on the highest
   * hidden ground drawn); anything else is the usual seeded mix. */
  private static waveArchetype(bias: WaveBias, index: number): EnemyArchetype | undefined {
    if (bias === 'rusher') return archetypeNamed('Rush Job');
    if (bias === 'sniper' && index === 0) return archetypeNamed('Ridge Walker');
    return undefined;
  }

  /** `count` clear Facility cell centres for targets and enemies, none within
   * FACILITY_ENCOUNTER_AVOID_RADIUS of the player's start: the layout's encounterPoints first (spread
   * over the rooms, at most three per room), then, for a match larger than that, other clear cells
   * at random; a point repeats only once every clear cell is taken. Single-player only, so plain
   * Math.random like the other single-player spawn picks. */
  private static facilityEncounterPoints(facility: FacilityMatch, count: number): { x: number; z: number }[] {
    const { layout, start } = facility;
    const points = encounterPoints(layout, count, { x: start.x, z: start.z, radius: FACILITY_ENCOUNTER_AVOID_RADIUS }, Math.random);
    if (points.length >= count) return points;
    const used = new Set(points.map((p) => `${p.x},${p.z}`));
    const extra: { x: number; z: number }[] = [];
    for (let j = 0; j < layout.size; j++) {
      for (let i = 0; i < layout.size; i++) {
        const point = cellCentre(i, j);
        if (used.has(`${point.x},${point.z}`) || isFacilitySpawnBlocked(layout, point.x, point.z)) continue;
        if (Math.hypot(point.x - start.x, point.z - start.z) < FACILITY_ENCOUNTER_AVOID_RADIUS) continue;
        extra.push(point);
      }
    }
    for (let i = extra.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [extra[i], extra[k]] = [extra[k]!, extra[i]!];
    }
    points.push(...extra.slice(0, count - points.length));
    const available = points.length;
    if (available === 0) return Array.from({ length: count }, () => ({ x: start.x, z: start.z }));
    for (let i = available; i < count; i++) points.push(points[i % available]!);
    return points;
  }

  /** Spawns the chosen number of targets/enemies in batches, yielding a frame between batches so
   * large match sizes stay responsive and a loading screen can show real progress. `isCancelled`
   * is checked after every yielded frame - a reset or dispose that happens mid-spawn invalidates
   * the rest of this loop instead of letting it keep pushing entities (or worse, touch a freed
   * physics world). The initial create()-time spawn is awaited before a Game instance exists, so
   * it can't be cancelled and passes nothing. */
  private static async spawnEncountersAsync(
    entityManager: EntityManager,
    targetCount: number,
    enemyCount: number,
    facility: FacilityMatch | null,
    onProgress?: (status: string, ratio: number) => void,
    isCancelled?: () => boolean,
  ): Promise<void> {
    const total = targetCount + enemyCount;
    let done = 0;
    const report = (status: string): void => onProgress?.(status, total > 0 ? done / total : 1);
    // The Facility spreads everything over its rooms instead of the rings around the valley spawn:
    // targets first (facing the player's start), then enemies.
    const facilityPoints = facility ? Game.facilityEncounterPoints(facility, total) : null;
    const facePoint = facility ? facility.start : { x: SPAWN_X, z: SPAWN_Z };

    const targetRadius = Game.ringRadius(targetCount, TARGET_RING_BASE_RADIUS);
    for (let i = 0; i < targetCount; i++) {
      const point = facilityPoints?.[i];
      const angle = (i / targetCount) * Math.PI * 2;
      const x = point ? point.x : SPAWN_X + Math.cos(angle) * targetRadius;
      const z = point ? point.z : SPAWN_Z + Math.sin(angle) * targetRadius;
      const y = sampleHeight(x, z) + 1;
      entityManager.spawnTarget(new THREE.Vector3(x, y, z), new THREE.Vector3(facePoint.x, y, facePoint.z));
      done++;
      report(`Placing targets… (${done}/${total})`);
      if (done % SPAWN_BATCH_SIZE === 0) {
        await waitForNextFrame();
        if (isCancelled?.()) return;
      }
    }

    const enemyRadius = Game.ringRadius(enemyCount, ENEMY_RING_BASE_RADIUS);
    for (let i = 0; i < enemyCount; i++) {
      const point = facilityPoints?.[targetCount + i];
      const angle = (i / enemyCount) * Math.PI * 2 + 0.5;
      const x = point ? point.x : SPAWN_X + Math.cos(angle) * enemyRadius;
      const z = point ? point.z : SPAWN_Z + Math.sin(angle) * enemyRadius;
      entityManager.spawnEnemy(new THREE.Vector3(x, sampleHeight(x, z) + 1, z));
      done++;
      report(`Deploying enemies… (${done}/${total})`);
      if (done % SPAWN_BATCH_SIZE === 0) {
        await waitForNextFrame();
        if (isCancelled?.()) return;
      }
    }

    report('Ready');
  }

  private readonly crosshairOverEnemy = (): boolean => {
    const camera = this.renderer.camera;
    const hit = castHitscan(this.physics, camera.position, camera.getWorldDirection(new THREE.Vector3()), 60, this.player.ownCollider);
    if (!hit) return false;
    const entity = this.physics.getEntity(hit.colliderHandle);
    return (entity instanceof Enemy || entity instanceof RemotePlayer) && !entity.isDead;
  };

  private readonly update = (dt: number): void => {
    this.tickCount++;
    // The grenades' shake, white-out and blast light run out on every tick, also while the
    // simulation below is frozen (dead, paused, mission won, match ended): render keeps drawing them.
    this.grenades?.tickEffects(dt);
    this.input.update(dt, this.worldBriefingActive || this.deathScreenVisible || this.multiplayerMatchState.hasEnded, this.crosshairOverEnemy);
    if (this.deathScreenVisible && !this.multiplayerMatchState.hasEnded && this.input.consumeJustPressed('resetPlay')) void this.resetPlay();
    // Match end (MULTIPLAYER_PLAN.md §7 phase 4) freezes simulation permanently for the rest of
    // this Game instance, unlike a single death - MatchEndScreen (shown by App, not Game) is what
    // the player sees, and it stays alive underneath until Rematch/Return to Lobby is clicked.
    if (this.multiplayerMatchState.hasEnded) {
      this.input.consumeLookDelta();
      return;
    }

    // Mode-briefing gate (per explicit user request - see worldBriefingActive's own comment): the
    // world isn't "live" yet, so nothing gets to simulate - no enemy/goose AI, no wave spawner, no
    // physics for anything but staying rendered in its current pose. Checked before the ordinary
    // pause gate below on purpose: ModeExplanationScreen is its own overlay, not the pause menu,
    // and pointer lock is deliberately never requested while this is active (see start()), so the
    // isPaused formula below would otherwise also show the pause menu underneath it.
    if (this.worldBriefingActive) {
      this.input.consumeLookDelta();
      this.resendModeExplanationReady(dt);
      return;
    }

    // Mouse play needs pointer lock; controller play uses explicit pause state.
    // Death has its own overlay instead -
    // gated on `deathScreenVisible`, not `player.isDead` directly, so a death detected while
    // already paused (multiplayer only) doesn't auto-hide the pause menu before the player has
    // actually chosen to resume (see pendingDeathScreenReveal's own comment).
    const isPaused = !this.input.isEngaged && !this.deathScreenVisible;
    this.pauseMenu.setVisible(isPaused);
    this.pauseMenu.update();

    // The deferred reveal from below - fires the first tick the pause menu is no longer open.
    if (this.pendingDeathScreenReveal && !isPaused) {
      this.pendingDeathScreenReveal = false;
      this.showDeathScreen();
      this.deathScreenVisible = true;
      this.input.releasePointerLock();
    }

    // Single-player can freeze everything unconditionally while paused - nothing else is "live"
    // to notice. Multiplayer can't: the opponent's client keeps running and keeps sending
    // damageEvent/playerDied regardless of this client's own pause state, so pausing must never be
    // a way to dodge incoming damage - without this exception, all queued damage would just pile
    // up unapplied and land in one lump the instant the player unpaused, meaning they could simply
    // never unpause to become effectively unkillable while still looking alive to the opponent.
    if (isPaused && !this.multiplayer) {
      this.input.consumeLookDelta();
      // WeaponManager.update doesn't run while frozen, so without this the scope overlay and zoomed
      // FOV stayed up behind the pause menu.
      this.weaponManager.cancelAim();
      return;
    }

    if (!isPaused && this.input.consumeJustPressed('resetPlay')) {
      void this.resetPlay();
    }

    // Consume the toggle even where the Dusk torch cannot switch on.
    if (this.input.consumeJustPressed('flashlight') && !isPaused && this.torch && this.torchAvailableAt(this.player.position)) {
      const torch = this.torch;
      torch.setOn(!torch.isOn);
      this.sound.playTorchClick(torch.isOn);
    }

    // Re-arms death handling the first tick the player is alive (see deathHandled).
    if (!this.player.isDead) this.deathHandled = false;

    if (this.pendingNetworkDamage > 0) {
      this.player.takeDamage(this.pendingNetworkDamage);
      this.pendingNetworkDamage = 0;
    }

    if (this.pendingDebugDamage > 0) {
      this.player.takeDamage(this.pendingDebugDamage);
      this.pendingDebugDamage = 0;
    }

    // Advances every RemotePlayer's damped position/collider *before* this tick's own hitscan can
    // fire, not after - moved here from the end of update() (see the old updateMultiplayer, which
    // ran after weaponManager.update()) because that ordering meant every shot raycast against a
    // collider position that was one whole extra frame stale on top of the network sync lag
    // already inherent to the snapshot-sync model, silently shrinking the real hit window on top
    // of that inherent lag for no reason - fixable, unlike the network lag itself.
    if (this.multiplayer) {
      for (const opponent of this.multiplayer.opponents.values()) opponent.remotePlayer.update(dt);
    }

    this.secondsSinceShot += dt;
    const freezeLocalPlayer = this.player.isDead || isPaused || this.missionWon;
    // Facility doors and breakers (section 12): before the mode controllers, which only see an
    // interact press this did not take (it takes one only while a door or panel is looked at).
    this.facilityInteraction?.update(dt, freezeLocalPlayer ? null : this.input);
    this.buildings?.houses.update(dt, this.renderer.camera);
    if (freezeLocalPlayer) {
      // Keep draining look input so it doesn't build up a stale jump in camera angle on
      // respawn/unpause.
      this.input.consumeLookDelta();
      // Same as the single-player pause above: drop the scope/zoom behind the death screen or pause menu.
      this.weaponManager.cancelAim();
    } else {
      // Runs before weaponManager.update() specifically so a throw's 'fire' press is consumed
      // here first - WeaponManager never sees it, so the harmless 'unarmed' placeholder weapon
      // never has anything to (not) do with it either.
      this.gooseTossController?.update(this.player.position, this.input);
      this.player.update(dt, this.input);
      if (!this.facility) {
        const at = this.player.position;
        const recovery = valleyFallRecovery(at, sampleHeight(at.x, at.z), computeTowerLabs());
        if (recovery) {
          const y = sampleHeight(recovery.x, recovery.z) + SPAWN_HEIGHT_OFFSET;
          this.player.debugTeleport(new THREE.Vector3(recovery.x, y, recovery.z));
          if (this.multiplayer) this.multiplayer.session.connection.send({ type: 'respawnEvent',
            senderSlot: this.multiplayer.session.ownSlot, x: recovery.x, y, z: recovery.z, t: this.sendClock() });
        }
      }
      this.weaponManager.update(dt, this.input, this.player);
    }

    const probe = this.facility?.world.probeAt(this.player.position.x, this.player.position.z);
    const at = this.player.position;
    const torchAvailableHere = this.torchAvailableAt(at);
    if (this.torch?.isOn && !torchAvailableHere) this.torch.setOn(false);
    this.playerVisibility.value = visibility({
      map: this.facility ? 'facility' : 'valley',
      weather: this.matchWeather,
      probeLuma: probe ? probe[0] * 0.2126 + probe[1] * 0.7152 + probe[2] * 0.0722 : undefined,
      secondsSinceShot: this.secondsSinceShot,
      torchOn: this.torch?.isOn ?? false,
      enemyInTorchBeam: false,
      underground: !this.facility && isBelowGround(at.x, at.y, at.z),
      houseRoomLit: this.buildings?.houses.roomLampLitAt(at.x, at.y - PLAYER_HEIGHT / 2, at.z) ?? null,
      flashLit: this.grenades ? flashLightsPlayer(this.grenades.recentDetonations, this.grenades.now, at) : false,
    });
    this.playerVisibility.torchOn = this.torch?.isOn ?? false;
    this.playerVisibility.eye.copy(this.renderer.camera.position);
    this.renderer.camera.getWorldDirection(this.playerVisibility.aim);
    this.hud.setVisibility(torchAvailableHere ? this.playerVisibility.value : null);

    // The shared world - physics (including every RemotePlayer/goose collider), and the
    // host-authoritative goose simulation - must keep advancing regardless of THIS client's own
    // pause/death state in multiplayer (per user request: pausing/dying must never freeze anything
    // for anyone else, whether it's the host or a guest paused - a paused host that stops
    // broadcasting goose snapshots/adjudicating hits would otherwise silently stall every other
    // player's geese too, only "catching up" - explosions and all - the instant the host unpauses).
    // Single-player keeps the old full-freeze pause behavior (nothing else is "live" to notice in
    // solo play, and freezing on death already matches the existing death-screen/reset flow).
    if (this.multiplayer || !freezeLocalPlayer) {
      this.perfLogger.recordTick();
      let sectionStart = this.perfLogger.mark();
      this.physics.step(dt);
      sectionStart = this.perfLogger.endSection('physics', sectionStart);
      this.chunkManager?.update(this.player.position.x, this.player.position.z);
      sectionStart = this.perfLogger.endSection('world', sectionStart);
      this.entityManager.update(dt, this.player, this.playerVisibility);
      this.updateDirector(dt);
      this.updateMission(dt);
      this.perfLogger.endSection('ai', sectionStart);
      this.gooseManager.update(dt, this.player, this.multiplayer?.gooseDifficulty ?? this.matchConfig.gooseDifficulty, this.multiplayer?.session.role === 'host');
      this.updateThrownGeese(dt);
      this.grenades?.update(dt, freezeLocalPlayer ? null : this.input);
      // King of the Hill: in the simulation block, not with the player's own input, so the host
      // keeps the hill running while its own player is dead or its pause menu is open.
      this.kingOfTheHillController?.update(dt, this.input, this.player.position, !this.player.isDead);

      // Goose Horde: no-op for a follower (guest) manager - see HordeGooseManager's isAuthoritative
      // comment. Every living player (own + every opponent) is a valid target so co-op geese chase
      // whoever's nearest, not just the local player.
      if (this.hordeGooseManager) {
        // Dead/permanently-eliminated players are filtered out (M2, 2026-07-10 review) - a corpse
        // never moves again and an eliminated opponent's avatar freezes in place once it stops
        // broadcasting snapshots, so geese kept pathing to a stale position and exploding against
        // nobody instead of concentrating pressure on whoever's actually still up.
        const targets: THREE.Vector3[] = [];
        if (!this.player.isDead) targets.push(this.player.position);
        if (this.multiplayer) {
          for (const opponent of this.multiplayer.opponents.values()) {
            if (opponent.isDead || this.multiplayer.hordeEliminatedSlots.has(opponent.slot)) continue;
            targets.push(opponent.remotePlayer.position);
          }
        }
        this.hordeGooseManager.update(dt, targets, this.multiplayer?.session.role === 'host');
        const view = this.hordeGooseManager.view;
        this.hordeHud?.set({
          ...view,
          boss: view.boss ? { name: HORDE_BOSSES[view.boss.id].name, hp: view.boss.hp, max: view.boss.max } : null,
          secondWinds: this.multiplayer ? null : this.hordeSecondWinds,
        });
        // The scoreboard is each player's kills: the host's count, as every client has it.
        if (this.multiplayer) {
          for (const [slot, kills] of view.kills) this.multiplayerMatchState.scoreboard.set(slot as PlayerSlot, kills);
        } else {
          this.scoreState.value = view.kills.get(0) ?? 0;
        }
        // Multiplayer Goose Horde previously had no win path at all - clearing wave 10 only ever
        // showed the "you survived!" toast (onCleared), with nothing calling endMultiplayerMatch,
        // so a co-op win just left the match running indefinitely with nothing left to fight.
        // Every client reaches isCleared independently off the same host-authoritative wave state,
        // so this converges the same way every other win/loss condition in this protocol does.
        // Confirmed bug, fixed alongside M4 in the 2026-07-10 review.
        if (this.multiplayer && this.hordeGooseManager.isCleared && !this.multiplayerMatchState.hasEnded) {
          this.endMultiplayerMatch(true, 'hordeCleared');
        }
      }

      // Bonus golden goose - no-op for a follower (guest) manager, same reasoning as above.
      this.bonusGooseManager?.update(dt, this.multiplayer?.session.role === 'host');

      // Goose Horde's supply crates.
      if (this.ammoDropManager) this.updateHordeSupplies();
      // Pings and revives: with the simulation, so a paused or fallen player still sees its side's.
      this.squad?.update(dt, this.input, this.player.position, !this.player.isDead);

      // Health, ammo and grenade pickups: timers, the walk-over check and the host's claims.
      this.pickups?.update(dt, this.player.position, !freezeLocalPlayer);

      // Goose Toss's constant ambient supply (per user request - "many, many geese... spawned
      // across the map constantly"), independent of the normal spawn-on-death trigger above.
      // Host-only, same authority rule as every other goose spawn path.
      if (this.multiplayer?.gameMode === 'gooseToss' && this.multiplayer.session.role === 'host') {
        this.gooseTossSpawnAccumulator += dt;
        if (this.gooseTossSpawnAccumulator >= GOOSE_TOSS_SPAWN_INTERVAL_SECONDS) {
          this.gooseTossSpawnAccumulator = 0;
          this.gooseManager.spawnRandomOnMap(SPAWN_X, SPAWN_Z);
        }
      }
    }

    const activeWeaponId = this.weaponManager.activeWeaponId;
    if (this.weaponManager.activeWeaponIndex !== this.lastActiveWeaponIndex || activeWeaponId !== this.lastActiveWeaponId) {
      // A same-slot swap (launcher grant, Gun Game upgrade) changes the slot's name too.
      if (activeWeaponId !== this.lastActiveWeaponId) this.hotbar.setSlots(this.weaponManager.weaponSlotNames);
      this.lastActiveWeaponIndex = this.weaponManager.activeWeaponIndex;
      this.lastActiveWeaponId = activeWeaponId;
      this.weaponCaption.show(this.weaponManager.weaponName, this.weaponManager.weaponDescription);
    }

    this.impactMarkers.update(dt);
    this.tracers.update(dt);
    this.muzzleFlash.update(dt);
    this.glintMarkers.update(dt);
    this.hitMarker.update(dt);
    this.damageVignette.update(dt);
    this.weaponCaption.update(dt);
    this.longShotCallout.update(dt);
    this.killFeed.update(dt);
    this.gooseAnnouncement.update(dt);
    this.bigAnnouncement.update(dt);
    this.explosionEffect.update(dt);
    this.facility?.lampBreak.update(dt);
    this.updateMultiplayer(dt);
    this.soloMinimap?.update(this.player.position, NO_OPPONENTS, this.player.facingYaw, undefined, this.entityManager.liveEnemyMotion(), !this.facility && isBelowGround(this.player.position.x, this.player.position.y, this.player.position.z));
    if (this.soloMinimap) this.updateMinimapPickups(this.soloMinimap);

    // Solo Goose Horde: a Second Wind turns a death into a narrow escape. Showdown: a redeploy.
    if (this.player.isDead && !this.deathHandled) this.trySecondWind();
    if (this.player.isDead && !this.deathHandled) this.tryShowdownRedeploy();
    if (this.player.isDead && !this.deathHandled) {
      this.deathHandled = true;
      // Single-player's own match-end telemetry funnel - there's no explicit "match end" concept
      // in single-player (the player can respawn indefinitely via resetPlay), so a death is the
      // natural per-run boundary, same as the death screen's own score readout. Multiplayer sends
      // its own telemetry from endMultiplayerMatch instead - a single death there is a respawn,
      // not the actual end of the match, so this would fire far too often to be a useful signal.
      if (!this.multiplayer) {
        const mode: GameMode = this.hordeGooseManager ? 'gooseHorde' : DEFAULT_GAME_MODE;
        const waveOrKills = this.hordeGooseManager ? this.hordeGooseManager.currentWave : this.scoreState.value;
        this.sendMatchTelemetry(mode, waveOrKills, performance.now() - this.matchStartedAt);
      }
      // King of the Hill: dying while carrying the golden goose drops it right where the player
      // fell, per explicit user request ("if the player is killed then the goose is left at the
      // location for anyone to pick up") - same drop path a voluntary fire-button drop uses.
      if (this.multiplayer) {
        this.kingOfTheHillController?.playerDown(this.multiplayer.session.ownSlot, this.player.position);
      }
      // Per user request: the death/respawn screen must never overlay the pause menu - if the
      // pause menu is currently open (multiplayer only; single-player can't reach this block while
      // paused, see the early return above), defer the actual reveal until the player resumes
      // (see the top-of-tick check above). The death ITSELF - goose spawn, network broadcast,
      // scoreboard credit below - still happens immediately regardless, since other players are
      // watching this in real time and must not be held up by this client's own menu.
      // Co-op Goose Horde has no death screen: a fallen player is down, keeps watching the fight,
      // and is stood up by a teammate or the next wave (docs/coop.md; see the horde block below).
      if (this.multiplayer?.gameMode === 'gooseHorde') {
        this.pendingDeathScreenReveal = false;
      } else if (isPaused) {
        this.pendingDeathScreenReveal = true;
      } else {
        this.showDeathScreen();
        this.deathScreenVisible = true;
        this.input.releasePointerLock();
      }
      // "A goose spawns whenever a player dies" - single-player has no host, it's just always
      // authoritative for itself. In multiplayer only the host may create an authoritative goose
      // (see GooseManager's class comment); a dying guest's own death is instead handled when the
      // host receives that guest's playerDied message below (see the 'playerDied' case).
      if (!this.hordeGooseManager && (!this.multiplayer || this.multiplayer.session.role === 'host')) {
        this.gooseManager.spawnNear(this.player.position.x, this.player.position.z);
      }
      if (this.multiplayer) {
        // No other player has visibility into this client's health - this is the only way they
        // learn a kill actually landed. `lastDamageSourceSlot` is this client's own best-effort
        // record of who dealt it (see the damageEvent handler in create()) - self-reported, not
        // adjudicated by anyone else, same trust model this protocol already uses for health.
        const recentlyDamaged = performance.now() - this.multiplayer.lastDamageSourceAt <= MULTIPLAYER_KILL_CREDIT_WINDOW_MS;
        const killerSlot = recentlyDamaged ? this.multiplayer.lastDamageSourceSlot : null;
        const killerWeaponId = killerSlot === null ? undefined : this.multiplayer.lastDamageSourceWeaponId;
        const ownSlot = this.multiplayer.session.ownSlot;
        this.multiplayer.session.connection.send({ type: 'playerDied', senderSlot: ownSlot, victimSlot: ownSlot, killerSlot, killerWeaponId, t: this.sendClock() });
        // Goose Horde is co-op - per explicit user request, nobody should score points off a
        // teammate's death (accidental friendly fire or otherwise), and there's no kill-limit win
        // condition for this mode anyway (see updateMultiplayer's own gooseHorde skip). Every other
        // mode keeps the normal self-reported scoreboard update, applied locally rather than
        // waiting to receive its own broadcast back (a host never receives its own sent messages,
        // and a guest's message never loops back to it either).
        // applyDeath itself already skips Goose Horde internally (see its own comment) - this mode
        // has no kill-limit win condition anyway (see updateMultiplayer's own gooseHorde skip).
        this.multiplayerMatchState.applyDeath(this.multiplayer.gameMode, this.multiplayer.killLimit, { victimSlot: ownSlot, killerSlot, killerWeaponId });
        // Goose Horde: this player is down (docs/goose-horde.md). No respawn timer runs for a
        // fallen slot (see updateMultiplayer's own gate): a teammate's revive or the next wave
        // stands it up. Self-reported and broadcast, so every client converges on the same fallen
        // set without host adjudication, and the run is lost once it covers everyone.
        if (this.multiplayer.gameMode === 'gooseHorde') {
          this.multiplayer.hordeEliminatedSlots.add(ownSlot);
          this.multiplayer.session.connection.send({ type: 'hordePlayerEliminated', slot: ownSlot });
          this.squad?.ownFell();
          this.checkHordeAllEliminated();
        }
      }
    }

    this.hud.setAmmo(this.weaponManager.ammo, this.weaponManager.magazineSize, this.weaponManager.isReloading, this.weaponManager.activeReserve);
    // Goose Toss has no real weapon to name (see gameModes.ts's 'unarmed' placeholder) - shows
    // what actually matters here instead: whether this player is currently holding a goose.
    this.hud.setWeaponName(
      this.gooseTossController ? (this.gooseTossController.isHolding ? 'Holding a Goose' : 'Empty-Handed [E to pick up]') : this.weaponManager.weaponName,
    );
    if (this.mission) {
      this.updateMissionHud(this.mission.view(this.missionPlayerList()));
    } else {
      this.hud.setScore(this.scoreState.value);
      if (this.showdown) {
        // The score and its multiplier are on Showdown's own panel: not twice.
        this.hud.setScoreLine(null);
      } else if (this.director) {
        const phase = { buildUp: 'BUILDING', peak: 'PEAK', fade: 'FADING', relax: 'QUIET' }[this.director.phase];
        this.hud.setScoreLine(`SCORE ${this.scoreState.value}  ${phase}`);
      }
    }
    this.hud.setHealth(this.player.currentHealth, this.player.maxHealth);
    // Phase 6 sound: the director drives the music, low health the heartbeat. Both fade out while
    // paused, dead or behind the mission's end screen.
    this.sound.updateAmbience({
      undergroundAmount: isBelowGround(this.player.position.x, this.player.position.y, this.player.position.z) ? this.undergroundAmount : 0,
      reactorDistance: this.reactorDistance(),
      outdoor: !this.facility,
      space: this.listenerSpace(),
      healthRatio: this.player.currentHealth / this.player.maxHealth,
      director: this.director ? { phase: this.director.phase, intensity: this.director.intensity } : null,
      active: this.input.isEngaged && !this.player.isDead && !this.missionWon && !this.deathScreenVisible,
    });
    this.hotbar.setActive(this.weaponManager.activeWeaponIndex);
  };

  /** RemotePlayer always smooths toward its last snapshot every tick, independent of send timing -
   * `snapshotAccumulator` only gates how often *this* client broadcasts its own state
   * (PLAYER_SNAPSHOT_SEND_INTERVAL, ~30Hz), not how often an opponent's visual position gets
   * smoothed. */
  private updateMultiplayer(dt: number): void {
    if (!this.multiplayer) return;

    // Every RemotePlayer's own position/collider is advanced earlier in update(), before this
    // tick's hitscan can fire (see that call site's comment) - this just reads the already-updated
    // positions for the minimap.
    const opponentPositions = this.opponentPositions;
    for (const slot of opponentPositions.keys()) {
      if (!this.multiplayer.opponents.has(slot)) opponentPositions.delete(slot);
    }
    for (const [slot, opponent] of this.multiplayer.opponents) {
      let position = opponentPositions.get(slot);
      if (!position) {
        position = { x: 0, z: 0, underground: false };
        opponentPositions.set(slot, position);
      }
      const at = opponent.remotePlayer.position;
      position.x = at.x;
      position.z = at.z;
      position.underground = !this.facility && isBelowGround(at.x, at.y, at.z);
    }
    // The hill on the Facility's map (docs/facility-map.md, "Modes on the Facility").
    if (this.kingOfTheHillController) this.multiplayer.minimap.setMarkers(this.kingOfTheHillController.minimapMarkers());
    this.multiplayer.minimap.update(this.player.position, opponentPositions, this.player.facingYaw, this.ammoDropManager?.positions(), undefined, !this.facility && isBelowGround(this.player.position.x, this.player.position.y, this.player.position.z));
    this.updateMinimapPickups(this.multiplayer.minimap);
    const opponentHealths = new Map(Array.from(this.multiplayer.opponents, ([slot, o]) => [slot, o.health] as const));
    this.multiplayer.multiplayerHud.update(
      this.player.currentHealth,
      this.player.maxHealth,
      opponentHealths,
      this.multiplayerMatchState.scoreboard,
      this.multiplayer.gameMode === 'kingOfTheHill'
        ? { pointsToWin: KOTH_POINTS_TO_WIN, carrierSlot: this.kingOfTheHillController?.snapshot?.crown ?? null }
        : undefined,
    );

    // Ping comes from the browser's own connection stats.
    this.connectionPollAccumulator += dt;
    if (this.connectionPollAccumulator >= MULTIPLAYER_CONNECTION_POLL_INTERVAL) {
      this.connectionPollAccumulator = 0;
      if (!this.connectionPollInFlight) {
        this.connectionPollInFlight = true;
        void this.multiplayer.session.connection.connectionQuality().then((measured) => {
          if (!this.multiplayer) return;
          const summary = summarizeConnection(measured, this.multiplayer.opponents.keys());
          this.multiplayer.multiplayerHud.setConnection(summary.perOpponent);
          // One sample per opponent per poll, the same round trips the HUD just showed.
          for (const quality of summary.perOpponent.values()) this.matchTelemetry.recordPing(quality.rttMs);
        }).catch(() => {}).finally(() => {
          this.connectionPollInFlight = false;
        });
      }
    }

    // A periodic resync of this client's dead lamps (Facility or Valley houses), for anyone who was
    // loading when a lampDestroyed went past (see network/lampSync.ts).
    if (this.facility || this.buildings) {
      const lamps = this.lampSync.update(dt, this.deadLampIds);
      if (lamps) this.sendLampSync(lamps);
      const glass = this.buildings?.houses.glass;
      if (glass && this.glassSync.update(dt, glass.revision)) this.sendGlassSync();
    }

    // Win condition: first to killLimit ends the match. Checked here rather than where each score
    // actually changes (the playerDied handling scattered across create()'s onMessage and update()'s
    // own death-transition block) so there's exactly one place that decides "the match is over,"
    // regardless of which slot's score just crossed the line. Only the HOST runs this check and then
    // announces the result (MatchEndedMessage): when every client decided independently, two players
    // reaching the limit at the same moment could each see the other win, because each client
    // credits its own death at once but everyone else's one network hop later.
    if (!this.multiplayerMatchState.hasEnded) {
      // King of the Hill scores points, not kills, and Goose Horde has no scoreboard win condition
      // at all (its survival/victory is driven entirely by HordeGooseManager's onCleared callback
      // instead - see the 'hordeCleared' toast above) - both handled inside findWinner itself.
      // Still tagged 'killLimit' as the end reason regardless of mode (the match-end screen's copy
      // just says "VICTORY"/"DEFEAT" either way, no mode-specific wording exists to reuse here).
      if (this.multiplayer.session.role === 'host') {
        const winner = this.multiplayerMatchState.findWinner(this.multiplayer.gameMode, this.multiplayer.killLimit);
        if (winner !== null) {
          this.hostDeclaredWinner = winner;
          this.multiplayer.session.connection.send({ type: 'matchEnded', ...this.endedMatchVerdict()! });
          this.endMultiplayerMatch(this.sharesVictory(winner), 'killLimit');
        }
      }
    }
    if (this.multiplayerMatchState.hasEnded) return;

    // Gun Game's own golden-goose variant (see modeControllers/GunGameController.ts).
    this.gunGameController?.checkFinisherGrant(this.player, this.weaponManager, this.multiplayer.killLimit);

    // Host-only housekeeping at a coarse interval rather than every frame. P2P reservations
    // expire here; server reservations expire through onReservationExpired instead.
    if (this.multiplayer.hostRoster) {
      this.multiplayer.hostSweepAccumulator += dt;
      if (this.multiplayer.hostSweepAccumulator >= 1) {
        this.multiplayer.hostSweepAccumulator = 0;
        const now = performance.now();

        // Reservations whose MULTIPLAYER_REJOIN_GRACE_PERIOD_MS fully expired with no rejoin -
        // the return value was previously discarded, meaning nobody ever learned this slot's
        // roster/token entry was gone for good (distinct from the RemotePlayer visual, which
        // onPeerDisconnected/the staleness sweep below already removes immediately).
        if (this.multiplayer.session.connection.kind !== 'server') {
          for (const expiredSlot of this.multiplayer.hostRoster.sweepExpiredReservations(now)) {
            this.multiplayer.session.connection.send({ type: 'playerLeft', slot: expiredSlot });
          }
        }

        // Proactively treat a silent opponent as disconnected rather than waiting on PeerJS/WebRTC's
        // own (not always reliable - see MULTIPLAYER_CONNECTION_TIMEOUT_MS's own comment) close
        // detection - this is what actually fixes a RemotePlayer standing stuck forever after an
        // abrupt tab close that never fired a clean disconnect event.
        // Server resume (section 5.6): nothing arrives from a guest the server holds as away, nor from
        // anyone while this host's own socket reconnects, and that is not their silence. Their clock
        // restarts each sweep, so the moment they are back counts from now.
        const reconnecting = this.multiplayer.session.connection.isReconnecting?.() === true;
        for (const opponent of this.multiplayer.opponents.values()) {
          if (reconnecting || this.multiplayer.awaySlots.has(opponent.slot)) {
            opponent.lastMessageAt = now;
            continue;
          }
          // A permanently-eliminated horde player (see checkHordeAllEliminated) stops sending
          // playerSnapshot forever once dead (updateMultiplayer's own eliminated-branch early
          // return skips the broadcast below) - that silence is expected, not a dropped
          // connection, so it must not trip this staleness sweep. Without this guard, every
          // eliminated player gets spuriously marked 'playerLeft' within MULTIPLAYER_CONNECTION_
          // TIMEOUT_MS, which desyncs connectedCount (opponents.size+1) across clients - some end
          // up under-counting and end their own match early (silently, no broadcast to others)
          // while whichever client is still alive keeps waiting on a count that can now never be
          // satisfied, which is exactly what "waves never end" looks like from that client's side.
          if (this.multiplayer.gameMode === 'gooseHorde' && this.multiplayer.hordeEliminatedSlots.has(opponent.slot)) continue;
          if (!isOpponentSilent(now, opponent.lastMessageAt, opponent.firstSnapshotAt, opponent.isDead)) continue;
          this.multiplayer.hostRoster.handleDisconnect(opponent.slot, now);
          // Actually close their connection too. A silent tab (typically backgrounded, which halts
          // its requestAnimationFrame loop) used to stay connected: removed from everyone's match,
          // never told so, yet its damageEvents were still relayed and applied. Closing it ends the
          // match on their side, and they can rejoin with the same room code.
          this.multiplayer.session.connection.disconnectGuest(opponent.slot);
          this.removeMultiplayerOpponent(opponent.slot);
          this.multiplayer.session.connection.send({ type: 'playerLeft', slot: opponent.slot });
        }
      }
    }

    if (this.player.isDead) {
      // Goose Horde's limited-lives rule: once this client's own slot is eliminated (respawns
      // exhausted), it just stays dead - no auto-respawn timer runs for it anymore. The match
      // itself only actually ends once every connected player reaches this state (see
      // checkHordeAllEliminated, called at the moment elimination happens, not polled here).
      const eliminated = this.multiplayer.gameMode === 'gooseHorde' && this.multiplayer.hordeEliminatedSlots.has(this.multiplayer.session.ownSlot);
      if (!eliminated) {
        this.multiplayer.deathTimer += dt;
        if (this.multiplayer.deathTimer >= MULTIPLAYER_RESPAWN_DELAY) {
          void this.multiplayerRespawn();
        }
      }
      return;
    }

    this.multiplayer.snapshotAccumulator += dt;
    if (this.multiplayer.snapshotAccumulator >= PLAYER_SNAPSHOT_SEND_INTERVAL) {
      // Keep the remainder so send times stay even at low frame rates; the cap makes a long frame
      // send once, not a burst.
      this.multiplayer.snapshotAccumulator = Math.min(
        this.multiplayer.snapshotAccumulator - PLAYER_SNAPSHOT_SEND_INTERVAL,
        PLAYER_SNAPSHOT_SEND_INTERVAL,
      );
      const p = this.player.position;
      const attachments = encodeAttachments(this.weaponManager.activeAttachments);
      this.multiplayer.session.connection.send({
        type: 'playerSnapshot',
        senderSlot: this.multiplayer.session.ownSlot,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: this.player.facingYaw,
        pitch: this.player.facingPitch,
        health: this.player.currentHealth,
        t: this.sendClock(),
        ...(this.torch ? { torch: this.torch.isOn } : {}),
        w: this.weaponManager.activeWeaponId,
        k: this.weaponManager.activeSkinId,
        ...(attachments ? { a: attachments } : {}),
      });
    }
  }

  /** Respawns this client's own player at a fresh random spawn point (per user request - every
   * death picks a new spot, not always the same one used at match start) - triggered automatically
   * MULTIPLAYER_RESPAWN_DELAY seconds after death (see updateMultiplayer), or immediately via the
   * death screen's Respawn button/T key (see resetPlay). Deliberately does not touch scoreState -
   * a kill/death in multiplayer shouldn't reset the running score the way single-player's
   * practice-reset does.
   *
   * Picked independently by this client alone, using plain Math.random() (no cross-client
   * agreement needed) - the chosen position rides on the respawnEvent message already sent below,
   * which is how every other player's RemotePlayer for this slot learns where to snap to either
   * way. Must clear MULTIPLAYER_RESPAWN_MIN_DISTANCE_FROM_OPPONENT from *every* other currently
   * connected player, not just one. */
  private async multiplayerRespawn(): Promise<void> {
    if (!this.multiplayer) return;

    // A mid-match Loadout change (see handleLoadoutScreenClosed) takes effect right here - awaited
    // before resetAllAmmo() below so that call always targets the *current* WeaponManager, not one
    // about to be disposed. Same shape as single-player's resetPlay() own hook.
    await this.applyPendingLoadoutIfNeeded();
    if (!this.multiplayer) return; // re-check: the match could have ended while the rebuild awaited

    const ownSlot = this.multiplayer.session.ownSlot;
    const otherPositions = Array.from(this.multiplayer.opponents.values(), (o) => ({ x: o.remotePlayer.position.x, z: o.remotePlayer.position.z }));
    const { x, z } = pickRandomRespawnPoint(otherPositions, this.isSpawnBlocked);
    const spawnY = sampleHeight(x, z) + SPAWN_HEIGHT_OFFSET;
    this.player.respawn(new THREE.Vector3(x, spawnY, z));
    this.grenades?.resetForSpawn();
    this.deathHandled = false; // same reason as resetPlay: re-armed at the respawn, not a tick later
    // Per user request: a fresh life should mean a fresh loadout, not carrying over whatever ammo
    // was left in each weapon at the moment of death - single-player's own resetPlay() already
    // does this same refill, this path (multiplayer's respawn) had just been missing it.
    this.weaponManager.resetAllAmmo();
    this.multiplayer.deathTimer = 0;
    this.multiplayer.lastDamageSourceSlot = null;
    // This runs on a fixed timer (updateMultiplayer) regardless of pause state - per user request,
    // dying/respawning must never stall just because this client is paused. But the reverse must
    // also hold: an auto-respawn firing while the pause menu is legitimately open must not yank
    // pointer lock away from the player mid-menu-browsing. `pauseMenuCurrentlyOpen` is captured
    // before clearing deathScreenVisible/pendingDeathScreenReveal below, since those flags are
    // exactly what distinguishes "pause menu open" from "death screen was showing" while input is
    // unlocked either way (see the main isPaused formula in update()).
    const pauseMenuCurrentlyOpen = !this.input.isEngaged && !this.deathScreenVisible;
    this.deathScreen.hide();
    this.deathScreenVisible = false;
    this.pendingDeathScreenReveal = false;
    if (!pauseMenuCurrentlyOpen) this.input.resume();
    this.multiplayer.session.connection.send({ type: 'respawnEvent', senderSlot: ownSlot, x, y: spawnY, z, t: this.sendClock() });
  }

  /** The pause menu's "Respawn" button (multiplayer only, gated behind PauseMenu's own 5-second
   * continuous-open unlock delay - see PauseMenu.ts). An unstuck button for a player who spawned
   * or got knocked inside geometry (e.g. inside a house), not a real respawn - deliberately does
   * NOT touch health/ammo/score the way multiplayerRespawn() (post-death) does, since a player
   * who is alive and just stuck has no business getting a free heal/reload out of this. Reuses
   * the same random-point-clear-of-every-opponent placement and respawnEvent broadcast so
   * everyone else's view of this player updates immediately, same as a real respawn. Player.
   * debugTeleport is the one existing method that repositions without touching health/ammo. */
  private manualRespawn(): void {
    if (!this.multiplayer || this.player.isDead) return;

    const ownSlot = this.multiplayer.session.ownSlot;
    const otherPositions = Array.from(this.multiplayer.opponents.values(), (o) => ({ x: o.remotePlayer.position.x, z: o.remotePlayer.position.z }));
    const { x, z } = pickRandomRespawnPoint(otherPositions, this.isSpawnBlocked);
    const spawnY = sampleHeight(x, z) + SPAWN_HEIGHT_OFFSET;
    this.player.debugTeleport(new THREE.Vector3(x, spawnY, z));
    this.multiplayer.session.connection.send({ type: 'respawnEvent', senderSlot: ownSlot, x, y: spawnY, z, t: this.sendClock() });
  }

  /** The pickups within reach of the minimap (docs/pickups.md) as small icons. */
  private updateMinimapPickups(minimap: Minimap): void {
    const position = this.player.position;
    minimap.updatePickups(position, this.player.facingYaw, this.pickups?.minimapEntries(position.x, position.z) ?? []);
  }

  /** Goose Horde's supply crates: a marker and a map dot for each one on the field, and this
   * player's own walk-over pickup - self-reported/relayed, no host arbitration (see protocol.ts's
   * HordeAmmoDropPickedUpMessage). A crate gives magazines for the weapon in hand (where the mode
   * limits ammo), health and a grenade (entities/hordeRules.ts's SUPPLY_CRATE). */
  private updateHordeSupplies(): void {
    const drops = this.ammoDropManager;
    if (!drops) return;
    const minimap = this.multiplayer?.minimap ?? this.soloMinimap;
    const live = drops.positions();
    for (const [id, position] of live) {
      if (!this.shownSupplyIds.has(id)) {
        this.shownSupplyIds.add(id);
        minimap?.addItemDot(id);
      }
      this.worldMarkers?.set(`supply-${id}`, position, 'SUPPLY');
    }
    for (const id of this.shownSupplyIds) {
      if (live.has(id)) continue;
      this.shownSupplyIds.delete(id);
      minimap?.removeItemDot(id);
      this.worldMarkers?.remove(`supply-${id}`);
    }

    if (this.player.isDead) return;
    const nearestId = drops.findNearestWithinRadius(this.player.position, HORDE_AMMO_DROP_PICKUP_RADIUS);
    if (nearestId === null || !drops.removeById(nearestId)) return;
    const refillAmount = this.weaponManager.magazineSize * SUPPLY_CRATE.magazines;
    if (Number.isFinite(refillAmount)) this.weaponManager.addReserveAmmoToActive(refillAmount);
    this.player.heal(SUPPLY_CRATE.health);
    this.grenades?.addGrenades(SUPPLY_CRATE.grenades);
    this.sound.playObjectiveCue('gain');
    this.killFeed.show('Supply crate: ammo, health and a grenade');
    this.multiplayer?.session.connection.send({ type: 'hordeAmmoDropPickedUp', senderSlot: this.multiplayer.session.ownSlot, id: nearestId });
  }

  /** Advances every in-flight ThrownGoose (own throws and every other player's mirrored copy -
   * see ThrownGoose.ts's class comment on thrower-only authority). Only the thrower's own copy
   * decides when/where it explodes and applies damage; every other client's copy is purely
   * cosmetic until a matching gooseThrowExploded message arrives (see the 'gooseThrowExploded'
   * case below) or its own GOOSE_THROW_MAX_LIFETIME_SECONDS safety timeout elapses (a dropped
   * message/relay-hop race shouldn't leave an orphaned goose flying forever). */
  private updateThrownGeese(dt: number): void {
    if (this.thrownGeese.size === 0) return;
    // null (not undefined) for single-player, matching ThrownGoose.throwerSlot's own null sentinel
    // for a single-player Goose Launcher shot - `undefined !== null` would otherwise misclassify a
    // single-player's own throw as "someone else's," skipping the authoritative resolution branch
    // below entirely.
    const ownSlot = this.multiplayer?.session.ownSlot ?? null;

    for (const thrown of Array.from(this.thrownGeese.values())) {
      const fromX = thrown.position.x, fromY = thrown.position.y, fromZ = thrown.position.z;
      thrown.update(dt);

      if (thrown.throwerSlot !== ownSlot) {
        if (thrown.age >= GOOSE_THROW_MAX_LIFETIME_SECONDS) {
          thrown.dispose(this.renderer.scene);
          this.thrownGeese.delete(thrown.id);
        }
        continue;
      }

      // This player's goose goes through a window like anything heavy: the pane it crosses breaks
      // and the goose flies on (docs/glass.md).
      const flown = Math.hypot(thrown.position.x - fromX, thrown.position.y - fromY, thrown.position.z - fromZ);
      if (flown > 1e-4) {
        this.shootGlass({ x: fromX, y: fromY, z: fromZ },
          { x: (thrown.position.x - fromX) / flown, y: (thrown.position.y - fromY) / flown, z: (thrown.position.z - fromZ) / flown }, flown, BREAK_POWER);
      }

      const groundY = this.facility ? sampleHeight(thrown.position.x, thrown.position.z)
        : floorBelow(this.physics.world, thrown.position.x, thrown.position.y, thrown.position.z);
      let hitPosition: THREE.Vector3 | null = null;
      if (thrown.position.y <= groundY + GOOSE_RADIUS) {
        hitPosition = new THREE.Vector3(thrown.position.x, groundY, thrown.position.z);
      } else if (this.facility && facilityBlocksThrow(this.facility.layout, thrown.position.x, thrown.position.y, thrown.position.z, GOOSE_RADIUS)) {
        // Indoors a throw bursts on the first wall, crate or ceiling it meets.
        hitPosition = thrown.position.clone();
      } else if (this.facility && crossesClosedDoor(this.facility.objects.closedDoors(), fromX, fromZ, thrown.position.x, thrown.position.z)) {
        // ...and on a closed door, on the side it came from.
        hitPosition = new THREE.Vector3(fromX, thrown.position.y, fromZ);
      } else if (this.buildings && (this.buildings.houses.nav.isInside(fromX, fromZ) || this.buildings.houses.nav.isInside(thrown.position.x, thrown.position.z))
        && throwSegmentBlocked(this.physics.world, { x: fromX, y: fromY, z: fromZ }, thrown.position)) {
        // On the Valley it bursts on a house wall or closed door too, on the side it came from.
        hitPosition = new THREE.Vector3(fromX, fromY, fromZ);
      } else if (thrown.position.distanceTo(this.player.position) <= GOOSE_RADIUS + PLAYER_RADIUS) {
        hitPosition = thrown.position.clone();
      } else if (this.multiplayer) {
        for (const opponent of this.multiplayer.opponents.values()) {
          if (thrown.position.distanceTo(opponent.remotePlayer.position) <= GOOSE_RADIUS + PLAYER_RADIUS) {
            hitPosition = thrown.position.clone();
            break;
          }
        }
      }

      if (hitPosition) {
        this.resolveThrownGooseExplosion(hitPosition, thrown.throwerSlot, thrown.source);
        thrown.dispose(this.renderer.scene);
        this.thrownGeese.delete(thrown.id);
        this.multiplayer?.session.connection.send({
          type: 'gooseThrowExploded',
          id: thrown.id,
          x: hitPosition.x,
          y: hitPosition.y,
          z: hitPosition.z,
          source: thrown.source,
        });
      }
    }
  }

  /** Shared by Goose Toss's thrown geese and the Goose Launcher weapon's shots (see ThrownGoose.ts's
   * class comment) - fixed blast size per `source` (per explicit user request, Goose Toss
   * deliberately ignores the host's chosen goose-explosion-difficulty setting, unlike every other
   * mode/trigger; the launcher has its own separate, deliberately powerful constants - see
   * config.ts's GOOSE_LAUNCHER_* comment). Applies splash damage to whichever players are actually
   * within range: self-applied directly if this client's own player is in range (every client stays
   * authoritative over its own health, same as everywhere else in this protocol), and via an
   * ordinary DamageEventMessage to any opponent in range - reusing the exact same message the
   * shooter of a normal weapon hit already sends, so kill credit flows through the existing
   * playerDied/scoreboard pipeline unchanged (per explicit user request: unlike a wandering goose's
   * own death, dying to either of these DOES count). */
  private resolveThrownGooseExplosion(position: THREE.Vector3, throwerSlot: PlayerSlot | null, source: 'gooseToss' | 'gooseLauncher'): void {
    const radius = source === 'gooseLauncher' ? GOOSE_LAUNCHER_EXPLOSION_RADIUS : GOOSE_TOSS_EXPLOSION_RADIUS;
    const maxDamage = source === 'gooseLauncher' ? GOOSE_LAUNCHER_EXPLOSION_MAX_DAMAGE : GOOSE_TOSS_EXPLOSION_MAX_DAMAGE;
    const knockbackStrength = source === 'gooseLauncher' ? GOOSE_LAUNCHER_EXPLOSION_KNOCKBACK_STRENGTH : GOOSE_TOSS_EXPLOSION_KNOCKBACK_STRENGTH;

    this.explosionEffect.spawn(position, radius);
    if (position.distanceTo(this.player.position) <= 10) this.input.vibrate('explosion');
    this.sound.playExplosion(position);
    // The thrower's client resolves this explosion, so it decides the windows too.
    this.breakGlassNear(position, GOOSE_GLASS_RADIUS, true);

    const selfDistance = position.distanceTo(this.player.position);
    const selfDamage = computeExplosionDamage(selfDistance, radius, maxDamage);
    if (selfDamage > 0) this.player.takeDamage(selfDamage);
    const knockback = computeKnockbackStrength(selfDistance, radius, knockbackStrength);
    if (knockback > 0) {
      this.player.applyKnockback(this.player.position.clone().sub(position), knockback);
    }

    // Single-player enemies/targets (a no-op in multiplayer, which has none). The launcher is the
    // golden goose's reward, and its blasts used to damage nothing but players.
    this.entityManager.applyExplosion(position, radius, maxDamage);

    if (!this.multiplayer || throwerSlot === null) return;
    for (const opponent of this.multiplayer.opponents.values()) {
      const amount = computeExplosionDamage(position.distanceTo(opponent.remotePlayer.position), radius, maxDamage);
      if (amount > 0) {
        this.multiplayer.session.connection.send({ type: 'damageEvent', senderSlot: throwerSlot, targetSlot: opponent.slot, amount, weaponId: source });
      }
    }
  }

  /** Per user request: a kill resets the killer's health too, not just the one who died - the
   * dying player's own health already resets via player.respawn() above (delayed by
   * MULTIPLAYER_RESPAWN_DELAY); this is the *other* side of that same round-reset, called the
   * instant this client learns it was the one who got a particular kill (see the `playerDied`
   * message handler in create()). Reuses Player.respawn() at the player's own current position -
   * a no-op positionally, but it resets health/velocity/recoil/bob the same way a real respawn
   * does, which is the actual point here, not a bespoke narrower "heal" method for a one-line
   * difference.
   *
   * Guarded on !isDead - a mutual kill (each player's shot lands within the same exchange) means
   * this client can receive "you got a kill" credit for the opponent's death *after* its own death
   * has already been detected locally. Without this guard, respawn() would silently reset health
   * to full and flip isDead back to false outside the normal multiplayerRespawn() flow - the death
   * screen stays visible (deathScreenVisible is untouched) but updateMultiplayer()'s
   * `if (this.player.isDead)` auto-respawn branch would never run again, softlocking this client
   * on the death screen forever. Confirmed via a real 2-player playtest report ("we killed each
   * other at the same time and then neither of us could respawn"). Letting the normal death/
   * respawn sequence run its course uninterrupted is correct here regardless - a player who also
   * died in the same exchange has no health to usefully refill anyway. */
  healLocalPlayerToFull(): void {
    if (this.player.isDead) return;
    this.player.respawn(this.player.position);
    // A fresh round for the killer too: whoever damaged them before this kill no longer has a claim
    // on their next death.
    if (this.multiplayer) this.multiplayer.lastDamageSourceSlot = null;
  }

  /** Kicks off the pre-match mode-briefing gate for `mode` (no-op for `default`, which has no
   * MODE_EXPLANATIONS entry) - called once, right at the end of create(), before this Game
   * instance's first tick. `totalPlayers` is 1 in single-player. */
  private beginModeExplanation(mode: GameMode, totalPlayers: number): void {
    const entry = MODE_EXPLANATIONS[mode];
    if (!entry) return;
    const explanation = (!this.multiplayer && entry.solo) || entry;
    this.worldBriefingActive = true;
    this.modeExplanationParticipants = this.multiplayer
      ? new Set([this.multiplayer.session.ownSlot, ...this.multiplayer.opponents.keys()])
      : new Set();
    this.modeExplanationScreen?.show(explanation.title, explanation.steps, totalPlayers);
    // A modeExplanationReady broadcast can arrive (and get recorded - see receiveModeExplanation-
    // Ready) before this method even runs, if another player clicks Skip while this client is
    // still mid-load - re-check immediately so that signal isn't silently lost.
    this.recheckModeExplanationReady();
  }

  /** The mode-briefing screen's Skip button - single-player dismisses immediately (nobody else to
   * wait on); multiplayer instead broadcasts its own readiness and waits for every other slot to
   * do the same (see receiveModeExplanationReady), so one player can't skip past the rules while
   * the rest of the room hasn't even read them yet. */
  private handleModeExplanationSkipClicked(): void {
    if (!this.worldBriefingActive) return;
    if (!this.multiplayer) {
      this.dismissModeExplanation();
      return;
    }
    const ownSlot = this.multiplayer.session.ownSlot;
    if (this.modeExplanationReadySlots.has(ownSlot)) return;
    this.multiplayer.session.connection.send({ type: 'modeExplanationReady', slot: ownSlot });
    this.receiveModeExplanationReady(ownSlot);
  }

  /** Multiplayer only - applies one slot's readiness (this client's own, or one learned via the
   * relayed modeExplanationReady broadcast) to the shared set, updates the live "N/M" readout, and
   * dismisses the briefing once every currently-connected player is accounted for - every client
   * converges on the same moment independently, same pattern as checkHordeAllEliminated. */
  private receiveModeExplanationReady(slot: PlayerSlot): void {
    if (!this.multiplayer) return;
    this.modeExplanationReadySlots.add(slot);
    // The briefing may not have been shown yet on this client (still mid-load while another
    // player already clicked Skip) - just remember the signal for beginModeExplanation to pick up
    // rather than acting on it early.
    this.recheckModeExplanationReady();
  }

  /** Unfreezes simulation and hands pointer lock back to the player - the world only actually
   * "starts" from this point on (see worldBriefingActive's own comment). */
  private dismissModeExplanation(): void {
    this.worldBriefingActive = false;
    this.modeExplanationScreen?.hide();
    this.input.resume();
    // One last readiness broadcast on the way out: the slowest player may have finished loading only
    // moments ago, after this client's periodic resends had already stopped mattering to anyone else.
    if (this.multiplayer) this.multiplayer.session.connection.send({ type: 'modeExplanationReady', slot: this.multiplayer.session.ownSlot });
  }

  /** While waiting on the briefing, re-broadcast this client's own readiness every
   * MODE_EXPLANATION_READY_RESEND_SECONDS. A ready signal sent while another player was still inside
   * Game.create() landed on their room screen's (or App's silenced) callbacks and was dropped, and
   * the Skip button refuses to send twice, so a fast skipper could leave a slower loader frozen on
   * the briefing forever. Receivers dedupe via the ready-slot Set, so repeats are harmless. */
  private resendModeExplanationReady(dt: number): void {
    if (!this.multiplayer) return;
    const ownSlot = this.multiplayer.session.ownSlot;
    if (!this.modeExplanationReadySlots.has(ownSlot)) return;
    this.modeExplanationResendAccumulator += dt;
    if (this.modeExplanationResendAccumulator < MODE_EXPLANATION_READY_RESEND_SECONDS) return;
    this.modeExplanationResendAccumulator = 0;
    this.multiplayer.session.connection.send({ type: 'modeExplanationReady', slot: ownSlot });
  }

  /** The mid-match Loadout page's Close button - just hides it and marks a rebuild pending (see
   * applyPendingLoadoutIfNeeded); the pause menu underneath is still showing (pointer lock was
   * never re-requested to open this), so the player explicitly resumes from there same as closing
   * Settings. Applied at the *next* respawn per explicit user request, not instantly. */
  private handleLoadoutScreenClosed(): void {
    this.loadoutScreen?.hide();
    this.pendingLoadoutRebuild = true;
  }

  /** Opened from the pause menu (unrestricted modes only). Built on first use, see create(). */
  private openLoadoutScreen(): void {
    if (this.loadoutScreen) {
      this.loadoutScreen.show();
      return;
    }
    if (this.loadoutScreenLoading || !this.hudRoot) return;
    this.loadoutScreenLoading = true;
    void LoadoutScreen.create(this.hudRoot, () => this.handleLoadoutScreenClosed()).then((screen) => {
      this.loadoutScreenLoading = false;
      if (this.disposed) {
        screen.dispose();
        return;
      }
      this.loadoutScreen = screen;
      screen.show();
    }).catch(() => {
      // Without this a failed build left loadoutScreenLoading stuck true, so the pause menu's
      // Loadout button did nothing for the rest of the match (plus an unhandled rejection). Clearing
      // the flag lets the next click simply try again.
      this.loadoutScreenLoading = false;
    });
  }

  /** Called at the top of both resetPlay() (single-player) and multiplayerRespawn() (multiplayer) -
   * a no-op unless the mid-match Loadout page was actually closed since the last check. Rebuilds an
   * entirely fresh WeaponManager from whatever's currently stored (see core/loadout.ts) rather than
   * mutating the existing one's slots in place - same shape the initial match-start construction
   * already uses (see create()'s buildWeaponManager), just called again later with different
   * weaponIds. */
  private async applyPendingLoadoutIfNeeded(): Promise<void> {
    if (!this.pendingLoadoutRebuild || !this.rebuildWeaponManagerFn) return;
    this.pendingLoadoutRebuild = false;

    const mode: GameMode = this.multiplayer?.gameMode ?? (this.hordeGooseManager ? 'gooseHorde' : DEFAULT_GAME_MODE);
    const loadout = resolveWeaponLoadout(mode, Math.random, loadStoredLoadout());
    const isHordeMultiplayer = mode === 'gooseHorde' && !!this.multiplayer;
    const reserveAmmo = isHordeMultiplayer
      ? Object.fromEntries(loadout.weaponIds.map((id) => [id, (WEAPON_DEFINITIONS[id]?.magazineSize ?? 0) * HORDE_STARTING_RESERVE_MAGAZINES]))
      : undefined;

    this.weaponManager.dispose();
    this.weaponManager = await this.rebuildWeaponManagerFn(loadout.weaponIds, loadout.damageOverrides, reserveAmmo);
    this.hotbar.setSlots(this.weaponManager.weaponSlotNames);
    this.lastActiveWeaponIndex = -1; // forces the weapon-caption toast to re-announce the new active weapon, same as a fresh match start
  }

  /** Constructs a fresh RemotePlayer for a slot joining or rejoining an already-running match (see
   * protocol.ts's PlayerJoinedMatchMessage) - mirrors the initial-roster construction in create(),
   * just for one slot arriving later instead of everyone arriving at once. Placed at this client's
   * own current position as a harmless placeholder (their real position isn't known yet - their
   * first playerSnapshot corrects it within one send interval, imperceptibly). No-ops if the slot
   * is already tracked (a relay-hop race, or this client is the host that already added it inside
   * onHostHello before broadcasting - see create()'s own comment on that ordering). */
  private async addMultiplayerOpponent(slot: PlayerSlot, username: string): Promise<void> {
    if (!this.multiplayer) return;
    const existing = this.multiplayer.opponents.get(slot);
    if (existing) {
      // A rejoin that took over this slot before the old connection closed: a fresh page, so fresh
      // liveness and clock (restartOpponentForRejoin), and its catch-ups (lamps, doors, grenades) again.
      restartOpponentForRejoin(existing, performance.now());
      this.lampSync.forget(slot);
      this.glassSync.forget(slot);
      this.facilityInteraction?.forget(slot);
      this.grenades?.forgetOpponent(slot);
      return;
    }
    const generation = this.bumpOpponentGeneration(slot);
    const remotePlayer = await RemotePlayer.create(
      this.physics,
      this.renderer.scene,
      this.player.position,
      (amount) => {
        // A team match (King of the Hill with four players): nobody shoots their own side.
        if (this.kingOfTheHillController?.isTeammate(slot)) return;
        this.multiplayer!.session.connection.send({
          type: 'damageEvent',
          senderSlot: this.multiplayer!.session.ownSlot,
          targetSlot: slot,
          amount,
          weaponId: this.weaponManager.activeWeaponId,
        });
      },
    );
    if (!this.multiplayer || this.multiplayer.opponents.has(slot) || this.opponentGenerations.get(slot) !== generation) {
      // Torn down, raced, or the slot left (or was added again) while the GLTF load above was in
      // flight - don't leak the collider/mesh, and never show a player who already left.
      remotePlayer.dispose(this.renderer.scene);
      return;
    }
    this.multiplayer.opponents.set(slot, { slot, remotePlayer, username, health: this.player.maxHealth, lastMessageAt: performance.now(), firstSnapshotAt: null, isDead: false });
    this.multiplayer.usernames.set(slot, username);
    this.multiplayer.minimap.addDot(slot);
    this.multiplayer.multiplayerHud.addOpponentRow(slot, username);
  }

  private bumpOpponentGeneration(slot: PlayerSlot): number {
    const generation = (this.opponentGenerations.get(slot) ?? 0) + 1;
    this.opponentGenerations.set(slot, generation);
    return generation;
  }

  /** Removes a slot that disconnected mid-match (see protocol.ts's PlayerLeftMessage) - the match
   * continues for everyone else (per user decision), this just tears down that one slot's visuals.
   * Deliberately leaves multiplayerMatchState's scoreboard/deathCounts untouched - a disconnected
   * player's final score still needs to show correctly on the podium. */
  private removeMultiplayerOpponent(slot: PlayerSlot): void {
    if (!this.multiplayer) return;
    // Before the lookup: a removal while this slot's model is still loading must cancel that add.
    this.bumpOpponentGeneration(slot);
    const opponent = this.multiplayer.opponents.get(slot);
    if (!opponent) return;
    // King of the Hill: if the departing player was carrying the golden goose, drop it at their
    // last known position right here - the only other drop paths are the carrier's own client
    // (voluntary fire-press or its own death), so without this a carrier disconnecting left
    // `carrierSlot` pointed at a slot that no longer exists, `isHeld` stuck true forever, and the
    // match unwinnable for everyone else. Every remaining client reacts to the same relayed
    // `playerLeft` message independently, so this needs no extra broadcast - it converges exactly
    // like every other self-reported/relayed state in this protocol.
    this.kingOfTheHillController?.playerDown(slot, opponent.remotePlayer.position);
    // A rejoin on this slot gets this client's dead lamps again on its first snapshot.
    this.lampSync.forget(slot);
    this.glassSync.forget(slot);
    this.facilityInteraction?.forget(slot);
    this.grenades?.forgetOpponent(slot);
    this.departedRenderStalls += opponent.remotePlayer.renderStalls;
    opponent.remotePlayer.dispose(this.renderer.scene);
    this.multiplayer.opponents.delete(slot);
    this.multiplayer.minimap.removeDot(slot);
    this.multiplayer.multiplayerHud.removeOpponentRow(slot);
    // A departure shrinks the mode-briefing's own "everyone" total - without this, a player
    // disconnecting mid-briefing before clicking Skip could leave the remaining players stuck
    // waiting forever, since nothing else re-checks readiness once no further modeExplanationReady
    // message is ever coming for that slot. No-op if they were never a participant in the first
    // place (e.g. a mid-briefing joiner who never counted toward the total - see
    // modeExplanationParticipants's own comment).
    this.modeExplanationParticipants.delete(slot);
    this.recheckModeExplanationReady();
    // Goose Horde: the "everyone is out" check compares eliminated slots against CONNECTED players,
    // so a departed player must leave the eliminated set too. Otherwise, with 3 players, A eliminated
    // then leaving and B eliminated later counted 2 of 2 and ended the run while C was still alive.
    // Re-checking here also covers the reverse: the last surviving teammate leaving must end the run
    // for the eliminated players left waiting.
    this.multiplayer.hordeEliminatedSlots.delete(slot);
    this.squad?.forget(slot);
    this.checkHordeAllEliminated();
  }

  /** Re-evaluates the mode-briefing's ready count against the *current* opponent total without
   * marking any new slot ready - unlike receiveModeExplanationReady, this never adds to
   * modeExplanationReadySlots. Needed because the total (opponents.size + 1) can shrink out from
   * under an in-progress briefing (see removeMultiplayerOpponent), and nothing else would ever
   * re-check readiness once no further modeExplanationReady message is coming for the slot that
   * just left. */
  private recheckModeExplanationReady(): void {
    if (!this.multiplayer || !this.worldBriefingActive) return;
    // The frozen participant snapshot, not `opponents.size + 1` live - see
    // modeExplanationParticipants's own comment on why a live count deadlocks on a mid-briefing
    // joiner. A disconnect during the briefing still shrinks this (removeMultiplayerOpponent
    // removes the slot from the snapshot before calling this), so leaving still unblocks everyone
    // else exactly as before.
    const total = this.modeExplanationParticipants.size;
    this.modeExplanationScreen?.setReadyCount(this.modeExplanationReadySlots.size, total);
    if (this.modeExplanationReadySlots.size >= total) this.dismissModeExplanation();
  }

  /** Guest side of MatchEndedMessage: adopts the host's final scoreboard (so every podium is
   * identical) and ends the match with the host's verdict. No-op once already ended (a disconnect
   * or Horde result may have got there first). */
  /** Host only: the winner and final scoreboard it announced via MatchEndedMessage, or null while the
   * match runs (and always null on a guest, or in Goose Horde, which never has a scoreboard winner).
   * Replayed to any guest that asks for a sync afterwards (see MatchMessageRouter's gooseSyncRequest). */
  endedMatchVerdict(): { winnerSlot: PlayerSlot; scoreboard: { slot: PlayerSlot; score: number }[] } | null {
    if (this.hostDeclaredWinner === null) return null;
    return {
      winnerSlot: this.hostDeclaredWinner,
      scoreboard: Array.from(this.multiplayerMatchState.scoreboard, ([slot, score]) => ({ slot, score })),
    };
  }

  applyHostMatchEnd(winnerSlot: PlayerSlot, scoreboard: readonly { slot: PlayerSlot; score: number }[]): void {
    if (!this.multiplayer || this.multiplayerMatchState.hasEnded) return;
    this.multiplayerMatchState.replaceScoreboard(scoreboard);
    this.endMultiplayerMatch(this.sharesVictory(winnerSlot), 'killLimit');
  }

  /** Whether the slot the host named as the winner is this player or, in a team match (King of
   * the Hill with four players), one of this player's side. */
  private sharesVictory(winnerSlot: PlayerSlot): boolean {
    if (!this.multiplayer) return false;
    return this.kingOfTheHillController?.sharesVictory(winnerSlot) ?? winnerSlot === this.multiplayer.session.ownSlot;
  }

  /** Every player in the match as King of the Hill's rules see them: where they stand, and
   * whether they count (alive and on the surface). */
  private hillPlayers(): HillPlayer[] {
    const counts = (position: THREE.Vector3, dead: boolean): boolean =>
      !dead && (this.facility !== null || !isBelowGround(position.x, position.y, position.z));
    const own = this.player.position;
    const players: HillPlayer[] = [{ slot: this.multiplayer!.session.ownSlot, x: own.x, z: own.z, counts: counts(own, this.player.isDead) }];
    for (const [slot, opponent] of this.multiplayer!.opponents) {
      const at = opponent.remotePlayer.position;
      players.push({ slot, x: at.x, z: at.z, counts: counts(at, opponent.isDead) });
    }
    return players;
  }

  /** Where the hill may stand. The Valley: the middle of the map and a ring of five points round
   * it, each stepped off any house or tower. The Facility: five points of clear room floor, spread
   * as far apart as the layout allows. */
  private static hillSites(facility: FacilityMatch | null, isBlocked: SpawnBlockedCheck, rng: () => number): HillSite[] {
    if (facility) {
      const floor = facilityFloorPoints(facility.layout, 2.5, true);
      const candidates = floor.length >= 2 ? floor : facilityFloorPoints(facility.layout, 1, true);
      // Start from the floor nearest the middle, so the first hill is a fair walk for everyone.
      const sorted = [...candidates].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
      return spreadSites(sorted, 5);
    }
    const start = rng() * Math.PI * 2;
    const ring = Array.from({ length: 5 }, (_, i) => {
      const angle = start + (i / 5) * Math.PI * 2;
      return { x: Math.cos(angle) * 40, z: Math.sin(angle) * 40 };
    });
    // Hill radius plus a margin: the ring should not run through a wall.
    const blocked: SpawnBlockedCheck = (x, z) => isBlocked(x, z) || [0, 1, 2, 3].some((k) => isBlocked(x + Math.cos(k * Math.PI / 2) * 5, z + Math.sin(k * Math.PI / 2) * 5));
    return [{ x: 0, z: 0 }, ...ring].map((site) => findClearSpawnPoint(site, blocked));
  }

  /** Goose Horde's limited-lives loss condition (per explicit user request: "if both players have
   * used their respawns then they lose") - generalized to "every currently-connected player," not
   * hardcoded to exactly 2, so it still holds correctly for a 3-4 player room. Called after any
   * elimination (this client's own, or one learned via the 'hordePlayerEliminated' broadcast) -
   * every client runs this same check against the same self-reported/relayed set, so they all
   * converge on ending the match at the same moment without host adjudication, same pattern as
   * every other win/loss condition in this protocol. */
  private checkHordeAllEliminated(): void {
    if (!this.multiplayer || this.multiplayer.gameMode !== 'gooseHorde') return;
    const connectedCount = this.multiplayer.opponents.size + 1;
    if (isHordeAllEliminated(this.multiplayer.hordeEliminatedSlots.size, connectedCount)) {
      // 'hordeWipe', not 'killLimit' - this mode has no kill limit at all, and mislabeling the
      // reason breaks any reason-specific copy (match-end title, rematch eligibility). Confirmed
      // bug, fixed in the 2026-07-10 review.
      this.endMultiplayerMatch(false, 'hordeWipe');
    }
  }

  /** Ends a multiplayer match, either because the win condition was reached (checked in
   * updateMultiplayer - every client decides independently off its own local scoreboard, kept in
   * sync purely by relaying playerDied messages, so no host adjudication is needed) or because the
   * host disconnected (wired to PeerConnection's onPeerDisconnected in create() - a guest has no
   * path to any other guest without the host relaying, so losing the host is unrecoverable for it).
   * Freezes simulation via multiplayerMatchState.hasEnded (see the top of update()) and hands off
   * to App, which owns MatchEndScreen and any rematch - Game itself never recreates or disposes
   * itself. */
  private endMultiplayerMatch(won: boolean, reason: MultiplayerMatchEndResult['reason']): void {
    if (this.multiplayerMatchState.hasEnded || !this.multiplayer) return;
    this.multiplayerMatchState.markEnded();
    this.pauseMenu.setVisible(false);
    this.settingsPanel.hide();
    this.loadoutScreen?.hide();
    this.deathScreen.hide();
    this.input.releasePointerLock();
    const ownSlot = this.multiplayer.session.ownSlot;
    const placements = this.multiplayerMatchState.buildPlacements(this.multiplayer.usernames, ownSlot);
    // Wave reached for the co-op mode (no scoreboard at all), this client's own kill count for
    // every other mode - see sendMatchTelemetry's own comment on the payload's minimal shape.
    const waveOrKills = this.multiplayer.gameMode === 'gooseHorde'
      ? this.hordeGooseManager?.currentWave ?? 0
      : this.multiplayerMatchState.scoreboard.get(ownSlot) ?? 0;
    const durationMs = performance.now() - this.matchStartedAt;
    // Roster size = this client plus whoever is still connected at match end.
    let renderStalls = this.departedRenderStalls;
    for (const opponent of this.multiplayer.opponents.values()) renderStalls += opponent.remotePlayer.renderStalls;
    const extras = buildMultiplayerTelemetryExtras(this.matchTelemetry.summary(durationMs), this.multiplayer.opponents.size + 1, this.multiplayer.session.joinMs, this.multiplayer.session.connection.kind, renderStallsPerMinute(renderStalls, durationMs));
    this.sendMatchTelemetry(this.multiplayer.gameMode, waveOrKills, durationMs, extras);
    this.onMultiplayerMatchEnd?.({
      reason,
      won,
      placements,
      killLimit: this.multiplayer.killLimit,
      gooseDifficulty: this.multiplayer.gooseDifficulty,
      gameMode: this.multiplayer.gameMode,
      weather: this.multiplayer.weather,
      map: this.multiplayer.map,
      role: this.multiplayer.session.role,
      connection: this.multiplayer.session.connection,
    });
  }

  private readonly render = (alpha: number): void => {
    const now = performance.now();
    const frameMs = now - this.lastRenderTime;
    this.fpsMeter.recordFrame(frameMs);
    this.perfLogger.recordFrame(frameMs);
    this.lastRenderTime = now;
    this.perfOverlay.update(this.fpsMeter.getStats(), this.entityManager.count);

    // Loop's fixed-timestep accumulator already computed this fractional tick progress, but it
    // went unused. Scoped to just the camera (and anything parented to it, i.e. the weapon view
    // models) as the highest-value, lowest-risk slice - it's what the player is actually looking
    // through, and unlike interpolating every enemy/target mesh, it needs no new per-entity
    // prev/current bookkeeping or e2e position-reporting changes.
    this.player.interpolateCamera(alpha);
    this.grenades?.applyCameraShake(this.renderer.camera, now / 1000);
    // The ears are where the eyes are: every positioned sound is heard from the camera.
    this.sound.setListener(poseFromQuaternion(
      this.renderer.camera.getWorldPosition(this.listenerPosition), this.renderer.camera.getWorldQuaternion(this.listenerQuaternion)));
    this.renderer.camera.getWorldDirection(this.hudForward);
    const heading = bearingDeg(this.hudForward.x, this.hudForward.z);
    // Test-only: with the clock held (holdTime) the per-frame effects advance by stepTime alone,
    // so a frame capture photographs an explosion at exact moments.
    const hudDt = this.debugClockHeld ? this.debugClockStep : Math.max(0, frameMs / 1000);
    this.debugClockStep = 0;
    this.hud.compass.setSunDirection(this.renderer.currentLook.sunDirection);
    this.hud.update(hudDt, -heading * Math.PI / 180);
    this.damageArcs.update(hudDt, heading);
    this.worldMarkers?.update(this.renderer.camera);
    this.grenadeEffects?.update(hudDt, this.weaponManager);
    if (this.facility) {
      this.updateFacilityLight(hudDt);
    } else {
      this.updateSunFollow();
      this.updateUndergroundLight(hudDt);
    }
    this.updateTorches();
    this.updateLaser();
    const renderStart = this.perfLogger.mark();
    this.renderer.render();
    this.grenadeEffects?.afterRender(this.renderer.webgl.domElement);
    this.perfLogger.endSection('render', renderStart);
    this.perfLogger.maybeEmit(this.perfContext);
  };

  /** Only evaluated once a second, when the perf logger actually emits a row. Read right after
   * renderer.render(), so three's per-frame info counters describe the frame just drawn. */
  private readonly perfContext = (): PerfContext => {
    const info = this.renderer.webgl.info.render;
    return { states: this.entityManager.getLiveEntityStates(), drawCalls: info.calls, triangles: info.triangles };
  };

  /** F3 toggles the perf overlay and F4 toggles printing the once-a-second perf log to the console -
   * dev tools, not rebindable gameplay actions, so they deliberately bypass the Action/InputManager
   * system entirely (same reasoning as openPauseMenu's raw pointer-lock call in the e2e helpers -
   * some things aren't player controls). */
  private readonly onDebugKeyDown = (event: KeyboardEvent): void => {
    if (event.code === 'F3') this.perfOverlay.toggle();
    else if (event.code === 'F4') this.perfLogger.toggleConsole();
  };
}
