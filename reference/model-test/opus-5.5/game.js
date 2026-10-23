'use strict';
// Main controller: loading, menus, input, game loop and scene rendering.

class Input {
  constructor() {
    this.down = new Set();
    this.hits = new Set();
    this.mouseDown = false;
    this.mousePressed = false;
    this.dx = 0;
    this.dy = 0;
    addEventListener('keydown', (e) => {
      if (!this.down.has(e.code)) this.hits.add(e.code);
      this.down.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); this.mouseDown = false; });
    addEventListener('mousedown', (e) => { if (e.button === 0) { this.mouseDown = true; this.mousePressed = true; } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouseDown = false; });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) { this.dx += e.movementX || 0; this.dy += e.movementY || 0; }
    });
  }
  key(c) { return this.down.has(c); }
  pressed(c) { return this.hits.has(c); }
  endFrame() { this.hits.clear(); this.mousePressed = false; this.dx = 0; this.dy = 0; }
}

const DEFAULT_SETTINGS = { sens: 1.0, fov: 90, volume: 0.8, invert: false, bloom: true, quality: 'high', showFps: false, difficulty: 'normal' };

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.settings = Object.assign({}, DEFAULT_SETTINGS, this.loadSettings());
    this.input = new Input();
    this.hud = new HUD();
    this.state = 'loading';
    this.world = null;
    this.time = 0;
    this.fps = 60;
    this.lastT = performance.now();
    this.camShake = [0, 0];
    this.spotDir = [0, 0, -1];
  }

  loadSettings() {
    try { return JSON.parse(localStorage.getItem('keplerDeepSettings') || '{}'); } catch (e) { return {}; }
  }
  saveSettings() {
    try { localStorage.setItem('keplerDeepSettings', JSON.stringify(this.settings)); } catch (e) { /* storage unavailable */ }
  }

  // ---------- startup ----------
  start() {
    const status = document.getElementById('loadStatus');
    const bar = document.getElementById('loadFill');
    const step = (text, p) => { status.textContent = text; bar.style.width = Math.round(p * 100) + '%'; };
    try {
      this.R = new Renderer(this.canvas);
    } catch (err) {
      this.fail(err.message);
      return;
    }
    const gl = this.R.gl;
    step('Synthesising materials', 0.05);
    setTimeout(() => {
      try {
        const tex = Tex.generateAll();
        this.R.setTextures(tex.albedo, tex.normal);
        step('Constructing station', 0.3);
      } catch (err) { this.fail(err.message); return; }
      setTimeout(() => {
        this.level = new Level(LevelDef);
        const { mb, owner } = LevelGeo.build(this.level);
        this.models = Models.build(gl);
        step('Baking light and shadow', 0.35);
        LevelGeo.bake(this.level, mb, owner, (p) => step('Baking light and shadow', 0.35 + p * 0.6), () => {
          this.levelMesh = mb.build(gl);
          this.buildShafts();
          step('Ready', 1);
          this.world = new World(this, this.settings.difficulty);
          this.toTitle();
          requestAnimationFrame((t) => this.frame(t));
        });
      }, 30);
    }, 30);
    this.bindUI();
  }

  fail(msg) {
    document.getElementById('loadStatus').textContent = 'Error: ' + msg;
    document.getElementById('loadStatus').classList.add('error');
  }

  buildShafts() {
    this.shafts = [];
    for (const l of this.level.lights) {
      if (l.fixture !== 'ceil' || l.ceil < 4.9) continue;
      const h = l.ceil - 0.15;
      const r = 1.6 + h * 0.25;
      this.shafts.push({ model: M4.chain(M4.translation(l.p[0], l.ceil - 0.1, l.p[2]), M4.scaling(r, h, r)), col: V3.scale(l.base, 0.03) });
    }
  }

  // ---------- UI ----------
  bindUI() {
    const $ = (id) => document.getElementById(id);
    const click = (id, fn) => $(id).addEventListener('click', (e) => { e.stopPropagation(); Sfx.init(); Sfx.resume(); Sfx.ui(); fn(); });
    click('btnStart', () => this.newGame());
    click('btnSettings', () => this.openSettings('title'));
    click('btnResume', () => this.resume());
    click('btnPauseSettings', () => this.openSettings('pause'));
    click('btnRestart', () => this.newGame());
    click('btnQuit', () => this.toTitle());
    click('btnRetry', () => this.newGame());
    click('btnEndTitle', () => this.toTitle());
    click('btnSettingsBack', () => this.closeSettings());
    for (const b of document.querySelectorAll('[data-diff]')) {
      b.addEventListener('click', () => { Sfx.init(); Sfx.ui(); this.settings.difficulty = b.dataset.diff; this.saveSettings(); this.syncDiff(); });
    }
    this.syncDiff();
    const s = this.settings;
    const bindRange = (id, key, fmt) => {
      const el = $(id), out = $(id + 'Val');
      el.value = s[key];
      out.textContent = fmt(s[key]);
      el.addEventListener('input', () => { s[key] = parseFloat(el.value); out.textContent = fmt(s[key]); this.applySettings(); });
    };
    bindRange('setSens', 'sens', (v) => v.toFixed(2));
    bindRange('setFov', 'fov', (v) => v.toFixed(0) + '°');
    bindRange('setVol', 'volume', (v) => Math.round(v * 100) + '%');
    const bindCheck = (id, key) => {
      const el = $(id);
      el.checked = !!s[key];
      el.addEventListener('change', () => { s[key] = el.checked; this.applySettings(); });
    };
    bindCheck('setInvert', 'invert');
    bindCheck('setBloom', 'bloom');
    bindCheck('setFps', 'showFps');
    const q = $('setQuality');
    q.value = s.quality;
    q.addEventListener('change', () => { s.quality = q.value; this.applySettings(); });
    this.applySettings();

    // Click on the canvas while playing re-captures the mouse.
    this.canvas.addEventListener('click', () => { if (this.state === 'playing' && !document.pointerLockElement) this.lock(); });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'playing' && this.world && this.world.state === 'playing') this.pause();
    });
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && this.state === 'playing') this.pause();
      if (e.code === 'Escape' && this.state === 'settings') this.closeSettings();
    });
    addEventListener('resize', () => this.resize());
  }

  syncDiff() {
    for (const b of document.querySelectorAll('[data-diff]')) b.classList.toggle('sel', b.dataset.diff === this.settings.difficulty);
  }

  applySettings() {
    const s = this.settings;
    Sfx.setVolume(s.volume);
    if (this.R) this.R.bloomOn = s.bloom;
    this.saveSettings();
    this.resize();
  }

  resize() {
    if (!this.R) return;
    const scale = { low: 0.6, medium: 0.85, high: 1 }[this.settings.quality] || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, this.settings.quality === 'high' ? 1.5 : 1);
    let w = Math.floor(innerWidth * dpr * scale), h = Math.floor(innerHeight * dpr * scale);
    // Cap the pixel count so very large screens stay smooth.
    const maxPx = 2560 * 1440;
    if (w * h > maxPx) { const k = Math.sqrt(maxPx / (w * h)); w = Math.floor(w * k); h = Math.floor(h * k); }
    this.R.resize(Math.max(320, w), Math.max(200, h));
  }

  showScreen(id) {
    for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id);
  }

  lock() {
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => { /* browser refused (e.g. too soon after Esc); click again */ });
    } catch (e) { /* ignore */ }
  }

  toTitle() {
    if (document.pointerLockElement) document.exitPointerLock();
    if (this.world && this.state !== 'loading') { this.world.dispose(); this.world = new World(this, this.settings.difficulty); }
    Sfx.stopAmbient();
    Sfx.stopAllLoops();
    this.state = 'title';
    this.hud.show(false);
    this.hud.clearMessages();
    this.showScreen('title');
  }

  newGame() {
    Sfx.init();
    Sfx.resume();
    if (this.world) this.world.dispose();
    Sfx.stopAllLoops();
    this.world = new World(this, this.settings.difficulty);
    this.state = 'playing';
    this.showScreen(null);
    this.hud.show(true);
    this.hud.clearMessages();
    Sfx.startAmbient();
    this.lock();
    this.world.msg('KEPLER DEEP STATION: MAIN POWER OFFLINE', 'warn');
    setTimeout(() => { if (this.world && this.world.state === 'playing') this.world.msg('Restore the three reactor consoles, then reach the extraction lift', ''); }, 1500);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.showScreen('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  }
  resume() {
    this.state = 'playing';
    this.showScreen(null);
    this.lastT = performance.now();
    this.lock();
  }
  openSettings(from) {
    this.settingsFrom = from;
    this.prevState = this.state;
    this.state = 'settings';
    this.showScreen('settings');
  }
  closeSettings() {
    this.state = this.prevState;
    this.showScreen(this.settingsFrom === 'pause' ? 'pause' : 'title');
  }

  endScreen(won) {
    this.state = 'end';
    if (document.pointerLockElement) document.exitPointerLock();
    const w = this.world, s = w.stats;
    const $ = (id) => document.getElementById(id);
    $('endTitle').textContent = won ? 'EXTRACTED' : 'SIGNAL LOST';
    $('endTitle').className = won ? 'good' : 'bad';
    $('endSub').textContent = won
      ? 'You restored power to Kepler Deep and escaped the station.'
      : 'Your vital signs have flatlined. The station keeps its secrets.';
    const acc = s.shots ? Math.round((s.hits / s.shots) * 100) : 0;
    const t = s.time;
    let rating = '';
    if (won) {
      const score = (t < 300 ? 2 : t < 480 ? 1 : 0) + (acc > 45 ? 1 : 0) + (s.damageTaken < 120 ? 1 : 0);
      rating = ['C', 'B', 'A', 'S', 'S+'][score];
    }
    $('endStats').innerHTML =
      '<div><span>TIME</span><b>' + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '</b></div>' +
      '<div><span>HOSTILES DESTROYED</span><b>' + s.kills + '</b></div>' +
      '<div><span>ACCURACY</span><b>' + acc + '%</b></div>' +
      '<div><span>DAMAGE TAKEN</span><b>' + Math.round(s.damageTaken) + '</b></div>' +
      '<div><span>REACTORS RESTORED</span><b>' + w.activeCount + ' / 3</b></div>' +
      '<div><span>DIFFICULTY</span><b>' + w.diff.label + '</b></div>' +
      (won ? '<div class="rating"><span>RATING</span><b>' + rating + '</b></div>' : '');
    this.hud.show(false);
    Sfx.stopAmbient();
    this.showScreen('end');
  }

  // ---------- main loop ----------
  frame(t) {
    requestAnimationFrame((tt) => this.frame(tt));
    let dt = (t - this.lastT) / 1000;
    this.lastT = t;
    if (!(dt > 0)) dt = 1 / 60;
    this.fps = lerp(this.fps, 1 / Math.max(dt, 1e-3), 0.05);
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const w = this.world;
    // If the browser refused to re-capture the mouse, freeze and ask for a click.
    const locked = !!document.pointerLockElement;
    const needClick = this.state === 'playing' && w && w.state === 'playing' && !locked;
    this.unlockedT = needClick ? (this.unlockedT || 0) + dt : 0;
    document.getElementById('lockHint').classList.toggle('show', this.unlockedT > 0.3);
    if (this.state === 'playing' && w && this.unlockedT <= 0.3) {
      const s = this.settings;
      if (w.state === 'playing') w.player.look(this.input.dx, this.input.dy, 0.0022 * s.sens, s.invert);
      w.update(dt, this.input);
      this.hud.update(w, dt, this.fps, s.showFps);
      if (w.state === 'dead' && w.endT > 3.2) this.endScreen(false);
      if (w.state === 'won' && w.endT > 4.5) this.endScreen(true);
    } else if (w && (this.state === 'title' || this.state === 'settings' && this.settingsFrom === 'title')) {
      w.fx.update(dt, this.attractPos());
    }
    if (w) Sfx.setListener(w.player.eyePos(), w.player.forward());
    this.input.endFrame();
    if (w) this.render(dt);
  }

  attractPos() {
    const a = this.time * 0.06;
    return [24 * CS + Math.cos(a) * 9, 3.2 + Math.sin(this.time * 0.2) * 0.6, 26.5 * CS + Math.sin(a) * 7];
  }

  // ---------- rendering ----------
  buildCamera() {
    const w = this.world, P = w.player, s = this.settings;
    const aspect = this.R.width / this.R.height;
    // The FOV setting is horizontal at 16:9; convert to a vertical FOV that keeps it on any aspect.
    const vfov = 2 * Math.atan(Math.tan((s.fov * Math.PI) / 360) / (16 / 9));
    const proj = M4.perspective(vfov, aspect, 0.05, 140);
    let pos, view, fwd, yaw, pitch;
    const attract = this.state === 'title' || (this.state === 'settings' && this.settingsFrom === 'title');
    if (attract) {
      pos = this.attractPos();
      const target = [24 * CS, 2.0, 26 * CS];
      view = M4.lookAt(pos, target, [0, 1, 0]);
      fwd = V3.norm(V3.sub(target, pos));
      yaw = Math.atan2(-fwd[0], -fwd[2]);
      pitch = Math.asin(fwd[1]);
    } else {
      const bob = P.bobAmt;
      const eyeH = P.dead ? lerp(PLAYER.eye, 0.35, smoothstep(0, 1.2, w.endT)) : PLAYER.eye;
      pos = [P.pos[0], P.pos[1] + eyeH + Math.abs(Math.sin(P.bobT)) * 0.05 * bob - P.landKick, P.pos[2]];
      pos[0] += Math.cos(P.yaw) * Math.sin(P.bobT) * 0.025 * bob;
      pos[2] += -Math.sin(P.yaw) * Math.sin(P.bobT) * 0.025 * bob;
      const sh = w.shakeAmt * w.shakeAmt;
      this.camShake = [(Math.random() - 0.5) * sh * 0.06, (Math.random() - 0.5) * sh * 0.06];
      yaw = P.yaw + P.kickYaw + this.camShake[0];
      pitch = clamp(P.pitch + P.kickPitch + this.camShake[1], -1.55, 1.55);
      const roll = P.roll + (P.dead ? smoothstep(0, 1.2, w.endT) * 0.5 : 0);
      view = M4.fpsView(pos, yaw, pitch, roll);
      const cp = Math.cos(pitch);
      fwd = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
    }
    return { pos, view, proj, fwd, yaw, pitch, attract };
  }

  render(dt) {
    const R = this.R, w = this.world, P = w.player, M = this.models, L = this.level;
    const cam = this.buildCamera();
    // Flashlight: lags slightly behind the view for a hand-held feel.
    this.spotDir = V3.norm(V3.lerp(this.spotDir, cam.fwd, 1 - Math.exp(-dt * 18)));
    const right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
    const flick = P.hp < 25 && Math.random() < 0.04 ? 0.2 : 1;
    const flashOn = !cam.attract && P.flashlight && !P.dead;
    cam.spotPos = V3.add(V3.mad(cam.pos, right, 0.18), [0, -0.15, 0]);
    cam.spotDir = this.spotDir;
    cam.spotCol = flashOn ? V3.scale([2.6, 2.45, 2.2], flick) : [0, 0, 0];
    R.begin(cam, this.time);

    // ---- gather dynamic lights ----
    const dyn = [];
    for (const l of w.fx.lights) dyn.push(l);
    for (const b of w.bolts) dyn.push({ p: b.p, col: [3, 0.6, 0.25], r: 4.5 });
    const pulse = 0.75 + 0.25 * Math.sin(this.time * 2.3);
    const nActive = w.activeCount;
    const core = [0.4 * pulse * (1 + nActive), 2.2 * pulse * (0.6 + nActive * 0.5), 2.6 * pulse * (0.6 + nActive * 0.5)];
    dyn.push({ p: [L.reactor.x, 3.5, L.reactor.z], col: core, r: 11 });
    for (const c of w.consoles) {
      const col = c.active ? [0.3, 1.6, 0.6] : [1.6 * (0.6 + 0.4 * Math.sin(this.time * 5)), 0.15, 0.1];
      dyn.push({ p: [c.x + c.face[0] * 0.7, 1.5, c.z + c.face[1] * 0.7], col, r: 4 });
    }
    if (w.lift.unlocked) dyn.push({ p: [w.lift.x, 0.6, w.lift.z], col: [0.4, 2.5, 1.0], r: 7 });
    for (const e of w.enemies) {
      if (e.dead || e.type !== 'drone') continue;
      const c = e.state === 'hunt' ? [1.6, 0.15, 0.08] : [1.0, 0.5, 0.1];
      dyn.push({ p: V3.add(e.pos, [0, -0.1, 0]), col: e.charge > 0 ? V3.scale(c, 3) : c, r: 3.5 });
    }
    // nearest first
    for (const l of dyn) l.d2 = V3.dist2(l.p, cam.pos);
    dyn.sort((a, b) => a.d2 - b.d2);
    const dynNear = dyn.slice(0, 12);
    R.setLights(dynNear);

    // ---- static level ----
    R.draw(this.levelMesh, M4.identity(), { ambient: [0.004, 0.004, 0.005] });

    // ---- dynamic objects ----
    const ambAt = (x, z) => {
      const r = L.regionAt(x, z);
      const a = r ? r.amb : [0.03, 0.03, 0.03];
      return [a[0] * 2.5 + 0.02, a[1] * 2.5 + 0.02, a[2] * 2.5 + 0.025];
    };
    const visible = (p, rad) => {
      const d = V3.sub(p, cam.pos);
      const dist = V3.len(d);
      if (dist > 70) return false;
      return V3.dot(d, cam.fwd) > -rad;
    };
    const objLights = (extra) => dynNear.slice(0, MAX_LIGHTS - extra.length).concat(extra);

    // doors
    for (const d of L.doors) {
      const mx = (d.cx + 0.5) * CS, mz = (d.cz + 0.5) * CS;
      if (!visible([mx, 1.4, mz], 2)) continue;
      const lights = objLights(d.lights);
      const em = d.locked ? [3, 0.15, 0.08] : d.open > 0.05 ? [0.3, 2.5, 0.8] : [2.5, 1.2, 0.2];
      const amb = ambAt(mx, mz);
      for (const s of [-1, 1]) {
        const off = s * (0.5 + d.open * 0.95);
        const m = d.alongX ? M4.trs(mx, 1.4, mz + off, Math.PI / 2) : M4.trs(mx + off, 1.4, mz);
        R.draw(M.doorHalf, m, { lights, ambient: amb, emis: em });
      }
    }
    // consoles
    for (const c of w.consoles) {
      if (!visible([c.x, 1, c.z], 2)) continue;
      const ry = Math.atan2(-c.face[0], -c.face[1]);
      const m = M4.trs(c.x, 0, c.z, ry);
      const lights = objLights(c.lights);
      const amb = ambAt(c.x + c.face[0], c.z + c.face[1]);
      R.draw(M.consoleBase, m, { lights, ambient: amb });
      const blink = c.active ? 1 : (Math.sin(this.time * 6) > 0 ? 1 : 0.4);
      R.draw(M.consoleScreen, m, { lights, ambient: amb, emis: c.active ? [0.3, 2.2, 1.0] : [2.4 * blink, 0.25 * blink, 0.15 * blink], tint: [0.05, 0.05, 0.05] });
      const hc = c.active ? [0.4, 3, 2] : [2.5, 0.3, 0.2];
      for (let k = 0; k < 3; k++) {
        const hm = M4.chain(m, M4.translation(0, 2.3 + k * 0.14 + Math.sin(this.time * 2 + k) * 0.03, 0.05), M4.rotY(this.time * (1 + k * 0.5)), M4.scaling(1 - k * 0.25));
        R.draw(M.holo, hm, { lights, ambient: amb, emis: hc, tint: [0, 0, 0] });
      }
    }
    // pickups
    for (const p of w.pickups) {
      if (p.taken || !visible([p.x, p.y, p.z], 1)) continue;
      const y = p.y + Math.sin(p.t * 2) * 0.08;
      const m = M4.trs(p.x, y, p.z, p.t * 1.2);
      const amb = ambAt(p.x, p.z);
      const lights = objLights(p.lights);
      if (p.type === 'health') {
        R.draw(M.healthBox, m, { lights, ambient: amb });
        R.draw(M.healthCross, m, { lights, ambient: amb, emis: [3, 0.3, 0.25], tint: [0.2, 0.02, 0.02] });
      } else {
        R.draw(M.ammoCell, m, { lights, ambient: amb });
        R.draw(M.ammoCore, m, { lights, ambient: amb, emis: [0.4, 2.2, 3.2], tint: [0.05, 0.2, 0.3] });
      }
    }
    // reactor core
    {
      const Rc = L.reactor;
      const h = Rc.h - 1.4 - 1.3;
      const m = M4.chain(M4.translation(Rc.x, 1.3, Rc.z), M4.scaling(1, h, 1));
      R.draw(M.reactorCore, m, { lights: dynNear, emis: V3.scale(core, 0.9), tint: [0.1, 0.3, 0.35] });
      for (let k = 0; k < 3; k++) {
        const yy = 1.3 + ((this.time * 0.8 + k / 3) % 1) * h;
        R.draw(M.reactorBand, M4.translation(Rc.x, yy, Rc.z), { lights: dynNear, emis: V3.scale(core, 1.6), tint: [0, 0, 0] });
      }
    }
    // lift
    {
      const lc = w.lift.unlocked ? [0.4, 3.0, 1.2] : [2.5, 0.2, 0.1];
      const amb = ambAt(w.lift.x, w.lift.z);
      R.draw(M.liftPad, M4.translation(w.lift.x, w.lift.y, w.lift.z), { lights: objLights(w.lift.lights), ambient: amb, emis: V3.scale(lc, 0.7) });
      const yy = w.lift.y + (w.lift.unlocked ? 0.15 + ((this.time * 0.5) % 1) * 2.2 : 0.12);
      R.draw(M.liftRing, M4.translation(w.lift.x, yy, w.lift.z), { lights: dynNear, emis: lc, tint: [0, 0, 0] });
    }
    // enemies
    for (const e of w.enemies) {
      if (e.dead || !visible(e.center, 1.5)) continue;
      e.draw(R, M, dynNear.slice(0, MAX_LIGHTS - 4), ambAt(e.pos[0], e.pos[2]));
    }
    // debris
    for (const d of w.debris) {
      if (!visible(d.p, 0.5)) continue;
      const m = M4.chain(M4.translation(d.p[0], d.p[1], d.p[2]), M4.rotY(d.r[1]), M4.rotX(d.r[0]), M4.rotZ(d.r[2]), M4.scaling(d.s));
      R.draw(M.debris, m, { lights: objLights(d.lights), ambient: ambAt(d.p[0], d.p[2]), tint: d.tint ? [1, 1, 1] : [1, 1, 1] });
    }

    // ---- transparent effects ----
    R.drawShafts(M.shaft, this.shafts);
    if (w.lift.unlocked) {
      R.drawShafts(M.shaft, [{ model: M4.chain(M4.translation(w.lift.x, 4.9, w.lift.z), M4.scaling(1.7, 4.9, 1.7)), col: [0.02, 0.12, 0.05] }]);
    }
    const lists = { add: [], alpha: [] };
    w.fx.collect(cam.pos, lists);
    // bolt cores
    for (const b of w.bolts) lists.add.push({ p: b.p, size: 0.16, col: [4, 1.0, 0.4, 1], vel: b.v, stretch: 0.012 });
    // enemy spawn-in glow
    for (const e of w.enemies) if (!e.dead && e.spawnT > 0) lists.add.push({ p: e.center, size: 1.5 * e.spawnT, col: [3, 0.6, 0.3, e.spawnT], vel: null, stretch: 0 });
    R.drawParticles(lists.alpha, false, 1.2);
    R.drawParticles(lists.add, true, 1.5);

    // ---- weapon viewmodel ----
    if (!cam.attract && !P.dead && w.state !== 'won') this.renderViewmodel(cam, dynNear);

    // ---- post ----
    const hp = P.hp;
    const deadK = P.dead ? smoothstep(0, 2.5, w.endT) : 0;
    let fade = [0, 0, 0, 0];
    if (w.state === 'dead') fade = [0, 0, 0, smoothstep(1.8, 3.2, w.endT)];
    if (w.state === 'won') fade = [1, 1, 1, smoothstep(2.0, 4.4, w.endT)];
    if (cam.attract) fade = [0, 0, 0, 0.25];
    R.finish({
      exposure: 1.45,
      damage: P.hurtT * 0.7,
      aberr: P.hurtT * 1.5 + w.shakeAmt * 0.6 + deadK,
      desat: deadK * 0.85 + (hp < 25 && !P.dead ? 0.3 : 0),
      fade,
      lowHealth: !P.dead && hp < 35 && !cam.attract ? 1 - hp / 35 : 0,
    });
  }

  renderViewmodel(cam, dynNear) {
    const R = this.R, P = this.world.player, M = this.models;
    R.clearDepth();
    const aspect = R.width / R.height;
    const vproj = M4.perspective((60 * Math.PI) / 180, aspect, 0.01, 10);
    const camWorld = M4.chain(M4.translation(cam.pos[0], cam.pos[1], cam.pos[2]), M4.rotY(cam.yaw), M4.rotX(cam.pitch));
    const bob = P.bobAmt;
    const bx = Math.sin(P.bobT) * 0.011 * bob, by = -Math.abs(Math.cos(P.bobT)) * 0.009 * bob;
    let rp = 0;
    if (P.reloadT > 0) rp = Math.sin((1 - P.reloadT / RIFLE.reload) * Math.PI);
    const sprintK = P.sprinting ? 1 : 0;
    this.sprintPose = damp(this.sprintPose || 0, sprintK, 8, 1 / 60);
    const sp = this.sprintPose;
    const gunLocal = M4.chain(
      M4.translation(0.16 + bx + P.swayX + sp * 0.02, -0.17 + by + P.swayY - rp * 0.07 - sp * 0.04 - P.landKick * 0.4, -0.36 + P.recoil * 0.05),
      M4.rotY(sp * 0.55 + P.swayX * 2),
      M4.rotX(P.recoil * 0.07 - rp * 0.45 - sp * 0.25),
      M4.rotZ(rp * 0.5 + sp * 0.15),
    );
    const m = M4.mul(camWorld, gunLocal);
    const lights = dynNear.slice(0, MAX_LIGHTS - 4).concat(this.level.visibleLights(cam.pos, 4));
    const amb = (() => { const r = this.level.regionAt(cam.pos[0], cam.pos[2]); const a = r ? r.amb : [0.03, 0.03, 0.03]; return [a[0] * 3 + 0.03, a[1] * 3 + 0.03, a[2] * 3 + 0.035]; })();
    R.useLit(vproj);
    R.setLights(lights);
    R.draw(M.gun, m, { ambient: amb });
    const frac = P.ammo / RIFLE.mag;
    const gc = frac > 0.25 ? [0.3, 1.8, 2.6] : [2.6, 0.5 + frac * 2, 0.2];
    const charge = P.reloadT > 0 ? (1 - P.reloadT / RIFLE.reload) : 1;
    R.draw(M.gunGlow, m, { ambient: amb, emis: V3.scale(gc, (0.3 + 0.7 * frac) * charge + P.muzzleT * 20), tint: [0.05, 0.1, 0.12] });
    R.draw(M.gunSight, m, { ambient: amb, emis: [3, 0.4, 0.2], tint: [0, 0, 0] });
    // magazine drops out and back in during reload
    const magDrop = rp > 0 ? Math.min(1, rp * 1.6) : 0;
    R.draw(M.gunMag, M4.mul(m, M4.translation(0, -0.1 - magDrop * 0.22, -0.08)), { ambient: amb });
    // muzzle flash
    if (P.muzzleT > 0) {
      const tip = M4.transformPoint(m, [0, 0, -0.69]);
      const k = P.muzzleT / 0.05;
      R.drawParticles([
        { p: tip, size: 0.07 + Math.random() * 0.04, col: [3, 4, 5, k], vel: null, stretch: 0 },
        { p: tip, size: 0.16 + Math.random() * 0.06, col: [0.6, 1.2, 2.0, k], vel: null, stretch: 0 },
      ], true, 2.0, vproj);
    }
  }
}

addEventListener('load', () => {
  const g = new Game();
  window.__game = g;
  g.start();
});
