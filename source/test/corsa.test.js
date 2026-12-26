// Tests of the ring race's logic (src/corsa.js): the same for every implementation. Run: cd source && node --test test/corsa.test.js
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { corsaCreate, CORSA_PERCORSO } = require(path.join(__dirname, '..', 'src', 'corsa.js'));
const KEY = 'tcCorsa';
const mem = (init = {}) => { const m = { ...init }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const P = [[0, 0], [0, -50], [30, -50]];
// ride through every ring from t0, one ring every dt seconds; returns all the notices
const run = (c, t0 = 0, dt = 5, pts = P) => { const out = []; pts.forEach((p, i) => out.push(...c.aggiorna(p[0], p[1], t0 + (i + 1) * dt))); return out; };

test('the course in the file: at least 10 rings, each [x, z], on the south avenue (|x| <= 6, 90 <= z <= 445)', () => {
  assert.ok(Array.isArray(CORSA_PERCORSO) && CORSA_PERCORSO.length >= 10);
  for (const p of CORSA_PERCORSO) { assert.equal(p.length, 2); assert.ok(Math.abs(p[0]) <= 6 && p[1] >= 90 && p[1] <= 445, String(p)); }
});

test('before the start nothing happens', () => {
  const c = corsaCreate(P, mem());
  assert.deepEqual(c.aggiorna(0, 0, 1), []);
  assert.deepEqual(c.stato(), { attiva: false, prossimo: 0, totale: 3, tempo: 0, record: null });
});

test('rings in order, within 4 m; a ring out of order or too far does not count', () => {
  const c = corsaCreate(P, mem()); c.parti(10);
  assert.deepEqual(c.aggiorna(0, -50, 11), []); // the second ring first: no
  assert.deepEqual(c.aggiorna(4.5, 0, 11.5), []); // 4.5 m from the first: no
  assert.deepEqual(c.aggiorna(2.5, 2.5, 12), [{ tipo: 'anello', n: 1, totale: 3 }]); // 3.5 m: yes
  assert.equal(c.stato().prossimo, 1); assert.equal(c.stato().tempo, 2);
  assert.deepEqual(c.aggiorna(0, -50, 14), [{ tipo: 'anello', n: 2, totale: 3 }]);
});

test('the last ring: arrival with the time (to the tenth of a second) and the first record', () => {
  const st = mem(), c = corsaCreate(P, st); c.parti(100);
  const out = run(c, 100, 7.04);
  assert.deepEqual(out.at(-1), { tipo: 'arrivo', tempo: 21.1, record: true });
  assert.deepEqual(out.slice(0, 2).map((x) => x.tipo), ['anello', 'anello']);
  const s = c.stato(); assert.equal(s.attiva, false); assert.equal(s.record, 21.1);
  assert.equal(JSON.parse(st.m[KEY]).record, 21.1);
  assert.deepEqual(c.aggiorna(30, -50, 130), []); // finished: nothing more
});

test('a slower run is no record; a faster one is, and is saved', () => {
  const st = mem(), c = corsaCreate(P, st);
  c.parti(0); run(c, 0, 5); // 15 s
  c.parti(100); assert.deepEqual(run(c, 100, 6).at(-1), { tipo: 'arrivo', tempo: 18, record: false });
  assert.equal(c.stato().record, 15);
  c.parti(200); assert.deepEqual(run(c, 200, 4).at(-1), { tipo: 'arrivo', tempo: 12, record: true });
  assert.equal(corsaCreate(P, st).stato().record, 12);
});

test('time is up after 120 s: a single notice, the race stops', () => {
  const c = corsaCreate(P, mem()); c.parti(0); c.aggiorna(0, 0, 3);
  assert.deepEqual(c.aggiorna(50, 50, 119.9), []);
  assert.deepEqual(c.aggiorna(50, 50, 120.1), [{ tipo: 'scaduto', n: 1, totale: 3 }]);
  assert.equal(c.stato().attiva, false); assert.deepEqual(c.aggiorna(0, -50, 121), []);
});

test('starting again resets the run; stopping stops it without a record', () => {
  const st = mem(), c = corsaCreate(P, st); c.parti(0); c.aggiorna(0, 0, 1);
  c.parti(10); assert.equal(c.stato().prossimo, 0); assert.equal(c.stato().tempo, 0);
  c.aggiorna(0, 0, 11); c.ferma(); assert.equal(c.stato().attiva, false); assert.deepEqual(c.aggiorna(0, -50, 12), []);
  assert.equal(c.stato().record, null); assert.ok(!(KEY in st.m) || JSON.parse(st.m[KEY]).record == null);
});

test('stato().tempo follows the last update while running, and the course is not modified', () => {
  const before = JSON.stringify(P), c = corsaCreate(P, mem()); c.parti(5);
  c.aggiorna(100, 100, 9.26); assert.equal(c.stato().tempo, 4.3);
  run(c, 9.26, 1); assert.equal(JSON.stringify(P), before);
});

test('bad saved data, a store that throws, no store: no errors, record null or kept in memory', () => {
  for (const bad of ['{', 'null', '42', '{"record":"x"}', '{"record":-3}']) assert.equal(corsaCreate(P, mem({ [KEY]: bad })).stato().record, null, bad);
  const boom = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  for (const st of [boom, null, undefined]) { const c = corsaCreate(P, st); c.parti(0); run(c, 0, 2); assert.equal(c.stato().record, 6); }
});

test('bad positions or times are ignored', () => {
  const c = corsaCreate(P, mem()); c.parti(0);
  for (const [x, z, t] of [[NaN, 0, 1], [0, undefined, 1], [0, 0, NaN], ['0', '0', 1]]) assert.deepEqual(c.aggiorna(x, z, t), []);
  assert.equal(c.stato().prossimo, 0);
});

test('the browser build: a plain script defining corsaCreate and CORSA_PERCORSO globally', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'corsa.js'), 'utf8');
  assert.doesNotMatch(src, /^\s*(import|export)\s/m);
  const ctx = { console, document: undefined, window: undefined }; vm.createContext(ctx);
  vm.runInContext(src + '\n;globalThis.__ok = typeof corsaCreate === "function" && Array.isArray(CORSA_PERCORSO);', ctx);
  assert.equal(ctx.__ok, true);
});
