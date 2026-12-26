// The album of quests: states, progress, gems, saving and the grand finale. No graphics here: the game sends events
// to album.evento() and shows the notifications it returns. Texts and rules are in data/imprese.json.
function albumCreate(data, store) {
  const KEY = 'tcAlbum', quests = data.imprese, last = quests.find((q) => q.finale);
  const val = new Map(); // quest id -> count, seconds (with fractions) or list of the pieces found

  const positive = (n) => Number.isFinite(n) && n > 0;
  const isPiece = (q, i) => Number.isInteger(i) && i >= 0 && i < q.totale;
  // the whole number shown; the small margin absorbs rounding errors (ten times 0.1 s is 1 s)
  const shown = (q) => { const v = val.get(q.id); return q.conta === 'diversi' ? v.length : Math.floor(v + 1e-6); };
  const done = (q) => shown(q) >= q.totale;
  const finalOpen = () => quests.every((q) => q.finale || done(q));
  const state = (q) => (done(q) ? 'completata' : q.finale && !finalOpen() ? 'bloccata' : 'aperta');

  // a saved value made safe: anything invalid becomes the starting value
  const clean = (q, v) => {
    if (q.conta === 'diversi') return Array.isArray(v) ? [...new Set(v.filter((i) => isPiece(q, i)))] : [];
    return positive(v) && (q.conta === 'secondi' || Number.isInteger(v)) ? Math.min(q.totale, v) : 0;
  };
  const load = (saved) => {
    for (const q of quests) val.set(q.id, clean(q, saved?.[q.id]));
    if (last && !finalOpen()) val.set(last.id, clean(last)); // a locked quest has no progress
  };
  const save = () => {
    try { store.setItem(KEY, JSON.stringify({ imprese: Object.fromEntries(val) })); } catch {} // no store: memory only
  };

  // adds the event to the quest; false if its data is not valid or changes nothing
  const advance = (q, d) => {
    const v = val.get(q.id);
    if (q.conta === 'diversi') {
      if (!isPiece(q, d.i) || v.includes(d.i)) return false;
      v.push(d.i);
      return true;
    }
    const step = q.conta === 'volte' ? 1 : d.secondi;
    if (!positive(step)) return false;
    val.set(q.id, Math.min(q.totale, v + step));
    return true;
  };

  let saved = null;
  try { saved = JSON.parse(store.getItem(KEY))?.imprese; } catch {}
  load(saved);

  return {
    evento(nome, dati) {
      const d = dati ?? {}, out = [], wasOpen = finalOpen();
      // chosen before advancing: the event that unlocks the final quest does not count for it too
      const active = quests.filter((q) => q.evento === nome && state(q) === 'aperta' &&
        Object.entries(q.condizione ?? {}).every(([k, v]) => d[k] === v));
      let changed = false;
      for (const q of active) {
        const before = shown(q);
        if (!advance(q, d)) continue;
        changed = true;
        const now = shown(q);
        if (now > before) out.push({ tipo: 'progresso', id: q.id, progresso: now, totale: q.totale });
        if (done(q)) out.push({ tipo: 'impresa', id: q.id, titolo: q.titolo, frase: q.frase_vittoria, gemma: { ...q.gemma } });
      }
      if (!changed) return out;
      save();
      if (last && !wasOpen && finalOpen()) out.push({ tipo: 'sblocco', id: last.id });
      if (active.includes(last) && done(last)) out.push({ tipo: 'finale', dialogo: data.finale.dialogo.map((b) => ({ ...b })) });
      return out;
    },

    stato() {
      return {
        imprese: quests.map((q) => ({
          id: q.id, titolo: q.titolo, racconto: q.racconto, obiettivo: q.obiettivo, gemma: { ...q.gemma },
          stato: state(q), progresso: shown(q), totale: q.totale,
        })),
        gemme: quests.filter(done).length,
        finale: !!last && done(last),
      };
    },

    azzera() { load(null); save(); },
  };
}

if (typeof module !== 'undefined') module.exports = { albumCreate };
