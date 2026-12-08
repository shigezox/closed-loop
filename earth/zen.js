// ===== 本編の全景 — ドット絵（2026-12-08）。カンプ docs/comp/全景_最大_IBC2台_10坪.png を本番に =====
// 真横から見たパイプハウス。1m＝40ドット・32色。並びは左から IBC（1〜2台）→分離層→ベッド（1・2・6台）→機械まわり。
// 状態（時刻・天気・土地・水位・魚・株の育ち・実・ヘドロ・ポンプ・ヒーター・停電）はすべて毎フレーム数式で描く
const ZEN = { cv: null, g: null, off: null, og: null, W: 400, H: 124, M: 40, key: '' };
const ZP = ['#0e1316', '#1a2328', '#26343b', '#3a4b53', '#56676e', '#7d8c92', '#a9b5b9', '#dfe6e8', '#12303a', '#1d4a57', '#2c6b78', '#4f97a0', '#241a14', '#3d2b1f', '#5c4330', '#86684a',
  '#1f3a24', '#2f5a31', '#4f8a3f', '#8cbf5a', '#6f7570', '#a8a796', '#c9783a', '#c99a7a', '#8e6650', '#3b4a6b', '#5d6f96', '#2a3a46', '#445866', '#d9533f', '#d8b552', '#f2f4f5'];
function zenHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// 並び（m）。段階で変わるので、台数から毎回組み立てる
function zenLayout() {
  const NT = S.tanks || 1, NB = S.slots || 1, two = NB > 2, L = { NT, NB, tanks: [], beds: [], sumps: [] };
  let x = 0.5;
  for (let i = 0; i < NT; i++) { L.tanks.push(x); x += 1.2 + (i < NT - 1 ? 0.2 : 0); }
  x += 0.3; L.sep = x; x += 0.6 + 0.35;
  const cols = two ? Math.ceil(NB / 2) : NB;
  for (let i = 0; i < NB; i++) { const c = two ? i % cols : i, back = two && i >= cols; L.beds.push({ x: x + c * 2.55, back, i }); }
  L.bedEnd = x + cols * 2.55 - 0.15;
  for (let i = 0; i < NT; i++) L.sumps.push(x + 0.4 + i * Math.max(1.4, (cols * 2.55 - 1.6) / Math.max(1, NT - 1 || 1)));
  L.mach = L.bedEnd + 0.35; L.len = L.mach + 1.3;
  return L;
}
function zenEnsure() {
  if (ZEN.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  // 横に長い（最大形で13m）ので、高さを優先して描き、はみ出した分は指で横に送る
  const wrap = document.createElement('div'); wrap.hidden = true; wrap.style.cssText = 'overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;width:100%';
  const c = document.createElement('canvas'); c.style.cssText = 'display:block;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-x pan-y';
  wrap.appendChild(c); vis.insertBefore(wrap, vis.querySelector('.osd')); ZEN.wrap = wrap; ZEN.cv = c; ZEN.g = c.getContext('2d');
  const o = document.createElement('canvas'); ZEN.off = o; ZEN.og = o.getContext('2d');
}
function zenShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'zen'; }
CARD_CAMS.unshift({ id: 'zen', name: '全景', px: true, hide: () => !isMain(S), r: () => ({ x: 0, y: 0, w: W, h: H }) });
// 練習のあいだは全景を飛ばす（本編に入ると最初の場面になる）
{ const _cam = cardsCam; cardsCam = function (d) { for (let k = 0; k < CARD_CAMS.length; k++) { _cam(d); const c = CARD_CAMS[CARDS.cam]; if (!(c.hide && c.hide())) return; } }; }
{ const _fit = fit; fit = function () {
  if (CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].hide && CARD_CAMS[CARDS.cam].hide()) CARDS.cam = CARD_CAMS.findIndex(c => !(c.hide && c.hide()));
  _fit(); if (!CARDS.on) return; zenEnsure(); const c = ZEN.cv; if (!c) return;
  const on = zenShown(); ZEN.wrap.hidden = !on; ZEN.wrap.style.display = on ? '' : 'none'; if (!on) return; $('stage').style.display = 'none';
  const L = zenLayout(); ZEN.W = Math.ceil(L.len * ZEN.M); ZEN.off.width = ZEN.W; ZEN.off.height = ZEN.H; ZEN.L = L;
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const vw = Math.min(innerWidth - 20, 640), maxH = Math.round(Math.min(innerHeight * 0.4, vw * 0.9));
  let ch = Math.min(maxH, Math.round(vw * 0.55)), cw = Math.round(ch * ZEN.W / ZEN.H); if (cw < vw) { cw = vw; ch = Math.min(maxH, Math.round(vw * ZEN.H / ZEN.W)); cw = Math.round(ch * ZEN.W / ZEN.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.margin = cw < vw ? '0 auto' : '0'; ZEN.wrap.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px'; vis.style.height = maxH + 'px';
}; }
// ---- 描く ----
function zenDraw(time) {
  const g = ZEN.og, M = ZEN.M, Wd = ZEN.W, Hd = ZEN.H, F = 112, t = time * 0.001;
  const L = ZEN.L || zenLayout();
  const R = (x, y, w, h, c) => { g.fillStyle = typeof c === 'number' ? ZP[c] : c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const m = v => v * M;
  const sun = sunPPFD(S), day = Math.min(1, sun / 300), outT = outdoorT(S), cl = S.climate || 'temperate';
  const mo = dateOf(S).m, winter = mo === 12 || mo <= 3, snowy = cl === 'cold' && winter && outT < 3;
  const wet = S.weather === 'rain' || S.weather === 'typhoon', run = pumpRunning(S), out = S.outage > 0;
  // 空と外の景色（フィルム越しに見える）
  const sky = S.weather === 'sunny' ? (day > 0.2 ? 9 : 1) : wet ? 2 : (day > 0.2 ? 3 : 1);
  R(0, 0, Wd, F, sky); for (let y = 0; y < 50; y += 2) R(0, y, Wd, 1, day > 0.2 ? (S.weather === 'sunny' ? 10 : 4) : 0);
  if (S.weather === 'sunny' && day > 0.2) R(0, 0, Wd, 24, 10);
  const hz = 86; // 遠くの地平
  if (cl === 'cold') { for (let k = 0; k < Wd / 9; k++) { const x = k * 9 + zenHash(k) * 5, h = 10 + zenHash(k + 3) * 12; for (let j = 0; j < h; j++) R(x + 4 - j * 0.28, hz - j, 1 + j * 0.56, 1, snowy && j % 4 === 0 ? 6 : 16); } }
  else if (cl === 'warm') { for (let k = 0; k < Wd / 46; k++) { const x = k * 46 + zenHash(k + 7) * 20, h = 18 + zenHash(k + 9) * 10; R(x, hz - h, 2, h, 13); for (let a = -2; a <= 2; a++) R(x + a * 3 - 3, hz - h - 1 + Math.abs(a), 7, 2, 17); } R(0, hz - 4, Wd, 4, 17); }
  else { for (let k = 0; k < Wd / 30; k++) { const x = k * 30 + zenHash(k + 20) * 8, w = 18 + zenHash(k + 21) * 8, h = 8 + zenHash(k + 22) * 8; R(x, hz - h, w, h, 28); for (let j = 0; j < 5; j++) R(x - 2 + j, hz - h - 5 + j, w + 4 - j * 2, 1, 27); if (day < 0.3 && zenHash(k + 40) > 0.5) R(x + w / 2, hz - h + 3, 2, 2, 30); } }
  R(0, hz, Wd, F - hz, snowy ? 7 : cl === 'warm' ? 18 : 17); R(0, hz, Wd, 1, snowy ? 31 : 19);
  // 雨・雪（外だけ）
  if (wet) for (let k = 0; k < 70; k++) { const x = (zenHash(k) * Wd + t * 40) % Wd, y = (zenHash(k + 100) * F + t * 140) % F; R(x, y, 1, 3, 5); }
  if (snowy && S.weather !== 'sunny') for (let k = 0; k < 60; k++) { const x = (zenHash(k + 200) * Wd + Math.sin(t + k) * 4) % Wd, y = (zenHash(k + 300) * F + t * 12) % F; R(x, y, 1, 1, 31); }
  // ハウス：フィルムと骨（アーチを横から見ると、縦の骨が並ぶ）
  const hx0 = 0, hx1 = Wd - 1, top = 10;
  g.fillStyle = 'rgba(223,230,232,0.16)'; g.fillRect(hx0, top, hx1 - hx0, F - top);
  for (let x = hx0 + 6; x < hx1; x += 20) { R(x, top, 1, F - top, 4); }
  R(hx0, top, hx1 - hx0, 2, 5); R(hx0, top + 2, hx1 - hx0, 1, 3); R(hx0, 40, hx1 - hx0, 1, 4); R(hx0, 72, hx1 - hx0, 1, 4);
  if (snowy) for (let x = 0; x < Wd; x += 2) R(x, top - 2 - (zenHash(x) > 0.6 ? 1 : 0), 2, 2, 31);
  R(hx0, top, 2, F - top, 5); R(hx1 - 1, top, 2, F - top, 5);
  // 床
  R(0, F, Wd, Hd - F, 13); R(0, F, Wd, 1, 14); for (let i = 0; i < Wd / 4; i++) R(zenHash(i + 500) * Wd, F + 3 + zenHash(i + 600) * 9, 2, 1, i % 3 ? 12 : 14);
  // ---- 機械まわり（右端）：ブロワー・制御盤・ミズアブの箱・井戸 ----
  const mx = m(L.mach);
  for (let i = 0; i < L.NT; i++) { const bx = mx + 22 + i * 13; R(bx, F - 11, 11, 11, 5); R(bx, F - 11, 11, 1, 6); R(bx + 3, F - 7, 6, 1, 2); }
  const px = mx + 22, py = F - 64; R(px, py, 20, 26, 3); R(px + 1, py + 1, 18, 8, 1); R(px + 9, py + 26, 2, F - py - 26 - 11, 2);
  const led = (k, on, c) => R(px + 3 + k * 5, py + 4, 2, 2, on ? c : 2);
  led(0, run, 19); led(1, S.heaterOn && !out, 29); led(2, S.coolOn && !out, 11);
  if (S.bsf) { const bx = mx + 2; R(bx, F - 14, 18, 14, 14); R(bx + 1, F - 13, 16, 3, 13); for (let i = 0; i < 4; i++) R(bx + 3 + i * 4, F - 9, 2, 1, 21); }
  if (S.eq.wellcool) { const wx = m(L.tanks[0]) - 12; R(wx, F - 20, 4, 20, 4); R(wx - 2, F - 22, 8, 3, 5); R(wx + 4, F - 18, m(0.12) + 12, 2, 11); }
  // ---- 戻り管（サンプのポンプ→各IBCの上）と、分離層→ベッドの管 ----
  const pipeY = F - 56;
  const lastSump = m(L.sumps[L.sumps.length - 1]) + 20;
  R(m(L.tanks[0]) + m(0.6), pipeY, lastSump - (m(L.tanks[0]) + m(0.6)), 2, 6);
  for (const s of L.sumps) R(m(s) + 20, pipeY, 2, F - pipeY - 22, 6);
  // ---- IBC ----
  const fishSp = S.mainFish || 'tilapia', alive = S.fish.filter(f => !f.dead), perTank = Math.ceil(alive.length / L.NT);
  const fishCol = fishSp === 'trout' ? [6, 23] : fishSp === 'catfish' ? [13, 14] : [4, 5];
  const coldSlow = Math.max(0.15, Math.min(1, (S.T - 4) / 18));
  L.tanks.forEach((tx0, ti) => {
    const x = m(tx0), w = m(1.2), pal = 6, h = m(1.02), y = F - pal - h;
    R(x - 1, F - pal, w + 2, 2, 6); for (const fx of [0, 0.44, 0.88]) R(x + w * fx, F - pal + 2, 6, pal - 2, 5);
    // 水（中の魚が透けて見える）
    const fill = Math.max(0.3, Math.min(1, S.vol / S.cap)), wl = y + 6 + (1 - fill) * (h - 10);
    R(x + 2, y + 2, w - 4, h - 2, 7); R(x + 3, wl, w - 6, F - pal - wl - 2, S.green > 0.3 ? 17 : 9);
    const n = Math.min(28, Math.max(0, perTank - (ti === L.NT - 1 ? perTank * L.NT - alive.length : 0)));
    for (let k = 0; k < n; k++) {
      const f = alive[ti * perTank + k]; if (!f) break;
      const len = Math.max(3, Math.min(16, 3 + Math.sqrt(f.w) * 0.55)), sp = (0.08 + zenHash(k + ti * 50) * 0.12) * coldSlow, ph = zenHash(k + 7 + ti * 50);
      const u = (ph + t * sp) % 2, dir = u < 1 ? 1 : -1, fx = x + 5 + (u < 1 ? u : 2 - u) * (w - 10 - len);
      const fy = wl + 4 + zenHash(k + 30 + ti * 50) * (F - pal - wl - 10) + Math.sin(t * 0.8 + k) * 1.5;
      R(fx, fy, len, Math.max(2, len * 0.28), fishCol[0]); R(dir > 0 ? fx + len - 2 : fx, fy, 2, 1, fishCol[1]); R(dir > 0 ? fx - 2 : fx + len, fy - 1, 2, Math.max(2, len * 0.3), fishCol[0]);
    }
    g.fillStyle = 'rgba(223,230,232,0.38)'; g.fillRect(x + 2, y + 2, w - 4, h - 2); g.fillStyle = 'rgba(223,230,232,0.85)'; g.fillRect(x + 2, y + 2, w - 4, Math.max(0, wl - y - 2)); // 半透明のIBCの壁ごしに見る
    R(x + 3, wl, w - 6, 1, 11);
    // エアの泡（水面）
    if (S.eq.air && !out) for (let k = 0; k < 6; k++) R(x + 8 + zenHash(k + ti) * (w - 16), wl - ((t * 3 + k) % 2 < 1 ? 1 : 0), 1, 1, 31);
    // ヒーター
    if (S.eq.heater) { R(x + w - 9, wl + 3, 2, 20, S.heaterOn && !out ? 29 : 3); }
    // 鉄の籠（格子）
    for (let k = 0; k <= 8; k++) { const gx = x - 1 + k * (w - 1) / 8; R(gx, y - 1, 1, h, 4); }
    for (let k = 0; k < 5; k++) R(x - 1, y - 1 + k * (h - 3) / 4, w + 2, 1, 4);
    // 底の排水バルブ
    R(x + 5, F - pal - 5, 6, 4, 0); R(x + 8, F - pal - 6, 3, 1, 29);
    // 戻りの水が上から落ちる
    R(x + w / 2 - 1, pipeY, 2, y - pipeY + 2, 6);
    if (run) for (let k = 0; k < 4; k++) R(x + w / 2, y + 1 + ((t * 30 + k * 4) % (wl - y)), 1, 2, 11);
    // IBCから分離層への管
    R(x + w - 2, y + 10, (m(L.sep) - x - w) + 2, 2, 5);
  });
  // ---- 分離層（コーン底の円筒） ----
  { const x = m(L.sep), w = m(0.6), base = F - 10, cy = base - 14 - 20;
    R(x, cy, w, 20, 5); R(x + 1, cy + 1, w - 2, 19, 9);
    const n = 14; for (let k = 0; k < n; k++) { const hw = Math.round(w / 2 - k * (w / 2 - 2) / n); R(x + w / 2 - hw, cy + 20 + k, hw * 2, 1, 5); if (hw > 1) R(x + w / 2 - hw + 1, cy + 20 + k, hw * 2 - 2, 1, 9); }
    const P = S.sep || { solids: 0, rot: 0 }, mud = Math.round(Math.min(1.2, P.solids / SEP_CAP_G) * 18), mc = P.rot > 0.45 ? 0 : P.rot > 0.2 ? 12 : 14;
    for (let k = 0; k < mud; k++) { const yy = cy + 33 - k, hw = yy > cy + 20 ? Math.round(w / 2 - (yy - cy - 20) * (w / 2 - 2) / n) - 1 : w / 2 - 1; if (hw > 0) R(x + w / 2 - hw, yy, hw * 2, 1, mc); }
    if (P.rot > 0.3) for (let k = 0; k < 4; k++) R(x + 6 + k * 4, cy + 1 + ((t * 6 + k * 3) % 14), 1, 1, 21);
    R(x + 2, cy + 20, 1, 24, 3); R(x + w - 3, cy + 20, 1, 24, 3); R(x + w / 2 - 1, base, 2, 10, 4);
    R(x + w, cy + 4, m(L.beds[0].x) - x - w, 2, 5); // ベッドへ
  }
  // ---- サンプ ----
  for (const s of L.sumps) { const x = m(s); R(x, F - 24, 44, 24, 4); R(x + 1, F - 22, 42, 22, 9); R(x + 1, F - 22, 42, 1, 10); R(x + 34, F - 12, 5, 10, 2); R(x + 35, F - 11, 3, 3, run ? 19 : 29); }
  // ---- ベッドと作物（後ろの列を先に） ----
  const bedsSorted = L.beds.slice().sort((a, b) => (b.back ? 1 : 0) - (a.back ? 1 : 0));
  for (const B of bedsSorted) zenBed(g, R, m(B.x), F, B.back, S.plants[B.i], B.i, t);
  // ---- 人（大きさの目安・昼だけ） ----
  if (day > 0.15 && !wet) { const x = mx + 2, y = F - 68, u = 68 / 68, r = (a, b, c, d, col) => R(x + a * u, y + b * u, c * u, d * u, col);
    r(3, 0, 8, 9, 23); r(3, 0, 8, 3, 1); r(1, 10, 12, 25, 25); r(1, 10, 3, 25, 26); r(11, 12, 4, 18, 25); r(13, 29, 3, 3, 23); r(2, 35, 5, 31, 2); r(8, 35, 5, 31, 3); r(1, 65, 7, 3, 0); r(8, 65, 7, 3, 0); }
  // 夜・曇りの暗さ（色は変えずに全体を沈める）
  const dark = Math.max(0, 0.62 * (1 - day)) + (wet ? 0.12 : 0) + (out ? 0.1 : 0);
  if (dark > 0.01) { g.fillStyle = `rgba(6,10,20,${Math.min(0.75, dark)})`; g.fillRect(0, 0, Wd, Hd); }
  if (day < 0.5) { led(0, run, 19); led(1, S.heaterOn && !out, 29); led(2, S.coolOn && !out, 11); }
  // 物差し 1m
  R(4, Hd - 4, M, 1, 7); R(4, Hd - 6, 1, 3, 7); R(4 + M, Hd - 6, 1, 3, 7);
  const c = ZEN.cv, G = ZEN.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(ZEN.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) nm.textContent = `全景　${CLIMATE[cl] ? CLIMATE[cl].short || '' : ''}　水 ${S.T.toFixed(1)}℃・外 ${outT.toFixed(0)}℃${out ? '・停電中' : ''}`;
}
// ベッド1台（2.4m）。作物は横から見える株だけ描く（実際の株数は BED_N）
function zenBed(g, R, x, F, back, p, idx, t) {
  const M = ZEN.M, w = 2.4 * M, d = 12, y = F - 42 - (back ? 10 : 0);
  R(x, y, w, d, back ? 3 : 4); R(x, y, w, 1, back ? 5 : 6); R(x + 1, y + 1, w - 2, d - 3, back ? 13 : 15);
  if (!back) { for (let i = 0; i < 40; i++) R(x + 2 + zenHash(i + idx * 77) * (w - 4), y + 2 + zenHash(i + idx * 77 + 7) * (d - 5), 1, 1, 14); for (const fx of [0.06, 0.5, 0.94]) R(x + w * fx - 1, y + d, 2, F - y - d, 3); }
  // ベル型サイフォン（排水）
  if (!back) { R(x + w - 6, y + d, 3, 6, 5); }
  if (!p) return;
  const sp = p.sp, gr = Math.max(0.05, Math.min(1.3, p.g)), yel = (p.yellow || 0) > 0.35, dim = back ? 1 : 0;
  const leaf = yel ? 30 : (back ? 17 : 18), leafL = yel ? 30 : (back ? 18 : 19), dark = back ? 16 : 17;
  const vis = { lettuce: 12, basil: 14, chard: 9, cress: 20, tomato: 4 }[sp] || 10;
  for (let i = 0; i < vis; i++) {
    const cx = x + 4 + (i + 0.5) * (w - 8) / vis + (zenHash(i + idx * 13) - 0.5) * 2, by = y, v = 0.85 + zenHash(i + idx * 31) * 0.3, sway = Math.sin(t * 0.6 + i) * 0.5;
    if (sp === 'lettuce') { const h = Math.round((2 + gr * 8) * v), wd = Math.max(2, Math.round(2 + gr * 4)); R(cx - wd / 2, by - h + 1, wd, h - 1, leaf); R(cx - wd / 2 + 1, by - h, Math.max(1, wd - 2), 1, leaf); R(cx - wd / 2 + 1, by - h + 1, Math.max(1, wd - 2), Math.max(1, h - 3), leafL); R(cx - wd / 2, by - h + 1, 1, h - 1, dark); }
    else if (sp === 'basil') { const h = Math.round((2 + gr * 10) * v), wd = Math.max(2, Math.round(2 + gr * 5)); R(cx - 0.5, by - h, 1, h, dark); for (let j = 0; j < Math.max(1, h / 3); j++) R(cx - wd / 2 + sway, by - h + j * 3, wd, 2, j % 2 ? leaf : leafL); }
    else if (sp === 'chard') { const h = Math.round((3 + gr * 14) * v), stem = i % 3 === 0 ? 30 : 29; R(cx - 1, by - h * 0.55, 1, h * 0.55, stem); R(cx + 1, by - h * 0.5, 1, h * 0.5, stem); R(cx - 3 + sway, by - h, 6, h * 0.55, dark); R(cx - 2 + sway, by - h, 4, h * 0.4, leaf); }
    else if (sp === 'cress') { const h = Math.round((1 + gr * 6) * v); R(cx - 1.5, by - h, 3, h, leaf); R(cx - 1, by - h, 2, 1, leafL); }
    else if (sp === 'tomato') {
      const h = Math.round((6 + Math.min(1, gr) * 58) * v); R(cx, by - h - 2, 1, h + 2, 21); // 支柱
      R(cx + 1, by - h, 1, h, dark);
      for (let j = 0; j < h / 5; j++) R(cx - 3 + (j % 2) * 4 + sway, by - h + j * 5, 4, 3, j % 2 ? leaf : leafL);
      if (gr >= 1) {
        const fr = (p.fruits || []).length, ripe = p.ripe || 0, nShow = Math.min(9, Math.round((fr + ripe) / 4)), nRipe = Math.min(nShow, Math.round(ripe / 2));
        for (let k = 0; k < nShow; k++) { const fy = by - 10 - k * (h - 16) / Math.max(1, nShow), fx = cx + (k % 2 ? 2 : -3); R(fx, fy, 2, 2, k < nRipe ? 29 : (fr > 0 && k % 3 === 0 ? 22 : 18)); }
      }
    }
  }
}
(function zenLoop(time) { requestAnimationFrame(zenLoop); if (!ZEN.cv || ZEN.wrap.hidden || !S || !isMain(S)) return; zenDraw(time); })(0);
