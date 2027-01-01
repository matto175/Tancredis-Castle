// Gattaglia, the honey-coloured tiger: playful and curious. She waits on the south avenue, comes to sniff the hero when
// he gets close, then follows him round and plays (pounces, chases her tail) when he stands still. R (or the tiger
// button) climbs on her back or gets off: riding, she runs and jumps far more than he does. Her armour of bronze and
// blue is hidden in pieces in the jungle temple; once all four are found, X (or the shield button) puts it on or off.
// State in GAT; gatStep() each frame after heroStep(), gatU() fills View.tig* (read by tigAt() in sh_scene.js).
const GAT_HOME = [5, 224, PI], GAT_PIECES = 4;
const GAT = { x: GAT_HOME[0], y: 0, z: GAT_HOME[1], yaw: GAT_HOME[2], vy: 0, ground: 1, ph: 0, sp: 0, met: 0, ready: 0, arm: 0, sit: 0, look: 0, play: 0, playT: 4, spin: 0, idle: 0, claw: -1, stand: 0, standT: 0, tf: -1, grow: 0 };
const CAT2 = new Float32Array(4); // claw 0-1 (-1 none), standing 0-1, transformation glow 0-1, armour grown 0-1
const GU = new Float32Array(24);
let gatGot = 0; try { gatGot = +(localStorage.tcPezzi || 0); } catch {}
const gatHave = () => { let n = 0; for (let i = 0; i < GAT_PIECES; i++) if (gatGot >> i & 1) n++; return n; };
function gatPiece(i) { if (gatGot >> i & 1) return; gatGot |= 1 << i; try { localStorage.tcPezzi = gatGot; } catch {} const n = gatHave(); evSound('Z'); heroSay(n < GAT_PIECES ? `Un pezzo dell'armatura di Gattaglia! (${n} di ${GAT_PIECES})` : "L'armatura di Gattaglia è completa! Premi X per fargliela indossare");
  if (typeof albumUiEvent === 'function') albumUiEvent('pezzo', { i });
  gatHud(); }
const gatNear = () => hypot(HERO.x - GAT.x, HERO.z - GAT.z) < 3.6;
// on her back, or off beside her
function gatRide() {
  if (HERO.ride) { HERO.ride = 0; const c = cos(GAT.yaw), s = sin(GAT.yaw); heroPlace(GAT.x - c * 1.2, GAT.z - s * 1.2, GAT.yaw); HERO.camD = 4.4; evSound('J'); gatHud(); return; }
  if (!gatNear()) { heroSay(GAT.met ? 'Avvicinati a Gattaglia per salirle in groppa' : 'Cerca Gattaglia sul viale del castello'); return; }
  HERO.ride = 1; GAT.met = 1; HERO.x = GAT.x; HERO.z = GAT.z; HERO.y = GAT.y; HERO.yaw = GAT.yaw; HERO.vx = HERO.vz = 0; HERO.camD = 6.5;
  evSound('Y'); heroSay(GAT.arm ? 'Gattaglia corazzata, alla carica!' : 'In groppa a Gattaglia!'); gatHud();
}
function gatArmour() {
  if (gatHave() < GAT_PIECES) { heroSay(`L'armatura di Gattaglia è nascosta nel tempio della giungla (${gatHave()} di ${GAT_PIECES} pezzi)`); return; }
  if (GAT.tf >= 0) return;
  if (GAT.arm) { GAT.arm = 0; evSound('J'); heroSay('Via l\'armatura, Gattaglia gioca!'); gatHud(); return; }
  // her own transformation: she rears up and roars, a shimmer runs along her and the temple's armour grows onto her
  GAT.tf = 0; GAT.standT = HERO.ride ? 0 : 2.4; evSound('Y'); heroSay('Ruggito di Bronzo!'); gatHud();
}
// up on her hind legs with a roar (Q or the paw button); the roar sends Graffiombra running if she is close
function gatStand() {
  if (!GAT.met) return;
  if (HERO.ride) { heroSay('Scendi da Gattaglia per farla alzare in piedi'); return; }
  GAT.standT = 2.2; evSound('Y');
  if (PAN.st >= 1 && PAN.st <= 4 && hypot(PAN.x - GAT.x, PAN.z - GAT.z) < 12) { PAN.st = 5; PAN.t = 0; heroSay('Il ruggito di Gattaglia fa scappare Graffiombra!'); }
}
// a big swipe of her paw (the click while riding her, hero.js): longer reach and stronger than the sword
function gatClaw() { GAT.claw = 0; }
function gatPlace(x, z, yaw) { GAT.x = x; GAT.z = z; GAT.yaw = yaw; surfaceAt(x, z, 300); GAT.y = COL[0] - CLEAR; GAT.vy = 0; GAT.ground = 1; GAT.ready = 1; }
// one frame (after the hero's)
function gatStep(dt, t) {
  const G = GAT, H = HERO;
  if (DRG.on && DRG.cat) return; // flying with her wings open (drago.js)
  if (!G.ready) gatPlace(G.x, G.z, G.yaw);
  if (G.claw >= 0) { G.claw += dt / 0.5; if (G.claw >= 1) G.claw = -1; }
  if (G.standT > 0) G.standT -= dt;
  G.stand += ((G.standT > 0 && !H.ride ? 1 : 0) - G.stand) * min(dt * (G.standT > 0 ? 5 : 3.5), 1);
  if (G.tf >= 0) { G.tf += dt; if (G.tf >= 1.2 && !G.arm) { G.arm = 1; G.grow = 0; evSound('H'); } if (G.tf > 2.6) { G.tf = -1; heroSay(H.ride ? 'Gattaglia corazzata, alla carica!' : 'Gattaglia corazzata! Salta e graffia più forte'); } }
  if (G.arm) G.grow = min(G.grow + dt / 0.6, 1); else G.grow = 0;
  if (H.ride) { // she is where he is; her stride from his
    G.x = H.x; G.z = H.z; G.y = H.y; G.yaw = H.yaw; G.ground = H.ground; G.sp = H.sp; G.ph = H.ph * 0.62; G.sit = max(G.sit - dt * 3, 0); G.play = 0; G.spin = 0;
    G.look += (0 - G.look) * min(dt * 4, 1); return;
  }
  const dx = H.x - G.x, dz = H.z - G.z, d = hypot(dx, dz);
  if (!H.on || d > 120) { if (G.met && H.on && d > 120) gatPlace(H.x - sin(H.yaw) * 4, H.z + cos(H.yaw) * 4, H.yaw); }
  // curious: comes to sniff him the first time he is near
  if (!G.met && H.on && d < 9) { G.met = 1; heroSay('Gattaglia ti annusa... che curiosa! Premi R per salirle in groppa'); evSound('Y'); }
  let want = 0, tx = G.x, tz = G.z;
  if (G.met && H.on) { if (d > (G.idle > 0 ? 4.2 : 2.6)) { want = d > 9 ? 7.5 : d > 5 ? 4 : 3; tx = H.x; tz = H.z; } }
  else { const hx = GAT_HOME[0] - G.x, hz = GAT_HOME[1] - G.z; if (hypot(hx, hz) > 2) { want = 2; tx = GAT_HOME[0]; tz = GAT_HOME[1]; } }
  // playing while he stands still: a pounce forward, or chasing her own tail
  G.idle = want ? 0 : G.idle + dt;
  if (G.play) { G.playT -= dt; if (G.playT <= 0) G.play = 0; }
  else if (G.idle > 2.5 && (G.playT -= dt) <= 0) { G.play = h2(floor(t), 5) < 0.5 ? 1 : 2; G.playT = G.play === 1 ? 0.9 : 2.2; if (G.play === 1 && G.ground) { G.vy = 5.5; G.ground = 0; } }
  if (!G.play && G.playT <= 0) G.playT = 3 + 4 * h2(floor(t * 3), 9);
  let sp = want;
  if (G.play === 1) sp = 6;
  if (G.play === 2) { G.spin += dt * 6; G.yaw += dt * 6; sp = 2.2; }
  else if (want) { let a = atan2(tx - G.x, -(tz - G.z)) - G.yaw; a -= round(a / TAU) * TAU; G.yaw += a * min(dt * 5, 1); }
  else if (G.met && H.on && d < 6) { let a = atan2(dx, -dz) - G.yaw; a -= round(a / TAU) * TAU; G.look = clamp(a, -0.8, 0.8); }
  const vx = sin(G.yaw) * sp, vz = -cos(G.yaw) * sp;
  const ok = (x, z) => { const f = moveFloor(x, z, G.y, 0.75); return f > -1e8 && f - G.y <= (G.y < WATER ? 3.2 : 1.2); };
  let nx = G.x + vx * dt, nz = G.z + vz * dt;
  if (!ok(nx, nz)) { if (ok(nx, G.z)) nz = G.z; else if (ok(G.x, nz)) nx = G.x; else { nx = G.x; nz = G.z; if (want && G.ground) { G.vy = 6; G.ground = 0; } } }
  G.x = nx; G.z = nz;
  const f = moveFloor(G.x, G.z, G.y, 0.75); G.vy -= GRAV * dt; G.y += G.vy * dt;
  if (f < -1e8) { if (G.met) gatPlace(H.x - sin(H.yaw) * 3, H.z + cos(H.yaw) * 3, H.yaw); }
  else if (G.y <= f) { G.y = f; G.vy = 0; G.ground = 1; } else if (G.y > f + 0.3 || G.vy > 0) G.ground = 0; else { G.y = f; G.vy = 0; }
  G.sp = min(sp / 7.5, 1); G.ph += sp * dt * (TAU / 2.2);
  G.sit += ((want || G.play || G.idle < 2.5 ? 0 : 1) - G.sit) * min(dt * 2, 1);
  if (want || G.play) G.look *= 1 - min(dt * 4, 1);
}
// uniforms: tig (x, y, z, yaw), tig2 (stride clock, speed 0-1, armour, ridden), tig3 (sitting 0-1, in the air, head turn, shown)
function gatU(t) {
  const G = GAT;
  GU[0] = G.x; GU[1] = G.y; GU[2] = G.z; GU[3] = G.yaw; GU[4] = G.ph; GU[5] = G.sp; GU[6] = G.arm ? 1 : 0; GU[7] = HERO.ride && HERO.on ? 1 : 0;
  CAT2[0] = G.claw; CAT2[1] = G.stand; CAT2[2] = G.tf >= 0 ? min(G.tf / 0.4, 1, (2.6 - G.tf) / 0.6) : 0; CAT2[3] = G.arm ? G.grow : 0;
  GU[8] = G.sit; GU[9] = G.ground ? 0 : 1; GU[10] = G.look; GU[11] = 1 + 2 * gatGot + (DRG.on && DRG.cat ? 32 : 0); // shown, which pieces are found, wings open
  panU(t, GU); return GU;
}
// the buttons: ride (shown near her or on her), armour (once she is met)
function gatHud() {
  const r = $('ur'), a = $('ua'); if (!r) return;
  r.classList.toggle('on', !!(HERO.ride || (GAT.met && gatNear()))); r.textContent = HERO.ride ? '⬇️' : '🐯';
  const q = $('uq'); if (q) q.classList.toggle('on', !!GAT.met && !HERO.ride);
  a.classList.toggle('on', !!GAT.met); a.classList.toggle('rest', gatHave() < GAT_PIECES);
  const d = $('ud'); if (d) { d.classList.toggle('on', !!HERO.on); d.textContent = DRG.on ? '⬇️' : '🐉'; }
}
