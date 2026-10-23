'use strict';
// Procedural material textures. Every material is one layer in two TEXTURE_2D_ARRAYs:
//   albedo array: RGB colour (sRGB) + A = emissive mask
//   normal array: RGB tangent-space normal + A = gloss
// Everything is generated from tileable value noise and simple shape painting.

const MAT = {
  FLOOR: 0, WALL: 1, TRIM: 2, CEIL: 3, CONCRETE: 4, CRATE: 5, LAMP: 6, DOOR: 7,
  MACHINE: 8, ENEMY: 9, GUN: 10, LIFT: 11, PIPE: 12, WHITE: 13, GRATE: 14, GLOW: 15,
};
const MAT_COUNT = 16;
const TEX_SIZE = 256;

const Tex = (() => {
  const S = TEX_SIZE;

  // ---- tileable value noise ----
  const PERM = new Uint8Array(512);
  {
    const r = makeRng(1337);
    const p = [];
    for (let i = 0; i < 256; i++) p.push(i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  }
  const hash2 = (x, y, seed) => PERM[(PERM[(x + seed * 17) & 255] + y) & 255] / 255;

  // Value noise at (x, y) with integer lattice period `per` (makes it tile).
  function vnoise(x, y, per, seed) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per;
    const x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  // fbm over the unit square: (fx, fy) in [0,1), base frequency f (integer).
  function fbm(fx, fy, f, oct, seed) {
    let s = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) {
      s += vnoise(fx * f, fy * f, f, seed + o) * amp;
      tot += amp;
      amp *= 0.5;
      f *= 2;
    }
    return s / tot;
  }

  // A material "canvas": per-pixel colour, height, gloss and emissive.
  function makeCanvas() {
    return {
      r: new Float32Array(S * S), g: new Float32Array(S * S), b: new Float32Array(S * S),
      h: new Float32Array(S * S), gl: new Float32Array(S * S), e: new Float32Array(S * S),
    };
  }
  function each(c, fn) {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) fn(x, y, y * S + x, x / S, y / S);
    }
  }
  function setCol(c, i, col) { c.r[i] = col[0]; c.g[i] = col[1]; c.b[i] = col[2]; }
  function mulCol(c, i, k) { c.r[i] *= k; c.g[i] *= k; c.b[i] *= k; }
  function mixCol(c, i, col, t) {
    c.r[i] = lerp(c.r[i], col[0], t); c.g[i] = lerp(c.g[i], col[1], t); c.b[i] = lerp(c.b[i], col[2], t);
  }

  // Bevelled rectangle: returns 0 outside, ramps 0->1 across `bev` pixels at the edges.
  function bevelRect(x, y, x0, y0, x1, y1, bev) {
    if (x < x0 || x > x1 || y < y0 || y > y1) return 0;
    const d = Math.min(x - x0, x1 - x, y - y0, y1 - y);
    return clamp(d / bev, 0, 1);
  }
  function rivet(c, cx, cy, rad) {
    for (let y = -rad - 1; y <= rad + 1; y++) {
      for (let x = -rad - 1; x <= rad + 1; x++) {
        const d = Math.hypot(x, y);
        if (d > rad) continue;
        const px = (cx + x + S) % S, py = (cy + y + S) % S, i = py * S + px;
        c.h[i] += Math.sqrt(1 - (d / rad) * (d / rad)) * 0.6;
        mulCol(c, i, 1.15);
        c.gl[i] = 0.8;
      }
    }
  }
  // Common grime / wear pass.
  function grime(c, seed, amount) {
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 4, 5, seed);
      const k = 1 - amount * smoothstep(0.45, 0.75, n);
      mulCol(c, i, k);
      const spec = fbm(fx, fy, 16, 3, seed + 9);
      mulCol(c, i, 0.92 + spec * 0.16);
    });
  }

  // ---------------- materials ----------------
  const gen = {};

  gen[MAT.FLOOR] = () => {
    // 2x2 heavy steel plates with diamond tread pattern.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const px = x % 128, py = y % 128;
      const plate = bevelRect(px, py, 2, 2, 125, 125, 3);
      // diamond tread
      const dx = ((x + (Math.floor(y / 16) % 2) * 8) % 16) - 8, dy = (y % 16) - 8;
      const dia = Math.max(0, 1 - (Math.abs(dx * 0.9 + dy * 0.45) + Math.abs(dx * 0.2 - dy * 0.5)) / 3.2);
      const n = fbm(fx, fy, 8, 4, 3);
      c.h[i] = plate * 0.6 + dia * 0.35 * plate + n * 0.05;
      const base = 0.2 + n * 0.08;
      setCol(c, i, [base, base * 1.02, base * 1.07]);
      if (dia > 0.1) mulCol(c, i, 1.0 + dia * 0.45);
      if (plate < 1) mulCol(c, i, 0.35 + plate * 0.65);
      c.gl[i] = 0.35 + dia * 0.4;
    });
    for (const [px, py] of [[0, 0], [128, 0], [0, 128], [128, 128]]) {
      rivet(c, px + 8, py + 8, 3); rivet(c, px + 119, py + 8, 3); rivet(c, px + 8, py + 119, 3); rivet(c, px + 119, py + 119, 3);
    }
    grime(c, 11, 0.45);
    return c;
  };

  gen[MAT.WALL] = () => {
    // Sci-fi wall panels: a big panel with inset sub-panels and a cyan status strip.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const outer = bevelRect(x, y, 3, 3, 252, 252, 4);
      const inner = bevelRect(x, y, 22, 30, 233, 150, 5);
      const lower = bevelRect(x, y, 22, 170, 120, 236, 4);
      const lower2 = bevelRect(x, y, 136, 170, 233, 236, 4);
      const n = fbm(fx, fy, 8, 4, 21);
      let h = outer * 0.5 - inner * 0.15 + (lower + lower2) * 0.12 + n * 0.04;
      // horizontal ribs inside the main inset
      if (inner > 0.9 && (y % 12) < 2) h -= 0.04;
      c.h[i] = h;
      const base = 0.33 + n * 0.06;
      setCol(c, i, [base * 0.92, base * 0.97, base * 1.05]);
      if (outer < 1) mulCol(c, i, 0.4 + outer * 0.6);
      if (inner > 0) mulCol(c, i, 0.82);
      c.gl[i] = 0.45 + inner * 0.1;
      // status strip
      if (x >= 30 && x <= 90 && y >= 14 && y <= 19) {
        setCol(c, i, [0.3, 0.9, 1.0]);
        c.e[i] = 1;
        c.h[i] = 0.3;
      }
    });
    rivet(c, 10, 10, 3); rivet(c, 245, 10, 3); rivet(c, 10, 245, 3); rivet(c, 245, 245, 3);
    grime(c, 23, 0.4);
    return c;
  };

  gen[MAT.TRIM] = () => {
    // Kick plate with yellow/black hazard stripes.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 31);
      const stripe = (((x + y) % 64) < 32);
      const col = stripe ? [0.75, 0.55, 0.06] : [0.05, 0.05, 0.05];
      setCol(c, i, col);
      const band = bevelRect(x, y % 128, 0, 6, 255, 121, 3);
      c.h[i] = band * 0.4 + n * 0.05;
      if (band < 1) mulCol(c, i, 0.3 + band * 0.4);
      // chipped paint revealing metal
      const chip = fbm(fx, fy, 16, 4, 37);
      if (chip > 0.62) { setCol(c, i, [0.35, 0.35, 0.37]); c.h[i] -= 0.05; c.gl[i] = 0.7; } else c.gl[i] = 0.3;
    });
    grime(c, 39, 0.5);
    return c;
  };

  gen[MAT.CEIL] = () => {
    // Ceiling tiles with vent slots.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const px = x % 128, py = y % 128;
      const tile = bevelRect(px, py, 3, 3, 124, 124, 3);
      const n = fbm(fx, fy, 8, 4, 41);
      let h = tile * 0.4 + n * 0.05;
      const base = 0.22 + n * 0.06;
      setCol(c, i, [base, base, base * 1.05]);
      // vents in alternating tiles
      if ((Math.floor(x / 128) + Math.floor(y / 128)) % 2 === 0 && px > 30 && px < 98 && py > 30 && py < 98) {
        if (py % 8 < 4) { h -= 0.35; mulCol(c, i, 0.2); }
      }
      if (tile < 1) mulCol(c, i, 0.4 + tile * 0.6);
      c.h[i] = h;
      c.gl[i] = 0.3;
    });
    grime(c, 43, 0.4);
    return c;
  };

  gen[MAT.CONCRETE] = () => {
    // Cast concrete with form-work seams and tie holes.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 6, 51);
      const m = fbm(fx, fy, 32, 3, 53);
      const base = 0.36 + n * 0.14 - m * 0.05;
      setCol(c, i, [base * 1.02, base, base * 0.95]);
      let h = n * 0.3 + m * 0.15;
      if (y % 128 < 2 || x % 256 < 2) { h -= 0.3; mulCol(c, i, 0.6); }
      c.h[i] = h;
      c.gl[i] = 0.12 + m * 0.1;
    });
    for (const [px, py] of [[64, 64], [192, 64], [64, 192], [192, 192]]) {
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const d = Math.hypot(x, y);
        if (d < 5) { const i = (py + y) * S + (px + x); c.h[i] -= (1 - d / 5) * 0.5; mulCol(c, i, 0.55); }
      }
    }
    grime(c, 57, 0.5);
    return c;
  };

  gen[MAT.CRATE] = () => {
    // Military cargo crate face: frame, cross brace, stencil block.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 61);
      const frame = 1 - bevelRect(x, y, 22, 22, 233, 233, 4);
      const d1 = Math.abs(x - y), d2 = Math.abs(x + y - 255);
      const brace = (Math.min(d1, d2) < 12 && frame < 1) ? 1 : 0;
      let h = 0.2 + frame * 0.4 + brace * 0.3 + n * 0.05;
      const base = [0.24 + n * 0.05, 0.3 + n * 0.05, 0.16 + n * 0.03];
      setCol(c, i, base);
      if (frame > 0) mulCol(c, i, 0.85);
      if (brace) mulCol(c, i, 1.1);
      const edge = bevelRect(x, y, 0, 0, 255, 255, 5);
      mulCol(c, i, 0.5 + edge * 0.5);
      c.h[i] = h;
      c.gl[i] = 0.25;
      // stencil label
      if (x > 150 && x < 215 && y > 36 && y < 56 && brace === 0) {
        if (((x - 150) % 12) < 8 && ((y - 36) % 20) < 16) setCol(c, i, [0.75, 0.72, 0.6]);
      }
    });
    rivet(c, 11, 11, 4); rivet(c, 244, 11, 4); rivet(c, 11, 244, 4); rivet(c, 244, 244, 4);
    grime(c, 67, 0.4);
    return c;
  };

  gen[MAT.LAMP] = () => {
    // Light fixture: bright diffuser with a dark housing border.
    const c = makeCanvas();
    each(c, (x, y, i) => {
      const d = bevelRect(x, y, 24, 24, 231, 231, 10);
      if (d > 0) {
        const grid = (x % 32 < 2 || y % 32 < 2) ? 0.8 : 1;
        setCol(c, i, [grid, grid, grid]);
        c.e[i] = d * grid;
        c.h[i] = 0.2;
        c.gl[i] = 0.9;
      } else {
        setCol(c, i, [0.12, 0.12, 0.13]);
        c.h[i] = 0.5;
        c.gl[i] = 0.5;
      }
    });
    return c;
  };

  gen[MAT.DOOR] = () => {
    // Heavy door half: vertical ribs, hazard band, window slit.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 71);
      const base = 0.38 + n * 0.06;
      setCol(c, i, [base * 0.95, base * 0.95, base]);
      let h = 0.3 + n * 0.05;
      if (x % 32 < 3) { h -= 0.2; mulCol(c, i, 0.6); }
      if (y > 150 && y < 182) {
        const stripe = ((x + y) % 40) < 20;
        setCol(c, i, stripe ? [0.8, 0.55, 0.05] : [0.06, 0.06, 0.06]);
        h += 0.05;
      }
      if (x > 60 && x < 196 && y > 40 && y < 60) { setCol(c, i, [0.05, 0.08, 0.1]); c.gl[i] = 1; h -= 0.3; } else c.gl[i] = 0.45;
      if (x > 236) { setCol(c, i, [1, 1, 1]); c.e[i] = 1; h = 0.4; }
      c.h[i] = h;
    });
    grime(c, 73, 0.35);
    return c;
  };

  gen[MAT.MACHINE] = () => {
    // Machinery panel with glowing readouts and vents.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 81);
      const base = 0.22 + n * 0.05;
      setCol(c, i, [base, base * 1.03, base * 1.08]);
      let h = 0.3;
      const p = bevelRect(x % 128, y % 128, 6, 6, 121, 121, 3);
      h += p * 0.2;
      if (p < 1) mulCol(c, i, 0.5);
      if (y % 128 > 70 && y % 128 < 110 && x % 128 > 16 && x % 128 < 112 && y % 6 < 3) { h -= 0.2; mulCol(c, i, 0.3); }
      // emissive bars
      if (y % 128 > 20 && y % 128 < 30 && x % 128 > 16 && x % 128 < 16 + 90 * fbm(Math.floor(x / 128) / 2, Math.floor(y / 128) / 2, 2, 1, 83)) {
        setCol(c, i, [0.3, 1.0, 0.95]); c.e[i] = 1;
      }
      if (y % 128 > 38 && y % 128 < 56 && (x % 128) > 16 && (x % 128) < 40) { setCol(c, i, [1.0, 0.6, 0.2]); c.e[i] = 0.9; }
      c.h[i] = h;
      c.gl[i] = 0.55;
    });
    grime(c, 87, 0.3);
    return c;
  };

  gen[MAT.ENEMY] = () => {
    // Dark glossy armour with panel lines.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 91);
      const base = 0.16 + n * 0.05;
      setCol(c, i, [base, base * 0.98, base * 0.95]);
      let h = 0.5;
      if (x % 64 < 2 || y % 48 < 2) { h -= 0.3; mulCol(c, i, 0.4); }
      if (x % 64 === 32 && y % 48 === 24) h += 0.5;
      c.h[i] = h;
      c.gl[i] = 0.85;
    });
    grime(c, 93, 0.25);
    return c;
  };

  gen[MAT.GUN] = () => {
    // Gunmetal with knurling and light edge wear.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 16, 4, 101);
      const base = 0.13 + n * 0.06;
      setCol(c, i, [base, base * 1.02, base * 1.06]);
      let h = 0.4 + n * 0.1;
      if (x > 160 && ((x + y) % 6 < 2 || (x - y + 600) % 6 < 2)) h -= 0.15;
      if (y % 64 < 2) { h -= 0.2; mulCol(c, i, 0.6); }
      c.h[i] = h;
      c.gl[i] = 0.75;
    });
    return c;
  };

  gen[MAT.LIFT] = () => {
    // Lift platform: concentric rings, chevrons, glowing guide ring.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 111);
      const dx = x - 128, dy = y - 128, d = Math.hypot(dx, dy);
      const base = 0.25 + n * 0.06;
      setCol(c, i, [base, base, base * 1.05]);
      let h = 0.4;
      if (Math.abs(d - 100) < 6) { setCol(c, i, [1, 1, 1]); c.e[i] = 1; h = 0.6; }
      if (d % 24 < 2) { h -= 0.2; mulCol(c, i, 0.5); }
      if (d > 112) { const s = ((x + y) % 32) < 16; setCol(c, i, s ? [0.8, 0.6, 0.05] : [0.05, 0.05, 0.05]); }
      c.h[i] = h;
      c.gl[i] = 0.5;
    });
    grime(c, 113, 0.3);
    return c;
  };

  gen[MAT.PIPE] = () => {
    // Brushed metal with bands; used for pillars, pipes, rails.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy * 0.1 + fx * 0.0, 32, 2, 121);
      const base = 0.4 + n * 0.12;
      setCol(c, i, [base, base * 0.98, base * 0.95]);
      let h = 0.4 + n * 0.05;
      if (y % 128 < 10) { h += 0.2; mulCol(c, i, 0.7); }
      c.h[i] = h;
      c.gl[i] = 0.7;
    });
    grime(c, 127, 0.35);
    return c;
  };

  gen[MAT.WHITE] = () => {
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 16, 3, 131);
      setCol(c, i, [0.8 + n * 0.1, 0.8 + n * 0.1, 0.8 + n * 0.1]);
      c.h[i] = n * 0.1;
      c.gl[i] = 0.6;
    });
    return c;
  };

  gen[MAT.GRATE] = () => {
    // Floor grating over a dark void with faint pipes beneath.
    const c = makeCanvas();
    each(c, (x, y, i, fx, fy) => {
      const n = fbm(fx, fy, 8, 4, 141);
      const bar = (x % 16 < 4) || (y % 64 < 6);
      if (bar) {
        const b = 0.3 + n * 0.08;
        setCol(c, i, [b, b, b * 1.04]);
        c.h[i] = 0.7;
        c.gl[i] = 0.55;
      } else {
        const pipe = Math.abs(((y + 20) % 128) - 64) < 14 ? 0.08 : 0.02;
        setCol(c, i, [pipe, pipe, pipe * 1.2]);
        c.h[i] = 0.0;
        c.gl[i] = 0.2;
      }
    });
    grime(c, 147, 0.3);
    return c;
  };

  gen[MAT.GLOW] = () => {
    // Pure emissive white (tinted by the emissive colour at draw time).
    const c = makeCanvas();
    each(c, (x, y, i) => { setCol(c, i, [1, 1, 1]); c.e[i] = 1; c.h[i] = 0; c.gl[i] = 1; });
    return c;
  };

  // Convert a canvas into albedo + normal byte arrays.
  function encode(c, outA, outN, offset, bumpScale) {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const xl = y * S + ((x + S - 1) % S), xr = y * S + ((x + 1) % S);
        const yu = ((y + S - 1) % S) * S + x, yd = ((y + 1) % S) * S + x;
        const dx = (c.h[xr] - c.h[xl]) * bumpScale;
        const dy = (c.h[yd] - c.h[yu]) * bumpScale;
        // Texture v increases downwards in the image, while the bitangent points up the surface.
        let nx = -dx, ny = dy, nz = 1;
        const l = Math.hypot(nx, ny, nz);
        nx /= l; ny /= l; nz /= l;
        const o = offset + i * 4;
        // Colours are authored linear-ish; store sRGB encoded (sRGB texture decodes them).
        outA[o] = Math.round(clamp(Math.pow(clamp(c.r[i], 0, 1), 1 / 2.2), 0, 1) * 255);
        outA[o + 1] = Math.round(clamp(Math.pow(clamp(c.g[i], 0, 1), 1 / 2.2), 0, 1) * 255);
        outA[o + 2] = Math.round(clamp(Math.pow(clamp(c.b[i], 0, 1), 1 / 2.2), 0, 1) * 255);
        outA[o + 3] = Math.round(clamp(c.e[i], 0, 1) * 255);
        outN[o] = Math.round((nx * 0.5 + 0.5) * 255);
        outN[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        outN[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        outN[o + 3] = Math.round(clamp(c.gl[i], 0, 1) * 255);
      }
    }
  }

  // Generate all layers. Returns {albedo, normal} Uint8Arrays (layered).
  function generateAll(onProgress) {
    const layerBytes = S * S * 4;
    const albedo = new Uint8Array(layerBytes * MAT_COUNT);
    const normal = new Uint8Array(layerBytes * MAT_COUNT);
    for (let m = 0; m < MAT_COUNT; m++) {
      const c = gen[m]();
      encode(c, albedo, normal, m * layerBytes, m === MAT.CONCRETE ? 6 : 10);
      if (onProgress) onProgress((m + 1) / MAT_COUNT);
    }
    return { albedo, normal };
  }

  function upload(gl, data, srgb, aniso) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, S, S, MAT_COUNT, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return tex;
  }

  return { generateAll, upload, fbm, vnoise };
})();
