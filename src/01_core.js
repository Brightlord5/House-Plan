// ================= 01 CORE: constants, helpers, procedural textures, materials =================
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// World units are FEET. x = west→east (road at x<0), z = north→south, y = up.
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches);
const $ = (s) => document.querySelector(s);

const ROAD_Y = -2.5;          // road is ~2.5 ft below the plot
const PLINTH = 1.5;           // house floor 1.5 ft above plot level
const HOUSE = { x0: 3.5, x1: 39.5, z0: 5, z1: 21 };      // house sits on the south boundary
const IN = { x0: 4.25, x1: 38.75, z0: 5.75, z1: 20.25 };
const VER = { x0: 3.5, x1: 39.5, z0: 0.375, z1: 5 };     // raised side verandah (north)
const T_OUT = 0.75, T_IN = 0.375;  // 9" outer, 4.5" partition walls
const WALL_FRONT = 11, WALL_BACK = 9, PURLIN_D = 0.25, DOOR_H = 7, EYE = 5.3;
const GATE = { z0: 1.1, z1: 7.1 };
const GSTEP = { z0: 1.6, z1: 3.3 };                    // pedestrian steps (north part of gate)
const RAMP = { x0: -7.5, z0: 3.4, z1: 6.6 };          // vehicle ramp road → plot (≈1:3)
const FSTEP = { x0: 2, z0: 0.375, z1: 5 };
const BSTEP = { z0: 6.75, z1: 9.75 };
const VBSTEP = { z0: 2.6, z1: 4.9 };
const TOILET = { x0: 39.5, x1: 42.625, z0: 15.0, z1: 20.625 };
const roofUnderY = (x) => PLINTH + WALL_FRONT + (WALL_BACK - WALL_FRONT) * ((x - HOUSE.x0) / (HOUSE.x1 - HOUSE.x0));
const wallTopY = (x) => roofUnderY(x) - PURLIN_D;

let _seed = 1234567;
const rand = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function fmtFt(v) { const tot = Math.round(v * 12); const f = Math.floor(tot / 12), i = tot % 12; return i ? `${f}′${i}″` : `${f}′`; }

function heightAt(x, z) {
  if (x >= HOUSE.x0 && x <= HOUSE.x1 && z >= VER.z0 && z <= HOUSE.z1) return PLINTH;
  if (z >= FSTEP.z0 && z <= FSTEP.z1 && x >= FSTEP.x0 && x < HOUSE.x0) return x >= 2.75 ? 1.0 : 0.5;
  if (x > HOUSE.x1 && x < 41 && ((z >= BSTEP.z0 && z <= BSTEP.z1) || (z >= VBSTEP.z0 && z <= VBSTEP.z1))) return x < 40.25 ? 1.0 : 0.5;
  if (x >= TOILET.x0 && x <= TOILET.x1 && z >= TOILET.z0 + 0.375 && z <= TOILET.z1) return 0.25;
  if (x < 0) {
    if (z >= RAMP.z0 && z <= RAMP.z1 && x >= RAMP.x0) return ROAD_Y + (x - RAMP.x0) / -RAMP.x0 * -ROAD_Y;
    if (z >= GSTEP.z0 && z <= GSTEP.z1 && x >= -1.875) return x < -1.25 ? -1.875 : x < -0.625 ? -1.25 : -0.625;
    return ROAD_Y;
  }
  return 0;
}

// ---------- periodic value noise ----------
function makeNoise(seed) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const perm = new Uint16Array(512), vals = new Float32Array(256);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) vals[i] = r();
  const h = (x, y) => vals[perm[perm[x & 255] + (y & 255)]];
  function n2(x, y, px, py) {
    py = py || px;
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, px, py, oct = 5) {
    let sum = 0, amp = 0.5, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) { sum += amp * n2(x * f, y * f, px * f, py * f); norm += amp; amp *= 0.5; f *= 2; }
    return sum / norm;
  }
  return { n2, fbm };
}
const N = makeNoise(7);

// ---------- geometry helpers ----------
function boxUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal; const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = z; v = y; } else if (ay >= az) { u = x; v = z; } else { u = x; v = y; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
function boxGeo(x0, x1, y0, y1, z0, z1, topFn) {
  if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (topFn) {
    const p = g.attributes.position, mid = (y0 + y1) / 2;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > mid) p.setY(i, topFn(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
  }
  return boxUV(g);
}
function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
function bx(parent, mat, x0, x1, y0, y1, z0, z1, cast = true) { const m = mesh(boxGeo(x0, x1, y0, y1, z0, z1), mat, cast); parent.add(m); return m; }
function boxC(w, h, d, mat, x = 0, y = 0, z = 0) { const m = mesh(boxUV(new THREE.BoxGeometry(w, h, d)), mat); m.position.set(x, y, z); return m; }
function rbox(w, h, d, r, mat, x = 0, y = 0, z = 0) { const m = mesh(boxUV(new RoundedBoxGeometry(w, h, d, 3, r)), mat); m.position.set(x, y, z); return m; }
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return m; }
function mergeTo(parent, geos, mat, cast = true) { if (!geos.length) return null; const m = mesh(mergeGeometries(geos), mat, cast); parent.add(m); return m; }

// ---------- procedural textures ----------
function canvasTex(size, draw, { srgb = true, world = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'); draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / world, 1 / world);
  return t;
}
function pixelTex(size, fn, opts) {
  return canvasTex(size, (ctx, s) => {
    const img = ctx.createImageData(s, s), d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const o = (y * s + x) * 4; const c = fn(x / s, y / s, x, y);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c.length > 3 ? c[3] : 255;
    }
    ctx.putImageData(img, 0, 0);
  }, opts);
}

const TEX = {};
function buildTextures() {
  TEX.plaster = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 6, v * 6, 6, 6, 5), b = N.n2(u * 160, v * 160, 160, 160);
    const g = 212 + a * 36 + b * 9; return [g, g, g - 1];
  }, { world: 5 });
  TEX.plasterExt = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 6, v * 6, 6, 6, 5), b = N.n2(u * 160, v * 160, 160, 160);
    const s = N.fbm(u * 32, v * 2, 32, 2, 3); const st = ss(0.52, 0.8, s) * 30;
    const g = 216 + a * 32 + b * 10 - st; return [g, g - 1, g - 4];
  }, { world: 8 });
  TEX.bump = pixelTex(256, (u, v) => { const g = N.fbm(u * 32, v * 32, 32, 32, 3) * 255; return [g, g, g]; }, { srgb: false, world: 2 });
  TEX.soil = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 5, v * 5, 5, 5, 6), g = N.n2(u * 220, v * 220, 220, 220), l = N.fbm(u * 18 + 7, v * 18, 18, 18, 3);
    let r = 128 + a * 60 + g * 30, gg = 104 + a * 48 + g * 24, b = 78 + a * 34 + g * 16;
    const k = ss(0.6, 0.7, l); r -= 42 * k; gg -= 36 * k; b -= 30 * k;
    const leaf = N.n2(u * 90 + 3, v * 90, 90, 90); if (leaf > 0.83) { r = 96; gg = 70; b = 46; }
    return [r, gg, b];
  }, { world: 9 });
  TEX.grass = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 5, v * 5, 5, 5, 6), g = N.n2(u * 240, v * 240, 240, 240), m = N.fbm(u * 3 + 9, v * 3, 3, 3, 4);
    const gr = ss(0.42, 0.62, m);
    const soil = [130 + a * 50, 108 + a * 40, 80 + a * 30];
    const grass = [70 + a * 40 + g * 30, 98 + a * 50 + g * 40, 44 + a * 20 + g * 10];
    return [lerp(soil[0], grass[0], gr), lerp(soil[1], grass[1], gr), lerp(soil[2], grass[2], gr)];
  }, { world: 12 });
  TEX.road = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 4, v * 4, 4, 4, 6), g = N.n2(u * 260, v * 260, 260, 260), p = N.n2(u * 70, v * 70, 70, 70);
    let c = 150 + a * 50 + g * 25; if (p > 0.82) c -= 35;
    return [c + 12, c + 2, c - 14];
  }, { world: 14 });
  TEX.concrete = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 6, v * 6, 6, 6, 5), g = N.n2(u * 200, v * 200, 200, 200), s = N.fbm(u * 16, v * 2, 16, 2, 3), q = N.n2(u * 120 + 5, v * 120, 120, 120);
    let c = 132 + a * 50 + g * 18 - ss(0.55, 0.78, s) * 45; if (q > 0.8) c -= 40; if (q < 0.12) c += 25;
    const moss = ss(0.6, 0.75, N.fbm(u * 8 + 3, v * 8, 8, 8, 4));
    return [c - moss * 30, c - moss * 10, c - 6 - moss * 30];
  }, { world: 6 });
  // vitrified 2'x2' floor tiles (canvas = 8 ft)
  TEX.tile = canvasTex(1024, (ctx, s) => {
    const t = s / 4, img = ctx.createImageData(s, s), d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const tx = Math.floor(x / t), ty = Math.floor(y / t), sd = ((tx * 7 + ty * 13) % 11) / 11;
      const u = x / s, v = y / s;
      const vein = Math.abs(Math.sin((u * 3 + v * 2) * 6.283 * 2 + N.fbm(u * 4, v * 4, 4, 4, 3) * 9 + sd * 10));
      const k = Math.pow(1 - vein, 16) * 14, n = N.n2(u * 300, v * 300, 300, 300) * 6, cl = N.fbm(u * 8, v * 8, 8, 8, 2) * 10;
      const base = 230 - sd * 7 + cl - 5;
      const o = (y * s + x) * 4; const gx = x % t, gy = y % t;
      if (gx < 2 || gy < 2) { d[o] = 176; d[o + 1] = 166; d[o + 2] = 152; }
      else { d[o] = base - k + n; d[o + 1] = base - 7 - k + n; d[o + 2] = base - 19 - k * 0.8 + n; }
      d[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, { world: 8 });
  TEX.tileRough = canvasTex(256, (ctx, s) => {
    ctx.fillStyle = 'rgb(38,38,38)'; ctx.fillRect(0, 0, s, s); ctx.fillStyle = 'rgb(235,235,235)';
    const t = s / 4; for (let i = 0; i < 4; i++) { ctx.fillRect(i * t, 0, 1.2, s); ctx.fillRect(0, i * t, s, 1.2); }
  }, { srgb: false, world: 8 });
  // bathroom wall tiles 1' x 1.5' (canvas = 3 ft)
  TEX.bathWall = canvasTex(512, (ctx, s) => {
    const tw = s / 3, th = s / 2;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const v = 236 + ((i * 3 + j * 5) % 4) * 3; ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`; ctx.fillRect(i * tw, j * th, tw, th);
      ctx.fillStyle = 'rgba(160,190,210,0.10)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(i * tw + rand() * tw, j * th + rand() * th, 20 + rand() * 30, 6, rand() * 3, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = '#c9c4bb'; for (let i = 0; i <= 3; i++) ctx.fillRect(i * tw - 1, 0, 2, s); for (let j = 0; j <= 2; j++) ctx.fillRect(0, j * th - 1, s, 2);
  }, { world: 3 });
  TEX.bathFloor = pixelTex(512, (u, v, x, y) => {
    const t = 128; if (x % t < 2 || y % t < 2) return [110, 104, 96];
    const n = N.n2(u * 260, v * 260, 260, 260) * 30, a = N.fbm(u * 8, v * 8, 8, 8, 3) * 20;
    const c = 130 + n + a; return [c + 8, c, c - 10];
  }, { world: 4 });
  TEX.dado = canvasTex(512, (ctx, s) => {
    const t = s / 2; ctx.fillStyle = '#f4f1ec'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      if ((i + j) % 2 === 0) {
        const cx = i * t + t / 2, cy = j * t + t / 2; ctx.fillStyle = '#c96f8a';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + Math.cos(k * 1.5708) * 26, cy + Math.sin(k * 1.5708) * 26, 24, 12, k * 1.5708, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#e9b949'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7da36b'; ctx.lineWidth = 3; ctx.strokeRect(i * t + 18, j * t + 18, t - 36, t - 36);
      }
    }
    ctx.fillStyle = '#bdb6ab'; for (let i = 0; i <= 2; i++) { ctx.fillRect(i * t - 1, 0, 2, s); ctx.fillRect(0, i * t - 1, s, 2); }
  }, { world: 2 });
  TEX.granite = pixelTex(512, (u, v) => {
    const a = N.n2(u * 260, v * 260, 260, 260), b = N.n2(u * 90 + 3, v * 90, 90, 90), c = N.fbm(u * 8, v * 8, 8, 8, 3);
    let g = 20 + c * 20; if (a > 0.8) g += (a - 0.8) * 650;
    if (b > 0.82) return [g + 45, g + 26, g + 16];
    return [g, g, g + 3];
  }, { world: 3 });
  TEX.stone = pixelTex(256, (u, v) => {
    const a = N.fbm(u * 6, v * 6, 6, 6, 4), g = N.n2(u * 120, v * 120, 120, 120);
    const c = 120 + a * 50 + g * 20; return [c - 8, c, c + 10];
  }, { world: 4 });
  TEX.teak = pixelTex(512, (u, v) => {
    const w = N.fbm(u * 3, v * 24, 3, 24, 4); const ring = Math.sin((u * 14 + w * 5) * Math.PI) * 0.5 + 0.5; const f = N.n2(u * 400, v * 20, 400, 20);
    const k = 0.62 + ring * 0.25 + f * 0.13; return [150 * k + 18, 84 * k + 8, 40 * k + 4];
  }, { world: 3 });
  TEX.laminate = pixelTex(512, (u, v) => {
    const w = N.fbm(u * 3, v * 16, 3, 16, 4); const ring = Math.sin((u * 10 + w * 4) * Math.PI) * 0.5 + 0.5; const f = N.n2(u * 400, v * 20, 400, 20);
    const k = 0.78 + ring * 0.14 + f * 0.08; return [205 * k, 168 * k, 124 * k];
  }, { world: 4 });
  TEX.asb = pixelTex(512, (u, v) => {
    const a = N.fbm(u * 8, v * 8, 8, 8, 5), l = N.fbm(u * 20 + 11, v * 20, 20, 20, 4), s = N.fbm(u * 2, v * 40, 2, 40, 3);
    let g = 148 + a * 36 - ss(0.5, 0.75, s) * 26;
    const lich = ss(0.62, 0.74, l); let r = g - lich * 70, gg = g - lich * 66, b = g - 5 - lich * 58;
    if ((v * 2) % 1 < 0.004) { r -= 25; gg -= 25; b -= 25; }
    return [r, gg, b];
  }, { world: 7 });
  TEX.fabricBed = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#d9849b'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#c56b84'; for (let i = 0; i < 8; i++) ctx.fillRect(0, i * 64, s, 10);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const cx = i * 128 + 64, cy = j * 128 + 64 + (i % 2) * 20; ctx.fillStyle = '#fff3f0';
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(cx + Math.cos(k * 1.2566) * 16, cy + Math.sin(k * 1.2566) * 16, 13, 7, k * 1.2566, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
    }
  }, { world: 2.5 });
  TEX.sofa = pixelTex(256, (u, v, x, y) => {
    const n = N.n2(u * 128, v * 128, 128, 128) * 18; const weave = ((x + y) % 4 < 2) ? 8 : 0;
    return [96 + n + weave, 36 + n * 0.5 + weave * 0.4, 42 + n * 0.5 + weave * 0.4];
  }, { world: 1 });
  TEX.rug = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#8f2f34'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#e9c27a'; ctx.lineWidth = 6;
    for (let i = -4; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 96, 0); ctx.lineTo(i * 96 + s, s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i * 96 + s, 0); ctx.lineTo(i * 96, s); ctx.stroke(); }
    ctx.fillStyle = '#1f3c5a'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { ctx.beginPath(); ctx.arc(i * 96 + 48, j * 96, 10, 0, 7); ctx.fill(); }
  }, { world: 3 });
  TEX.tv = canvasTex(512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#5aa6e0'); g.addColorStop(0.55, '#f7d8a8'); g.addColorStop(0.56, '#4d8a3e'); g.addColorStop(1, '#2f5f2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(s * 0.7, s * 0.4, 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#2d6f9f'; ctx.beginPath(); ctx.moveTo(0, s * 0.75); ctx.quadraticCurveTo(s * 0.5, s * 0.62, s, s * 0.8); ctx.lineTo(s, s * 0.9); ctx.quadraticCurveTo(s * 0.5, s * 0.72, 0, s * 0.85); ctx.fill();
    ctx.fillStyle = '#1e4d1b'; for (let i = 0; i < 9; i++) { const x = i * 60 + 10; ctx.beginPath(); ctx.moveTo(x, s * 0.58); ctx.lineTo(x + 8, s * 0.3); ctx.lineTo(x + 16, s * 0.58); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, s - 60, s, 60); ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('Karlapalem • Live', 20, s - 20);
  });
  TEX.leaves = canvasTex(512, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    for (let i = 0; i < 170; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * s * 0.38;
      const x = s / 2 + Math.cos(a) * rr, y = s / 2 + Math.sin(a) * rr, L = s * (0.06 + rand() * 0.05);
      ctx.save(); ctx.translate(x, y); ctx.rotate(rand() * Math.PI * 2);
      const g = 55 + rand() * 70 | 0; ctx.fillStyle = `rgb(${25 + rand() * 35 | 0},${g},${15 + rand() * 25 | 0})`;
      ctx.beginPath(); ctx.ellipse(0, 0, L, L * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(210,235,160,.3)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.restore();
    }
  });
  TEX.frond = canvasTex(512, (ctx, s) => {
    ctx.clearRect(0, 0, s, s); ctx.lineCap = 'round';
    for (let x = 14; x < s - 6; x += 7) {
      const t = x / s, L = s * 0.42 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7) + 6;
      const g = 85 + (x * 7 % 50); ctx.strokeStyle = `rgb(${50 + (x % 30)},${g + 30},${30})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, s / 2); ctx.lineTo(x + L * 0.55, s / 2 - L); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, s / 2); ctx.lineTo(x + L * 0.55, s / 2 + L); ctx.stroke();
    }
    ctx.strokeStyle = '#8a7a3a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
  });
  TEX.grassCard = canvasTex(256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    for (let i = 0; i < 46; i++) {
      const x = s * (0.15 + rand() * 0.7), h = s * (0.4 + rand() * 0.55), bend = (rand() - 0.5) * s * 0.35;
      ctx.strokeStyle = `rgb(${70 + rand() * 60 | 0},${100 + rand() * 60 | 0},${30 + rand() * 30 | 0})`; ctx.lineWidth = 2 + rand() * 3;
      ctx.beginPath(); ctx.moveTo(x, s); ctx.quadraticCurveTo(x + bend * 0.3, s - h * 0.6, x + bend, s - h); ctx.stroke();
    }
  });
}

const MAT = {};
function std(o) { return new THREE.MeshStandardMaterial(o); }
function buildMaterials() {
  MAT.ext = std({ map: TEX.plasterExt, bumpMap: TEX.bump, bumpScale: 1.2, color: 0xf6f0e8, roughness: 0.95 });
  MAT.band = std({ map: TEX.plasterExt, bumpMap: TEX.bump, bumpScale: 1.2, color: 0xe07f9d, roughness: 0.9 });
  MAT.int = std({ map: TEX.plaster, bumpMap: TEX.bump, bumpScale: 0.6, color: 0xf7eedd, roughness: 0.93, envMapIntensity: 0.45 });
  MAT.intBed = std({ map: TEX.plaster, bumpMap: TEX.bump, bumpScale: 0.6, color: 0xf6e1d6, roughness: 0.93, envMapIntensity: 0.6 });
  MAT.intKit = std({ map: TEX.plaster, bumpMap: TEX.bump, bumpScale: 0.6, color: 0xf8f6ef, roughness: 0.93, envMapIntensity: 0.6 });
  MAT.plinth = std({ map: TEX.concrete, color: 0xa4564a, roughness: 0.9 });
  MAT.tile = std({ map: TEX.tile, roughnessMap: TEX.tileRough, roughness: 1, envMapIntensity: 0.8 });
  MAT.bathWall = std({ map: TEX.bathWall, roughness: 0.14, envMapIntensity: 0.7 });
  MAT.bathFloor = std({ map: TEX.bathFloor, roughness: 0.7, envMapIntensity: 0.6 });
  MAT.dado = std({ map: TEX.dado, roughness: 0.16, envMapIntensity: 0.7 });
  MAT.granite = std({ map: TEX.granite, roughness: 0.22, envMapIntensity: 0.8 });
  MAT.graniteStep = std({ map: TEX.stone, color: 0xc9c6c0, roughness: 0.6 });
  MAT.cuddapah = std({ map: TEX.stone, roughness: 0.55, color: 0x8d97a3 });
  MAT.teak = std({ map: TEX.teak, roughness: 0.5 });
  MAT.teakDark = std({ map: TEX.teak, color: 0xa8826a, roughness: 0.55 });
  MAT.laminate = std({ map: TEX.laminate, roughness: 0.42 });
  MAT.pvc = std({ color: 0xd8d3c9, roughness: 0.45 });
  MAT.metalDark = std({ color: 0x24272a, metalness: 0.55, roughness: 0.45 });
  MAT.metalGrey = std({ color: 0x6e6a66, metalness: 0.45, roughness: 0.6 });
  MAT.steel = std({ color: 0x9aa1a7, metalness: 0.55, roughness: 0.35 });
  MAT.chrome = std({ color: 0xe8e8e8, metalness: 1, roughness: 0.12 });
  MAT.brass = std({ color: 0xc9a54c, metalness: 1, roughness: 0.28 });
  MAT.asb = std({ map: TEX.asb, roughness: 0.93, side: THREE.DoubleSide, color: 0xffffff });
  MAT.glass = std({ color: 0x9db4bd, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, depthWrite: false });
  MAT.frosted = std({ color: 0xdfe8ea, transparent: true, opacity: 0.75, roughness: 0.4 });
  MAT.soil = std({ map: TEX.soil, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  MAT.grass = std({ map: TEX.grass, roughness: 1 });
  MAT.road = std({ map: TEX.road, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  MAT.concrete = std({ map: TEX.concrete, roughness: 0.92 });
  MAT.ceramic = std({ color: 0xf6f6f3, roughness: 0.1, envMapIntensity: 0.8 });
  MAT.blackPlastic = std({ color: 0x1b1c1d, roughness: 0.4 });
  MAT.whitePlastic = std({ color: 0xf1efe9, roughness: 0.35 });
  MAT.fabricBed = std({ map: TEX.fabricBed, roughness: 0.9 });
  MAT.mattress = std({ color: 0xece6da, roughness: 0.9 });
  MAT.pillow = std({ color: 0xf3eee6, roughness: 0.9 });
  MAT.sofa = std({ map: TEX.sofa, roughness: 0.95 });
  MAT.rug = std({ map: TEX.rug, roughness: 1 });
  MAT.almirah = std({ color: 0x7f8b93, metalness: 0.35, roughness: 0.4 });
  MAT.tank = std({ color: 0x1c1e1f, roughness: 0.55 });
  MAT.redPlastic = std({ color: 0xa8302b, roughness: 0.45 });
  MAT.bluePlastic = std({ color: 0x2f62b0, roughness: 0.45 });
  MAT.lpg = std({ color: 0xb3241c, metalness: 0.3, roughness: 0.35 });
  MAT.tvScreen = std({ color: 0x050505, roughness: 0.15, metalness: 0.3, emissive: 0xffffff, emissiveMap: TEX.tv, emissiveIntensity: 0 });
  MAT.tubeOff = std({ color: 0xf4f4f0, roughness: 0.3, emissive: 0xfff6e8, emissiveIntensity: 0 });
  MAT.leaves = std({ map: TEX.leaves, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 });
  MAT.frond = std({ map: TEX.frond, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  MAT.grassCard = std({ map: TEX.grassCard, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1 });
  MAT.bark = std({ map: TEX.concrete, color: 0x6b5644, roughness: 1 });
  MAT.palmBark = std({ map: TEX.concrete, color: 0x8a7a66, roughness: 1 });
  MAT.nbGlass = std({ color: 0x2a3338, roughness: 0.12, metalness: 0.4 });
  MAT.wire = new THREE.LineBasicMaterial({ color: 0x222222 });
  MAT.gutter = std({ color: 0x8d8f8c, roughness: 0.5 });
  MAT.tin = std({ color: 0x55655a, metalness: 0.4, roughness: 0.55 });
}

// ---------- real CC0 photo textures (Poly Haven), loaded when served over http ----------
const REAL = {};
function loadImg(url) { return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; }); }
async function loadRealTextures() {
  if (location.protocol === 'file:') return;
  const names = ['white_stucco', 'dark_wood', 'brown_mud_leaves_01', 'sparse_grass', 'stony_dirt_path', 'concrete_floor_worn_001', 'anti_skid_tiles', 'asbestos_sheet'];
  await Promise.all(names.map(async (n) => {
    const [diff, nor, rough] = await Promise.all(['diff', 'nor', 'rough'].map((m) => loadImg(`assets/tex/${n}_${m}.jpg`)));
    if (diff) REAL[n] = { diff, nor, rough };
  }));
}
function realTex(src, world, srgb = true, rot = 0) {
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
  t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / world, 1 / world); if (rot) { t.center.set(0.5, 0.5); t.rotation = rot; }
  return t;
}
// recolour an image to a target mean brightness (keeps the real detail, lets us choose the tone)
function levels(img, mean, contrast = 1, tint = [1, 1, 1]) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, c.width, c.height), d = id.data; let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  const m0 = sum / (d.length / 4);
  for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; const v = mean + (l - m0) * contrast; d[i] = v * tint[0]; d[i + 1] = v * tint[1]; d[i + 2] = v * tint[2]; }
  x.putImageData(id, 0, 0); return c;
}
function applyReal(mat, name, world, { rot = 0, normal = 0.8, rough = 1, diff = null } = {}) {
  const R = REAL[name]; if (!R) return false;
  mat.map = realTex(diff ? diff(R.diff) : R.diff, world, true, rot);
  if (R.nor) { mat.normalMap = realTex(R.nor, world, false, rot); mat.normalScale.set(normal, normal); }
  if (R.rough) { mat.roughnessMap = realTex(R.rough, world, false, rot); mat.roughness = rough; }
  mat.bumpMap = null; mat.needsUpdate = true; return true;
}
function applyRealMaterials() {
  const stucco = (m) => applyReal(m, 'white_stucco', 6.5, { normal: 0.5, diff: (im) => levels(im, 236, 1.6) });
  ['ext', 'band', 'int', 'intBed', 'intKit'].forEach((k) => stucco(MAT[k]));
  applyReal(MAT.teak, 'dark_wood', 4, { rot: Math.PI / 2, normal: 0.6, rough: 0.8 });
  applyReal(MAT.teakDark, 'dark_wood', 4, { rot: Math.PI / 2, normal: 0.6, rough: 0.85 });
  applyReal(MAT.soil, 'brown_mud_leaves_01', 5, { normal: 1 });
  applyReal(MAT.grass, 'sparse_grass', 6.5, { normal: 1 });
  applyReal(MAT.road, 'stony_dirt_path', 7, { normal: 1 });
  applyReal(MAT.concrete, 'concrete_floor_worn_001', 6, { normal: 0.8 });
  applyReal(MAT.plinth, 'concrete_floor_worn_001', 6, { normal: 0.8 });
  applyReal(MAT.bathFloor, 'anti_skid_tiles', 5.9, { normal: 0.8, rough: 0.9 });
  applyReal(MAT.asb, 'asbestos_sheet', 6.5, { normal: 0.7, diff: (im) => levels(im, 178, 1.3, [1, 0.99, 0.96]) });
}

// ---------- merge static meshes into a few big ones (far fewer draw calls) ----------
function mergeStatic(root, skip = () => false) {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), remove = [];
  const visit = (o) => {
    if (o !== root && (o.userData.noMerge || o.userData.interact || skip(o))) return;
    if (o.isMesh && !o.isInstancedMesh && o.visible) {
      const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g0 = o.geometry;
      const parts = Array.isArray(o.material) && g0.groups.length ? g0.groups.map((gr) => ({ mat: mats[gr.materialIndex], geo: subGeo(g0, gr.start, gr.count) })) : [{ mat: mats[0], geo: g0.index ? g0.toNonIndexed() : g0.clone() }];
      for (const { mat, geo } of parts) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', geo.attributes.position.clone()); g.setAttribute('normal', geo.attributes.normal.clone());
        g.setAttribute('uv', geo.attributes.uv ? geo.attributes.uv.clone() : new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        g.applyMatrix4(m);
        const key = mat.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
        if (!buckets.has(key)) buckets.set(key, { mat, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
        buckets.get(key).geos.push(g);
      }
      remove.push(o);
    }
    o.children.forEach(visit);
  };
  visit(root);
  remove.forEach((o) => { o.parent.remove(o); });
  for (const b of buckets.values()) { const m = mesh(mergeGeometries(b.geos), b.mat, b.cast, b.recv); root.add(m); }
}
function subGeo(g, start, count) {
  const out = new THREE.BufferGeometry(), idx = g.index;
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name]; if (!a) continue; const n = a.itemSize, arr = new Float32Array(count * n);
    for (let i = 0; i < count; i++) { const v = idx ? idx.getX(start + i) : start + i; for (let k = 0; k < n; k++) arr[i * n + k] = a.array[v * n + k]; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  return out;
}

function applyExterior(mode) {
  if (mode === 'pink') { MAT.ext.color.set(0xf2c3cf); MAT.band.color.set(0xfbf5ee); }
  else { MAT.ext.color.set(0xf6f0e8); MAT.band.color.set(0xe07f9d); }
}

// Generic hinged part (doors, shutters, cupboards). Leaf geometry is built in local +X from the pivot.
function isShown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
// colliders for every free-standing piece in a group (furniture, plants, chairs, vehicles)
function autoColliders(list, group, floorY = 0) {
  group.updateWorldMatrix(true, true);
  const b = new THREE.Box3();
  for (const c of group.children) {
    b.setFromObject(c);
    if (b.isEmpty() || b.max.y - b.min.y < 0.4 || b.min.y > floorY + 4) continue;
    list.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, active: () => isShown(group) });
  }
}
function swingSign(rotY, nx, nz) { const dx = -Math.sin(rotY), dz = -Math.cos(rotY); return (dx * nx + dz * nz) >= 0 ? 1 : -1; }
function makeHinge(H, parent, { pos, rotY, sgn, max = 1.6, build, label = 'door', collider = null, speed = 1.8 }) {
  const pivot = new THREE.Group(); pivot.position.set(pos[0], pos[1], pos[2]); pivot.rotation.y = rotY; parent.add(pivot);
  build(pivot);
  const h = { pivot, base: rotY, sgn, max, open: 0, target: 0, collider, label, speed };
  h.action = () => { h.target = h.target > 0.5 ? 0 : 1; };
  h.text = () => (h.target > 0.5 ? 'Close ' : 'Open ') + h.label;
  pivot.traverse((o) => { if (o.isMesh) o.userData.interact = h; });
  // leaf width (for the collider of the open leaf)
  let lw = 0; pivot.children.forEach((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); lw = Math.max(lw, o.position.x + o.geometry.boundingBox.max.x); } });
  h.lw = lw;
  h.leafCol = { x0: 0, x1: 0, z0: 0, z1: 0, active: () => h.open > 0.03 && isShown(pivot) };
  H.colliders.push(h.leafCol);
  H.hinges.push(h);
  return h;
}
