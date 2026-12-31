// The shadow soldiers (key Z, the menu, the album's quests): warriors of black smoke sent by Lord Vipero. They come
// out of the ground round the hero, walk at him and swing their curved blades; two sword blows (one with the Sword of
// Thunder, or its wave) and they vanish in a puff. No blood: they only knock the hero back and cost him a heart.
// Five hearts; at none he is dazed and gets up again where he started, hearts full. State in FOES; foesStep() runs
// after heroStep(); foesU() fills View.foe (two vec4 each, read by foeAt() in sh_scene.js).
const NFOE = 12, FOE_U = new Float32Array(NFOE * 8);
const FOES = { on: 0, soft: 0, max: 4, next: 0, beaten: 0, hearts: 5, daze: -1, hurtT: -1e9, list: [], keep: null };
for (let i = 0; i < NFOE; i++) FOES.list.push({ st: 0, x: 0, y: 0, z: 0, yaw: 0, ph: 0, hp: 2, t: 0, atk: -1, hit: 0, blk: 0, stun: 0, heavy: 0 });
// warriors' tricks: a soldier may raise his shield against a cut (blk; a thrust or a whirl gets through), strikes a
// heavy charging blow now and then (heavy), and is stunned for a moment when his blow meets the hero's guard (stun),
// when any hit does double damage
// st: 0 none, 1 rising from the ground, 2 walking, 3 striking, 4 vanishing
const FOE_NO = (x, z) => abs(x) < 13 && z > 590 && z < 685; // the bridge to Virginia (ponte.js) stays clear
function foesOn(on, max = 3) {
  FOES.on = on ? 1 : 0; FOES.max = max; FOES.next = 0;
  if (on) { FOES.hearts = 5; if (!FOES.soft) heroSay('Arrivano le ombre di Lord Vipero!'); evSound('V'); }
  else for (const f of FOES.list) if (f.st && f.st < 4) { f.st = 4; f.t = 0; }
  foesHud();
}
function foeSpawn(t) {
  const f = FOES.list.find((f) => !f.st); if (!f) return;
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * TAU, d = 14 + Math.random() * 12, x = HERO.x + cos(a) * d, z = HERO.z + sin(a) * d;
    if (FOE_NO(x, z)) continue;
    const y = heroFloor(x, z, HERO.y + 2); if (y < -1e8 || abs(y - HERO.y) > 4) continue;
    Object.assign(f, { st: 1, x, y, z, yaw: atan2(HERO.x - x, -(HERO.z - z)), ph: Math.random() * 6, hp: FOES.soft ? 1 : 3, t: 0, atk: -1, hit: 0, blk: 0, stun: 0, heavy: 0 });
    evSound('Y'); return;
  }
}
// the hero's blow: when the swing reaches its cut (hero.js), soldiers in front of him within reach are hit
// move (hero.js): 0 cut, 1 thrust, 2 whirl, 3 Thunder Blow; returns how many were hit
let foeParryMsg = 0, foeGuardMsg = 0;
function foesBlow(pw, wave, move = 0) {
  const fx = sin(HERO.yaw), fz = -cos(HERO.yaw), reach = wave ? 9 : move === 1 ? 3.8 : move === 2 ? 3.2 : pw > 0.5 ? 3.6 : 2.7;
  let n = 0;
  for (const f of FOES.list) {
    if (f.st < 1 || f.st > 3) continue;
    const dx = f.x - HERO.x, dz = f.z - HERO.z, d = hypot(dx, dz), cosA = (dx * fx + dz * fz) / (d + 1e-3);
    if (d > reach || (!wave && move !== 2 && cosA < (move === 1 ? 0.7 : 0.2)) || abs(f.y - HERO.y) > 2.5) continue;
    // a raised shield stops a plain cut (not the Sword of Thunder's)
    if (!FOES.soft && f.blk > 0 && move === 0 && !wave && pw < 0.5) { evSound('H'); f.blk = 0.35; HERO.vx -= fx * 3; HERO.vz -= fz * 3; if (foeParryMsg++ % 4 === 0) heroSay('Parato! Prova un affondo (J) o una giravolta (L)'); n++; continue; }
    let dmg = wave || pw > 0.5 || move === 1 || move === 3 ? 2 : 1; if (f.stun > 0) dmg *= 2;
    f.hp -= dmg; f.hit = 0.25; f.blk = 0; if (!(f.st === 3 && f.heavy)) { f.st = 2; f.t = 0; } n++;
    // pushed back
    const k = (wave ? 3 : 1.4) / (d + 1e-3); f.x += dx * k; f.z += dz * k;
    if (f.hp <= 0) { f.st = 4; f.t = 0; FOES.beaten++; evSound('Z'); if (FOES.keep) FOES.keep(f); if (FOES.soft && typeof SFIDA_FRASI !== 'undefined') heroSay(SFIDA_FRASI[FOES.beaten % SFIDA_FRASI.length]);
      if (typeof albumUiEvent === 'function') albumUiEvent('ombra', { potere: wave || pw > 0.5 });
    } else evSound('H');
  }
  foesHud(); return n;
}
function foesStep(dt, t) {
  const on = FOES.on && HERO.on;
  if (on && FOES.daze < 0) { FOES.next -= dt; if (FOES.next <= 0 && FOES.list.filter((f) => f.st && f.st < 4).length < FOES.max) { foeSpawn(t); FOES.next = 2.5 + Math.random() * 3; } }
  if (FOES.daze >= 0) { FOES.daze += dt; if (FOES.daze > 2.5) { FOES.daze = -1; FOES.hearts = 5; heroPlace(HERO_START[0], HERO_START[2], HERO_START[3]); foesHud(); } }
  for (const f of FOES.list) {
    if (!f.st) continue;
    f.t += dt; f.hit = max(0, f.hit - dt); f.blk = max(0, f.blk - dt); f.stun = max(0, f.stun - dt);
    if (f.st === 1) { if (f.t > 1) { f.st = 2; f.t = 0; } continue; }
    if (f.st === 4) { if (f.t > 1.2) f.st = 0; continue; }
    if (!on) { f.st = 4; f.t = 0; continue; }
    const dx = HERO.x - f.x, dz = HERO.z - f.z, d = hypot(dx, dz);
    if (d > 70) { f.st = 0; continue; } // left far behind: gone
    if (f.stun > 0) continue; // reeling after a parried blow
    // seeing the hero wind up a cut, a soldier close by may raise his shield
    if (!FOES.soft && f.st === 2 && d < 3.5 && HERO.swing >= 0 && HERO.swing < 0.3 && HERO.move === 0 && f.blk <= 0 && !f.tried) { f.tried = 1; if (Math.random() < 0.4) f.blk = 0.7; }
    if (HERO.swing < 0) f.tried = 0;
    let a = atan2(dx, -dz) - f.yaw; a -= round(a / TAU) * TAU; f.yaw += a * (1 - exp(-dt * 6));
    if (f.st === 2) {
      if (d > 1.7 && f.hit <= 0) {
        const s = 2.3 * dt, nx = f.x + dx / d * s, nz = f.z + dz / d * s, y = heroFloor(nx, nz, f.y);
        if (y > -1e8 && y - f.y < 1 && !FOE_NO(nx, nz)) { f.x = nx; f.z = nz; f.y = y; f.ph += s * 4.2; }
        else { const sx = f.x - dz / d * s, sz = f.z + dx / d * s, y2 = heroFloor(sx, sz, f.y); if (y2 > -1e8 && y2 - f.y < 1) { f.x = sx; f.z = sz; f.y = y2; f.ph += s * 4.2; } }
      } else if (d <= (f.heavy ? 3.4 : 1.9) && f.t > 0.6 && FOES.daze < 0 && f.blk <= 0) { f.st = 3; f.t = 0; f.heavy = !FOES.soft && Math.random() < 0.3 ? 1 : 0; if (f.heavy) evSound('V'); }
    } else if (f.st === 3) {
      // wind up 0.7 s, strike at 0.85 s, back at 1.3 s; a heavy blow winds up longer and charges in
      const hitT = f.heavy ? 1.15 : 0.85;
      if (f.heavy && f.t > 0.8 && f.t < hitT && d > 1.4) { const s = 9 * dt, nx = f.x + dx / d * s, nz = f.z + dz / d * s, y = heroFloor(nx, nz, f.y); if (y > -1e8 && y - f.y < 1) { f.x = nx; f.z = nz; f.y = y; } }
      if (f.t >= hitT && f.t - dt < hitT) {
        if (d < 2.6 && abs(HERO.y - f.y) < 1.5 && HERO.guard > 0.6) {
          // parried: the soldier reels, open to a double blow
          f.stun = 1.4; f.st = 2; f.t = 0; f.hit = 0.15; evSound('H'); HERO.sparkT = 0; HERO.shake = 0.12;
          if (foeGuardMsg++ % 3 === 0) heroSay('Parata! Ora colpisci: fa doppio danno');
        } else if (d < 2.3 && abs(HERO.y - f.y) < 1.5 && t - FOES.hurtT > 1) {
          FOES.hurtT = t; evSound('O');
          const pw = heroPower(t); if (pw < 0.5 && !FOES.soft) FOES.hearts -= f.heavy ? 2 : 1; FOES.hearts = max(FOES.hearts, 0); // transformed, the gold armour takes the blow
          const kb = FOES.soft ? 4 : f.heavy ? 14 : 9; HERO.vx += dx / d * kb; HERO.vz += dz / d * kb; HERO.shake = 0.25; HERO.vy = 4; HERO.ground = 0;
          if (FOES.hearts <= 0) { FOES.daze = 0; heroSay('Che botta! Si riparte...'); }
          foesHud();
        }
      }
      if (f.t > (f.heavy ? 1.6 : 1.3)) { f.st = 2; f.t = 0; f.heavy = 0; }
    }
  }
}
function foesU(t) {
  for (let i = 0; i < NFOE; i++) {
    const f = FOES.list[i], o = i * 8;
    FOE_U[o] = f.x; FOE_U[o + 1] = f.y; FOE_U[o + 2] = f.z; FOE_U[o + 3] = f.yaw;
    // state: walk clock; rising 0-1 (or 1); striking 0-1 (or -1); vanishing 0-1 (or -1, or -2 hidden), plus the hit flash
    // striking 0-1, or -1 - shield raised (0-1), or -3 reeling; a heavy blow is 2 + 0-1
    FOE_U[o + 4] = f.ph; FOE_U[o + 5] = f.st === 1 ? min(f.t, 1) : 1; FOE_U[o + 6] = f.st === 3 ? (f.heavy ? 2 + min(f.t / 1.6, 1) : min(f.t / 1.3, 1)) : f.stun > 0 ? -3 : -1 - min(f.blk / 0.2, 1);
    FOE_U[o + 7] = !f.st ? -2 : f.st === 4 ? min(f.t / 1.2, 1) : -1; FOE_U[o + 5] += f.hit > 0 ? 10 : 0;
  }
  return FOE_U;
}
// hearts and the count on screen (template.html #hp)
function foesHud() {
  const e = $('hp'); if (!e) return;
  e.className = FOES.on || FOES.beaten || PAN.st ? 'on' : '';
  e.innerHTML = '<b>' + '❤'.repeat(max(FOES.hearts, 0)) + '<i>' + '❤'.repeat(5 - max(FOES.hearts, 0)) + '</i></b> Ombre sconfitte: ' + FOES.beaten;
}
