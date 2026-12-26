// Talking with the characters: near one of them a button appears ("Parla con Sofia", key E); a panel then shows what they
// say and up to four things to answer, with the keys 1-4, a click or a tap. The words are in dialoghi.js.
// The first part is the same in both worlds (twin: matto175/Virginia-Bay, natale/source/src/parla.js); the second, from PW on, is
// this world's: who can be talked to, and how they stand still and turn meanwhile.
const CHI = []; // characters that stand in one place, noted by city.js while it puts them there: { k, x, z, r }
const TK = { on: false, who: null, D: null, near: null, opts: [], used: new Map(), visti: new Set(), scan: 0, t: 0, act: 0, actT: 0, end: 0, view: 0, last: '', fai: null }; // view: 0-1, the camera looks lower, so that the panel does not cover them
const pEl = (tag, id, text) => { const e = document.createElement(tag); if (id) e.id = id; if (text !== undefined) e.textContent = text; return e; };
const pStyle = pEl('style'), pBtn = pEl('button', 'pb'), pBox = pEl('section', 'pa'), pName = pEl('h3'), pText = pEl('p'), pOpts = pEl('div', 'po2'), pClose = pEl('button', 'px', '✕'), pVoice = pEl('button', 'pv2', '🔊'), pForm = pEl('form', 'pf'), pIn = pEl('input'), pSend = pEl('button', '', 'Dillo');
pStyle.textContent = `
#pb { position: absolute; left: 50%; bottom: 4.6em; z-index: 2; display: none; transform: translateX(-50%); padding: .6em 1.1em; border-radius: 1.6em; background: var(--pk); color: var(--pt); font-size: 1.25em; white-space: nowrap; box-shadow: 0 0 0 3px #fff8e6, 0 .2em 1em #000a; }
#pb b { margin-left: .5em; padding: 0 .45em; border-radius: .2em; background: #fff0c4; color: #14171c; } @media (pointer: coarse) { #pb b, #po2 b { display: none; } }
.g #pb.on { display: block; } #pb:hover, #pa button:hover { filter: brightness(1.12); }
#pa { position: absolute; left: 50%; bottom: 1em; z-index: 3; display: none; box-sizing: border-box; width: min(44em, 94%); max-height: 62%; overflow: auto; transform: translateX(-50%); padding: .9em 1.2em 1em; border-radius: 1em; background: #fffaf0f5; color: #1c2440; box-shadow: 0 0 0 3px var(--pk), 0 .4em 1.6em #000a; }
.g #pa.on { display: block; } #pa h3 { margin: 0 5em .15em 0; font-size: 1.1em; color: var(--pk); } #pa p { min-height: 2.6em; margin: 0 0 .5em; font-size: 1.35em; line-height: 1.3; font-weight: 600; }
#po2 { display: grid; grid-template-columns: 1fr 1fr; gap: .5em; } #po2 button { padding: .6em .8em; border-radius: .7em; background: var(--pk); color: var(--pt); font-size: 1.08em; line-height: 1.2; text-align: left; } #po2 b { margin-right: .5em; opacity: .75; } #po2 .via { background: #e4dccb; color: #1c2440; }
#px, #pv2 { position: absolute; top: .5em; right: .6em; width: 2.1em; height: 2.1em; border-radius: 50%; background: #e4dccb; color: #1c2440; } #pv2 { right: 3.1em; } #pv2.off { opacity: .4; }
#pf { display: flex; gap: .5em; margin: .6em 0 0; } #pf input { flex: 1; min-width: 0; padding: .45em .7em; border: 2px solid var(--pk); border-radius: .7em; background: #fff; color: #1c2440; font: inherit; user-select: text; } #pf button { padding: .4em 1em; border-radius: .7em; background: var(--pk); color: var(--pt); }
@media (max-height: 520px) { #pa { padding: .6em .9em .7em; max-height: 74%; } #pa p { font-size: 1.15em; min-height: 0; } #po2 button { padding: .45em .7em; } #pb { bottom: 3.8em; } }`;
pBox.setAttribute('role', 'dialog'); pBox.setAttribute('aria-label', 'Chiacchierata'); pText.setAttribute('role', 'status'); pClose.setAttribute('aria-label', 'Saluta e chiudi'); pVoice.setAttribute('aria-label', 'Leggi ad alta voce'); pClose.type = pVoice.type = 'button';
pIn.maxLength = 60; pIn.placeholder = 'Oppure scrivi tu…'; pIn.setAttribute('aria-label', 'Scrivi che cosa vuoi dire'); pIn.autocomplete = 'off'; pForm.append(pIn, pSend);
pBox.append(pName, pText, pOpts, pForm, pVoice, pClose); document.head.append(pStyle); document.body.append(pBtn, pBox);
const pPick = (a) => (Array.isArray(a) ? a[(Math.random() * a.length) | 0] : typeof a === 'function' ? pPick(a()) : a);
const pNorm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');

function parlaDice(s) { pText.textContent = s; if (PW.voce()) PW.leggi(s); }
// the choices: what follows from the last answer, or three topics not touched yet; always a way to say goodbye
function parlaScelte(poi) {
  const D = TK.D; let L;
  if (poi) L = poi.map(([d, r, gesto]) => ({ d, r, gesto }));
  else { let U = TK.used.get(D.nome); if (!U) TK.used.set(D.nome, U = new Set()); L = D.temi.filter((t) => !U.has(t.id)); if (!L.length) { const last = TK.last; U.clear(); L = D.temi.filter((t) => t.id !== last); } L = L.slice(0, 3); }
  TK.opts = L; pOpts.textContent = ''; [...L, null].forEach((o, i) => { const b = pEl('button'); b.type = 'button'; b.append(pEl('b', '', i + 1), o ? o.d : 'Ciao, a presto!'); if (!o) b.className = 'via'; b.onclick = () => { b.blur(); parlaRisponde(i); }; pOpts.append(b); });
}
function parlaSu(o) { // she has said o: the answer
  if (o.id) { TK.used.get(TK.D.nome)?.add(o.id); TK.last = o.id; } parlaDice(pPick(o.r)); TK.act = o.gesto || 0; TK.actT = 2.6; if (o.gesto) PW.gesto?.(o.gesto);
  if (o.fai) { TK.fai = o.fai; TK.end = 2; pOpts.textContent = ''; TK.opts = []; return; } parlaScelte(o.poi);
}
function parlaRisponde(i) { if (!TK.on || TK.end > 0) return; if (i === TK.opts.length) { parlaDice(pPick(TK.D.addio)); PW.saluta?.(); TK.opts = []; pOpts.textContent = ''; TK.end = 1.8; } else if (TK.opts[i]) parlaSu(TK.opts[i]); }
// words typed by hand are only compared, here in the page, with the words the character knows
function parlaScritto(s) {
  s = pNorm(s).trim(); if (!s || !TK.on || TK.end > 0) return; const serio = PAROLE.slice(0, 3).find(([k]) => k.test(s)), o = !serio && TK.D.temi.find((t) => t.k && t.k.test(s)); if (o) { parlaSu(o); return; }
  const g = serio || PAROLE.find(([k]) => k.test(s)); parlaDice(pPick(g ? g[1] : NON_SO)); parlaScelte();
}
function parlaApri(c) {
  if (!c || TK.on) return; PW.fermo?.(); TK.on = true; TK.who = c; TK.t = 0; TK.act = 0; TK.end = 0; TK.fai = null; TK.D = PW.dialogo(c); PW.apre?.(c);
  pName.textContent = TK.D.nome; pForm.style.display = PW.scrive && !TK.D.bestie ? '' : 'none'; pVoice.style.display = PW.haVoce() ? '' : 'none'; pVoice.className = PW.voce() ? '' : 'off'; pBtn.className = ''; pBox.className = 'on'; document.documentElement.classList.add('parla'); parlaDice(pPick(TK.D.apre)); TK.visti.add(TK.D.nome); parlaScelte();
}
function parlaChiudi() { if (!TK.on) return; const f = TK.fai; TK.on = false; TK.who = null; TK.fai = null; TK.near = null; TK.scan = 0.6; pIn.value = ''; pIn.blur(); pBox.className = ''; document.documentElement.classList.remove('parla'); PW.zitto(); return f; }
// every frame
function parlaTick(dt) {
  TK.view += ((TK.on ? 1 : 0) - TK.view) * (1 - Math.exp(-dt * 4));
  if (!PW.libero()) { parlaChiudi(); if (TK.near) { TK.near = null; pBtn.className = ''; } return; }
  if (TK.on) {
    TK.t += dt; TK.actT -= dt; if (TK.end > 0 && (TK.end -= dt) <= 0) { const f = parlaChiudi(); if (f) f(); return; }
    if (PW.lontano(TK.who)) { parlaChiudi(); return; } PW.guarda(dt, TK.who); return;
  }
  if ((TK.scan -= dt) > 0) return; TK.scan = 0.15; const c = PW.vicino(), was = TK.near; TK.near = c;
  if ((c && c.id) !== (was && was.id)) { pBtn.className = c ? 'on' : ''; if (c) { pBtn.textContent = '💬 ' + c.invito; pBtn.append(pEl('b', '', 'E')); } }
}
pBtn.onclick = () => { pBtn.blur(); parlaApri(TK.near); }; pClose.onclick = () => { pClose.blur(); parlaChiudi(); };
pVoice.onclick = () => { pVoice.blur(); const v = !PW.voce(); PW.voce(v); pVoice.className = v ? '' : 'off'; if (v) PW.leggi(pText.textContent); else PW.zitto(); };
pForm.onsubmit = (e) => { e.preventDefault(); const s = pIn.value; pIn.value = ''; parlaScritto(s); };
// before the game's own keys: while they talk, 1-4 answer and Esc closes
addEventListener('keydown', (e) => {
  if (!document.body.classList.contains('g') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!TK.on) { if (e.code === 'KeyE' && !e.repeat && TK.near && !/^(INPUT|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); parlaApri(TK.near); } return; }
  if (e.target === pIn) { if (e.code === 'Escape') pIn.blur(); e.stopImmediatePropagation(); return; }
  const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n) { e.stopImmediatePropagation(); if (!e.repeat) parlaRisponde(n[1] - 1); } else if (e.code === 'Escape') { e.stopImmediatePropagation(); parlaChiudi(); } else if (/^(KeyE|Digit\d)$/.test(e.code)) e.stopImmediatePropagation();
}, true);

// ---- this world: Tancredi's Castle
pStyle.textContent += ':root { --pk: #8a4f16; --pt: #fff6e2; } #pb { bottom: 1.6em; } .parla #u { display: none !important; }';
CHI.push({ k: 'rocca', x: ROCCA[0], z: -1500, r: 14, n: 0 }, { k: 'serpi', x: SERPI[0], z: -880, r: 14, n: 0 }); // the voices behind the two gates, where the map's stars arrive
const INVITI = { gattaglia: 'Parla con Gattaglia', drago: 'Parla con il drago', pan: 'Parla con Graffiombra', rocca: 'Bussa alla Rocca', serpi: 'Bussa alla Fortezza', girotondo: 'Parla con ', rincorsa: 'Parla con ' };
let pVoce; try { pVoce = localStorage.tcParla !== '0'; } catch { pVoce = true; }
const pItalian = () => { try { return speechSynthesis.getVoices().find((v) => v.localService && /^it/i.test(v.lang)); } catch { return null; } }; pItalian();
const parlaDove = (c) => (c.k === 'gattaglia' ? [GAT.x, GAT.z] : c.k === 'pan' ? [PAN.x, PAN.z] : c.k === 'drago' ? [HERO.x, HERO.z] : [c.x, c.z]);
const PW = {
  scrive: false, // Tancredi is six: phrases to touch, read aloud
  libero: () => HERO.on && !menu && !poGo && !FOES.on && FOES.daze < 0 && $('album')?.hidden !== false && ($('mapPanel')?.hidden ?? true) && !(corsaUi && (corsaUi.conto || !corsaUi.hud.hidden)) && (PAN.st < 3 || PAN.st > 4 || TK.who?.k === 'pan'),
  vicino() {
    const mk = (k, o = {}) => ({ id: k, k, r: 0, invito: INVITI[k], ...o }); if (DRG.on) return mk('drago');
    if ((PAN.st === 1 || PAN.st === 2) && hypot(PAN.x - HERO.x, PAN.z - HERO.z) < 16) return mk('pan');
    let best = null, b = 3.2; for (const c of CHI) { const d = max(0, hypot(c.x - HERO.x, c.z - HERO.z) - c.r); if (d < b) { b = d; best = c; } }
    if (best) return mk(best.k, { ...best, id: best.k + best.n, invito: INVITI[best.k] + (/^(giro|rinc)/.test(best.k) ? SQUADRE[best.n % SQUADRE.length] : '') });
    return GAT.met && HERO.sp < 0.05 && hypot(GAT.x - HERO.x, GAT.z - HERO.z) < 3.6 ? mk('gattaglia') : null; // she is always about: only while he stands still
  },
  lontano(c) { if (c.k === 'drago') return !DRG.on; if (c.k === 'pan' && (!PAN.st || PAN.st === 5)) return true; if (DRG.on) return true; const [x, z] = parlaDove(c); return hypot(x - HERO.x, z - HERO.z) - c.r > (c.k === 'pan' ? 20 : c.k === 'gattaglia' ? 7 : 5.5); },
  dialogo: (c) => DIALOGHI[c.k](c),
  fermo() { if (!DRG.on) release(); },
  apre(c) { const [x, z] = parlaDove(c), a = atan2(x - HERO.x, -(z - HERO.z)); TK.yaw = a; TK.cam = c.k === 'drago' || c.r > 10 || HERO.ride ? null : a + (angd(a, HERO.camYaw) < 0 ? 0.6 : -0.6); if (c.k === 'gattaglia') { evSound('Y'); GAT.idle = 0; } },
  gesto(g) { if (g === 1) { evSound('Y'); if (!HERO.ride) GAT.standT = 2.2; } else if (g === 2) { if (!HERO.ride) { GAT.play = 2; GAT.playT = 2.2; } } else if (g === 3 && DRG.on) HERO.swingQ = 1; },
  guarda(dt, c) {
    if (c.k === 'drago' || c.r > 10 || HERO.ride) return; const [x, z] = parlaDove(c), a = atan2(x - HERO.x, -(z - HERO.z)); if (HERO.sp < 0.05) HERO.yaw += angd(a, HERO.yaw) * (1 - exp(-dt * 7)); if (drag || lId >= 0) TK.cam = null;
    if (TK.cam !== null && TK.t < 2.5 && HERO.sp < 0.05) { const e = 1 - exp(-dt * 3); HERO.camYaw += angd(TK.cam, HERO.camYaw) * e; HERO.camPitch += (-0.12 - HERO.camPitch) * e; }
  },
  haVoce: () => !!pItalian(), voce(v) { if (v !== undefined) { pVoce = v; try { localStorage.tcParla = v ? '1' : '0'; } catch {} } let muted = false; try { muted = localStorage.atlantisMute === '1'; } catch {} return pVoce && !muted; },
  leggi(s) { try { const v = pItalian(); if (!v || AUTO) return; const u = new SpeechSynthesisUtterance(s.replace(/[()]/g, '').replace(/s{3,}/gi, 'ss')); u.voice = v; u.lang = v.lang; u.rate = 0.95; u.pitch = { gattaglia: 1.3, drago: 0.5, pan: 0.7, serpi: 0.6, rocca: 1.1 }[TK.who?.k] || 1.35; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} }, zitto() { try { speechSynthesis.cancel(); } catch {} },
};
