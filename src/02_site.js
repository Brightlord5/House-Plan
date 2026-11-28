
// ================= 02 SITE: ground, road, compound walls, gate, neighbours, trees, back yard =================

// corrugated asbestos sheet between x0..x1 / z0..z1; yFn(x) = underside (trough) height
function corrugatedSheet(x0, x1, z0, z1, yFn, mat = MAT.asb) {
  const pitch = 0.48, amp = 0.07, nx = 6, nz = Math.round((z1 - z0) / pitch * 6);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
    const y = yFn(x) + amp * (1 - Math.cos(2 * Math.PI * z / pitch));
    pos.push(x, y, z); uv.push(z, x);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = i * (nz + 1) + j, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat, true, true);
}

function leafCloud(cx, cy, cz, rx, ry, rz, count, size = 2.6) {
  const geos = [];
  for (let i = 0; i < count; i++) {
    const g = new THREE.PlaneGeometry(size * (0.7 + rand() * 0.6), size * (0.7 + rand() * 0.6));
    g.rotateX(rand() * Math.PI); g.rotateY(rand() * Math.PI); g.rotateZ(rand() * Math.PI);
    let x, y, z; do { x = rand() * 2 - 1; y = rand() * 2 - 1; z = rand() * 2 - 1; } while (x * x + y * y + z * z > 1);
    g.translate(cx + x * rx, cy + y * ry, cz + z * rz); geos.push(g);
  }
  return mesh(mergeGeometries(geos), MAT.leaves, true, true);
}

function broadTree(parent, x, z, y0, trunkH, R) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y0, z), new THREE.Vector3(x + 0.6, y0 + trunkH * 0.5, z - 0.3), new THREE.Vector3(x - 0.4, y0 + trunkH, z + 0.4)]);
  g.add(mesh(new THREE.TubeGeometry(curve, 8, 0.75, 10), MAT.bark));
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + rand(), L = R * 0.7;
    const b = new THREE.CatmullRomCurve3([new THREE.Vector3(x - 0.4, y0 + trunkH - 0.3, z + 0.4), new THREE.Vector3(x + Math.cos(a) * L * 0.5, y0 + trunkH + 2.5, z + Math.sin(a) * L * 0.5), new THREE.Vector3(x + Math.cos(a) * L, y0 + trunkH + 4.5, z + Math.sin(a) * L)]);
    g.add(mesh(new THREE.TubeGeometry(b, 6, 0.32, 6), MAT.bark));
  }
  g.add(leafCloud(x, y0 + trunkH + 5.5, z, R, R * 0.55, R, Math.round(R * R * 4.2), 3));
  for (let i = 0; i < 4; i++) { const a = rand() * 6.28; g.add(leafCloud(x + Math.cos(a) * R * 0.6, y0 + trunkH + 3 + rand() * 4, z + Math.sin(a) * R * 0.6, R * 0.45, R * 0.35, R * 0.45, 50, 2.6)); }
  parent.add(g); return g;
}

function palm(parent, x, z, y0, h, lean = 0.08) {
  const g = new THREE.Group();
  const top = new THREE.Vector3(x + h * lean, y0 + h, z + h * lean * 0.4);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y0, z), new THREE.Vector3(x + h * lean * 0.3, y0 + h * 0.5, z + h * lean * 0.1), top]);
  const tg = new THREE.TubeGeometry(curve, 20, 0.55, 10); // taper
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / h; const c = curve.getPoint(Math.min(1, Math.max(0, t))); const s = 1 - t * 0.35; p.setX(i, c.x + (p.getX(i) - c.x) * s); p.setZ(i, c.z + (p.getZ(i) - c.z) * s); }
  tg.computeVertexNormals();
  g.add(mesh(tg, MAT.palmBark));
  const fr = [];
  for (let i = 0; i < 16; i++) {
    const L = 8 + rand() * 3, W = 3.6;
    const pg = new THREE.PlaneGeometry(L, W, 10, 1); pg.translate(L / 2, 0, 0);
    const pp = pg.attributes.position, droop = 0.35 + rand() * 0.5;
    for (let k = 0; k < pp.count; k++) { const xx = pp.getX(k); pp.setY(k, pp.getY(k) * 0.95); pp.setZ(k, -Math.pow(xx / L, 2) * L * droop + Math.abs(pp.getY(k)) * 0.25); }
    pg.rotateX(Math.PI / 2); // lay flat: frond along +x, width along z, droop to -y
    pg.rotateZ(0.35 - rand() * 0.25 + (i < 5 ? 0.5 : 0));
    pg.rotateY(i * (Math.PI * 2 / 16) + rand() * 0.2);
    pg.translate(top.x, top.y, top.z); fr.push(pg);
  }
  g.add(mesh(mergeGeometries(fr), MAT.frond));
  const nuts = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i * 1.05; nuts.add(cyl(0.35, 0.35, 0.7, std({ color: 0x5d6b2a, roughness: 0.6 }), top.x + Math.cos(a) * 0.6, top.y - 0.6, top.z + Math.sin(a) * 0.6, 8)); }
  g.add(nuts);
  parent.add(g); return g;
}

function nbHouse(S, o) {
  const y = o.y || 0, H = 10.5 * (o.floors || 1), { x0, x1, z0, z1 } = o;
  const wallM = MAT.ext.clone(); wallM.color.set(o.color);
  const trimM = MAT.ext.clone(); trimM.color.set(o.trim);
  const P = { wall: [], trim: [], frame: [], glass: [], roof: [] };
  P.trim.push(boxGeo(x0 - 0.3, x1 + 0.3, y, y + 1.6, z0 - 0.3, z1 + 0.3));
  P.wall.push(boxGeo(x0, x1, y + 1.6, y + 1.6 + H, z0, z1));
  for (let f = 1; f <= (o.floors || 1); f++) P.trim.push(boxGeo(x0 - 0.8, x1 + 0.8, y + 1.6 + 10.5 * f - 0.45, y + 1.6 + 10.5 * f, z0 - 0.8, z1 + 0.8));
  const top = y + 1.6 + H, ph = 3;
  P.roof = [boxGeo(x0 + 0.3, x1 - 0.3, top, top + 0.08, z0 + 0.3, z1 - 0.3)];
  P.wall.push(boxGeo(x0, x1, top, top + ph, z0, z0 + 0.4), boxGeo(x0, x1, top, top + ph, z1 - 0.4, z1), boxGeo(x0, x0 + 0.4, top, top + ph, z0, z1), boxGeo(x1 - 0.4, x1, top, top + ph, z0, z1));
  P.trim.push(boxGeo(x0 - 0.1, x1 + 0.1, top + ph, top + ph + 0.25, z0 - 0.1, z0 + 0.5), boxGeo(x0 - 0.1, x1 + 0.1, top + ph, top + ph + 0.25, z1 - 0.5, z1 + 0.1), boxGeo(x0 - 0.1, x0 + 0.5, top + ph, top + ph + 0.25, z0, z1), boxGeo(x1 - 0.5, x1 + 0.1, top + ph, top + ph + 0.25, z0, z1));
  const win = (face, s, yb, w = 3, h = 4, door = false) => {
    const e = 0.14;
    const B = (a0, a1, b0, b1, n0, n1, arr) => {
      if (face === 'w') arr.push(boxGeo(x0 - n1, x0 - n0, b0, b1, a0, a1));
      else if (face === 'e') arr.push(boxGeo(x1 + n0, x1 + n1, b0, b1, a0, a1));
      else if (face === 'n') arr.push(boxGeo(a0, a1, b0, b1, z0 - n1, z0 - n0));
      else arr.push(boxGeo(a0, a1, b0, b1, z1 + n0, z1 + n1));
    };
    B(s - w / 2, s + w / 2, yb, yb + h, 0, 0.05, P.glass);
    B(s - w / 2 - 0.2, s - w / 2, yb, yb + h, 0, e, P.frame); B(s + w / 2, s + w / 2 + 0.2, yb, yb + h, 0, e, P.frame);
    B(s - w / 2 - 0.2, s + w / 2 + 0.2, yb + h, yb + h + 0.2, 0, e, P.frame); if (!door) B(s - w / 2 - 0.2, s + w / 2 + 0.2, yb - 0.2, yb, 0, e, P.frame);
    if (!door) B(s - 0.05, s + 0.05, yb, yb + h, 0, 0.1, P.frame);
    B(s - w / 2 - 0.6, s + w / 2 + 0.6, yb + h + 0.3, yb + h + 0.55, 0, 1.4, P.trim);
  };
  for (let f = 0; f < (o.floors || 1); f++) {
    const yb = y + 1.6 + 10.5 * f + 3;
    for (const face of ['w', 'e', 'n', 's']) {
      const L = (face === 'w' || face === 'e') ? z1 - z0 : x1 - x0, a = (face === 'w' || face === 'e') ? z0 : x0;
      const n = Math.max(1, Math.floor((L - 4) / 8));
      for (let i = 0; i < n; i++) {
        const s = a + (L / (n + 1)) * (i + 1);
        if (f === 0 && face === (o.doorFace || 'w') && i === Math.floor(n / 2)) win(face, s, y + 1.6, 3.5, 7, true);
        else win(face, s, yb);
      }
    }
  }
  for (const [k, m] of [['wall', wallM], ['trim', trimM], ['frame', MAT.teakDark], ['glass', MAT.nbGlass], ['roof', MAT.concrete]]) mergeTo(S.neigh, P[k], m);
  S.colliders.push({ x0: x0 - 0.3, x1: x1 + 0.3, z0: z0 - 0.3, z1: z1 + 0.3 });
}

function cwall(S, x0, x1, z0, z1, h, parent) {
  const P = parent || S.group;
  bx(P, MAT.ext, x0, x1, 0, h, z0, z1);
  bx(P, MAT.band, x0 - 0.06, x1 + 0.06, h, h + 0.12, z0 - 0.06, z1 + 0.06);
  const alongX = (x1 - x0) > (z1 - z0), L = alongX ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 8));
  for (let i = 0; i <= n; i++) {
    const s = (alongX ? x0 : z0) + L * i / n, c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
    const [px0, px1, pz0, pz1] = alongX ? [s - 0.3, s + 0.3, c - 0.3, c + 0.3] : [c - 0.3, c + 0.3, s - 0.3, s + 0.3];
    bx(P, MAT.ext, Math.max(px0, -0.1), px1, 0, h + 0.35, pz0, pz1);
    bx(P, MAT.band, Math.max(px0, -0.1) - 0.06, px1 + 0.06, h + 0.35, h + 0.5, pz0 - 0.06, pz1 + 0.06);
  }
  S.colliders.push({ x0, x1, z0, z1 });
  return L;
}

function buildSite(scene) {
  const S = { group: new THREE.Group(), neigh: new THREE.Group(), furn: new THREE.Group(), walls: null, colliders: [], hinges: [], interact: [], qty: { compRft: 0 }, nightLights: [] };
  S.walls = S.group;
  scene.add(S.group); scene.add(S.neigh); S.group.add(S.furn);
  const G = S.group;
  // --- ground planes
  let g = new THREE.PlaneGeometry(300, 340); g.rotateX(-Math.PI / 2); g.translate(150, 0, 10); boxUV(g); G.add(mesh(g, MAT.grass, false, true));
  g = new THREE.PlaneGeometry(43, 21); g.rotateX(-Math.PI / 2); g.translate(21.5, 0, 10.5); boxUV(g); G.add(mesh(g, MAT.soil, false, true));
  g = new THREE.PlaneGeometry(22, 340); g.rotateX(-Math.PI / 2); g.translate(-11, ROAD_Y, 10); boxUV(g); G.add(mesh(g, MAT.road, false, true));
  g = new THREE.PlaneGeometry(300, 340); g.rotateX(-Math.PI / 2); g.translate(-170, ROAD_Y - 0.02, 10); boxUV(g); G.add(mesh(g, MAT.grass, false, true));
  // --- retaining wall along the road (plot is raised) with a gap for our gate steps
  bx(G, MAT.concrete, -0.6, 0.02, ROAD_Y, 0.05, -160, GSTEP.z0);
  bx(G, MAT.concrete, -0.6, 0.02, ROAD_Y, 0.05, RAMP.z1, 180);
  S.colliders.push({ x0: -0.6, x1: 0, z0: -160, z1: GSTEP.z0 }, { x0: -0.6, x1: 0, z0: RAMP.z1, z1: 180 });
  // vehicle ramp (sloped concrete wedge) + low kerb between ramp and steps
  G.add(mesh(boxGeo(RAMP.x0, 0.02, ROAD_Y - 0.05, ROAD_Y + 0.1, RAMP.z0, RAMP.z1, (x) => ROAD_Y + Math.max(0.02, (x - RAMP.x0) / -RAMP.x0 * -ROAD_Y)), MAT.concrete));
  for (let x = RAMP.x0 + 0.6; x < -0.2; x += 0.55) bx(G, MAT.graniteStep, x, x + 0.08, ROAD_Y + (x - RAMP.x0) / -RAMP.x0 * -ROAD_Y - 0.02, ROAD_Y + (x - RAMP.x0) / -RAMP.x0 * -ROAD_Y + 0.05, RAMP.z0 + 0.1, RAMP.z1 - 0.1, false);
  bx(G, MAT.concrete, -1.875, 0.02, ROAD_Y, -0.5, GSTEP.z1, RAMP.z0);
  S.colliders.push({ x0: -1.875, x1: 0, z0: GSTEP.z1, z1: RAMP.z0 });
  [[-1.875, -1.25, -1.875], [-1.25, -0.625, -1.25], [-0.625, 0.02, -0.625]].forEach(([a, b, t]) => { bx(G, MAT.concrete, a, b, ROAD_Y, t, GSTEP.z0, GSTEP.z1); bx(G, MAT.graniteStep, a - 0.04, b, t, t + 0.04, GSTEP.z0, GSTEP.z1); });
  // --- compound walls (4.5" brick, plastered)
  let rft = 0;
  rft += cwall(S, 0, 0.375, 7.85, 20.625, 3.5);
  rft += cwall(S, 0, 43, 0, 0.375, 4.5) + cwall(S, 0, HOUSE.x0, 20.625, 21, 4.5) + cwall(S, HOUSE.x1, 43, 20.625, 21, 4.5) + cwall(S, 42.625, 43, 0.375, 20.625, 4.5);
  S.qty.compRft = rft;
  for (const [a, b] of [[0.375, 1.1], [7.1, 7.85]]) { bx(G, MAT.ext, -0.1, 0.4, 0, 5.2, a, b); bx(G, MAT.band, -0.18, 0.48, 5.2, 5.45, a - 0.08, b + 0.08); S.colliders.push({ x0: -0.1, x1: 0.4, z0: a, z1: b }); }
  // --- sliding gate
  const gate = new THREE.Group(); gate.position.set(0.45, 0, GATE.z0); G.add(gate);
  const W = GATE.z1 - GATE.z0, gp = [];
  gp.push(boxGeo(0, 0.12, 0.25, 0.42, 0, W), boxGeo(0, 0.12, 4.55, 4.7, 0, W), boxGeo(0, 0.12, 2.35, 2.47, 0, W), boxGeo(0, 0.12, 0.25, 4.7, 0, 0.15), boxGeo(0, 0.12, 0.25, 4.7, W - 0.15, W));
  for (let z = 0.4; z < W - 0.2; z += 0.36) gp.push(boxGeo(0.03, 0.09, 0.42, 5.0, z, z + 0.06));
  const gm = mergeTo(gate, gp, MAT.metalDark);
  for (let z = 0.4; z < W - 0.2; z += 0.72) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 6), MAT.brass); c.position.set(0.06, 5.1, z + 0.03); gate.add(c); }
  [0.6, W - 0.6].forEach((z) => { const w = cyl(0.17, 0.17, 0.08, MAT.metalDark, 0.06, 0.17, z, 14); w.rotation.z = Math.PI / 2; gate.add(w); });
  bx(G, MAT.steel, 0.47, 0.57, 0, 0.06, GATE.z0, 14, false);
  const gcol = { x0: 0.38, x1: 0.62, z0: GATE.z0, z1: GATE.z1 };
  S.colliders.push(gcol);
  S.gate = { group: gate, open: 0, target: 0, col: gcol };
  S.gate.action = () => { S.gate.target = S.gate.target > 0.5 ? 0 : 1; };
  S.gate.text = () => (S.gate.target > 0.5 ? 'Close' : 'Open') + ' gate';
  gate.traverse((o) => { if (o.isMesh) o.userData.interact = S.gate; });
  S.interact.push(gate);

  // --- back yard: outdoor toilet, washing area, tank, clothes line
  const T = TOILET;
  bx(G, MAT.concrete, T.x0, T.x1, 0, 0.25, T.z0 + 0.375, T.z1);
  bx(G, MAT.ext, T.x0, 40.05, 0, 7.5, T.z0, T.z0 + 0.375); bx(G, MAT.ext, 42.25, T.x1, 0, 7.5, T.z0, T.z0 + 0.375); bx(G, MAT.ext, 40.05, 42.25, 7, 7.5, T.z0, T.z0 + 0.375);
  bx(G, MAT.ext, 42.625, 43, 4.5, 7.5, T.z0, 21); bx(G, MAT.ext, T.x0, 42.625, 4.5, 7.5, 20.625, 21);
  S.colliders.push({ x0: T.x0, x1: 40.05, z0: T.z0, z1: T.z0 + 0.375 }, { x0: 42.25, x1: T.x1, z0: T.z0, z1: T.z0 + 0.375 });
  const tw = { axis: 'x', c: T.z0 + 0.1875, a: T.x0, b: T.x1, t: 0.375 };
  addDoor(S, tw, { a: 40.05, b: 42.25, type: 'door', leaf: 'tin', hinge: 'a', swing: 1, name: 'toilet door', head: 7, base: 0 }, 0);
  S.group.add(corrugatedSheet(39.3, 43.4, 14.6, 21.3, (x) => lerp(7.9, 7.45, (x - 39.3) / 4.1)));
  // common toilet: western WC + small basin
  const wc2 = new THREE.Group(); wc2.position.set(42.625, 0.25, 18.6); wc2.rotation.y = -HP; G.add(wc2);
  const p2 = cyl(0.3, 0.38, 1.1, MAT.ceramic, 0, 0.55, 1.05, 24); p2.scale.z = 1.35; wc2.add(p2);
  const b2 = cyl(0.55, 0.42, 0.35, MAT.ceramic, 0, 1.15, 1.15, 28); b2.scale.z = 1.35; wc2.add(b2);
  const s2 = cyl(0.57, 0.57, 0.06, MAT.whitePlastic, 0, 1.36, 1.15, 28); s2.scale.z = 1.35; wc2.add(s2);
  wc2.add(rbox(1.5, 1.25, 0.55, 0.06, MAT.ceramic, 0, 2.3, 0.3));
  S.colliders.push({ x0: 40.8, x1: 42.625, z0: 17.9, z1: 19.3 });
  const bs2 = new THREE.Group(); bs2.position.set(39.5, 0.25, 19.6); bs2.rotation.y = HP; G.add(bs2);
  bs2.add(rbox(1.4, 0.4, 1.1, 0.1, MAT.ceramic, 0, 2.7, 0.6), cyl(0.04, 0.04, 0.35, MAT.chrome, 0, 3.05, 0.15, 8), cyl(0.1, 0.14, 2.4, MAT.ceramic, 0, 1.2, 0.5, 12));
  // clothes line: rope tied to hooks on the back compound wall (no pole)
  for (const z of [0.7, 14.8]) G.add(cyl(0.04, 0.04, 0.3, MAT.metalGrey, 42.5, 6.0, z, 8).rotateZ(HP));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(42.36, 6.0, 0.7), new THREE.Vector3(42.36, 5.8, 7.7), new THREE.Vector3(42.36, 6.0, 14.8)]), MAT.wire); G.add(line);
  const clothCols = [0xd8465b, 0xf2efe6, 0x3c6fb6, 0xe8b13c];
  clothCols.forEach((c, i) => {
    const w = 1.2 + (i % 2) * 0.6, h = 1.6 + (i % 3) * 0.4, pg = new THREE.PlaneGeometry(w, h, 6, 4);
    const pp = pg.attributes.position; for (let k = 0; k < pp.count; k++) pp.setZ(k, Math.sin(pp.getX(k) * 3 + i) * 0.06);
    pg.computeVertexNormals(); const m = mesh(pg, std({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
    m.rotation.y = Math.PI / 2; m.position.set(42.36, 5.85 - h / 2, 5.5 + i * 1.6); S.furn.add(m);
  });

  // --- verandah chairs + plants (furniture)
  const ch1 = plasticChair(0xf3f1ec, 25.0, 2.6, HP), ch2 = plasticChair(0xa8302b, 28.2, 2.6, -HP); S.furn.add(ch1, ch2);
  const pot = (x, z, y = PLINTH, s = 1) => { const p = new THREE.Group(); p.position.set(x, y, z); p.add(cyl(0.45 * s, 0.32 * s, 0.8 * s, std({ color: 0xa8512f, roughness: 0.9 }), 0, 0.4 * s, 0, 16)); p.add(leafCloud(0, 1.3 * s, 0, 0.7 * s, 0.6 * s, 0.7 * s, 18, 0.9 * s)); S.furn.add(p); };
  pot(4.3, 1.1); pot(10.5, 1.1); pot(33.6, 1.1); pot(1.0, 16.0, 0, 1.2); pot(40.2, 14.4, 0, 0.9);

  // --- wash area at the back end of the verandah (covered): anti-skid floor, washing stone, taps, drain, washing machine
  { const y = PLINTH, g = new THREE.PlaneGeometry(4.5, 4.6); g.rotateX(-HP); g.translate(37.25, y + 0.012, 2.69); boxUV(g); G.add(mesh(g, MAT.bathFloor, false, true)); }
  bx(G, MAT.concrete, 37.5, 39.45, PLINTH, PLINTH + 0.9, 0.4, 2.3); bx(G, MAT.graniteStep, 37.45, 39.5, PLINTH + 0.9, PLINTH + 1.05, 0.38, 2.35).rotation.x = 0;
  S.colliders.push({ x0: 37.45, x1: 39.5, z0: 0.375, z1: 2.35 });
  for (const [x, y] of [[38.4, PLINTH + 2.4], [36.2, PLINTH + 1.2]]) { const t = cyl(0.045, 0.045, 0.45, MAT.chrome, x, y, 0.6, 8); t.rotation.x = HP; G.add(t); G.add(cyl(0.06, 0.06, 0.12, MAT.chrome, x, y + 0.05, 0.42, 8)); }
  G.add(boxC(0.6, 0.02, 0.6, MAT.steel, 36.2, PLINTH + 0.02, 1.4));
  bx(G, MAT.bathFloor, 35.0, 39.5, PLINTH, PLINTH + 0.03, 4.95, 5.0, false);
  const wm = new THREE.Group(); wm.position.set(35.4, PLINTH, 0.4); S.furn.add(wm);
  wm.add(rbox(2.0, 2.8, 2.0, 0.1, MAT.whitePlastic, 0, 1.4, 1.0), cyl(0.6, 0.6, 0.06, MAT.chrome, 0, 1.6, 2.0, 28).rotateX(HP), cyl(0.5, 0.5, 0.07, std({ color: 0x334455, roughness: 0.1, metalness: 0.4 }), 0, 1.6, 2.01, 28).rotateX(HP));
  wm.add(boxC(1.6, 0.25, 0.05, std({ color: 0x9aa1a7, roughness: 0.4 }), 0, 2.55, 2.0));
  S.colliders.push({ x0: 34.4, x1: 36.4, z0: 0.4, z1: 2.4, active: () => S.furn.visible });
  G.add(cyl(0.38, 0.3, 0.75, MAT.bluePlastic, 37.0, PLINTH + 0.4, 3.0, 18), cyl(0.5, 0.45, 0.25, MAT.steel, 38.6, PLINTH + 0.14, 3.2, 18));

  // --- scooter parked in the front yard (shows the parking space)
  const sc = new THREE.Group(); sc.position.set(1.95, 0, 13.5); S.furn.add(sc);
  const red = std({ color: 0x9e1b22, metalness: 0.3, roughness: 0.35 });
  for (const z of [-1.75, 1.75]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 10, 24), MAT.blackPlastic); w.rotation.y = HP; w.position.set(0, 0.56, z); w.castShadow = true; sc.add(w); sc.add(cyl(0.22, 0.22, 0.12, MAT.steel, 0, 0.56, z, 14).rotateZ(HP)); }
  sc.add(boxC(0.9, 0.12, 2.0, MAT.blackPlastic, 0, 0.62, 0.1), rbox(1.05, 1.1, 1.9, 0.25, red, 0, 1.25, -0.95), rbox(0.95, 0.3, 1.5, 0.12, MAT.blackPlastic, 0, 1.95, -0.85));
  sc.add(rbox(1.0, 1.9, 0.5, 0.2, red, 0, 1.55, 1.25), rbox(0.85, 0.35, 0.9, 0.12, red, 0, 0.9, 1.75));
  const hb = cyl(0.04, 0.04, 1.9, MAT.chrome, 0, 2.75, 1.35, 8); hb.rotation.z = HP; sc.add(hb);
  sc.add(rbox(0.7, 0.4, 0.4, 0.12, red, 0, 2.7, 1.45), boxC(0.3, 0.2, 0.06, std({ color: 0xfff6d0, emissive: 0x332a10 }), 0, 2.72, 1.66));
  S.colliders.push({ x0: 1.4, x1: 2.5, z0: 11.4, z1: 15.6, active: () => S.furn.visible });

  // --- neighbours, street
  nbHouse(S, { x0: 6, x1: 34, z0: -19, z1: -4, floors: 1, color: '#c8e8e0', trim: '#3f93cf' });
  nbHouse(S, { x0: 4, x1: 30, z0: 24.5, z1: 40, floors: 1, color: '#efe3c6', trim: '#d6a640' });
  nbHouse(S, { x0: 5, x1: 32, z0: -44, z1: -26, floors: 2, color: '#f3d9a8', trim: '#b0563b' });
  nbHouse(S, { x0: 4, x1: 36, z0: 47, z1: 63, floors: 1, color: '#d7e8c4', trim: '#6f9a4a' });
  nbHouse(S, { x0: -54, x1: -30, z0: -14, z1: 4, floors: 2, color: '#f2f0ea', trim: '#7d8a96', y: ROAD_Y, doorFace: 'e' });
  nbHouse(S, { x0: -52, x1: -30, z0: 12, z1: 30, floors: 1, color: '#f0c9a5', trim: '#9b4f2d', y: ROAD_Y, doorFace: 'e' });
  nbHouse(S, { x0: -56, x1: -32, z0: 37, z1: 55, floors: 1, color: '#cfe0f0', trim: '#4a6f99', y: ROAD_Y, doorFace: 'e' });
  // AC outdoor unit on north neighbour, facing our plot
  const ac = new THREE.Group(); ac.position.set(26, 6, -3.55);
  ac.add(boxC(2.6, 1.9, 0.9, MAT.whitePlastic, 0, 0, 0)); const fan = cyl(0.6, 0.6, 0.05, MAT.blackPlastic, -0.4, 0, 0.46, 20); fan.rotation.x = Math.PI / 2; ac.add(fan); S.neigh.add(ac);
  // neighbours' front & side walls
  const nbw = (x0, x1, z0, z1, h, col) => { const m = MAT.ext.clone(); m.color.set(col); bx(S.neigh, m, x0, x1, 0, h, z0, z1); S.colliders.push({ x0, x1, z0, z1 }); };
  nbw(0, 0.375, -50, -24, 3.5, '#efe7d4'); nbw(0, 0.375, -22, -1.5, 3.5, '#c8e8e0');
  nbw(0, 0.375, 21, 28, 4, '#4bb39a'); nbw(0, 0.375, 33, 45, 4, '#4bb39a');
  nbw(0, 0.375, 46, 70, 3.5, '#dfe9d0');
  [[-1.875, -1.25, -1.875], [-1.25, -0.625, -1.25], [-0.625, 0.02, -0.625]].forEach(([a, b, t]) => bx(S.neigh, std({ color: 0xb23a3a, roughness: 0.7 }), a, b, ROAD_Y, t, 28.3, 32.7));
  // trees
  broadTree(S.neigh, 48.5, 26, 0, 8, 9);
  broadTree(S.neigh, -40, 36, ROAD_Y, 7, 9);
  broadTree(S.neigh, 22, -51, 0, 7, 10);
  palm(S.neigh, 2.5, -6.5, 0, 30, 0.06); palm(S.neigh, 36.5, -22, 0, 26, -0.05); palm(S.neigh, 1.8, 23.4, 0, 28, -0.07);
  palm(S.neigh, -27, 8, ROAD_Y, 32, 0.05); palm(S.neigh, -25, -22, ROAD_Y, 27, 0.08); palm(S.neigh, 41, 31, 0, 30, -0.06);
  for (let x = 6; x < 33; x += 3.2) S.neigh.add(leafCloud(x + rand(), 1.4, -2.4 + rand() * 0.5, 1.6, 1.3, 0.9, 16, 1.2));
  // grass tufts
  const tuft = new THREE.PlaneGeometry(1.4, 1.1); tuft.translate(0, 0.55, 0); const t2 = tuft.clone(); t2.rotateY(Math.PI / 2);
  const tg = mergeGeometries([tuft, t2]);
  const spots = [];
  for (let i = 0; i < 1400; i++) {
    const r = rand(); let x, z, y = 0;
    if (r < 0.3) { x = 1 + rand() * 40; z = -3.6 + rand() * 3.2; }
    else if (r < 0.5) { x = 1 + rand() * 40; z = 21.3 + rand() * 3; }
    else if (r < 0.72) { x = -21 + rand() * 20; z = -80 + rand() * 180; y = ROAD_Y; if (x > -18 && x < -3) continue; }
    else if (r < 0.8) { x = 0.5 + rand() * 42; z = rand() < 0.5 ? 0.45 + rand() * 0.4 : 20.1 + rand() * 0.45; if (x > 1.6 && x < 39.4 && z > 19) continue; }
    else { x = 36 + rand() * 30; z = -30 + rand() * 80; if (x < 44 && z > -2 && z < 23) continue; }
    spots.push([x, y, z]);
  }
  const im = new THREE.InstancedMesh(tg, MAT.grassCard, spots.length); const dm = new THREE.Object3D();
  spots.forEach((s, i) => { dm.position.set(s[0], s[1], s[2]); dm.rotation.y = rand() * 3; dm.scale.setScalar(0.6 + rand() * 0.9); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
  im.receiveShadow = true; S.neigh.add(im);
  // electric poles, wires, street light
  const poles = [-34, 24, 82];
  poles.forEach((z) => { const p = cyl(0.22, 0.32, 30, MAT.concrete, -1.8, ROAD_Y + 15, z, 10); S.neigh.add(p); bx(S.neigh, MAT.concrete, -3.2, -0.4, ROAD_Y + 27.5, ROAD_Y + 27.9, z - 0.15, z + 0.15); S.colliders.push({ x0: -2.1, x1: -1.5, z0: z - 0.3, z1: z + 0.3 }); });
  for (let w = 0; w < 3; w++) for (let i = 0; i < poles.length - 1; i++) {
    const x = -3.0 + w * 1.1, pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector3(x, ROAD_Y + 27.9 - Math.sin(Math.PI * t) * 2.2, lerp(poles[i], poles[i + 1], t))); }
    S.neigh.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), MAT.wire));
  }
  const arm = bx(S.neigh, MAT.metalGrey, -1.8, -5.5, ROAD_Y + 22, ROAD_Y + 22.2, 23.9, 24.1);
  const lampMat = std({ color: 0xffffff, emissive: 0xffd29a, emissiveIntensity: 0 });
  const lamp = boxC(1.2, 0.25, 0.6, lampMat, -5.6, ROAD_Y + 21.9, 24); S.neigh.add(lamp);
  const sl = new THREE.SpotLight(0xffc98a, 0, 60, 1.0, 0.6, 1.2); sl.position.set(-5.6, ROAD_Y + 21.7, 24); sl.target.position.set(-6, ROAD_Y, 18); S.neigh.add(sl, sl.target);
  S.nightLights.push({ light: sl, mat: lampMat, k: 140 });
  // trunks + all free-standing site furniture are solid
  for (const [x, z, r] of [[48.5, 26, 0.9], [-40, 36, 0.9], [22, -51, 0.9], [2.5, -6.5, 0.6], [36.5, -22, 0.6], [1.8, 23.4, 0.6], [-27, 8, 0.6], [-25, -22, 0.6], [41, 31, 0.6]]) S.colliders.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
  autoColliders(S.colliders, S.furn);
  S.grass = im;
  mergeStatic(S.furn); mergeStatic(S.group, (o) => o === S.furn); mergeStatic(S.neigh, (o) => o === im);
  return S;
}
