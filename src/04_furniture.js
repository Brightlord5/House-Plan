
// ================= 04 FIXTURES (built-in) & FURNITURE (toggle) =================
function storage(H, parent, { x, z, rotY, w, h, d, mat, loft = false, label = 'cupboard', shelves = 3, furn = false }) {
  const g = new THREE.Group(); g.position.set(x, PLINTH, z); g.rotation.y = rotY; parent.add(g);
  const T = 0.06;
  g.add(boxC(w, h, T, mat, 0, h / 2, T / 2), boxC(T, h, d, mat, -w / 2 + T / 2, h / 2, d / 2), boxC(T, h, d, mat, w / 2 - T / 2, h / 2, d / 2), boxC(w, T, d, mat, 0, h - T / 2, d / 2), boxC(w, 0.25, d, mat, 0, 0.125, d / 2));
  const cols = [0xc2465a, 0x3a6ea5, 0xe4c16b, 0xf3efe7, 0x5c8a52, 0x8e5aa0];
  for (let i = 1; i <= shelves; i++) {
    const y = 0.25 + (h - 0.3) * i / (shelves + 1);
    g.add(boxC(w - 2 * T, 0.05, d - 0.1, mat, 0, y, d / 2));
    for (let k = 0; k < 3; k++) g.add(boxC(w * 0.25, 0.35 + (k % 2) * 0.15, d * 0.6, std({ color: cols[(i * 3 + k) % 6], roughness: 0.95 }), -w / 3 + k * w / 3, y + 0.22, d / 2));
  }
  const dw = w / 2 - 0.02;
  for (const side of [1, -1]) {
    const rot = side > 0 ? 0 : Math.PI;
    makeHinge(H, g, { pos: [-side * w / 2, 0.27, d + 0.03], rotY: rot, sgn: swingSign(rot, 0, 1), max: 1.75, label, speed: 2.4, build: (p) => {
      p.add(boxC(dw, h - 0.32, 0.06, mat, dw / 2, (h - 0.32) / 2, 0));
      p.add(boxC(0.05, 0.6, 0.06, mat === MAT.almirah ? MAT.chrome : MAT.brass, dw - 0.15, (h - 0.32) / 2, 0.06));
      if (mat === MAT.almirah) p.add(boxC(dw - 0.3, h - 0.9, 0.01, std({ color: 0x8a959d, metalness: 0.35, roughness: 0.38 }), dw / 2, (h - 0.32) / 2, 0.035));
    } });
  }
  if (loft) { g.add(boxC(w, 1.05, d, mat, 0, h + 0.62, d / 2)); g.add(boxC(0.02, 0.9, 0.02, MAT.teakDark, 0, h + 0.62, d + 0.01)); }
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const pts = [[-w / 2, 0], [w / 2, 0], [-w / 2, d], [w / 2, d]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
  const col = { x0: Math.min(...pts.map((p) => p[0])), x1: Math.max(...pts.map((p) => p[0])), z0: Math.min(...pts.map((p) => p[1])), z1: Math.max(...pts.map((p) => p[1])) };
  if (furn) col.active = () => H.furn.visible;
  H.colliders.push(col);
  return g;
}

function wcUnit(parent, x, z, rotY) {
  const wc = new THREE.Group(); wc.position.set(x, PLINTH, z); wc.rotation.y = rotY; parent.add(wc);
  const ped = cyl(0.3, 0.38, 1.1, MAT.ceramic, 0, 0.55, 1.05, 24); ped.scale.z = 1.35; wc.add(ped);
  const bowl = cyl(0.55, 0.42, 0.35, MAT.ceramic, 0, 1.15, 1.15, 28); bowl.scale.z = 1.35; wc.add(bowl);
  const seat = cyl(0.57, 0.57, 0.06, MAT.whitePlastic, 0, 1.36, 1.15, 28); seat.scale.z = 1.35; wc.add(seat);
  const lid = cyl(0.55, 0.55, 0.05, MAT.whitePlastic, 0, 1.95, 0.62, 28); lid.scale.z = 1.35; lid.rotation.x = -1.35; wc.add(lid);
  wc.add(rbox(1.5, 1.25, 0.55, 0.06, MAT.ceramic, 0, 2.3, 0.3), cyl(0.1, 0.1, 0.03, MAT.chrome, 0, 2.94, 0.3, 16));
  return wc;
}
function basinUnit(parent, x, z, rotY, mirror = true) {
  const bas = new THREE.Group(); bas.position.set(x, PLINTH, z); bas.rotation.y = rotY; parent.add(bas);
  bas.add(rbox(1.7, 0.45, 1.3, 0.12, MAT.ceramic, 0, 2.7, 0.7), boxC(1.3, 0.05, 0.9, std({ color: 0xdadad6, roughness: 0.1 }), 0, 2.93, 0.7));
  bas.add(cyl(0.05, 0.05, 0.35, MAT.chrome, 0, 3.1, 0.2, 10), boxC(0.06, 0.06, 0.35, MAT.chrome, 0, 3.25, 0.35), cyl(0.12, 0.16, 2.4, MAT.ceramic, 0, 1.2, 0.55, 16));
  if (mirror) bas.add(boxC(1.5, 1.6, 0.04, std({ color: 0xffffff, metalness: 1, roughness: 0.03 }), 0, 4.35, 0.05), boxC(1.6, 0.06, 0.4, MAT.whitePlastic, 0, 3.5, 0.2));
  return bas;
}

function buildFixtures(H, L) {
  const W = H.walls, top = PLINTH + 2.75;
  // ----- kitchen: L-shaped granite platform (south wall + east wall), sink under the east window, stove at the SE corner
  const slab = (x0, x1, z0, z1) => bx(W, MAT.granite, x0, x1, top - 0.1, top, z0, z1);
  slab(33.0, 38.75, 18.25, 20.25);
  slab(36.75, 38.75, 12.5, 14.45); slab(36.75, 38.75, 16.05, 18.25); slab(36.75, 37.15, 14.45, 16.05); slab(38.45, 38.75, 14.45, 16.05);
  bx(W, MAT.cuddapah, 33.0, 33.1, PLINTH, top - 0.1, 18.3, 20.25); bx(W, MAT.cuddapah, 36.75, 38.75, PLINTH, top - 0.1, 12.5, 12.6);
  bx(W, MAT.cuddapah, 36.8, 38.75, PLINTH + 0.95, PLINTH + 1.02, 12.6, 18.25);
  H.colliders.push({ x0: 33.0, x1: 38.75, z0: 18.25, z1: 20.25 }, { x0: 36.75, x1: 38.75, z0: 12.5, z1: 18.25 });
  mergeTo(W, [boxGeo(37.15, 38.45, top - 0.65, top - 0.6, 14.45, 16.05), boxGeo(37.15, 37.2, top - 0.65, top + 0.01, 14.45, 16.05), boxGeo(38.4, 38.45, top - 0.65, top + 0.01, 14.45, 16.05), boxGeo(37.15, 38.45, top - 0.65, top + 0.01, 14.45, 14.5), boxGeo(37.15, 38.45, top - 0.65, top + 0.01, 16.0, 16.05)], MAT.steel);
  W.add(cyl(0.05, 0.05, 0.7, MAT.chrome, 38.6, top + 0.35, 15.25, 10));
  const sp = cyl(0.035, 0.035, 0.6, MAT.chrome, 38.33, top + 0.68, 15.25, 8); sp.rotation.z = HP; W.add(sp);
  H.qty.platformRft = (38.75 - 33.0) + (18.25 - 12.5);
  bx(W, MAT.cuddapah, KIT.x0, KIT.x1, PLINTH + 7.1, PLINTH + 7.3, 18.5, 20.25);
  // ----- built-in wardrobes (with loft above)
  L.cupboards.forEach(([x, z, r, w]) => storage(H, W, { x, z, rotY: r, w, h: 7, d: 1.6, mat: MAT.laminate, loft: true, label: 'cupboard' }));
  // ----- master bath: WC, basin + mirror, glass-screened shower area with geyser
  wcUnit(W, 8.0, BATH.z1, Math.PI);
  H.colliders.push({ x0: 7.3, x1: 8.7, z0: 18.4, z1: BATH.z1 });
  basinUnit(W, BATH.x1, 15.6, -HP);
  H.colliders.push({ x0: 8.2, x1: BATH.x1, z0: 14.75, z1: 16.45 });
  const sh = new THREE.Group(); sh.position.set(BATH.x0, PLINTH, 18.9); sh.rotation.y = HP; W.add(sh);
  const arm = cyl(0.03, 0.03, 0.9, MAT.chrome, 0, 6.6, 0.45, 8); arm.rotation.x = HP; sh.add(arm);
  const head = cyl(0.3, 0.25, 0.08, MAT.chrome, 0, 6.55, 0.9, 20); head.rotation.x = 0.35; sh.add(head);
  sh.add(cyl(0.12, 0.12, 0.2, MAT.chrome, 0, 3.4, 0.1, 14), cyl(0.04, 0.04, 2.9, MAT.chrome, 0.0, 5.0, 0.04, 8));
  sh.add(rbox(1.0, 1.4, 0.9, 0.1, MAT.whitePlastic, -1.0, 7.9, 0.45));
  const gl = boxC(0.04, 6.4, 3.95, std({ color: 0xcfe3ea, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }), 6.35, PLINTH + 3.2, 18.275); gl.castShadow = false; W.add(gl);
  W.add(boxC(0.06, 6.4, 0.06, MAT.chrome, 6.35, PLINTH + 3.2, 16.3));
  H.colliders.push({ x0: 6.3, x1: 6.4, z0: 16.3, z1: BATH.z1 });
  W.add(boxC(0.35, 0.02, 0.35, MAT.steel, 5.3, PLINTH + 0.02, 18.9));
  W.add(cyl(0.48, 0.38, 1.1, MAT.bluePlastic, 5.6, PLINTH + 0.55, 19.6, 20), cyl(0.2, 0.17, 0.35, MAT.redPlastic, 4.8, PLINTH + 0.18, 19.7, 14));
  const rod = cyl(0.03, 0.03, 1.6, MAT.chrome, 5.3, PLINTH + 5, BATH.z0 + 0.15, 8); rod.rotation.z = HP; W.add(rod);
  W.add(boxC(1.0, 1.4, 0.04, std({ color: 0x5d8fc7, roughness: 1 }), 5.3, PLINTH + 4.35, BATH.z0 + 0.18));
  // ----- wash basin in the passage (2 BHK)
  if (L.passBasin) basinUnit(W, L.passBasin[0], L.passBasin[1], Math.PI);
}

function diningSet(H, F, x, z, along) {
  const dt = new THREE.Group(); dt.position.set(x, PLINTH, z); dt.rotation.y = along === 'x' ? HP : 0; F.add(dt);
  dt.add(boxC(2.7, 0.12, 4.2, MAT.teak, 0, 2.5, 0)); for (const lx of [-1.2, 1.2]) for (const lz of [-1.9, 1.9]) dt.add(boxC(0.16, 2.45, 0.16, MAT.teakDark, lx, 1.22, lz));
  dt.add(cyl(0.45, 0.4, 0.12, MAT.steel, 0, 2.62, -0.8, 18), cyl(0.18, 0.18, 0.45, MAT.chrome, 0.4, 2.8, 0.6, 12), cyl(0.15, 0.15, 0.4, MAT.glass, -0.5, 2.76, 1.1, 12));
  [[-1.9, -1.0, HP], [-1.9, 1.0, HP], [1.9, -1.0, -HP], [1.9, 1.0, -HP]].forEach(([lx, lz, r]) => {
    const c = new THREE.Group(); c.position.set(lx, 0, lz); c.rotation.y = r; dt.add(c);
    c.add(boxC(1.4, 0.1, 1.4, MAT.teak, 0, 1.5, 0), boxC(1.4, 1.6, 0.1, MAT.teak, 0, 2.3, -0.65));
    for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) c.add(boxC(0.1, 1.5, 0.1, MAT.teakDark, a, 0.75, b));
  });
  const [hx, hz] = along === 'x' ? [2.3, 2.5] : [2.5, 2.3];
  H.colliders.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, active: () => H.furn.visible });
}

function plasticChair(col, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, PLINTH, z); g.rotation.y = rotY;
  const m = std({ color: col, roughness: 0.4 });
  g.add(rbox(1.5, 0.12, 1.45, 0.05, m, 0, 1.45, 0));
  const b = rbox(1.45, 1.4, 0.12, 0.05, m, 0, 2.2, -0.75); b.rotation.x = -0.15; g.add(b);
  for (const [lx, lz] of [[-0.62, 0.6], [0.62, 0.6], [-0.65, -0.65], [0.65, -0.65]]) { const l = cyl(0.07, 0.09, 1.45, m, lx, 0.72, lz, 8); l.rotation.x = lz > 0 ? 0.1 : -0.08; g.add(l); }
  g.add(rbox(0.12, 0.1, 1.3, 0.04, m, -0.72, 2.0, -0.05), rbox(0.12, 0.1, 1.3, 0.04, m, 0.72, 2.0, -0.05));
  return g;
}

function buildFurniture(H, L) {
  const F = H.furn, hx0 = 13.375, hx1 = L.hallX1, cx = (hx0 + hx1) / 2;
  const fcol = (x0, x1, z0, z1) => H.colliders.push({ x0, x1, z0, z1, active: () => H.furn.visible });
  // --- hall: TV on the bedroom-side wall, sofa facing it, rug, coffee table
  const LG = L.lounge;
  const sofa = new THREE.Group(); sofa.position.set(hx1 - 1.45, PLINTH, LG.sofaZ); sofa.rotation.y = -HP; F.add(sofa);
  sofa.add(rbox(6.2, 1.0, 2.6, 0.12, MAT.sofa, 0, 0.75, 0), rbox(6.2, 1.6, 0.6, 0.15, MAT.sofa, 0, 1.85, -1.0));
  for (let i = 0; i < 3; i++) { sofa.add(rbox(1.8, 0.45, 2.0, 0.18, MAT.sofa, -1.9 + i * 1.9, 1.45, 0.2)); sofa.add(rbox(1.75, 1.2, 0.45, 0.18, MAT.sofa, -1.9 + i * 1.9, 2.15, -0.6)); }
  sofa.add(rbox(0.55, 1.75, 2.6, 0.15, MAT.sofa, -3.0, 1.1, 0), rbox(0.55, 1.75, 2.6, 0.15, MAT.sofa, 3.0, 1.1, 0));
  sofa.add(rbox(1.0, 1.0, 0.3, 0.12, std({ color: 0xe9c46a, roughness: 0.9 }), -2.2, 2.1, -0.2), rbox(1.0, 1.0, 0.3, 0.12, std({ color: 0xe9c46a, roughness: 0.9 }), 2.2, 2.1, -0.2));
  for (const lx of [-2.9, 2.9]) for (const lz of [-1.1, 1.1]) sofa.add(cyl(0.07, 0.05, 0.25, MAT.teakDark, lx, 0.12, lz, 8));
  fcol(hx1 - 2.8, hx1, LG.sofaZ - 3.15, LG.sofaZ + 3.15);
  const tv = new THREE.Group(); tv.position.set(hx0, PLINTH, LG.tvZ); tv.rotation.y = HP; F.add(tv);
  tv.add(boxC(4.4, 1.5, 1.3, MAT.laminate, 0, 0.75, 0.65), boxC(4.2, 0.05, 1.2, MAT.teakDark, 0, 0.8, 0.65));
  tv.add(boxC(3.6, 2.1, 0.12, MAT.blackPlastic, 0, 4.3, 0.1));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 1.95), MAT.tvScreen); scr.position.set(0, 4.3, 0.165); tv.add(scr);
  tv.add(boxC(0.8, 0.5, 0.6, MAT.blackPlastic, 1.4, 1.75, 0.6), cyl(0.25, 0.3, 0.9, std({ color: 0x3a7d6a, roughness: 0.5 }), -1.6, 1.95, 0.6, 14));
  const TV = { on: false, text: () => (TV.on ? 'Turn off TV' : 'Turn on TV'), action: () => { TV.on = !TV.on; MAT.tvScreen.emissiveIntensity = TV.on ? 1.4 : 0; shadowDirty(); } };
  MAT.tvScreen.emissiveIntensity = 0;
  tv.traverse((m) => { if (m.isMesh) m.userData.interact = TV; });
  fcol(hx0, hx0 + 1.3, LG.tvZ - 2.2, LG.tvZ + 2.2);
  const tcx = (hx0 + 1.3 + hx1 - 2.8) / 2;
  const rug = boxC(4.5, 0.02, 5.6, MAT.rug, tcx, PLINTH + 0.015, LG.tableZ); rug.castShadow = false; F.add(rug);
  const ct = new THREE.Group(); ct.position.set(tcx, PLINTH, LG.tableZ); ct.rotation.y = HP; F.add(ct);
  ct.add(boxC(3.2, 0.12, 1.6, MAT.teak, 0, 1.45, 0), boxC(3.0, 0.06, 1.4, MAT.teakDark, 0, 0.5, 0));
  for (const lx of [-1.45, 1.45]) for (const lz of [-0.65, 0.65]) ct.add(boxC(0.14, 1.4, 0.14, MAT.teakDark, lx, 0.7, lz));
  ct.add(cyl(0.3, 0.25, 0.1, MAT.steel, 0.6, 1.56, 0, 16), boxC(0.9, 0.08, 1.2, std({ color: 0xf2efe6, roughness: 0.9 }), -0.7, 1.55, 0.1));
  fcol(tcx - 0.8, tcx + 0.8, LG.tableZ - 1.6, LG.tableZ + 1.6);
  if (L.dining) diningSet(H, F, L.dining.x, L.dining.z, L.dining.along);
  // --- shoe rack + doormat outside the main door (on the verandah)
  const shoe = new THREE.Group(); shoe.position.set(14.0, PLINTH, HOUSE.z0); shoe.rotation.y = Math.PI; F.add(shoe);
  shoe.add(boxC(2.2, 2.4, 1.0, MAT.laminate, 0, 1.2, 0.5)); for (const y of [0.7, 1.5]) shoe.add(boxC(2.0, 0.05, 0.9, MAT.teakDark, 0, y, 0.55));
  shoe.add(boxC(0.4, 0.3, 0.8, MAT.blackPlastic, -0.5, 0.88, 0.6), boxC(0.4, 0.3, 0.8, MAT.redPlastic, 0.3, 0.88, 0.6), boxC(0.35, 0.25, 0.75, MAT.bluePlastic, 0.4, 1.66, 0.6));
  fcol(12.9, 15.1, HOUSE.z0 - 1.0, HOUSE.z0);
  const mat1 = boxC(3.0, 0.03, 1.5, std({ color: 0x7a4b2e, roughness: 1 }), 17.0, PLINTH + 0.02, HOUSE.z0 - 0.85); mat1.castShadow = false; F.add(mat1);
  // --- bedrooms: beds (headboard on the east wall), almirah, study table
  L.beds.forEach(([xh, zc, bw], i) => {
    const b = new THREE.Group(); b.position.set(xh, PLINTH, zc); b.rotation.y = -HP; F.add(b);
    b.add(boxC(bw + 0.3, 3.4, 0.2, MAT.teak, 0, 1.7, 0.1), boxC(bw + 0.3, 0.4, 6.6, MAT.teak, 0, 1.0, 3.4), boxC(bw + 0.3, 1.5, 0.15, MAT.teak, 0, 1.0, 6.65));
    for (const lx of [-bw / 2, bw / 2]) b.add(boxC(0.25, 0.9, 0.25, MAT.teakDark, lx, 0.45, 6.55));
    b.add(rbox(bw, 0.55, 6.3, 0.12, MAT.mattress, 0, 1.45, 3.4), rbox(bw + 0.05, 0.12, 6.35, 0.05, MAT.fabricBed, 0, 1.72, 3.42));
    const np = bw > 4.8 ? 2 : 1; for (let k = 0; k < np; k++) b.add(rbox(1.8, 0.4, 1.0, 0.18, MAT.pillow, np === 1 ? 0 : (k ? 1.2 : -1.2), 1.95, 0.85));
    b.add(rbox(bw - 0.4, 0.3, 1.2, 0.1, std({ color: i ? 0x4f7cac : 0xb0413e, roughness: 0.95 }), 0, 1.92, 5.7));
    fcol(xh - 6.8, xh, zc - bw / 2 - 0.15, zc + bw / 2 + 0.15);
  });
  storage(H, F, { x: L.almirah[0], z: L.almirah[1], rotY: L.almirah[2], w: 2.6, h: 6.2, d: 1.5, mat: MAT.almirah, label: 'almirah', shelves: 3, furn: true });
  if (L.study) {
    const st = new THREE.Group(); st.position.set(L.study[0], PLINTH, L.study[1]); st.rotation.y = HP; F.add(st);
    st.add(boxC(2.4, 0.1, 1.8, MAT.laminate, 0, 2.5, 0.9)); for (const lx of [-1.1, 1.1]) st.add(boxC(0.1, 2.45, 1.7, MAT.laminate, lx, 1.22, 0.9));
    st.add(boxC(0.9, 0.6, 0.7, std({ color: 0x2e5a87, roughness: 0.9 }), -0.5, 2.85, 0.6), cyl(0.2, 0.25, 0.7, std({ color: 0xf0e2b6, roughness: 0.6 }), 0.7, 2.9, 0.5, 14));
    F.add(plasticChair(0x2f62b0, L.study[0] + 2.2, L.study[1], -HP));
    fcol(L.study[0], L.study[0] + 1.9, L.study[1] - 1.25, L.study[1] + 1.25);
  }
  // --- kitchen: fridge, stove, cylinder, utensils
  const fr = new THREE.Group(); fr.position.set(KIT.x0, PLINTH, 11.2); fr.rotation.y = HP; F.add(fr);
  fr.add(rbox(2.1, 5.3, 1.95, 0.08, std({ color: 0xc9ccce, metalness: 0.4, roughness: 0.3 }), 0, 2.65, 0.98));
  makeHinge(H, fr, { pos: [-1.05, 0.15, 1.97], rotY: 0, sgn: swingSign(0, 0, 1), max: 1.7, label: 'fridge', speed: 2.5, build: (p) => {
    p.add(rbox(2.1, 5.0, 0.12, 0.05, std({ color: 0xd3d6d8, metalness: 0.45, roughness: 0.28 }), 1.05, 2.5, 0));
    p.add(boxC(0.06, 1.6, 0.1, MAT.chrome, 1.95, 3.2, 0.1));
  } });
  fr.add(boxC(1.9, 0.04, 1.6, std({ color: 0xffffff, transparent: true, opacity: 0.4 }), 0, 2.2, 1.0), boxC(1.9, 0.04, 1.6, std({ color: 0xffffff, transparent: true, opacity: 0.4 }), 0, 3.4, 1.0));
  fr.add(cyl(0.2, 0.2, 0.7, std({ color: 0x2f8f4e, roughness: 0.3 }), -0.5, 2.6, 1.2, 12), cyl(0.3, 0.3, 0.4, std({ color: 0xe7d25a, roughness: 0.6 }), 0.4, 3.65, 1.1, 12));
  fcol(KIT.x0, KIT.x0 + 2.05, 10.15, 12.25);
  const stv = new THREE.Group(); stv.position.set(KIT.x1, PLINTH + 2.75, 17.3); stv.rotation.y = -HP; F.add(stv);
  stv.add(boxC(2.3, 0.32, 1.25, MAT.steel, 0, 0.16, 0.9), boxC(2.3, 0.02, 1.25, std({ color: 0x111111, roughness: 0.15 }), 0, 0.33, 0.9));
  for (const lx of [-0.55, 0.55]) { stv.add(cyl(0.22, 0.25, 0.08, MAT.blackPlastic, lx, 0.38, 0.85, 18)); stv.add(cyl(0.05, 0.05, 0.12, MAT.blackPlastic, lx, 0.2, 1.55, 10)); }
  stv.add(cyl(0.38, 0.35, 0.55, MAT.chrome, -0.55, 0.7, 0.85, 20), cyl(0.12, 0.12, 0.2, MAT.blackPlastic, -0.55, 1.05, 0.85, 10));
  F.add(cyl(0.48, 0.48, 2.3, MAT.lpg, 36.0, PLINTH + 1.2, 19.3, 20), cyl(0.2, 0.2, 0.3, MAT.metalDark, 36.0, PLINTH + 2.45, 19.3, 12));
  const ut = (x, y, z, r, h) => F.add(cyl(r, r * 0.95, h, MAT.chrome, x, y + h / 2, z, 16));
  ut(33.8, PLINTH + 7.3, 19.4, 0.6, 0.8); ut(35.4, PLINTH + 7.3, 19.4, 0.5, 0.7); ut(37.4, PLINTH + 7.3, 19.4, 0.7, 0.9);
  ut(34.0, PLINTH + 2.75, 19.5, 0.3, 0.5); ut(34.8, PLINTH + 2.75, 19.6, 0.22, 0.35); ut(37.8, PLINTH + 2.75, 13.2, 0.25, 0.45);
}
