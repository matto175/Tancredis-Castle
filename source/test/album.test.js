// Tests of the album of quests (src/album.js): the same for every implementation. Run: node --test test/
// The module must export albumCreate(data, store) under Node (module.exports) and work unchanged in the browser build.
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { albumCreate } = require(path.join(__dirname, '..', 'src', 'album.js'));
const DATA = require(path.join(__dirname, '..', 'data', 'imprese.json'));
const KEY = 'tcAlbum';
const mem = (init = {}) => { const m = { ...init }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
const fresh = () => albumCreate(DATA, mem());
const byId = (a, id) => a.stato().imprese.find((q) => q.id === id);
const doneAllButFinal = (a) => {
  for (let i = 0; i < 5; i++) a.evento('ombra', { potere: false });
  a.evento('gattaglia', { secondi: 30 }); for (let i = 0; i < 4; i++) a.evento('pezzo', { i });
  a.evento('graffiombra'); a.evento('drago'); a.evento('battaglia', { secondi: 30 }); a.evento('tempesta', { secondi: 20 });
};

test('initial state: 8 quests in data order, all open but the final one, no gems', () => {
  const s = fresh().stato();
  assert.equal(s.imprese.length, 8);
  assert.deepEqual(s.imprese.map((q) => q.id), DATA.imprese.map((q) => q.id));
  for (const q of s.imprese) {
    assert.equal(q.stato, q.id === 'vipero' ? 'bloccata' : 'aperta');
    assert.equal(q.progresso, 0); assert.equal(q.totale, DATA.imprese.find((d) => d.id === q.id).totale);
    for (const k of ['titolo', 'racconto', 'obiettivo']) assert.equal(q[k], DATA.imprese.find((d) => d.id === q.id)[k]);
    assert.deepEqual(q.gemma, DATA.imprese.find((d) => d.id === q.id).gemma);
  }
  assert.equal(s.gemme, 0); assert.equal(s.finale, false);
});

test('counting events: progress notifications, then the quest notification with its gem, once', () => {
  const a = fresh();
  for (let i = 1; i <= 4; i++) assert.deepEqual(a.evento('ombra', { potere: false }), [{ tipo: 'progresso', id: 'ombre', progresso: i, totale: 5 }]);
  const n = a.evento('ombra', { potere: false });
  const q = DATA.imprese[0];
  assert.deepEqual(n, [{ tipo: 'progresso', id: 'ombre', progresso: 5, totale: 5 }, { tipo: 'impresa', id: 'ombre', titolo: q.titolo, frase: q.frase_vittoria, gemma: q.gemma }]);
  assert.equal(byId(a, 'ombre').stato, 'completata'); assert.equal(a.stato().gemme, 1);
  assert.deepEqual(a.evento('ombra', { potere: false }), []); // completed: no more notifications
  assert.equal(byId(a, 'ombre').progresso, 5);
});

test('seconds: fractions add up, progress reported in whole seconds, only when the whole number grows', () => {
  const a = fresh();
  assert.deepEqual(a.evento('gattaglia', { secondi: 0.4 }), []);
  assert.equal(byId(a, 'gattaglia').progresso, 0);
  assert.deepEqual(a.evento('gattaglia', { secondi: 0.7 }), [{ tipo: 'progresso', id: 'gattaglia', progresso: 1, totale: 30 }]);
  assert.deepEqual(a.evento('gattaglia', { secondi: 0.5 }), []); // 1.6 s: still 1
  const n = a.evento('gattaglia', { secondi: 100 });
  assert.equal(n.at(-1).tipo, 'impresa'); assert.equal(byId(a, 'gattaglia').progresso, 30); // never past the total
  for (const bad of [-5, NaN, Infinity, '3', undefined]) assert.deepEqual(a.evento('battaglia', { secondi: bad }), [], String(bad));
  assert.equal(byId(a, 'nave').progresso, 0);
});

test('distinct pieces: repeats and out-of-range pieces do not count', () => {
  const a = fresh();
  a.evento('pezzo', { i: 2 });
  assert.deepEqual(a.evento('pezzo', { i: 2 }), []);
  for (const bad of [4, -1, 1.5, '1', undefined]) assert.deepEqual(a.evento('pezzo', { i: bad }), [], String(bad));
  assert.equal(byId(a, 'armatura').progresso, 1);
  a.evento('pezzo', { i: 0 }); a.evento('pezzo', { i: 3 });
  const n = a.evento('pezzo', { i: 1 });
  assert.deepEqual(n.map((x) => x.tipo), ['progresso', 'impresa']); assert.equal(byId(a, 'armatura').stato, 'completata');
});

test('single events, unknown events, missing data', () => {
  const a = fresh();
  assert.deepEqual(a.evento('nessuno', { x: 1 }), []); assert.deepEqual(a.evento(), []);
  const n = a.evento('graffiombra');
  assert.deepEqual(n.map((x) => x.tipo), ['progresso', 'impresa']);
  assert.deepEqual(a.evento('drago', null).map((x) => x.tipo), ['progresso', 'impresa']);
});

test('the final quest: locked until the other seven are done, then counts only blows with the power', () => {
  const a = fresh();
  for (let i = 0; i < 9; i++) a.evento('ombra', { potere: true });
  assert.equal(byId(a, 'vipero').progresso, 0); assert.equal(byId(a, 'vipero').stato, 'bloccata');
  for (let i = 0; i < 4; i++) a.evento('pezzo', { i }); a.evento('gattaglia', { secondi: 30 }); a.evento('graffiombra'); a.evento('drago'); a.evento('battaglia', { secondi: 30 });
  assert.equal(byId(a, 'vipero').stato, 'bloccata');
  const n = a.evento('tempesta', { secondi: 20 });
  assert.deepEqual(n.map((x) => x.tipo), ['progresso', 'impresa', 'sblocco']); assert.deepEqual(n[2], { tipo: 'sblocco', id: 'vipero' });
  assert.equal(byId(a, 'vipero').stato, 'aperta'); assert.equal(a.stato().gemme, 7);
  assert.deepEqual(a.evento('ombra', { potere: false }), []);
  assert.deepEqual(a.evento('ombra', {}), []);
  for (let i = 1; i <= 4; i++) assert.deepEqual(a.evento('ombra', { potere: true }), [{ tipo: 'progresso', id: 'vipero', progresso: i, totale: 5 }]);
  const f = a.evento('ombra', { potere: true });
  assert.deepEqual(f.map((x) => x.tipo), ['progresso', 'impresa', 'finale']);
  assert.deepEqual(f[2], { tipo: 'finale', dialogo: DATA.finale.dialogo });
  const s = a.stato(); assert.equal(s.gemme, 8); assert.equal(s.finale, true);
  assert.deepEqual(a.evento('ombra', { potere: true }), []);
});

test('one event can advance two quests: order of notifications follows the data', () => {
  const a = fresh(); doneAllButFinal(a);
  // the soldiers' quest is complete; with the final open, a blow with the power advances only the final
  assert.deepEqual(a.evento('ombra', { potere: true }), [{ tipo: 'progresso', id: 'vipero', progresso: 1, totale: 5 }]);
  const b = fresh();
  for (let i = 0; i < 4; i++) b.evento('ombra', { potere: true });
  assert.equal(byId(b, 'ombre').progresso, 4); // a blow with the power also counts for the first quest
});

test('saving: every change is saved under tcAlbum as JSON and restored by a new album', () => {
  const st = mem(), a = albumCreate(DATA, st);
  a.evento('ombra', {}); a.evento('pezzo', { i: 3 }); a.evento('gattaglia', { secondi: 2.5 });
  assert.equal(typeof st.m[KEY], 'string'); assert.doesNotThrow(() => JSON.parse(st.m[KEY]));
  const b = albumCreate(DATA, st);
  assert.equal(byId(b, 'ombre').progresso, 1); assert.equal(byId(b, 'armatura').progresso, 1); assert.equal(byId(b, 'gattaglia').progresso, 2);
  assert.deepEqual(b.evento('pezzo', { i: 3 }), []); // the piece found before still counts as found
  b.evento('gattaglia', { secondi: 0.6 }); assert.equal(byId(b, 'gattaglia').progresso, 3); // fractions are kept too
  const c = albumCreate(DATA, st); doneAllButFinal(c); for (let i = 0; i < 5; i++) c.evento('ombra', { potere: true });
  const d = albumCreate(DATA, st); assert.equal(d.stato().finale, true); assert.equal(d.stato().gemme, 8);
});

test('bad or foreign saved data: start fresh without throwing, ignore unknown quests', () => {
  for (const bad of ['{', 'null', '42', '[]', '{"imprese": 5}']) { const a = albumCreate(DATA, mem({ [KEY]: bad })); assert.equal(a.stato().gemme, 0, bad); }
  const st = mem(); albumCreate(DATA, st).evento('drago');
  const saved = JSON.parse(st.m[KEY]); const s2 = mem({ [KEY]: JSON.stringify(saved) });
  assert.equal(albumCreate(DATA, s2).stato().gemme, 1);
  assert.doesNotThrow(() => albumCreate(DATA, mem({ [KEY]: JSON.stringify({ ...saved, sconosciuta: { x: 1 } }) })));
});

test('a store that throws (private browsing) or no store at all: the album still works in memory', () => {
  const boom = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  for (const st of [boom, null, undefined]) { const a = albumCreate(DATA, st); a.evento('drago'); assert.equal(a.stato().gemme, 1); }
});

test('reset: back to the start, and saved so', () => {
  const st = mem(), a = albumCreate(DATA, st); doneAllButFinal(a);
  a.azzera(); assert.equal(a.stato().gemme, 0); assert.equal(byId(a, 'vipero').stato, 'bloccata');
  assert.equal(albumCreate(DATA, st).stato().gemme, 0);
});

test('state is a copy: changing it does not change the album, and the data is not modified', () => {
  const before = JSON.stringify(DATA), a = fresh(); const s = a.stato();
  s.imprese[0].progresso = 99; s.imprese[0].gemma.nome = 'x'; s.gemme = 9;
  assert.equal(byId(a, 'ombre').progresso, 0); assert.equal(a.stato().gemme, 0); assert.equal(byId(a, 'ombre').gemma.nome, DATA.imprese[0].gemma.nome);
  doneAllButFinal(a); assert.equal(JSON.stringify(DATA), before);
});

test('the data file itself: lengths, ids, colours, a single final quest', () => {
  assert.equal(DATA.imprese.length, 8); assert.equal(new Set(DATA.imprese.map((q) => q.id)).size, 8);
  for (const q of DATA.imprese) {
    assert.ok(q.titolo.length <= 30 && q.racconto.length <= 220 && q.obiettivo.length <= 80 && q.frase_vittoria.length <= 90, q.id);
    assert.match(q.gemma.colore, /^#[0-9a-f]{6}$/); assert.ok(['volte', 'secondi', 'diversi'].includes(q.conta)); assert.ok(q.totale > 0);
  }
  assert.equal(DATA.imprese.filter((q) => q.finale).length, 1); assert.equal(DATA.finale.dialogo.length, 6);
  for (const b of DATA.finale.dialogo) assert.ok(b.battuta.length <= 90);
});

test('the browser build: album.js is a plain script (no import/export statements) and defines albumCreate globally', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'album.js'), 'utf8');
  assert.doesNotMatch(src, /^\s*(import|export)\s/m);
  const ctx = { console }; vm.createContext(ctx); vm.runInContext(src + '\n;globalThis.__ok = typeof albumCreate === "function";', ctx);
  assert.equal(ctx.__ok, true);
});
