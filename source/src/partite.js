// Games with a name (the same words as Virginia Bay's): the menu's "Le mie partite" opens a panel to save the game
// under a name (one is proposed), start a new one, pick which to play again or delete one. A named game is a copy of
// all the game's keys in localStorage (the automatic save, album, armour pieces, race record, games won, talks), kept
// together in tcPartite, at most 8. The game being played always has a name (tcPartitaNome) and the automatic save
// (salva.js, every few seconds) copies it into its place too. Saving under a new name goes on with that one, the
// previous one stays as it was. Playing one, or a new one, writes its keys back and reloads the page, with the
// automatic save turned off first so that leaving does not write over them. The game from before the names becomes
// "Partita 1".
const PT_KEY = 'tcPartite', PT_KEYS = ['tcPartita', 'tcAlbum', 'tcPezzi', 'tcCorsa', 'tcGiochi', 'tcParla', 'tcMare'], PT_MAX = 8;
const PT_CUR = 'tcPartitaNome';
const ptLeggi = () => { try { const l = JSON.parse(localStorage[PT_KEY] || '[]'); return Array.isArray(l) ? l.filter((p) => p && typeof p.nome === 'string' && p.dati) : []; } catch { return []; } };
const ptScrivi = (l) => { try { localStorage[PT_KEY] = JSON.stringify(l); return true; } catch { return false; } };
const ptGemme = (dati) => { try { const st = { getItem: (k) => dati[k] ?? null, setItem() {} }; return albumCreate(IMPRESE, st).stato().gemme; } catch { return 0; } };
const ptEsc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ptBox = document.createElement('div');
ptBox.id = 'partite'; ptBox.hidden = true; ptBox.lang = 'it';
ptBox.innerHTML = `<style>
#partite { position:fixed; inset:0; z-index:25; display:grid; place-items:center; background:#090c12d9; color:#f2eadb; font:600 18px/1.3 system-ui,sans-serif }
#partite[hidden] { display:none }
#partite article { width:min(94%,640px); max-height:92%; overflow:auto; padding:18px 20px; border-radius:12px; border:2px solid #bc803c;
  background:linear-gradient(150deg,#303640,#14171c 70%); box-shadow:inset 0 0 0 4px #15181e,0 8px 32px #0009 }
#partite h2 { margin:0 0 12px; font:bold 30px/1.1 Georgia,serif; color:#ffda92; display:flex; align-items:center }
#partite h2 button { margin-left:auto }
#partite .nuova { display:flex; gap:10px; margin-bottom:14px }
#partite input { flex:1; min-width:0; font:700 20px system-ui; padding:10px 12px; border-radius:9px; border:2px solid #bc803c; background:#0f1216; color:#fff }
#partite button { font:800 18px system-ui; min-height:48px; padding:6px 16px; border-radius:9px; cursor:pointer; color:#14171c; border:0;
  background:linear-gradient(#ffe08f,#e39a35); box-shadow:0 3px 0 #7a5220 }
#partite button.x { background:#14171c; color:#ffda92; border:1px solid #bc803c; box-shadow:none }
#partite ul { list-style:none; margin:0; padding:0; display:grid; gap:8px }
#partite li { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:9px; border:1px solid #886539; background:#1d2027 }
#partite li b { display:block; font-size:20px; color:#ffda92 } #partite li small { color:#cdbfa6; font-weight:500 }
#partite li div { flex:1; min-width:0; overflow-wrap:anywhere }
#partite .vuoto { color:#cdbfa6; font-weight:500; text-align:center; padding:12px }
#partite .msg { min-height:1.3em; color:#8fe3a0; margin:8px 0 0; text-align:center }
</style><article role=dialog aria-modal=true aria-labelledby=ptTitolo>
<h2 id=ptTitolo>💾 Le mie partite <button class=x>Chiudi</button></h2>
<div class=nuova><input maxlength=24 aria-label="Nome della partita"><button class=salva>Salva con nome</button></div>
<p style="margin:0 0 12px;text-align:right"><button class="x nuovag">Nuova partita</button></p>
<ul></ul><p class=msg></p></article>`;
document.body.append(ptBox);
const ptIn = ptBox.querySelector('input'), ptList = ptBox.querySelector('ul'), ptMsg = ptBox.querySelector('.msg');

function ptNomeNuovo() {
  const nomi = new Set(ptLeggi().map((p) => p.nome)); let i = 1;
  while (nomi.has('Partita ' + i)) i++;
  return 'Partita ' + i;
}
function ptMostra() {
  const l = ptLeggi();
  ptList.innerHTML = l.length ? l.map((p, i) => {
    const d = new Date(p.quando), g = ptGemme(p.dati);
    const cur = p.nome === localStorage.getItem(PT_CUR);
    return `<li><div><b>${ptEsc(p.nome)}${cur ? ' ⭐' : ''}</b><small>${d.toLocaleDateString('it-IT')} ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} · ${g} ${g === 1 ? 'gemma' : 'gemme'}</small></div>` +
      (cur ? '<small style="color:#8fe3a0">Stai giocando</small>' : `<button data-gioca=${i}>Riprendi</button>`) + `<button class=x data-via=${i}>Cancella</button></li>`;
  }).join('') : '<li class=vuoto>Nessuna partita con nome. Scrivi un nome e premi Salva!</li>';
}
function ptApri(on) {
  ptBox.hidden = !on; ptMsg.textContent = ''; ptViaI = -1;
  if (on) { ptIn.value = ptNomeNuovo(); ptMostra(); ptBox.querySelector('.salva').focus(); }
}
function ptSalva() {
  const nome = ptIn.value.trim().slice(0, 24) || ptNomeNuovo();
  if (typeof salva === 'function') salva(); // the game as it is now
  const dati = {}; for (const k of PT_KEYS) { const v = localStorage.getItem(k); if (v != null) dati[k] = v; }
  if (!dati.tcPartita) { ptMsg.textContent = 'Prima gioca un pochino, poi salva!'; return; }
  let l = ptLeggi(); const i = l.findIndex((p) => p.nome === nome);
  if (i >= 0 && nome !== localStorage.getItem(PT_CUR) && !confirm(`C'è già una partita che si chiama "${nome}". La sostituisco?`)) return;
  if (i >= 0) l.splice(i, 1);
  if (l.length >= PT_MAX) { ptMsg.textContent = `Ci sono già ${PT_MAX} partite: cancellane una con 🗑`; return; }
  l.unshift({ nome, quando: Date.now(), dati });
  if (!ptScrivi(l)) { ptMsg.textContent = 'Questo browser non permette di salvare'; return; }
  localStorage.setItem(PT_CUR, nome); ptMostra(); ptIn.value = ptNomeNuovo(); ptMsg.textContent = `Salvata: "${nome}"!`; evSound('Z');
}
function ptGioca(i) {
  const p = ptLeggi()[i]; if (!p) return;
  ptAuto(); salvaOn = false; // leaving the page must not write the current game over the one just put back
  for (const k of PT_KEYS) { if (k in p.dati) localStorage.setItem(k, p.dati[k]); else localStorage.removeItem(k); }
  localStorage.setItem(PT_CUR, p.nome); location.reload();
}
// a new game from the start, under a new name; the one being played stays in its place
function ptNuova() {
  const nome = ptIn.value.trim().slice(0, 24) || ptNomeNuovo();
  if (ptLeggi().some((p) => p.nome === nome)) { ptMsg.textContent = `C'è già "${nome}": scegli un altro nome`; return; }
  if (ptLeggi().length >= PT_MAX) { ptMsg.textContent = `Ci sono già ${PT_MAX} partite: cancellane una`; return; }
  ptAuto(); salvaOn = false;
  for (const k of PT_KEYS) localStorage.removeItem(k);
  const l = ptLeggi(); l.unshift({ nome, quando: Date.now(), dati: {} }); ptScrivi(l); localStorage.setItem(PT_CUR, nome); location.reload();
}
// the automatic save (salva.js) keeps the game being played in its place too
function ptAuto() {
  const nome = localStorage.getItem(PT_CUR); if (!nome) return;
  const l = ptLeggi(), p = l.find((p) => p.nome === nome); if (!p) return;
  const dati = {}; for (const k of PT_KEYS) { const v = localStorage.getItem(k); if (v != null) dati[k] = v; }
  p.dati = dati; p.quando = Date.now(); ptScrivi(l);
}
window.ptAuto = ptAuto;
// the game from before the names is kept as "Partita 1"
if (!ptLeggi().length && localStorage.getItem('tcPartita')) {
  const dati = {}; for (const k of PT_KEYS) { const v = localStorage.getItem(k); if (v != null) dati[k] = v; }
  ptScrivi([{ nome: 'Partita 1', quando: Date.now(), dati }]); localStorage.setItem(PT_CUR, 'Partita 1');
}
// delete: a second press confirms
let ptViaI = -1;
function ptVia(i, b) {
  const l = ptLeggi(), p = l[i]; if (!p) return;
  if (ptViaI !== i) { ptViaI = i; b.textContent = 'Sicuro? Premi ancora'; return; }
  ptViaI = -1; l.splice(i, 1); ptScrivi(l); if (p.nome === localStorage.getItem(PT_CUR)) localStorage.removeItem(PT_CUR); ptMostra(); ptMsg.textContent = `Cancellata: "${p.nome}"`;
}
ptBox.querySelector('.x').onclick = () => ptApri(false);
ptBox.querySelector('.salva').onclick = ptSalva;
ptBox.querySelector('.nuovag').onclick = ptNuova;
ptIn.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ptSalva(); if (e.key === 'Escape') ptApri(false); });
ptList.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.gioca) ptGioca(+b.dataset.gioca); else if (b.dataset.via) ptVia(+b.dataset.via, b); });
ptBox.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') ptApri(false); });
ptBox.addEventListener('wheel', (e) => e.stopPropagation());
{ const b = document.createElement('button'); b.textContent = 'Le mie partite'; b.onclick = () => ptApri(true); $('svb')?.after(b); }
