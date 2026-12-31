// The Emerald Jungle (Giungla di Smeraldo), west of the city across the west gate: giant trees hung with lianas, ferns,
// and in the middle a ruined step temple where the four pieces of Gattaglia's armour lie hidden (one on each of two
// terraces, one among the ruins behind, one on the altar up in the shrine). In the jungle hides Graffiombra, the black
// panther of Lord Vipero: two red eyes in the ferns, then she circles the hero, crouches and pounces. Three sword blows
// (two with the Sword of Thunder) and she runs off back to her master, until next time.
// Plants: city.js (populate); temple, pieces and panther meshes: events.js; collision: jungleY() called by collide.js.
const JUNGLE = [-600, -20, 150], TEMPLE = [-600, -75], T_TIER = [14, 11, 8, 5], T_H = 3, T_TOP = 12;
let JY = 0; const JTR = []; // ground height at the temple (world.js), giant trunks [x, z, r, top] (city.js)
// the pieces of armour, in the temple's frame (x east, z south), height above JY
const PIECES = [[0, -12.5, 3], [-9.5, 0, 6], [-24, 9, 0], [0, 0, 13.1]];
const inJungle = (x, z) => hypot(x - JUNGLE[0], z - JUNGLE[1]) < JUNGLE[2];
// the temple's floor (steps, terraces, the stairs on the east face, the shrine's walls) and the giant trunks
function jungleY(x, z) {
  if (!JY || abs(x - JUNGLE[0]) > JUNGLE[2] + 10 || abs(z - JUNGLE[1]) > JUNGLE[2] + 10) return -1e9;
  const lx = x - TEMPLE[0], lz = z - TEMPLE[1], m = max(abs(lx), abs(lz));
  let y = -1e9;
  if (m < T_TIER[0]) { let k = 0; while (k < 4 && m < T_TIER[k]) k++; y = JY + k * T_H; }
  if (abs(lz) < 2.5 && lx >= 4.5 && lx < 17) y = max(y, JY + min(T_TOP, ceil((17 - lx) / 0.5) * 0.5));
  if (m < 3.6 && m > 2.9 && !(lx > 0 && abs(lz) < 1.2)) y = JY + T_TOP + 4.6;
  if (m < 0.8) y = max(y, JY + T_TOP + 1); // the altar
  if (y < -1e8) for (let i = 0; i < JTR.length; i += 4) { const dx = x - JTR[i], dz = z - JTR[i + 1]; if (dx * dx + dz * dz < JTR[i + 2] * JTR[i + 2]) return JTR[i + 3]; }
  return y;
}
// pieces: picked up when the hero comes within 1.6 m (tiger.js keeps which); a word of welcome the first time in
let jWelcome = 0;
function piecesStep() {
  if (!JY || !HERO.on || !inJungle(HERO.x, HERO.z)) return;
  if (!jWelcome) { jWelcome = 1; heroSay(gatHave() < GAT_PIECES ? 'La Giungla di Smeraldo! Nel tempio ci sono i pezzi dell\'armatura di Gattaglia' : 'La Giungla di Smeraldo!'); }
  for (let i = 0; i < PIECES.length; i++) {
    if (gatGot >> i & 1) continue; const p = PIECES[i];
    if (hypot(HERO.x - TEMPLE[0] - p[0], HERO.z - TEMPLE[1] - p[1]) < 1.6 && abs(HERO.y - JY - p[2]) < 2.2) gatPiece(i);
  }
}

// Graffiombra. st: 0 hidden, 1 watching (eyes in the ferns), 2 circling, 3 crouching, 4 pouncing, 5 running away
const PAN = { st: 0, x: 0, y: 0, z: 0, yaw: 0, vy: 0, ground: 1, ph: 0, sp: 0, hp: 4, t: 0, inT: 0, dir: 1, hit: 0, vx: 0, vz: 0, away: -1e9, beaten: 0 };
function panHud() { foesHud(); }
function panStep(dt, t) {
  const P = PAN, H = HERO, inside = H.on && JY && inJungle(H.x, H.z);
  P.t += dt; P.hit = max(0, P.hit - dt);
  if (P.st === 6) { P.sp = 0; return; } // hiding for the game of hide and seek (guida.js)
  if (!P.st) {
    P.inT = inside ? P.inT + dt : 0;
    if (P.inT > 5 && t - P.away > 40) {
      // somewhere in the ferns behind him
      for (let k = 0; k < 10; k++) { const a = H.yaw + PI + (Math.random() - 0.5) * 2, d = 12 + Math.random() * 4, x = H.x + sin(a) * d, z = H.z - cos(a) * d, y = heroFloor(x, z, H.y + 2); if (y < -1e8 || abs(y - H.y) > 3) continue; Object.assign(P, { st: 1, x, y, z, t: 0, hp: 3, ground: 1, vy: 0, sp: 0 }); break; }
      if (P.st) { heroSay('Due occhi rossi tra le felci... è Graffiombra, la pantera di Lord Vipero!'); evSound('Y'); panHud(); }
    }
    return;
  }
  const dx = H.x - P.x, dz = H.z - P.z, d = hypot(dx, dz) + 1e-3, face = atan2(dx, -dz);
  const turn = (a0, k) => { let a = a0 - P.yaw; a -= round(a / TAU) * TAU; P.yaw += a * min(dt * k, 1); };
  const move = (vx, vz) => { const nx = P.x + vx * dt, nz = P.z + vz * dt, y = heroFloor(nx, nz, P.y); if (y > -1e8 && y - P.y < 1.3) { P.x = nx; P.z = nz; if (P.ground) P.y = max(y, P.y - 0.6); return 1; } return 0; };
  if (TK.on && TK.who.k === 'pan' && P.st < 5) { turn(face, 4); P.sp = 0; P.t = 0; return; } // she listens (parla.js)
  if (P.st === 5) { P.sp = 1; turn(atan2(-dx, dz), 6); move(sin(P.yaw) * 13, -cos(P.yaw) * 13); P.ph += 13 * dt * TAU / 2.6; if (P.t > 2.5) { P.st = 0; P.away = t; panHud(); } return; }
  if (!inside && d > 40) { P.st = 0; P.away = t - 30; panHud(); return; }
  if (P.st === 1) { turn(face, 3); P.sp = 0; if (P.t > 2.2) { P.st = 2; P.t = 0; P.dir = Math.random() < 0.5 ? 1 : -1; } }
  else if (P.st === 2) {
    // round him at about 7 m, closing in
    const R = 7, tx = -dz / d * P.dir, tz = dx / d * P.dir, pull = (d - R) * 0.6, vx = tx * 5 + dx / d * pull, vz = tz * 5 + dz / d * pull;
    turn(atan2(vx, -vz), 6); if (!move(vx, vz)) P.dir = -P.dir; P.sp = 0.6; P.ph += hypot(vx, vz) * dt * TAU / 2.2;
    if (P.t > 3.5 && d < 10 && P.hit <= 0) { P.st = 3; P.t = 0; evSound('O', 0.2); }
  } else if (P.st === 3) { turn(face, 8); P.sp = 0; if (P.t > 0.95) { P.st = 4; P.t = 0; P.vy = 6.5; P.ground = 0; const s = min(d / 0.65, 15); P.vx = dx / d * s; P.vz = dz / d * s; evSound('J'); } }
  else if (P.st === 4) {
    move(P.vx, P.vz); P.vy -= GRAV * dt; P.y += P.vy * dt; P.sp = 1;
    const f = heroFloor(P.x, P.z, P.y);
    if (P.y <= f) {
      P.y = f; P.ground = 1; P.st = 2; P.t = 0; P.dir = -P.dir;
      if (d < 1.9 && abs(H.y - P.y) < 1.5 && t - FOES.hurtT > 1 && FOES.daze < 0) {
        FOES.hurtT = t; evSound('O'); if (heroPower(t) < 0.5) FOES.hearts--; P.t = -2; // after a hit she keeps her distance longer
        H.vx += dx / d * 8; H.vz += dz / d * 8; H.vy = 4; H.ground = 0;
        if (FOES.hearts <= 0) { FOES.daze = 0; P.st = 5; P.t = 0; heroSay('Graffiombra ti ha atterrato! Si riparte...'); }
        panHud();
      }
    }
  }
}
// the hero's blow (hero.js, with foesBlow): reach as the soldiers'
function panBlow(pw, wave) {
  const P = PAN; if (P.st < 1 || P.st > 4) return;
  const dx = P.x - HERO.x, dz = P.z - HERO.z, d = hypot(dx, dz), fx = sin(HERO.yaw), fz = -cos(HERO.yaw), reach = wave ? 9 : pw > 0.5 ? 3.8 : 3;
  if (d > reach || (!wave && (dx * fx + dz * fz) / (d + 1e-3) < 0.2) || abs(P.y - HERO.y) > 2.5) return;
  P.hp -= wave || pw > 0.5 ? 2 : 1; P.hit = 0.6; P.x += dx / (d + 1e-3) * 2; P.z += dz / (d + 1e-3) * 2;
  if (P.st >= 3) { P.st = 2; P.t = 0; P.vy = min(P.vy, 0); }
  if (P.hp <= 0) { P.st = 5; P.t = 0; P.beaten++; evSound('Z'); heroSay('Graffiombra scappa alla Fortezza delle Serpi!');
    if (typeof albumUiEvent === 'function') albumUiEvent('graffiombra');
  } else evSound('H');
  panHud();
}
// uniforms for the second cat (sh_scene.js tigAt, slot 1): as Gattaglia's
function panU(t, U) {
  const P = PAN, o = 12;
  U[o] = P.x; U[o + 1] = P.y; U[o + 2] = P.z; U[o + 3] = P.yaw; U[o + 4] = P.ph; U[o + 5] = P.sp; U[o + 6] = P.hit > 0 ? 1 : 0; U[o + 7] = 0;
  U[o + 8] = P.st === 3 ? min(P.t / 0.4, 1) * 0.55 : P.st === 1 ? 0.35 : 0; U[o + 9] = P.ground ? 0 : 1; U[o + 10] = 0; U[o + 11] = P.st ? 1 : 0;
}
