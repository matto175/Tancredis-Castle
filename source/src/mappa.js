// North is -Z. Keep the city and pier to scale, then compress only radial
// distances so the distant strongholds still fit on the same sheet.
const toggleMappa = (() => {
  const button = document.getElementById('mapButton');
  const size = 600, mid = size / 2, bridgeStart = 622, bridgeEnd = 675;
  const scale = 180 / bridgeEnd;
  const radius = r => r <= bridgeEnd ? r * scale : 180 + 105 * (1 - bridgeEnd / r);
  const sheet = document.createElement('canvas'), panel = document.createElement('canvas');
  let ctx, frame, hover = -1;
  // quick travel: a touch or a click on a gold star takes the hero there (on Gattaglia's back if he rides her)
  const MAP_GO = [[0, 40, 0, 'Castello'], [0, 442, 0, 'Viale sud'], [5, 232, PI, 'Casa di Gattaglia'], [0, 600, 0, 'Molo e ponte'], [-560, -75, -PI / 2, 'Tempio della giungla'], [-1550, -1500, PI, "Rocca d'Avorio"], [1750, -880, PI, 'Fortezza delle Serpi']];
  const mapXY = (x, z) => { const r = hypot(x, z), k = r ? radius(r) / r : scale; return [mid + x * k, mid + z * k]; };
  function mapPick(e) {
    const b = panel.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * size, py = (e.clientY - b.top) / b.height * size;
    let best = -1, bd = 34; MAP_GO.forEach((d, i) => { const [x, y] = mapXY(d[0], d[1]), q = hypot(x - px, y - py); if (q < bd) { bd = q; best = i; } });
    return best;
  }
  function mapGo(i) {
    const [x, z, yaw, name] = MAP_GO[i];
    if (typeof DRG !== 'undefined') DRG.on = 0;
    if (!HERO.on) heroMode(1);
    heroPlace(x, z, yaw); HERO.vx = HERO.vz = HERO.vy = 0;
    if (HERO.ride) gatPlace(x, z, yaw);
    toggle(); heroSay(name);
  }
  function paint() {
    sheet.width = sheet.height = size * 3; panel.width = panel.height = size * 2;
    panel.id = 'mapPanel';
    panel.hidden = true;
    panel.addEventListener('pointermove', (e) => { hover = mapPick(e); panel.style.cursor = hover >= 0 ? 'pointer' : 'default'; });
    panel.addEventListener('pointerdown', (e) => { e.stopPropagation(); const i = mapPick(e); if (i >= 0) mapGo(i); });
    panel.setAttribute('aria-label', 'Mappa del castello, nord in alto');
    document.getElementById('c').after(panel); // under the HUD and the hero's buttons
    ctx = panel.getContext('2d');
    ctx.scale(2, 2);
    const g = sheet.getContext('2d');
    g.scale(3, 3);
    g.translate(mid, mid);
    const sea = '#183036', land = '#694d33', gold = '#e9b86e';
    function fill(color, edge = '#ae8249') {
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = edge;
      g.lineWidth = 1;
      g.stroke();
    }
    function disc(x, y, r, color) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      fill(color);
    }
    function ring(boundary, color) {
      g.beginPath();
      for (let i = 0; i < 720; i++) {
        const a = i * TAU / 720, r = radius(boundary(a));
        g.lineTo(r * cos(a), r * sin(a));
      }
      g.closePath();
      fill(color);
    }
    function label(name, x, y, align = 'center') {
      g.font = 'bold 21px Georgia, serif';
      g.textAlign = align;
      g.lineJoin = 'round';
      g.lineWidth = 5;
      g.strokeStyle = '#23190f';
      g.strokeText(name, x, y);
      g.fillStyle = '#ffe4ad';
      g.fillText(name, x, y);
    }
    g.fillStyle = sea;
    g.fillRect(-mid, -mid, size, size);
    ring(coastR, land);
    g.beginPath();
    for (let z = RIV_MOUTH.z; z >= river().zh; z -= RIV_DZ) {
      const x = riverX(z), r = hypot(x, z), k = radius(r) / r;
      g.lineTo(x * k, z * k);
    }
    g.strokeStyle = sea;
    g.lineWidth = 3;
    g.stroke();
    for (const boundary of [RB.out, RB.gar, RB.cho, RB.chi, RB.mid, RB.civ, RB.moat])
      ring(boundary, [RB.gar, RB.chi, RB.civ].includes(boundary) ? land : sea);

    g.strokeStyle = gold;
    g.lineWidth = 2 * SPOKE_W * scale;
    g.beginPath();
    for (const a of SPOKES) {
      const r = HARB_R * scale;
      g.moveTo(0, 0);
      g.lineTo(r * cos(a), r * sin(a));
    }
    g.moveTo(0, HARB_R * scale);
    g.lineTo(0, bridgeStart * scale);
    g.stroke();
    disc(0, 608 * scale, 16 * scale, gold); // round pier head in city.js
    g.fillStyle = '#ffdc94';
    g.fillRect(-SPOKE_W * scale, bridgeStart * scale, 2 * SPOKE_W * scale, (bridgeEnd - bridgeStart) * scale);
    for (const a of TOWERS) disc(TOWER_R * scale * cos(a), TOWER_R * scale * sin(a), 5, gold);
    for (const [r] of [...PT].reverse()) disc(0, 0, r * scale, '#493120');

    const shade = g.createRadialGradient(0, 0, 60, 0, 0, 400);
    shade.addColorStop(0, '#db923514');
    shade.addColorStop(1, '#1c100be8');
    g.fillStyle = shade;
    g.fillRect(-mid, -mid, size, size);
    g.strokeStyle = '#b78a50';
    g.strokeRect(-292, -292, 584, 584);
    for (const [[x, z], name] of [[[0, 0], 'Castello'], [ROCCA, "Rocca d'Avorio"], [SERPI, 'Fortezza delle Serpi']]) {
      const r = hypot(x, z), k = r ? radius(r) / r : scale;
      g.save();
      g.translate(x * k, z * k);
      g.beginPath();
      g.rect(-12, -9, 6, 18);
      g.rect(6, -9, 6, 18);
      g.rect(-6, -3, 12, 12);
      g.rect(-3, -13, 6, 10);
      fill(gold, '#513018');
      g.restore();
      if (r) label(name, x < 0 ? -275 : 275, z * k - 24, x < 0 ? 'left' : 'right');
      else label(name, 27, -16, 'left');
    }
    { const k = radius(hypot(JUNGLE[0], JUNGLE[1])) / hypot(JUNGLE[0], JUNGLE[1]); disc(JUNGLE[0] * k, JUNGLE[1] * k, JUNGLE[2] * k, '#1f5a2c'); disc(TEMPLE[0] * k, TEMPLE[1] * k, 4, gold); label('Giungla di Smeraldo', JUNGLE[0] * k, JUNGLE[1] * k + JUNGLE[2] * k + 14); } // jungle.js
    label('Molo sud', 18, (bridgeStart + bridgeEnd) * scale / 2, 'left');
    label('▲', 0, -258);
    label('N', 0, -234);
    label('Tocca una stella per andarci', 0, 271);
  }
  function draw() {
    ctx.drawImage(sheet, 0, 0, size, size);
    MAP_GO.forEach((d, i) => {
      const [x, y] = mapXY(d[0], d[1]), h = i === hover, r = h ? 13 : 9;
      ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + q * cos(a), y + q * sin(a)); } ctx.closePath();
      ctx.fillStyle = h ? '#fff2c4' : '#f2c14e'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a2108'; ctx.stroke();
      if (h) { ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#23190f'; ctx.strokeText(d[3], x, y - 18); ctx.fillStyle = '#fff2c4'; ctx.fillText(d[3], x, y - 18); }
    });
    if (GAT.met && !HERO.ride) { const gr = hypot(GAT.x, GAT.z), gk = gr ? radius(gr) / gr : scale; ctx.beginPath(); ctx.arc(mid + GAT.x * gk, mid + GAT.z * gk, 6, 0, TAU); ctx.fillStyle = '#e8a23a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2a1606'; ctx.stroke(); }
    const { x, z, yaw } = HERO, r = hypot(x, z), k = r ? radius(r) / r : scale;
    ctx.save();
    ctx.translate(mid + x * k, mid + z * k);
    ctx.rotate(yaw); // hero.js: atan2(vx, -vz)
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, 11);
    ctx.lineTo(0, 6);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fillStyle = '#8dfff3';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#081818';
    ctx.stroke();
    ctx.restore();
    frame = requestAnimationFrame(draw);
  }
  // the little map, always in the top right corner while playing: north up, about 170 m round the hero (or the
  // camera in flight), with Gattaglia, the shadows, Graffiombra and the stars of the places
  const mini = document.getElementById('miniMap'), mc = mini && mini.getContext('2d');
  function miniDraw() {
    requestAnimationFrame(miniDraw);
    if (!mc || !document.body.classList.contains('g')) return;
    if (!ctx) paint();
    mini.classList.toggle('off', frame !== undefined);
    if (frame !== undefined) return;
    const W = mini.width, R = W / 2, hx = HERO.on ? HERO.x : F[CX], hz = HERO.on ? HERO.z : F[CZ];
    const [cx, cy] = mapXY(hx, hz), span = 46; // sheet units shown round the centre (about 170 m in the city)
    mc.save(); mc.clearRect(0, 0, W, W); mc.beginPath(); mc.arc(R, R, R, 0, TAU); mc.clip();
    mc.fillStyle = '#183036'; mc.fillRect(0, 0, W, W);
    mc.drawImage(sheet, (cx - span) * 3, (cy - span) * 3, span * 6, span * 6, 0, 0, W, W);
    const k = W / (2 * span), at = (x, z) => { const [px, py] = mapXY(x, z); return [(px - cx) * k + R, (py - cy) * k + R]; };
    const dot = (x, z, r, c) => { const [px, py] = at(x, z); if (hypot(px - R, py - R) > R - r) return; mc.beginPath(); mc.arc(px, py, r, 0, TAU); mc.fillStyle = c; mc.fill(); mc.lineWidth = 2; mc.strokeStyle = '#120a04'; mc.stroke(); };
    MAP_GO.forEach((d) => dot(d[0], d[1], 6, '#f2c14e'));
    if (GAT.met && !HERO.ride) dot(GAT.x, GAT.z, 9, '#e8a23a');
    for (const f of FOES.list) if (f.st >= 1 && f.st <= 3) dot(f.x, f.z, 7, '#e0322a');
    if (PAN.st >= 1 && PAN.st <= 4) dot(PAN.x, PAN.z, 9, '#7a3cff');
    mc.translate(R, R); mc.rotate(HERO.on ? HERO.yaw : F[YAW]);
    mc.beginPath(); mc.moveTo(0, -16); mc.lineTo(11, 12); mc.lineTo(0, 6); mc.lineTo(-11, 12); mc.closePath();
    mc.fillStyle = '#8dfff3'; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#081818'; mc.stroke();
    mc.restore();
    mc.font = 'bold 26px Georgia, serif'; mc.textAlign = 'center'; mc.lineWidth = 5; mc.strokeStyle = '#23190f'; mc.strokeText('N', R, 30); mc.fillStyle = '#ffe4ad'; mc.fillText('N', R, 30);
  }
  if (mc) requestAnimationFrame(miniDraw);
  function toggle() {
    if (!ctx) paint();
    panel.hidden = frame !== undefined;
    button.setAttribute('aria-pressed', String(!panel.hidden));
    if (panel.hidden) {
      cancelAnimationFrame(frame);
      frame = undefined;
    } else draw();
  }
  button.onclick = () => { toggle(); document.getElementById('d').click(); };
  return toggle;
})();
