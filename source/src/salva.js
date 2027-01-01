// The saved game: where the hero is (or the camera, in flight), Gattaglia (met, armour on, ridden), the shadows and
// Graffiombra beaten, the storm. Kept on this device in localStorage.tcPartita every few seconds, on opening the menu
// and on leaving the page; album, armour pieces, race record and time of day have keys of their own (album.js,
// tiger.js, corsa.js, layout.js). Not kept: the dragon in flight and a fight going on; he is back where he last stood.
// salvaInizio() puts it back at the end of loading (main.js), before ponteFine(): who comes over the bridge starts there.
const SALVA_KEY = 'tcPartita';
let salvaP = null, salvaOn = false, salvaKo = false;
const salvaNums = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && abs(v) <= 6000);
function salvaLeggi() {
  try { const p = JSON.parse(localStorage[SALVA_KEY]); if (p && p.v === 1 && salvaNums(p.eroe, 4)) return p; } catch {} return null;
}
function salva() {
  if (!salvaOn || poGo || (menu && !salvaP)) return; // nothing before the first time he plays
  const r = (v) => round(v * 100) / 100, H = HERO, G = GAT, p = { ...salvaP, v: 1 };
  if (H.on && H.ground && !DRG.on && FOES.daze < 0) { p.eroe = [H.x, H.y, H.z, H.yaw].map(r); p.vista = [H.camYaw, H.camPitch].map(r); p.groppa = H.ride ? 1 : 0; }
  if (H.on) delete p.volo; else p.volo = [F[CX], F[CY], F[CZ], F[YAW], F[PIT]].map(r);
  if (!p.eroe) return;
  p.gat = [G.x, G.z, G.yaw].map(r); p.incontro = G.met ? 1 : 0; p.armatura = G.arm || G.tf >= 0 ? 1 : 0;
  p.ombre = FOES.beaten; p.pantera = PAN.beaten; p.tempesta = EV.stormOn ? 1 : 0;
  try { localStorage[SALVA_KEY] = JSON.stringify(p); salvaKo = false; } catch { salvaKo = true; }
  if (!salvaKo) window.ptAuto?.(); // and into the named game being played (partite.js)
  salvaP = p; salvaMenu();
}
// saving on request (the 💾 button, the menu's Salva partita): the same as the automatic save, said out loud
function salvaOra() {
  salva(); if (salvaKo) { heroSay('Questo browser non permette di salvare'); return; }
  const n = $('svn'); if (n) { n.textContent = '💾 Partita salvata!'; n.className = 'on'; clearTimeout(salvaOra.t); salvaOra.t = setTimeout(() => { n.className = ''; }, 1800); }
  evSound('Z');
}
function salvaMenu() {
  $('sn').style.display = salvaP ? '' : 'none'; let g = '';
  try { const s = albumCreate(IMPRESE, localStorage).stato(); g = ` · ${s.gemme} ${s.gemme === 1 ? 'gemma' : 'gemme'} su ${s.imprese.length}`; } catch {}
  $('sv').textContent = salvaKo ? 'Questo browser non permette di salvare la partita' : salvaP ? 'Partita salvata' + g : '';
}
// back where he stood, on the same level (not on the roof above); false if there is no floor there any more
function salvaPosto([x, y, z, yaw]) {
  const f = heroFloor(x, z, y); if (f < -1e8 || abs(f - y) > 3) return false;
  heroPlace(x, z, yaw); HERO.y = f; return true;
}
function salvaInizio() {
  if (AUTO) return; const p = salvaP = salvaLeggi();
  if (p) {
    const there = salvaPosto(p.eroe), H = HERO, n = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
    if (there && salvaNums(p.vista, 2)) [H.camYaw, H.camPitch] = p.vista;
    if (p.incontro) {
      GAT.met = 1; if (salvaNums(p.gat, 3)) gatPlace(...p.gat);
      if (p.armatura && gatHave() === GAT_PIECES) GAT.arm = GAT.grow = 1;
      if (there && p.groppa) { gatPlace(H.x, H.z, H.yaw); GAT.y = H.y; H.ride = 1; H.camD = 6.5; }
    }
    FOES.beaten = n(p.ombre); PAN.beaten = n(p.pantera); EV.stormOn = p.tempesta ? 1 : 0; foesHud(); gatHud();
    if (salvaNums(p.volo, 5)) { heroMode(0); [F[CX], F[CY], F[CZ], F[YAW], F[PIT]] = p.volo; F[RESET] = 1; }
    $('d').textContent = 'Continua';
  }
  // from the start again, on the south avenue; album, armour and records stay
  $('sn').onclick = () => {
    DRG.on = 0; HERO.ride = 0; HERO.camD = 4.4; heroMode(1); heroPlace(HERO_START[0], HERO_START[2], HERO_START[3]); HERO.camPitch = -0.1;
    gatPlace(...GAT_HOME); $('d').click();
  };
  $('svb').onclick = () => { salvaOra(); salvaMenu(); }; $('usv').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); salvaOra(); });
  salvaOn = true; salvaMenu(); setInterval(() => { if (!menu && !document.hidden) salva(); }, 3000);
  addEventListener('pagehide', salva); document.addEventListener('visibilitychange', () => { if (document.hidden) salva(); });
  // ask the browser not to clear it when space runs short (Firefox would show a question)
  $('d').addEventListener('click', () => { if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => 0); }, { once: true });
}
