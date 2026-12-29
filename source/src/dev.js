// development tools: dev.html only (npm run build:dev)
// F: fly the scripted 60 s path; B: the same flight as a benchmark; F, B or 1-6 stop a flight
// for tools/shot.mjs (?auto=1): __shot() stills and fly-through frames, __bench() benchmark, __stats() GPU time per stage
{
  window.__x = (c) => eval(c); // tools: run a line inside the page's scope
  const LOGN = 1 << 16, logFrame = new Float32Array(LOGN), logGpu = new Float32Array(LOGN);
  let flying = false, bench = false, nFrame = 0, nGpu = 0, seenGpu = 0, tPrev = 0, finish = null, late = '';
  const stop = () => { flying = bench = false; };
  const st = (a, n) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); let sum = 0; for (const v of s) sum += v; return `avg ${(sum / n).toFixed(2)}  p99 ${s[min(n - 1, floor(n * 0.99))].toFixed(2)}  max ${s[n - 1].toFixed(2)} ms`; };
  const report = () => {
    const over = Array.from(logFrame.subarray(0, nFrame)).filter((v) => v > 16.7).length;
    const s = `Fly-through ${W}x${H}, ${nFrame} frames in ${FLYT} s (${(nFrame / FLYT).toFixed(1)} fps)\nframe  ${st(logFrame, nFrame)}  ·  frames over 16.7 ms: ${over}${late}  ·  long main-thread tasks: ${longN} (max ${longMax.toFixed(0)} ms)\nGPU  ${nGpu ? st(logGpu, nGpu) : 'timestamp-query unavailable'}`;
    info.textContent = s; if (finish) { finish(s); finish = null; }
  };
  // main-thread tasks over 50 ms during a benchmark: own stalls vs frames the browser delivered late
  let longN = 0, longMax = 0;
  try { new PerformanceObserver((l) => { if (bench) for (const e of l.getEntries()) { longN++; longMax = max(longMax, e.duration); } }).observe({ entryTypes: ['longtask'] }); } catch {}
  const draw = render;
  render = () => {
    if (flying) {
      const now = performance.now(), dtr = now - tPrev; tPrev = now;
      F[FLT] += F[DT]; flyAt(); F[VX] = F[VY] = F[VZ] = 0;
      if (bench && F[FLT] > 0.5) { if (dtr > 16.7) late += ` ${dtr.toFixed(1)} ms at ${F[FLT].toFixed(1)} s;`; if (nFrame < LOGN) logFrame[nFrame++] = dtr; if (gpuN !== seenGpu && nGpu < LOGN) { seenGpu = gpuN; logGpu[nGpu++] = gpuMs[NP]; } }
      if (soak) { if (nSoak++ > 30 && now - soakT0 > 3000 && dtr > soakMs) { performance.mark('stall'); soakLog.push(`${dtr.toFixed(0)} ms at ${((now - soakT0) / 1000).toFixed(1)} s (path ${F[FLT].toFixed(1)} s, camera ${F[CX].toFixed(0)},${F[CY].toFixed(0)},${F[CZ].toFixed(0)})`); } if (F[FLT] >= FLYT) { F[FLT] = 0; F[RESET] = 1; } }
      else if (F[FLT] >= FLYT) { if (bench) report(); stop(); }
    }
    draw();
  };
  // soak (tools/soak.mjs): the flight looped for o.s seconds; frames later than o.ms are listed and performance.mark'ed
  let soak = false, soakMs = 25, soakT0 = 0, nSoak = 0, looping = false; const soakLog = [];
  window.__stalls = () => soakLog.length; window.__stallList = () => soakLog.join('; ');
  // toggle the stats text and the GPU timing readback separately, to tell which causes a stall
  window.__panel = (text, timings) => { hud = !!text; tsOn = !!timings && hasTS; info.textContent = ''; return `text ${hud} · timings ${tsOn}`; };
  window.__soak = (o) => new Promise((res) => {
    soakMs = o.ms || 25; soakLog.length = 0; nSoak = 0; soakT0 = performance.now(); menu = false; hud = false; tsOn = hasTS && !!o.ts;
    flying = soak = true; bench = false; F[FLT] = 0; F[RESET] = 1; tPrev = soakT0;
    if (!looping) { looping = true; requestAnimationFrame((t) => { F[LAST] = t; requestAnimationFrame(frame); }); }
    setTimeout(() => { soak = flying = false; res(`soak ${o.s} s at ${W}x${H}: ${nSoak} frames (${(nSoak / o.s).toFixed(1)} fps), ${soakLog.length} over ${soakMs} ms${soakLog.length ? ': ' + soakLog.join('; ') : ''}`); }, o.s * 1000);
  });
  const start = (b) => { flying = true; bench = b; F[FLT] = 0; F[RESET] = 1; nFrame = nGpu = 0; late = ''; tPrev = performance.now(); if (b) { hud = false; tsOn = hasTS && benchTS; info.textContent = ''; } };
  let benchTS = !QP.has('nots'); // ?nots: benchmark without reading GPU timings back
  addEventListener('keydown', (e) => {
    if (menu || e.repeat) return;
    if (e.code === 'KeyF' || e.code === 'KeyB') { if (flying) stop(); else start(e.code === 'KeyB'); } else if (/Digit[1-9]/.test(e.code)) stop();
  });
  const c2 = document.createElement('canvas');
  const grab = (crop) => {
    if (!crop) return canvas.toDataURL('image/png');
    c2.width = crop[2]; c2.height = crop[3]; c2.getContext('2d').drawImage(canvas, crop[0], crop[1], crop[2], crop[3], 0, 0, crop[2], crop[3]);
    return c2.toDataURL('image/png');
  };
  // the hero walked by script: { n frames, mf, mr, run, jumpAt: [frames], yaw (camera) } -> his track every 30 frames
  // shadow soldiers placed by hand: [{ x, z, st, t, ph }] relative to the hero (st as in foes.js); returns hearts and count
  window.__foes = (arr, hearts) => { arr.forEach((o, i) => { const f = FOES.list[i]; Object.assign(f, { st: o.st ?? 2, x: HERO.x + o.x, z: HERO.z + o.z, t: o.t ?? 0, ph: o.ph ?? 0, hp: 2, hit: o.hit ?? 0, blk: o.blk ?? 0, stun: o.stun ?? 0, heavy: o.heavy ?? 0 }); f.y = heroFloor(f.x, f.z, HERO.y + 2); f.yaw = atan2(HERO.x - f.x, -(HERO.z - f.z)); }); if (hearts !== undefined) FOES.hearts = hearts; FOES.beaten = 7; FOES.on = 1; foesHud(); return [FOES.hearts, FOES.beaten]; };
  // the shadows' game run by script for n frames, the hero swinging every `swing` frames: [hearts, beaten, alive, daze]
  window.__foeSim = (n, swing) => { heroPlace(0, 236, 0); HERO.on = 1; foesOn(1); const out = [];
    for (let i = 0; i < n; i++) { F[TIME] += 1 / 60; if (swing && i % swing === 0) HERO.swingQ = 1; const fo = FOES.list.find((f) => f.st === 2 || f.st === 3); if (fo) HERO.camYaw = atan2(fo.x - HERO.x, -(fo.z - HERO.z)); heroStep(1 / 60, F[TIME], 0, 0, 0, 0, 0); HERO.yaw = HERO.camYaw; foesStep(1 / 60, F[TIME]); if (i % 300 === 0) out.push([FOES.hearts, FOES.beaten, FOES.list.filter((f) => f.st).length, FOES.daze]); }
    return out; };
  // Gattaglia by script: the hero walks n frames (mf), optionally riding; returns [hero x z, tiger x z, met, ride, sit]
  window.__gatSim = (n, mf, ride) => { heroPlace(0, 236, 0); HERO.on = 1; gatPlace(5, 224, PI); GAT.met = 0; HERO.ride = 0; const out = []; if (ride) heroPlace(5, 226.5, 0);
    for (let i = 0; i < n; i++) { F[TIME] += 1 / 60; if (ride && i === 60) gatRide(); heroStep(1 / 60, F[TIME], 0, 0, i < 120 ? 0 : mf, 0, ride ? 1 : 0); HERO.camYaw = 0; gatStep(1 / 60, F[TIME]); if (i % 120 === 0) out.push([HERO.x, HERO.z, GAT.x, GAT.z].map((v) => +v.toFixed(1)).concat([GAT.met, HERO.ride, +GAT.sit.toFixed(2)])); }
    toggleMappa(); const shown = !document.getElementById('mapPanel').hidden; toggleMappa(); out.push(['mappa', shown]); return out; };
  window.__js = (s) => eval(s);
  // the jungle by script: Graffiombra comes, the hero turns to her and swings every `swing` frames; then the pieces
  window.__panSim = (n, swing) => { heroPlace(-640, -20, 0); HERO.on = 1; HERO.ride = 0; FOES.hearts = 5; PAN.st = 0; PAN.away = -1e9; PAN.inT = 0; const out = [];
    for (let i = 0; i < n; i++) { F[TIME] += 1 / 60; if (swing && i % swing === 0 && PAN.st >= 2) HERO.swingQ = 1; if (PAN.st) HERO.camYaw = atan2(PAN.x - HERO.x, -(PAN.z - HERO.z)); heroStep(1 / 60, F[TIME], 0, 0, 0, 0, 0); if (PAN.st) HERO.yaw = HERO.camYaw; foesStep(1 / 60, F[TIME]); panStep(1 / 60, F[TIME]); if (i % 120 === 0) out.push([PAN.st, PAN.hp, FOES.hearts, +hypot(PAN.x - HERO.x, PAN.z - HERO.z).toFixed(1)]); }
    gatGot = 0; const got = []; for (const p of PIECES) { heroPlace(TEMPLE[0] + p[0], TEMPLE[1] + p[1], 0); got.push(+(HERO.y - JY).toFixed(1)); piecesStep(); } out.push(['pezzi', gatGot, got]); return out; };
  window.__heroRun = (o) => {
    const out = []; if (o.at) heroPlace(o.at[0], o.at[1], o.yaw || 0); HERO.on = 1; HERO.camYaw = o.yaw || 0;
    for (let i = 0; i < o.n; i++) { if (o.jumpAt && o.jumpAt.includes(i)) HERO.jumpQ = 1; F[TIME] += 1 / 60; heroStep(1 / 60, F[TIME], 0, 0, o.mf || 0, o.mr || 0, o.run || 0); HERO.camYaw = o.yaw || 0; if (i % 30 === 0) out.push([HERO.x, HERO.y, HERO.z].map((v) => +v.toFixed(2))); }
    return out;
  };
  window.__shot = async (o) => {
    const out = [], dt = o.dt || 1 / 60, n = o.frames || 40;
    if (o.time !== undefined) F[TIME] = o.time;
    // events: { storm 0-1, drag: seconds into the flight, war: seconds into the battle, warW } at the shot's end
    if (o.ev) { const te = F[TIME] + n * dt; EV.storm = EV.stormOn = o.ev.storm || 0; EV.dragT = o.ev.drag === undefined ? -1e9 : te - o.ev.drag; EV.warOn = o.ev.war !== undefined; EV.warW = o.ev.warW === undefined ? (EV.warOn ? 1 : 0) : o.ev.warW; EV.warT = EV.warOn ? te - o.ev.war : -1e9; EV.last = F[TIME]; }
    if (o.fly !== undefined) {
      // approach along the path so the history matches a real flight
      for (let i = n; i >= 0; i--) { F[FLT] = o.fly - i * dt; flyAt(); F[TIME] += dt; if (i === n) F[RESET] = 1; draw(); if (i && i % 8 === 0) await Q.onSubmittedWorkDone(); }
      out.push(grab(o.crop));
      if (o.pair) { F[FLT] = o.fly + dt; flyAt(); F[TIME] += dt; draw(); out.push(grab(o.crop)); }
    } else {
      if (o.pose !== undefined) lookAt(...POSES[o.pose]); else if (o.cam) lookAt(...o.cam);
      // the hero: { x, z, yaw, camYaw, camPitch, walk (m/s), swing (0-1), power (seconds into it), air } placed, the camera behind him
      if (o.hero) { const h = o.hero; heroPlace(h.x, h.z, h.yaw || 0); HERO.on = 1; HERO.camYaw = h.camYaw ?? h.yaw ?? 0; HERO.camPitch = h.camPitch ?? -0.12; HERO.camD = h.camD || 6; HERO.pT = h.power === undefined ? -1e9 : F[TIME] + n * dt - h.power; HERO.swing = h.swing ?? -1; HERO.wave = h.wave ?? -1; HERO.move = h.move ?? 0; HERO.guard = h.guard ?? 0; HERO.guardOn = h.guard ? 1 : 0; HERO.sparkT = h.spark ?? -1; }
      if (o.foes) window.__foes(o.foes, o.hearts);
      // Gattaglia: { x, z (from the hero), yaw, ride, arm, sit, look, sp (0-1, her trot), air }
      const gt = o.gat; if (gt) { GAT.met = 1; GAT.arm = gt.arm ? 1 : 0; HERO.ride = gt.ride ? 1 : 0; if (gt.ride) gatPlace(HERO.x, HERO.z, HERO.yaw); else gatPlace(HERO.x + (gt.x || 0), HERO.z + (gt.z || 0), gt.yaw ?? 0); }
      // Graffiombra: { x, z (from the hero), yaw, st, sp, air }
      const pn = o.pan; const pfix = () => { if (!pn) return; Object.assign(PAN, { st: pn.st ?? 2, x: HERO.x + pn.x, z: HERO.z + pn.z, yaw: pn.yaw ?? 0, sp: pn.sp || 0, ph: F[TIME] * (pn.sp || 0) * 9, ground: pn.air ? 0 : 1, t: pn.t ?? 0.3, hit: 0 }); PAN.y = heroFloor(PAN.x, PAN.z, HERO.y + 2) + (pn.air || 0); };
      const gfix = () => { if (!gt) return; if (!gt.ride) { gatPlace(GAT.x, GAT.z, GAT.yaw); GAT.sp = gt.sp || 0; GAT.ph = F[TIME] * (gt.sp || 0) * 9; GAT.ground = gt.air ? 0 : 1; } GAT.sit = gt.sit || 0; GAT.look = gt.look || 0; if (gt.stand !== undefined) { GAT.stand = gt.stand; GAT.standT = gt.stand ? 9 : 0; } if (gt.claw !== undefined) GAT.claw = gt.claw; if (gt.tf !== undefined) { GAT.tf = gt.tf; GAT.arm = gt.tf >= 1.2 ? 1 : 0; GAT.grow = gt.grow ?? 1; } };
      // riding the dragon: { y (above the hero), yaw, mf, mr, fire (frames before the end) }
      const dr = o.drg; if (dr) { HERO.on = 1; DRG.on = 0; drgMount(); DRG.y += dr.y || 0; DRG.yaw = dr.yaw ?? DRG.yaw; DRG.camYaw = DRG.yaw; DRG.pitch = 0; DRG.camD = dr.camD; }
      for (let i = 0; i < n; i++) { F[TIME] += dt; if (dr) { if (dr.fire && i === n - dr.fire) HERO.swingQ = 1; const c = drgStep(dt, F[TIME], 0, 0, dr.mf || 0, dr.mr || 0, 0); F[CX] = c[0]; F[CY] = c[1]; F[CZ] = c[2]; F[YAW] = c[3]; F[PIT] = c[4]; draw(); if (i % 8 === 7) await Q.onSubmittedWorkDone(); continue; } if (o.hero) { const h = o.hero; if (h.swing !== undefined) HERO.swing = h.swing; const c = heroStep(dt, F[TIME], 0, 0, h.walk ? 1 : 0, 0, (h.walk || 0) > 4); HERO.camYaw = h.camYaw ?? h.yaw ?? 0; if (h.air) { HERO.ground = 0; HERO.y += 0; } F[CX] = c[0]; F[CY] = c[1]; F[CZ] = c[2]; F[YAW] = c[3]; F[PIT] = c[4]; } pfix(); if (gt) { const sx = GAT.x, sz = GAT.z, sy = GAT.yaw; gatStep(dt, F[TIME]); if (!gt.ride) { GAT.x = sx; GAT.z = sz; GAT.yaw = sy; } gfix(); } draw(); if (i < n - 1 && i % 8 === 7) await Q.onSubmittedWorkDone(); }
      out.push(grab(o.crop));
    }
    await Q.onSubmittedWorkDone();
    return out;
  };
  // temporal stability: the camera creeps along o.move per frame at 180 fps; returns mean green-channel change per pixel,
  // the share changing by > 6 levels (visible shimmer), and a map of them (white = 24+ levels)
  window.__flicker = async (o) => {
    const dt = 1 / 180, mv = o.move || [0.01, 0, 0.004], n = o.frames || 90, N = W * H, acc = new Float32Array(N), K = 10;
    if (o.time !== undefined) F[TIME] = o.time;
    if (o.pose !== undefined) lookAt(...POSES[o.pose]); else lookAt(...o.cam);
    const step = () => { F[CX] += mv[0]; F[CY] += mv[1]; F[CZ] += mv[2]; F[TIME] += dt; draw(); };
    for (let i = 0; i < n; i++) { step(); if (i % 8 === 7) await Q.onSubmittedWorkDone(); }
    c2.width = W; c2.height = H; const g = c2.getContext('2d', { willReadFrequently: true }); let prev = null;
    for (let k = 0; k <= K; k++) { step(); g.drawImage(canvas, 0, 0); const d = g.getImageData(0, 0, W, H).data; if (prev) for (let i = 0; i < N; i++) acc[i] += abs(d[i * 4 + 1] - prev[i * 4 + 1]); prev = d; }
    let sum = 0, hot = 0; const im = g.createImageData(W, H);
    for (let i = 0; i < N; i++) { const a = acc[i] / K; sum += a; if (a > 6) hot++; const v = min(255, a * 10.6); im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    return [`mean ${(sum / N).toFixed(3)}  hot ${(hot / N * 100).toFixed(2)}%`, c2.toDataURL('image/png')];
  };
  // starts after 2 s of ordinary frames, like a session already running
  window.__bench = () => new Promise((res) => { finish = res; menu = false; F[FLT] = 0; flyAt(); requestAnimationFrame((t) => { F[LAST] = t; requestAnimationFrame(frame); }); setTimeout(() => start(true), 2000); });
  // peak speed and turn rate of the path (limits: 80 m/s, 40 deg/s), and its lowest clearance over ground or water
  // (bridges, buildings, trees not counted)
  const groundY = (x, z) => { const r = hypot(x, z); if (r < 58) return 40; if (r < 70.5) return 30; if (r < 85) return 20; const zn = zoneOf(x, z); return zn === 8 ? max(terrainH(x, z), 0) : zn % 2 ? WATER : LAND; };
  window.__path = () => {
    let vm = 0, wm = 0, px = 0, py = 0, pz = 0, pa = 0, lo = 1e9, lt = 0;
    for (let i = 0; i <= 3600; i++) {
      F[FLT] = i / 60; flyAt(); if (i) { vm = max(vm, hypot(F[CX] - px, F[CY] - py, F[CZ] - pz) * 60); wm = max(wm, abs(angd(F[YAW], pa)) * 60 / DEG); } px = F[CX]; py = F[CY]; pz = F[CZ]; pa = F[YAW];
      const c = py - groundY(px, pz); if (c < lo) { lo = c; lt = i / 60; }
    }
    return `path: peak speed ${vm.toFixed(1)} m/s, peak yaw rate ${wm.toFixed(1)} deg/s, lowest ${lo.toFixed(1)} m above ground or water (at ${lt.toFixed(1)} s)`;
  };
  // leaf atlas as the materials see it, over a wall colour (best at --w 2048 --h 1536)
  window.__atlas = () => {
    const m = mod(W_FS + /*wgsl*/`@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler;
@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / vec2f(${W}., ${H}.); let c = textureSampleLevel(t, s, uv, 0.); let g = fract(uv * vec2f(4., 3.));
  var bg = vec3f(.78, .76, .7); if (min(g.x, g.y) < .004) { bg = vec3f(.3); }
  var col = mix(vec3f(.36, .5, .14), vec3f(.16, .36, .2), c.b) * (.45 + .75 * c.r); if (c.g > .5) { col = vec3f(.85, .3, .55) * (.6 + .5 * c.r); }
  return vec4f(mix(bg, col, step(.5, c.a)), 1.);
}`, 'atlas'), e = device.createCommandEncoder();
    const r = e.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
    r.setPipeline(fsPipe(m, lBlit, FMT)); r.setBindGroup(0, blitBG(mipView(tLeaf, 0))); r.draw(3); r.end(); Q.submit([e.finish()]);
    return canvas.toDataURL('image/png');
  };
  // per view, what the last frame drew: instances and triangles by kind, and the heaviest (type, LOD) slots,
  // read back from the cull pass's indirect draw arguments
  window.__count = async () => {
    const KN = ['solid', 'leaf', 'crystal', 'glass', 'water', 'cascade'], out = [];
    for (const [v, name, skip] of [[V_MAIN, 'main', 0], [V_MIR, 'mirror', NO_MIRROR], [V_SH, 'shadow', NO_NEAR | NO_SHADOW]]) {
      const rb = device.createBuffer({ size: argData.byteLength, usage: BU.MAP_READ | BU.COPY_DST }), e = device.createCommandEncoder();
      e.copyBufferToBuffer(bArgs[v], 0, rb, 0, argData.byteLength); Q.submit([e.finish()]); await rb.mapAsync(GPUMapMode.READ);
      const a = new Uint32Array(rb.getMappedRange()), by = {}, top = []; let tot = 0;
      slots.forEach((s, i) => { if (s.flags & skip || (v === V_SH && s.kind > K.LEAF)) return; const n = a[i * 5 + 1], t = n * s.mesh.ni / 3, k = KN[s.kind]; by[k] = by[k] || [0, 0]; by[k][0] += n; by[k][1] += t; tot += t; if (n) top.push([t, `${n}x${s.mesh.ni / 3}(${k[0]}${s.lod})`]); });
      top.sort((p, q) => q[0] - p[0]);
      out.push(`${name}: ${(tot / 1e6).toFixed(2)} M tris · ` + Object.entries(by).map(([k, c]) => `${k} ${c[0]} inst ${(c[1] / 1e6).toFixed(2)} M`).join(' · ') + '\n   top: ' + top.slice(0, +QP.get('top') || 9).map((t) => t[1]).join('  '));
      rb.unmap(); rb.destroy();
    }
    return out.join('\n');
  };
  // collision tests. __surf("x,z,y;..."): floor and ceiling there (y decides on or under a bridge).
  // __ram("x,y,z,dx,dy,dz,speed,seconds;..."): push the camera at 180 steps/s; where it ends and the floor there.
  // __hard(): the first domes, halls and villas the collision knows
  window.__hard = () => `domes ${Array.from(HD.slice(0, 6)).map((v) => v.toFixed(1))} | halls ${Array.from(HH.slice(0, 8)).map((v) => v.toFixed(2))} | villas ${HV.length / 7}: ${Array.from(HV.slice(0, 14)).map((v) => v.toFixed(2))} | shape 0: ${Array.from(HS.slice(HV[6] * 9, HV[6] * 9 + 9)).map((v) => v.toFixed(2))}`;
  window.__surf = (s) => s.split(';').map((p) => { const [x, z, y] = p.split(',').map(Number); surfaceAt(x, z, y === undefined ? 1e9 : y); return `floor ${COL[0].toFixed(2)}${COL[1] < 1e8 ? ' ceiling ' + COL[1].toFixed(2) : ''}${COL[2] ? ' natural' : ''}`; }).join(' | ');
  window.__ram = (s) => s.split(';').map((p) => {
    const [x, y, z, dx, dy, dz, sp, secs] = p.split(',').map(Number), l = hypot(dx, dy, dz), n = round(secs * 180), dt = 1 / 180;
    F[CX] = x; F[CY] = y; F[CZ] = z; const t0 = performance.now();
    for (let i = 0; i < n; i++) { const px = F[CX], py = F[CY], pz = F[CZ]; F[VX] = dx / l * sp; F[VY] = dy / l * sp; F[VZ] = dz / l * sp; F[CX] += F[VX] * dt; F[CY] += F[VY] * dt; F[CZ] += F[VZ] * dt; collide(px, py, pz); }
    const us = (performance.now() - t0) * 1000 / n; surfaceAt(F[CX], F[CZ], F[CY]);
    return `-> ${F[CX].toFixed(1)}, ${F[CY].toFixed(2)}, ${F[CZ].toFixed(1)} · moved ${hypot(F[CX] - x, F[CZ] - z).toFixed(1)} m of ${(sp * secs * hypot(dx, dz) / l).toFixed(1)} · floor there ${COL[0].toFixed(2)} · ${us.toFixed(2)} us a step`;
  }).join('\n');
  // land height under "x,z;x,z;..."
  window.__ground = (s) => s.split(';').map((p) => { const [x, z] = p.split(',').map(Number); return terrainH(x, z).toFixed(1); }).join(' ');
  window.__stats = () => PASSES.map((p, i) => `${p} ${gpuMs[i].toFixed(2)}`).join('  ') + `  | total ${gpuMs[NP].toFixed(2)} ms`;
  if (AUTO) tsOn = hasTS;
  window.__ready = true;
}
