// The album also runs on its own, without the game's template or WebGPU.
let albumUI;
function albumUiOpen() { albumUI?.show(true); }
function albumUiClose() { albumUI?.show(false); }
function albumUiEvent(nome, dati) { albumUI?.event(nome, dati); }
function albumUiTick(dt) { albumUI?.tick(dt); }
function albumStato() { return albumUI?.stato(); }

function albumUiInit({ root, data, store, say, sound }) {
  const album = albumCreate(data, store);
  albumUI?.destroy();
  albumUI = null;
  const host = document.createElement('div');
  host.lang = 'it';
  host.innerHTML = `
    <style>
      #album, #album-finale, #album-news {
        position:fixed; inset:0; z-index:20; color:#f2eadb; font:500 17px/1.36 system-ui,sans-serif;
        background:#090c12d9; --bronze:#bc803c; --light:#ffda92;
      }
      #album[hidden], #album-finale[hidden] { display:none }
      #album, #album-finale { display:grid; place-items:center }
      #album-book, #album-finale article, #album-news div {
        background:linear-gradient(150deg,#303640,#14171c 70%); border:2px solid var(--bronze);
        box-shadow:inset 0 0 0 4px #15181e,inset 0 0 0 5px #bc803c66,0 8px 32px #0009;
        border-radius:12px;
      }
      #album-book { width:min(96%,1080px); height:94%; display:flex; flex-direction:column; min-height:0 }
      #album header, .impresa h3, .album-loot, #album-news div { display:flex; align-items:center; gap:12px }
      #album header { padding:14px 22px; border-bottom:1px solid #bc803c88 }
      #album h2, #album h3, #album-finale strong { margin:0; font:bold 25px/1.1 Georgia,serif; color:var(--light) }
      #album h2 { font-size:clamp(22px,3vw,34px); margin-right:auto }
      #album button { font:700 17px system-ui; color:var(--light); background:#14171c; cursor:pointer;
        min-height:44px; padding:6px 16px; border:1px solid var(--bronze); border-radius:7px }
      #album button:hover, #album button:focus-visible { background:#ffda92; color:#14171c }
      #album-pages { margin:0 6px 6px; overflow:auto; overscroll-behavior:contain; padding:16px 14px; scrollbar-color:#bc803c #171a20 }
      #album-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr)); gap:14px }
      .impresa { display:flex; flex-direction:column; padding:16px; border-radius:8px;
        border:1px solid #886539; background:linear-gradient(120deg,#30353d,#1d2027) }
      .impresa.completata { border-color:#ffce76; background:linear-gradient(135deg,#493821,#222329 60%) }
      .impresa.bloccata { border-style:dashed; background:#14171c }
      .impresa h3 span { font:700 14px system-ui; margin-left:auto; color:#f2eadb }
      #album p { margin:10px 0 }
      .impresa strong { color:var(--light); margin-bottom:14px }
      .album-loot { margin-top:auto; font-size:16px; font-weight:700 }
      .album-loot b { margin-left:auto }
      .album-gem { display:inline-block; flex:none; width:24px; height:24px; border-radius:50%;
        background:radial-gradient(circle at 32% 26%,white,transparent 28%),radial-gradient(circle at 40% 36%,var(--gem) 24%,#0009 95%),var(--gem);
        box-shadow:0 0 0 2px #100e0b,0 0 0 3px #be9156 }
      .completata .album-gem, .album-toast .album-gem { filter:drop-shadow(0 0 5px var(--gem)) }
      .impresa progress { width:100%; height:12px; accent-color:var(--gem); margin-top:10px }
      #album footer { text-align:center; padding:20px 0 6px }
      #album-news { pointer-events:none; bottom:auto; background:none; display:flex; flex-wrap:wrap;
        justify-content:center; gap:6px; padding:12px; z-index:22 }
      #album:not([hidden]) + #album-news { top:auto; bottom:4% }
      #album-news div { padding:12px 18px; font-weight:700; color:var(--light) }
      #album-news .album-progress { font-size:15px; padding:8px 12px; border:0; box-shadow:none; color:#fff }
      #album-finale { z-index:21; cursor:pointer; background:#090c1299; text-align:center }
      #album-finale article { width:min(78%,580px); padding:28px; font-size:22px }
      #album-finale strong { font-size:32px }
      #album-finale p { margin:16px 0 }
      #album-finale small { color:var(--light); font-size:16px }
      @media(max-width:600px) {
        #album header { padding:10px; gap:6px; flex-wrap:wrap }
        #album-pages { padding:10px }
      }
    </style>
    <section id="album" role="dialog" aria-labelledby="album-title" hidden>
      <div id="album-book">
        <header><h2 id="album-title">Album delle imprese</h2><b></b><button>Chiudi</button></header>
        <div id="album-pages" tabindex="0">
          <div id="album-cards"></div>
          <footer><button id="album-azzera">Ricomincia da capo</button></footer>
        </div>
      </div>
    </section>
    <div id="album-news" role="status"></div>
    <div id="album-finale" role="dialog" tabindex="-1" hidden>
      <article aria-live="polite"><strong></strong><p></p><small></small></article>
    </div>`;
  const panel = host.querySelector('#album'), news = host.querySelector('#album-news');
  const end = host.querySelector('#album-finale'), button = document.getElementById('albumButton');
  const gem = (g) => `<i class="album-gem" style="--gem:${g.colore}"></i>${g.nome}`;
  function render() {
    const { imprese, gemme } = album.stato();
    panel.querySelector('header b').textContent = `Gemme ${gemme}/${imprese.length}`;
    panel.querySelector('#album-cards').innerHTML = imprese.map((q) => `
      <article class="impresa ${q.stato}" style="--gem:${q.gemma.colore}">
        <h3>${q.titolo}<span>${q.stato === 'completata' ? '✓ Fatta!' : q.stato === 'bloccata' ? 'Bloccata' : ''}</span></h3>
        <p>${q.racconto}</p><strong>${q.obiettivo}</strong>
        <div class="album-loot">${gem(q.gemma)}<b>${q.progresso}/${q.totale}</b></div>
        <progress aria-label="Avanzamento" value="${q.progresso}" max="${q.totale}"></progress>
      </article>`).join('');
  }

  let previous, lines, index;
  function show(open) {
    if (!end.hidden && open && index > lines.length) advance();
    if (!end.hidden || panel.hidden === !open) return;
    if (open) {
      previous = document.activeElement;
      if (document.pointerLockElement) document.exitPointerLock();
      render();
    }
    panel.hidden = !open;
    button?.setAttribute('aria-expanded', String(open));
    if (open) panel.querySelector('button').focus();
    else previous?.focus();
  }
  function advance() {
    const line = lines[index++];
    if (index > lines.length + 1) {
      end.hidden = true;
      previous?.focus();
      return;
    }
    end.querySelector('strong').textContent = line ? line.chi : 'Fine!';
    end.querySelector('p').textContent = line ? line.battuta : 'Il regno è in pace';
    end.querySelector('small').textContent = line ? `${index}/${lines.length} · Tocca o premi Spazio` : 'Tocca per chiudere';
  }
  function keydown(e) {
    if (!end.hidden) {
      if (e.code === 'KeyB' && index > lines.length) return;
      e.stopImmediatePropagation();
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) advance(); }
    } else if (!panel.hidden && e.code !== 'KeyB') {
      e.stopImmediatePropagation();
      if (e.code === 'Escape') show(false);
    }
  }
  function notice(cls, html, ms) {
    const box = document.createElement('div');
    box.className = cls;
    box.innerHTML = html;
    news.append(box);
    setTimeout(() => box.remove(), ms);
  }
  function event(name, details) {
    const notes = album.evento(name, details);
    if (!notes.length) return;
    if (!panel.hidden) render();
    for (const n of notes) {
      if (n.tipo === 'progresso') {
        const cls = 'album-progress ' + n.id;
        news.getElementsByClassName(cls)[0]?.remove();
        const q = data.imprese.find((item) => item.id === n.id);
        if (n.progresso < n.totale && (q.conta !== 'secondi' || n.progresso % 10 === 0)) notice(cls, `${q.titolo} · ${n.progresso}/${n.totale}`, 1400);
      } else if (n.tipo === 'impresa') {
        try { MAGIC_T = 2.5; HERO.sparkT = 0; } catch {} // the victory's magic in the game (events.js, guida.js)
        notice('album-toast', gem(n.gemma), 3000);
        say(n.frase);
        sound('Z');
      } else if (n.tipo === 'sblocco') {
        notice('album-unlock', 'La sfida finale è aperta!', 3500);
      } else if (n.tipo === 'finale') {
        show(false);
        previous = document.activeElement;
        lines = n.dialogo;
        index = 0;
        end.hidden = false;
        advance();
        end.focus();
      }
    }
  }

  // Keep the fractions across pauses, but only save whole seconds.
  const elapsed = { gattaglia: 0, battaglia: 0, tempesta: 0 };
  function count(name, dt) {
    elapsed[name] += dt;
    const secondi = Math.floor(elapsed[name] + 1e-6);
    if (secondi) {
      elapsed[name] -= secondi;
      event(name, { secondi });
    }
  }
  let flight, syncPieces = true;
  function tick(dt) {
    // Already collected pieces no longer spawn, even after an album reset.
    if (syncPieces && panel.hidden && typeof gatGot !== 'undefined') {
      syncPieces = false;
      for (let i = 0; i < GAT_PIECES; i++) if (gatGot >> i & 1) event('pezzo', { i });
    }
    if (HERO.on && HERO.ride) count('gattaglia', dt);
    if (EV.warW > 0.5) count('battaglia', dt);
    if (EV.storm > 0.5 && HERO.on) count('tempesta', dt);
    const age = F[TIME] - EV.dragT;
    if (age >= 0 && age < DRAG_T) flight = EV.dragT;
    else if (age >= DRAG_T && flight === EV.dragT) {
      flight = undefined;
      event('drago');
    }
  }

  panel.querySelector('button').onclick = albumUiClose;
  panel.querySelector('#album-azzera').onclick = () => {
    if (!confirm("Vuoi cancellare tutte le gemme e ricominciare l'album?")) return;
    album.azzera();
    syncPieces = true;
    for (const name in elapsed) elapsed[name] = 0;
    news.replaceChildren();
    render();
    panel.querySelector('#album-pages').scrollTop = 0;
  };
  end.onclick = advance;
  host.addEventListener('wheel', (e) => e.stopPropagation());
  root.append(host);
  window.addEventListener('keydown', keydown, true);
  if (button) { button.hidden = false; button.onclick = albumUiOpen; }
  albumUI = { show, event, tick, stato: () => album.stato(), destroy() {
    window.removeEventListener('keydown', keydown, true);
    host.remove();
  } };
}
