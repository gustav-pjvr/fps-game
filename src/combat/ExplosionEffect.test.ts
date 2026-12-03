import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ExplosionEffect, explosionScale, MAX_FEATHERS } from './ExplosionEffect.ts';

function setup(floor = 0): { scene: THREE.Scene; effect: ExplosionEffect } {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 1.6, 10);
  camera.updateMatrixWorld();
  return { scene, effect: new ExplosionEffect(scene, camera, { floor: () => floor }) };
}

const lights = (scene: THREE.Scene): number => {
  let count = 0;
  scene.traverse((object) => {
    if (object instanceof THREE.Light) count++;
  });
  return count;
};

describe('ExplosionEffect', () => {
  // The freeze: a light added per blast changed the light count and recompiled every lit material.
  it('never adds or removes a light or an object, however many blasts go off at once', () => {
    const { scene, effect } = setup();
    const children = scene.children.length;
    const lightCount = lights(scene);
    expect(lightCount).toBe(1);
    for (let i = 0; i < 6; i++) effect.spawn(new THREE.Vector3(i * 3, 0.4, 0), 7);
    for (let t = 0; t < 8; t += 1 / 30) {
      effect.update(1 / 30);
      expect(scene.children.length).toBe(children);
      expect(lights(scene)).toBe(lightCount);
    }
  });

  it('flashes the blast light and lets it die out within half a second', () => {
    const { effect } = setup();
    effect.spawn(new THREE.Vector3(0, 0.4, 0), 7);
    expect(effect.activeCounts.lightOn).toBe(true);
    for (let t = 0; t < 0.5; t += 1 / 60) effect.update(1 / 60);
    expect(effect.activeCounts.lightOn).toBe(false);
  });

  it('throws feathers that fall slowly, land on the ground and fade', () => {
    const { scene, effect } = setup(0);
    effect.spawn(new THREE.Vector3(0, 0.4, 0), 7);
    effect.update(1 / 60);
    expect(effect.activeCounts.feathers).toBeGreaterThan(10);
    const mesh = scene.getObjectByName('goose-feathers') as THREE.InstancedMesh;
    const matrix = new THREE.Matrix4();
    const at = new THREE.Vector3();
    // Still drifting after two seconds (a stone would be down in well under one).
    for (let t = 0; t < 2; t += 1 / 30) effect.update(1 / 30);
    let airborne = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      at.setFromMatrixPosition(matrix);
      if (at.y > 0.3) airborne++;
      expect(at.y).toBeGreaterThanOrEqual(0);
    }
    expect(airborne).toBeGreaterThan(0);
    for (let t = 0; t < 8; t += 1 / 30) effect.update(1 / 30);
    expect(effect.activeCounts.feathers).toBe(0);
  });

  it('keeps the feathers to a fixed pool', () => {
    const { effect } = setup();
    for (let i = 0; i < 20; i++) effect.spawn(new THREE.Vector3(0, 0.4, 0), 7);
    effect.update(1 / 60);
    expect(effect.activeCounts.feathers).toBeLessThanOrEqual(MAX_FEATHERS);
  });

  it('clears every blast, light and feather at once for a Restart', () => {
    const { effect } = setup();
    effect.spawn(new THREE.Vector3(0, 0.4, 0), 7);
    effect.update(1 / 60);
    effect.clear();
    expect(effect.activeCounts).toEqual({ feathers: 0, lightOn: false });
  });

  it('lights a blast orange even after a grenade turned the shared light white', () => {
    const { effect } = setup();
    effect.light.color.setHex(0xf4f6ff);
    effect.spawn(new THREE.Vector3(0, 0.4, 0), 7);
    expect(effect.light.color.getHex()).toBe(0xffa850);
  });

  it('can leave the feathers out', () => {
    const { effect } = setup();
    effect.spawn(new THREE.Vector3(0, 0.4, 0), 7, false);
    effect.update(1 / 60);
    expect(effect.activeCounts.feathers).toBe(0);
  });
});

describe('explosionScale', () => {
  it('is a frag at 7 m, grows with the radius and stays within bounds', () => {
    expect(explosionScale(7)).toBeCloseTo(1);
    expect(explosionScale(9)).toBeGreaterThan(explosionScale(7));
    expect(explosionScale(4)).toBeGreaterThanOrEqual(0.75);
    expect(explosionScale(13)).toBeLessThanOrEqual(1.45);
    expect(explosionScale(100)).toBe(1.45);
    expect(explosionScale(0)).toBe(0.75);
  });
});
