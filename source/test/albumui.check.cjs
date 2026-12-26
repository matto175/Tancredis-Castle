// Check of the album panel (src/albumui.js) without the game: a page with album.js, albumui.js and the data, run in
// Chromium by Playwright. Prints OK lines and exits 0 only if everything holds; saves test/albumui.png to look at.
// Run: cd source && node test/albumui.check.cjs
const fs = require('node:fs'), path = require('node:path');
let chromium; try { ({ chromium } = require('playwright')); } catch { console.error('FAIL: install Playwright first (npm i -D playwright && npx playwright install chromium)'); process.exit(2); }
const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
if (!fs.existsSync(path.join(__dirname, '..', 'src', 'albumui.js'))) { console.error('FAIL: src/albumui.js is missing'); process.exit(1); }
const page0 = `<!doctype html><html lang=it><meta charset=utf-8><body style="margin:0;width:1280px;height:800px;background:#223">
<div id=root></div><script>
window.SAID = []; window.SOUNDS = [];
const IMPRESE = ${src('data/imprese.json')};
${src('src/album.js')}
${src('src/albumui.js')}
</script>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  let fails = 0; const ok = (c, s) => { console.log((c ? 'OK   ' : 'FAIL ') + s); if (!c) fails++; };
  await p.route('http://album.test/', (r) => r.fulfill({ body: page0, contentType: 'text/html; charset=utf-8' })); await p.goto('http://album.test/');
  const has = await p.evaluate(() => ['albumUiInit', 'albumUiEvent', 'albumUiOpen', 'albumUiClose'].map((f) => typeof window[f] === 'function'));
  ok(has.every(Boolean), 'albumUiInit, albumUiEvent, albumUiOpen, albumUiClose are global functions');
  if (!has.every(Boolean)) { await b.close(); process.exit(1); }
  await p.evaluate(() => { localStorage.clear(); albumUiInit({ root: document.getElementById('root'), data: IMPRESE, store: localStorage, say: (s) => SAID.push(s), sound: (k) => SOUNDS.push(k) }); albumUiOpen(); });
  const cards = await p.$$eval('#album .impresa', (e) => e.map((x) => ({ text: x.textContent, cls: x.className })));
  ok(cards.length === 8, '8 cards .impresa inside #album when open');
  ok(cards[0] && cards[0].text.includes("I soldati d'ombra") && cards[0].text.includes('0/5'), 'first card: title and progress 0/5');
  ok(cards[7] && /bloccata/.test(cards[7].cls), 'the final card has class bloccata');
  ok(await p.$eval('#album', (e) => getComputedStyle(e).display !== 'none'), '#album visible when open');
  await p.evaluate(() => albumUiClose()); ok(await p.$eval('#album', (e) => getComputedStyle(e).display === 'none' || e.hidden), '#album hidden when closed');
  // progress and completion: a toast, the shout, a sound
  await p.evaluate(() => { for (let i = 0; i < 5; i++) albumUiEvent('ombra', { potere: false }); });
  ok(await p.$$eval('.album-toast', (e) => e.some((x) => x.textContent.includes("Gemma dell'Alba"))), 'completing a quest shows a .album-toast naming its gem');
  ok(await p.evaluate(() => SAID.some((s) => s.includes('Bravissimo'))), 'completing a quest calls say() with its victory line');
  ok(await p.evaluate(() => SOUNDS.length > 0), 'completing a quest calls sound()');
  await p.evaluate(() => albumUiOpen());
  ok(await p.$$eval('#album .impresa', (e) => /completata/.test(e[0].className) && e[0].textContent.includes('5/5')), 'the card shows completata and 5/5');
  ok(await p.$eval('#album', (e) => /1\s*\/\s*8/.test(e.textContent)), 'the panel counts the gems: 1/8');
  await p.evaluate(() => albumUiClose());
  // the rest, then the final: the dialogue, line by line
  await p.evaluate(() => { albumUiEvent('gattaglia', { secondi: 30 }); for (let i = 0; i < 4; i++) albumUiEvent('pezzo', { i }); albumUiEvent('graffiombra'); albumUiEvent('drago'); albumUiEvent('battaglia', { secondi: 30 }); albumUiEvent('tempesta', { secondi: 20 }); });
  await p.evaluate(() => albumUiOpen());
  ok(await p.$$eval('#album .impresa', (e) => !/bloccata/.test(e[7].className)), 'after the seven, the final card is no longer bloccata');
  await p.evaluate(() => albumUiClose());
  await p.evaluate(() => { for (let i = 0; i < 5; i++) albumUiEvent('ombra', { potere: true }); });
  const line = () => p.$eval('#album-finale', (e) => (getComputedStyle(e).display !== 'none' && !e.hidden ? e.textContent : '')).catch(() => '');
  const lines = []; for (let k = 0; k < 6; k++) { lines.push(await line()); await p.click('#album-finale'); await p.waitForTimeout(80); }
  ok(lines.every((l, k) => l.includes(IMPRESE_LINE(k))), 'the final dialogue #album-finale shows the six lines in order, one click each');
  await p.screenshot({ path: path.join(__dirname, 'albumui.png') });
  await p.waitForTimeout(100);
  ok(!(await line()).includes(IMPRESE_LINE(5)), 'after the sixth click the dialogue closes (or moves to an ending)');
  await p.evaluate(() => albumUiOpen());
  ok(await p.$eval('#album', (e) => /8\s*\/\s*8/.test(e.textContent)), 'the panel counts 8/8 gems');
  // saved: a fresh page with the same storage keeps the progress; the reset button clears it
  await p.evaluate(() => { document.getElementById('root').innerHTML = ''; albumUiInit({ root: document.getElementById('root'), data: IMPRESE, store: localStorage, say() {}, sound() {} }); albumUiOpen(); });
  ok(await p.$eval('#album', (e) => /8\s*\/\s*8/.test(e.textContent)), 'progress survives a new albumUiInit with the same storage');
  const reset = await p.$('#album-azzera'); ok(!!reset, 'a reset button #album-azzera');
  if (reset) { p.once('dialog', (d) => d.accept()); await reset.click(); await p.waitForTimeout(100); ok(await p.$eval('#album', (e) => /0\s*\/\s*8/.test(e.textContent)), 'after the reset: 0/8'); }
  ok(errs.length === 0, 'no errors in the console' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL OK'); process.exit(fails ? 1 : 0);
})();
function IMPRESE_LINE(k) { return require(path.join(__dirname, '..', 'data', 'imprese.json')).finale.dialogo[k].battuta; }
