
// ================= 05 APP: renderer, sky, controls, interaction, UI =================
const state = { mode: 'walk', layout: '1bhk', time: 10.5, rain: false, quality: 'low', labels: false, roof: true, measure: false, started: false, showMap: true, autoHud: IS_TOUCH || innerWidth <= 700, hudHidden: false };
if (IS_TOUCH) document.body.classList.add('touch');

const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const shadowDirty = () => { renderer.shadowMap.needsUpdate = true; };
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.15, 5000); camera.rotation.order = 'YXZ';
const labelRenderer = new CSS2DRenderer({ element: $('#labels') }); labelRenderer.setSize(innerWidth, innerHeight);

const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 6; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.8;
const envScene = new THREE.Scene(); const envSky = new Sky(); envSky.scale.setScalar(1000); envScene.add(envSky);
const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x5a4a38, side: THREE.DoubleSide });
const envGround = new THREE.Mesh(new THREE.CircleGeometry(900, 32), envGroundMat); envGround.rotation.x = -HP; envGround.position.y = -5; envScene.add(envGround);
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;

const sun = new THREE.DirectionalLight(0xfff1dc, 3); sun.castShadow = true;
const SC = sun.shadow.camera; SC.left = -48; SC.right = 48; SC.top = 48; SC.bottom = -48; SC.near = 1; SC.far = 400;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
sun.target.position.set(21, 0, 10.5); scene.add(sun, sun.target);
const moon = new THREE.DirectionalLight(0x8ea6ff, 0); moon.position.set(-60, 120, 80); scene.add(moon);
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6b5a44, 0.3); scene.add(hemi);
scene.fog = new THREE.Fog(0xcfd8de, 160, 1100);

// stars
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 1600; i++) { const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - u * u); if (u < 0.05) continue; sp.push(Math.cos(a) * r * 1800, u * 1800, Math.sin(a) * r * 1800); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); scene.add(stars);

// rain
const RAIN_N = IS_TOUCH ? 2500 : 6000; const rainPos = new Float32Array(RAIN_N * 6);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab4bf, transparent: true, opacity: 0.45 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
const rainSeed = new Float32Array(RAIN_N * 3); for (let i = 0; i < RAIN_N; i++) { rainSeed[i * 3] = rand() * 80 - 40; rainSeed[i * 3 + 1] = rand() * 40; rainSeed[i * 3 + 2] = rand() * 80 - 40; }

// post-processing
let composer = null, gtao = null;
function setupComposer() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.2, thickness: 1.5, scale: 1.1, samples: 8 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
  gtao.blendIntensity = 0.9;
  composer.addPass(gtao); composer.addPass(new OutputPass());
}
function applyQuality() {
  const hi = state.quality === 'high';
  setDpr(hi ? DPR_HI : DPR_LO);
  sun.shadow.mapSize.set(hi ? 4096 : 2048, hi ? 4096 : 2048);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  shadowDirty();
  if (hi && !composer) setupComposer();
  onResize();
}

let S, H = null;
const orbit = new OrbitControls(camera, canvas); orbit.enabled = false; orbit.enableDamping = true; orbit.maxPolarAngle = 1.5; orbit.minDistance = 8; orbit.maxDistance = 220; orbit.target.set(20, 2, 10.5); orbit.addEventListener('change', () => { lastMove = performance.now(); });
const player = { x: -14, z: 4, y: ROAD_Y + EYE, yaw: -HP, pitch: 0 };

function setLayout(key) {
  if (H) {
    scene.remove(H.group);
    H.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    H.labels.children.forEach((l) => l.element.remove());
  }
  state.layout = key; H = buildHouse(key); scene.add(H.group);
  H.furn.visible = $('#tFurn').checked; H.labels.visible = state.labels || state.mode === 'overview';
  H.roof.visible = state.roof && state.mode !== 'overview';
  if ($('#tLights').checked) H.rooms.forEach((r) => setRoom(r, true));
  shadowDirty();
  // un-stick player if a wall now occupies their spot
  if (blocked(player.x, player.z)) { player.x = 8; player.z = 2.7; }
  drawMapBase();
}

// ---------- time of day ----------
let envTimer = 0;
function setTime(h) {
  state.time = h;
  const t = (h - 6) / 12, ang = Math.PI * t, maxEl = THREE.MathUtils.degToRad(74);
  const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang) * Math.sin(maxEl), Math.sin(ang) * Math.cos(maxEl) * 0.9 + 0.12).normalize();
  const day = ss(-0.04, 0.16, dir.y), low = 1 - ss(0.05, 0.4, dir.y);
  su.sunPosition.value.copy(dir); envSky.material.uniforms.sunPosition.value.copy(dir);
  const rk = state.rain ? 1 : 0;
  su.turbidity.value = envSky.material.uniforms.turbidity.value = state.rain ? 16 : 6;
  su.rayleigh.value = envSky.material.uniforms.rayleigh.value = state.rain ? 3.5 : 1.4;
  su.mieCoefficient.value = envSky.material.uniforms.mieCoefficient.value = 0.005;
  sun.position.copy(sun.target.position).addScaledVector(dir, 200);
  sun.intensity = 3.4 * day * (state.rain ? 0.12 : 1);
  sun.color.setRGB(1, lerp(0.94, 0.68, low), lerp(0.86, 0.45, low));
  moon.intensity = (1 - day) * 0.35;
  hemi.intensity = (0.08 + 0.32 * day) * (state.rain ? 1.4 : 1);
  scene.environmentIntensity = (0.04 + 0.55 * day) * (state.rain ? 0.65 : 1);
  envGroundMat.color.setRGB(0.35 * day + 0.01, 0.29 * day + 0.01, 0.22 * day + 0.012);
  starMat.opacity = (1 - day) * (state.rain ? 0 : 0.9);
  state.exposure = lerp(1.35, 0.72, day); renderer.toneMappingExposure = state.exposure;
  const fogDay = new THREE.Color(state.rain ? 0x9aa3aa : 0xd3dde4), fogDusk = new THREE.Color(0xe0b48f), fogNight = new THREE.Color(0x0b1020);
  const fc = fogDay.clone().lerp(fogDusk, low * day * (state.rain ? 0 : 0.7)).lerp(fogNight, 1 - day);
  scene.fog.color.copy(fc); scene.fog.near = state.rain ? 40 : 160; scene.fog.far = state.rain ? 320 : 1100;
  const night = day < 0.35;
  S.nightLights.forEach((n) => { n.light.intensity = night ? n.k : 0; n.mat.emissiveIntensity = night ? 3 : 0; });
  MAT.soil.roughness = MAT.grass.roughness = MAT.road.roughness = state.rain ? 0.45 : 0.97;
  MAT.soil.color.setScalar(state.rain ? 0.72 : 1); MAT.road.color.setScalar(state.rain ? 0.75 : 1); MAT.asb.color.setScalar(state.rain ? 0.8 : 1);
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60) % 60;
  $('#timeVal').textContent = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  clearTimeout(envTimer); envTimer = setTimeout(updateEnv, 120);
  shadowDirty();
}
function updateEnv() {
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 0.1, 3000); scene.environment = envRT.texture;
}

// ---------- collision ----------
const RADIUS = 0.75;
function activeCols() { const a = []; for (const c of S.colliders) if (!c.active || c.active()) a.push(c); if (H) for (const c of H.colliders) if (!c.active || c.active()) a.push(c); return a; }
function blocked(x, z) { for (const c of activeCols()) if (x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS) { const cx = Math.max(c.x0, Math.min(x, c.x1)), cz = Math.max(c.z0, Math.min(z, c.z1)); if ((x - cx) ** 2 + (z - cz) ** 2 < RADIUS * RADIUS) return true; } return false; }
function move(dx, dz) {
  const cols = activeCols(); const h0 = heightAt(player.x, player.z);
  const tryAxis = (nx, nz) => {
    if (heightAt(nx, nz) - h0 > 0.9) return false;
    for (const c of cols) {
      const cx = Math.max(c.x0, Math.min(nx, c.x1)), cz = Math.max(c.z0, Math.min(nz, c.z1));
      const dn = (nx - cx) ** 2 + (nz - cz) ** 2;
      if (dn >= RADIUS * RADIUS) continue;
      // already overlapping (e.g. a door swung into you): allow moves that back away
      const ox = Math.max(c.x0, Math.min(player.x, c.x1)), oz = Math.max(c.z0, Math.min(player.z, c.z1));
      const dc = (player.x - ox) ** 2 + (player.z - oz) ** 2;
      if (dc < RADIUS * RADIUS && dn > dc + 1e-6) continue;
      return false;
    }
    return true;
  };
  if (tryAxis(player.x + dx, player.z)) player.x += dx;
  if (tryAxis(player.x, player.z + dz)) player.z += dz;
  player.x = Math.max(-80, Math.min(90, player.x)); player.z = Math.max(-90, Math.min(110, player.z));
}

// ---------- input ----------
const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (state.mode === 'tour' && !['ShiftLeft', 'ShiftRight'].includes(e.code)) setMode('walk');
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyM') setMapVisible(!state.showMap);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('click', (e) => {
  if (!state.started) return;
  if (state.mode === 'walk' && !IS_TOUCH) {
    if (document.pointerLockElement !== canvas) { lockPointer(); return; }
    if (state.measure) { measureClick(centerRay()); return; }
    interact(); return;
  }
});
document.addEventListener('pointerlockchange', () => { const locked = document.pointerLockElement === canvas; $('#cross').style.display = locked || IS_TOUCH ? 'block' : 'none'; });
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas || state.mode !== 'walk') return;
  lastMove = performance.now();
  player.yaw -= e.movementX * 0.0022; player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * 0.0022));
});
// overview / touch tap interactions
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 450; down = null;
  if (moved || !state.started) return;
  if (state.mode === 'overview' || IS_TOUCH) {
    const ray = screenRay(e.clientX, e.clientY);
    if (state.measure) { measureClick(ray); return; }
    const hit = pickInteract(ray, state.mode === 'overview' ? 300 : 12); if (hit) { hit.action(); }
  }
});
// touch look + joystick
const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, look = { id: null, x: 0, y: 0 };
const joyEl = $('#joy'), knob = joyEl.querySelector('i');
joyEl.addEventListener('pointerdown', (e) => { const r = joyEl.getBoundingClientRect(); joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) { let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; if (state.mode === 'tour') setMode('walk'); }
canvas.addEventListener('pointerdown', (e) => { if (!IS_TOUCH || state.mode !== 'walk' || e.pointerType === 'mouse') return; look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== look.id) return; lastMove = performance.now(); player.yaw -= (e.clientX - look.x) * 0.005; player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - (e.clientY - look.y) * 0.005)); look.x = e.clientX; look.y = e.clientY; });
const lookEnd = (e) => { if (e.pointerId === look.id) look.id = null; };
canvas.addEventListener('pointerup', lookEnd); canvas.addEventListener('pointercancel', lookEnd);

// ---------- raycasting / interaction ----------
const raycaster = new THREE.Raycaster();
function centerRay() { raycaster.setFromCamera({ x: 0, y: 0 }, camera); return raycaster.ray.clone(); }
function screenRay(cx, cy) { raycaster.setFromCamera({ x: (cx / innerWidth) * 2 - 1, y: -(cy / innerHeight) * 2 + 1 }, camera); return raycaster.ray.clone(); }
function pickTargets() { const t = [H.walls, H.furn, S.group]; if (H.roof.visible) t.push(H.roof); return t; }
function pickInteract(ray, far = 9) {
  raycaster.set(ray.origin, ray.direction); raycaster.far = far;
  const hits = raycaster.intersectObjects(pickTargets(), true); raycaster.far = Infinity;
  for (const h of hits) { if (!h.object.visible) continue; return h.object.userData.interact || null; }
  return null;
}
let hintTarget = null, hintT = 0;
function updateHint(dt) {
  hintT -= dt; if (hintT > 0) return; hintT = 0.08;
  const show = state.started && state.mode === 'walk' && (IS_TOUCH || document.pointerLockElement === canvas) && !state.measure;
  hintTarget = show ? pickInteract(centerRay()) : null;
  const el = $('#hint');
  if (hintTarget) { el.innerHTML = (IS_TOUCH ? '' : '<kbd>E</kbd>') + hintTarget.text(); el.style.display = 'block'; } else el.style.display = 'none';
}
$('#hint').addEventListener('click', () => { if (hintTarget) hintTarget.action(); });
function interact() { if (state.mode !== 'walk') return; const t = pickInteract(centerRay()); if (t) t.action(); }

// ---------- measure tool ----------
const measureGroup = new THREE.Group(); scene.add(measureGroup); let mPts = [];
function measureClick(ray) {
  raycaster.set(ray.origin, ray.direction);
  const hits = raycaster.intersectObjects(pickTargets().concat(S.neigh), true).filter((h) => h.object.visible); if (!hits.length) return;
  const p = hits[0].point.clone();
  if (mPts.length >= 2) { measureClear(); }
  mPts.push(p);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe7849f, depthTest: false })); dot.position.copy(p); dot.renderOrder = 9; measureGroup.add(dot);
  if (mPts.length === 2) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(mPts), new THREE.LineBasicMaterial({ color: 0xe7849f, depthTest: false })); l.renderOrder = 9; measureGroup.add(l);
    const d = document.createElement('div'); d.className = 'measure-label'; d.textContent = fmtFt(mPts[0].distanceTo(mPts[1]));
    const lab = new CSS2DObject(d); lab.position.copy(mPts[0]).lerp(mPts[1], 0.5); measureGroup.add(lab);
  }
}
function measureClear() { measureGroup.children.slice().forEach((c) => { if (c.element) c.element.remove(); measureGroup.remove(c); }); mPts = []; }

// ---------- modes & tour ----------
let tour = null;
function setMode(m) {
  if (m === 'tour') startTour();
  state.mode = m;
  document.querySelectorAll('#segMode button').forEach((b) => b.classList.toggle('on', b.dataset.v === m));
  orbit.enabled = m === 'overview';
  if (m === 'overview') {
    if (document.pointerLockElement) document.exitPointerLock();
    camera.position.set(-6, 44, 24); orbit.target.set(21, 1, 10.5); orbit.update();
  }
  if (m !== 'tour') { tour = null; $('#tourBar').style.display = 'none'; }
  H.roof.visible = state.roof && m !== 'overview'; shadowDirty();
  S.neigh.visible = $('#tNeigh').checked && m !== 'overview';
  H.labels.visible = state.labels || m === 'overview';
  $('#keys').style.display = m === 'walk' ? '' : 'none';
  $('#cross').style.display = m === 'walk' && (IS_TOUCH || document.pointerLockElement === canvas) ? 'block' : 'none';
  if (m === 'overview') setHudHidden(false); else scheduleHudHide();
}
function startTour() {
  if (document.pointerLockElement) document.exitPointerLock();
  openAll(true); S.gate.target = 1;
  const pts = LAYOUTS[state.layout].tour.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.3);
  tour = { curve, len: curve.getLength(), s: 0 };
  $('#tourBar').style.display = 'flex';
}
function openAll(v) { H.hinges.forEach((h) => { if (/door/.test(h.label)) h.target = v ? 1 : 0; }); S.hinges.forEach((h) => (h.target = v ? 1 : 0)); }

// ---------- per-frame updates ----------
const clock = new THREE.Clock(); const _p = new THREE.Vector3(), _d = new THREE.Vector3();
function updateWalk(dt) {
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) s += 1; if (keys.KeyA || keys.ArrowLeft) s -= 1;
  if (joy.id !== null) { f -= joy.y; s += joy.x; }
  const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 13 : 6.5) * dt;
  const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
  if (f || s) { lastMove = performance.now(); move((-sy * f + cy * s) * sp, (-cy * f - sy * s) * sp); }
}
function updateTour(dt) {
  tour.s = Math.min(1, tour.s + dt * 4.2 / tour.len);
  const p = tour.curve.getPointAt(tour.s), tg = tour.curve.getTangentAt(Math.min(0.999, tour.s + 0.01));
  player.x = p.x; player.z = p.z;
  const yaw = Math.atan2(-tg.x, -tg.z); let d = yaw - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  player.yaw += d * Math.min(1, dt * 2.5); player.pitch += (-0.05 - player.pitch) * Math.min(1, dt * 2);
  if (tour.s >= 1) setMode('walk');
}
function updateHinges(dt) {
  const all = H.hinges.concat(S.hinges);
  for (const h of all) {
    if (h.open > 0.03 && h.leafCol && (h.open !== h.target || !h.leafCol.set)) {
      h.pivot.updateWorldMatrix(true, false);
      _p.setFromMatrixPosition(h.pivot.matrixWorld); _d.set(1, 0, 0).transformDirection(h.pivot.matrixWorld);
      const ex = _p.x + _d.x * h.lw, ez = _p.z + _d.z * h.lw, c = h.leafCol;
      c.x0 = Math.min(_p.x, ex) - 0.08; c.x1 = Math.max(_p.x, ex) + 0.08; c.z0 = Math.min(_p.z, ez) - 0.08; c.z1 = Math.max(_p.z, ez) + 0.08; c.set = h.open === h.target;
    }
    if (h.open === h.target) continue;
    if (h.leafCol) h.leafCol.set = false;
    const st = dt * h.speed; h.open = h.target > h.open ? Math.min(h.target, h.open + st) : Math.max(h.target, h.open - st); shadowDirty();
    const e = h.open * h.open * (3 - 2 * h.open);
    h.pivot.rotation.y = h.base + h.sgn * e * h.max;
  }
  const g = S.gate; if (g.open !== g.target) {
    g.open = g.target > g.open ? Math.min(g.target, g.open + dt * 0.35) : Math.max(g.target, g.open - dt * 0.35);
    const e = g.open * g.open * (3 - 2 * g.open), off = (GATE.z1 - GATE.z0) * e;
    g.group.position.z = GATE.z0 + off; g.col.z0 = GATE.z0 + off; g.col.z1 = GATE.z1 + off; shadowDirty();
  }
  for (const r of H.rooms) if (r.fan) { const tgt = r.on ? 9 : 0; r.fan.speed += (tgt - r.fan.speed) * Math.min(1, dt * 0.8); r.fan.rot.rotation.y += r.fan.speed * dt; }
}
function updateRain(dt) {
  if (!rain.visible) return;
  const p = rainPos, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, t = performance.now() / 1000;
  for (let i = 0; i < RAIN_N; i++) {
    const x = cx + ((rainSeed[i * 3] - cx * 0.0) % 80), z = cz + rainSeed[i * 3 + 2];
    let y = (rainSeed[i * 3 + 1] - t * 55) % 40; if (y < 0) y += 40; y += cy - 14;
    const o = i * 6; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + 0.06; p[o + 4] = y + 1.1; p[o + 5] = z + 0.03;
  }
  rainGeo.attributes.position.needsUpdate = true;
}
let camY = player.y;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.mode === 'walk' && state.started) updateWalk(dt);
  if (state.mode === 'tour' && tour) updateTour(dt);
  if (state.mode !== 'overview') {
    const target = heightAt(player.x, player.z) + EYE; camY += (target - camY) * Math.min(1, dt * 9);
    camera.position.set(player.x, camY, player.z); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else orbit.update();
  updateHinges(dt); updateRain(dt); updateHint(dt);
  if ((frameN++ & 1) === 0) drawMap();
  if (state.mode === 'tour') lastMove = performance.now();
  if (state.quality === 'high' && composer) {
    const moving = performance.now() - lastMove < 220;
    if (moving !== wasMoving) { wasMoving = moving; setDpr(moving ? DPR_LO : DPR_HI); gtao.enabled = !moving; }
    composer.render();
  } else renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(frame);
}
let frameN = 0, lastMove = 0, wasMoving = false;
const DPR_HI = Math.min(devicePixelRatio, 1.5), DPR_LO = 1;
let curDpr = 0;
function setDpr(r) { if (r === curDpr) return; curDpr = r; renderer.setPixelRatio(r); if (composer) composer.setPixelRatio(r); onResize(); }

// Realistic path-tracing mode disabled
const RT = { enabled: false, pt: null, on: false };


// ---------- minimap ----------
const mapC = $('#minimap'), mctx = mapC.getContext('2d');
const MAP = { x0: -6, x1: 45, z0: -1, z1: 22, s: 7 };
let mapBase = null;
function mxy(x, z) { return [(z - MAP.z0) * MAP.s, (MAP.x1 - x) * MAP.s]; }
function drawMapBase() {
  const W = (MAP.z1 - MAP.z0) * MAP.s, Hh = (MAP.x1 - MAP.x0) * MAP.s, dpr = 2;
  mapC.width = W * dpr; mapC.height = Hh * dpr;
  mapBase = document.createElement('canvas'); mapBase.width = W * dpr; mapBase.height = Hh * dpr;
  const c = mapBase.getContext('2d'); c.scale(dpr, dpr);
  const rect = (x0, x1, z0, z1, col) => { const [a, b] = mxy(x1, z0), [cc, d] = mxy(x0, z1); c.fillStyle = col; c.fillRect(a, b, cc - a, d - b); };
  rect(MAP.x0, 0, MAP.z0, MAP.z1, '#9c8c74'); rect(0, 43, 0, 21, '#c7b391');
  rect(HOUSE.x0, HOUSE.x1, HOUSE.z0, HOUSE.z1, '#efe6d6'); rect(VER.x0, VER.x1, VER.z0, VER.z1, '#e2d8c6');
  rect(0, 43, 0, 0.375, '#777'); rect(0, HOUSE.x0, 20.625, 21, '#777'); rect(HOUSE.x1, 43, 20.625, 21, '#777'); rect(42.625, 43, 0, 21, '#777'); rect(0, 0.375, 7.1, 21, '#777'); rect(-0.1, 0.4, 0.375, 1.1, '#555');
  rect(TOILET.x0, TOILET.x1, TOILET.z0, TOILET.z1, '#d9d2c4');
  rect(RAMP.x0, 0, RAMP.z0, RAMP.z1, '#b5ada0'); rect(-1.875, 0, GSTEP.z0, GSTEP.z1, '#a39b8e');
  for (const sg of H.map.segs) {
    const col = sg.kind === 'wall' ? '#3a3530' : sg.kind === 'win' || sg.kind === 'vent' ? '#6aa8d8' : null; if (!col) continue;
    if (sg.axis === 'x') rect(sg.s0, sg.s1, sg.c - sg.t / 2, sg.c + sg.t / 2, col); else rect(sg.c - sg.t / 2, sg.c + sg.t / 2, sg.s0, sg.s1, col);
  }
  c.fillStyle = '#5a5048'; c.font = '600 8.5px -apple-system,sans-serif'; c.textAlign = 'center';
  for (const r of LAYOUTS[state.layout].rooms) { if (r.id === 'corr' || r.id === 'bath') continue; const [x0, x1, z0, z1] = r.r; const [px, py] = mxy((x0 + x1) / 2, (z0 + z1) / 2); c.save(); c.translate(px, py); c.fillText(r.name.replace('Master Bedroom', 'Master').replace('Bedroom', 'Bed').replace(' + Dining', ''), 0, 3); c.restore(); }
  c.fillStyle = '#fff'; c.font = '600 9px -apple-system,sans-serif'; const [rx, ry] = mxy(-3, 10.5); c.fillText('ROAD', rx, ry + 3);
  c.fillStyle = '#e7849f'; c.font = '700 10px -apple-system,sans-serif'; c.fillText('N', 8, 12);
  c.beginPath(); c.moveTo(4, 22); c.lineTo(12, 18); c.lineTo(12, 26); c.fill();
}
function drawMap() {
  if (!mapBase) return; const dpr = 2;
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.drawImage(mapBase, 0, 0);
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const px = state.mode === 'overview' ? camera.position.x : player.x, pz = state.mode === 'overview' ? camera.position.z : player.z;
  const [x, y] = mxy(Math.max(MAP.x0, Math.min(MAP.x1, px)), Math.max(MAP.z0, Math.min(MAP.z1, pz)));
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw); const ang = Math.atan2(-fx, fz);
  mctx.save(); mctx.translate(x, y); mctx.rotate(ang);
  mctx.fillStyle = 'rgba(231,132,159,.25)'; mctx.beginPath(); mctx.moveTo(0, 0); mctx.arc(0, 0, 22, -HP - 0.5, -HP + 0.5); mctx.fill();
  mctx.fillStyle = '#e7849f'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.moveTo(0, -6); mctx.lineTo(4.5, 5); mctx.lineTo(-4.5, 5); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
}
mapC.addEventListener('click', (e) => {
  const r = mapC.getBoundingClientRect(); const sx = (e.clientX - r.left) / r.width * (MAP.z1 - MAP.z0) * MAP.s, sy = (e.clientY - r.top) / r.height * (MAP.x1 - MAP.x0) * MAP.s;
  const z = sx / MAP.s + MAP.z0, x = MAP.x1 - sy / MAP.s;
  if (state.mode !== 'walk') setMode('walk');
  if (!blocked(x, z)) { player.x = x; player.z = z; camY = heightAt(x, z) + EYE; } else toast('Can’t stand there — try a clear spot');
});

// ---------- cost estimate ----------
function costRows() {
  const q = H.qty, d = q.doors, plaster = 2 * (q.wall9 + q.wall45);
  return [
    ['Foundation & plinth (stone masonry, 1½′ plinth)', q.wallRft + S.qty.compRft * 0, 'rft', 950],
    ['Plinth filling, sand & PCC base', q.floorArea, 'sft', 85],
    ['Brick walls 9″ (outer)', q.wall9, 'sft', 105],
    ['Brick walls 4½″ (partitions)', q.wall45, 'sft', 62],
    ['RCC lintels & sunshades', q.lintel, 'rft', 420],
    ['RCC slab over master bath (tank platform) + raised walls', 1, 'ls', 42000],
    ['Plastering inside & outside', plaster, 'sft', 38],
    ['Asbestos sheet roof + MS purlins + gutter', q.roofArea, 'sft', 135],
    ['Vitrified floor tiles 2′×2′ (house + verandah)', q.floorArea, 'sft', 88],
    ['Bathroom tiles + kitchen dado', q.tileArea, 'sft', 85],
    ['Main door — teak, with frame', d.teak || 1, 'no', 42000],
    ['Flush doors & back door, with frames', (d.flush || 0) + (d.back || 0), 'no', 11000],
    ['Bathroom PVC door', d.pvc || 1, 'no', 6500],
    ['Windows — wood, glass, MS grill', q.winArea, 'sft', 520],
    ['Kitchen granite platform + steel sink', q.platformRft, 'rft', 2400],
    ['Electrical — wiring, points, fans, lights', q.points, 'pt', 1400],
    ['Plumbing & sanitary fittings', 1, 'ls', 65000],
    ['Painting — interior emulsion, exterior', plaster, 'sft', 22],
    ['Compound wall 4½′ with pillars', S.qty.compRft, 'rft', 900],
    ['Sliding MS gate with rail', 35, 'sft', 480],
    ['Vehicle ramp at the gate (concrete, grooved)', (0 - RAMP.x0) * (RAMP.z1 - RAMP.z0), 'sft', 450],
    ['Outdoor common toilet (WC + basin) + washing area', 1, 'ls', 40000],
    ['500 L water tank + piping', 1, 'ls', 14000],
  ];
}
const costRates = {};
function renderCost() {
  const rows = costRows(); let sub = 0;
  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  let html = '<thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Amount</th></tr></thead><tbody>';
  rows.forEach(([name, qty, unit, rate], i) => {
    const r = costRates[name] ?? rate, amt = qty * r; sub += amt;
    html += `<tr><td>${name}</td><td>${qty < 10 ? Math.round(qty * 10) / 10 : Math.round(qty)}</td><td>${unit}</td><td><input data-k="${name}" value="${r}" inputmode="numeric"></td><td>${fmt(amt)}</td></tr>`;
  });
  const cont = sub * 0.08, total = sub + cont, area = (HOUSE.x1 - HOUSE.x0) * (HOUSE.z1 - HOUSE.z0);
  html += `<tr><td>Contingency & site expenses (8%)</td><td></td><td></td><td></td><td>${fmt(cont)}</td></tr></tbody>`;
  html += `<tfoot><tr><td>Total (${state.layout.toUpperCase()})</td><td colspan="3" style="color:#a79f95;font-weight:500;font-size:12px">≈ ${fmt(total / area)} per sft of built-up area (${Math.round(area)} sft)</td><td class="total">${fmt(total)}</td></tr></tfoot>`;
  $('#costTable').innerHTML = html;
  $('#costSub').textContent = `${state.layout === '2bhk' ? '2 BHK' : '1 BHK'} · ${Math.round(area)} sft built-up + ${Math.round((VER.x1 - VER.x0) * (VER.z1 - VER.z0))} sft verandah · quantities measured from this model`;
  $('#costNote').innerHTML = 'These are rough late-2026 rates for coastal Andhra Pradesh, labour included. Real quotes can differ by ±20% depending on the contractor, brand choices and material prices. You can change any rate and the totals update. Not included: approvals and plan fees, the electricity and water connections, and the borewell or sump.';
  $('#costTable').querySelectorAll('input').forEach((inp) => inp.addEventListener('change', () => { const v = parseFloat(inp.value); if (!isNaN(v)) costRates[inp.dataset.k] = v; renderCost(); }));
}

// ---------- UI wiring ----------
let hudTimer = 0;
function setHudHidden(v) {
  state.hudHidden = v;
  document.body.classList.toggle('hud-hidden', v);
  if (!v) scheduleHudHide(); else clearTimeout(hudTimer);
}
function scheduleHudHide() {
  clearTimeout(hudTimer);
  if (!state.autoHud || !state.started || state.hudHidden) return;
  if ($('#panel').classList.contains('open') || $('#modal').style.display === 'flex' || state.mode === 'overview') return;
  hudTimer = setTimeout(() => {
    if (state.autoHud && state.started && !$('#panel').classList.contains('open') && $('#modal').style.display !== 'flex' && state.mode !== 'overview') setHudHidden(true);
  }, 3500);
}
function setMapVisible(v) {
  state.showMap = v;
  $('#tMap').checked = v;
  $('#mapWrap').style.display = v ? '' : 'none';
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => (t.style.display = 'none'), 2200); }
function seg(id, fn) { document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener('click', () => { document.querySelectorAll(`#${id} button`).forEach((x) => x.classList.toggle('on', x === b)); fn(b.dataset.v); })); }
seg('segLayout', (v) => { setLayout(v); toast(v === '2bhk' ? '2 BHK layout' : '1 BHK layout'); if ($('#modal').style.display === 'flex') renderCost(); });
seg('segMode', (v) => setMode(v));
seg('segExt', (v) => { applyExterior(v); shadowDirty(); });
seg('segQ', (v) => { state.quality = v; applyQuality(); });
$('#panelBtn').addEventListener('click', () => { const open = $('#panel').classList.toggle('open'); if (open) clearTimeout(hudTimer); else scheduleHudHide(); });
$('#hudHide').addEventListener('click', () => setHudHidden(true));
$('#hudShow').addEventListener('click', () => setHudHidden(false));
$('#topbar').addEventListener('pointerdown', scheduleHudHide);
$('#mapWrap').addEventListener('pointerdown', scheduleHudHide);
$('#time').addEventListener('input', (e) => setTime(parseFloat(e.target.value)));
$('#tFurn').addEventListener('change', (e) => { H.furn.visible = e.target.checked; S.furn.visible = e.target.checked; shadowDirty(); });
$('#tRoof').addEventListener('change', (e) => { state.roof = e.target.checked; H.roof.visible = state.roof && state.mode !== 'overview'; shadowDirty(); });
$('#tNeigh').addEventListener('change', (e) => { S.neigh.visible = e.target.checked && state.mode !== 'overview'; shadowDirty(); });
$('#tLabels').addEventListener('change', (e) => { state.labels = e.target.checked; H.labels.visible = state.labels || state.mode === 'overview'; });
$('#tMap').addEventListener('change', (e) => setMapVisible(e.target.checked));
$('#tAutoHud').checked = state.autoHud;
$('#tAutoHud').addEventListener('change', (e) => { state.autoHud = e.target.checked; if (state.autoHud) scheduleHudHide(); else setHudHidden(false); });
$('#tLights').addEventListener('change', (e) => H.rooms.forEach((r) => setRoom(r, e.target.checked)));
$('#tRain').addEventListener('change', (e) => { state.rain = e.target.checked; rain.visible = state.rain; setTime(state.time); });
$('#bMeasure').addEventListener('click', (e) => { state.measure = !state.measure; e.target.classList.toggle('on', state.measure); if (!state.measure) measureClear(); toast(state.measure ? (state.mode === 'overview' || IS_TOUCH ? 'Tap two points to measure' : 'Click two points to measure') : 'Measure off'); });
$('#bDoors').addEventListener('click', (e) => { const anyClosed = H.hinges.some((h) => /door/.test(h.label) && h.target < 0.5); openAll(anyClosed); e.target.textContent = anyClosed ? 'Close all doors' : 'Open all doors'; });
$('#bCost').addEventListener('click', () => { renderCost(); $('#modal').style.display = 'flex'; clearTimeout(hudTimer); if (document.pointerLockElement) document.exitPointerLock(); });
$('#bClose').addEventListener('click', () => { $('#modal').style.display = 'none'; scheduleHudHide(); });
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') { $('#modal').style.display = 'none'; scheduleHudHide(); } });
$('#bReset').addEventListener('click', () => { setMode('walk'); player.x = -14; player.z = 4; player.yaw = -HP; player.pitch = 0; camY = ROAD_Y + EYE; });
$('#bStopTour').addEventListener('click', () => setMode('walk'));
$('#bStart').addEventListener('click', () => { $('#intro').style.display = 'none'; state.started = true; if (!IS_TOUCH) lockPointer(); else $('#cross').style.display = 'block'; scheduleHudHide(); });
if (IS_TOUCH || innerWidth <= 700) $('#mapWrap .cap').textContent = 'Tap to jump';
if (IS_TOUCH) { $('#helpList').innerHTML = '<li><b>Left stick</b></li><li>walk</li><li><b>Drag</b></li><li>look around</li><li><b>Tap</b></li><li>doors, windows, gate, cupboards and switches (or tap the pill that appears)</li><li><b>Overview</b></li><li>see from above, pinch to zoom</li><li><b>☰</b></li><li>time, rain, colours, measure, cost</li>'; $('#bStart').textContent = 'Start'; }
function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
}
addEventListener('resize', onResize);

// ---------- boot ----------
async function boot() {
  buildTextures(); buildMaterials();
  await loadRealTextures(); applyRealMaterials();
  S = buildSite(scene);
  setLayout(state.layout);
  if (state.quality === 'low') document.querySelectorAll('#segQ button').forEach((b) => b.classList.toggle('on', b.dataset.v === 'low'));
  applyQuality();
  setTime(state.time); updateEnv(); shadowDirty();
  setMode('walk');
  $('#loading').style.display = 'none';
  requestAnimationFrame(frame);
}
setTimeout(boot, 30);
window.__app = { RT, state, player, get H() { return H; }, S: () => S, setTime, setMode, scene, camera, renderer };

function lockPointer() { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
