// Riding the dragon: G (or the menu's Drago button) on foot calls the red dragon down and climbs on his back; G again
// near the ground gets off. He always flies forward: A/D steer (he banks), W climbs, S dives, Shift races, a click
// breathes fire ahead, which blows away shadow soldiers and scares Graffiombra off. In free flight G still sends him on
// his flight round the castle (events in main.js). State in DRG; drgStep() runs instead of heroStep() while riding;
// drgU() fills View.drg (read by dragonAt() and heroAt() in sh_scene.js).
const DRG = { on: 0, cat: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, sp: 22, fire: 0, fireQ: 0, t: 0, camYaw: 0 };
const DRG_U = new Float32Array(8), DRG_SEAT = [0, 0.62, 1.6]; // where the hero sits, in the dragon's frame (events.js meshDragon)
// the dragon's frame: forward, right, up from yaw, pitch and bank
function drgFrame() {
  const cy = cos(DRG.yaw), sy = sin(DRG.yaw), cp = cos(DRG.pitch), sp = sin(DRG.pitch);
  const f = [sy * cp, sp, -cy * cp], r0 = [-cy, 0, -sy], u0 = [f[1] * r0[2] - f[2] * r0[1], f[2] * r0[0] - f[0] * r0[2], f[0] * r0[1] - f[1] * r0[0]];
  const cb = cos(DRG.bank), sb = sin(DRG.bank), r = [r0[0] * cb - u0[0] * sb, r0[1] * cb - u0[1] * sb, r0[2] * cb - u0[2] * sb], u = [u0[0] * cb + r0[0] * sb, u0[1] * cb + r0[1] * sb, u0[2] * cb + r0[2] * sb];
  return { f, r, u };
}
// flying on Gattaglia: P or the wing button as the hero. She opens wings of cream and sky-blue feathers (the Ali di
// Nuvola, a gift of Maga Selene) and flies like the dragon, a little slower, with Tancredi on her back
function catFly() {
  if (DRG.on) return drgLand();
  GAT.met = 1; HERO.ride = 1;
  Object.assign(DRG, { on: 1, cat: 1, x: HERO.x, y: HERO.y + 4, z: HERO.z, yaw: HERO.yaw, pitch: 0.35, bank: 0, sp: 15, fire: 0, t: 0, camYaw: HERO.yaw });
  evSound('G'); heroSay('Ali di Nuvola! Gattaglia vola! Frecce per girare, su per salire, giù per scendere');
}
function drgMount() {
  if (DRG.on) return drgLand();
  if (HERO.ride) { HERO.ride = 0; gatPlace(HERO.x + 2, HERO.z, HERO.yaw); }
  Object.assign(DRG, { on: 1, x: HERO.x, y: HERO.y + 6, z: HERO.z, yaw: HERO.yaw, pitch: 0.35, bank: 0, sp: 22, fire: 0, t: 0, camYaw: HERO.yaw });
  evSound('G'); heroSay('In groppa al drago! A e D per girare, W per salire, S per scendere, clic per il fuoco');
}
// off his back: only near the ground, onto dry land
function drgLand() {
  const f = heroFloor(DRG.x, DRG.z, DRG.y + 50);
  if (f < -1e8 || DRG.y - f > 25) { heroSay(f < -1e8 ? 'Sotto c\'è l\'acqua! Vola sopra la terraferma per scendere' : DRG.cat ? 'Scendi più in basso per atterrare (freccia giù)' : 'Scendi più in basso per smontare (tasto S)'); return; }
  if (DRG.cat) { DRG.on = DRG.cat = 0; HERO.ride = 0; gatPlace(DRG.x, DRG.z, DRG.yaw); heroPlace(GAT.x, GAT.z, GAT.yaw); gatRide(); evSound('J'); heroSay('Atterraggio perfetto, Gattaglia!'); return; }
  DRG.on = 0; heroPlace(DRG.x, DRG.z, DRG.yaw); HERO.camD = 4.4; evSound('J');
  heroSay('Grazie, drago! A presto');
}
// one frame: mf (W/S) climbs or dives, mr (A/D) steers, run races; returns the camera like heroStep()
function drgStep(dt, t, dyw, dpt, mf, mr, run) {
  const D = DRG; D.t += dt;
  if (!D.cat && D.t >= 20 && D.t - dt < 20 && typeof albumUiEvent === 'function') albumUiEvent('drago'); // the album's quest: 20 s on his back
  D.sp += ((D.cat ? (run ? 30 : 15) : run ? 42 : 22) - D.sp) * (1 - exp(-dt * 1.5));
  D.yaw += mr * 0.75 * dt; D.bank += (-mr * 0.55 - D.bank) * (1 - exp(-dt * 3));
  D.pitch += (clamp(mf, -1, 1) * 0.5 - D.pitch) * (1 - exp(-dt * 2));
  D.camYaw += dyw; let a = D.yaw - D.camYaw; a -= round(a / TAU) * TAU; D.camYaw += a * (1 - exp(-dt * 2.5));
  const { f } = drgFrame();
  D.x += f[0] * D.sp * dt; D.y += f[1] * D.sp * dt; D.z += f[2] * D.sp * dt;
  const r = hypot(D.x, D.z); if (r > 4500) { D.x *= 4500 / r; D.z *= 4500 / r; D.yaw += PI * dt; }
  surfaceAt(D.x, D.z, D.y); const floor = max(COL[0], WATER) + 3; if (D.y < floor) { D.y = floor; D.pitch = max(D.pitch, 0); } if (D.y > 420) D.y = 420;
  // fire: a click breathes for 1.4 s; what is ahead within 45 m is blown away
  if (HERO.swingQ) { HERO.swingQ = 0; if (D.cat) { GAT.claw = 0; evSound('S'); } else if (D.fire <= 0) { D.fire = 1.4; evSound('F'); } }
  if (D.fire > 0) { D.fire -= dt; drgBurn(f); }
  // the hero on his back
  const { r: rt, u } = drgFrame(), s = DRG_SEAT;
  if (D.cat) {
    Object.assign(GAT, { x: D.x, y: D.y - 0.8, z: D.z, yaw: D.yaw, ground: 0, sp: 0, ready: 1 }); if (GAT.claw >= 0) { GAT.claw += dt / 0.5; if (GAT.claw >= 1) GAT.claw = -1; }
    Object.assign(HERO, { x: D.x, y: D.y - 0.8, z: D.z, yaw: D.yaw, vx: 0, vz: 0, vy: 0, ground: 1, sp: 0, ride: 1 });
  } else {
  HERO.x = D.x + rt[0] * s[0] + u[0] * s[1] + f[0] * s[2]; HERO.y = D.y + rt[1] * s[0] + u[1] * s[1] + f[1] * s[2]; HERO.z = D.z + rt[2] * s[0] + u[2] * s[1] + f[2] * s[2];
  HERO.yaw = D.yaw; HERO.vx = HERO.vz = HERO.vy = 0; HERO.ground = 1; HERO.sp = 0;
  }
  // camera: behind and above, swinging round with the mouse
  const cd = D.cat ? 7 : DRG.camD || 9.5, cx = D.x - sin(D.camYaw) * cd, cz = D.z + cos(D.camYaw) * cd; let cy = D.y + 3.6 - D.pitch * 4;
  surfaceAt(cx, cz, cy); if (cy < COL[0] + 2) cy = COL[0] + 2;
  const lx = D.x - cx, ly = D.y + 2.2 - cy, lz = D.z - cz;
  return [cx, cy, cz, atan2(lx, -lz), atan2(ly, hypot(lx, lz))];
}
function drgBurn(f) {
  const mx = DRG.x + f[0] * 14, my = DRG.y + f[1] * 14, mz = DRG.z + f[2] * 14;
  for (const fo of FOES.list) {
    if (fo.st < 1 || fo.st > 3) continue;
    const dx = fo.x - mx, dz = fo.z - mz, d = hypot(dx, dz);
    if (d < 45 && (dx * f[0] + dz * f[2]) > -4 && my - fo.y < 60) { fo.st = 4; fo.t = 0; FOES.beaten++; evSound('Z'); if (typeof albumUiEvent === 'function') albumUiEvent('ombra', { potere: false }); foesHud(); }
  }
  if (PAN.st >= 1 && PAN.st <= 4 && hypot(PAN.x - mx, PAN.z - mz) < 45 && my - PAN.y < 60) { PAN.st = 5; PAN.t = 0; heroSay('Graffiombra scappa spaventata dal fuoco!'); }
}
// uniforms: drg (x, y, z, yaw), drg2 (pitch, bank, ridden, fire 0-1)
function drgU() {
  if (!HERO.on) DRG.on = 0;
  DRG_U[0] = DRG.x; DRG_U[1] = DRG.y; DRG_U[2] = DRG.z; DRG_U[3] = DRG.yaw;
  DRG_U[4] = DRG.pitch; DRG_U[5] = DRG.bank; DRG_U[6] = DRG.on && HERO.on && !DRG.cat ? 1 : 0; DRG_U[7] = DRG.fire > 0 ? min(DRG.fire / 0.3, 1, (1.4 - DRG.fire) / 0.2) : 0;
  return DRG_U;
}
