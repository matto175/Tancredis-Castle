// Tancredi's Castle: the actors of the events (keys G and V in main.js; the storm, T, is all shaders)
// - the dragon: red with a gold belly, bat wings, a long tail with a spade, fire from its mouth
// - the fleets: the king's three ships (timber, blue band, white sails with a blue stripe, gold flags) and the two
//   black ships (black hull, dark red sails), each with five guns a side, their flashes, smoke and the splashes
// Meshes are built at rest; sh_scene.js (dragonAt, shipAt) moves them. PAINT and FIRE vertices: ea = palette entry
// (PAL, FPAL in sh_scene.js), eb = role x 16 + part. Roles: 0 rigid, 1/2 right/left wing, 3 tail, 4 dragon fire,
// 5 gun flash, 6 gun smoke, 7 splash.

// half beam of a hull at z (mirrored by hull() in sh_scene.js)
const hull = (z) => (z >= 0 ? 5 * pow(max(1 - (z / 18.5) ** 2, 0), 0.6) : 5 * pow(max(1 - (z / 21) ** 2, 0), 0.4));
const evMat = (mb, mat, pal, role = 0, part = 0) => { mb.mat = mat; mb.ea = pal; mb.eb = role * 16 + part; };
// tube() writes ec itself; a double-sided flat polygon
const sheet = (mb, pts, n) => { mb.poly(pts, n); mb.poly(pts.map((p) => [p[0] - n[0] * 0.04, p[1] - n[1] * 0.04, p[2] - n[2] * 0.04]), [-n[0], -n[1], -n[2]]); };

// the dragon, nose towards +z, about 58 m from snout to tail and 54 m across the wings
function meshDragon() {
  const mb = new MB(1 << 14);
  // body and neck
  evMat(mb, M.PAINT, 0);
  mb.tube([[0, 0, -8, 2.2], [0, 0.3, -3, 3.2], [0, 0.6, 2, 3.4], [0, 0.8, 6, 2.8], [0, 1.6, 9, 1.9], [0, 3, 12, 1.4], [0, 4, 15, 1.3], [0, 4.3, 17, 1.5]], 14);
  evMat(mb, M.PAINT, 1); ell(mb, 0, -1.2, 0.5, 2.3, 1.9, 6.5, 16);
  // head: skull, snout, jaw, brows; horns; burning eyes
  evMat(mb, M.PAINT, 0);
  ell(mb, 0, 4.5, 18.6, 1.8, 1.5, 2.6, 16); ell(mb, 0, 4, 21.2, 1.15, 0.9, 1.9, 14);
  for (const s of [-1, 1]) mb.tube([[s * 0.5, 5.6, 18, 0.35], [s * 1.1, 5.7, 19.8, 0.3], [s * 0.6, 5.2, 21.5, 0.15]], 6);
  evMat(mb, M.PAINT, 1); ell(mb, 0, 3.2, 20.5, 1, 0.5, 1.9, 12);
  evMat(mb, M.PAINT, 3);
  for (const s of [-1, 1]) {
    mb.tube([[s * 0.8, 5.4, 17.6, 0.38], [s * 1.4, 6.5, 16.2, 0.24], [s * 1.6, 7.1, 14.6, 0.06]], 8);
    for (let k = 0; k < 4; k++) mb.tube([[s * 0.45, 3.3, 20.4 + k * 0.6, 0.12], [s * 0.45, 2.75, 20.5 + k * 0.6, 0.02]], 4); // fangs
  }
  evMat(mb, M.FIRE, 2); for (const s of [-1, 1]) ell(mb, s * 1.05, 4.9, 19.7, 0.34, 0.28, 0.36, 8);
  // spikes along the back (the tail's move with the tail)
  evMat(mb, M.PAINT, 3);
  for (let z = 14; z >= -28; z -= 3) {
    const tail = z < -8, y = z > 9 ? 1.6 + (z - 9) * 0.45 + 1.2 : tail ? 1.6 - (-8 - z) * 0.05 : 3.3 - abs(z - 1) * 0.05, h = tail ? max(0.5, 1.6 + (z + 8) * 0.05) : 1.8;
    if (tail) mb.eb = 3 * 16;
    mb.tube([[0, y - 0.3, z, 0.55], [0, y + h, z - 0.9, 0.05]], 5);
    mb.eb = 0;
  }
  // tail and its spade
  evMat(mb, M.PAINT, 0, 3);
  mb.tube([[0, 0, -7.5, 2.1], [0, -0.2, -13, 1.6], [0, -0.4, -19, 1.05], [0, -0.4, -25, 0.6], [0, -0.3, -31, 0.25]], 10);
  evMat(mb, M.PAINT, 2, 3); sheet(mb, [[0, -0.3, -30.5], [1.6, -0.3, -32.5], [0, -0.3, -36], [-1.6, -0.3, -32.5]], [0, 1, 0]);
  // legs tucked under
  evMat(mb, M.PAINT, 0);
  for (const s of [-1, 1]) {
    mb.tube([[s * 2.1, -1, -4, 1.1], [s * 2.4, -2.6, -6, 0.75], [s * 2.4, -3, -8.5, 0.4]], 8);
    mb.tube([[s * 1.9, -0.6, 5, 0.85], [s * 2.1, -2, 6.5, 0.55], [s * 2.1, -2.6, 8, 0.35]], 8);
  }
  // wings: arm and fingers in scale colour, the membrane between them
  for (const s of [1, -1]) {
    const role = s > 0 ? 1 : 2, S = [s * 2.4, 1.6, 3], E = [s * 11, 3.4, 1.5], W = [s * 19, 2.6, -1], T = [[s * 28, 0.6, -6], [s * 24, 0.2, -11.5], [s * 17, 0.4, -13.5]], R = [s * 2.4, 1.2, -6.5];
    evMat(mb, M.PAINT, 0, role);
    mb.tube([[...S, 0.75], [...E, 0.55], [...W, 0.4]], 8);
    for (const t of T) mb.tube([[...W, 0.3], [...t, 0.08]], 5);
    evMat(mb, M.PAINT, 2, role);
    // the trailing edge sags a little between the finger tips
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.3, (a[2] + b[2]) / 2 + 1.6];
    sheet(mb, [S, E, W], [0, 1, 0]); sheet(mb, [E, T[0], W], [0, 1, 0]);
    sheet(mb, [W, T[0], mid(T[0], T[1]), T[1]], [0, 1, 0]); sheet(mb, [W, T[1], mid(T[1], T[2]), T[2]], [0, 1, 0]);
    sheet(mb, [W, T[2], mid(T[2], R), R, S], [0, 1, 0]);
  }
  // fire: a flame with a brighter core, from the mouth along +z (scaled from nothing by the shader)
  evMat(mb, M.FIRE, 0, 4);
  mb.tube([[0, 3.6, 22.5, 0.3], [0, 3.6, 25, 1.5], [0, 3.7, 30, 2.9], [0, 3.9, 36, 3.7], [0, 4.1, 42, 3.3], [0, 4.2, 46, 1.7], [0, 4.2, 48, 0.3]], 12);
  evMat(mb, M.FIRE, 1, 4);
  mb.tube([[0, 3.6, 22.8, 0.2], [0, 3.6, 25, 0.9], [0, 3.7, 30, 1.7], [0, 3.85, 35, 1.9], [0, 4, 40, 1.1], [0, 4, 42.5, 0.2]], 10);
  nocol(mb); mb.mat = 0;
  return mb.build();
}

// a ship, bow towards +z, 36 m long and 10 m in the beam. king: the king's colours, else the serpent lord's
function meshShip(king) {
  const mb = new MB(1 << 14), DECK = 3.2, KEEL = -2.6, band = king ? 6 : 8, timber = king ? 4 : 8, sail = king ? 5 : 9, stripe = king ? 6 : 8, flag = king ? 7 : 9;
  // hull: elliptical sections from the stern (z -17) to the bow (z 18); a coloured band below the deck
  const Z = []; for (let z = -17; z <= 18.01; z += 1.75) Z.push(z);
  const loft = (a0, a1, pal, na) => {
    evMat(mb, M.PAINT, pal); let prev = null;
    for (const z of Z) {
      const hw = max(hull(z), 0.25), dep = DECK - KEEL - (z > 12 ? (z - 12) * 0.25 : 0), row = [];
      for (let k = 0; k <= na; k++) {
        const a = a0 + (a1 - a0) * k / na, x = hw * cos(a), y = DECK - dep * sin(a), nx = dep * cos(a), ny = -hw * sin(a), l = hypot(nx, ny);
        row.push(mb.v(x, y, z, nx / l, ny / l, 0));
      }
      if (prev) for (let k = 0; k < na; k++) mb.quad(prev[k], prev[k + 1], row[k + 1], row[k]);
      prev = row;
    }
  };
  loft(0, 0.32, band, 2); loft(0.32, PI - 0.32, timber, 10); loft(PI - 0.32, PI, band, 2);
  // transom, deck
  evMat(mb, M.PAINT, timber);
  const sec = (z) => { const hw = hull(z), dep = DECK - KEEL, p = []; for (let k = 0; k <= 12; k++) { const a = PI * k / 12; p.push([hw * cos(a), DECK - dep * sin(a), z]); } return p; };
  mb.poly(sec(-17), [0, 0, -1]);
  evMat(mb, M.PAINT, 4);
  const deck = []; for (const z of Z) deck.push([hull(z), DECK, z]); for (let i = Z.length - 1; i >= 0; i--) deck.push([-hull(Z[i]), DECK, Z[i]]);
  mb.poly([[0, DECK, 0], ...deck, deck[0]], [0, 1, 0]);
  // stern castle with a lantern, forecastle, rails
  evMat(mb, M.PAINT, band); mb.box(-3.6, DECK, -17, 3.6, 7.6, -9.5, 0.15); mb.box(-2.6, 4, 11, 2.6, 5.6, 15.5, 0.15);
  evMat(mb, M.PAINT, timber); mb.box(-3.9, 7.6, -17.3, 3.9, 8.1, -9.2, 0.1);
  evMat(mb, M.FIRE, 4); ell(mb, 0, 9, -17.6, 0.45, 0.6, 0.45, 8); ell(mb, -2.9, 6, -17.4, 0.3, 0.4, 0.3, 6); ell(mb, 2.9, 6, -17.4, 0.3, 0.4, 0.3, 6);
  // gun ports, barrels, and per gun its flash, smoke and splash (moved by the shader)
  for (const s of [-1, 1]) for (let g = 0; g < 5; g++) {
    const zg = -9 + g * 4.5, hw = hull(zg), part = g + (s > 0 ? 8 : 0);
    evMat(mb, M.PAINT, 8); mb.box(s > 0 ? hw - 0.3 : -hw - 0.15, 1.5, zg - 0.6, s > 0 ? hw + 0.15 : -hw + 0.3, 2.5, zg + 0.6, 0.05);
    mb.tube([[s * (hw - 0.2), 2, zg, 0.28], [s * (hw + 0.9), 2, zg, 0.22]], 6);
    evMat(mb, M.FIRE, 3, 5, part); ell(mb, s * (hw + 1.6), 2, zg, 2.6, 1.5, 1.5, 10);
    // smoke: a clump of puffs round the point the shader grows it from
    evMat(mb, M.PAINT, 10, 6, part);
    for (const [dx, dy, dz, r] of [[0, 0, 0, 2], [1.4, 0.9, 1.2, 1.5], [0.6, 1.4, -1.3, 1.4], [-0.8, -0.5, 0.9, 1.2]]) ell(mb, s * (hw + 3.5 + dx), 2.4 + dy, zg + dz, r, r * 0.85, r, 8);
    evMat(mb, M.PAINT, 11, 7, part); mb.lathe([[2.4, -0.5], [2, 0.6], [1.1, 4.5], [0.35, 9], [0, 10]], { seg: 10, cx: s * (140 + 12 * g), cz: zg * 2.5 });
  }
  // masts, yards and sails (bellied forward), flags
  for (const [mz, mh, sw] of [[-4, 26, 13], [8, 21, 11], [-12.5, 17, 8]]) {
    evMat(mb, M.PAINT, 4); mb.tube([[0, DECK, mz, 0.38], [0, DECK + mh, mz, 0.22]], 8, false);
    const y0 = DECK + 4, y1 = DECK + mh - 2.5;
    for (const y of [y0 + 0.4, y1]) mb.tube([[-sw / 2 - 0.4, y, mz + 0.3, 0.16], [sw / 2 + 0.4, y, mz + 0.3, 0.16]], 6, false);
    const nx = 6, ny = 6, rows = [];
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, y = y1 - (y1 - y0) * v, w = sw * (0.82 + 0.18 * v), row = [];
      for (let i = 0; i <= nx; i++) { const u = i / nx, x = (u - 0.5) * w, z = mz + 0.6 + 2.2 * sin(PI * u) * sin(PI * (0.15 + 0.7 * v)); row.push([x, y, z]); }
      rows.push(row);
    }
    for (let j = 0; j < ny; j++) {
      evMat(mb, M.PAINT, j === 2 || j === 3 ? stripe : sail);
      for (let i = 0; i < nx; i++) {
        const a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
        sheet(mb, [a, b, c, d], [0, 0, 1]);
      }
    }
    evMat(mb, M.PAINT, flag); sheet(mb, [[0, DECK + mh, mz], [0, DECK + mh - 1.6, mz], [0.2, DECK + mh - 0.8, mz - 3.2]], [1, 0, 0]);
  }
  // bowsprit
  evMat(mb, M.PAINT, 4); mb.tube([[0, DECK + 1, 15], [0, DECK + 3.2, 24]].map((p) => [...p, 0.25]), 6);
  nocol(mb); mb.mat = 0;
  return mb.build();
}

// placing them (world.js): one dragon, five ships; never culled (they travel), only the camera's shadows
function placeEvents(type, put) {
  const fl = ALWAYS | NO_BAKE | NO_MIRROR;
  put(type([meshDragon()], K.SOLID, 1e9, 1e9, 1e9, 0, fl), 0, 150, 0, 1, Q0, rgb(1, 1, 1, 240 / 255));
  const tKing = type([meshShip(true)], K.SOLID, 1e9, 1e9, 1e9, 0, fl), tDark = type([meshShip(false)], K.SOLID, 1e9, 1e9, 1e9, 0, fl);
  FLEET.forEach((f, i) => put(f[2] > 0 ? tKing : tDark, f[0], 0, f[1], 1, qYaw(f[2] * PI / 2), rgb(1, 1, 1, (241 + i) / 255)));
}

// Tancredi il Prode (hero.js), 1.85 m, feet at 0, facing +z, sword in the right hand (+x). Roles: 0 body, 1/2 right/left
// arm (1 with the sword: part 1 the sword, 2 the blade's glow), 3/4 right/left leg, 5 cape, 6 sparks (part = which), 7 wave of light,
// 8 the lightning of the transformation. Armour silver (gold when transformed, sh_scene.js), blue tunic, red cape.
function meshHero() {
  const mb = new MB(1 << 13), S = 1.47, HIP = 0.95;
  // legs: trousers, boots, feet
  for (const s of [1, -1]) {
    const role = s > 0 ? 3 : 4, x = s * 0.115;
    evMat(mb, M.PAINT, 18, role); mb.tube([[x, HIP, 0, 0.085], [x, 0.55, 0.02, 0.075], [x, 0.42, 0.01, 0.07]], 8, false);
    evMat(mb, M.PAINT, 17, role); mb.tube([[x, 0.46, 0.01, 0.085], [x, 0.1, 0, 0.075]], 8, false); mb.box(x - 0.055, 0, -0.07, x + 0.055, 0.1, 0.16, 0.03);
    evMat(mb, M.PAINT, 7, role); mb.tube([[x, 0.47, 0.01, 0.09], [x, 0.43, 0.01, 0.09]], 8, false);
  }
  // tunic (with its skirt), belt, chest armour, shoulder guards, collar
  evMat(mb, M.PAINT, 14);
  ell(mb, 0, 1.22, 0, 0.19, 0.3, 0.125, 14);
  mb.lathe([[0, 0.68], [0.235, 0.68], [0.2, 0.86], [0.17, 1.0]], { seg: 14 });
  evMat(mb, M.PAINT, 17); mb.lathe([[0, 0.93], [0.185, 0.93], [0.18, 1.0]], { seg: 14 }); evMat(mb, M.PAINT, 7); mb.box(-0.045, 0.92, 0.15, 0.045, 1.01, 0.2, 0.01);
  evMat(mb, M.PAINT, 15);
  ell(mb, 0, 1.3, 0.025, 0.24, 0.21, 0.16, 14);
  for (const s of [1, -1]) ell(mb, s * 0.25, 1.47, 0, 0.13, 0.09, 0.12, 10);
  // a gold circlet with a blue stone, and gold rims on the shoulder guards
  evMat(mb, M.PAINT, 7); mb.lathe([[0.122, 1.72], [0.132, 1.735], [0.13, 1.755], [0.12, 1.762]], { seg: 16 });
  evMat(mb, M.FIRE, 5); ell(mb, 0, 1.74, 0.13, 0.02, 0.022, 0.012, 6);
  evMat(mb, M.PAINT, 7); for (const s of [1, -1]) mb.lathe([[0.12, -0.005], [0.135, 0.01], [0.12, 0.025]], { seg: 12, cx: s * 0.25, cy: 1.43, cz: 0 });
  // his emblem on the breastplate: a gold thunderbolt
  evMat(mb, M.FIRE, 1); mb.poly([[0.03, 1.42, 0.19], [-0.06, 1.3, 0.2], [0.0, 1.3, 0.2], [-0.04, 1.18, 0.19], [0.07, 1.33, 0.2], [0.01, 1.33, 0.2]], [0, 0, 1]);
  evMat(mb, M.PAINT, 7); ell(mb, 0, 1.33, 0.155, 0.06, 0.06, 0.02, 8); // gold boss on the chest
  // neck, head, hair, a short beard line, eyes
  evMat(mb, M.PAINT, 12); mb.tube([[0, 1.47, 0, 0.055], [0, 1.58, 0.01, 0.05]], 8, false); ell(mb, 0, 1.68, 0.01, 0.105, 0.125, 0.115, 12);
  ell(mb, 0, 1.665, 0.11, 0.018, 0.025, 0.02, 6); // nose
  evMat(mb, M.PAINT, 13); ell(mb, 0, 1.745, -0.01, 0.12, 0.085, 0.125, 12); ell(mb, 0, 1.67, -0.07, 0.112, 0.1, 0.07, 10); ell(mb, 0, 1.765, 0.075, 0.1, 0.035, 0.05, 10);
  evMat(mb, M.PAINT, 8); for (const s of [1, -1]) ell(mb, s * 0.04, 1.69, 0.107, 0.011, 0.011, 0.006, 6);
  // arms: sleeve, silver bracer, hand; the sword in the right hand pointing forward (cross-guard gold, blade silver)
  for (const s of [1, -1]) {
    const role = s > 0 ? 1 : 2, x0 = s * 0.25, x1 = s * 0.3, x2 = s * 0.32;
    evMat(mb, M.PAINT, 14, role); mb.tube([[x0, S, 0, 0.06], [x1, 1.19, 0.02, 0.052]], 8, false);
    evMat(mb, M.PAINT, 15, role); mb.tube([[x1, 1.2, 0.02, 0.055], [x2, 0.95, 0.07, 0.05]], 8, false);
    evMat(mb, M.PAINT, 12, role); ell(mb, x2, 0.92, 0.08, 0.045, 0.05, 0.05, 8);
  }
  const hx = 0.32, hy = 0.92, hz = 0.08;
  evMat(mb, M.PAINT, 17, 1, 1); mb.tube([[hx, hy, hz - 0.1, 0.022], [hx, hy, hz + 0.08, 0.022]], 6); evMat(mb, M.PAINT, 7, 1, 1); ell(mb, hx, hy, hz - 0.12, 0.03, 0.03, 0.03, 6);
  mb.box(hx - 0.13, hy - 0.02, hz + 0.08, hx + 0.13, hy + 0.02, hz + 0.12, 0.01);
  evMat(mb, M.PAINT, 15, 1, 1);
  const blade = (x, w, t) => { const z0 = hz + 0.12, z1 = hz + 1.02; sheet(mb, [[x - w, hy, z0], [x + w, hy, z0], [x + w * 0.7, hy, z1 - 0.1], [x, hy, z1], [x - w * 0.7, hy, z1 - 0.1]], [0, 1, 0]); mb.tube([[x, hy, z0, t], [x, hy, z1 - 0.05, t * 0.5]], 4); };
  blade(hx, 0.035, 0.012);
  // the glow round the blade (part 2): from nothing to a blue-white sheath with the power
  evMat(mb, M.FIRE, 5, 1, 2); mb.tube([[hx, hy, hz + 0.13, 0.09], [hx, hy, hz + 0.6, 0.11], [hx, hy, hz + 1.06, 0.04]], 8);
  // cape from the shoulders
  evMat(mb, M.PAINT, 16, 5);
  const rows = [];
  for (let j = 0; j <= 4; j++) { const v = j / 4, y = 1.5 - v * 1.0, w = 0.22 + 0.14 * v, z = -0.13 - 0.06 * v, row = []; for (let i = 0; i <= 4; i++) { const u = i / 4; row.push([(u - 0.5) * 2 * w, y, z - 0.04 * sin(PI * u)]); } rows.push(row); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sheet(mb, [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]], [0, 0, -1]);
  // sparks round him while transformed (each placed by the shader)
  for (let i = 0; i < 10; i++) { evMat(mb, M.FIRE, 5, 6, i); ell(mb, 0, 1, 0, 0.05, 0.05, 0.05, 6); }
  // wave of light from a blow: a flat ring at his feet, grown by the shader
  evMat(mb, M.FIRE, 5, 7); mb.lathe([[1.05, 0.12], [1, 0.3], [0.9, 0.12]], { seg: 32 });
  // the lightning: a jagged stroke from the clouds down to the raised sword's tip (about 3.05 m up)
  evMat(mb, M.FIRE, 5, 8);
  const pts = []; let bx = 0.31, bz = 0.05; for (let k = 0; k <= 14; k++) { const y = 3.05 + k * k * 0.45; pts.push([bx, y, bz, 0.06 + k * 0.012]); bx += (h2(k, 3) - 0.5) * (1 + k * 0.4); bz += (h2(k, 7) - 0.5) * (1 + k * 0.4); }
  mb.tube(pts, 5);
  // sparks where a blow lands (role 10), flung out by the shader
  for (let i = 0; i < 12; i++) { evMat(mb, M.FIRE, i % 3 ? 1 : 2, 10, i); ell(mb, 0, 1, 0, 0.06, 0.06, 0.06, 5); }
  // the blade's trail through a cut (role 9): a strip, x along the arc and y across it, laid out by the shader
  evMat(mb, M.FIRE, 1, 9); for (let i = 0; i < 16; i++) mb.poly([[i / 16, 0, 0], [(i + 1) / 16, 0, 0], [(i + 1) / 16, 1, 0], [i / 16, 1, 0]], [0, 0, 1]);
  nocol(mb); mb.mat = 0;
  return mb.build();
}
function placeHero(type, put) { put(type([meshHero()], K.SOLID, 1e9, 1e9, 1e9, 0, ALWAYS | NO_BAKE | NO_MIRROR), 0, 0, 0, 1, Q0, rgb(1, 1, 1, 246 / 255)); }

// a shadow soldier (foes.js), 1.95 m: a body of black smoke in a dark bronze helmet with a crest of spikes, red eyes,
// a curved blade in the right hand and a round shield on the left arm; wisps of smoke instead of feet. Roles as the
// hero's: 0 body, 1/2 right/left arm, 3/4 right/left leg, 6 wisps (part = which). Its slot is in the tint's red byte.
function meshShade() {
  const mb = new MB(1 << 12);
  for (const s of [1, -1]) { evMat(mb, M.PAINT, 19, s > 0 ? 3 : 4); mb.tube([[s * 0.13, 1, 0, 0.11], [s * 0.15, 0.55, 0.02, 0.09], [s * 0.13, 0.15, 0, 0.03]], 7); }
  evMat(mb, M.PAINT, 19);
  ell(mb, 0, 1.25, 0, 0.25, 0.36, 0.17, 12); ell(mb, 0, 0.95, 0, 0.2, 0.18, 0.14, 10);
  for (const s of [1, -1]) ell(mb, s * 0.27, 1.52, 0, 0.12, 0.1, 0.12, 8);
  mb.tube([[0, 1.55, 0, 0.07], [0, 1.65, 0.01, 0.065]], 6, false); ell(mb, 0, 1.76, 0.01, 0.12, 0.14, 0.13, 10);
  // helmet: dome, cheek guards, a crest of five spikes
  evMat(mb, M.PAINT, 20);
  ell(mb, 0, 1.82, -0.005, 0.14, 0.11, 0.15, 10); for (const s of [1, -1]) mb.box(s * 0.1, 1.66, 0.0, s * 0.14, 1.8, 0.11, 0.01);
  for (let k = 0; k < 5; k++) { const z = -0.12 + k * 0.06; mb.tube([[0, 1.9, z, 0.025], [0, 2.02 - abs(k - 2) * 0.03, z - 0.03, 0.004]], 4); }
  evMat(mb, M.FIRE, 6); for (const s of [1, -1]) ell(mb, s * 0.05, 1.765, 0.118, 0.035, 0.018, 0.014, 6);
  // arms; blade (right), shield (left)
  for (const s of [1, -1]) {
    const role = s > 0 ? 1 : 2; evMat(mb, M.PAINT, 19, role);
    mb.tube([[s * 0.28, 1.52, 0, 0.075], [s * 0.33, 1.22, 0.03, 0.06], [s * 0.35, 0.98, 0.08, 0.05]], 7);
  }
  evMat(mb, M.PAINT, 20, 1); mb.box(0.32, 0.9, 0.04, 0.38, 1.0, 0.12, 0.01);
  evMat(mb, M.PAINT, 15, 1);
  const bz = [0.12, 0.35, 0.6, 0.82, 0.98], bo = [0, 0.03, 0.08, 0.15, 0.24];
  for (let k = 0; k < 4; k++) sheet(mb, [[0.35, 0.95 + bo[k], bz[k]], [0.35, 0.95 + bo[k + 1], bz[k + 1]], [0.35, 0.95 + bo[k + 1] + 0.07 - k * 0.012, bz[k + 1]], [0.35, 0.95 + bo[k] + 0.08 - k * 0.012, bz[k]]], [1, 0, 0]);
  // the shield: built flat on its own, then laid on the left forearm facing outwards
  const sh = new MB(1 << 10); evMat(sh, M.PAINT, 20, 2); sh.lathe([[0, 0.05], [0.24, 0.03], [0.27, 0], [0.27, -0.02], [0, -0.02]], { seg: 14 });
  evMat(sh, M.PAINT, 9, 2); ell(sh, 0, 0.06, 0, 0.06, 0.03, 0.06, 6);
  const sb = sh.build(), f = new Float32Array(sb.vb), sg = new Int8Array(sb.vb), b8 = new Uint8Array(sb.vb), i0 = mb.nv;
  for (let i = 0; i < sb.nv; i++) {
    const o = i * 5, q = i * 20, x = f[o], y = f[o + 1], z = f[o + 2];
    mb.mat = b8[q + 16]; mb.ea = b8[q + 17]; mb.eb = b8[q + 18]; mb.ec = b8[q + 19];
    // y (its axis) points to -x, centred on the left forearm
    mb.v(-0.42 - y, 1.12 + x, 0.06 + z, -sg[q + 13], sg[q + 12], sg[q + 14]);
  }
  for (let k = 0; k < sb.ib.length; k += 3) mb.tri(i0 + sb.ib[k], i0 + sb.ib[k + 1], i0 + sb.ib[k + 2]);
  // wisps of smoke round the legs
  for (let i = 0; i < 6; i++) { evMat(mb, M.PAINT, 19, 6, i); ell(mb, 0, 0.3, 0, 0.16, 0.12, 0.16, 7); }
  nocol(mb); mb.mat = 0;
  return mb.build();
}
function placeFoes(type, put) { const t = type([meshShade()], K.SOLID, 1e9, 1e9, 1e9, 0, ALWAYS | NO_BAKE | NO_MIRROR); for (let i = 0; i < 12; i++) put(t, 0, -1e4, 0, 1, Q0, rgb(i / 255, 1, 1, 247 / 255)); }

// Gattaglia (tiger.js), 2.5 m nose to rump, 1.08 m at the back, feet at 0, facing +z. Jade fur (21, navy stripes by the
// shader), cream belly, muzzle and paws (22). Roles: 0 body, 1/2 right/left front leg, 3/4 right/left back leg, 5 tail
// (part = segment), 6 head. Part 15 on any role is her armour (bronze 7 and blue 14), shown only when she wears it.
// pan: Graffiombra instead (jungle.js): dark plum all over (23, 24), ember-red eyes, a spiked collar of dark bronze, no armour,
// a longer tail; the shader makes her leaner
function meshTiger(pan = false) {
  const mb = new MB(1 << 13), FUR = pan ? 23 : 21, CREAM = pan ? 24 : 22, AR = 15;
  evMat(mb, M.PAINT, FUR);
  ell(mb, 0, 0.78, 0, 0.3, 0.29, 0.72, 14); ell(mb, 0, 0.8, 0.52, 0.31, 0.32, 0.36, 12); ell(mb, 0, 0.8, -0.58, 0.29, 0.3, 0.36, 12);
  mb.tube([[0, 0.88, 0.72, 0.2], [0, 0.98, 0.95, 0.17]], 10, false);
  evMat(mb, M.PAINT, CREAM); ell(mb, 0, 0.6, 0.05, 0.22, 0.14, 0.62, 12); ell(mb, 0, 0.74, 0.8, 0.18, 0.2, 0.16, 10);
  // head
  evMat(mb, M.PAINT, FUR, 6); ell(mb, 0, 1.05, 1.1, 0.22, 0.2, 0.22, 14);
  for (const s of [1, -1]) mb.tube([[s * 0.13, 1.18, 1.03, 0.065], [s * 0.15, 1.3, 1.0, 0.012]], 6);
  evMat(mb, M.PAINT, CREAM, 6); ell(mb, 0, 0.97, 1.28, 0.12, 0.09, 0.11, 10); for (const s of [1, -1]) ell(mb, s * 0.15, 0.98, 1.17, 0.09, 0.08, 0.08, 8);
  evMat(mb, M.PAINT, 8, 6); ell(mb, 0, 1.015, 1.385, 0.04, 0.028, 0.025, 8);
  if (pan) { evMat(mb, M.FIRE, 6, 6); for (const s of [1, -1]) ell(mb, s * 0.085, 1.1, 1.29, 0.036, 0.022, 0.02, 8); }
  else {
    // her own mask: a silver band round the eyes, swept back at the sides, with a small sky-blue star on the brow
    evMat(mb, M.PAINT, 11, 6); ell(mb, 0, 1.115, 1.215, 0.205, 0.062, 0.072, 14); for (const s of [1, -1]) mb.tube([[s * 0.17, 1.13, 1.2, 0.03], [s * 0.23, 1.17, 1.1, 0.008]], 6);
    evMat(mb, M.FIRE, 5, 6); ell(mb, 0, 1.2, 1.235, 0.026, 0.026, 0.016, 6);
    evMat(mb, M.PAINT, 7, 6); for (const s of [1, -1]) ell(mb, s * 0.085, 1.1, 1.285, 0.032, 0.026, 0.02, 8);
    evMat(mb, M.PAINT, 8, 6); for (const s of [1, -1]) ell(mb, s * 0.09, 1.1, 1.302, 0.012, 0.02, 0.008, 6); }
  // legs and paws
  for (const s of [1, -1]) {
    const x = s * 0.17, zf = 0.55, zb = -0.6;
    evMat(mb, M.PAINT, FUR, s > 0 ? 1 : 2); mb.tube([[x, 0.78, zf, 0.12], [x, 0.4, zf + 0.02, 0.09], [x, 0.08, zf + 0.03, 0.075]], 9, false);
    evMat(mb, M.PAINT, CREAM, s > 0 ? 1 : 2); ell(mb, x, 0.06, zf + 0.07, 0.09, 0.06, 0.12, 8);
    evMat(mb, M.PAINT, FUR, s > 0 ? 3 : 4); mb.tube([[x, 0.86, zb, 0.15], [x, 0.52, zb - 0.1, 0.1], [x, 0.3, zb - 0.03, 0.07], [x, 0.08, zb, 0.07]], 9, false);
    evMat(mb, M.PAINT, CREAM, s > 0 ? 3 : 4); ell(mb, x, 0.06, zb + 0.05, 0.085, 0.06, 0.11, 8);
  }
  // tail: six segments curling up at the end
  let tp = [0, 0.9, -0.92];
  const TD = [[-0.1, -0.13], [-0.15, -0.08], [-0.15, -0.05], [-0.1, -0.04], [-0.01, -0.06], [0.07, -0.04]];
  for (let k = 0; k < 6; k++) { const tl = pan ? 1.45 : 1, q = [0, tp[1] + TD[k][0] * tl, tp[2] + TD[k][1] * tl]; evMat(mb, M.PAINT, FUR, 5, k); mb.tube([[...tp, 0.07 - k * 0.006], [...q, 0.064 - k * 0.006]], 7); tp = q; }
  evMat(mb, M.PAINT, 4, 5, 5); ell(mb, tp[0], tp[1], tp[2], 0.06, 0.06, 0.07, 6);
  if (pan) {
    const cm = new MB(1 << 10); evMat(cm, M.PAINT, 20); cm.lathe([[0.205, -0.03], [0.225, 0], [0.205, 0.03]], { seg: 14 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; cm.tube([[0.21 * cos(a), 0, 0.21 * sin(a), 0.025], [0.3 * cos(a), 0, 0.3 * sin(a), 0.003]], 4); }
    const cb = cm.build(), f = new Float32Array(cb.vb), sg = new Int8Array(cb.vb), b8 = new Uint8Array(cb.vb), i0 = mb.nv, c = cos(0.85), s = sin(0.85);
    for (let i = 0; i < cb.nv; i++) { const o = i * 5, q = i * 20, x = f[o], y = f[o + 1], z = f[o + 2], ny = sg[q + 13], nz = sg[q + 14]; mb.mat = b8[q + 16]; mb.ea = b8[q + 17]; mb.eb = b8[q + 18]; mb.ec = b8[q + 19]; mb.v(x, 0.92 + y * c - z * s, 0.86 + y * s + z * c, sg[q + 12], ny * c - nz * s, ny * s + nz * c); }
    for (let k = 0; k < cb.ib.length; k += 3) mb.tri(i0 + cb.ib[k], i0 + cb.ib[k + 1], i0 + cb.ib[k + 2]);
    nocol(mb); mb.mat = 0; return mb.build();
  }
  // armour: saddle with a bronze rim, chest plate, rump plate, leg guards, crested helmet
  evMat(mb, M.PAINT, 14, 0, AR); ell(mb, 0, 1.06, 0.02, 0.33, 0.07, 0.36, 12);
  evMat(mb, M.PAINT, 7, 0, AR); mb.lathe([[0.31, 1.03], [0.34, 1.07], [0.3, 1.1]], { seg: 16 }); ell(mb, 0, 1.13, 0.3, 0.12, 0.06, 0.05, 8);
  ell(mb, 0, 0.84, 0.84, 0.26, 0.24, 0.1, 12); evMat(mb, M.PAINT, 14, 0, AR); ell(mb, 0, 0.86, 0.9, 0.12, 0.12, 0.04, 8);
  evMat(mb, M.PAINT, 7, 0, AR); for (const s of [1, -1]) ell(mb, s * 0.27, 0.86, -0.55, 0.07, 0.24, 0.3, 10);
  evMat(mb, M.PAINT, 14, 0, AR); ell(mb, 0, 1.03, -0.62, 0.28, 0.08, 0.3, 10);
  for (const s of [1, -1]) { evMat(mb, M.PAINT, 7, s > 0 ? 1 : 2, AR); mb.tube([[s * 0.17, 0.52, 0.565, 0.11], [s * 0.17, 0.3, 0.575, 0.1]], 9); }
  evMat(mb, M.PAINT, 7, 6, AR); ell(mb, 0, 1.15, 1.08, 0.2, 0.1, 0.2, 12); for (const s of [1, -1]) ell(mb, s * 0.17, 1.05, 1.12, 0.05, 0.1, 0.12, 8);
  mb.box(-0.03, 1.02, 1.2, 0.03, 1.2, 1.34, 0.01);
  // the Ali di Nuvola (role 7, part 0 right, 1 left; shown only in flight): a leading edge, then long cream feathers
  // fanning back, tipped sky blue
  for (const s of [1, -1]) {
    const pt = s > 0 ? 0 : 1;
    evMat(mb, M.PAINT, 22, 7, pt); mb.tube([[s * 0.22, 1.02, 0.42, 0.07], [s * 0.9, 1.12, 0.36, 0.05], [s * 1.75, 1.2, 0.2, 0.025]], 7);
    for (let i = 0; i < 7; i++) {
      const x = s * (0.3 + i * 0.22), l = 0.34 + i * 0.05;
      evMat(mb, M.PAINT, 22, 7, pt); ell(mb, x, 1.05 + i * 0.02, 0.36 - l, 0.12, 0.022, l, 8);
      evMat(mb, M.PAINT, 14, 7, pt); ell(mb, x + s * 0.02, 1.05 + i * 0.02, 0.36 - l * 1.75, 0.09, 0.02, l * 0.3, 6);
    }
  }
  evMat(mb, M.PAINT, 14, 6, AR); mb.tube([[0, 1.22, 0.92, 0.035], [0, 1.3, 1.02, 0.045], [0, 1.31, 1.15, 0.03]], 6);
  nocol(mb); mb.mat = 0;
  return mb.build();
}
function placeTiger(type, put) { const fl = ALWAYS | NO_BAKE | NO_MIRROR; put(type([meshTiger()], K.SOLID, 1e9, 1e9, 1e9, 0, fl), 0, 0, 0, 1, Q0, rgb(0, 1, 1, 248 / 255)); put(type([meshTiger(true)], K.SOLID, 1e9, 1e9, 1e9, 0, fl), 0, 0, 0, 1, Q0, rgb(1 / 255, 1, 1, 248 / 255)); }

// a piece of Gattaglia's armour lying in the jungle temple (jungle.js PIECES), about 0.6 m across, slowly turning in a
// halo of gold light (role 1) until picked up: 0 the crested helmet, 1 the chest plate, 2 a leg guard, 3 the saddle
function meshPiece(i) {
  const mb = new MB(1 << 11);
  if (i === 0) { evMat(mb, M.PAINT, 7); ell(mb, 0, 0.5, 0, 0.26, 0.15, 0.26, 12); mb.box(-0.04, 0.33, 0.17, 0.04, 0.6, 0.33, 0.01); evMat(mb, M.PAINT, 14); mb.tube([[0, 0.66, -0.2, 0.05], [0, 0.72, 0, 0.06], [0, 0.7, 0.2, 0.04]], 6); }
  if (i === 1) { evMat(mb, M.PAINT, 7); ell(mb, 0, 0.5, 0, 0.32, 0.28, 0.1, 12); evMat(mb, M.PAINT, 14); ell(mb, 0, 0.52, 0.08, 0.14, 0.14, 0.04, 8); }
  if (i === 2) { evMat(mb, M.PAINT, 7); mb.tube([[0, 0.3, 0, 0.14], [0, 0.62, 0, 0.13]], 10); evMat(mb, M.PAINT, 14); mb.tube([[0, 0.45, 0, 0.145], [0, 0.49, 0, 0.145]], 10); }
  if (i === 3) { evMat(mb, M.PAINT, 14); ell(mb, 0, 0.45, 0, 0.36, 0.08, 0.4, 12); evMat(mb, M.PAINT, 7); mb.lathe([[0.34, 0.42], [0.37, 0.46], [0.33, 0.49]], { seg: 16 }); ell(mb, 0, 0.52, 0.3, 0.12, 0.06, 0.05, 8); }
  evMat(mb, M.FIRE, 1, 1); mb.lathe([[0.62, 0.05], [0.58, 0.1], [0.5, 0.05]], { seg: 20 });
  for (let k = 0; k < 5; k++) { evMat(mb, M.FIRE, 1, 2, k); ell(mb, 0, 0.5, 0, 0.035, 0.035, 0.035, 5); }
  nocol(mb); mb.mat = 0;
  return mb.build();
}
// the ruined step temple of the jungle, in its own frame (east +x): four mossy tiers of T_H m, stairs up the east face,
// a shrine on top with an altar, broken pillars and fallen drums behind. Collision mirrors this in jungle.js jungleY.
function meshTemple() {
  const mb = new MB(1 << 14); mb.mat = M.ROCK;
  for (let k = 0; k < 4; k++) { const a = T_TIER[k], y0 = k * T_H - (k ? 0 : 2); mb.box(-a, y0, -a, a, (k + 1) * T_H, a, 0.15); mb.box(-a - 0.25, (k + 1) * T_H - 0.35, -a - 0.25, a + 0.25, (k + 1) * T_H, a + 0.25, 0.08); }
  for (let s = 0; s < 24; s++) { const x = 17 - (s + 1) * 0.5; mb.box(x, -1, -2.5, x + 0.5 + 0.02, (s + 1) * 0.5, 2.5, 0.03); }
  for (const z of [-2.9, 2.9]) mb.box(4.5, -1, z - 0.4, 17.2, 0.6, z + 0.4, 0.05);
  // shrine: walls with a door to the east, a heavy roof, the altar
  const Y = T_TOP, W = 3.6, t = 0.7;
  mb.box(-W, Y, -W, W, Y + 4.6, -W + t, 0.06); mb.box(-W, Y, W - t, W, Y + 4.6, W, 0.06); mb.box(-W, Y, -W, -W + t, Y + 4.6, W, 0.06);
  mb.box(W - t, Y, -W, W, Y + 4.6, -1.2, 0.06); mb.box(W - t, Y, 1.2, W, Y + 4.6, W, 0.06); mb.box(W - t, Y + 3.2, -1.2, W, Y + 4.6, 1.2, 0.06);
  mb.box(-W - 0.5, Y + 4.6, -W - 0.5, W + 0.5, Y + 5.4, W + 0.5, 0.1); mb.box(-W + 0.8, Y + 5.4, -W + 0.8, W - 0.8, Y + 6.3, W - 0.8, 0.1);
  mb.box(-0.8, Y, -0.8, 0.8, Y + 1, 0.8, 0.08);
  // ruins behind (west): pillars of different heights, drums lying in the ferns
  for (const [x, z, h] of [[-20, -8, 5], [-20, 0, 2.2], [-20, 8, 6], [-26, -8, 3.4], [-26, 8, 1.5]]) { mb.tube([[x, -1, z, 0.75], [x, h, z, 0.7]], 10); mb.box(x - 0.9, h, z - 0.9, x + 0.9, h + 0.4, z + 0.9, 0.05); }
  for (const [x, z, a] of [[-23, 4, 0.4], [-28, -2, 1.3], [-17, 12, 2.2]]) mb.tube([[x - cos(a) * 1.2, 0.6, z - sin(a) * 1.2, 0.7], [x + cos(a) * 1.2, 0.6, z + sin(a) * 1.2, 0.7]], 10);
  return mb.build();
}
// the temple, the pieces of armour and the jungle's ground height (world.js)
function placeJungle(type, put, gH) {
  JY = gH(TEMPLE[0], TEMPLE[1]);
  put(type([meshTemple()], K.SOLID), TEMPLE[0], JY, TEMPLE[1], 1, Q0, rgb(0.72, 0.78, 0.64, 1));
  const fl = ALWAYS | NO_BAKE | NO_MIRROR;
  PIECES.forEach((p, i) => { const x = TEMPLE[0] + p[0], z = TEMPLE[1] + p[1], y = p[2] ? JY + p[2] : gH(x, z); put(type([meshPiece(i)], K.SOLID, 1e9, 1e9, 1e9, 0, fl), x, y, z, 1, Q0, rgb(i / 255, 1, 1, 249 / 255)); });
}

// a torch on a bronze post, 2.9 m: a dark iron pole, a bronze bowl and its flame (which flickers in the shader:
// tint alpha 250). Along the south avenue and round Gattaglia's corner of it.
function meshTorch() {
  const mb = new MB(1 << 11);
  evMat(mb, M.PAINT, 24); mb.tube([[0, 0, 0, 0.09], [0, 0.15, 0, 0.07], [0, 2.2, 0, 0.05]], 8);
  evMat(mb, M.PAINT, 20); mb.lathe([[0.06, 2.2], [0.2, 2.38], [0.24, 2.5], [0.2, 2.52]], { seg: 14 }); ell(mb, 0, 1.1, 0, 0.08, 0.08, 0.08, 8);
  evMat(mb, M.FIRE, 0); ell(mb, 0, 2.72, 0, 0.17, 0.32, 0.17, 10);
  evMat(mb, M.FIRE, 2); ell(mb, 0, 2.66, 0, 0.1, 0.22, 0.1, 8); ell(mb, 0.07, 2.62, 0.03, 0.06, 0.13, 0.06, 6);
  nocol(mb); mb.mat = 0;
  return mb.build();
}
const TORCHES = [], TL_U = new Float32Array(32); let MAGIC_T = 0; // seconds of the gold light of a victory (guida.js)
function placeTorches(type, put, gH) {
  const t = type([meshTorch()], K.SOLID, 1e9, 1e9, 1e9, 0, ALWAYS | NO_BAKE | NO_MIRROR);
  for (let z = 120; z <= 440; z += 32) for (const x of [-9, 9]) { if (z > 220 && z < 250) continue; const y = gH(x, z); put(t, x, y, z, 1.3, Q0, rgb(1, 1, 1, 250 / 255)); TORCHES.push([x, y + 3.5, z]); }
}
// the eight torches nearest the camera light what is round them (sh_light.js), flickering; while the hero is
// transformed his sword lights him blue-white, and the dragon's fire lights what it reaches (strength < 0: blue)
function torchLights(t) {
  TL_U.fill(0); const cx = F[CX], cz = F[CZ];
  const near = TORCHES.map((p) => [hypot(p[0] - cx, p[2] - cz), p]).sort((a, b) => a[0] - b[0]);
  let k = 0;
  if (HERO.on && heroPower(t) > 0.05) { TL_U.set([HERO.x, HERO.y + 1.6, HERO.z, -0.35 * heroPower(t)], 0); k = 1; }
  if (MAGIC_T > 0 && HERO.on) { TL_U.set([HERO.x, HERO.y + 1.4, HERO.z, (0.6 + 0.4 * sin(t * 9)) * min(MAGIC_T, 1) * 1.0], k * 4); k++; }
  for (let i = 0; k < 8 && i < near.length; i++, k++) { const p = near[i][1], f = 1 + 0.18 * sin(t * 13 + p[2]) + 0.1 * sin(t * 29 + p[0]); TL_U.set([p[0], p[1], p[2], f], k * 4); }
  return TL_U;
}

// a banner on each watch tower's spire: a bronze pole and a blue cloth with the gold thunderbolt of the castle, waving
// in the shader (tint alpha 251; the cloth's lp.x is its distance from the pole)
function meshBanner() {
  const mb = new MB(1 << 11);
  evMat(mb, M.PAINT, 20); mb.tube([[0, 0, 0, 0.12], [0, 7.5, 0, 0.08]], 8); ell(mb, 0, 7.6, 0, 0.2, 0.2, 0.2, 8);
  evMat(mb, M.PAINT, 14);
  for (let i = 0; i < 8; i++) { const x0 = 0.1 + i * 0.6, x1 = x0 + 0.6; sheet(mb, [[x0, 4.4, 0], [x1, 4.4 + (i === 7 ? 0.5 : 0), 0], [x1, 7.3 - (i === 7 ? 0.5 : 0), 0], [x0, 7.3, 0]], [0, 0, 1]); }
  evMat(mb, M.FIRE, 1);
  for (const z of [0.03, -0.07]) { const n = [0, 0, z > 0 ? 1 : -1]; mb.poly([[2.7, 7.0, z], [1.9, 5.85, z], [2.45, 5.85, z], [2.05, 4.75, z], [3.1, 6.1, z], [2.5, 6.1, z]].map((p) => n[2] > 0 ? p : p).reverse().map((p, i, a) => n[2] > 0 ? a[a.length - 1 - i] : p), n); }
  nocol(mb); mb.mat = 0;
  return mb.build();
}
function placeBanners(type, put) {
  const t = type([meshBanner()], K.SOLID, 1e9, 1e9, 1e9, 0, ALWAYS | NO_BAKE | NO_MIRROR);
  [40, 46, 36, 40, 46, 36].forEach((h, k) => { const a = TOWERS[k]; put(t, TOWER_R * cos(a), h + 30.5, TOWER_R * sin(a), 1.6, qYaw(0.6), rgb(1, 1, 1, 251 / 255)); });
}
