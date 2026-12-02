// ===== 火星版 第2層：見た目の一新。1部屋・タンク2本・NFTラック2台（3段×4株×2＝24株）。計算（sim）はそのまま =====
// 設備は出発時に確定していて増やせない。地球の道具（ガラス水槽・砂利・流木・餌袋・観葉植物）は出てこない。
const M2 = {
  tank: [{ x: 14, y: 326, w: 164, h: 140 }, { x: 186, y: 326, w: 164, h: 140 }], // 外装（白い樹脂タンク）
  view: [{ cx: 88, cy: 396, r: 42 }, { cx: 260, cy: 396, r: 42 }],                 // 点検窓
  sep: { x: 356, y: 350, w: 36, h: 90 }, mbbr: { x: 400, y: 338, w: 30, h: 114 }, pump: [{ x: 436, y: 434, w: 28, h: 30 }, { x: 436, y: 398, w: 28, h: 30 }],
  rack: [{ x: 470, w: 156 }, { x: 634, w: 156 }, { x: 798, w: 156 }, { x: 962, w: 156 }], chy: [444, 376, 308], top: 240, floor: 470, racks: 4,
  ps: 0.5, // 作物の縮尺（1段の高さに収める）
};
// --- 幾何：ベッド＝チャンネル。b = ラック*3 + 段（0が下段） ---
BEDS.length = 0;
for (let r = 0; r < 4; r++) for (let t = 0; t < 3; t++) BEDS.push({ x: M2.rack[r].x + 10, y: M2.chy[t] - 2, w: 136, tier: t, rack: r });
Object.assign(TANK_RECT, { x: 24, y: 338, w: 144, h: 116 });
Object.assign(FEEDER_RECT, { x: 118, y: 300, w: 30, h: 26 });
Object.assign(BAG, { x: 300, y: 292, w: 34, h: 34 });
Object.assign(WORM_RECT, { x: -999, y: -999, w: 1, h: 1 });
tankGeom = () => ({ ...TANK_RECT }); applyTankGeom = function () {};
sceneExtra = () => 0;
// --- 状態の整え：24株・300Lタンク（新規も旧セーブも） ---
function marsFixState(S) {
  if (!S) return;
  if (S.slots !== 48) { S.slots = 48; S.bedExp = 11; }
  if (S.bedL < 400) S.bedL = 400; // MBBR（移動床の担体100L）の表面積：砂利ベッド400L相当
  while (S.plants.length < 48) S.plants.push(null); if (S.plants.length > 48) S.plants.length = 48;
  if (S.cap < 300) { const add = 300 - S.cap; S.cap = 300; S.tank = 'tank300'; S.vol = Math.min(S.cap, S.vol + add); }
  if (S.log) for (const l of S.log) { if (l.msg && l.msg.includes('40Lの保温タンク')) l.msg = 'SOL 1。農業区画の立ち上げ。300Lの循環タンク（RAS）にティラピアの稚魚5匹、NFTラック4台にレタス苗2株。次の補給便は26か月後。設備はこれで全部で、増やせません。'; }
  S.eq.pump = true; S.eq.air = true; S.eq.cover = false; S.eq.wormbin = false; S.showLens = false;
}
if (typeof S === 'object' && S) { marsFixState(S); }
{ const _new = newGame; newGame = function () { const S = _new(); marsFixState(S); S.log = []; addLog(S, 'SOL 1。農業区画の立ち上げ。300Lの循環タンク（RAS）にティラピアの稚魚5匹、NFTラック4台にレタス苗。次の補給便は26か月後。', 'info'); addLog(S, '設備はこれで全部です。増やせません。水は1滴も捨てられず、蒸発分は回収水から自動で補給されます。', 'warn'); return S; }; }
{ const _load = typeof load === 'function' ? load : null; if (_load) load = function () { const r = _load.apply(this, arguments); marsFixState(S); return r; }; }
// 買えない物（設備は増やせない）
for (const id of ['tilapia5', 'tilapiaM', 'bed', 'tank60', 'tank90', 'tank120', 'lp40', 'cover', 'wormbin', 'house', 'winter', 'shade', 'predator', 'pollinator', 'net', 'born', 'shell']) { const i = SHOP.findIndex(s => s.id === id); if (i >= 0) SHOP.splice(i, 1); }
// トマトは上段だけ（LEDバーの下には収まらない）
{ const _plant = plant; plant = function (S, i, sp) { const B = BEDS[Math.floor(i / 4)]; if (PLANT[sp].type === 'fruit' && B && B.tier !== 2) return 'トマトは上段（LEDバーの無い段）にだけ植えられます。'; return _plant(S, i, sp); }; }
// --- 壁：新レイアウト ---
{ const _layer = layer;
  layer = function (name, w) {
    if (name === 'wall') { const key = 'marswall3'; if (LAYERS[key]) return LAYERS[key];
      const c = mkLayer(W, H, g => {
        const txt = (s, x, y, sz, col, wt, al, mono) => { g.fillStyle = col; g.font = `${wt || 600} ${sz}px ${mono ? 'ui-monospace, Menlo, monospace' : 'sans-serif'}`; g.textAlign = al || 'left'; g.fillText(s, x, y); g.textAlign = 'left'; };
        g.fillStyle = '#d9dcdd'; g.fillRect(0, 0, W, 322);
        g.fillStyle = '#15181b'; g.fillRect(0, 0, W, 26); g.fillStyle = '#22262a'; g.fillRect(0, 26, W, 4);
        for (let x = -30; x < W + 30; x += 200) { // 白パネルと深い溝
          g.fillStyle = '#e9ebeb'; g.fillRect(x + 5, 30, 190, 270);
          const lg = g.createLinearGradient(x + 5, 0, x + 195, 0); lg.addColorStop(0, 'rgba(0,0,0,.08)'); lg.addColorStop(0.08, 'rgba(0,0,0,0)'); lg.addColorStop(0.92, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = lg; g.fillRect(x + 5, 30, 190, 270);
          g.fillStyle = '#1c1f22'; g.fillRect(x, 30, 5, 270);
          g.fillStyle = '#2a2e32'; g.fillRect(x + 14, 290, 22, 6); txt('P-' + (((x + 30) / 200 | 0) + 21), x + 15, 295, 4, '#9aa0a6', 700, 'left', true);
        }
        g.fillStyle = '#1c1f22'; g.fillRect(0, 300, W, 22); g.fillStyle = '#2c3034'; g.fillRect(0, 301, W, 2); // 腰の黒帯（ダクト）
        for (let x = 20; x < W; x += 60) { g.fillStyle = '#3a3f44'; g.fillRect(x, 307, 26, 8); g.fillStyle = '#7fd7ff'; g.fillRect(x + 3, 310, 3, 3); g.fillStyle = '#222'; g.fillRect(x + 10, 310, 12, 3); }
        // 床：グレーチング
        const fg = g.createLinearGradient(0, 322, 0, 480); fg.addColorStop(0, '#474c51'); fg.addColorStop(1, '#1d2023'); g.fillStyle = fg; g.fillRect(0, 322, W, 158);
        g.fillStyle = '#e4b24a'; g.fillRect(0, 322, W, 2); g.fillStyle = '#111'; g.fillRect(0, 324, W, 1);
        for (let y = 334; y < 480; y += 12) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y, W, 1); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y + 1, W, 1); }
        for (let x = 0; x < W; x += 100) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, 322, 2, 158); }
        g.fillStyle = '#111316'; g.fillRect(0, 470, W, 10); g.fillStyle = '#2c3034'; g.fillRect(0, 471, W, 1); // 手前のケーブルカバー
        // 壁の設備（静的なもの）。モニター・観測窓・系統図は毎フレーム描く
        txt('EXTERIOR  MONITOR  ·  CAM 3', 40, 218, 5, '#8a9096', 700, 'left', true);
        // 計器・EXIT・消火器（観測窓の下）
        g.fillStyle = '#eef0f0'; g.beginPath(); g.arc(352, 236, 10, 0, 7); g.fill(); g.strokeStyle = '#1e2124'; g.lineWidth = 2; g.beginPath(); g.arc(352, 236, 10, 0, 7); g.stroke(); g.beginPath(); g.moveTo(352, 236); g.lineTo(357, 230); g.stroke();
        g.fillStyle = '#1e2124'; g.fillRect(372, 228, 28, 15); g.fillStyle = '#e4b24a'; g.fillRect(375, 231, 22, 9); txt('EXIT', 378, 238, 6, '#111', 800);
        g.fillStyle = '#c23b2b'; g.fillRect(410, 240, 9, 28); g.fillStyle = '#1e2124'; g.fillRect(411, 236, 7, 5); g.fillStyle = '#ddd'; g.fillRect(412, 248, 5, 7);
        // 天井へ上がる配管（2本）
        for (let i = 0; i < 2; i++) { g.fillStyle = '#6d7277'; g.fillRect(410 + i * 14, 30, 8, 40); g.fillStyle = '#9aa0a6'; g.fillRect(408 + i * 14, 34, 12, 3); }
      }); LAYERS[key] = c; return c; }
    if (name === 'table') { const key = 'marsnotable'; if (!LAYERS[key]) LAYERS[key] = mkLayer(W, 40, g => {}); return LAYERS[key]; }
    return _layer(name, w);
  };
}
drawMargins = function (mx) { [[-mx, mx], [W, mx]].forEach(([x0, w0]) => { ctx.fillStyle = '#d9dcdd'; ctx.fillRect(x0, 0, w0, 322); ctx.fillStyle = '#15181b'; ctx.fillRect(x0, 0, w0, 26); ctx.fillStyle = '#1c1f22'; ctx.fillRect(x0, 300, w0, 22); const fg = ctx.createLinearGradient(0, 322, 0, 480); fg.addColorStop(0, '#474c51'); fg.addColorStop(1, '#1d2023'); ctx.fillStyle = fg; ctx.fillRect(x0, 322, w0, 158); ctx.fillStyle = '#e4b24a'; ctx.fillRect(x0, 322, w0, 2); ctx.fillStyle = '#111316'; ctx.fillRect(x0, 470, w0, 10); for (let y = 334; y < 480; y += 12) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(x0, y, w0, 1); } }); };
// 上下の余白：天井（ダクト・ケーブルトレイ・照明パネル）と床（グレーチング）。PCで部屋を1画面に収めた時の上下を埋める
function marginLayer(top, bot, w) { const key = 'mvm' + top + '_' + bot + '_' + w; if (LAYERS[key]) return LAYERS[key]; for (const k in LAYERS) if (k.startsWith('mvm')) delete LAYERS[k];
  const c = mkLayer(w, top + bot + 1, g => { const X = 0;
    if (top > 0) { g.fillStyle = '#131619'; g.fillRect(X, 0, w, top);
      for (let x = (w % 160) / 2; x < w; x += 160) { g.fillStyle = '#1b1f23'; g.fillRect(x, 0, 1, top); } // 天井板の目地
      if (top > 70) { // 照明パネル（作物の上の白色灯）
        for (let x = 60; x < w - 80; x += 220) { const y = Math.max(8, top * 0.18); g.fillStyle = '#0c0e10'; g.fillRect(x - 3, y - 3, 126, 22); g.fillStyle = '#d9e2e6'; g.fillRect(x, y, 120, 16); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 4, y + 3, 112, 3); for (let k = 1; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + k * 30, y, 1, 16); } } }
      if (top > 40) { // 主ダクト（ECLSSの給気）
        const y = top - 40; g.fillStyle = '#5b6166'; g.fillRect(X, y, w, 22); g.fillStyle = '#7a8086'; g.fillRect(X, y + 2, w, 5); g.fillStyle = '#3c4146'; g.fillRect(X, y + 19, w, 3);
        for (let x = 40; x < w; x += 120) { g.fillStyle = '#464b50'; g.fillRect(x, y - 1, 6, 24); }
        g.font = '700 7px ui-monospace,Menlo,monospace'; g.fillStyle = '#c9ced2'; for (let x = 90; x < w; x += 480) g.fillText('ECLSS SUPPLY  →', x, y + 15);
        g.fillStyle = '#e4b24a'; for (let x = 330; x < w; x += 480) { g.fillRect(x, y + 9, 26, 6); g.fillStyle = '#111'; g.fillText('O2', x + 6, y + 15); g.fillStyle = '#e4b24a'; } }
      if (top > 18) { // ケーブルトレイ
        const y = top - 14; g.fillStyle = '#2a2e32'; g.fillRect(X, y, w, 8); const cols = ['#7fd7ff', '#ef6b5a', '#e4b24a', '#9fe3b1']; cols.forEach((cl, k) => { g.fillStyle = cl; g.globalAlpha = 0.55; g.fillRect(X, y + 1 + k * 1.6, w, 1.2); }); g.globalAlpha = 1;
        for (let x = 20; x < w; x += 60) { g.fillStyle = '#3a3f44'; g.fillRect(x, y - 2, 3, 12); } }
    }
    if (bot > 0) { const y0 = top + 1; g.fillStyle = '#0f1113'; g.fillRect(X, y0, w, bot);
      g.fillStyle = '#e4b24a'; g.fillRect(X, y0 + 2, w, 5); g.fillStyle = '#111'; for (let x = 0; x < w; x += 14) { g.beginPath(); g.moveTo(x, y0 + 7); g.lineTo(x + 5, y0 + 2); g.lineTo(x + 9, y0 + 2); g.lineTo(x + 4, y0 + 7); g.fill(); } // 縞の縁
      let y = y0 + 10, hgt = 18; while (y < y0 + bot) { g.fillStyle = '#1b1e21'; g.fillRect(X, y, w, hgt - 2); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X, y, w, 1);
        for (let x = 0; x < w; x += 6) { g.fillStyle = '#0b0c0e'; g.fillRect(x + ((y / 2) % 6), y + 3, 3, Math.max(2, hgt - 8)); } // グレーチングの目
        y += hgt; hgt = Math.min(40, Math.round(hgt * 1.25)); }
      for (let x = 150; x < w; x += 300) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y0 + 10, 2, bot); }
      if (bot > 50) { g.font = '700 8px ui-monospace,Menlo,monospace'; g.fillStyle = 'rgba(228,178,74,.5)'; g.fillText('AG MODULE 2  ·  DECK 0  ·  KEEP CLEAR', 40, y0 + 26); } }
  }); LAYERS[key] = c; return c; }
drawMarginsV = function (top, bot) { const w = W + 2 * VIEW.mx, L0 = marginLayer(top, bot, w); if (top > 0) ctx.drawImage(L0, 0, 0, w * 2, top * 2, -VIEW.mx, -top, w, top); if (bot > 0) ctx.drawImage(L0, 0, (top + 1) * 2, w * 2, bot * 2, -VIEW.mx, H, w, bot); };
drawVase = drawMonstera = drawLED = drawCirc = drawWormBin = drawLens = drawNet = drawPlumbing = drawDrain = function () {};
drawHelper = drawHelperVoice = drawRobot = drawHeater = function () {};
// --- 配管の部品 ---
const PIPE = { c: '#8f959a', d: '#5f656a', w: 6 };
function pipe(pts, w = PIPE.w) { ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = PIPE.d; ctx.lineWidth = w + 2; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.strokeStyle = PIPE.c; ctx.lineWidth = w; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
function flange(x, y, vert) { ctx.fillStyle = '#6d7277'; if (vert) ctx.fillRect(x - 6, y - 2, 12, 4); else ctx.fillRect(x - 2, y - 6, 4, 12); }
function valve(x, y) { ctx.fillStyle = '#c23b2b'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#8f959a'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
function flowDots(pts, time, speedPx = 50, gap = 26) { // 管の中を流れる水（点線が進む）
  ctx.fillStyle = 'rgba(170,225,245,.85)'; let acc = 0; const segs = []; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push([pts[i - 1], pts[i], L]); acc += L; }
  for (let d = (time * speedPx) % gap; d < acc; d += gap) { let s = d; for (const [a, b, L] of segs) { if (s <= L) { const u = s / L; ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 1.4, 0, 7); ctx.fill(); break; } s -= L; } }
}
function label(x, y, w, s, dark = true) { ctx.fillStyle = dark ? '#1c1f22' : '#eef0f0'; ctx.fillRect(x, y, w, 11); ctx.fillStyle = dark ? '#e6e8ea' : '#1c1f22'; ctx.font = '800 6px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText(s, x + w / 2, y + 8); ctx.textAlign = 'left'; }
// --- タンク外装（白い樹脂、横長、補強リブ、架台） ---
function tankCasing(T, offline) {
  const { x, y, w, h } = T;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h + 8, w * 0.56, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#15181b'; ctx.fillRect(x + 8, y + h - 6, w - 16, 14); ctx.fillStyle = '#2c3034'; ctx.fillRect(x + 8, y + h - 6, w - 16, 2);
  const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, offline ? '#d8dadb' : '#f4f5f5'); bg.addColorStop(0.3, offline ? '#cfd2d3' : '#e6e8e8'); bg.addColorStop(0.85, offline ? '#b4b9bc' : '#cfd3d5'); bg.addColorStop(1, '#a3a9ad');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  const sg = ctx.createLinearGradient(x, 0, x + w, 0); sg.addColorStop(0, 'rgba(0,0,0,.18)'); sg.addColorStop(0.08, 'rgba(0,0,0,0)'); sg.addColorStop(0.9, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.22)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  for (const yy of [y + 26, y + h - 36]) { ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(x + 3, yy, w - 6, 7); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + 3, yy, w - 6, 1); }
  ctx.fillStyle = '#262a2e'; ctx.beginPath(); ctx.roundRect(x + 18, y - 8, 56, 12, 3); ctx.fill(); ctx.fillStyle = '#3a3f44'; ctx.fillRect(x + 21, y - 6, 50, 5); // アクセスハッチ
}
function viewportRing(V) { const { cx, cy, r } = V; ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, 7); ctx.fill(); ctx.fillStyle = '#8f959a'; ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, 7); ctx.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillStyle = '#3a3f44'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), 1.6, 0, 7); ctx.fill(); } ctx.fillStyle = '#2a2e32'; ctx.beginPath(); ctx.arc(cx, cy, r + 2.5, 0, 7); ctx.fill(); }
function viewportGlass(V) { const { cx, cy, r } = V; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.42, cy - r * 0.42, r * 0.3, r * 0.17, -0.7, 0, 7); ctx.fill(); }
// --- タンク1（稼働）：中身は点検窓からだけ ---
{ const _tank = drawTank; window.ORIG_DRAWTANK_SET = _tank; /* ORIG_DRAWTANK_SET */
  drawTank = function (time) {
    const T = M2.tank[0], V = M2.view[0];
    tankCasing(T, false); viewportRing(V);
    ctx.save(); ctx.beginPath(); ctx.arc(V.cx, V.cy, V.r, 0, 7); ctx.clip();
    ctx.fillStyle = '#0b1b1f'; ctx.fillRect(TANK_RECT.x, TANK_RECT.y, TANK_RECT.w, TANK_RECT.h); // タンクの内壁（暗い）
    _tank(time);
    ctx.restore(); viewportGlass(V);
    // 水位計（細い縦窓）
    const lv = Math.max(0, Math.min(1, S.vol / S.cap)); ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.roundRect(T.x + T.w - 26, T.y + 22, 10, 96, 3); ctx.fill(); ctx.fillStyle = '#0f2a2e'; ctx.fillRect(T.x + T.w - 24, T.y + 25, 6, 90); ctx.fillStyle = '#2f6f73'; ctx.fillRect(T.x + T.w - 24, T.y + 25 + 90 * (1 - lv), 6, 90 * lv);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#9aa0a6'; ctx.fillRect(T.x + T.w - 12, T.y + 28 + i * 21, 5, 1); }
    // 給餌器（ハッチの横、ホッパーと落とし口）
    if (hasFeeder(S)) { const R = FEEDER_RECT, lv2 = Math.max(0, Math.min(1, (S.feederStock || 0) / feederCap(S)));
      ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.roundRect(R.x, R.y, R.w, R.h, 4); ctx.fill(); ctx.fillStyle = '#2c3034'; ctx.fillRect(R.x + 3, R.y + 3, R.w - 6, R.h - 10);
      ctx.fillStyle = '#c9893f'; ctx.fillRect(R.x + 3, R.y + 3 + (R.h - 10) * (1 - lv2), R.w - 6, (R.h - 10) * lv2); ctx.fillStyle = lv2 < 0.2 ? '#ef6b5a' : '#5cc27e'; ctx.beginPath(); ctx.arc(R.x + R.w - 5, R.y + R.h - 4, 1.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#9aa0a6'; ctx.font = '800 4px ui-monospace, monospace'; ctx.fillText('FEEDER', R.x + 4, R.y + R.h - 2.5);
      if (lv2 < 0.2) badge(R.x + R.w / 2, R.y - 10, lv2 <= 0.01 ? 'bad' : 'warn', time, '!', { title: '自動給餌器：' + (lv2 <= 0.01 ? '空' : '残りわずか'), why: '餌を補充してください。', items: [{ a: 'fillfeeder', label: '餌を入れる', cls: 'primary' }] });
      else if (feederShort(S)) badge(R.x + R.w / 2, R.y - 10, 'warn', time, '!', { title: '自動給餌器：量が足りない', why: `魚が大きくなり1回 約${feederShort(S).toFixed(1)}g 必要です。手で足すか、回数を増やしてください。`, items: [{ a: 'feed', label: '手で餌をやる', cls: 'primary' }] });
    }
    if (S.fish.some(f => f.dead)) badge(V.cx, V.cy - V.r - 8, 'bad', time, '!', { title: '魚が死んでいます', why: '死んだ魚は腐ってアンモニアを出します。すぐ取り出してください。', items: [{ a: 'removedead', label: '死んだ魚を取り出す', cls: 'primary' }] });
    label(T.x + 16, T.y + T.h - 28, 72, 'RAS TANK 01'); ctx.fillStyle = '#2c3034'; ctx.font = '700 6px ui-monospace, monospace'; ctx.fillText(`${S.cap}L  ${S.T.toFixed(1)}°C  DO ${S.DO.toFixed(1)}  pH ${pH(S).toFixed(1)}`, T.x + 16, T.y + T.h - 4);
    // タンク2（予備・空）
    const T2 = M2.tank[1], V2 = M2.view[1]; tankCasing(T2, true); viewportRing(V2);
    ctx.save(); ctx.beginPath(); ctx.arc(V2.cx, V2.cy, V2.r, 0, 7); ctx.clip(); ctx.fillStyle = '#101416'; ctx.fillRect(V2.cx - V2.r, V2.cy - V2.r, V2.r * 2, V2.r * 2); ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(V2.cx - V2.r, V2.cy - 6, V2.r * 2, 1); ctx.restore(); viewportGlass(V2);
    label(T2.x + 16, T2.y + T2.h - 28, 72, 'RAS TANK 02'); ctx.fillStyle = '#2c3034'; ctx.font = '700 6px ui-monospace, monospace'; ctx.fillText('SPARE  ·  DRY  ·  OFFLINE', T2.x + 16, T2.y + T2.h - 4);
    // 餌の缶（タンク2の上、ドラッグ元）
    drawFeedCan(time);
  };
}
function drawFeedCan(time) { const { x, y, w, h } = BAG, fill = Math.max(0.1, Math.min(1, S.inv.feed / 200)); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h, w * 0.55, 3, 0, 0, 7); ctx.fill(); const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#9aa0a6'); g.addColorStop(0.3, '#e9ebeb'); g.addColorStop(1, '#7d8388'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.fillStyle = '#1c1f22'; ctx.fillRect(x, y + 10, w, 12); ctx.fillStyle = '#e4b24a'; ctx.fillRect(x, y + 22, w, 2); ctx.fillStyle = '#e6e8ea'; ctx.font = '800 5px ui-monospace, monospace'; ctx.fillText('FEED 3mm', x + 3, y + 18); ctx.fillStyle = '#2c3034'; ctx.fillRect(x + 3, y + 26, w - 6, 4); ctx.fillStyle = fill < 0.25 ? '#ef6b5a' : '#5cc27e'; ctx.fillRect(x + 3, y + 26, (w - 6) * fill, 4); ctx.fillStyle = '#6d7277'; ctx.fillRect(x + 4, y - 3, w - 8, 4); }
drawFeedBag = function () {};
// --- ろ過列：固形分離器 → MBBR → ポンプ（P1稼働・P2予備）、配管 ---
function drawFilters(time) {
  const run = pumpRunning(S), { sep, mbbr, pump } = M2;
  // 配管（奥に描く）：タンク1上部 → 分離器 → MBBR → P1 → 立ち上がり → ヘッダ（ラック上）→ 各段の左端。戻りはラック右端 → 床の樋 → タンク
  const T = M2.tank[0];
  const p1 = [[T.x + 150, T.y - 2], [T.x + 150, 316], [sep.x + sep.w / 2, 316], [sep.x + sep.w / 2, sep.y]];
  const p2 = [[sep.x + sep.w, sep.y + 44], [mbbr.x, sep.y + 44]];
  const p3 = [[mbbr.x + mbbr.w, mbbr.y + 104], [pump[0].x + 14, mbbr.y + 104], [pump[0].x + 14, pump[0].y + 14]];
  const p4 = [[pump[0].x + 28, pump[0].y + 14], [466, pump[0].y + 14], [466, M2.top + 4], [1118, M2.top + 4]];
  pipe(p1); pipe(p2, 4); pipe(p3, 4); pipe(p4);
  flange(T.x + 150, T.y + 2, true); flange(sep.x + sep.w / 2, sep.y - 4, true); flange(466, M2.top + 12, true);
  // 各段への落とし管（左の支柱沿い）と戻り（右の支柱沿い→床の樋）
  for (let r = 0; r < M2.racks; r++) { const R = M2.rack[r]; const lx = R.x + 4, rx = R.x + R.w - 4;
    pipe([[lx, M2.top + 4], [lx, M2.chy[0] + 2]], 4); for (const cy of M2.chy) { pipe([[lx, cy + 4], [R.x + 12, cy + 4]], 3); }
    pipe([[rx, M2.chy[2] + 8], [rx, 468]], 4);
    if (run) { flowDots([[lx, M2.top + 4], [lx, M2.chy[0] + 2]], time, 40, 22); }
  }
  pipe([[T.x + 24, 468], [1118, 468]], 4); pipe([[T.x + 24, T.y + T.h - 20], [T.x + 24, 468]], 4); // 床の戻り管
  if (run) { flowDots(p1, time, 50); flowDots(p4, time, 60, 30); }
  // 固形分離器（円錐底）
  const sg = ctx.createLinearGradient(sep.x, 0, sep.x + sep.w, 0); sg.addColorStop(0, '#cfd3d5'); sg.addColorStop(0.3, '#f1f2f2'); sg.addColorStop(1, '#a9afb3');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(sep.x, sep.y, sep.w, sep.h, 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(sep.x + 2, sep.y + sep.h); ctx.lineTo(sep.x + sep.w - 2, sep.y + sep.h); ctx.lineTo(sep.x + sep.w / 2 + 5, 466); ctx.lineTo(sep.x + sep.w / 2 - 5, 466); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#262a2e'; ctx.fillRect(sep.x + 3, sep.y + 4, sep.w - 6, 4); valve(sep.x + sep.w / 2, 462);
  const sl = Math.min(1, (S.bedSolids || 0) / 3); ctx.fillStyle = `rgba(70,50,30,${0.25 + 0.6 * sl})`; ctx.beginPath(); ctx.moveTo(sep.x + 10, 440); ctx.lineTo(sep.x + sep.w - 10, 440); ctx.lineTo(sep.x + sep.w / 2 + 5, 460); ctx.lineTo(sep.x + sep.w / 2 - 5, 460); ctx.fill(); // たまった汚泥
  label(sep.x + 2, sep.y + 40, sep.w - 4, 'SOLIDS', false);
  if (sl > 0.6) badge(sep.x + sep.w / 2, sep.y - 10, 'warn', time, '!', { title: '固形分離器：汚泥がたまっている', why: '魚のフンと食べ残しが底にたまっています。抜かないと腐ってアンモニアと酸欠のもとになります。', items: [{ a: 'vac', label: '汚泥を抜く', cls: 'primary' }] });
  // MBBR（半透明の筒、担体が舞う）
  ctx.fillStyle = '#1c1f22'; ctx.fillRect(mbbr.x - 3, mbbr.y - 8, mbbr.w + 6, 8); ctx.fillRect(mbbr.x - 3, mbbr.y + mbbr.h, mbbr.w + 6, 10);
  const mg = ctx.createLinearGradient(mbbr.x, 0, mbbr.x + mbbr.w, 0); mg.addColorStop(0, 'rgba(120,150,160,.92)'); mg.addColorStop(0.3, 'rgba(200,225,230,.88)'); mg.addColorStop(1, 'rgba(70,95,105,.95)'); ctx.fillStyle = mg; ctx.fillRect(mbbr.x, mbbr.y, mbbr.w, mbbr.h);
  const bact = Math.min(1, (S.bact || 0) / 2), N = nq(28); ctx.lineWidth = 1;
  for (let i = 0; i < N; i++) { const ph = airRunning(S) ? (time * (0.12 + (i % 5) * 0.03) + i * 0.37) % 1 : (i * 0.37) % 1; const x = mbbr.x + 4 + ((i * 7.3) % (mbbr.w - 8)), y = mbbr.y + 6 + ph * (mbbr.h - 12); ctx.strokeStyle = `rgba(${255 - 90 * bact},${255 - 50 * bact},${255 - 120 * bact},.85)`; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(mbbr.x + 4, mbbr.y + 3, 4, mbbr.h - 6);
  label(mbbr.x - 3, mbbr.y + 50, mbbr.w + 6, 'MBBR');
  // ポンプ
  pump.forEach((P, i) => { const on = i === 0 && run; ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.roundRect(P.x, P.y, P.w, P.h, 4); ctx.fill(); ctx.fillStyle = '#2c3034'; ctx.beginPath(); ctx.arc(P.x + P.w / 2, P.y + P.h / 2, 9, 0, 7); ctx.fill(); ctx.save(); ctx.translate(P.x + P.w / 2, P.y + P.h / 2); if (on) ctx.rotate(time * 12); ctx.fillStyle = '#5f656a'; for (let k = 0; k < 3; k++) { ctx.rotate(Math.PI * 2 / 3); ctx.fillRect(-1, 0, 2, 7); } ctx.restore(); ctx.fillStyle = on ? '#5cc27e' : i === 0 && !S.pumpOk ? '#ef6b5a' : '#444'; ctx.beginPath(); ctx.arc(P.x + P.w - 4, P.y + 4, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#9aa0a6'; ctx.font = '800 5px ui-monospace, monospace'; ctx.fillText(i ? 'P2 SPARE' : 'P1', P.x + 3, P.y + P.h - 2); });
  if (!S.pumpOk) badge(pump[0].x + 14, pump[0].y - 10, 'bad', time, '!', { title: 'ポンプ P1：故障', why: '水が回っていません。ラックに水が行かず作物がしおれ、MBBRの菌も弱ります。予備のP2に切り替えてください。', items: [{ a: 'goshop', label: '予備ポンプに交換（マニフェスト）', cls: 'primary' }] });
}
// --- ラック：黒アルミの支柱、段ごとにNFTチャンネル3本＋LEDバー ---
function drawRackFrame(r, time) {
  const R = M2.rack[r], on = ledActive(S), hasFruit = S.plants.slice(r * 12 + 8, r * 12 + 12).some(p => p && PLANT[p.sp].type === 'fruit');
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(R.x + R.w / 2, 474, R.w * 0.55, 7, 0, 0, 7); ctx.fill();
  const top = hasFruit ? M2.top - 40 : M2.top;
  for (const x of [R.x, R.x + R.w - 8]) { ctx.fillStyle = '#15181b'; ctx.fillRect(x, top, 8, 470 - top); ctx.fillStyle = '#2c3034'; ctx.fillRect(x + 3, top, 2, 470 - top); }
  ctx.fillStyle = '#15181b'; ctx.fillRect(R.x - 4, 464, R.w + 8, 8);
  // LEDバー：下段・中段は上の段の裏、上段は天蓋
  for (let t = 0; t < 3; t++) { const ly = t < 2 ? M2.chy[t] - 52 : top + 2; ctx.fillStyle = '#1c1f22'; ctx.fillRect(R.x + 8, ly, R.w - 16, 7);
    if (on) { ctx.fillStyle = '#ffd7ec'; ctx.fillRect(R.x + 11, ly + 6, R.w - 22, 1.5); for (let x = R.x + 14; x < R.x + R.w - 14; x += 10) { ctx.fillStyle = ((x / 10) | 0) % 4 === 0 ? '#ff5c7a' : '#fff'; ctx.fillRect(x, ly + 5, 3, 2); }
      const lg = ctx.createLinearGradient(0, ly + 7, 0, M2.chy[t]); lg.addColorStop(0, 'rgba(255,190,220,.16)'); lg.addColorStop(1, 'rgba(255,190,220,0)'); ctx.fillStyle = lg; ctx.fillRect(R.x + 8, ly + 7, R.w - 16, M2.chy[t] - ly - 7); }
    else { ctx.fillStyle = '#3a3f44'; ctx.fillRect(R.x + 11, ly + 5, R.w - 22, 1.5); }
  }
  label(R.x + 10, top - 12, 70, `NFT RACK ${'ABCD'[r]}`);
}
drawBed = function (b, time) {
  const B = BEDS[b], y = B.y + 2, run = pumpRunning(S), deep = B.tier < 2 ? 8 : 0; // y = チャンネル上面。下段は深い樋（ジャガイモ用）
  // チャンネル3本（手前1本に株、奥2本は見た目の奥行き）
  for (let k = 2; k >= 0; k--) { const cy = y - k * 5, cx = B.x + k * 3, cw = B.w - k * 6; ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(cx, cy + 12, cw, 3); const g = ctx.createLinearGradient(0, cy, 0, cy + 13); g.addColorStop(0, '#f6f7f7'); g.addColorStop(0.6, '#dfe2e3'); g.addColorStop(1, '#b7bcbf'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(cx, cy, cw, 13 + deep, 2); ctx.fill(); ctx.fillStyle = '#262a2e'; ctx.fillRect(cx - 3, cy + 2, 3, 9 + deep); ctx.fillRect(cx + cw, cy + 2, 3, 9 + deep);
    if (k > 0) for (let j = 0; j < 4; j++) { const px = cx + cw * (j + 0.5) / 4; ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.arc(px, cy + 6, 3, 0, 7); ctx.fill(); } }
  if (run) { ctx.fillStyle = 'rgba(170,225,245,.7)'; for (let i = 0; i < 5; i++) { const px = B.x + 6 + ((i * 29.7 + time * 26) % (B.w - 12)); ctx.fillRect(px, y + 10, 6 + (i % 2) * 3, 1); } ctx.fillStyle = 'rgba(190,230,245,.8)'; const t = (time * 1.4) % 1; ctx.beginPath(); ctx.arc(B.x + B.w + 4, y + 12 + t * 6, 1.1, 0, 7); ctx.fill(); } // 薄い水の膜と右端のしずく
  { const n = S.plants.slice(b * 4, b * 4 + 4).filter(Boolean).length, rdy = tierReady(b).length; ctx.fillStyle = rdy ? '#2f7a36' : '#1c1f22'; ctx.fillRect(B.x + B.w + 12, y - 7, 22, 11); ctx.fillStyle = rdy ? '#dfffe0' : '#9aa0a6'; ctx.font = '800 6px ui-monospace, Menlo, monospace'; ctx.fillText(`T${B.tier + 1}`, B.x + B.w + 15, y + 1); ctx.fillStyle = rdy ? '#dfffe0' : '#6d7277'; ctx.fillRect(B.x + B.w + 28, y - 5, 3, 7 * n / 4); }
  for (let k = 0; k < 4; k++) {
    const i = b * 4 + k, p = S.plants[i], cx = B.x + B.w * (k + 0.5) / 4, base = y + 1;
    ctx.fillStyle = '#1c1f22'; ctx.beginPath(); ctx.arc(cx, y + 6, 4, 0, 7); ctx.fill(); // 植穴
    if (!p) continue;
    ctx.fillStyle = '#d9c79a'; ctx.fillRect(cx - 4, y - 1, 8, 5); // ロックウール
    const g = Math.min(1.4, p.g); ctx.fillStyle = 'rgba(40,20,5,.3)'; ctx.beginPath(); ctx.ellipse(cx + 3, base, 4 + g * 10, 1.6, 0, 0, 7); ctx.fill();
    plantPose(p, i, cx, time);
    ctx.save(); ctx.translate(cx, base); ctx.scale(M2.ps, M2.ps); ctx.rotate(PV.lean); ctx.scale(1, 0.84 + 0.16 * PV.perk); ctx.translate(-cx, -base);
    if (p.g < 0.12) drawSeedling(cx, base, p, time);
    else ({ lettuce: drawLettuce, tomato: drawTomato, basil: drawBasil, chard: drawChard, cress: drawCress, potato: typeof drawPotato === 'function' ? drawPotato : drawLettuce }[p.sp] || drawLettuce)(cx, base, p, time, i);
    ctx.restore();
    if (p.g >= 0.12) { ctx.save(); ctx.translate(cx, base); ctx.scale(M2.ps, M2.ps); ctx.translate(-cx, -base); const n0 = BADGES.length; plantBadge(cx, base, p, time); ctx.restore(); for (let q = n0; q < BADGES.length; q++) { const bd = BADGES[q]; bd.x = cx + (bd.x - cx) * M2.ps; bd.y = base + (bd.y - base) * M2.ps; } }
  }
};
// --- 画面全体 ---
draw = function (time) {
  if (!S) return;
  if (!cv.style.height) fit();
  const led = ledActive(S), hr = hourOf(S) + (speed ? acc : 0);
  const night = hr >= 22 || hr < 6 ? 1 : hr >= 21 ? hr - 21 : hr < 7 ? 7 - hr : 0; // 乗員の夜（室内灯を落とす）
  const lightRaw = S.outage ? 0.25 : 1 - 0.55 * night;
  { const dt = Math.min(0.1, Math.max(0, time - (VIS.t || time))); VIS.t = time; const k = 1 - Math.exp(-dt / (speed > 1 ? 7 : 2.5)); if (VIS.light == null) VIS.light = lightRaw; VIS.light += (lightRaw - VIS.light) * k; }
  const light = VIS.light;
  if (H !== 480) { H = 480; fit(); }
  sceneTopY = 214; BADGES.length = 0;
  ctx.drawImage(layer('wall'), 0, 0, W, H);
  if (VIEW.mx > 0) drawMargins(VIEW.mx);
  if (VIEW.my > 0 || VIEW.myB > 0) drawMarginsV(VIEW.my, VIEW.myB);
  ctx.save();
  drawWindow(time, hr, 0); // 外部カメラモニター＋観測窓（mars.js）
  drawClock(358, 34, 17, hr); // 系統図＋デジタル時計（mars.js）
  drawBoards(time, hr);
  for (let r = 0; r < M2.racks; r++) drawRackFrame(r, time);
  drawFilters(time);
  drawTank(time);
  for (let b = 0; b < 12; b++) drawBed(b, time);
  drawAirFx(time);
  drawSpots(time);
  drawFlicks(time); drawKnocks(time);
  if (S.sprayFx > 0) { S.sprayFx--; drawSpray(time); }
  ctx.restore();
  // 室内の明るさ：天井灯（白）。夜は落とし、停電時は非常灯の赤
  if (light < 1) { ctx.fillStyle = `rgba(6,10,18,${(1 - light) * 0.6})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  if (S.outage) { const k = 0.5 + 0.5 * Math.sin(time * 2); ctx.fillStyle = `rgba(200,30,20,${0.08 + 0.06 * k})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); for (let x = 60; x < W; x += 240) { ctx.fillStyle = `rgba(255,60,40,${0.5 + 0.5 * k})`; ctx.fillRect(x, 14, 40, 4); } }
  if (led) { for (let r = 0; r < M2.racks; r++) { const R = M2.rack[r]; const g = ctx.createRadialGradient(R.x + R.w / 2, 360, 30, R.x + R.w / 2, 360, 260); g.addColorStop(0, 'rgba(255,170,205,.06)'); g.addColorStop(1, 'rgba(255,170,205,0)'); ctx.fillStyle = g; ctx.fillRect(R.x - 120, 120, R.w + 240, 360); } }
  if (light < 0.6) { const k = (0.6 - light) / 0.6, V = M2.view[0]; const g = ctx.createRadialGradient(V.cx, V.cy, 10, V.cx, V.cy, 120); g.addColorStop(0, `rgba(80,170,180,${0.22 * k})`); g.addColorStop(1, 'rgba(80,170,180,0)'); ctx.fillStyle = g; ctx.fillRect(0, 260, 300, 220); }
  ctx.drawImage(layer('vig'), -VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB);
  if (DRAG.on) drawDragHand(time);
  if (S.outage) { ctx.fillStyle = '#fff'; ctx.font = '600 14px ' + getComputedStyle(document.body).fontFamily; ctx.textAlign = 'center'; ctx.fillText('節電モード：電力が足りません', W / 2, 60); ctx.textAlign = 'left'; }
};
// ===== 段単位の操作（本物も段で管理する）：段のタグをタップ → まとめて収穫・空きに植える・全部抜く =====
function tierReady(b) { const out = []; for (let i = b * 4; i < b * 4 + 4; i++) { const p = S.plants[i]; if (!p) continue; const P = PLANT[p.sp]; if (P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : p.sp === 'potato' ? 0.9 : 0.6)) out.push(i); } return out; }
function tierHarvest(S, b) { const ids = tierReady(b); if (!ids.length) return 'この段に収穫できる株はありません。'; let err = null; for (const i of ids) { const r = harvest(S, i); if (r) err = r; } return err; }
function tierPlant(S, b, sp) { let n = 0, err = null; for (let i = b * 4; i < b * 4 + 4; i++) { if (S.plants[i]) continue; const r = plant(S, i, sp); if (r) { err = r; break; } n++; } return n ? null : (err || 'この段に空きがありません。'); }
function tierClear(S, b) { let n = 0; for (let i = b * 4; i < b * 4 + 4; i++) if (S.plants[i]) { uproot(S, i); n++; } return n ? null : 'この段には何も植わっていません。'; }
function tierMenu(b, q) {
  const B = BEDS[b], name = L(`ラック ${'ABCD'[B.rack]}・${['下段', '中段', '上段'][B.tier]}`, `Rack ${'ABCD'[B.rack]} · ${['lower', 'middle', 'upper'][B.tier]} tier`);
  const build = () => {
    const have = S.plants.slice(b * 4, b * 4 + 4).filter(Boolean), rdy = tierReady(b), empty = 4 - have.length;
    const sps = (B.tier < 2 ? ['potato'] : []).concat(['lettuce', 'basil', 'chard'], B.tier === 2 ? ['tomato'] : []);
    const items = [
      { a: 'tierharvest', i: b, label: L('収穫できる株をまとめて収穫', 'Harvest everything that is ready'), sub: rdy.length ? L(`${rdy.length}株`, `${rdy.length} plants`) : L('まだ無い', 'nothing ready'), dis: !rdy.length, cls: rdy.length ? 'primary' : '' },
      ...sps.map(sp => ({ a: 'tierplant', i: b, id: sp, label: L(`空きに${PLANT[sp].short}を植える`, `Plant ${PLANT_EN[sp] || sp} in empty holes`), sub: empty ? L(`${empty}株・苗は在庫から`, `${empty} holes · from seed stock`) : L('空きが無い', 'no empty holes'), dis: !empty })),
      { a: 'tierclear', i: b, label: L('この段を全部抜く', 'Pull everything on this tier'), sub: have.length ? L(`${have.length}株・取り消せない`, `${have.length} plants · cannot undo`) : L('何も無い', 'empty'), dis: !have.length, cls: 'danger' },
    ];
    sceneMenu(`${name}（${have.length}/4）`, items, q);
  };
  MENU.rebuild = build; build();
}
{ const _tap = sceneTap; sceneTap = function (q) {
  { const e = emptySlotAt(q.x, q.y); if (e != null && !BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13)) return tierMenu(Math.floor(e / 4), q); } // 空きポットを押したら、段ごと植える
  if (emptySlotAt(q.x, q.y) == null && plantAt(q.x, q.y) == null && !BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13)) {
    for (let b = 0; b < BEDS.length; b++) { const B = BEDS[b], y = B.y + 2; if (q.x >= B.x - 8 && q.x <= B.x + B.w + 36 && q.y >= y - 14 && q.y <= y + 16) return tierMenu(b, q); }
  }
  return _tap(q); }; }
// ===== 画面合わせ：部屋が横に長い（1200）ので、横画面では高さに合わせて左右にスクロール。縦画面は幅に合わせる =====
fit = function () {
  const vw = window.innerWidth, vh = window.innerHeight, dpr = Math.min(vw * vh > 2.5e6 ? 1.5 : 2, window.devicePixelRatio || 1);
  const land = vw / vh > 1.15;
  // 横画面：部屋をまるごと1画面に収める（左のメニューの右側、上の帯の下）。余った高さは天井と床を描き足す
  const dk = $('dock'), dw = land && dk ? dk.offsetWidth : 0, hd0 = $('top'), hh = land && hd0 ? hd0.offsetHeight : 0;
  const sc = land ? Math.min((vh - hh * 0.6) / H, (vw - dw) / W) : vw / W;
  VIEW.mx = land ? Math.max(0, Math.ceil(((vw - dw) / sc - W) / 2)) : 0; const cut = land ? Math.max(0, (W * sc - (vw - dw)) / 2) : 0;
  const slack = land ? Math.max(0, Math.ceil(vh / sc - H)) : Math.ceil(vh / sc - H);
  VIEW.my = land ? Math.min(slack, Math.max(Math.ceil(hh / sc), Math.round(slack * 0.5))) : Math.ceil(slack * 0.42); VIEW.myB = slack - VIEW.my;
  const cw = (W + VIEW.mx * 2) * sc, ch = (H + VIEW.my + VIEW.myB) * sc;
  const minL = Math.min(0, vw - cw), minT = Math.min(0, vh - ch);
  let left = land ? dw - cut : (VIEW.userLeft != null ? VIEW.userLeft : vw / 2 - 480 * sc); if (!land) left = Math.min(0, Math.max(minL, left));
  let top = land ? 0 : Math.min(0, Math.max(minT, vh / 2 - 300 * sc));
  VIEW.scale = sc; VIEW.left = left; VIEW.top = top;
  const st = $('stage'); st.style.left = left + 'px'; st.style.top = top + 'px'; st.style.width = cw + 'px'; st.style.height = ch + 'px';
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.height = ch + 'px';
  ctx.setTransform(sc * dpr, 0, 0, sc * dpr, VIEW.mx * sc * dpr, VIEW.my * sc * dpr);
  const hd = $('top'); if (hd) document.documentElement.style.setProperty('--hdr', hd.offsetHeight + 'px');
  placeHandle(); checkOrientation();
};
fit();

// メニューを閉じる：右上の × と Esc キー
{ const _sm = sceneMenu; sceneMenu = function (title, items, q) { const r = _sm(title, items, q); const m = $('smenu'), h = m && m.querySelector('.smh');
  if (h && !h.querySelector('.smx')) { const x = document.createElement('button'); x.className = 'smx'; x.type = 'button'; x.setAttribute('aria-label', L('閉じる', 'Close')); x.textContent = '×';
    x.style.cssText = 'float:right;margin:-4px -4px 0 8px;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:inherit;font-size:20px;line-height:1;cursor:pointer;opacity:.75';
    x.onclick = e => { e.stopPropagation(); hardCloseMenu(); }; h.prepend(x); } return r; }; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('smenu'); if (m && !m.hidden) hardCloseMenu(); } });
// × と Esc で閉じたら、次に自分で画面を押すまでは開き直さない（長押しの残りや描き直しで開き直すのを防ぐ）。表示も確実に消す
{ const _cm = closeMenu; closeMenu = function () { _cm(); try { clearTimeout(LP.timer); } catch (e) {} const m = $('smenu'); if (m) m.style.display = 'none'; };
  window.hardCloseMenu = function () { closeMenu(); MENU.hard = performance.now(); };
  document.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('.smx'))) MENU.hard = 0; }, { capture: true });
  const _sm2 = sceneMenu; sceneMenu = function (title, items, q) { const m = $('smenu'); if (MENU.hard && performance.now() - MENU.hard < 3000) return; const r = _sm2(title, items, q); if (m && !m.hidden) m.style.display = ''; return r; }; }
