// Help for a young player: big arrow buttons on screen (DPAD, added to the stick in main.js), a guide at the top that
// says in one short line what to do next and points at it (the arrow turns with the camera, a gold marker bounces
// over the place when it is in view; "Via!" starts the quests that need a button), and two gentle games:
// - Sfida d'allenamento: five practice shadows, one blow each, nobody loses hearts ("Pum! Hai vinto tu!");
// - Nascondino: Graffiombra hides somewhere near, three rounds; the guide says acqua, fuochino, fuoco.
// guidaTick() runs each frame as the hero (main.js); games won are kept in localStorage tcGiochi.
const GIOCO = { kind: '', n: 0, round: 0, spot: null, wait: 0, b0: 0, hint: '' };
let GWON = { sfida: 0, nascondino: 0 };
try { GWON = Object.assign(GWON, JSON.parse(localStorage.tcGiochi || '{}')); } catch {}
const gSave = () => { try { localStorage.tcGiochi = JSON.stringify(GWON); } catch {} };

const gEl = (tag, id, html, css) => { const e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; if (css) e.style.cssText = css; return e; };
const gStyle = gEl('style', '', `
#dpad { --s:min(30vmin,220px); position:fixed; left:1.2em; bottom:1.2em; width:var(--s); height:var(--s); display:none; z-index:6; border-radius:50%;
  background:radial-gradient(circle,#14171c55 0 55%,#14171ccc 56%); border:3px solid #d9963a; box-shadow:0 4px 14px #0008, inset 0 0 0 6px #d9963a33;
  touch-action:none; user-select:none; -webkit-user-select:none; cursor:grab }
.g #dpad.on { display:block }
#dpad i { position:absolute; color:#ffcf7a; font:900 calc(var(--s) * .11)/1 system-ui; font-style:normal; pointer-events:none; opacity:.85 }
#dpad .iu { left:50%; top:5%; transform:translateX(-50%) } #dpad .id { left:50%; bottom:5%; transform:translateX(-50%) }
#dpad .il { top:50%; left:6%; transform:translateY(-50%) } #dpad .ir { top:50%; right:6%; transform:translateY(-50%) }
#dpad b { position:absolute; left:50%; top:50%; width:40%; height:40%; margin:-20% 0 0 -20%; border-radius:50%; pointer-events:none;
  background:radial-gradient(circle at 35% 30%,#ffe9b0,#e39a35 60%,#8a5a1c); box-shadow:0 4px 10px #000a; transform:translate(calc(var(--x,0) * 75%), calc(var(--y,0) * 75%)) }
#guida { position:fixed; left:50%; top:.7em; transform:translateX(-50%); display:none; align-items:center; gap:.7em; z-index:6;
  max-width:min(70vw,760px); padding:.45em .9em .45em .5em; border-radius:1.4em; background:#14171ce0; border:2px solid #d9963a;
  color:#fff3da; font:700 clamp(15px,2.3vmin,22px)/1.25 system-ui; box-shadow:0 4px 18px #0008 }
.g #guida.on { display:flex } .m #guida, .m #dpad, .m #gmark { display:none !important }
#guida .ar { flex:none; width:2.2em; height:2.2em; border-radius:50%; display:grid; place-items:center; background:radial-gradient(#ffd77a,#c27a22);
  color:#14171c; font:900 1.5em/1 system-ui; transition:transform .15s linear; box-shadow:0 0 12px #ffc35c }
#guida .ar.no { visibility:hidden; width:0; margin-right:-.7em }
#guida .tx small { display:block; color:#ffcf7a; font-size:.78em }
#guida button { flex:none; font:900 1em system-ui; color:#14171c; background:linear-gradient(#ffe08f,#e39a35); border:0; border-radius:1em;
  padding:.45em .9em; cursor:pointer; box-shadow:0 3px 0 #7a5220 }
#guida button[hidden] { display:none }
#gmark { position:fixed; left:0; top:0; display:none; z-index:5; pointer-events:none; font:900 46px/1 system-ui; color:#ffd77a;
  text-shadow:0 0 10px #ffb43c,0 0 22px #ff9c1a,0 2px 0 #7a4a10; animation:gbob .8s ease-in-out infinite alternate }
#gmark.on { display:block }
@keyframes gbob { from { margin-top:-6px } to { margin-top:8px } }
.gstar { position:fixed; z-index:30; pointer-events:none; font-size:34px; animation:gfly 1.6s ease-out forwards }
@keyframes gfly { from { transform:translate(0,0) scale(.3) rotate(0); opacity:1 } to { transform:translate(var(--dx),var(--dy)) scale(1.2) rotate(300deg); opacity:0 } }
`);
document.head.append(gStyle);
const dpad = gEl('div', 'dpad', '<i class=iu>▲</i><i class=id>▼</i><i class=il>◀</i><i class=ir>▶</i><b></b>');
dpad.setAttribute('aria-label', 'Comando per muoversi');
const guida = gEl('div', 'guida', '<span class=ar>⬆</span><span class=tx></span><button hidden>Via!</button>');
const gmark = gEl('div', 'gmark', '⬇');
document.body.append(dpad, guida, gmark);
// the round stick: held with the mouse or a finger, any direction (diagonals too); pushed to the edge he runs
{
  let pid = -1;
  const move = (e) => {
    const r = dpad.getBoundingClientRect(), R = r.width * 0.36;
    let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const m = hypot(x, y); if (m > 1) { x /= m; y /= m; }
    if (m < 0.12) x = y = 0;
    DPAD[0] = x; DPAD[1] = y; dpad.style.setProperty('--x', x); dpad.style.setProperty('--y', y);
  };
  const end = () => { pid = -1; DPAD[0] = DPAD[1] = 0; dpad.style.setProperty('--x', 0); dpad.style.setProperty('--y', 0); };
  dpad.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pid = e.pointerId; dpad.setPointerCapture?.(pid); move(e); });
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { e.preventDefault(); move(e); } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(n, (e) => { if (e.pointerId === pid) end(); });
  dpad.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  dpad.addEventListener('contextmenu', (e) => e.preventDefault());
}
const gArrow = guida.querySelector('.ar'), gText = guida.querySelector('.tx'), gGo = guida.querySelector('button');
let gAct = null;
gGo.onclick = (e) => { e.stopPropagation(); gAct?.(); gGo.blur(); };

// confetti of stars, and the save toast when there is one (salva.js)
function gParty() {
  for (let i = 0; i < 26; i++) {
    const s = gEl('span', '', ['⭐', '✨', '🌟'][i % 3]); s.className = 'gstar';
    const a = Math.random() * TAU, d = 120 + Math.random() * 260;
    s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.4 + 'px'; s.style.setProperty('--dx', cos(a) * d + 'px'); s.style.setProperty('--dy', sin(a) * d + 'px');
    document.body.append(s); setTimeout(() => s.remove(), 1700);
  }
  evSound('Z'); MAGIC_T = 2.5;
  if (typeof salvaOra === 'function') setTimeout(salvaOra, 2200);
}

// --- the practice fight
function sfidaStart() {
  if (!HERO.on) heroMode(1);
  if (GIOCO.kind === 'nascondino') nascondinoStop();
  GIOCO.kind = 'sfida'; GIOCO.n = 0; GIOCO.b0 = FOES.beaten; FOES.soft = 1;
  foesOn(1, 2); heroSay('Sfida d\'allenamento! Un colpo di spada per ogni ombra, e nessuno si fa male');
}
function sfidaStop(won) {
  FOES.soft = 0; foesOn(0); GIOCO.kind = '';
  if (won) { GWON.sfida++; gSave(); heroSay('Pum pum, ho vinto io! Bravissimo, la sfida è tua!'); gParty(); }
}
const SFIDA_N = 5;
const SFIDA_FRASI = ['Pum! Hai vinto tu!', 'Ahi ahi, mi arrendo!', 'Pum pum, basta così!', 'Che colpo! Torno nel fumo!', 'Uffa, sei troppo bravo!'];

// --- hide and seek with Graffiombra
function nascondinoStart() {
  if (!HERO.on) heroMode(1);
  if (GIOCO.kind === 'sfida') sfidaStop(false);
  GIOCO.kind = 'nascondino'; GIOCO.round = 0; GIOCO.wait = 0;
  heroSay('Graffiombra: giochiamo a nascondino! Conto fino a tre e mi nascondo... trovami!');
  gHide();
}
function nascondinoStop() { if (PAN.st === 6) { PAN.st = 0; panHud(); } GIOCO.kind = ''; GIOCO.spot = null; }
function gHide() {
  const H = HERO;
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * TAU, d = 22 + Math.random() * 22 + GIOCO.round * 6, x = H.x + sin(a) * d, z = H.z - cos(a) * d;
    if (FOE_NO(x, z)) continue;
    const y = heroFloor(x, z, H.y + 3); if (y < -1e8 || abs(y - H.y) > 3) continue;
    Object.assign(PAN, { st: 6, x, y, z, yaw: a + PI * (0.5 + Math.random()), sp: 0, ph: 0, ground: 1, hit: 0, t: 0 });
    GIOCO.spot = [x, z]; panHud(); return;
  }
  GIOCO.spot = null; // nowhere found: try again in a moment
}
function nascondinoStep(dt) {
  if (GIOCO.wait > 0) { GIOCO.wait -= dt; if (GIOCO.wait <= 0) gHide(); return; }
  if (!GIOCO.spot) { gHide(); return; }
  const d = hypot(HERO.x - PAN.x, HERO.z - PAN.z);
  GIOCO.hint = d > 40 ? 'Acqua... è lontana' : d > 22 ? 'Fuochino!' : d > 10 ? 'Fuoco!' : 'Fuochissimo! È qui vicino!';
  if (d < 4.5) {
    GIOCO.round++; PAN.st = 5; PAN.t = 0; evSound('J'); MAGIC_T = max(MAGIC_T, 1);
    if (GIOCO.round >= 3) {
      GIOCO.kind = ''; GIOCO.spot = null; GWON.nascondino++; gSave();
      heroSay('Graffiombra: mi hai trovata tre volte! Sei il re del nascondino!'); gParty();
    } else {
      heroSay(GIOCO.round === 1 ? 'Graffiombra: mi hai trovata! Adesso mi nascondo meglio...' : 'Graffiombra: ancora tu? Ultima volta, poi vinci!');
      GIOCO.spot = null; GIOCO.wait = 3.5;
    }
  }
}

// --- what to do next: the first open quest of the album, as a place to reach or a button to press
const gNear = () => { let b = null, bd = 1e9; for (const f of FOES.list) if (f.st >= 1 && f.st <= 3) { const d = hypot(f.x - HERO.x, f.z - HERO.z); if (d < bd) { bd = d; b = f; } } return b; };
function gGoal() {
  if (GIOCO.kind === 'sfida') { const f = gNear(); return { t: `Sfida: ${GIOCO.n} su ${SFIDA_N}`, s: 'Vai dall\'ombra e colpisci con la spada ⚔️', p: f && [f.x, f.z] }; }
  if (GIOCO.kind === 'nascondino') return { t: `Nascondino: trova Graffiombra (${GIOCO.round + 1} di 3)`, s: GIOCO.wait > 0 ? 'Shhh... si sta nascondendo' : GIOCO.hint, p: GIOCO.wait > 0 ? null : GIOCO.spot };
  const st = typeof albumStato === 'function' ? albumStato() : null;
  const q = st?.imprese.find((q) => q.stato === 'aperta');
  if (!q) return { t: 'Tutte le imprese fatte, campione!', s: 'Gioca ancora: sfida o nascondino', go: ['Sfida', sfidaStart] };
  const pr = q.totale > 1 ? ` (${q.progresso} su ${q.totale})` : '';
  switch (q.id) {
    case 'ombre': return { t: 'Fai svanire le ombre' + pr, s: FOES.on ? 'Colpiscile con la spada ⚔️' : 'Premi Via! e poi colpisci', p: FOES.on && gNear() && [gNear().x, gNear().z], go: FOES.on ? null : ['Via!', () => foesOn(1)] };
    case 'gattaglia': return HERO.ride ? { t: 'Corri in groppa a Gattaglia' + pr, s: 'Usa le frecce per correre' } : { t: 'Vai da Gattaglia e salile in groppa', s: 'Quando sei vicino premi 🐯', p: [GAT.x, GAT.z], go: gatNear() ? ['In groppa!', () => gatRide()] : null };
    case 'armatura': { const i = [0, 1, 2, 3].find((i) => !(gatGot >> i & 1)) ?? 0, p = PIECES[i]; return { t: 'Trova l\'armatura di Gattaglia' + pr, s: inJungle(HERO.x, HERO.z) ? 'Sali sul tempio: brilla d\'oro!' : 'È nel tempio della Giungla di Smeraldo', p: [TEMPLE[0] + p[0], TEMPLE[1] + p[1]], far: [-450, -20] }; }
    case 'graffiombra': return PAN.st >= 1 && PAN.st <= 4 ? { t: 'Graffiombra è qui!', s: 'Colpiscila con la spada e scapperà', p: [PAN.x, PAN.z] } : { t: 'Scaccia Graffiombra dalla giungla', s: inJungle(HERO.x, HERO.z) ? 'Cammina tra le felci: ti troverà lei' : 'Vai nella Giungla di Smeraldo', p: inJungle(HERO.x, HERO.z) ? null : [JUNGLE[0] + 60, JUNGLE[1]], far: [-450, -20] };
    case 'drago': return { t: 'Vola sul drago del castello', s: 'Premi Via! e resta in groppa', go: DRG.on ? null : ['Via!', () => evKey('G')] };
    case 'nave': return { t: 'Guarda la flotta del re' + pr, s: 'Premi Via! e guarda le navi', go: EV.warW > 0.5 ? null : ['Via!', () => evKey('V')] };
    case 'tempesta': return { t: 'Resisti alla tempesta' + pr, s: 'Premi Via! e resta all\'aperto', go: EV.storm > 0.5 ? null : ['Via!', () => evKey('T')] };
    case 'vipero': return { t: 'Sfida finale a Lord Vipero' + pr, s: heroPower(F[TIME]) > 0.5 ? 'Trasformato! Colpisci le ombre' : 'Alza la spada ⚡ e colpisci le ombre', go: [heroPower(F[TIME]) > 0.5 ? 'Ombre!' : '⚡ Spada', () => { if (heroPower(F[TIME]) < 0.5) $('up')?.click(); if (!FOES.on) foesOn(1); }] };
  }
  return { t: q.titolo, s: q.obiettivo };
}

// far targets: through the west gate first when the jungle is the goal and the hero is still in the city
let gT = 0, gGoalNow = null;
function guidaStep(dt, t) {
  const on = HERO.on && (!DRG.on || DRG.cat);
  dpad.classList.toggle('on', HERO.on);
  guida.classList.toggle('on', on);
  if (!on) { gmark.classList.remove('on'); return; }
  // a victory's magic: gold light round the hero and bursts of sparks from the sword
  if (MAGIC_T > 0) { MAGIC_T -= dt; if ((MAGIC_T * 4 | 0) !== ((MAGIC_T + dt) * 4 | 0)) HERO.sparkT = 0; }
  if (GIOCO.kind === 'nascondino') nascondinoStep(dt);
  if (GIOCO.kind === 'sfida') {
    GIOCO.n = FOES.beaten - GIOCO.b0;
    if (GIOCO.n >= SFIDA_N) sfidaStop(true);
    else if (!FOES.on) { GIOCO.kind = ''; FOES.soft = 0; }
  }
  if ((gT -= dt) <= 0) {
    gT = 0.25; const g = gGoalNow = gGoal();
    gText.innerHTML = g.t + (g.s ? '<small>' + g.s + '</small>' : '');
    gGo.hidden = !g.go; if (g.go) { gGo.textContent = g.go[0]; gAct = g.go[1]; } else gAct = null;
  }
  const g = gGoalNow; let p = g?.p;
  if (p && g.far && !inJungle(HERO.x, HERO.z) && HERO.x > -440) p = g.far;
  gArrow.classList.toggle('no', !p);
  if (!p) { gmark.classList.remove('on'); return; }
  const dx = p[0] - HERO.x, dz = p[1] - HERO.z, rel = atan2(dx, -dz) - F[YAW];
  gArrow.style.transform = `rotate(${rel}rad)`;
  // the marker over the place, when in front of the camera
  const yaw = F[YAW], pit = F[PIT], cp = cos(pit), fx = cp * sin(yaw), fy = sin(pit), fz = -cp * cos(yaw), rx = cos(yaw), rz = sin(yaw);
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const gy = heroFloor(p[0], p[1], HERO.y + 20), vx = p[0] - F[CX], vy = (gy > -1e8 ? gy : HERO.y) + 2.3 - F[CY], vz = p[1] - F[CZ];
  const zc = vx * fx + vy * fy + vz * fz, W = innerWidth, Hh = innerHeight;
  if (zc < 1 || hypot(dx, dz) < 2.5) { gmark.classList.remove('on'); return; }
  const sx = (vx * rx + vz * rz) / (zc * TANH * W / Hh), sy = (vx * ux + vy * uy + vz * uz) / (zc * TANH);
  if (abs(sx) > 1.05 || abs(sy) > 1.05) { gmark.classList.remove('on'); return; }
  gmark.classList.add('on'); gmark.style.transform = `translate(${(sx * 0.5 + 0.5) * W - 16}px, ${(0.5 - sy * 0.5) * Hh - 50}px)`;
}

window.guidaTick = guidaStep; // called by main.js only once this file has run
// the menu: two more buttons in the events row
{
  const row = $('e');
  if (row) for (const [n, f] of [['Sfida', sfidaStart], ['Nascondino', nascondinoStart]]) { const b = gEl('button', '', n); b.onclick = () => { f(); $('d').click(); }; row.append(b); }
}
