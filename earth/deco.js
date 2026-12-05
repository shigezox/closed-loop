// ===== 水槽の飾り（流木・カキ殻・水草）：買うたびに形がランダムな1個が増え、ドラッグで好きな場所へ。積み木のように上に重ねられる =====
// 位置は水槽の横幅に対する割合 u（中心）と、砂利の面からの高さ v（120cm水槽の座標で）。小さい水槽では全体が縮む
const DECO_REF = 440;
function decoRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function plantN(S) { if (!S.plantN) S.plantN = { vallis: 0, anubias: 0 }; return S.plantN; }
function coverEff(S) { const p = plantN(S); return Math.min(3, coverN(S) + 0.25 * (p.vallis + p.anubias)); } // 隠れ家の効き（流木1本＝1、水草1つ＝0.25、上限3）
// 数を合わせる：流木＝coverN、カキ殻＝袋の数、水草＝買った数。足りなければランダムな形で足し、多ければ消す
function decoSync(S) {
  if (!S.deco) { S.deco = []; if (coverN(S) > 0 && S.plantN == null) S.plantN = { vallis: 2, anubias: 1 }; } // 前の保存：昔の見た目に近い水草を付けておく
  const want = { wood: coverN(S), shell: Math.ceil((S.shell || 0) / 1000 - 1e-6), vallis: plantN(S).vallis, anubias: plantN(S).anubias };
  let added = false;
  for (const k in want) {
    let have = S.deco.filter(d => d.k === k);
    while (have.length > want[k]) { const d = have.shift(); S.deco.splice(S.deco.indexOf(d), 1); have = S.deco.filter(d => d.k === k); }
    for (let n = have.length; n < want[k]; n++) {
      const home = { wood: [0.22, 0.52, 0.8], shell: [0.1, 0.2, 0.3, 0.4], vallis: [0.08, 0.72, 0.9, 0.35], anubias: [0.3, 0.6, 0.45, 0.15] }[k];
      S.deco.push({ k, u: home[n % home.length] + (Math.random() - 0.5) * 0.06, v: 60, s: (Math.random() * 1e9) | 0, f: Math.random() < 0.5 });
      added = true;
    }
  }
  if (added) decoSettle(S);
}
// 形（120cm基準の大きさ）。流木は種から枝ぶりを作る
const DECO_GEOM = {};
function decoGeom(d) {
  const key = d.k + d.s; if (DECO_GEOM[key]) return DECO_GEOM[key];
  const r = decoRng(d.s); let g;
  if (d.k === 'wood') {
    const type = r() < 0.45 ? 'log' : r() < 0.6 ? 'branch' : 'stump', br = [], knots = [], tufts = [];
    if (type === 'log') { // 寝た幹：太い根元から細く反り、上へ枝
      const L = 110 + r() * 70, n = 6, pts = []; let yy = -8 - r() * 4;
      for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([t * L, yy - t * t * (10 + r() * 22)]); yy += (r() - 0.5) * 4; }
      br.push({ pts, w0: 13 + r() * 5, w1: 3 + r() * 3 });
      const nb = 1 + Math.floor(r() * 3);
      for (let b = 0; b < nb; b++) { const i = 1 + Math.floor(r() * (n - 2)), [bx, by] = pts[i], ang = -Math.PI / 2 + (r() - 0.5) * 1.4, len = 22 + r() * 40, q = [[bx, by]];
        for (let k = 1; k <= 3; k++) q.push([bx + Math.cos(ang + (r() - 0.5) * 0.5) * len * k / 3, by + Math.sin(ang) * len * k / 3]); br.push({ pts: q, w0: 6 + r() * 3, w1: 1.5 + r() }); }
      br.push({ pts: [pts[0], [pts[0][0] - 8, pts[0][1] + 5], [pts[0][0] - 13, 0]], w0: 6, w1: 3 });
      for (let i = 0; i < 2; i++) { const p = pts[1 + Math.floor(r() * 4)]; knots.push([p[0] + 3, p[1] + 2, 2 + r() * 1.5]); }
      for (let i = 0; i < n - 1; i++) if (r() < 0.7) tufts.push([pts[i][0] + 6, pts[i][1] - 6, 14 + r() * 22]);
    } else if (type === 'branch') { // 細い枝流木：斜めに倒れ、先が跳ねる
      const L = 80 + r() * 50, pts = []; for (let i = 0; i < 5; i++) { const t = i / 4; pts.push([t * L * 0.75, -3 - t * (30 + r() * 40) - Math.max(0, t - 0.6) * 30]); }
      br.push({ pts, w0: 8 + r() * 3, w1: 2 }); for (let b = 0; b < 2; b++) { const p = pts[1 + Math.floor(r() * 3)], s = r() < 0.5 ? -1 : 1; br.push({ pts: [p, [p[0] + s * 10, p[1] - 6], [p[0] + s * 18, p[1] - 4 - r() * 10]], w0: 3, w1: 1.2 }); }
      knots.push([pts[1][0] + 2, pts[1][1], 1.8]); pts.slice(0, 4).forEach(p => { if (r() < 0.6) tufts.push([p[0], p[1] - 5, 10 + r() * 12]); });
    } else { // 立った切り株
      const hgt = 30 + r() * 40, wd = 10 + r() * 6; br.push({ pts: [[0, 0], [-1 + r() * 2, -hgt * 0.5], [(r() - 0.5) * 6, -hgt]], w0: wd + 3, w1: wd });
      if (r() < 0.6) br.push({ pts: [[0, -hgt * 0.6], [10 + r() * 6, -hgt * 0.8], [16 + r() * 8, -hgt - 8]], w0: 4, w1: 1.5 });
      tufts.push([0, -hgt - 3, wd * 1.6]); g = { top: -hgt };
    }
    let x0 = 1e9, x1 = -1e9, y0 = 0; for (const b of br) for (const [px, py] of b.pts) { x0 = Math.min(x0, px - b.w0); x1 = Math.max(x1, px + b.w0); y0 = Math.min(y0, py - b.w0); }
    const W = x1 - x0, H = -y0 + 3;
    // 原点を箱の下中央へ寄せる
    const ox = -(x0 + x1) / 2; br.forEach(b => b.pts = b.pts.map(([a, c]) => [a + ox, c])); knots.forEach(k => k[0] += ox); tufts.forEach(t => t[0] += ox);
    g = { W, H, br, knots, tufts, anub: r() < 0.35 ? tufts[Math.floor(r() * tufts.length)] : null };
  } else if (d.k === 'shell') g = { W: 46, H: 26 };
  else if (d.k === 'vallis') g = { W: 26, H: 70 + r() * 40, n: 4 + Math.floor(r() * 5) };
  else g = { W: 40, H: 34 };
  return DECO_GEOM[key] = g;
}
function woodLayer(d) {
  const key = 'dw' + d.s; if (LAYERS[key]) return LAYERS[key]; const G = decoGeom(d), pad = 4;
  return LAYERS[key] = mkLayer(G.W + pad * 2, G.H + pad, g => { g.translate(G.W / 2 + pad, G.H);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 1, G.W * 0.45, 3, 0, 0, 7); g.fill();
    const dark = '#31200f', base = '#5c3f25', light = '#9b7a52';
    G.br.forEach(b => woodBranch(g, b.pts, b.w0, b.w1, dark, base, light)); G.knots.forEach(k => woodKnot(g, k[0], k[1], k[2]));
    g.fillStyle = 'rgba(60,90,50,.12)'; g.fillRect(-G.W / 2 - pad, -G.H, G.W + pad * 2, G.H); });
}
// 箱（シーン座標）
function decoBox(d, T) { const T0 = T || TANK_RECT, k = T0.w / DECO_REF, G = decoGeom(d), floor = T0.y + T0.h - 14;
  const cx = T0.x + d.u * T0.w, by = floor - d.v * k; return { x: cx - G.W * k / 2, y: by - G.H * k, w: G.W * k, h: G.H * k, cx, by, k }; }
// 積み木：低いものから順に、下にある物の上面（なければ砂利）まで落とす。バリスネリアは根を砂利に差すので必ず底
function decoSettle(S, keepTop) {
  const order = S.deco.slice().sort((a, b) => (a === keepTop) - (b === keepTop) || a.v - b.v), done = [];
  for (const d of order) {
    const G = decoGeom(d); d.u = Math.max(G.W / 2 / DECO_REF, Math.min(1 - G.W / 2 / DECO_REF, d.u));
    let v = 0;
    if (d.k !== 'vallis') for (const o of done) { if (o.k === 'vallis') continue; const Go = decoGeom(o), ov = Math.min(d.u * DECO_REF + G.W * 0.35, o.u * DECO_REF + Go.W * 0.4) - Math.max(d.u * DECO_REF - G.W * 0.35, o.u * DECO_REF - Go.W * 0.4);
      if (ov > 4) { const top = o.v + Go.H * (o.k === 'wood' ? 0.6 : 0.8); if (top <= d.v + 12 || d === keepTop) v = Math.max(v, top); } }
    d.v = v; done.push(d);
  }
  S.deco.sort((a, b) => a.v - b.v);
}
function drawDeco(x, y, w, h, time) {
  decoSync(S); const T = { x, y, w, h };
  const shells = S.deco.filter(d => d.k === 'shell'), partK = Math.max(0.15, ((S.shell || 0) - (shells.length - 1) * 1000) / 1000);
  for (const d of S.deco) {
    const dragging = DECO.drag && DECO.drag.d === d && DECO.drag.moved;
    const b = dragging ? Object.assign(decoBox(d, T), { cx: DECO.drag.x, by: DECO.drag.y }) : decoBox(d, T), k = b.k;
    ctx.save(); ctx.translate(b.cx, b.by); ctx.scale(k * (d.f ? -1 : 1), k); if (dragging) ctx.globalAlpha = 0.8;
    if (d.k === 'wood') { const G = decoGeom(d), L = woodLayer(d); ctx.drawImage(L, -G.W / 2 - 4, -G.H, G.W + 8, G.H + 4);
      G.tufts.forEach(([tx, ty, tw], j) => mossTuft(tx, ty, tw, time, j + d.s % 7)); if (G.anub) anubias(G.anub[0], G.anub[1] + 2, time); }
    else if (d.k === 'shell') { ctx.translate(-20, -18); shellNet(0, 0, d === shells[0] ? partK : 1, d.s % 5); }
    else if (d.k === 'vallis') { const G = decoGeom(d); vallis(0, 0, G.n, G.H, time, d.s % 6); }
    else anubias(0, -2, time);
    ctx.restore();
  }
}
function mossTuft(tx, ty, tw, time, j) {
  const nS = Math.round(tw / 2.2);
  for (let i = 0; i < nS; i++) {
    const u = i / Math.max(1, nS - 1), bx = tx + (u - 0.5) * tw, ang = (u - 0.5) * 1.6 + Math.sin(time * 1.2 + i * 0.9 + j) * 0.08, len = 5 + ((i * 7) % 6) + Math.sin(u * Math.PI) * 3;
    ctx.strokeStyle = i % 3 ? '#3b7a33' : '#56973f'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(bx, ty + 1);
    const ex = bx + Math.sin(ang) * len, ey = ty + 1 - Math.cos(ang) * len; ctx.quadraticCurveTo(bx + Math.sin(ang) * len * 0.5 + 1.5, ty - len * 0.5, ex, ey); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#4a8a3a' : '#2f6428';
    for (let q = 1; q <= 3; q++) { const t = q / 3.5, px = bx + (ex - bx) * t, py = ty + 1 + (ey - ty - 1) * t, side = q % 2 ? 1 : -1; ctx.beginPath(); ctx.ellipse(px + side * 1.3, py, 1.5, 0.7, ang + side * 0.6, 0, 7); ctx.fill(); }
  }
}
// ---- さわる：飾りを押してずらすと持ち上がる。離すとその下の物（なければ砂利）の上に乗る。押すだけならメニュー ----
const DECO = { drag: null, tap: null };
function decoAt(q) { if (!S.deco) return null; for (let i = S.deco.length - 1; i >= 0; i--) { const d = S.deco[i], b = decoBox(d), m = 4; if (q.x > b.x - m && q.x < b.x + b.w + m && q.y > b.y - m && q.y < b.y + b.h + m) return d; } return null; }
function decoBind() {
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (typeof DRAG === 'object' && DRAG.on)) return; const q = sceneFromEvent(e);
    if (fishAt(q.x, q.y) != null) return; const d = decoAt(q); if (!d) return;
    e.stopImmediatePropagation(); const b = decoBox(d);
    DECO.drag = { d, sx: e.clientX, sy: e.clientY, ox: q.x - b.cx, oy: q.y - b.by, x: b.cx, y: b.by, moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  }, true);
  cv.addEventListener('pointermove', e => { const D = DECO.drag; if (!D) return; e.stopImmediatePropagation();
    if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 6) return; D.moved = true;
    const q = sceneFromEvent(e), T = TANK_RECT; D.x = Math.max(T.x + 8, Math.min(T.x + T.w - 8, q.x - D.ox)); D.y = Math.max(T.y + 30, Math.min(T.y + T.h - 14, q.y - D.oy)); }, true);
  const up = e => { const D = DECO.drag; if (!D) return; DECO.drag = null; e.stopImmediatePropagation();
    if (D.moved) { const T = TANK_RECT, k = T.w / DECO_REF; D.d.u = (D.x - T.x) / T.w; D.d.v = Math.max(0, (T.y + T.h - 14 - D.y) / k); S.deco.splice(S.deco.indexOf(D.d), 1); S.deco.push(D.d); decoSettle(S, D.d); decoSettle(S); save(); DECO.tap = null; DECO.eat = performance.now(); }
    else DECO.tap = { d: D.d, q: sceneFromEvent(e) }; };
  cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', e => { DECO.drag = null; }, true);
  cv.addEventListener('click', e => { if (DECO.eat && performance.now() - DECO.eat < 500) { DECO.eat = 0; e.stopImmediatePropagation(); return; } const t = DECO.tap; if (!t) return; DECO.tap = null; e.stopImmediatePropagation(); const i = S.deco.indexOf(t.d); if (i < 0) return;
    const name = { wood: '流木', shell: 'カキ殻のネット', vallis: 'バリスネリア', anubias: 'アヌビアス・ナナ' }[t.d.k];
    sceneMenu(name, [{ a: 'decoflip', i, label: '向きを反対にする' }, { a: 'decotop', i, label: 'いちばん手前に出す' }, { a: 'decohint', label: '動かす', sub: '押したまま好きな場所へずらす。物の上にも重ねられます' }], t.q); }, true);
}
function acOf(S) { if (!S.ac) S.ac = { on: false, set: 24 }; return S.ac; }
var EXTRA_A = { actoggle: () => { const a = acOf(S); a.on = !a.on; addLog(S, a.on ? `エアコンを入れました（${a.set}℃）。` : 'エアコンを切りました。', 'info'); },
  acset: i => { const a = acOf(S); a.set = Math.max(16, Math.min(30, a.set + i)); }, decoflip: i => { const d = S.deco[i]; if (d) d.f = !d.f; }, decotop: i => { const d = S.deco[i]; if (d) { S.deco.splice(i, 1); S.deco.push(d); } }, decohint: () => {} };
decoBind();

// 部屋のエアコン（壁の上）。押すとメニュー
const AC_RECT = { x: 404, y: 24, w: 116, h: 28 };
function drawAircon(time) {
  const R = AC_RECT, on = acOn(S), y = sceneTopY - 208 + R.y;
  ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(R.x + 3, y + 4, R.w, R.h);
  const g = ctx.createLinearGradient(0, y, 0, y + R.h); g.addColorStop(0, '#fbfbf9'); g.addColorStop(1, '#e4e3df'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(R.x, y, R.w, R.h, 6) : ctx.rect(R.x, y, R.w, R.h); ctx.fill();
  ctx.fillStyle = '#cfcdc8'; ctx.fillRect(R.x + 6, y + R.h - 8, R.w - 12, 3); // 吹き出し口
  ctx.fillStyle = on ? (roomRaw(S) > S.ac.set ? '#4fa3e0' : '#f08a3c') : '#bbb'; ctx.beginPath(); ctx.arc(R.x + R.w - 10, y + 9, 2, 0, 7); ctx.fill();
  ctx.font = '600 9px ui-monospace,monospace'; ctx.fillStyle = on ? '#4a5a64' : '#aaa'; ctx.textAlign = 'right'; ctx.fillText(on ? S.ac.set + '℃' : '切', R.x + R.w - 16, y + 13); ctx.textAlign = 'left';
  if (on) {
    const col = roomRaw(S) > S.ac.set ? '150,200,240' : '250,180,130';
    for (let i = 0; i < 4; i++) { const ph = (time * 0.5 + i * 0.25) % 1; ctx.strokeStyle = `rgba(${col},${0.35 * (1 - ph)})`; ctx.lineWidth = 1.2; ctx.beginPath();
      const x0 = R.x + 14 + i * 26, y0 = y + R.h + ph * 40; ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + 6, y0 + 6, x0 + 2 + Math.sin(time + i) * 3, y0 + 12); ctx.stroke(); } }
}
// エアコン：クリックで 切 → 18℃ → 19 … → 30℃ → 切 と順に回る（時計と同じ流儀。黒メニューは出さない）
const AC_IN = q => { const R = AC_RECT, y = sceneTopY - 208 + R.y; return q.x >= R.x && q.x <= R.x + R.w && q.y >= y && q.y <= y + R.h + 4; };
cv.addEventListener('click', e => { const q = sceneFromEvent(e); if (!AC_IN(q)) return; e.stopImmediatePropagation();
  const a = acOf(S);
  if (!a.on) { a.on = true; a.set = 18; addLog(S, 'エアコンを入れました（18℃）。', 'info'); }
  else if (a.set >= 30) { a.on = false; addLog(S, 'エアコンを切りました。', 'info'); }
  else a.set = Math.max(18, a.set) + 1;
  renderAll(true); save(); }, true);
cv.addEventListener('mousemove', e => { if (AC_IN(sceneFromEvent(e))) cv.style.cursor = 'pointer'; });
