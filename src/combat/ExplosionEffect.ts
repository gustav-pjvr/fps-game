import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { FragExplosion } from './grenades/FragExplosion.ts';
import type { GrenadeSurface } from './grenades/GrenadeSystem.ts';
import { FRAG_LIGHT_INTENSITY, FRAG_LIGHT_RANGE, FRAG_LIGHT_SECONDS } from './grenades/grenadeTuning.ts';
import { castRaySkippingCuts } from '../world/underground.ts';

/** A blast of this radius looks exactly like a frag; others are scaled by explosionScale. */
const REFERENCE_RADIUS = 7;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.45;
/** How far below the blast the ground may be and still take the dirt, dust and scorch. */
const GROUND_REACH = 2.5;
const LIGHT_COLOR = 0xffa850;
const LIGHT_LIFT = 0.6;

/** Feathers: a fixed pool shared by every blast (a burst past it reuses the oldest). */
export const MAX_FEATHERS = 72;
const FEATHERS_PER_BLAST = 18;
const FEATHER_LENGTH = 0.16;
const FEATHER_WIDTH = 0.055;
/** Air drag on a feather (per second): the blast throws it, the air stops it within a second. */
const FEATHER_DRAG = 2.2;
const FEATHER_GRAVITY = 9.8;
/** A feather falls no faster than this (m/s) and swings this far side to side as it does. */
const FEATHER_FALL = 0.7;
const FEATHER_SWAY = 0.6;
const FEATHER_COLORS = [0xf2efe8, 0xd9d5cc, 0x8a8580, 0x5d5955];

interface Feather {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly rotation: THREE.Euler;
  readonly spin: THREE.Vector3;
  age: number;
  life: number;
  phase: number;
  floor: number;
}

/** How big a blast of `radius` metres draws, as a multiple of a frag: grows with the square root of
 * the radius, so a huge blast reads as bigger without filling the screen. */
export function explosionScale(radius: number): number {
  const scale = Math.sqrt(Math.max(0, radius) / REFERENCE_RADIUS);
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export interface ExplosionEffectOptions {
  /** For finding the ground under a blast (fixed colliders only). */
  readonly world?: RAPIER.World;
  /** The terrain height under a point, where there is terrain (not on the Facility). */
  readonly floor?: (x: number, y: number, z: number) => number;
}

/**
 * Goose blasts (every goose, the Goose Launcher and Goose Toss, a Horde goose, Second Wind): the
 * frag's explosion (FragExplosion: flash, fireball, smoke column, dirt, dust ring, sparks, debris and
 * a scorch) sized to the blast's radius, lit by one blast light, plus a burst of feathers that
 * flutter down for a few seconds.
 *
 * Everything is made at match start and stays in the scene, so a blast never compiles a shader or
 * changes the scene's light count. It used to add a PointLight per blast and remove it again,
 * and each change of the light count recompiled every lit material in the scene: the game froze
 * for seconds on a goose's first blast, and again for each new number of blasts at once.
 */
export class ExplosionEffect {
  private readonly frag: FragExplosion;
  /** The match's one blast light, also handed to GrenadeSystem so the two share it. */
  readonly light: THREE.PointLight;
  private lightPeak = 0;
  private lightSeconds = FRAG_LIGHT_SECONDS;
  private lightTime = 0;
  private readonly feathers: Feather[] = Array.from({ length: MAX_FEATHERS }, () => ({
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    rotation: new THREE.Euler(),
    spin: new THREE.Vector3(),
    age: 1,
    life: 0,
    phase: 0,
    floor: -Infinity,
  }));
  private nextFeather = 0;
  private readonly featherMesh: THREE.InstancedMesh;
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly scaleVector = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.Object3D,
    private readonly options: ExplosionEffectOptions = {},
  ) {
    this.frag = new FragExplosion(scene);
    // Dark until a blast: in the scene from the first frame, so the light count never changes.
    this.light = new THREE.PointLight(LIGHT_COLOR, 0, FRAG_LIGHT_RANGE, 2);
    this.light.name = 'goose-blast-light';
    scene.add(this.light);

    const featherGeometry = new THREE.PlaneGeometry(FEATHER_WIDTH, FEATHER_LENGTH);
    this.featherMesh = new THREE.InstancedMesh(
      featherGeometry,
      new THREE.MeshStandardMaterial({ name: 'goose-feathers', color: 0xffffff, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
      MAX_FEATHERS,
    );
    this.featherMesh.name = 'goose-feathers';
    this.featherMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.featherMesh.setColorAt(0, this.color.setHex(FEATHER_COLORS[0]!));
    this.featherMesh.count = 0;
    // An empty draw from the first frame: compiled at match start, never culled by a stale bound.
    this.featherMesh.frustumCulled = false;
    scene.add(this.featherMesh);
  }

  /** A blast of `radius` metres at `position`. `feathers`: false for a blast with no goose in it. */
  spawn(position: THREE.Vector3, radius: number, feathers = true): void {
    const scale = explosionScale(radius);
    const surface = this.findGround(position);
    this.frag.spawn(position, surface, scale);

    if (surface) {
      this.light.position.set(surface.point.x, surface.point.y, surface.point.z)
        .addScaledVector(this.scaleVector.set(surface.normal.x, surface.normal.y, surface.normal.z), LIGHT_LIFT * scale);
    } else {
      this.light.position.copy(position);
    }
    // Grenades share the light (a flash leaves it white): set its colour every time.
    this.light.color.setHex(LIGHT_COLOR);
    this.lightPeak = FRAG_LIGHT_INTENSITY * scale * scale;
    this.lightSeconds = FRAG_LIGHT_SECONDS * scale;
    this.lightTime = this.lightSeconds;
    this.light.distance = FRAG_LIGHT_RANGE * scale;
    this.light.intensity = this.lightPeak;

    if (feathers) this.spawnFeathers(position, surface ? surface.point.y : -Infinity, scale);
  }

  update(dt: number): void {
    const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
    this.frag.update(step, this.camera);
    if (this.lightTime > 0) {
      this.lightTime = Math.max(0, this.lightTime - step);
      const left = this.lightTime / this.lightSeconds;
      this.light.intensity = this.lightPeak * left * left;
    }
    this.updateFeathers(step);
  }

  /** Live counts, for tests. */
  get activeCounts(): { feathers: number; lightOn: boolean } {
    return { feathers: this.featherMesh.count, lightOn: this.light.intensity > 0 };
  }

  /** Ends every blast, feather and scorch at once (a single-player Restart). */
  clear(): void {
    this.frag.clear();
    this.lightTime = 0;
    this.light.intensity = 0;
    for (const feather of this.feathers) feather.age = feather.life;
    this.updateFeathers(0);
  }

  dispose(): void {
    this.frag.dispose();
    this.scene.remove(this.light, this.featherMesh);
    this.featherMesh.geometry.dispose();
    (this.featherMesh.material as THREE.Material).dispose();
    this.featherMesh.dispose();
  }

  /** The fixed surface just under the blast (or the terrain there), else null: it went off in the air. */
  private findGround(position: THREE.Vector3): GrenadeSurface | null {
    const { world, floor } = this.options;
    if (world) {
      const origin = { x: position.x, y: position.y + 0.3, z: position.z };
      const hit = castRaySkippingCuts(world, new RAPIER.Ray(origin, { x: 0, y: -1, z: 0 }), GROUND_REACH + 0.3, false,
        RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
      if (hit) {
        const n = hit.normal;
        const length = Math.hypot(n.x, n.y, n.z);
        if (length > 0.5) {
          return { point: { x: origin.x, y: origin.y - hit.timeOfImpact, z: origin.z }, normal: { x: n.x / length, y: n.y / length, z: n.z / length } };
        }
      }
    }
    if (floor) {
      const height = floor(position.x, position.y, position.z);
      if (Number.isFinite(height) && position.y - height <= GROUND_REACH && position.y - height >= -0.5) {
        return { point: { x: position.x, y: height, z: position.z }, normal: { x: 0, y: 1, z: 0 } };
      }
    }
    return null;
  }

  private spawnFeathers(position: THREE.Vector3, floorY: number, scale: number): void {
    for (let i = 0; i < FEATHERS_PER_BLAST; i++) {
      const feather = this.feathers[this.nextFeather]!;
      const index = this.nextFeather;
      this.nextFeather = (this.nextFeather + 1) % MAX_FEATHERS;
      const angle = Math.random() * Math.PI * 2;
      const out = (2 + Math.random() * 5) * scale;
      feather.position.set(position.x, position.y + 0.3, position.z);
      feather.velocity.set(Math.cos(angle) * out, (5 + Math.random() * 7) * scale, Math.sin(angle) * out);
      feather.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      feather.spin.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
      feather.age = 0;
      feather.life = 6 + Math.random() * 3;
      feather.phase = Math.random() * Math.PI * 2;
      feather.floor = floorY;
      this.featherMesh.setColorAt(index, this.color.setHex(FEATHER_COLORS[i % FEATHER_COLORS.length]!));
    }
    if (this.featherMesh.instanceColor) this.featherMesh.instanceColor.needsUpdate = true;
  }

  /** Thrown out by the blast, slowed hard by the air, then a slow swinging fall to the ground,
   * where they lie until they fade. Dead feathers are drawn at zero size, so the live count is the
   * highest live index plus one. */
  private updateFeathers(step: number): void {
    let drawn = 0;
    for (let i = 0; i < this.feathers.length; i++) {
      const feather = this.feathers[i]!;
      if (feather.age >= feather.life) {
        if (i < this.featherMesh.count) this.featherMesh.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
        continue;
      }
      feather.age += step;
      const grounded = feather.position.y <= feather.floor + 0.02;
      if (!grounded) {
        feather.velocity.multiplyScalar(Math.exp(-FEATHER_DRAG * step));
        feather.velocity.y = Math.max(feather.velocity.y - FEATHER_GRAVITY * step, -FEATHER_FALL);
        const sway = Math.sin(feather.age * 3.1 + feather.phase) * FEATHER_SWAY;
        feather.position.addScaledVector(feather.velocity, step);
        feather.position.x += Math.cos(feather.phase) * sway * step;
        feather.position.z += Math.sin(feather.phase) * sway * step;
        feather.rotation.x += feather.spin.x * step;
        feather.rotation.y += feather.spin.y * step;
        feather.rotation.z += feather.spin.z * step;
        if (feather.position.y < feather.floor + 0.02) {
          feather.position.y = feather.floor + 0.02;
          // Lies flat where it landed.
          feather.rotation.set(-Math.PI / 2, 0, feather.rotation.z);
        }
      }
      const fade = 1 - THREE.MathUtils.smoothstep(feather.age, feather.life - 0.8, feather.life);
      this.scaleVector.setScalar(Math.max(0.0001, fade));
      this.matrix.compose(feather.position, this.quaternion.setFromEuler(feather.rotation), this.scaleVector);
      this.featherMesh.setMatrixAt(i, this.matrix);
      drawn = i + 1;
    }
    this.featherMesh.count = drawn;
    this.featherMesh.instanceMatrix.needsUpdate = true;
  }
}
