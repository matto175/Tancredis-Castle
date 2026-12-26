// La corsa di Gattaglia: dal viale sud fino ai piedi del castello, a slalom tra gli anelli d'oro.
const CORSA_PERCORSO = [
  [0, 430], [2, 418], [4, 406], [2, 394], [-2, 382], [-4, 370], [-2, 358],
  [2, 346], [0, 334], [2, 322], [4, 310], [2, 298], [-2, 286], [-4, 274],
  [-2, 262], [2, 250], [0, 238], [2, 226], [4, 214], [2, 202], [-2, 190],
  [-4, 178], [-2, 166], [2, 154], [0, 142], [2, 130], [4, 118], [2, 106]
];

function corsaCreate(percorso, store) {
  const totale = percorso.length, key = 'tcCorsa';
  let attiva = false, inizio = 0, prossimo = 0, tempo = 0, record = null;
  try {
    const r = JSON.parse(store?.getItem(key))?.record;
    if (Number.isFinite(r) && r >= 0 && r <= 120) record = r;
  } catch {}

  function parti(t) {
    if (!Number.isFinite(t)) return;
    inizio = t;
    prossimo = tempo = 0;
    attiva = totale > 0;
  }
  function ferma() { attiva = false; }
  function aggiorna(x, z, t) {
    if (!attiva || !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(t) || t < inizio) return [];
    const trascorso = t - inizio;
    tempo = Math.round(trascorso * 10) / 10;
    if (trascorso > 120) {
      ferma();
      return [{ tipo: 'scaduto', n: prossimo, totale }];
    }
    const [ax, az] = percorso[prossimo];
    if (Math.hypot(x - ax, z - az) > 4) return [];
    const avvisi = [{ tipo: 'anello', n: ++prossimo, totale }];
    if (prossimo === totale) {
      ferma();
      const nuovo = record === null || tempo < record;
      if (nuovo) {
        record = tempo;
        try { store?.setItem(key, JSON.stringify({ record })); } catch {}
      }
      avvisi.push({ tipo: 'arrivo', tempo, record: nuovo });
    }
    return avvisi;
  }
  return { parti, ferma, aggiorna, stato: () => ({ attiva, prossimo, totale, tempo, record }) };
}

let corsaUi;
function corsaUiInit({ say, sound }) {
  let store;
  try { store = localStorage; } catch {}
  const hud = document.createElement('div'), button = document.createElement('button');
  hud.id = 'corsa-hud';
  hud.hidden = true;
  hud.style.cssText = 'position:absolute;top:1em;left:50%;transform:translateX(-50%);pointer-events:none;' +
    'padding:.55em 1em;background:linear-gradient(#2a2f36,#14171c);border:2px solid #b57c38;color:#ffda8b;' +
    'font: bold clamp(12px,2.4vmin,22px) Georgia,serif;font-variant-numeric:tabular-nums;white-space:nowrap';
  document.body.append(hud);
  button.id = 'corsaButton';
  button.textContent = 'Corsa';
  button.onclick = corsaUiStart;
  document.querySelector('p.events').append(button);
  corsaUi = { gara: corsaCreate(CORSA_PERCORSO, store), hud, say, sound, conto: 0 };
}

function corsaUiStart() {
  if (!HERO.on) heroMode(1);
  if (DRG.on) DRG.on = 0;
  {
    GAT.met = 1;
    heroPlace(0, 442, 0);
    gatPlace(0, 442, 0);
    HERO.ride = 1;
    HERO.camD = 6.5;
  }
  if (menu) $('d').click();
  corsaUi.gara.ferma();
  corsaUi.hud.hidden = true;
  corsaUi.conto = 3;
  corsaUi.say('3');
}

function corsaSecondi(t) { return t.toFixed(1).replace('.', ','); }

function corsaUiTick(dt) {
  if (!corsaUi) return;
  const { gara, hud, say, sound } = corsaUi;
  if (!corsaUi.conto && hud.hidden) return;
  if (!HERO.ride) {
    corsaUi.conto = 0;
    gara.ferma();
    hud.hidden = true;
    return;
  }
  if (corsaUi.conto) {
    const prima = Math.ceil(corsaUi.conto);
    corsaUi.conto = Math.max(0, corsaUi.conto - dt);
    const dopo = Math.ceil(corsaUi.conto);
    if (dopo && dopo !== prima) say(String(dopo));
    if (dopo) return;
    say('Via!');
    gara.parti(F[TIME]);
  }
  for (const a of gara.aggiorna(HERO.x, HERO.z, F[TIME])) {
    if (a.tipo === 'anello') sound('J');
    if (a.tipo === 'scaduto') say('Tempo finito! Riproviamo?');
    if (a.tipo === 'arrivo') say(`Arrivo in ${corsaSecondi(a.tempo)} secondi!${a.record ? ' Nuovo record!' : ''}`);
  }
  const s = gara.stato();
  hud.hidden = !s.attiva;
  const news = document.getElementById('album-news'); if (news) news.style.marginTop = s.attiva ? '3.4em' : '';
  if (s.attiva) {
    const record = s.record === null ? 'da fare' : corsaSecondi(s.record) + ' s';
    const testo = `Anelli ${s.prossimo}/${s.totale} · ${corsaSecondi(s.tempo)} s · Record ${record}`;
    if (hud.textContent !== testo) hud.textContent = testo;
  }
}

function placeCorsa(type, put, gH) {
  // Un solo toro per tutte le istanze. L'asse della tornitura è Y.
  const b = new MB(), profilo = [];
  b.mat = M.GOLD;
  for (let i = 0; i <= 12; i++) {
    const a = TAU * i / 12;
    profilo.push([2.6 + 0.14 * cos(a), 0.14 * sin(a)]);
  }
  b.lathe(profilo, { seg: 48 });
  const mesh = b.build(), anello = type([mesh], K.SOLID);
  const verticale = qAxis(1, 0, 0, PI / 2);
  CORSA_PERCORSO.forEach(([x, z], i) => {
    const [px, pz] = i ? CORSA_PERCORSO[i - 1] : [0, 442];
    put(anello, x, gH(x, z) + 3, z, 1, qMul(qYaw(atan2(x - px, z - pz)), verticale));
  });
}

if (typeof module !== 'undefined') module.exports = { corsaCreate, CORSA_PERCORSO };
