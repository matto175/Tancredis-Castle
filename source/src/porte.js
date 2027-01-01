// The door to the world under the sea (the page mare/, in the Virginia-Bay repository, one for both games). While the hero swims a
// button asks to dive (or the key U); the menu has one too. Who comes back (?da=mare) starts on the south pier.
// porteFrame() runs every frame, porteFine() at the end of loading, both from main.js; poGo is the bridge's own "leaving" flag.
const MARE_URL = '/Virginia-Bay/mare/?chi=tancredi', DAL_MARE = !AUTO && QP.get('da') === 'mare';
const maB = document.createElement('button'); maB.id = 'mb'; maB.type = 'button'; maB.textContent = '🌊 Tuffati sott’acqua!'; maB.title = 'Tasto U';
maB.style.cssText = 'position:absolute;left:50%;bottom:7.5em;transform:translateX(-50%);z-index:3;display:none;padding:.8em 1.3em;font-size:1.15em;font-weight:bold;white-space:nowrap;cursor:pointer;touch-action:none;border-radius:.5em;background:linear-gradient(#1f7f8c,#0e3a48);color:#ffe2a0;box-shadow:inset 0 0 0 2px #d9963a;';
document.body.append(maB); let maOn = false;
const maVede = () => !menu && !poGo && HERO.on && !DRG.on && !!HERO.swim;
function porteFrame() { const v = maVede(); if (v !== maOn) { maOn = v; maB.style.display = v ? 'block' : 'none'; } }
function versoMare() {
  if (poGo) return; salva(); poGo = 1; release();
  const v = document.createElement('div'); v.id = 'pv'; v.style.cssText = 'position:absolute;inset:0;z-index:20;display:grid;place-items:center;text-align:center;font-size:2em;opacity:0;transition:opacity .9s;background:radial-gradient(#7fe3e6,#1480b0 50%,#06304f);color:#fff;';
  v.textContent = 'Giù, nel mare di Re Tenaglia…'; document.body.append(v); void v.offsetWidth; v.style.opacity = 1;
  setTimeout(() => { location.href = new URL(MARE_URL, location.protocol === 'file:' ? 'https://matto175.github.io' : location.origin).href; }, 1000);
}
maB.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); versoMare(); }); maB.onclick = versoMare;
addEventListener('keydown', (e) => { if (e.code === 'KeyU' && !e.repeat && !e.ctrlKey && !e.metaKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && maVede()) versoMare(); });
document.getElementById('pm').onclick = versoMare;
function porteFine() {
  if (!DAL_MARE) return; const u = new URL(location.href); u.searchParams.delete('da'); history.replaceState(null, '', u.href);
  DRG.on = 0; HERO.ride = 0; HERO.camD = 4.4; heroMode(1); heroPlace(0, 628, PI); HERO.camPitch = -0.1;
  ui(false); $('d').textContent = 'Riprendi'; ponteDice('Bentornato a riva!');
}
