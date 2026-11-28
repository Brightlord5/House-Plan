
// ================= 03 HOUSE: layouts, walls, doors, windows, floors, roof =================
// Flipped plan: rooms on the north (windows onto the verandah), passage/blind wall on the south boundary.
const HP = Math.PI / 2;
const EXT_WALLS = (L) => [
  { id: 'west', axis: 'z', c: 3.875, a: 5.75, b: 20.25, t: T_OUT, matA: 'ext', matB: 'intBed', ext: -1, open: [
    { a: 7.25, b: 10.75, type: 'win', sill: 3, head: 7 },
    { a: 17.75, b: 19.5, type: 'vent', sill: 5.25, head: 7 }] },
  { id: 'east', axis: 'z', c: 39.125, a: 5.75, b: 20.25, t: T_OUT, matA: 'intKit', matB: 'ext', ext: 1, open: [
    { a: 6.75, b: 9.75, type: 'door', leaf: 'back', hinge: 'a', swing: -1, name: 'back door' },
    { a: 14, b: 16.5, type: 'win', sill: 3.75, head: 7 }] },
  { id: 'north', axis: 'x', c: 5.375, a: HOUSE.x0, b: HOUSE.x1, t: T_OUT, matA: 'ext', ext: -1, open: L.north },
  { id: 'south', axis: 'x', c: 20.625, a: HOUSE.x0, b: HOUSE.x1, t: T_OUT, matB: 'ext', ext: 1, noChajja: true, open: L.southOpen || [] },
];
const COMMON_INNER = [
  { axis: 'z', c: 13.1875, a: 5.75, b: 20.25, matA: 'intBed', open: [{ a: 11.75, b: 14.75, type: 'door', leaf: 'flush', hinge: 'b', swing: -1, name: 'bedroom door' }] },
  { axis: 'x', c: 14.1875, a: 4.25, b: 9.875, matA: 'intBed', open: [{ a: 6.5, b: 9.0, type: 'door', leaf: 'pvc', hinge: 'a', swing: -1, name: 'bathroom door' }] },
  { axis: 'z', c: 9.6875, a: 14.375, b: 20.25, matB: 'intBed' },
  { axis: 'z', c: 32.4375, a: 5.75, b: 20.25, matB: 'intKit', open: [{ a: 6.0, b: 9.25, type: 'arch', head: 7 }] },
];
const BATH = { x0: 4.25, x1: 9.5, z0: 14.375, z1: 20.25 };
const BATHBLOCK = { x0: 3.5, x1: 9.875, z0: 14.0, z1: 21 };
const KIT = { x0: 32.625, x1: 38.75, z0: 5.75, z1: 20.25 };
const NWIN = (hallWin, midWin) => [
  { a: 6, b: 9.5, type: 'win', sill: 3, head: 7 },
  { a: 15.25, b: 18.75, type: 'door', leaf: 'teak', hinge: 'a', swing: 1, name: 'main door' },
  { a: hallWin[0], b: hallWin[1], type: 'win', sill: 3, head: 7 },
  { a: midWin[0], b: midWin[1], type: 'win', sill: 3, head: 7 },
  { a: 34.75, b: 37.25, type: 'win', sill: 3.75, head: 7 }];
const COMMON_ROOMS = (bedName) => [
  { id: 'bed1', name: bedName, r: [4.25, 13.0, 5.75, 14.0], fan: [8.6, 9.9], tube: [13.0, 8.6, -HP], sw: [13.0, 15.3, -HP] },
  { id: 'bath', name: 'Master Bath', r: [BATH.x0, BATH.x1, BATH.z0, BATH.z1], tube: [BATH.x1, 18.6, -HP, 1.6], sw: [9.55, 14.0, Math.PI] },
  { id: 'kitchen', name: 'Kitchen', r: [KIT.x0, KIT.x1, KIT.z0, KIT.z1], tube: [KIT.x0, 11, HP], sw: [KIT.x0, 9.8, HP] },
];

const LAYOUTS = {
  '2bhk': {
    north: NWIN([19.5, 22], [26, 29.5]),
    southOpen: [{ a: 26.5, b: 29.5, type: 'vent', sill: 6, head: 7 }],
    inner: [
      { axis: 'z', c: 22.9375, a: 5.75, b: 20.25, matB: 'intBed', open: [{ a: 6.25, b: 9.25, type: 'arch', head: 7.5 }] },
      { axis: 'x', c: 9.4375, a: 23.125, b: 32.25, matB: 'intBed', winIn: 1, open: [{ a: 24, b: 27, type: 'door', leaf: 'flush', hinge: 'a', swing: 1, name: 'bedroom door' }, { a: 28.5, b: 31.25, type: 'win', sill: 3, head: 7 }] },
    ],
    rooms: [...COMMON_ROOMS('Master Bedroom'),
      { id: 'hall', name: 'Hall', r: [13.375, 22.75, 5.75, 20.25], fan: [18, 11.5], tube: [18, 20.25, Math.PI], sw: [19.15, 5.75, 0] },
      { id: 'bed2', name: 'Bedroom 2', r: [23.125, 32.25, 9.625, 20.25], fan: [27.7, 14.9], tube: [32.25, 15, -HP], sw: [27.6, 9.625, 0] },
      { id: 'corr', name: 'Passage', r: [23.125, 32.25, 5.75, 9.25], noDims: true, tube: [25.5, 9.25, Math.PI, 2.5], sw: [23.6, 9.25, Math.PI] },
    ],
    hallX1: 22.75, almirah: [11.44, 20.25, Math.PI], cupboards: [[23.125, 18.0, HP, 3.5]],
    beds: [[13.0, 9.0, 5], [32.25, 15.5, 4.5]], lounge: { sofaZ: 17.0, tvZ: 17.5, tableZ: 17.1 },
    tour: [[-14, 4], [-3, 4.1], [0.9, 3.4], [2.8, 2.8], [8, 2.7], [16.5, 2.8], [17, 7.5], [17.5, 11], [15, 13.2], [12.2, 13.2], [9.5, 12.6], [7.8, 13.0], [7.6, 16.4], [7.8, 13.0], [10.5, 13], [14.5, 13.2], [19, 9.5], [23.5, 7.5], [25.5, 7.5], [25.5, 11.5], [27, 12.3], [25.5, 11], [25.5, 7.6], [31, 7.6], [34.5, 7.8], [36, 8.2], [38.5, 8.25], [41.6, 8.25], [41.6, 9.8], [41.3, 14.4], [41.6, 9], [41.7, 5.5], [40.6, 3.7], [36, 3.7], [20, 2.7], [6, 2.7], [2.6, 2.8], [0.9, 4], [-4, 4]],
  },
  '1bhk': {
    north: NWIN([20, 23], [26.5, 30]),
    inner: [
      { axis: 'z', c: 24.6875, a: 5.75, b: 20.25, open: [{ a: 6.25, b: 10.25, type: 'arch', head: 7.5 }] },
    ],
    rooms: [...COMMON_ROOMS('Bedroom'),
      { id: 'hall', name: 'Hall', r: [13.375, 24.5, 5.75, 20.25], fan: [18.9, 12.8], tube: [18.9, 20.25, Math.PI], sw: [19.15, 5.75, 0] },
      { id: 'dining', name: 'Dining', r: [24.875, 32.25, 5.75, 20.25], fan: [28.5, 12.8], tube: [28.5, 20.25, Math.PI], sw: [32.25, 13.8, -HP] },
    ],
    hallX1: 24.5, almirah: [11.44, 20.25, Math.PI], cupboards: [],
    beds: [[13.0, 9.0, 5]], dining: { x: 27.6, z: 17.9, along: 'x' }, lounge: { sofaZ: 17.0, tvZ: 17.5, tableZ: 17.1 },
    tour: [[-14, 4], [-3, 4.1], [0.9, 3.4], [2.8, 2.8], [8, 2.7], [16.5, 2.8], [17, 7.5], [17.5, 11], [15, 13.2], [12.2, 13.2], [9.5, 12.6], [7.8, 13.0], [7.6, 16.4], [7.8, 13.0], [10.5, 13], [14.5, 13.2], [19, 9.5], [24.7, 8.2], [29.5, 8], [33.5, 7.8], [36, 8.2], [38.5, 8.25], [41.6, 8.25], [41.6, 9.8], [41.3, 14.4], [41.6, 9], [41.7, 5.5], [40.6, 3.7], [36, 3.7], [20, 2.7], [6, 2.7], [2.6, 2.8], [0.9, 4], [-4, 4]],
  },
};

function wallBox(w, s0, s1, y0, y1, n0, n1, sloped) {
  const top = sloped ? (x) => wallTopY(x) : null;
  return w.axis === 'x' ? boxGeo(s0, s1, y0, y1, w.c + n0, w.c + n1, top) : boxGeo(w.c + n0, w.c + n1, y0, y1, s0, s1, top);
}
function wpos(w, s, y, n) { return w.axis === 'x' ? [s, y, w.c + n] : [w.c + n, y, s]; }
function wallRotY(w, dir) { if (w.axis === 'x') return dir > 0 ? 0 : Math.PI; return dir > 0 ? -HP : HP; }
function wallNormal(w, sign) { return w.axis === 'x' ? [0, sign] : [sign, 0]; }
function wallMats(w) { const A = MAT[w.matA || 'int'], B = MAT[w.matB || 'int']; return w.axis === 'x' ? [A, A, A, A, B, A] : [B, A, A, A, A, A]; }

function buildWall(H, w) {
  const t = w.t || T_IN; w.t = t;
  const mats = wallMats(w), floor = w.floor ?? PLINTH;
  const opens = (w.open || []).slice().sort((p, q) => p.a - q.a);
  const add = (s0, s1, y0, y1, sl) => { if (s1 - s0 < 0.01 || y1 - y0 < 0.01 && !sl) return; H.walls.add(mesh(wallBox(w, s0, s1, y0, y1, -t / 2, t / 2, sl), mats)); };
  const col = (s0, s1) => { if (s1 - s0 < 0.01) return; H.colliders.push(w.axis === 'x' ? { x0: s0, x1: s1, z0: w.c - t / 2, z1: w.c + t / 2 } : { x0: w.c - t / 2, x1: w.c + t / 2, z0: s0, z1: s1 }); };
  const seg = (s0, s1, kind) => { if (s1 - s0 > 0.01) H.map.segs.push({ axis: w.axis, c: w.c, t, s0, s1, kind }); };
  const hAvg = w.axis === 'x' ? (wallTopY(w.a) + wallTopY(w.b)) / 2 - floor : wallTopY(w.c) - floor;
  let area = (w.b - w.a) * hAvg, cur = w.a, ccur = w.a;
  for (const o of opens) {
    add(cur, o.a, floor, floor + 1, true); seg(cur, o.a, 'wall');
    const sill = o.sill || 0, head = o.head || DOOR_H;
    if (sill > 0) add(o.a, o.b, floor, floor + sill, false);
    add(o.a, o.b, floor + head, floor + head + 1, true);
    area -= (o.b - o.a) * (head - sill);
    if (o.type === 'door' || o.type === 'arch') { col(ccur, o.a); ccur = o.b; }
    seg(o.a, o.b, o.type);
    if (o.type === 'door') addDoor(H, w, o, floor);
    else if (o.type === 'win' || o.type === 'vent') { addWindow(H, w, o); if (w.ext) H.windows.push({ axis: w.axis, c: w.c, t, a: o.a, b: o.b, y0: floor + (o.sill || 0), y1: floor + head, inS: -w.ext }); }
    if (o.type === 'arch') H.qty.lintel += (o.b - o.a) + 1;
    if (w.ext && !w.noChajja && o.type !== 'arch') { // sunshade (chajja) + lintel
      const out = w.ext, n0 = out * t / 2, n1 = out * (t / 2 + (o.type === 'vent' ? 0.8 : 1.5));
      const yb = floor + head + 0.15;
      H.walls.add(mesh(wallBox(w, o.a - 0.45, o.b + 0.45, yb, yb + 0.3, Math.min(n0, n1), Math.max(n0, n1)), MAT.band));
      H.qty.lintel += (o.b - o.a) + 1;
      if (o.type === 'win' || o.type === 'vent') H.qty.winArea += (o.b - o.a) * (head - sill);
    }
    cur = o.b;
  }
  add(cur, w.b, floor, floor + 1, true); col(ccur, w.b); seg(cur, w.b, 'wall');
  if (t > 0.5) H.qty.wall9 += area; else H.qty.wall45 += area;
  H.qty.wallRft += w.b - w.a;
}

function buildLeaf(g, kind, w, h, th) {
  const M = kind === 'teak' || kind === 'back' ? MAT.teak : kind === 'pvc' ? MAT.pvc : kind === 'tin' ? MAT.tin : MAT.laminate;
  g.add(boxC(w, h, th, M, w / 2, h / 2, 0));
  const z = th / 2 + 0.015;
  if (kind === 'teak') {
    const pw = (w - 0.75) / 2, rows = [[0.5, 2.0], [2.85, 1.6], [4.8, h - 5.2]];
    for (const s of [1, -1]) for (const [y0, ph] of rows) for (let c = 0; c < 2; c++) {
      const x = 0.25 + c * (pw + 0.25) + pw / 2;
      g.add(boxC(pw, ph, 0.03, MAT.teakDark, x, y0 + ph / 2, s * z));
      g.add(boxC(pw - 0.3, ph - 0.3, 0.03, MAT.teak, x, y0 + ph / 2, s * (z + 0.025)));
    }
    for (const s of [1, -1]) { const hd = cyl(0.035, 0.035, 0.7, MAT.brass, w - 0.3, 3.3, s * (th / 2 + 0.12), 10); g.add(hd); g.add(boxC(0.05, 0.05, 0.12, MAT.brass, w - 0.3, 3.62, s * (th / 2 + 0.06)), boxC(0.05, 0.05, 0.12, MAT.brass, w - 0.3, 2.98, s * (th / 2 + 0.06))); }
    g.add(boxC(0.22, 0.42, 0.04, MAT.brass, w - 0.3, 3.0, z + 0.01));
  } else if (kind === 'pvc' || kind === 'tin') {
    for (const s of [1, -1]) for (let y = 0.8; y < h - 0.4; y += 1.1) g.add(boxC(w - 0.25, 0.05, 0.02, kind === 'tin' ? MAT.metalGrey : MAT.whitePlastic, w / 2, y, s * z));
    for (const s of [1, -1]) g.add(boxC(0.06, 0.3, 0.08, MAT.chrome, w - 0.25, 3.2, s * (th / 2 + 0.04)));
  } else if (kind === 'back') {
    for (const y of [0.8, 3.4, h - 0.9]) g.add(boxC(w - 0.2, 0.42, 0.05, MAT.teakDark, w / 2, y, -z - 0.01));
    for (const s of [1, -1]) g.add(boxC(0.06, 0.35, 0.1, MAT.metalDark, w - 0.25, 3.3, s * (th / 2 + 0.05)));
  } else {
    for (const s of [1, -1]) { g.add(boxC(0.05, 0.05, 0.14, MAT.chrome, w - 0.28, 3.3, s * (th / 2 + 0.07))); g.add(boxC(0.38, 0.05, 0.05, MAT.chrome, w - 0.42, 3.3, s * (th / 2 + 0.14))); g.add(boxC(0.12, 0.45, 0.02, MAT.chrome, w - 0.28, 3.2, s * z)); }
  }
}

function addDoor(H, w, o, floor = PLINTH) {
  const t = w.t, fw = 0.22, head = o.head || DOOR_H, fd = t + 0.06;
  H.walls.add(mesh(mergeGeometries([wallBox(w, o.a, o.a + fw, floor, floor + head, -fd / 2, fd / 2), wallBox(w, o.b - fw, o.b, floor, floor + head, -fd / 2, fd / 2), wallBox(w, o.a, o.b, floor + head - fw, floor + head, -fd / 2, fd / 2)]), MAT.teakDark));
  const th = o.leaf === 'teak' ? 0.16 : 0.12, lw = (o.b - o.a) - 2 * fw - 0.03, lh = head - fw - 0.04;
  const dir = o.hinge === 'a' ? 1 : -1, sH = o.hinge === 'a' ? o.a + fw + 0.015 : o.b - fw - 0.015;
  const n = o.swing * (t / 2 - th / 2 - 0.01);
  const rotY = wallRotY(w, dir), [nx, nz] = wallNormal(w, o.swing);
  const col = w.axis === 'x' ? { x0: o.a, x1: o.b, z0: w.c - t / 2, z1: w.c + t / 2 } : { x0: w.c - t / 2, x1: w.c + t / 2, z0: o.a, z1: o.b };
  const hg = makeHinge(H, H.walls, { pos: wpos(w, sH, floor + 0.02, n), rotY, sgn: swingSign(rotY, nx, nz), max: 1.62, label: o.name || 'door', build: (g) => buildLeaf(g, o.leaf, lw, lh, th) });
  col.active = () => hg.open < 0.35; hg.collider = col;
  H.colliders.push(col);
  if (H.qty.doors) H.qty.doors[o.leaf] = (H.qty.doors[o.leaf] || 0) + 1;
  return hg;
}

function addWindow(H, w, o) {
  const t = w.t, fw = 0.2, fd = Math.min(t, 0.45), y0 = PLINTH + o.sill, y1 = PLINTH + o.head, inS = w.winIn ?? -(w.ext || 1);
  const nc = inS * (t / 2 - fd / 2);
  const fg = [wallBox(w, o.a, o.a + fw, y0, y1, nc - fd / 2, nc + fd / 2), wallBox(w, o.b - fw, o.b, y0, y1, nc - fd / 2, nc + fd / 2), wallBox(w, o.a, o.b, y0, y0 + fw, nc - fd / 2, nc + fd / 2), wallBox(w, o.a, o.b, y1 - fw, y1, nc - fd / 2, nc + fd / 2)];
  H.walls.add(mesh(mergeGeometries(fg), MAT.teakDark));
  // MS grill on the outer side of the frame
  const gn = nc - inS * (fd / 2 - 0.06), bars = [];
  const inner = (o.b - o.a) - 2 * fw, nb = Math.max(2, Math.round(inner / 0.32));
  for (let i = 1; i < nb; i++) { const s = o.a + fw + inner * i / nb; bars.push(wallBox(w, s - 0.025, s + 0.025, y0 + fw, y1 - fw, gn - 0.025, gn + 0.025)); }
  for (const f of [0.33, 0.66]) { const y = y0 + fw + (y1 - y0 - 2 * fw) * f; bars.push(wallBox(w, o.a + fw, o.b - fw, y - 0.06, y + 0.06, gn - 0.012, gn + 0.012)); }
  H.walls.add(mesh(mergeGeometries(bars), MAT.metalDark));
  // inner granite sill
  H.walls.add(mesh(wallBox(w, o.a - 0.12, o.b + 0.12, y0 - 0.07, y0, inS > 0 ? t / 2 - 0.02 : -t / 2 - 0.22, inS > 0 ? t / 2 + 0.22 : -t / 2 + 0.02), MAT.granite));
  const sn = inS * (t / 2 - 0.07), sw = inner / 2 - 0.01, sh = (y1 - y0) - 2 * fw - 0.02;
  if (o.type === 'vent') {
    H.walls.add(mesh(wallBox(w, o.a + fw, o.b - fw, y0 + fw, y1 - fw, sn - 0.02, sn + 0.02), MAT.frosted, false, true));
    return;
  }
  const W = { hinges: [] };
  for (const side of [1, -1]) {
    const sH = side > 0 ? o.a + fw + 0.005 : o.b - fw - 0.005, rotY = wallRotY(w, side), [nx, nz] = wallNormal(w, inS);
    const hg = makeHinge(H, H.walls, { pos: wpos(w, sH, y0 + fw + 0.01, sn), rotY, sgn: swingSign(rotY, nx, nz), max: 1.5, label: 'window', speed: 2.2, build: (g) => {
      const st = 0.13, d = 0.09;
      g.add(boxC(st, sh, d, MAT.teak, st / 2, sh / 2, 0), boxC(st, sh, d, MAT.teak, sw - st / 2, sh / 2, 0), boxC(sw, st, d, MAT.teak, sw / 2, st / 2, 0), boxC(sw, st, d, MAT.teak, sw / 2, sh - st / 2, 0), boxC(sw, 0.08, d, MAT.teak, sw / 2, sh / 2, 0));
      const gl = boxC(sw - 2 * st, sh - 2 * st, 0.02, MAT.glass, sw / 2, sh / 2, 0); gl.castShadow = false; g.add(gl);
      g.add(boxC(0.04, 0.2, 0.06, MAT.brass, sw - 0.12, sh / 2 + 0.25, inS * 0.06));
    } });
    W.hinges.push(hg);
  }
  W.text = () => (W.hinges[0].target > 0.5 ? 'Close' : 'Open') + ' window';
  W.action = () => { const v = W.hinges[0].target > 0.5 ? 0 : 1; W.hinges.forEach((h) => (h.target = v)); };
  W.hinges.forEach((h) => h.pivot.traverse((m) => { if (m.isMesh) m.userData.interact = W; }));
}

function clad(H, mat, axis, c, sign, a, b, y0, y1, holes = []) {
  const cuts = new Set([a, b]);
  holes.forEach((h) => { if (h.b > a && h.a < b) { cuts.add(Math.max(a, h.a)); cuts.add(Math.min(b, h.b)); } });
  const xs = [...cuts].sort((p, q) => p - q); let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2; let ys = [[y0, y1]];
    holes.forEach((h) => { if (mid > h.a && mid < h.b) ys = ys.flatMap(([p, q]) => { const r = []; if (h.y0 > p) r.push([p, Math.min(q, h.y0)]); if (h.y1 < q) r.push([Math.max(p, h.y1), q]); return r.filter(([u, v]) => v - u > 0.01); }); });
    ys.forEach(([p, q]) => {
      const n0 = c, n1 = c + sign * 0.03;
      H.walls.add(mesh(axis === 'x' ? boxGeo(s0, s1, p, q, n0, n1) : boxGeo(n0, n1, p, q, s0, s1), mat, false, true));
      area += (s1 - s0) * (q - p);
    });
  }
  return area;
}

function addLabel(H, text, sub, x, y, z) {
  const d = document.createElement('div'); d.className = 'room-label'; d.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
  const o = new CSS2DObject(d); o.position.set(x, y, z); H.labels.add(o); return o;
}

function buildRoof(H) {
  const R = H.roof, BB = BATHBLOCK;
  R.add(corrugatedSheet(2.5, 41.0, 2.5, BB.z0, roofUnderY));
  R.add(corrugatedSheet(BB.x1 + 0.05, 41.0, BB.z0, 21.0, roofUnderY));
  const xs = [2.75, 5.5, 9.0, 12.5, 16.5, 20.5, 24.5, 28.5, 32.5, 36.0, 39.2, 40.8];
  const g = [];
  for (const x of xs) { const y = roofUnderY(x), z1 = x < BB.x1 ? BB.z0 : 21; g.push(boxGeo(x - 0.09, x + 0.09, y - 0.03, y, 2.5, z1), boxGeo(x - 0.09, x - 0.06, y - PURLIN_D, y, 2.5, z1)); }
  R.add(mesh(mergeGeometries(g), MAT.metalGrey));
  const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 18.5, 12, 1, true, 0, Math.PI), std({ color: 0x8d8f8c, roughness: 0.5, side: THREE.DoubleSide }));
  gut.rotation.x = HP; gut.rotation.z = Math.PI; gut.position.set(41.1, roofUnderY(41) - 0.05, 11.75); R.add(gut);
  H.qty.roofArea = (41.0 - 2.5) * (BB.z0 - 2.5) + (41.0 - BB.x1) * (21 - BB.z0);
}
// RCC slab over the master bath carrying the water tank (sheets can't take the load)
function buildBathBlock(H) {
  const B = BATHBLOCK, y0 = PLINTH + 10.0, ys = PLINTH + 11.7, W = H.walls;
  bx(W, MAT.ext, B.x0, B.x1, y0, ys, B.z0, B.z0 + 0.375); bx(W, MAT.ext, B.x0, B.x1, y0, ys, B.z1 - 0.75, B.z1);
  bx(W, MAT.ext, B.x0, B.x0 + 0.75, y0, ys, B.z0, B.z1); bx(W, MAT.ext, B.x1 - 0.375, B.x1, y0, ys, B.z0, B.z1);
  bx(W, MAT.band, B.x0 - 0.15, B.x1 + 0.15, ys, ys + 0.45, B.z0 - 0.15, B.z1);
  const tank = new THREE.Group(); tank.position.set(6.7, ys + 0.45, 17.5);
  tank.add(cyl(1.4, 1.45, 3.1, MAT.tank, 0, 1.55, 0, 28), cyl(0.6, 0.7, 0.3, MAT.tank, 0, 3.25, 0, 20));
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.05, 6, 32), MAT.tank); r.rotation.x = HP; r.position.y = 0.5 + i * 0.7; r.castShadow = true; tank.add(r); }
  tank.add(cyl(0.08, 0.08, 1.2, MAT.pvc, 1.5, 0.3, 0, 8));
  W.add(tank);
  addLabel(H, 'Water tank', '500 L on RCC slab', 6.7, ys + 4.2, 17.5);
}

function addTube(H, room, x, z, rotY, len = 4) {
  const g = new THREE.Group(); const y = Math.min(PLINTH + 7.7, wallTopY(x) - 0.6);
  g.position.set(x, y, z); g.rotation.y = rotY; H.walls.add(g);
  g.add(boxC(len, 0.14, 0.1, MAT.whitePlastic, 0, 0, 0.05));
  const tm = MAT.tubeOff.clone(); const tube = cyl(0.06, 0.06, len - 0.2, tm, 0, -0.03, 0.15, 10); tube.rotation.z = HP; tube.castShadow = false; g.add(tube);
  const L = new THREE.PointLight(0xfff3e2, 0, 16, 1.6); L.position.set(0, -0.4, 1.4); g.add(L);
  room.lights.push(L); room.emissive.push(tm);
}
function addFan(H, room, x, z) {
  const top = roofUnderY(x) - 0.1, yF = Math.min(PLINTH + 8.6, top - 1.1);
  const g = new THREE.Group(); g.position.set(x, yF, z); H.walls.add(g);
  g.add(cyl(0.04, 0.04, top - yF, MAT.whitePlastic, 0, (top - yF) / 2, 0, 8), cyl(0.18, 0.22, 0.25, MAT.whitePlastic, 0, top - yF - 0.12, 0, 16));
  const rot = new THREE.Group(); g.add(rot);
  rot.add(cyl(0.36, 0.4, 0.3, MAT.whitePlastic, 0, 0, 0, 24), cyl(0.25, 0.25, 0.1, MAT.chrome, 0, -0.19, 0, 20));
  for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.y = i * 2.094; const bl = boxC(2.0, 0.025, 0.42, MAT.whitePlastic, 1.35, 0, 0); bl.rotation.x = 0.12; b.add(bl, boxC(0.5, 0.05, 0.12, MAT.chrome, 0.45, 0, 0)); rot.add(b); }
  rot.userData.noMerge = true;
  room.fan = { rot, speed: 0 };
}
function addSwitch(H, room, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, PLINTH + 4.2, z); g.rotation.y = rotY; H.walls.add(g);
  const plate = boxC(0.55, 0.7, 0.06, MAT.whitePlastic, 0, 0, 0.03); g.add(plate);
  const keys = []; for (let i = 0; i < 4; i++) { const k = boxC(0.09, 0.16, 0.05, MAT.whitePlastic, -0.18 + i * 0.12, 0.12, 0.08); g.add(k); keys.push(k); }
  g.add(boxC(0.36, 0.22, 0.05, std({ color: 0xdedbd3, roughness: 0.4 }), 0, -0.16, 0.07));
  room.keys = keys;
  const I = { text: () => (room.on ? 'Turn off ' : 'Turn on ') + room.name.toLowerCase() + (room.fan ? ' light & fan' : ' light'), action: () => setRoom(room, !room.on) };
  g.traverse((m) => { if (m.isMesh) m.userData.interact = I; });
}
function setRoom(room, on) {
  room.on = on;
  room.lights.forEach((l) => (l.intensity = on ? (room.k || LIGHT_K) : 0));
  room.emissive.forEach((m) => (m.emissiveIntensity = on ? 2.2 : 0));
  if (room.keys) room.keys.forEach((k, i) => (k.rotation.x = on && i < 2 ? -0.35 : 0.2));
  shadowDirty();
}
const LIGHT_K = 260;

function buildHouse(key) {
  const L = LAYOUTS[key];
  const H = { key, windows: [], group: new THREE.Group(), walls: new THREE.Group(), roof: new THREE.Group(), furn: new THREE.Group(), labels: new THREE.Group(), colliders: [], hinges: [], rooms: [], map: { segs: [] },
    qty: { wall9: 0, wall45: 0, wallRft: 0, lintel: 0, winArea: 0, roofArea: 0, doors: {}, tileArea: 0, floorArea: 0, platformRft: 0, points: 0 } };
  H.group.add(H.walls, H.roof, H.furn, H.labels);
  // plinth (house + raised verandah), floors, steps
  bx(H.walls, MAT.plinth, HOUSE.x0, HOUSE.x1, 0, PLINTH, VER.z0, HOUSE.z1);
  const fl = (x0, x1, z0, z1, y, mat) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-HP); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); boxUV(g); H.walls.add(mesh(g, mat, false, true)); };
  fl(IN.x0, IN.x1, IN.z0, IN.z1, PLINTH + 0.005, MAT.tile);
  fl(VER.x0, VER.x1, VER.z0, HOUSE.z0 + 0.1, PLINTH + 0.005, MAT.tile);
  fl(BATH.x0, BATH.x1, BATH.z0, BATH.z1, PLINTH + 0.015, MAT.bathFloor);
  bx(H.walls, MAT.graniteStep, HOUSE.x0 - 0.06, HOUSE.x0 + 0.3, PLINTH - 0.04, PLINTH + 0.03, VER.z0, HOUSE.z0);
  bx(H.walls, MAT.graniteStep, HOUSE.x1 - 0.3, HOUSE.x1 + 0.06, PLINTH - 0.04, PLINTH + 0.03, VER.z0, HOUSE.z0);
  for (const [a, b, h] of [[2.0, 2.75, 0.5], [2.75, 3.5, 1.0]]) { bx(H.walls, MAT.plinth, a, b, 0, h - 0.05, FSTEP.z0, FSTEP.z1); bx(H.walls, MAT.graniteStep, a - 0.05, b, h - 0.05, h, FSTEP.z0, FSTEP.z1); }
  for (const Z of [BSTEP, VBSTEP]) for (const [a, b, h] of [[39.5, 40.25, 1.0], [40.25, 41.0, 0.5]]) { bx(H.walls, MAT.plinth, a, b, 0, h - 0.05, Z.z0, Z.z1); bx(H.walls, MAT.graniteStep, a, b + 0.05, h - 0.05, h, Z.z0, Z.z1); }
  H.qty.floorArea = (IN.x1 - IN.x0) * (IN.z1 - IN.z0) + (VER.x1 - VER.x0) * (VER.z1 - VER.z0);
  // walls
  [...EXT_WALLS(L), ...L.inner, ...COMMON_INNER].forEach((w) => buildWall(H, { ...w, open: (w.open || []).map((o) => ({ ...o })) }));
  // bathroom tiles to 7 ft, kitchen dado
  const y0 = PLINTH, y7 = PLINTH + 7;
  let ta = 0;
  ta += clad(H, MAT.bathWall, 'x', BATH.z0, 1, BATH.x0, BATH.x1, y0, y7, [{ a: 6.5, b: 9.0, y0: y0 - 1, y1: y7 + 1 }]);
  ta += clad(H, MAT.bathWall, 'x', BATH.z1, -1, BATH.x0, BATH.x1, y0, y7);
  ta += clad(H, MAT.bathWall, 'z', BATH.x0, 1, BATH.z0, BATH.z1, y0, y7, [{ a: 17.75, b: 19.5, y0: PLINTH + 5.25, y1: y7 + 1 }]);
  ta += clad(H, MAT.bathWall, 'z', BATH.x1, -1, BATH.z0, BATH.z1, y0, y7);
  ta += clad(H, MAT.dado, 'x', KIT.z1, -1, 33.0, KIT.x1, PLINTH + 2.75, PLINTH + 5);
  ta += clad(H, MAT.dado, 'z', KIT.x1, -1, 12.5, KIT.z1, PLINTH + 2.75, PLINTH + 5, [{ a: 14, b: 16.5, y0: PLINTH + 3.75, y1: y7 }]);
  H.qty.tileArea = ta + (BATH.x1 - BATH.x0) * (BATH.z1 - BATH.z0);
  buildRoof(H);
  buildBathBlock(H);
  buildFixtures(H, L);
  // rooms: lights, fans, switches, labels
  for (const def of L.rooms) {
    const room = { ...def, lights: [], emissive: [], on: false, fan: null };
    if (def.tube) addTube(H, room, def.tube[0], def.tube[1], def.tube[2], def.tube[3] || 4);
    if (def.fan) addFan(H, room, def.fan[0], def.fan[1]);
    if (def.sw) addSwitch(H, room, def.sw[0], def.sw[1], def.sw[2]);
    const [x0, x1, z0, z1] = def.r;
    addLabel(H, def.name, def.noDims ? '' : `${fmtFt(x1 - x0)} × ${fmtFt(z1 - z0)}`, (x0 + x1) / 2, PLINTH + 0.6, (z0 + z1) / 2);
    H.rooms.push(room); H.qty.points += def.fan ? 6 : 4;
  }
  // verandah light + switch (outside, next to the main door)
  const ver = { id: 'ver', name: 'Verandah', lights: [], emissive: [], on: false, k: 60 };
  addTube(H, ver, 12.0, HOUSE.z0, Math.PI, 3); addTube(H, ver, 29.0, HOUSE.z0, Math.PI, 3); H.rooms.push(ver); H.qty.points += 4;
  addSwitch(H, ver, 14.6, HOUSE.z0, Math.PI);
  addLabel(H, 'Verandah', `${fmtFt(VER.z1 - VER.z0)} wide · sitting area`, 20.5, PLINTH + 0.6, 2.7);
  addLabel(H, 'Back yard', 'common toilet · wash area', 41, 0.8, 11.5);
  buildFurniture(H, L);
  autoColliders(H.colliders, H.furn);
  mergeStatic(H.walls); mergeStatic(H.furn); mergeStatic(H.roof);
  return H;
}
