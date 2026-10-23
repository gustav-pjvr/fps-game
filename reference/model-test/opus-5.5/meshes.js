'use strict';
// Procedural mesh primitives. All return a MeshBuilder so parts can be merged.
// Tangent convention: T points along +u, and texture v increases along -cross(N, T).

const Mesh = {
  // A subdivided flat rectangle. `center` is the face centre, N its normal, T its tangent.
  // w along T, h along vDir = -cross(N, T). uvScale = world units per texture repeat.
  face(mb, center, N, T, w, h, nu, nv, layer, uvScale, emis, uvOff) {
    const vDir = V3.scale(V3.cross(N, T), -1);
    const start = V3.add(center, V3.add(V3.scale(T, -w / 2), V3.scale(vDir, -h / 2)));
    const base = mb.n;
    const u0 = uvOff ? uvOff[0] : 0, v0 = uvOff ? uvOff[1] : 0;
    const su = Array.isArray(uvScale) ? uvScale[0] : uvScale, sv = Array.isArray(uvScale) ? uvScale[1] : uvScale;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = V3.add(start, V3.add(V3.scale(T, (w * i) / nu), V3.scale(vDir, (h * j) / nv)));
        mb.vert(p, N, T, u0 + (w * i) / nu / su, v0 + (h * j) / nv / sv, layer, emis);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i;
        mb.quad(a, a + 1, a + nu + 2, a + nu + 1);
      }
    }
    return mb;
  },

  // Axis-aligned box centred at the origin. faces: optional set like {py:false} to skip faces.
  box(sx, sy, sz, layer, uvScale = 1, opts = {}) {
    const mb = opts.mb || new MeshBuilder();
    const div = opts.div || 1;
    const emis = opts.emis;
    const c = opts.center || [0, 0, 0];
    const F = [
      ['px', [1, 0, 0], [0, 0, -1], sz, sy, sx / 2],
      ['nx', [-1, 0, 0], [0, 0, 1], sz, sy, sx / 2],
      ['pz', [0, 0, 1], [1, 0, 0], sx, sy, sz / 2],
      ['nz', [0, 0, -1], [-1, 0, 0], sx, sy, sz / 2],
      ['py', [0, 1, 0], [1, 0, 0], sx, sz, sy / 2],
      ['ny', [0, -1, 0], [1, 0, 0], sx, sz, sy / 2],
    ];
    for (const [key, N, T, w, h, d] of F) {
      if (opts.skip && opts.skip[key]) continue;
      const nu = Math.max(1, Math.round(w * div)), nv = Math.max(1, Math.round(h * div));
      const us = opts.fitUV ? Math.max(w, h) : uvScale;
      Mesh.face(mb, V3.add(c, V3.scale(N, d)), N, T, w, h, nu, nv, layer, us, emis);
    }
    return mb;
  },

  // Cylinder along +Y from y0 to y1.
  cylinder(r, y0, y1, seg, layer, opts = {}) {
    const mb = opts.mb || new MeshBuilder();
    const emis = opts.emis;
    const uRep = opts.uRep || Math.max(1, Math.round((2 * Math.PI * r) / 1.5));
    const vScale = opts.vScale || 2;
    const rows = opts.rows || 1;
    const base = mb.n;
    for (let j = 0; j <= rows; j++) {
      const y = lerp(y1, y0, j / rows);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const N = [Math.cos(a), 0, Math.sin(a)];
        // Tangent chosen so that -cross(N,T) points down (v grows downwards).
        const T = [Math.sin(a), 0, -Math.cos(a)];
        mb.vert([N[0] * r, y, N[2] * r], N, T, (1 - i / seg) * uRep, (y1 - y) / vScale, layer, emis);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < seg; i++) {
        const a = base + j * (seg + 1) + i;
        mb.quad(a, a + 1, a + seg + 2, a + seg + 1);
      }
    }
    if (opts.caps !== false) {
      for (const [y, ny] of [[y1, 1], [y0, -1]]) {
        if (opts.capTop === false && ny > 0) continue;
        if (opts.capBottom === false && ny < 0) continue;
        const ci = mb.vert([0, y, 0], [0, ny, 0], [1, 0, 0], 0.5, 0.5, layer, emis);
        const ring = [];
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          ring.push(mb.vert([Math.cos(a) * r, y, Math.sin(a) * r], [0, ny, 0], [1, 0, 0],
            0.5 + Math.cos(a) * 0.5, 0.5 - ny * Math.sin(a) * 0.5, layer, emis));
        }
        for (let i = 0; i < seg; i++) mb.tri(ci, ring[i], ring[i + 1]);
      }
    }
    return mb;
  },

  sphere(r, seg, rings, layer, opts = {}) {
    const mb = opts.mb || new MeshBuilder();
    const base = mb.n;
    const sy = opts.sy || 1;
    for (let j = 0; j <= rings; j++) {
      const th = (j / rings) * Math.PI;
      for (let i = 0; i <= seg; i++) {
        const ph = (i / seg) * Math.PI * 2;
        const N = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
        const T = [Math.sin(ph), 0, -Math.cos(ph)];
        mb.vert([N[0] * r, N[1] * r * sy, N[2] * r], V3.norm([N[0], N[1] / sy, N[2]]), T, (1 - i / seg) * 2, j / rings, layer, opts.emis);
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < seg; i++) {
        const a = base + j * (seg + 1) + i;
        if (j > 0) mb.tri(a, a + 1, a + seg + 2);
        if (j < rings - 1) mb.tri(a, a + seg + 2, a + seg + 1);
      }
    }
    return mb;
  },

  // Torus in the XZ plane.
  torus(R, r, seg, sides, layer, opts = {}) {
    const mb = opts.mb || new MeshBuilder();
    const base = mb.n;
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * Math.PI * 2;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const N = [ca * cb, sb, sa * cb];
        const p = [ca * (R + r * cb), r * sb, sa * (R + r * cb)];
        mb.vert(p, N, [sa, 0, -ca], (1 - i / seg) * 6, j / sides, layer, opts.emis);
      }
    }
    for (let j = 0; j < sides; j++) {
      for (let i = 0; i < seg; i++) {
        const a = base + j * (seg + 1) + i;
        mb.quad(a, a + 1, a + seg + 2, a + seg + 1);
      }
    }
    return mb;
  },

  // Cylinder between two arbitrary points (used for pipes and legs).
  tube(p0, p1, r, seg, layer, opts = {}) {
    const d = V3.sub(p1, p0);
    const L = V3.len(d);
    const yAxis = V3.scale(d, 1 / L);
    const helper = Math.abs(yAxis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const xAxis = V3.norm(V3.cross(helper, yAxis));
    const zAxis = V3.cross(xAxis, yAxis);
    const m = new Float32Array([
      xAxis[0], xAxis[1], xAxis[2], 0,
      yAxis[0], yAxis[1], yAxis[2], 0,
      zAxis[0], zAxis[1], zAxis[2], 0,
      p0[0], p0[1], p0[2], 1,
    ]);
    const cyl = Mesh.cylinder(r, 0, L, seg, layer, { caps: opts.caps, emis: opts.emis, uRep: 1, vScale: opts.vScale || 1.5 });
    const mb = opts.mb || new MeshBuilder();
    return mb.append(cyl, m);
  },
};
