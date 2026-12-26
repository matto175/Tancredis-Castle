// The bridge between the two worlds, off the round head of the south pier: the same shape at the same place here and in
// the other city (Virginia Bay di Natale), so whoever walks through the gate comes out of its twin.
// Sources of the twin: matto175/Virginia-Bay, natale/source/src/ponte.js. Change the shared numbers (PO) in both.
const PO = { z0: 622, z1: 660, hw: 5.6, y: 10.26, hump: 2.2, cz: 668, R: 10, ring: 5.1, open: 4.3, far: 2400, side: 430 };
const poTop = (z) => PO.y + 0.06 + PO.hump * sin(PI * clamp((z - PO.z0) / (PO.z1 - PO.z0), 0, 1));
// the floor there (collide.js): deck, landing, the gate's two towers; 0 where there is no bridge
function ponteY(x, z) {
  if (z < PO.z0 || z > PO.cz + PO.R || abs(x) > PO.R) return 0; const a = abs(x);
  if (hypot(x, z - PO.cz) < PO.R - 0.4) return abs(z - PO.cz) < 1.6 && a > PO.open ? PO.y + 14 : PO.y + 0.1;
  return z < PO.z1 && a < PO.hw - 0.4 ? poTop(z) : 0;
}
const poInk = (mb, hex) => { mb.mat = M.GLOW; mb.ea = hex >> 16; mb.eb = hex >> 8 & 255; mb.ec = hex & 255; mb.ao = 0.4; }, poPlain = (mb, mat) => { mb.mat = mat; mb.ea = mb.eb = mb.ec = 0; mb.ao = 1; };
const poRing = (mb, y, R, r, n = 48) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([R * cos(a), y + R * sin(a), 0, r]); } mb.tube(p, 10, false); };
// the light in the gate: a spiral of colour, pale at the heart, seen from both sides; it turns (ponteFrame)
function meshPortal(A, B) {
  const mb = new MB(1 << 12), nr = 14, na = 72, mixH = (a, b, t) => [16, 8, 0].reduce((o, s) => o | round(mix(a >> s & 255, b >> s & 255, t)) << s, 0);
  for (const f of [1, -1]) {
    const id = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const u = j / nr, a = i / na * TAU, k = 0.5 + 0.5 * sin(3 * a + 7 * u); poInk(mb, mixH(mixH(A, B, k), 0xffffff, 0.75 * (1 - u) ** 2)); id.push(mb.v(PO.ring * u * cos(a), PO.ring * u * sin(a), 0.02 * f, 0, 0, f)); }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const k = j * (na + 1) + i, q = [id[k], id[k + na + 1], id[k + na + 2], id[k + 1]]; if (f > 0) mb.quad(...q); else mb.quad(...q.reverse()); }
  }
  return mb.build();
}
// the way beyond: a ribbon of light that climbs from the gate and comes down on the other city, far out at sea
function meshArco(cols) {
  const mb = new MB(1 << 13), n = 64, w = 2, L = PO.far - PO.cz - 60, P = (i) => { const u = i / n; return [PO.cz + 9 + L * u, PO.y - 1 + 60 * u + 300 * 4 * u * (1 - u), PO.side * u * u]; };
  cols.forEach((c, k) => { const x0 = (k - cols.length / 2) * w; poInk(mb, c); for (const f of [1, -1]) for (let i = 0; i < n; i++) { const [z0, y0, a] = P(i), [z1, y1, b] = P(i + 1), s = 1 + 5 * i / n, t = 1 + 5 * (i + 1) / n, N = vnorm([0, z1 - z0, y0 - y1]).map((v) => v * f), q = [mb.v(a + x0 * s, y0, z0, ...N), mb.v(b + x0 * t, y1, z1, ...N), mb.v(b + (x0 + w) * t, y1, z1, ...N), mb.v(a + (x0 + w) * s, y0, z0, ...N)]; if (f > 0) mb.quad(...q); else mb.quad(...q.reverse()); } });
  return mb.build();
}
let poSpin = -1;
// everything of the bridge, put into the world (called by city.js)
function buildPonte({ type, put, balRun }) {
  const mb = new MB(1 << 15), b = bridge(mb, 0, PO.z0, 0, PO.z1, PO.hw, PO.y + 0.06, PO.y + 0.06, PO.hump, 3, -7, 1), S = 5;
  for (const sd of [-1, 1]) for (let i = 0; i < S; i++) { const P = (u) => [sd * (PO.hw - 0.19), b.top(u) + 0.34, PO.z0 + u]; balRun(P(b.L * i / S), P(b.L * (i + 1) / S)); }
  poPlain(mb, M.QUAY); mb.lathe([[PO.R, -7, M.QUAY], [PO.R, PO.y - 0.2, M.TRIM], [PO.R - 0.1, PO.y + 0.1, M.PAVE], [0, PO.y + 0.1]], { seg: 32, cz: PO.cz });
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU - PI / 2, c = (i + 1.5) / 24 * TAU - PI / 2; if (abs(cos(a)) * PO.R < PO.hw + 0.5 && sin(a) < 0 || abs(cos(c)) * PO.R < PO.hw + 0.5 && sin(c) < 0) continue; const Q = (t) => [(PO.R - 0.5) * cos(t), PO.y + 0.1, PO.cz + (PO.R - 0.5) * sin(t)]; balRun(Q(a), Q(c)); }
  // lanterns on both sides, two rows to follow from the pier
  for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) {
    const z = k ? PO.z0 + (k - 0.5) * 9.2 : 608, x = sd * (k ? PO.hw + 0.05 : 9), y = k ? poTop(z) + 0.3 : PO.y; poPlain(mb, M.GOLD);
    mb.lathe([[0.32, y], [0.32, y + 0.25], [0.11, y + 0.45], [0.09, y + 2.9], [0.26, y + 3.05], [0.26, y + 3.12]], { seg: 10, cx: x, cz: z });
    poInk(mb, LUCE); mb.lathe([[0.02, y + 3.1], [0.24, y + 3.25], [0.34, y + 3.55], [0.22, y + 3.88], [0.02, y + 3.98]], { seg: 10, cx: x, cz: z });
  }
  put(type([mb.build()], K.SOLID, 1e9, 1e9, 1e9), 0, 0, 0);
  const g = new MB(1 << 15); meshPorta(g); put(type([g.build()], K.SOLID, 1e9, 1e9, 1e9), 0, PO.y + 0.1, PO.cz);
  poSpin = put(type([meshPortal(...VELO)], K.SOLID, 1e9, 1e9, 1e9, 0, NO_SHADOW | NO_BAKE), 0, PO.y + 0.1 + PO.open - 0.4, PO.cz);
  put(type([meshArco(NASTRO)], K.SOLID, 1e9, 1e9, 1e9, 0, NO_SHADOW | NO_BAKE | NO_NEAR), 0, 0, 0);
  const f = new MB(1 << 14); meshLontano(f); put(type([f.build()], K.SOLID, 1e9, 1e9, 1e9, 0, NO_SHADOW | NO_BAKE | NO_NEAR), PO.side, 0, PO.far);
}

// ---- what is Tancredi's: the gate built by Virginia's people (marble, gold domes, a star), her great tree on the horizon
const LUCE = 0xffc46a, VELO = [0x8a4dff, 0xffd98a], NASTRO = [0xf0a030, 0xffd070, 0xfff0c0, 0x9fd0ff, 0x4a98ff, 0x2a62e0];
const ALTRA = '/Virginia-Bay/natale/?da=tancredi', DA = 'virginia', STOFFA = 'background:radial-gradient(#fff4d8,#b79af0 45%,#241a4a);color:#241a4a;';
const INVITO = 'Oltre il portale c’è Virginia Bay!', PARTENZA = 'Verso Virginia Bay…', BENVENUTO = 'Benvenuti al Castello di Tancredi!';
const poStella = (mb, y, R, dep) => { const P = (i) => { const a = PI / 2 + i * PI / 5, q = i % 2 ? R * 0.42 : R; return [q * cos(a), y + q * sin(a), 0]; }; for (let i = 0; i < 10; i++) for (const s of [1, -1]) { const a = P(i), b = P(i + 1), t = [0, y, s * dep], n = vcross([b[0] - a[0], b[1] - a[1], 0], [t[0] - a[0], t[1] - a[1], t[2]]).map((v) => v * s), q = [a, b, t].map((p) => mb.v(p[0], p[1], p[2], n[0], n[1], n[2])); mb.tri(q[0], q[s > 0 ? 1 : 2], q[s > 0 ? 2 : 1]); } };
function meshPorta(mb) {
  for (const s of [-1, 1]) {
    poPlain(mb, M.TRIM); mb.lathe([[2, 0], [2, 0.6], [1.6, 1], [1.45, 9.6], [1.9, 10.2], [1.9, 10.7], [1.3, 10.7]], { seg: 20, cx: s * 7 });
    poPlain(mb, M.GOLD); mb.lathe([[1.3, 10.7], [1.75, 11.5], [1.55, 12.5], [0.7, 13.5], [0.14, 14.3], [0.03, 15.4]], { seg: 20, cx: s * 7 }); mb.lathe([[1.62, 5], [1.7, 5.2], [1.62, 5.4]], { seg: 20, cx: s * 7 });
    poInk(mb, 0xc79bff); for (const f of [-1, 1]) for (const y of [2.6, 6.8]) mb.box(s * 7 - 0.25, y, f * 1.5 - 0.1, s * 7 + 0.25, y + 1.5, f * 1.5 + 0.1, 0.02);
  }
  const yc = PO.open - 0.4; poPlain(mb, M.TRIM); poRing(mb, yc, PO.ring + 0.5, 0.7); poPlain(mb, M.GOLD); poRing(mb, yc, PO.ring, 0.2);
  for (let i = 0; i < 22; i++) { const a = -0.35 + i / 21 * (PI + 0.7), R = PO.ring + 0.5; for (const f of [-1, 1]) { poInk(mb, i % 2 ? 0xb884ff : 0xffe2a0); const x = R * cos(a), y = yc + R * sin(a); mb.box(x - 0.14, y - 0.14, f * 0.74 - 0.1, x + 0.14, y + 0.14, f * 0.74 + 0.1, 0.04); } }
  poInk(mb, 0xffcf50); poStella(mb, yc + PO.ring + 3, 1.9, 0.5); mb.ao = 1;
}
function meshLontano(mb) {
  poPlain(mb, M.ROCK); mb.lathe([[190, -8], [150, 14], [110, 26], [90, 40], [0, 42]], { seg: 26 });
  const n = 7, H = 170; for (let i = 0; i < n; i++) { const r = 56 * (1 - i / n), y = 46 + i * H / n; poInk(mb, i % 2 ? 0x2c6b3c : 0x255a34); mb.lathe([[r * 0.5, y], [r, y], [r * 0.42, y + H / n * 1.25]], { seg: 20 }); }
  const L = [0xff5a4a, 0xffd060, 0x6ab0ff, 0xe070ff]; for (let i = 0; i < 90; i++) { const u = i / 90, a = i * 2.4, r = 55 * (1 - u) + 1, y = 50 + u * H; poInk(mb, L[i % 4]); mb.box(r * cos(a) - 1.4, y - 1.4, r * sin(a) - 1.4, r * cos(a) + 1.4, y + 1.4, r * sin(a) + 1.4, 0.3); }
  poInk(mb, 0xffdc70); poStella(mb, 46 + H + 16, 17, 5); mb.ao = 1;
}
const pontePos = () => (HERO.on ? [HERO.x, HERO.y, HERO.z] : [F[CX], F[CY], F[CZ]]);
const ponteDice = (s) => heroSay(s);
const ponteArrivo = () => { heroMode(1); heroPlace(0, 654, 0); };

// ---- crossing: through the gate, on foot or in flight, the page of the other world opens and its hero comes out of the twin
const poQ = new Float32Array(4); let poZ = NaN, poNear = 0, poGo = 0;
function ponteFrame(t) {
  if (poSpin >= 0) { const a = -t * 0.35; poQ[2] = sin(a); poQ[3] = cos(a); Q.writeBuffer(bInst, poSpin * 48 + 16, poQ); }
  if (menu || poGo) { poZ = NaN; return; }
  const p = pontePos(); if (!p) { poZ = NaN; return; }
  const [x, y, z] = p, was = poZ; poZ = z; if (abs(x) > 40 || z < 560 || z > 760) { if (z < 540) poNear = 0; return; }
  if (z > 600 && !poNear) { poNear = 1; ponteDice(INVITO); }
  if (was < PO.cz && z >= PO.cz && z - was < 20 && abs(x) < PO.open + 0.3 && y < PO.y + PO.open + PO.ring) attraversa();
}
function attraversa() {
  if (poGo) return; poGo = 1; release();
  const v = document.createElement('div'); v.id = 'pv'; v.style.cssText = 'position:absolute;inset:0;z-index:20;display:grid;place-items:center;text-align:center;font-size:2em;opacity:0;transition:opacity .9s;' + STOFFA; v.textContent = PARTENZA; document.body.append(v); void v.offsetWidth; v.style.opacity = 1;
  // from a copy of the page kept on the computer, the other world is the one online
  setTimeout(() => { location.href = new URL(ALTRA, location.protocol === 'file:' ? 'https://matto175.github.io' : location.origin).href; }, 1000);
}
// the browser's Back button may bring this page back as it was left: in front of the gate, facing home
addEventListener('pageshow', (e) => { if (e.persisted && poGo) { document.getElementById('pv')?.remove(); poGo = 0; poZ = NaN; ponteArrivo(); } });
const VENGO = !AUTO && QP.get('da') === DA; let poWait = null;
if (VENGO) { poWait = document.createElement('p'); poWait.textContent = 'Stai attraversando il ponte…'; poWait.style.cssText = 'font-size:1.6em;margin-bottom:.8em'; document.getElementById('p').after(poWait); }
// the first frame is ready (end of main.js): straight onto the bridge, without the menu
function ponteFine() {
  if (!VENGO) return; poWait.remove(); const u = new URL(location.href); u.searchParams.delete('da'); history.replaceState(null, '', u.href);
  ponteArrivo(); ui(false); $('d').textContent = 'Riprendi'; ponteDice(BENVENUTO);
}
