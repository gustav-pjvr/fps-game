'use strict';
// Forward renderer with an HDR multisampled scene buffer, bloom and a filmic composite.

const MAX_LIGHTS = 16;

const SHADERS = {
  litVS: `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aTangent;
layout(location=3) in vec2 aUV;
layout(location=4) in float aLayer;
layout(location=5) in vec3 aLight;
layout(location=6) in vec3 aLDir;
layout(location=7) in float aAO;
layout(location=8) in vec3 aEmis;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
out vec3 vWorld;
out vec3 vN;
out vec3 vT;
out vec2 vUV;
flat out float vLayer;
out vec3 vLight;
out vec3 vLDir;
out float vAO;
out vec3 vEmis;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vN = mat3(uModel) * aNormal;
  vT = mat3(uModel) * aTangent;
  vUV = aUV;
  vLayer = aLayer;
  vLight = aLight;
  vLDir = aLDir;
  vAO = aAO;
  vEmis = aEmis;
  gl_Position = uProj * uView * w;
}`,

  litFS: `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uAlbedo;
uniform sampler2DArray uNormalMap;
uniform vec3 uCamPos;
uniform int uNL;
uniform vec4 uLP[${MAX_LIGHTS}];
uniform vec3 uLC[${MAX_LIGHTS}];
uniform vec3 uSpotPos;
uniform vec3 uSpotDir;
uniform vec3 uSpotCol;
uniform vec3 uAmbient;
uniform vec3 uTint;
uniform vec3 uEmisColor;
uniform vec3 uFlash;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uAlpha;
in vec3 vWorld;
in vec3 vN;
in vec3 vT;
in vec2 vUV;
flat in float vLayer;
in vec3 vLight;
in vec3 vLDir;
in float vAO;
in vec3 vEmis;
out vec4 outColor;

float specTerm(vec3 n, vec3 L, vec3 V, float shin) {
  vec3 H = normalize(L + V);
  return pow(max(dot(n, H), 0.0), shin) * (shin + 8.0) * 0.0398;
}

void main() {
  vec4 alb = texture(uAlbedo, vec3(vUV, vLayer));
  vec4 nm = texture(uNormalMap, vec3(vUV, vLayer));
  vec3 Ng = normalize(vN);
  vec3 T = vT - Ng * dot(Ng, vT);
  T = length(T) > 1e-4 ? normalize(T) : vec3(1.0, 0.0, 0.0);
  vec3 B = cross(Ng, T);
  vec3 tn = nm.xyz * 2.0 - 1.0;
  vec3 n = normalize(T * tn.x + B * tn.y + Ng * tn.z);
  vec3 base = alb.rgb * uTint;
  float gloss = nm.a;
  float shin = exp2(2.0 + gloss * 6.0);
  float ks = 0.03 + gloss * 0.22;
  vec3 V = normalize(uCamPos - vWorld);
  float camDist = length(uCamPos - vWorld);

  vec3 col = vec3(0.0);
  // Baked static lighting (per-vertex irradiance + dominant direction)
  float dirS = length(vLDir);
  if (dirS > 0.001) {
    vec3 Ld = vLDir / dirS;
    float gn = max(dot(Ng, Ld), 0.2);
    float mn = max(dot(n, Ld), 0.0);
    float ratio = mix(1.0, mn / gn, clamp(dirS, 0.0, 1.0) * 0.85);
    col += base * vLight * ratio;
    col += vLight * ks * specTerm(n, Ld, V, shin) * dirS * mn;
  } else {
    col += base * vLight;
  }
  // Ambient (mostly for dynamic objects)
  col += base * uAmbient * vAO * (0.75 + 0.25 * n.y);

  // Dynamic point lights
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    if (i >= uNL) break;
    vec3 L = uLP[i].xyz - vWorld;
    float d = length(L);
    float r = uLP[i].w;
    if (d > r) continue;
    L /= d;
    float q = d / r;
    float win = clamp(1.0 - q * q * q * q, 0.0, 1.0);
    float att = win * win / (1.0 + d * d * 0.25);
    float ndl = max(dot(n, L), 0.0) * smoothstep(-0.15, 0.1, dot(Ng, L));
    col += uLC[i] * att * ndl * (base + ks * specTerm(n, L, V, shin));
  }
  // Flashlight (spot)
  if (uSpotCol.r + uSpotCol.g + uSpotCol.b > 0.0) {
    vec3 L = uSpotPos - vWorld;
    float d = length(L);
    L /= d;
    float cone = smoothstep(0.82, 0.96, dot(-L, uSpotDir));
    float att = cone / (1.0 + d * d * 0.05) * clamp(1.0 - d / 32.0, 0.0, 1.0);
    float ndl = max(dot(n, L), 0.0) * smoothstep(-0.15, 0.1, dot(Ng, L));
    col += uSpotCol * att * ndl * (base + ks * specTerm(n, L, V, shin));
  }
  col *= mix(1.0, vAO, 0.35);
  // Emissive
  col += alb.rgb * alb.a * vEmis * uEmisColor;
  col += uFlash;
  // Fog
  float fog = 1.0 - exp(-camDist * uFogDensity);
  col = mix(col, uFogColor, fog);
  outColor = vec4(col, uAlpha);
}`,

  fxVS: `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosSize;
layout(location=2) in vec4 aColor;
layout(location=3) in vec3 aVel;
uniform mat4 uProj;
uniform mat4 uView;
out vec2 vUV;
out vec4 vColor;
void main() {
  vec4 c = uView * vec4(aPosSize.xyz, 1.0);
  float size = aPosSize.w;
  vec3 vv = (uView * vec4(aVel, 0.0)).xyz;
  vec2 off;
  float sl = length(vv.xy);
  if (sl > 0.0001) {
    vec2 ax = vv.xy / sl;
    vec2 ay = vec2(-ax.y, ax.x);
    off = ax * aCorner.x * (size + sl * 0.5) + ay * aCorner.y * size;
  } else {
    off = aCorner * size;
  }
  c.xy += off;
  vUV = aCorner;
  vColor = aColor;
  gl_Position = uProj * c;
}`,

  fxFS: `#version 300 es
precision highp float;
in vec2 vUV;
in vec4 vColor;
uniform float uSoft;
out vec4 outColor;
void main() {
  float d = length(vUV);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, uSoft);
  outColor = vec4(vColor.rgb * a * vColor.a, vColor.a * a);
}`,

  shaftVS: `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=3) in vec2 aUV;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
out vec3 vN;
out vec3 vW;
out float vH;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vW = w.xyz;
  vN = mat3(uModel) * aNormal;
  vH = aUV.y;
  gl_Position = uProj * uView * w;
}`,

  shaftFS: `#version 300 es
precision highp float;
uniform vec3 uCamPos;
uniform vec3 uColor;
uniform float uTime;
in vec3 vN;
in vec3 vW;
in float vH;
out vec4 outColor;
void main() {
  vec3 V = normalize(uCamPos - vW);
  float f = abs(dot(normalize(vN), V));
  float a = pow(f, 2.0) * (1.0 - vH) * (1.0 - vH);
  float dust = 0.85 + 0.15 * sin(vW.y * 3.0 + uTime * 0.7 + vW.x);
  float near = smoothstep(0.5, 3.0, length(uCamPos - vW));
  outColor = vec4(uColor * a * dust * near, 1.0);
}`,

  postVS: `#version 300 es
out vec2 vUV;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,

  brightFS: `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uThreshold;
in vec2 vUV;
out vec4 outColor;
void main() {
  vec3 c = texture(uTex, vUV).rgb;
  float l = max(c.r, max(c.g, c.b));
  float k = max(l - uThreshold, 0.0);
  k = k * k / (k + 0.5);
  outColor = vec4(c * (k / max(l, 1e-4)), 1.0);
}`,

  blurFS: `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
in vec2 vUV;
out vec4 outColor;
void main() {
  vec3 c = texture(uTex, vUV).rgb * 0.2270270270;
  c += texture(uTex, vUV + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, vUV - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uTex, vUV + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture(uTex, vUV - uDir * 3.2307692308).rgb * 0.0702702703;
  outColor = vec4(c, 1.0);
}`,

  compositeFS: `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uB1;
uniform sampler2D uB2;
uniform sampler2D uB3;
uniform float uBloom;
uniform float uExposure;
uniform float uTime;
uniform float uDamage;
uniform float uAberr;
uniform float uDesat;
uniform vec4 uFade;
uniform float uLowHealth;
uniform vec2 uRes;
in vec2 vUV;
out vec4 outColor;
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vUV;
  vec2 cc = uv - 0.5;
  float r2 = dot(cc, cc);
  vec3 col;
  if (uAberr > 0.0) {
    vec2 o = cc * uAberr * 0.02;
    col = vec3(texture(uScene, uv + o).r, texture(uScene, uv).g, texture(uScene, uv - o).b);
  } else {
    col = texture(uScene, uv).rgb;
  }
  vec3 bloom = texture(uB1, uv).rgb * 0.5 + texture(uB2, uv).rgb * 0.8 + texture(uB3, uv).rgb * 1.2;
  col += bloom * uBloom;
  col *= uExposure;
  col = aces(col);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, vec3(lum), uDesat);
  // vignette
  col *= 1.0 - r2 * 0.9;
  // damage / low health red edges
  float edge = smoothstep(0.08, 0.5, r2);
  float pulse = uLowHealth * (0.55 + 0.45 * sin(uTime * 6.0));
  col = mix(col, vec3(0.6, 0.0, 0.0), edge * clamp(uDamage + pulse * 0.6, 0.0, 0.85));
  col = pow(col, vec3(1.0 / 2.2));
  // film grain + subtle scanline
  float g = hash(uv * uRes + fract(uTime) * 100.0) - 0.5;
  col += g * 0.035;
  col *= 0.985 + 0.015 * sin(uv.y * uRes.y * 1.5);
  col = mix(col, uFade.rgb, uFade.a);
  outColor = vec4(col, 1.0);
}`,
};

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;
    this.floatOK = !!gl.getExtension('EXT_color_buffer_float');
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.lit = GLU.compile(gl, SHADERS.litVS, SHADERS.litFS, 'lit');
    this.fx = GLU.compile(gl, SHADERS.fxVS, SHADERS.fxFS, 'fx');
    this.shaft = GLU.compile(gl, SHADERS.shaftVS, SHADERS.shaftFS, 'shaft');
    this.bright = GLU.compile(gl, SHADERS.postVS, SHADERS.brightFS, 'bright');
    this.blur = GLU.compile(gl, SHADERS.postVS, SHADERS.blurFS, 'blur');
    this.composite = GLU.compile(gl, SHADERS.postVS, SHADERS.compositeFS, 'composite');
    this.emptyVAO = gl.createVertexArray();
    this.lpBuf = new Float32Array(MAX_LIGHTS * 4);
    this.lcBuf = new Float32Array(MAX_LIGHTS * 3);
    this.initFx();
    this.width = 0;
    this.height = 0;
    this.bloomOn = true;
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    this.fogColor = [0.012, 0.014, 0.02];
    this.fogDensity = 0.022;
  }

  setTextures(albedo, normal) {
    const gl = this.gl;
    this.albedoTex = Tex.upload(gl, albedo, true, this.aniso);
    this.normalTex = Tex.upload(gl, normal, false, this.aniso);
  }

  resize(w, h) {
    const gl = this.gl;
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
    for (const t of [this.msaa, this.resolve, this.b1a, this.b1b, this.b2a, this.b2b, this.b3a, this.b3b]) GLU.deleteTarget(gl, t);
    const ifmt = this.floatOK ? gl.RGBA16F : gl.RGBA8;
    const type = this.floatOK ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    // Multisampled scene buffer
    const msaa = { fbo: gl.createFramebuffer(), rb: gl.createRenderbuffer(), depth: gl.createRenderbuffer() };
    gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.rb);
    if (this.samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, ifmt, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, ifmt, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, msaa.depth);
    if (this.samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, msaa.fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msaa.rb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msaa.depth);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.samples > 1) {
      // Some drivers refuse multisampled float buffers; retry without MSAA.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(msaa.fbo); gl.deleteRenderbuffer(msaa.rb); gl.deleteRenderbuffer(msaa.depth);
      this.samples = 0;
      this.width = 0;
      return this.resize(w, h);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.msaa = msaa;
    this.resolve = GLU.createTarget(gl, w, h, ifmt, gl.RGBA, type, gl.LINEAR);
    const mk = (d) => GLU.createTarget(gl, Math.max(1, w >> d), Math.max(1, h >> d), ifmt, gl.RGBA, type, gl.LINEAR);
    this.b1a = mk(1); this.b1b = mk(1);
    this.b2a = mk(2); this.b2b = mk(2);
    this.b3a = mk(3); this.b3b = mk(3);
  }

  // ---------- frame ----------
  begin(cam, time) {
    const gl = this.gl;
    this.cam = cam;
    this.time = time;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa.fbo);
    gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(this.fogColor[0], this.fogColor[1], this.fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.disable(gl.BLEND);
    this.useLit();
  }

  useLit(proj) {
    const gl = this.gl, p = this.lit, cam = this.cam;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.u.uProj, false, proj || cam.proj);
    gl.uniformMatrix4fv(p.u.uView, false, cam.view);
    gl.uniform3fv(p.u.uCamPos, cam.pos);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.albedoTex);
    gl.uniform1i(p.u.uAlbedo, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.normalTex);
    gl.uniform1i(p.u.uNormalMap, 1);
    gl.uniform3fv(p.u.uFogColor, this.fogColor);
    gl.uniform1f(p.u.uFogDensity, this.fogDensity);
    gl.uniform3fv(p.u.uSpotPos, cam.spotPos || [0, 0, 0]);
    gl.uniform3fv(p.u.uSpotDir, cam.spotDir || [0, 0, -1]);
    gl.uniform3fv(p.u.uSpotCol, cam.spotCol || [0, 0, 0]);
    gl.uniform1f(p.u.uAlpha, 1);
  }

  setLights(lights) {
    const gl = this.gl, p = this.lit;
    const n = Math.min(lights.length, MAX_LIGHTS);
    for (let i = 0; i < n; i++) {
      const l = lights[i];
      this.lpBuf[i * 4] = l.p[0]; this.lpBuf[i * 4 + 1] = l.p[1]; this.lpBuf[i * 4 + 2] = l.p[2]; this.lpBuf[i * 4 + 3] = l.r;
      this.lcBuf[i * 3] = l.col[0]; this.lcBuf[i * 3 + 1] = l.col[1]; this.lcBuf[i * 3 + 2] = l.col[2];
    }
    gl.uniform1i(p.u.uNL, n);
    gl.uniform4fv(p.u.uLP, this.lpBuf);
    gl.uniform3fv(p.u.uLC, this.lcBuf);
  }

  // opts: tint, emis, flash, ambient, lights, alpha
  draw(mesh, model, opts = {}) {
    const gl = this.gl, p = this.lit;
    gl.uniformMatrix4fv(p.u.uModel, false, model);
    gl.uniform3fv(p.u.uTint, opts.tint || [1, 1, 1]);
    gl.uniform3fv(p.u.uEmisColor, opts.emis || [1, 1, 1]);
    gl.uniform3fv(p.u.uFlash, opts.flash || [0, 0, 0]);
    gl.uniform3fv(p.u.uAmbient, opts.ambient || [0, 0, 0]);
    if (opts.lights) this.setLights(opts.lights);
    GLU.drawMesh(gl, mesh);
  }

  // ---------- particles ----------
  initFx() {
    const gl = this.gl;
    this.fxMax = 4096;
    this.fxData = new Float32Array(this.fxMax * 11);
    this.fxVAO = gl.createVertexArray();
    gl.bindVertexArray(this.fxVAO);
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.fxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxData.byteLength, gl.DYNAMIC_DRAW);
    const S = 44;
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, S, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, S, 16); gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, S, 32); gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
  }

  // particles: array of {p, size, col:[r,g,b,a], vel?}. additive=true -> glow, else alpha blend
  drawParticles(list, additive, soft, proj) {
    if (!list.length) return;
    const gl = this.gl, p = this.fx;
    const n = Math.min(list.length, this.fxMax);
    const d = this.fxData;
    for (let i = 0; i < n; i++) {
      const q = list[i], o = i * 11;
      d[o] = q.p[0]; d[o + 1] = q.p[1]; d[o + 2] = q.p[2]; d[o + 3] = q.size;
      d[o + 4] = q.col[0]; d[o + 5] = q.col[1]; d[o + 6] = q.col[2]; d[o + 7] = q.col[3];
      const v = q.stretch ? q.vel : null;
      d[o + 8] = v ? v[0] * q.stretch : 0; d[o + 9] = v ? v[1] * q.stretch : 0; d[o + 10] = v ? v[2] * q.stretch : 0;
    }
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.u.uProj, false, proj || this.cam.proj);
    gl.uniformMatrix4fv(p.u.uView, false, this.cam.view);
    gl.uniform1f(p.u.uSoft, soft || 1.5);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 11);
    gl.enable(gl.BLEND);
    if (additive) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.fxVAO);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
  }

  // Volumetric-looking light shafts (additive cones).
  drawShafts(mesh, shafts) {
    if (!shafts.length) return;
    const gl = this.gl, p = this.shaft;
    gl.useProgram(p.program);
    gl.uniformMatrix4fv(p.u.uProj, false, this.cam.proj);
    gl.uniformMatrix4fv(p.u.uView, false, this.cam.view);
    gl.uniform3fv(p.u.uCamPos, this.cam.pos);
    gl.uniform1f(p.u.uTime, this.time);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    for (const s of shafts) {
      gl.uniformMatrix4fv(p.u.uModel, false, s.model);
      gl.uniform3fv(p.u.uColor, s.col);
      GLU.drawMesh(gl, mesh);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
  }

  clearDepth() {
    const gl = this.gl;
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }

  // ---------- post ----------
  postPass(prog, target, setup) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, target ? target.w : this.width, target ? target.h : this.height);
    gl.useProgram(prog.program);
    setup(prog.u);
    gl.bindVertexArray(this.emptyVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  bindTex(unit, tex) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  }
  blurPass(src, dst, horizontal) {
    this.postPass(this.blur, dst, (u) => {
      this.bindTex(0, src.tex);
      this.gl.uniform1i(u.uTex, 0);
      this.gl.uniform2f(u.uDir, horizontal ? 1 / src.w : 0, horizontal ? 0 : 1 / src.h);
    });
  }

  finish(post) {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.resolve.fbo);
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    if (this.bloomOn) {
      this.postPass(this.bright, this.b1a, (u) => {
        this.bindTex(0, this.resolve.tex);
        gl.uniform1i(u.uTex, 0);
        gl.uniform1f(u.uThreshold, this.floatOK ? 0.9 : 0.7);
      });
      this.blurPass(this.b1a, this.b1b, true);
      this.blurPass(this.b1b, this.b1a, false);
      this.blurPass(this.b1a, this.b2a, true);
      this.blurPass(this.b2a, this.b2b, false);
      this.blurPass(this.b2b, this.b3a, true);
      this.blurPass(this.b3a, this.b3b, false);
    }
    this.postPass(this.composite, null, (u) => {
      this.bindTex(0, this.resolve.tex);
      this.bindTex(1, this.b1a.tex);
      this.bindTex(2, this.b2b.tex);
      this.bindTex(3, this.b3b.tex);
      gl.uniform1i(u.uScene, 0);
      gl.uniform1i(u.uB1, 1);
      gl.uniform1i(u.uB2, 2);
      gl.uniform1i(u.uB3, 3);
      gl.uniform1f(u.uBloom, this.bloomOn ? 0.6 : 0);
      gl.uniform1f(u.uExposure, post.exposure);
      gl.uniform1f(u.uTime, this.time);
      gl.uniform1f(u.uDamage, post.damage);
      gl.uniform1f(u.uAberr, post.aberr);
      gl.uniform1f(u.uDesat, post.desat);
      gl.uniform4fv(u.uFade, post.fade);
      gl.uniform1f(u.uLowHealth, post.lowHealth);
      gl.uniform2f(u.uRes, this.width, this.height);
    });
  }
}
