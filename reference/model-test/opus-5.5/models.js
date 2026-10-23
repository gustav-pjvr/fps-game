'use strict';
// Meshes for dynamic objects: enemies, doors, consoles, pickups, the weapon, effects.

const Models = {
  build(gl) {
    const M = {};
    const B = (mb) => mb.build(gl);
    const at = (x, y, z, ry = 0, rx = 0, rz = 0) => M4.trs(x, y, z, ry, rx, rz);

    // ---- Sentry drone ----
    {
      const body = new MeshBuilder();
      body.append(Mesh.sphere(0.34, 20, 14, MAT.ENEMY, { sy: 0.85 }));
      // armour plates / fins
      for (const s of [-1, 1]) {
        body.append(Mesh.box(0.08, 0.3, 0.42, MAT.ENEMY, 0.5), at(s * 0.36, 0, 0.02, 0, 0, s * 0.15));
        body.append(Mesh.box(0.22, 0.04, 0.3, MAT.GUN, 0.5), at(s * 0.47, -0.05, 0.05, 0, 0, s * -0.25));
        // twin emitters under the chin
        body.append(Mesh.tube([s * 0.12, -0.2, -0.1], [s * 0.12, -0.2, -0.42], 0.035, 8, MAT.GUN));
      }
      body.append(Mesh.box(0.24, 0.1, 0.12, MAT.GUN, 0.5), at(0, 0.24, 0.1));
      body.append(Mesh.tube([0, 0.28, 0.12], [0, 0.55, 0.2], 0.012, 6, MAT.PIPE)); // antenna
      // eye socket ring
      body.append(Mesh.torus(0.13, 0.03, 20, 6, MAT.GUN), M4.mul(at(0, 0.02, -0.29), M4.rotX(Math.PI / 2)));
      M.droneBody = B(body);
      M.droneRing = B(Mesh.torus(0.52, 0.035, 36, 6, MAT.PIPE));
      M.droneEye = B(Mesh.sphere(0.1, 14, 10, MAT.GLOW));
      const thr = new MeshBuilder();
      for (const s of [-1, 1]) thr.append(Mesh.sphere(0.05, 8, 6, MAT.GLOW), at(s * 0.12, -0.2, -0.43));
      thr.append(Mesh.cylinder(0.08, -0.33, -0.27, 12, MAT.GLOW, {}));
      M.droneGlow = B(thr);
    }

    // ---- Stalker (crawler) ----
    {
      const body = new MeshBuilder();
      body.append(Mesh.sphere(0.36, 18, 12, MAT.ENEMY, { sy: 0.6 }), at(0, 0, 0.25)); // abdomen
      body.append(Mesh.sphere(0.25, 16, 10, MAT.ENEMY, { sy: 0.75 }), at(0, 0.04, -0.18)); // thorax
      body.append(Mesh.sphere(0.17, 14, 10, MAT.ENEMY, { sy: 0.8 }), at(0, 0.06, -0.45)); // head
      // spines
      for (let k = 0; k < 5; k++) {
        const z = 0.45 - k * 0.15;
        body.append(Mesh.tube([0, 0.15, z], [0, 0.38 - k * 0.03, z + 0.12], 0.025, 6, MAT.GUN));
      }
      // mandibles
      for (const s of [-1, 1]) body.append(Mesh.tube([s * 0.08, 0.0, -0.56], [s * 0.04, -0.12, -0.7], 0.022, 6, MAT.GUN));
      M.stalkerBody = B(body);
      const eyes = new MeshBuilder();
      for (const s of [-1, 1]) {
        eyes.append(Mesh.sphere(0.04, 8, 6, MAT.GLOW), at(s * 0.07, 0.11, -0.58));
        eyes.append(Mesh.sphere(0.028, 8, 6, MAT.GLOW), at(s * 0.12, 0.06, -0.55));
      }
      M.stalkerEyes = B(eyes);
      // A leg segment: tube from the origin along +X, length 1 (scaled at draw time).
      M.legSeg = B(Mesh.tube([0, 0, 0], [1, 0, 0], 0.035, 6, MAT.ENEMY));
      M.legTip = B(Mesh.tube([0, 0, 0], [1, 0, 0], 0.022, 6, MAT.GUN));
    }

    // ---- Door half (1 m wide, 2.8 m tall, 0.2 m thick); origin at its centre ----
    M.doorHalf = B(Mesh.box(1.0, 2.8, 0.2, MAT.DOOR, [1, 2.8]));

    // ---- Console ----
    {
      const c = new MeshBuilder();
      c.append(Mesh.box(1.3, 0.9, 0.7, MAT.MACHINE, 1, { fitUV: true, div: 2 }), at(0, 0.45, 0.05));
      c.append(Mesh.box(1.4, 0.1, 0.8, MAT.TRIM, 1, { fitUV: true }), at(0, 0.95, 0.05));
      c.append(Mesh.box(1.2, 0.08, 0.6, MAT.GUN, 1, { fitUV: true }), M4.mul(at(0, 1.05, 0.05), M4.rotX(-0.35)));
      c.append(Mesh.box(1.3, 1.1, 0.25, MAT.MACHINE, 1, { fitUV: true }), at(0, 1.55, 0.32));
      for (const s of [-1, 1]) c.append(Mesh.tube([s * 0.5, 0.95, 0.3], [s * 0.5, 2.6, 0.45], 0.05, 8, MAT.PIPE));
      M.consoleBase = B(c);
      const scr = new MeshBuilder();
      Mesh.face(scr, [0, 1.6, 0.19], [0, 0, -1], [-1, 0, 0], 1.1, 0.8, 1, 1, MAT.GLOW, 1);
      // keyboard glow strip
      scr.append(Mesh.box(0.9, 0.02, 0.06, MAT.GLOW, 1), M4.mul(at(0, 1.1, -0.05), M4.rotX(-0.35)));
      M.consoleScreen = B(scr);
      M.holo = B(Mesh.torus(0.25, 0.015, 24, 4, MAT.GLOW));
    }

    // ---- Pickups ----
    {
      const h = new MeshBuilder();
      h.append(Mesh.box(0.5, 0.32, 0.36, MAT.WHITE, 0.5));
      h.append(Mesh.box(0.52, 0.06, 0.38, MAT.TRIM, 0.5), at(0, 0.0, 0));
      h.append(Mesh.box(0.2, 0.06, 0.04, MAT.GUN, 0.5), at(0, 0.19, 0));
      M.healthBox = B(h);
      const cross = new MeshBuilder();
      for (const s of [-1, 1]) {
        cross.append(Mesh.box(0.2, 0.06, 0.01, MAT.GLOW, 0.5), at(0, 0.06, s * 0.185));
        cross.append(Mesh.box(0.06, 0.2, 0.01, MAT.GLOW, 0.5), at(0, 0.06, s * 0.185));
      }
      M.healthCross = B(cross);
      const a = new MeshBuilder();
      a.append(Mesh.cylinder(0.13, -0.25, -0.18, 16, MAT.GUN, {}));
      a.append(Mesh.cylinder(0.13, 0.18, 0.25, 16, MAT.GUN, {}));
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        a.append(Mesh.tube([Math.cos(ang) * 0.12, -0.18, Math.sin(ang) * 0.12], [Math.cos(ang) * 0.12, 0.18, Math.sin(ang) * 0.12], 0.02, 6, MAT.PIPE));
      }
      M.ammoCell = B(a);
      M.ammoCore = B(Mesh.cylinder(0.08, -0.18, 0.18, 14, MAT.GLOW, {}));
    }

    // ---- Lift ring, reactor core, beacon ----
    M.liftRing = B(Mesh.torus(1.6, 0.05, 48, 6, MAT.GLOW));
    M.liftPad = B(Mesh.face(new MeshBuilder(), [0, 0.085, 0], [0, 1, 0], [1, 0, 0], 3.4, 3.4, 1, 1, MAT.LIFT, 3.4));
    M.reactorCore = B(Mesh.cylinder(0.85, 0, 1, 32, MAT.GLOW, { caps: false, rows: 4 }));
    M.reactorBand = B(Mesh.torus(0.95, 0.04, 32, 6, MAT.GLOW));

    // ---- Debris chunk ----
    M.debris = B(Mesh.box(1, 1, 1, MAT.ENEMY, 0.5));

    // ---- Light shaft cone (unit height, top radius 0.3, bottom 1) ----
    {
      const mb = new MeshBuilder();
      const seg = 24;
      for (let j = 0; j <= 1; j++) {
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          const r = j === 0 ? 0.3 : 1;
          const N = V3.norm([Math.cos(a), 0.35, Math.sin(a)]);
          mb.vert([Math.cos(a) * r, -j, Math.sin(a) * r], N, [1, 0, 0], i / seg, j, MAT.WHITE);
        }
      }
      for (let i = 0; i < seg; i++) mb.quad(i, i + 1, i + seg + 2, i + seg + 1);
      M.shaft = B(mb);
    }

    // ---- Weapon viewmodel (camera space: -Z forward, +X right, +Y up) ----
    {
      const g = new MeshBuilder();
      g.append(Mesh.box(0.085, 0.11, 0.42, MAT.GUN, 0.3));
      g.append(Mesh.box(0.07, 0.075, 0.28, MAT.GUN, 0.3), at(0, 0.015, -0.33));
      for (let k = 0; k < 4; k++) g.append(Mesh.box(0.075, 0.012, 0.03, MAT.PIPE, 0.3), at(0, 0.055, -0.24 - k * 0.055));
      g.append(Mesh.tube([0, 0.0, -0.46], [0, 0.0, -0.62], 0.019, 12, MAT.PIPE));
      g.append(Mesh.tube([0, 0.0, -0.6], [0, 0.0, -0.66], 0.027, 12, MAT.GUN));
      g.append(Mesh.box(0.035, 0.045, 0.2, MAT.GUN, 0.3), at(0, 0.085, -0.02));
      g.append(Mesh.box(0.05, 0.05, 0.05, MAT.GUN, 0.3), at(0, 0.1, 0.07));
      g.append(Mesh.box(0.05, 0.05, 0.04, MAT.GUN, 0.3), at(0, 0.1, -0.11));
      g.append(Mesh.box(0.05, 0.13, 0.065, MAT.GUN, 0.3), M4.mul(at(0, -0.1, 0.08), M4.rotX(0.25)));
      g.append(Mesh.box(0.055, 0.09, 0.17, MAT.GUN, 0.3), at(0, -0.01, 0.28));
      g.append(Mesh.box(0.06, 0.12, 0.04, MAT.GUN, 0.3), at(0, -0.04, 0.37));
      g.append(Mesh.box(0.09, 0.03, 0.12, MAT.TRIM, 0.3), at(0, -0.06, -0.3));
      // gloved hands / sleeves
      g.append(Mesh.box(0.08, 0.09, 0.1, MAT.ENEMY, 0.3), M4.mul(at(0.005, -0.13, 0.08), M4.rotX(0.25)));
      g.append(Mesh.box(0.1, 0.1, 0.32, MAT.CONCRETE, 0.4), M4.mul(at(0.04, -0.2, 0.28), M4.rotX(0.5)));
      g.append(Mesh.box(0.09, 0.07, 0.1, MAT.ENEMY, 0.3), at(-0.02, -0.06, -0.33));
      g.append(Mesh.box(0.1, 0.1, 0.4, MAT.CONCRETE, 0.4), M4.mul(at(-0.12, -0.16, -0.12), M4.rotY(-0.6)));
      M.gun = B(g);
      const glow = new MeshBuilder();
      glow.append(Mesh.box(0.012, 0.035, 0.14, MAT.GLOW, 0.3), at(0.044, 0.0, -0.06));
      glow.append(Mesh.box(0.012, 0.035, 0.14, MAT.GLOW, 0.3), at(-0.044, 0.0, -0.06));
      glow.append(Mesh.box(0.06, 0.008, 0.2, MAT.GLOW, 0.3), at(0, 0.054, -0.33));
      M.gunGlow = B(glow);
      M.gunSight = B(Mesh.box(0.012, 0.012, 0.005, MAT.GLOW, 0.3, { center: [0, 0.112, 0.09] }));
      M.gunMag = B(Mesh.box(0.05, 0.12, 0.07, MAT.GUN, 0.3));
    }
    return M;
  },
};
