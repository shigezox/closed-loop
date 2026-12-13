// ===== 本編の全景 — ドット絵（2026-12-08）。カンプ docs/comp/全景_最大_IBC2台_10坪.png を本番に =====
// 真横から見たパイプハウス。1m＝40ドット。色は素材ごとの5段の階段（影は青紫、光は暖色へずらす）＋網点。夜は色そのものを夜の色へ置き換える。並びは左から IBC（1〜2台）→分離層→ベッド（1・2・6台）→機械まわり。
// 状態（時刻・天気・土地・水位・魚・株の育ち・実・ヘドロ・ポンプ・ヒーター・停電）はすべて毎フレーム数式で描く
const ZEN = { cv: null, g: null, off: null, og: null, W: 400, H: 124, M: 40, key: '' };
function zenHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// 据え付け中（setup.js）：0＝まだ無い 1＝箱が届いた 2＝据えた。setup が無ければいつも2
function zb(k, i) { const s = typeof S === 'object' && S && S.setup; if (!s || s.done) return 2; i = i || 0; return i < (s.set[k] || 0) ? 2 : i < (s.box[k] || 0) ? 1 : 0; }
// 並び（m）。段階で変わるので、台数から毎回組み立てる
function zenLayout() {
  const NT = S.tanks || 1, NB = S.slots || 1, two = false, L = { NT, NB, tanks: [], beds: [], sumps: [] }; // ベッドは全部1列の横並び（2026-12-09。奥の2列は1台に見えたため）
  L.shop = 0.45; L.reg = 2.55; let x = 3.6; // 左端は入口と売り場（shop.js。棚は0.45〜2.45m・レジ台は2.55〜3.05m、ロボはレジの右で応対、お客さんはその左に立つ、ロボは右で応対）
  for (let i = 0; i < NT; i++) { L.tanks.push(x); x += 1.2 + (i < NT - 1 ? 0.2 : 0); }
  x += 0.3; const NS = S.sepN || 1, ND = S.drumN || NT; L.seps = []; for (let i = 0; i < NS; i++) { L.seps.push(x); x += 0.6 + (i < NS - 1 ? 0.15 : 0); } L.sep = L.seps[0]; x += 0.25; // 分離層（台数ぶん横に並べてつなぐ）
  L.drums = []; for (let i = 0; i < ND; i++) { L.drums.push(x); x += 0.58 + 0.12; } x += 0.25; // バイオチップ槽（青い200Lドラム缶、タンク1台に1本）
  const cols = two ? Math.ceil(NB / 2) : NB;
  for (let i = 0; i < NB; i++) { const c = two ? i % cols : i, back = two && i >= cols; L.beds.push({ x: x + c * 2.55, back, i }); }
  L.bedEnd = x + cols * 2.55 - 0.15;
  L.sumps.push(x + 0.3); // サンプは1個（1トン。ベッドの水が全部落ちても受けられる）
  L.mach = L.bedEnd + 0.35; L.scope = L.mach + 1.3; L.len = L.mach + 1.95; // 右端に顕微鏡の机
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
  const { vw, maxH } = cardsVis();
  let ch = Math.min(maxH, Math.round(vw * 0.55)), cw = Math.round(ch * ZEN.W / ZEN.H); if (cw < vw * 1.5) { cw = vw; /* 少しだけはみ出す程度なら、横送りにせず幅に合わせて全部見せる（1槽1ベッドなど） */ ch = Math.min(maxH, Math.floor(vw * ZEN.H / ZEN.W)); cw = Math.min(vw, Math.round(ch * ZEN.W / ZEN.H)); }
  ZEN.wrap.style.overflowX = cw > vw ? 'auto' : 'hidden';
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.margin = cw < vw ? '0 auto' : '0'; const pad = cardsLand() ? Math.max(0, Math.round((maxH - ch) / 2)) : Math.round(ch * 0.09); ZEN.wrap.style.marginTop = pad + 'px'; vis.style.height = (ch + pad * 2) + 'px'; // 上下に少しだけ黒（締まる）
}; }
// ---- 描く ----
// ---- 色（2026-12-08 二版）：32色の縛りを外し、素材ごとに5段の色の階段を持つ。影は青紫へ、光は暖かい側へ色相をずらす ----
// 夜・夕方は「暗い膜をかぶせる」のではなく、描く色そのものを夜の色へ置き換える（zenC）。光る物（ランプ・窓・ヒーター）だけは置き換えない
const ZR = {
  steel: ['#262f3a', '#3f4b57', '#65727c', '#93a0a6', '#c6d0d2'],
  hdpe: ['#74848e', '#9fadb3', '#c3cecf', '#dfe6e3', '#f5f6ef'],
  water: ['#0b2431', '#123a49', '#1b5262', '#2a6f7b', '#58a0a2'],
  algae: ['#12301f', '#1d4a2a', '#2f6634', '#4f8a3f', '#86b35a'],
  soil: ['#241815', '#3c2a24', '#574032', '#7a5d45', '#a3855f'],
  wood: ['#2e2019', '#4a3326', '#6b4c35', '#8f6c4b', '#b8926a'],
  leaf: ['#13291f', '#1f452b', '#336833', '#56913e', '#97c45a'],
  leafY: ['#3e3a1c', '#6b6026', '#9c8c34', '#c9b54a', '#e8d882'],
  floor: ['#1e1716', '#2c2220', '#3b2e29', '#4d3d33', '#62503f'],
  red: ['#5a1f24', '#8f3029', '#c9473a', '#e9694b', '#f79a72'],
  gold: ['#6e5422', '#a07c2e', '#cfa646', '#e9c96a', '#f6e4a2'],
  skin: ['#6a4538', '#94644f', '#c08b6c', '#d9a989', '#ecc9aa'],
  denim: ['#1f2740', '#2e3a5c', '#44557d', '#62749c', '#8a9bbd'],
  mud: ['#120f0c', '#241a14', '#3d2b1f', '#5c4330', '#86684a'],
};
const ZG = { n: 0, w: 0, d: 0, memo: {} }; // d: ハウスの中の暗さ（外より一段暗く、少し暖かく） // 今の光（n: 夜らしさ 0〜1、w: 夕方の暖かさ 0〜1）
function zenRgb(h) { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
function zenMix(a, b, t) { const A = zenRgb(a), B = zenRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
// 朝方・夕方・宵の口（2026-12-09）：日の出と日の入りからの時間で、光の色と空を描き分ける
//  明け方（日の出前1時間半）：青く薄暗い。地平だけ桃色　朝方（日の出から2時間）：冷たく淡い、もや
//  夕方（日の入り前2時間半）：金色から橙。影の側は赤紫　宵の口（日の入りから2時間）：深い青。地平に橙の名残、灯りがともる
function zenTwilight(S, wet) {
  ZG.c = 0; ZG.ph = null; ZG.s = 0; const L = dayLength(S), rise = 12 - L / 2, set = 12 + L / 2, h = hourOf(S) + 0.5, cut = wet ? 0.5 : 1;
  const q = v => Math.round(v * 20) / 20;
  if (h < rise && rise - h <= 1.5) { const s = 1 - (rise - h) / 1.5 * 0.6; ZG.ph = 'dawn'; ZG.s = s; ZG.n = q(Math.max(0.3, 0.92 - 0.5 * s)); ZG.c = q(0.7 * s); ZG.w = q(0.15 * s * cut); }
  else if (h >= rise && h - rise < 2) { const s = 1 - (h - rise) / 2; ZG.ph = 'morn'; ZG.s = s; ZG.n = q(Math.max(ZG.n, 0.3 * s)); ZG.c = q(0.65 * s); ZG.w = q(0.08 * s * cut); }
  else if (h <= set && set - h < 2.5) { const s = 1 - (set - h) / 2.5; ZG.ph = 'gold'; ZG.s = s; ZG.w = q(Math.min(1, 0.35 + 0.75 * s) * cut); ZG.c = 0; }
  else if (h > set && h - set <= 2) { const s = 1 - (h - set - 0.5) / 2; ZG.ph = 'blue'; ZG.s = s; ZG.n = q(Math.max(0.5, 0.92 - 0.38 * s)); ZG.c = q(Math.min(1, 0.4 + 0.6 * s)); ZG.w = 0; }
}
function zenC(h) { // 光の当たり方で色を置き換える
  const k = h + ZG.n.toFixed(2) + ZG.w.toFixed(2) + ZG.d.toFixed(2) + (ZG.c || 0).toFixed(2); const m = ZG.memo[k]; if (m) return m;
  let [r, g, b] = zenRgb(h);
  if (ZG.c > 0) { const c = ZG.c; r *= 1 - 0.24 * c; g *= 1 - 0.07 * c; b *= 1 + 0.14 * c; } // 青い時間：赤が抜けて青に寄る
  if (ZG.d > 0) { const d = ZG.d; r *= 1 - d * 0.92; g *= 1 - d; b *= 1 - d * 1.08; } // フィルムで光が和らぎ、中は外より暗い
  if (ZG.w > 0) { const w = ZG.w, l = 0.3 * r + 0.59 * g + 0.11 * b, hi = Math.min(1, l / 170); r = r * (1 + (0.1 + 0.14 * hi) * w); g = g * (1 + (0.02 * hi - 0.05) * w); b = b * (1 - (0.12 + 0.12 * hi) * w); r -= (1 - hi) * 6 * w; b += (1 - hi) * 8 * w; } // 夕方：明るい面は金色、暗い面は赤紫
  if (ZG.n > 0) { const l = 0.3 * r + 0.59 * g + 0.11 * b, n = ZG.n; r = r + (l * 0.32 + 8 - r) * n; g = g + (l * 0.38 + 12 - g) * n; b = b + (l * 0.58 + 34 - b) * n; }
  const out = `rgb(${Math.max(0, Math.min(255, r | 0))},${Math.max(0, Math.min(255, g | 0))},${Math.max(0, Math.min(255, b | 0))})`;
  return (ZG.memo[k] = out);
}
const ZB4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // ディザ（4×4の網点）
function zenDith(x, y) { return (ZB4[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }
// 空と遠景は重いので、時刻・天気・季節が変わったときだけ描き直して取っておく
const ZBG = { cv: null, key: '' };
function zenBg(Wd, F, cl, snowy, day, dusk) {
  const key = [Wd, cl, S.weather, snowy, Math.round(day * 8), Math.round(dusk * 6), ZG.n.toFixed(2), ZG.ph, (ZG.s || 0).toFixed(2)].join('|');
  if (ZBG.cv && ZBG.key === key && ZBG.cv.width === Wd) return ZBG.cv;
  if (!ZBG.cv) ZBG.cv = document.createElement('canvas'); const c = ZBG.cv; c.width = Wd; c.height = F; const g = c.getContext('2d'); ZBG.key = key;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const wet = S.weather === 'rain' || S.weather === 'typhoon', cloudy = S.weather !== 'sunny';
  // 空：上と地平の色を、昼・夕方・夜・曇りで決めて、網点でなめらかにつなぐ
  let top = '#2a6c8a', hor = '#a9d0d4';
  if (cloudy) { top = wet ? '#4a565e' : '#62747c'; hor = wet ? '#8a969a' : '#b4c0c2'; }
  const ts = ZG.s || 0, cl2 = cloudy ? 0.4 : 1; let band = null; // band：地平のすぐ上の細い色の帯
  if (ZG.ph === 'gold') { top = zenMix(top, '#46447a', ts); hor = zenMix(hor, '#f2994e', ts * cl2); band = ts > 0.5 && !cloudy ? zenMix('#ffc070', '#ff7a3c', ts) : null; }
  else if (ZG.ph === 'blue') { top = zenMix('#081030', '#14245e', ts); hor = zenMix('#1e2a54', cloudy ? '#4a5470' : '#4e5a92', ts); band = !cloudy ? zenMix('#3a3050', '#d97a4a', ts) : null; }
  else if (ZG.ph === 'dawn') { top = zenMix('#0c1330', '#243466', ts); hor = zenMix('#25305a', cloudy ? '#7a8090' : '#c9969a', ts); band = !cloudy && ts > 0.6 ? '#f0b49a' : null; }
  else if (ZG.ph === 'morn') { top = zenMix(top, '#4f6a92', ts * 0.9); hor = zenMix(hor, '#e6d2c4', ts * cl2); }
  else { if (dusk > 0) { top = zenMix(top, '#3d3a6e', dusk); hor = zenMix(hor, '#e39a66', dusk * cl2); }
    if (day < 0.15) { const n = 1 - day / 0.15; top = zenMix(top, '#070b1a', n); hor = zenMix(hor, '#1c2944', n); } }
  const hz = 86, steps = 10;
  for (let y = 0; y < hz; y++) { const tt = y / hz * steps, b = Math.floor(tt), f = tt - b;
    const c0 = zenMix(top, hor, Math.min(1, b / steps)), c1 = zenMix(top, hor, Math.min(1, (b + 1) / steps));
    for (let x = 0; x < Wd; x++) px(x, y, zenDith(x, y) < f ? c1 : c0); }
  if (band) for (let y = hz - 9; y < hz; y++) { const f = (y - (hz - 9)) / 9; for (let x = 0; x < Wd; x++) if (zenDith(x, y) < f * f) px(x, y, band); } // 地平の名残の光
  if (ZG.ph === 'morn' && ZG.s > 0.2) for (let y = hz - 22; y < hz; y++) { const f = (y - (hz - 22)) / 22 * ZG.s * 0.85; for (let x = 0; x < Wd; x++) if (zenDith(x, y) < f) px(x, y, '#e9e4dc'); } // 朝もや
  if (ZG.ph === 'blue' && !cloudy) for (let k = 0; k < Wd / 30; k++) { const x = zenHash(k + 700) * Wd | 0, y = zenHash(k + 800) * 40 | 0; px(x, y, '#c9d2ea'); } // 一番星たち
  // 星と月（夜・晴れ）
  if (day < 0.1 && !cloudy && !ZG.ph) { for (let k = 0; k < Wd / 6; k++) { const x = zenHash(k + 700) * Wd | 0, y = zenHash(k + 800) * 60 | 0; px(x, y, k % 5 ? '#6f7da0' : '#dfe6f4'); } R(Wd * 0.8, 14, 5, 5, '#e9e6cf'); R(Wd * 0.8 + 1, 13, 3, 7, '#e9e6cf'); R(Wd * 0.8 + 3, 14, 2, 3, '#c9c5aa'); }
  // 遠い山（空の色に溶ける）→ 中くらいの層（土地の景色）→ 手前の生け垣、の3層。遠いほど空の色に寄せる（空気遠近）
  const far = zenMix(zenMix(cl === 'warm' ? '#3f6b5a' : '#3d5560', '#0b1224', ZG.n * 0.7), hor, 0.84);
  for (let x = 0; x < Wd; x++) { const h = 10 + Math.sin(x * 0.021 + 1) * 5 + Math.sin(x * 0.057) * 3 + (cl === 'cold' ? 8 : 0); R(x, hz - h, 1, h, far); if (snowy && cl === 'cold') R(x, hz - h, 1, Math.max(1, h * 0.35), zenMix('#e8eef2', hor, 0.4)); }
  const midC = zenMix(zenMix(cl === 'cold' ? '#1f3a2c' : cl === 'warm' ? '#2c5a34' : '#3a4a58', '#0b1224', ZG.n * 0.75), hor, 0.66), midL = zenMix(midC, hor, 0.2);
  if (cl === 'cold') { for (let k = 0; k < Wd / 7; k++) { const x = k * 7 + zenHash(k) * 4, h = 9 + zenHash(k + 3) * 11; for (let j = 0; j < h; j++) { const hw = (h - j) * 0.32; R(x - hw, hz - j, hw * 2 + 1, 1, j % 3 === 0 && snowy ? zenMix('#e8eef2', hor, 0.3) : (j > h * 0.6 ? midL : midC)); } } }
  else if (cl === 'warm') { for (let k = 0; k < Wd / 38; k++) { const x = k * 38 + zenHash(k + 7) * 16, h = 16 + zenHash(k + 9) * 10; R(x, hz - h, 2, h, midC); R(x + 1, hz - h, 1, h, midL); for (let a = -3; a <= 3; a++) { R(x + a * 3 - 2, hz - h - 2 + Math.abs(a) * 1.2, 6, 2, Math.abs(a) < 2 ? midL : midC); } }
    for (let x = 0; x < Wd; x++) R(x, hz - 3 - (zenHash(x + 40) > 0.7 ? 1 : 0), 1, 3, midC); }
  else { for (let k = 0; k < Wd / 26; k++) { const x = k * 26 + zenHash(k + 20) * 8, w = 16 + zenHash(k + 21) * 8, h = 7 + zenHash(k + 22) * 7; R(x, hz - h, w, h, midC); R(x, hz - h, 2, h, midL);
      for (let j = 0; j < 5; j++) R(x - 2 + j, hz - h - 5 + j, w + 4 - j * 2, 1, j === 0 ? midL : zenMix(midC, '#000000', 0.15));
      for (let q = 0; q < 2; q++) { const wx = x + 4 + q * (w - 10), wy = hz - h + 3; const lit = day < 0.3 && zenHash(k * 3 + q + 40) > 0.35; R(wx, wy, 3, 2, lit ? '#f2c66a' : zenMix(midC, '#000000', 0.3)); if (lit) { g.fillStyle = 'rgba(242,198,106,0.18)'; g.fillRect(wx - 1, wy - 1, 5, 4); } } } }
  // 地面（外）：奥から手前へ少し暗く
  const nite = c => zenMix(c, zenMix('#0b1224', '#2a3550', snowy ? 0.8 : 0.2), ZG.n * 0.8), gr0 = nite(snowy ? '#dfe7ea' : cl === 'warm' ? '#6d9a46' : '#5b8a44'), gr1 = nite(snowy ? '#b9c6cc' : cl === 'warm' ? '#3e6a2e' : '#335f30');
  for (let y = hz; y < F; y++) { const f = (y - hz) / (F - hz) * 4, b = Math.floor(f), fr = f - b; for (let x = 0; x < Wd; x++) px(x, y, zenMix(gr0, gr1, Math.min(1, (b + (zenDith(x, y) < fr ? 1 : 0)) / 4))); }
  R(0, hz, Wd, 1, zenMix(gr0, '#ffffff', 0.2));
  return c;
}
// 細かい網点や丸みは毎コマ描くと重いので、形と光の具合ごとに小さな絵にして取っておく（光が変わると描き直す）
const ZC = new Map();
function zenSprite(key, w, h, draw) {
  key += '|' + ZG.n.toFixed(2) + ZG.w.toFixed(2) + ZG.d.toFixed(2) + (ZG.c || 0).toFixed(2); let c = ZC.get(key);
  if (!c) { if (ZC.size > 400) ZC.clear(); c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); const gg = c.getContext('2d');
    draw((x, y, ww, hh, col) => { gg.fillStyle = zenC(col); gg.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh))); }, gg); ZC.set(key, c); }
  return c;
}
// ---- 描く ----
function zenDraw(time) {
  const g = ZEN.og, M = ZEN.M, Wd = ZEN.W, Hd = ZEN.H, F = 112, t = time * 0.001;
  { const lk = [S.tanks, S.slots, S.sepN, S.drumN].join(); if (ZEN.lk !== lk) { ZEN.lk = lk; if (ZEN.L) { fit(); return; } } } // 台数が変わったら並びを作り直す（据え付けの途中など）
  const L = ZEN.L || zenLayout();
  const m = v => v * M;
  const sun = sunPPFD(S), day = Math.min(1, sun / 300), outT = outdoorT(S), cl = S.climate || 'temperate', hr = hourOf(S);
  const mo = dateOf(S).m, winter = mo === 12 || mo <= 3, snowy = cl === 'cold' && winter && outT < 3;
  const wet = S.weather === 'rain' || S.weather === 'typhoon', run = pumpRunning(S), out = S.outage > 0, sunny = S.weather === 'sunny';
  const dusk = day > 0 && day < 0.7 ? Math.max(0, 1 - day / 0.7) * (hr > 12 ? 1 : 0.6) : 0;
  ZG.n = Math.round(Math.min(1, Math.max(0, (0.35 - day) / 0.35) * 0.92 + (wet ? 0.08 : 0)) * 20) / 20; ZG.w = Math.round(dusk * 20) / 20; ZG.d = 0; zenTwilight(S, wet); // 光の段階は1/20刻み（取っておいた絵を使い回せるように）
  if (Object.keys(ZG.memo).length > 4000) ZG.memo = {};
  const C = zenC, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const Rc = (x, y, w, h, col) => R(x, y, w, h, C(col)); // 光で置き換えた色で塗る
  const A = (x, y, w, h, rgba) => { g.fillStyle = rgba; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  // 素材の箱：上の縁に光、右と下に影、中は2段の色を網点で混ぜる
  const box = (x, y, w, h, r, opt = {}) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    g.drawImage(zenSprite('box' + w + 'x' + h + r[2] + (opt.grad !== false), w, h, P => {
      P(0, 0, w, h, r[2]);
      if (opt.grad !== false) for (let j = Math.floor(h * 0.55); j < h; j++) for (let i = 0; i < w; i++) if (zenDith(i, j) < (j - h * 0.55) / (h * 0.45) * 0.9) P(i, j, 1, 1, r[1]);
      P(0, 0, w, 1, r[4]); P(0, 1, 1, h - 1, r[3]); P(w - 1, 1, 1, h - 1, r[1]); P(0, h - 1, w, 1, r[0]); }), x, y);
  };
  const shadow = (x, w, a = 0.35) => { for (let j = 0; j < 4; j++) A(x - 3 + j, F + j, w + 6 - j * 2, 1, `rgba(8,6,10,${a * (1 - j * 0.22)})`); };
  // 1) 空と遠景（取っておいた絵）
  g.drawImage(zenBg(Wd, F, cl, snowy, day, dusk), 0, 0);
  // 雲（ゆっくり流れる。上側に光、下側に影）
  if (S.weather !== 'typhoon') { const nc = sunny ? 3 : 7; for (let k = 0; k < nc; k++) { const w = 30 + zenHash(k + 60) * 40, x = ((zenHash(k + 61) * (Wd + 80) + t * (1 + zenHash(k + 62))) % (Wd + 80)) - 60, y = 14 + zenHash(k + 63) * 30;
      const cTop = C(sunny ? '#f2f4f0' : '#b9c2c4'), cMid = C(sunny ? '#d4dde0' : '#8f9a9e'), cBot = C(sunny ? '#a9bcc4' : '#6c787d');
      for (let j = 0; j < 9; j++) { const hw = w / 2 * Math.sqrt(1 - Math.pow((j - 4.5) / 5, 2)) * (0.8 + 0.2 * Math.sin(j + k)); R(x + w / 2 - hw + (j % 2), y + j, hw * 2, 1, j < 3 ? cTop : j < 6 ? cMid : cBot); } } }
  // 雨・雪（外）
  if (wet) for (let k = 0; k < 90; k++) { const x = (zenHash(k) * Wd + t * 40) % Wd, y = (zenHash(k + 100) * F + t * 150) % F; A(x, y, 1, 3, 'rgba(190,205,215,0.45)'); }
  if (snowy && !sunny) for (let k = 0; k < 70; k++) { const x = (zenHash(k + 200) * Wd + Math.sin(t + k) * 4) % Wd, y = (zenHash(k + 300) * F + t * 12) % F; A(x, y, 1, 1, 'rgba(240,244,248,0.85)'); }
  // フィルム越しの外：白くかすんで、明るく遠く見える。ここから先（ハウスの中）は一段暗い色で描く
  // 農業用フィルム：外は白く乳白にぼやける。上ほど（屋根側）濃く、下の裾は少し透ける。ゆるみのしわが縦の淡い光の筋になる
  for (let y = 10; y < F; y++) A(0, y, Wd, 1, `rgba(232,237,236,${(0.62 - 0.14 * (y - 10) / (F - 10)) * (1 - ZG.n * 0.6)})`);
  for (let k = 0; k < Wd / 9; k++) { const x = zenHash(k + 1200) * Wd, w = 1 + (zenHash(k + 1300) * 3 | 0); A(x, 12, w, F - 14, `rgba(255,255,252,${(0.04 + zenHash(k + 1400) * 0.07) * (1 - ZG.n)})`); }
  ZG.d = 0.26 * (1 - ZG.n * 0.6) * (sunny ? 1 : 0.7);
  // 2) ハウスの中：床（奥が明るく手前が暗い、網点でつなぐ）
  g.drawImage(zenSprite('floor' + Wd, Wd, Hd - F, P => {
    for (let y = 0; y < Hd - F; y++) { const f = y / (Hd - F) * 3, b = Math.floor(f), fr = f - b; const c0 = ZR.floor[3 - Math.min(3, b)], c1 = ZR.floor[3 - Math.min(3, b + 1)]; for (let x = 0; x < Wd; x++) P(x, y, 1, 1, zenDith(x, y) < fr ? c1 : c0); }
    for (let i = 0; i < Wd / 3; i++) P(zenHash(i + 500) * Wd, 2 + zenHash(i + 600) * 10, 1 + (i % 3 === 0), 1, i % 4 ? ZR.floor[1] : ZR.floor[4]); }), 0, F);
  // 骨の影が床に斜めに落ちる（晴れた昼）
  if (sunny && day > 0.4) for (let x = 6; x < Wd + 20; x += 20) for (let j = 0; j < Hd - F; j++) A(x + j * 0.8 - 10, F + j, 1, 1, 'rgba(10,8,14,0.22)');
  const mx = m(L.mach);
  // 届いた箱（据え付け前）：木の箱にテープ
  const crate = (x, w) => { const h = Math.max(10, Math.min(22, Math.round(w * 0.4))); shadow(x, w, 0.3); box(x, F - h, w, h, ZR.wood); Rc(x + 1, F - h + Math.round(h / 2), w - 2, 1, ZR.wood[1]); Rc(x + Math.round(w / 2) - 1, F - h, 2, h, '#c9b27a'); };
  // 3) 機械まわり
  if (zb('mach') === 1) crate(mx + 22, 30);
  if (zb('mach') === 2) for (let i = 0; i < L.NT; i++) { const bx = mx + 22 + i * 13; shadow(bx, 11, 0.3); box(bx, F - 11, 11, 11, ZR.steel); Rc(bx + 3, F - 7, 6, 1, ZR.steel[0]); Rc(bx + 3, F - 5, 6, 1, ZR.steel[0]); }
  if (S.eq.scope && zb('scope') === 1) crate(m(L.scope), 22);
  if (S.eq.scope && zb('scope') === 2) { const sx = m(L.scope); shadow(sx, 20, 0.3); box(sx, F - 18, 22, 3, ZR.wood); for (const lx of [1, 19]) Rc(sx + lx, F - 15, 2, 15, ZR.steel[1]); // 机と顕微鏡（台・柱・腕・筒・ステージ）
    Rc(sx + 6, F - 20, 10, 2, '#2a2f33'); Rc(sx + 13, F - 31, 3, 11, '#2a2f33'); Rc(sx + 13, F - 31, 1, 11, '#4a5258'); Rc(sx + 8, F - 33, 4, 9, '#d9dee0'); Rc(sx + 8, F - 33, 1, 9, '#f2f5f5'); Rc(sx + 9, F - 35, 2, 2, '#2a2f33'); Rc(sx + 6, F - 24, 9, 1, '#3a4248'); Rc(sx + 12, F - 30, 3, 3, '#3a4248'); }
  const px = mx + 22, py = F - 64; if (zb('mach') === 2) { box(px, py, 20, 26, ZR.steel); Rc(px + 2, py + 2, 16, 8, ZR.steel[0]); Rc(px + 9, py + 26, 2, F - py - 37, ZR.steel[1]); }
  const lights = []; // 光る物は最後に、置き換えない色とにじみで
  const washes = [], diodes = []; // 育成LED：ハウス全体に回る赤紫のにじみ（フィルムの後に）と、赤・青の粒
  const led = (k, on, col) => { if (on) lights.push([px + 4 + k * 5, py + 5, 2, 2, col, 3]); else Rc(px + 4 + k * 5, py + 5, 2, 2, ZR.steel[1]); };
  if (zb('mach') === 2) { led(0, run, '#8cf06a'); led(1, S.heaterOn && !out, '#ff6a4a'); led(2, S.coolOn && !out, '#6ad4ff'); }
  if (S.bsf && zb('bsf') === 1) crate(mx + 2, 18);
  if (S.bsf && zb('bsf') === 2) { const bx = mx + 2; shadow(bx, 18, 0.3); box(bx, F - 14, 18, 14, ZR.wood); Rc(bx + 2, F - 12, 14, 3, ZR.mud[1]); for (let i = 0; i < 4; i++) Rc(bx + 3 + i * 4, F - 8, 2, 1, ZR.wood[1]); }
  if (S.eq.wellcool) { const wx = m(L.tanks[0]) - 12; box(wx, F - 20, 4, 20, ZR.steel); box(wx - 2, F - 22, 8, 3, ZR.steel); Rc(wx + 4, F - 18, m(0.12) + 12, 2, ZR.water[3]); Rc(wx + 4, F - 18, m(0.12) + 12, 1, ZR.water[4]); }
  // 4) 管（上に光る線）
  const pipeY = F - 56, pipe = (x, y, w, h) => { Rc(x, y, w, h, ZR.steel[3]); if (w > h) Rc(x, y, w, 1, ZR.steel[4]); else Rc(x, y, 1, h, ZR.steel[4]); };
  const lastSump = m(L.sumps[L.sumps.length - 1]) + 20;
  if (zb('pipe') === 2) { pipe(m(L.tanks[0]) + m(0.6), pipeY, lastSump - (m(L.tanks[0]) + m(0.6)), 2);
  for (const s of L.sumps) pipe(m(s) + 20, pipeY, 2, F - pipeY - 22); }
  // 5) IBC：半透明の白い樹脂。水の深さで色が変わり、魚が影として透ける。籠は鉄（光る縁と錆）
  const fishSp = S.mainFish || 'tilapia', alive = S.fish.filter(f => !f.dead), perTank = Math.ceil(alive.length / L.NT);
  const FC = fishSp === 'trout' ? ['#6f7a80', '#a9b2b4', '#c98a84'] : fishSp === 'catfish' ? ['#2c231d', '#4a3a2e', '#5e4a3a'] : ['#3f4a52', '#6a7880', '#8a969c'];
  const coldSlow = Math.max(0.15, Math.min(1, (S.T - 4) / 18)), WR = S.green > 0.3 ? ZR.algae : ZR.water;
  L.tanks.forEach((tx0, ti) => {
    { const st = zb('tank', ti); if (st < 2) { if (st) crate(Math.round(m(tx0)), m(1.2)); return; } }
    const x = Math.round(m(tx0)), w = m(1.2), pal = 6, h = Math.round(m(1.02)), y = F - pal - h;
    shadow(x, w, 0.4);
    box(x - 1, F - pal, w + 2, 2, ZR.wood); for (const fx of [0, 0.44, 0.88]) box(x + w * fx, F - pal + 2, 6, pal - 2, ZR.wood, { grad: false });
    const fill = Math.max(0.3, Math.min(1, S.vol / S.cap)), wl = Math.round(y + 6 + (1 - fill) * (h - 10));
    // 水：上が明るく、深いほど暗い（網点で4段）
    { const ww = Math.round(w - 6), hh = F - pal - 2 - wl; g.drawImage(zenSprite('water' + ww + 'x' + hh + WR[0], ww, hh, P => { for (let j = 0; j < hh; j++) { const f = j / hh * 3, b = Math.floor(f), fr = f - b; const c0 = WR[3 - Math.min(3, b)], c1 = WR[3 - Math.min(3, b + 1)]; for (let i = 0; i < ww; i++) P(i, j, 1, 1, zenDith(i, j) < fr ? c1 : c0); } }), x + 3, wl); }
    // 水の中のゆらめき（光の筋）
    if (day > 0.3) for (let k = 0; k < 5; k++) { const yy = wl + 3 + ((k * 7 + t * 2) % (F - pal - wl - 8)); A(x + 6 + ((k * 13 + t * 5) % (w - 16)), yy, 4 + k % 3, 1, 'rgba(160,220,220,0.18)'); }
    const n = Math.min(28, Math.max(0, perTank - (ti === L.NT - 1 ? perTank * L.NT - alive.length : 0)));
    for (let k = 0; k < n; k++) {
      const f = alive[ti * perTank + k]; if (!f) break;
      const len = Math.max(3, Math.min(16, 3 + Math.sqrt(f.w) * 0.55)), sp = (0.08 + zenHash(k + ti * 50) * 0.12) * coldSlow, ph = zenHash(k + 7 + ti * 50);
      const u = (ph + t * sp) % 2, dir = u < 1 ? 1 : -1, fx = x + 5 + (u < 1 ? u : 2 - u) * (w - 10 - len);
      const fy = wl + 4 + zenHash(k + 30 + ti * 50) * (F - pal - wl - 10) + Math.sin(t * 0.8 + k) * 1.5, fh = Math.max(2, Math.round(len * 0.28));
      Rc(fx, fy, len, fh, FC[0]); Rc(fx + 1, fy, len - 2, 1, FC[1]); if (fishSp === 'trout' && len > 6) Rc(fx + 2, fy + 1, len - 4, 1, FC[2]);
      Rc(dir > 0 ? fx - 2 : fx + len, fy - 1, 2, fh + 1, FC[0]);
    }
    // 樹脂の壁：水の上は白く濃く、水の下は薄く。縦のうっすらした筋
    const sh = v => Math.round(v * (1 - ZG.d)); A(x + 2, y + 2, w - 4, h - 2, `rgba(${sh(225)},${sh(232)},${sh(230)},0.34)`); A(x + 2, y + 2, w - 4, Math.max(0, wl - y - 2), `rgba(${sh(232)},${sh(238)},${sh(234)},0.82)`);
    for (let i = 0; i < w - 4; i += 3) A(x + 2 + i, y + 2, 1, h - 2, `rgba(255,255,250,${0.05 + zenHash(i + ti * 9) * 0.06})`);
    A(x + 2, y + 2, 3, h - 2, 'rgba(255,255,250,0.22)'); A(x + w - 5, y + 2, 3, h - 2, 'rgba(40,50,60,0.16)'); // 左の光、右の影
    Rc(x + 3, wl, w - 6, 1, WR[4]);
    if (S.eq.air && !out) for (let k = 0; k < 7; k++) Rc(x + 8 + zenHash(k + ti) * (w - 16), wl - ((t * 3 + k) % 2 < 1 ? 1 : 0), 1, 1, '#eef4f2');
    // ヒーター：ヒートポンプ併用のときは、補助の電気ヒーターが入ったときだけ赤く光る
    if (S.eq.heater) { if ((S.eq.heatpump ? S.backupOn : S.heaterOn) && !out) { lights.push([x + w - 9, wl + 3, 2, 20, '#ff5a3a', 3]); } else Rc(x + w - 9, wl + 3, 2, 20, ZR.steel[1]); }
    // 籠：縁は光る、ところどころ錆
    for (let k = 0; k <= 8; k++) { const gx = Math.round(x - 1 + k * (w - 1) / 8); Rc(gx, y - 1, 1, h, ZR.steel[3]); Rc(gx, y - 1, 1, 2, ZR.steel[4]); if (zenHash(k + ti * 20) > 0.6) Rc(gx, y + h * (0.3 + zenHash(k + 1) * 0.5), 1, 2, '#8a5a3a'); }
    for (let k = 0; k < 5; k++) { const gy = Math.round(y - 1 + k * (h - 3) / 4); Rc(x - 1, gy, w + 2, 1, ZR.steel[3]); Rc(x - 1, gy, w + 2, 1, k === 0 ? ZR.steel[4] : ZR.steel[3]); Rc(x - 1, gy + 1, w + 2, 1, ZR.steel[1]); }
    Rc(x + 5, F - pal - 5, 6, 4, ZR.steel[0]); Rc(x + 8, F - pal - 6, 3, 1, ZR.red[2]);
    pipe(x + w / 2 - 1, pipeY, 2, y - pipeY + 2);
    if (run) for (let k = 0; k < 4; k++) Rc(x + w / 2, y + 1 + ((t * 30 + k * 4) % Math.max(2, wl - y)), 1, 2, WR[4]);
    pipe(x + w - 2, y + 10, (m(L.sep) - x - w) + 2, 2);
  });
  // 6) 分離層：灰色の樹脂の円筒＋コーン。側面に丸みの光
  for (const [si, sx0] of L.seps.entries()) { if (zb('sep', si) === 1) crate(Math.round(m(sx0)), m(0.6));
  if (zb('sep', si) === 2) { const x = Math.round(m(sx0)), w = m(0.6), base = F - 10, cy = base - 34;
    shadow(x + 4, w - 8, 0.3);
    g.drawImage(zenSprite('sep' + w, w, 34, P => {
      const cyl = (yy, hw) => { for (let i = -hw; i < hw; i++) { const u = (i + hw) / (hw * 2), r = u < 0.15 ? 4 : u < 0.35 ? 3 : u < 0.75 ? 2 : u < 0.9 ? 1 : 0; P(w / 2 + i, yy, 1, 1, ZR.steel[r]); } };
      for (let j = 0; j < 20; j++) cyl(j, w / 2);
      const n = 14; for (let k = 0; k < n; k++) cyl(20 + k, Math.round(w / 2 - k * (w / 2 - 2) / n)); }), x, cy);
    // 中身は見えない（不透明）が、ヘドロの量は横の覗き窓で読む
    const P = S.sep || { solids: 0, rot: 0 }, lvl = Math.min(1.2, P.solids / sepCap(S));
    Rc(x + w / 2 - 2, cy + 4, 4, 26, ZR.water[1]); const mh = Math.round(lvl * 22); Rc(x + w / 2 - 2, cy + 30 - mh, 4, mh, P.rot > 0.45 ? ZR.mud[0] : P.rot > 0.2 ? ZR.mud[2] : ZR.mud[3]); Rc(x + w / 2 - 2, cy + 4, 1, 26, ZR.water[3]);
    if (P.rot > 0.3) for (let k = 0; k < 3; k++) Rc(x + w / 2 - 1 + (k % 2), cy + 5 + ((t * 5 + k * 6) % (26 - mh)), 1, 1, '#9fb3a0');
    Rc(x + 2, cy + 20, 1, 24, ZR.steel[1]); Rc(x + w - 3, cy + 20, 1, 24, ZR.steel[1]); pipe(x + w / 2 - 1, base, 2, 10);
    pipe(x + w, cy + 4, (si < L.seps.length - 1 ? m(L.seps[si + 1]) : m(L.beds[0].x)) - x - w, 2);
  } }
  // バイオチップ槽：青いポリドラム缶（直径58cm×高さ90cm）。リブ2本、フタの締め輪、上からエアの細管。中は見えない
  for (const [di, dx] of (L.drums || []).entries()) { if (zb('drum', di) < 2) { if (zb('drum', di)) crate(Math.round(m(dx)), 23); continue; } const x = Math.round(m(dx)), w = 23, h = 36, y = F - h;
    shadow(x + 2, w - 4, 0.35);
    g.drawImage(zenSprite('drum2' + w + 'x' + h, w + 2, h, P => { const DB = ['#0d2440', '#16385f', '#1f4f86', '#2f6bb0', '#5e95d4'], c0 = (w + 2) / 2; // 樽のようにうっすら胴がふくらむ。横筋なし
      for (let j = 3; j < h; j++) { const dd = Math.min(j - 3, h - 1 - j), ins = dd < 1 ? 2 : dd < 4 ? 1 : 0, L = Math.round(c0 - w / 2) + ins - 1 + 1, Rr = Math.round(c0 + w / 2) - ins + 1; // 上下の角を丸く、胴はまっすぐ
        for (let i = L; i < Rr; i++) { const u = (i - L + 0.5) / (Rr - L); P(i, j, 1, 1, DB[u < 0.1 ? 2 : u < 0.28 ? 4 : u < 0.48 ? 3 : u < 0.8 ? 2 : u < 0.93 ? 1 : 0]); } }
      const L0 = Math.round(c0 - w / 2 + 0.5), W0 = w - 1;
      P(L0, 0, W0, 3, '#1c2024'); P(L0 + 1, 0, W0 - 2, 1, '#3a4046'); // 黒いフタ
      P(L0 - 0, 3, W0, 1, '#93a0a6'); P(L0 + 2, 3, 4, 1, '#dfe6e8'); P(L0 + W0 - 4, 2, 3, 2, '#65727c'); // 銀の締め輪とレバー
      P(L0 + 1, h - 1, W0 - 2, 1, DB[0]); }), x - 1, y);
    Rc(x + 6, y - 7, 1, 7, '#2a2f33'); Rc(x + 6, y - 7, 3, 1, '#2a2f33'); // エアの細管
    if (airRunning(S) && !out) lights.push([x + 4, y - 3, 1, 1, '#9fd8e6', 1]); }
  // 7) サンプ（中の水が見える箱。縁に光）
  for (const s of L.sumps) { if (zb('sump') < 2) { if (zb('sump')) crate(Math.round(m(s)), 60); continue; } const x = Math.round(m(s)), sw = 60, lv = Math.max(0, Math.min(1, sumpLevel(S) / S.sump.cap)), top = F - 1 - Math.round(21 * lv); shadow(x, sw, 0.35); box(x, F - 24, sw, 24, ZR.steel); Rc(x + 2, F - 22, sw - 4, 21, ZR.steel[0]); for (let j = top; j < F - 1; j++) Rc(x + 2, j, sw - 4, 1, WR[j < F - 16 ? 3 : j < F - 8 ? 2 : 1]); Rc(x + 2, top, sw - 4, 1, WR[4]);
    box(x + sw - 11, F - 13, 6, 11, ZR.steel); if (run) lights.push([x + sw - 9, F - 11, 2, 2, '#8cf06a', 2]); else Rc(x + sw - 9, F - 11, 2, 2, ZR.red[1]); }
  // 8) ベッドと作物（後ろの列から）
  const bedsSorted = L.beds.slice().sort((a, b) => (b.back ? 1 : 0) - (a.back ? 1 : 0));
  // 苗床：ベッドの下（2台目の脚のあいだ）の低い台に、セルトレイと小さな育成灯。種から育てている芽が伸びていく
  if (L.beds.length && zb('bed', 0) === 2) { const one = L.beds.length < 2, B = L.beds[one ? 0 : 1], nx = m(B.x) + (one ? 62 : 10), nw = one ? 24 : 32, /* ベッド1台のときは水槽を避けて右寄せ */ ny = F - 12, N = (typeof rbNurs === 'function' ? rbNurs(S) : []);
    shadow(nx, nw, 0.25); box(nx, ny, nw, 3, ZR.steel); Rc(nx + 1, ny + 3, 1, F - ny - 3, ZR.steel[1]); Rc(nx + nw - 2, ny + 3, 1, F - ny - 3, ZR.steel[1]);
    Rc(nx + 1, ny - 2, nw - 2, 2, '#1c2024'); Rc(nx + 1, ny - 2, nw - 2, 1, '#2a3036'); // 黒いセルトレイ
    for (let i = 0; i < nw - 2; i += 2) Rc(nx + 1 + i, ny - 2, 1, 1, ZR.soil[2]);
    Rc(nx + 2, F - 29, nw - 4, 1, ZR.steel[2]); // 育成灯（ベッドの底に吊る）
    const on = N.length && S.ledOn !== false && !out; if (on) { lights.push([nx + 3, F - 28, nw - 6, 1, '#ff4fd8', 2]); }
    N.slice(0, 6).forEach((x, k) => { const tot = rbSowOf(x.sp)[1] * 24, pr = Math.max(0, Math.min(1, 1 - (x.at - S.t) / tot)), sw = Math.floor((nw - 2) / Math.min(6, N.length)), sx = nx + 1 + k * sw;
      for (let i = 0; i < sw - 1; i += 2) { const h = Math.round(pr * (3 + zenHash(i + k * 13 + 900) * 2)); if (h <= 0) continue;
        Rc(sx + i, ny - 2 - h, 1, h, ZR.leaf[2]); Rc(sx + i, ny - 2 - h, 1, 1, ZR.leaf[pr > 0.6 ? 4 : 3]); if (pr > 0.5) Rc(sx + i + 1, ny - 1 - h, 1, 1, ZR.leaf[3]); } }); }
  for (const B of bedsSorted) { if (zb('bed', B.i) < 2) { if (zb('bed', B.i)) crate(Math.round(m(B.x)) + 20, m(2.4) - 40); continue; } const n0 = ZG.n, lit = bedLedOn(S, B.i); if (lit) ZG.n = Math.round(n0 * 0.3 * 20) / 20; ZEN.lit = lit ? Math.round((0.14 + 0.26 * n0) * 20) / 20 : 0; zenBed(g, Rc, A, box, shadow, m(B.x), F, B.back, S.plants[B.i], B.i, t); ZG.n = n0; ZEN.lit = 0; } // LEDの下の株は夜でも色が見える
  // 育成LED：ベッドの上1.2mほどに吊るした細長い灯具。点いているときは下へ淡い光の帯と、夜はにじみ
  for (const B of L.beds) { if (!(S.bedLed && S.bedLed[B.i])) continue;
    const bx = Math.round(m(B.x)), by = Math.round(F - 42 - (B.back ? 10 : 0)), ly = by - 50 - (B.back ? 2 : 0), lw = Math.round(m(2.2)), lx = bx + Math.round(m(0.1)), on = bedLedOn(S, B.i);
    A(lx + 6, 12, 1, ly - 12, 'rgba(30,36,44,0.5)'); A(lx + lw - 7, 12, 1, ly - 12, 'rgba(30,36,44,0.5)'); // 吊りワイヤー
    if (on) { const k0 = 0.07 + 0.22 * ZG.n; // 赤＋青の育成光＝赤紫。夜ほど強く（夜中にびっくりするほど光っているハウスのあれ）
      for (let j = 1; j < F - ly; j++) { const u = j / (F - ly), sp = Math.round(j * 0.35); A(lx + 2 - sp, ly + j, lw - 4 + sp * 2, 1, `rgba(214,70,255,${k0 * (1 - u * 0.7) * (j < by - ly ? 1 : j < by - ly + 13 ? 0.12 : 0.55)})`); } // ベッドの横板の高さはほとんど染めない
      A(lx - 14, F - 3, lw + 28, 3, `rgba(255,90,230,${0.1 + 0.25 * ZG.n})`); // 床に落ちた光
      lights.push([lx, ly + 2, lw, 1, '#ff4fd8', 4]); washes.push([lx + lw / 2, ly + 30]);
      for (let q = 0; q < lw - 2; q += 2) diodes.push([lx + 1 + q, ly + 2, (q >> 1) % 3 === 2 ? '#6f7dff' : '#ff3a5c']); }
    box(lx, ly, lw, 3, ZR.steel, { grad: false }); }
  // 8.5) ロボの充電台（2026-12-13）：待ち場所の床の板と、奥の柱。充電中は柱の灯が緑にまたたく（停電で充電できないときは黄）
  if (typeof rbOn === 'function' && rbOn(S) && typeof rbHome === 'function') { const dx = Math.round(m(rbHome(L)));
    box(dx - 9, F - 2, 18, 2, ZR.steel, { grad: false }); box(dx + 7, F - 16, 3, 14, ZR.steel, { grad: false }); R(dx + 6, F - 17, 5, 1, '#2a3034');
    const on = S.rbDock, lit = on && (S.rbChg ? (Math.floor(t * 2) % 2 === 0) : true); R(dx + 8, F - 13, 1, 2, on ? (S.rbChg ? (lit ? '#8ff0a0' : '#3f8a50') : '#f0c060') : '#34413a'); }
  // 9) ロボット（robot.js）。歩いて作業しに行く
  if (typeof zenRobot === 'function') zenRobot(Rc, box, shadow, lights, m, F, t);
  // ヒートポンプの室外機：分離層とベッドの間の床。運転中はファンが回り、緑の灯
  if (S.eq.heatpump) { const x = Math.round(m(L.sep) + m(0.6)) + 1, y = F - 11; box(x, y, 12, 11, ZR.steel); Rc(x + 2, y + 2, 7, 7, ZR.steel[0]);
    const on = S.heaterOn && !out, ang = on ? t * 9 : 0.3; for (let k = 0; k < 3; k++) { const a = ang + k * 2.1; Rc(x + 5 + Math.round(Math.cos(a) * 2), y + 5 + Math.round(Math.sin(a) * 2), 1, 1, ZR.steel[3]); } Rc(x + 5, y + 5, 1, 1, ZR.steel[4]);
    if (on) lights.push([x + 10, y + 2, 1, 1, '#8cf06a', 1]); else Rc(x + 10, y + 2, 1, 1, ZR.steel[1]); pipe(x + 6, y - 6, 1, 6); }
  // 保温カーテン：夜は屋根の下に銀色の幕を張る（骨の間でたるむ）。昼は肩にたたんで寄せてある
  if (S.eq.curtain && S.house) { if (curtainShut(S)) { for (let x = 0; x < Wd; x++) { const u = (x % 20) / 20, sag = Math.round(Math.sin(u * Math.PI) * 2); A(x, 15 + sag, 1, 1, 'rgba(196,204,214,0.55)'); A(x, 16 + sag, 1, 1, 'rgba(150,160,175,0.35)'); }
      A(0, 17, 3, F - 17, 'rgba(190,198,210,0.25)'); A(Wd - 3, 17, 3, F - 17, 'rgba(190,198,210,0.25)'); A(0, 17, Wd, F - 17, 'rgba(170,180,200,0.05)'); }
    else for (let x = 0; x < Wd; x += 20) { A(x + 1, 14, 6, 2, 'rgba(200,206,214,0.5)'); A(x + 2, 16, 4, 1, 'rgba(150,158,170,0.4)'); } }
  // 育成LEDの照り返し：右のベッドの光が、タンクと分離層の右側の面にうっすら回る
  { const nLit = L.beds.filter(B => bedLedOn(S, B.i)).length;
    if (nLit) { const a = (0.08 + 0.3 * ZG.n) * Math.min(1, 0.5 + nLit / 4), col = k => `rgba(225,90,255,${(a * k).toFixed(3)})`;
      L.tanks.forEach((tx0, ti) => { const x = Math.round(m(tx0)), w = m(1.2), h = Math.round(m(1.02)), y = F - 6 - h, k = ti === L.NT - 1 ? 1 : 0.45;
        A(x + w - 1, y - 1, 2, h + 1, col(k)); for (let j = 1; j <= 6; j++) A(x + w - 1 - j * 2, y - 1, 2, h + 1, col(k * 0.32 * (1 - j / 7))); A(x - 1, y - 1, w + 2, 1, col(k * 0.6)); }); // 籠の右の縁と、上の枠
      { const x = Math.round(m(L.sep)), w = m(0.6), cy = F - 44;
        for (let j = 0; j < 34; j++) { const hw = j < 20 ? w / 2 : Math.round(w / 2 - (j - 20) * (w / 2 - 2) / 14), ex = x + w / 2 + hw; A(ex - 2, cy + j, 2, 1, col(1)); A(ex - 6, cy + j, 4, 1, col(0.3)); } } } }
  ZG.d = 0; // ここから先はハウスの骨と外（屋根の雪）
  // 10) ハウスのフィルム：骨と、フィルムの白いかすみ。寒い朝は内側に結露の粒
  for (let x = 6; x < Wd; x += 20) { A(x, 10, 1, F - 10, `rgba(205,214,216,${0.2 - ZG.n * 0.1})`); }
  Rc(0, 10, Wd, 2, ZR.steel[3]); Rc(0, 10, Wd, 1, ZR.steel[4]); Rc(0, 12, Wd, 1, ZR.steel[1]);
  A(0, 36, Wd, 1, 'rgba(200,212,216,0.14)'); // 肩の直管（1本だけ）
  Rc(0, 10, 2, F - 10, ZR.steel[3]); Rc(Wd - 2, 10, 2, F - 10, ZR.steel[2]);
  if (snowy) for (let x = 0; x < Wd; x += 1) { const hh = 2 + (zenHash(x * 0.37 | 0) > 0.5 ? 1 : 0); Rc(x, 10 - hh, 1, hh, x % 7 ? '#eef3f5' : '#c9d6dc'); }
  if (roomT(S) - outT > 8 && day < 0.5) for (let k = 0; k < Wd / 3; k++) A(zenHash(k + 900) * Wd, 14 + zenHash(k + 950) * 60, 1, 1, 'rgba(220,235,240,0.35)');
  // 11) 光の筋：晴れた昼は斜めの薄い帯がフィルム越しに差し込む
  if (sunny && day > 0.5) for (let k = 0; k < 4; k++) { const x0 = (k * 0.27 + 0.1) * Wd; for (let j = 12; j < F; j++) A(x0 + (j - 12) * 0.6, j, 18, 1, `rgba(255,236,190,${0.05 * (1 - (j - 12) / (F - 12))})`); }
  // 12) 光る物（夜ほどにじみが広がる）
  for (const [x, y, w, h, col, glow] of lights) { const gr = Math.round(glow * (0.5 + ZG.n)); const [r, gg, b] = zenRgb(col);
    for (let k = gr; k > 0; k--) A(x - k, y - k, w + k * 2, h + k * 2, `rgba(${r},${gg},${b},${0.05 + 0.1 * ZG.n})`); R(x, y, w, h, col); R(x, y, 1, 1, '#ffffff'); }
  for (const [x, y, col] of diodes) R(x, y, 1, 1, col);
  // 育成LEDのにじみ：フィルムが光を散らして、夜はハウスごと赤紫にぼうっと光る
  if (washes.length) { const a = (0.06 + 0.3 * ZG.n) * Math.min(1, 0.5 + washes.length / 8);
    for (const [cx, cy] of washes) { const gr2 = g.createRadialGradient(cx, cy, 4, cx, cy, M * 3.2); gr2.addColorStop(0, `rgba(235,90,255,${a})`); gr2.addColorStop(0.5, `rgba(170,60,255,${a * 0.4})`); gr2.addColorStop(1, 'rgba(120,40,255,0)'); g.fillStyle = gr2; g.fillRect(0, 10, Wd, F - 10); }
    A(0, 10, Wd, F - 10, `rgba(150,50,220,${0.05 * ZG.n * washes.length / 6})`); }
  // 物差し 1m
  Rc(4, Hd - 4, M, 1, ZR.hdpe[4]); Rc(4, Hd - 6, 1, 3, ZR.hdpe[4]); Rc(4 + M, Hd - 6, 1, 3, ZR.hdpe[4]);
  { const c0 = ZR.hdpe[4], x = 4 + M + 3, y = Hd - 8; Rc(x + 1, y, 1, 5, c0); Rc(x, y + 1, 1, 1, c0); Rc(x, y + 4, 3, 1, c0); // 「1m」の小さな字
    Rc(x + 4, y + 2, 1, 3, c0); Rc(x + 5, y + 2, 1, 1, c0); Rc(x + 6, y + 3, 1, 2, c0); Rc(x + 7, y + 2, 1, 1, c0); Rc(x + 8, y + 3, 1, 2, c0); }
  // 画面に見えている幅だけ写す（全景は横に長く、全部を毎回写すと重い。2026-12-13）
  const c = ZEN.cv, G = ZEN.g; G.imageSmoothingEnabled = false;
  { const cw = c.clientWidth || 1, k = c.width / Wd, sl = ZEN.wrap.scrollLeft, vw = ZEN.wrap.clientWidth || cw;
    const sx = Math.max(0, Math.floor(sl / cw * Wd) - 2), ex = Math.min(Wd, Math.ceil((sl + vw) / cw * Wd) + 2);
    G.clearRect(sx * k, 0, (ex - sx) * k, c.height); G.drawImage(ZEN.off, sx, 0, ex - sx, Hd, sx * k, 0, (ex - sx) * k, c.height); }
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) nm.textContent = `${CLIMATE[cl] ? CLIMATE[cl].short || '' : ''}　外 ${outT.toFixed(0)}℃${out ? '　停電中' : ''}`; // 土地と外気温だけ（水温は計器カード）
}
// ベッド1台（2.4m）。作物は横から見える株だけ描く（実際の株数は BED_N）。葉は暗・中・明の3段＋光の1ドット
function zenBed(g, Rc0, A, box, shadow, x, F, back, p, idx, t) {
  const lit = ZEN.lit || 0, Rc = lit ? (x, y, w, h, c) => Rc0(x, y, w, h, c && c[0] === '#' ? zenMix(c, '#ff6ef0', Math.round(lit * 14) / 20) : c) : Rc0; // 育成LEDの下：培地と葉に赤紫の光がうっすら乗る
  const M = ZEN.M, w = 2.4 * M, d = 12, y = Math.round(F - 42 - (back ? 10 : 0));
  if (!back) shadow(x + 4, w - 8, 0.3);
  if (!back) for (const fx of [0.06, 0.5, 0.94]) box(x + w * fx - 1, y + d, 3, F - y - d, ZR.steel, { grad: false });
  const bt = S.bedType || 'media';
  if (bt === 'nft') { // NFT：白い四角い管が2段。株は管の穴から立つ。手前の管の口から水が戻る
    const H = back ? ZR.hdpe.map((c, i) => ZR.hdpe[Math.max(0, i - 1)]) : ZR.hdpe;
    for (const [dy, dk] of [[-3, 1], [4, 0]]) { box(x + 1, y + dy, w - 2, 4, dk && !back ? H.map((c, i) => H[Math.max(0, i - 1)]) : H); }
    Rc0(x + 2, y + 9, w - 4, 1, ZR.steel[1]); // 受けの棚
    if (!back && pumpRunning(S)) Rc0(x + w - 3, y + 6 + (t * 6 | 0) % 3, 1, 1, ZR.water[4]);
    if (lit) A(x + 1, y - 3, w - 2, 1, `rgba(255,150,245,${lit})`);
  } else if (bt === 'dwc') { // DWC：黒い水槽に白いいかだ。いかだの縁から水がのぞく
    box(x, y, w, d, back ? ZR.steel.map((c, i) => ZR.steel[Math.max(0, i - 1)]) : ZR.steel);
    Rc0(x + 2, y + 2, w - 4, d - 4, back ? ZR.water[0] : ZR.water[1]);
    Rc(x + 2, y, w - 4, 2, ZR.hdpe[back ? 2 : 3]); Rc(x + 2, y, w - 4, 1, ZR.hdpe[4]); // いかだ
    if (!back) for (let i = 0; i < 6; i++) Rc0(x + 4 + ((i * 13 + (t * 3 | 0)) % (w - 8)), y + 3 + (i % 3) * 2, 1, 1, ZR.water[3]); // 泡
    if (lit) A(x + 2, y, w - 4, 1, `rgba(255,150,245,${lit})`);
  } else {
  box(x, y, w, d, back ? ZR.steel.map((c, i) => ZR.steel[Math.max(0, i - 1)]) : ZR.steel);
  for (let i = 0; i < w - 4; i++) Rc(x + 2 + i, y + 1, 1, 1, ZR.soil[(i * 7 + idx) % 5 < 2 ? 2 : 3]); // 培地の表面
  Rc0(x + 2, y + 2, w - 4, d - 4, back ? ZR.soil[1] : ZR.soil[2]); // 培地の側面（ベッドの横板の中）は光を受けない
  if (lit) { A(x + 2, y + 1, w - 4, 1, `rgba(255,120,240,${lit * 1.2})`); A(x, y, w, 1, `rgba(255,150,245,${lit})`); } // 光を受ける上の面
  if (!back) for (let i = 0; i < 50; i++) Rc0(x + 3 + zenHash(i + idx * 77) * (w - 6), y + 3 + zenHash(i + idx * 77 + 7) * (d - 6), 1, 1, i % 3 ? ZR.soil[3] : ZR.soil[1]);
  }
  if (!back) box(x + w - 6, y + d, 3, 6, ZR.steel, { grad: false });
  if (!p) return;
  const sp = p.sp, gr = Math.max(0.05, Math.min(1.3, p.g)), yel = (p.yellow || 0) > 0.35;
  const LR = yel ? ZR.leafY : ZR.leaf, o = back ? -1 : 0, Lc = i => LR[Math.max(0, Math.min(4, i + o))];
  const vis = { lettuce: 12, basil: 14, chard: 9, cress: 20, tomato: 4, kangkong: 12 }[sp] || 10;
  for (let i = 0; i < vis; i++) {
    const cx = Math.round(x + 4 + (i + 0.5) * (w - 8) / vis + (zenHash(i + idx * 13) - 0.5) * 2), by = y, v = 0.85 + zenHash(i + idx * 31) * 0.3, sway = Math.round(Math.sin(t * 0.6 + i) * 0.6);
    if (p.bolted && (sp === 'lettuce' || sp === 'basil' || sp === 'chard') && i % 2 === 0) { // とう立ち：株の真ん中から花茎がひょろっと伸びる（レタスは黄色、バジルは白、チャードは緑の穂）
      const sh = Math.round(6 + gr * 8 + zenHash(i + idx * 11) * 4), fc = sp === 'lettuce' ? '#e8d24a' : sp === 'basil' ? '#f1ece4' : '#9fb85a';
      Rc(cx, by - sh - 6, 1, sh, Lc(2)); Rc(cx + 1, by - sh - 6, 1, Math.round(sh / 2), Lc(1)); Rc(cx - 1, by - sh - 7, 1, 1, fc); Rc(cx + 1, by - sh - 8, 1, 1, fc); Rc(cx, by - sh - 9, 1, 1, fc); }
    if (sp === 'lettuce') { // ロメイン：根元の1点から上へ扇状に葉が開く。葉は先ほど幅広。株ごとに開き方が違う
      const h = Math.max(2, Math.round((2 + gr * 9) * v)), kind = zenHash(i * 3 + idx * 7 + 1), spread = (0.18 + kind * 0.32) * Math.min(1, 0.4 + gr), nL = gr < 0.3 ? 3 : 6;
      const leaf = (a, len, c0, c1, c2) => { const sx = Math.sin(a), cy0 = Math.cos(a); let px = null;
        for (let k = 1; k <= len; k++) { const u = k / len, x = cx + sx * k + (u > 0.6 ? sway * (u - 0.6) : 0), y = by - 1 - cy0 * k, w = u < 0.25 ? 1 : u < 0.5 ? 2 : (gr > 0.6 ? 3 : 2);
          Rc(Math.round(x - w / 2), Math.round(y), w, 1, u > 0.85 ? c2 : c0); if (w > 1) Rc(Math.round(x - w / 2) + (sx < 0 ? 0 : w - 1), Math.round(y), 1, 1, c1); } };
      for (let k = 1; k < h * 0.9; k++) { const hw = Math.max(0, Math.sin(spread) * k * 0.95 + (k > h * 0.4 ? 0.5 : 0)); Rc(Math.round(cx - hw), by - 1 - k, Math.round(hw * 2) + 1, 1, Lc(1)); } // 葉の重なりの奥（暗い芯）
      const seq = nL === 3 ? [0, -1, 1] : [0.15, -0.25, 0.45, -0.6, -1, 1];
      for (const f of seq) { const outer = Math.abs(f) > 0.8, a = f * spread * (outer ? 1.6 : 1), len = Math.round(h * (outer ? 0.55 : 0.85 + 0.15 * (1 - Math.abs(f))));
        leaf(a, Math.max(1, len), outer ? Lc(2) : Math.abs(f) < 0.3 ? Lc(2) : Lc(3), Math.abs(f) < 0.3 ? Lc(1) : Lc(4), Lc(outer ? 3 : 4)); }
      Rc(cx - 1, by - 1, 3, 1, Lc(0)); }
    else if (sp === 'basil') { // バジル：茎に丸い葉が対になって付き、下ほど大きく上ほど小さい（円錐形のこんもり）。てっぺんは明るい新芽
      const h = Math.max(2, Math.round((2 + gr * 10) * v)), W = 1 + gr * 3, nodes = Math.max(1, Math.floor(h / 2));
      Rc(cx, by - h, 1, h, Lc(1));
      for (let j = 0; j < nodes; j++) { const yy = by - 2 - j * 2, L = Math.max(1, Math.round(W * (1 - j / (nodes + 1)) + 0.5)), sw = j > nodes / 2 ? sway : 0, odd = (j + i) % 2;
        Rc(cx - L + sw, yy, L, 2, Lc(odd ? 2 : 1)); Rc(cx + 1 + sw, yy, L, 2, Lc(odd ? 1 : 2)); // 左右の葉（交互に向きが変わるので明暗も入れ替わる）
        Rc(cx - L + sw, yy, Math.max(1, L - 1), 1, Lc(3)); if (L > 1) Rc(cx + 1 + sw, yy, L - 1, 1, Lc(odd ? 3 : 2)); // 葉の表の照り
        if (L > 2) Rc(cx - L + sw, yy + 1, 1, 1, Lc(0)); }
      Rc(cx - 1 + sway, by - h - 1, 3, 2, Lc(3)); Rc(cx + sway, by - h - 1, 1, 1, Lc(4)); }
    else if (sp === 'chard') { const h = Math.max(3, Math.round((3 + gr * 14) * v)), st = i % 3 === 0 ? ZR.gold : ZR.red;
      Rc(cx - 1, by - h * 0.55, 1, h * 0.55, st[2]); Rc(cx + 1, by - h * 0.5, 1, h * 0.5, st[3]); Rc(cx, by - h * 0.45, 1, h * 0.45, st[1]);
      Rc(cx - 3 + sway, by - h, 6, Math.round(h * 0.55), Lc(1)); Rc(cx - 2 + sway, by - h, 4, Math.round(h * 0.42), Lc(2)); Rc(cx - 2 + sway, by - h, 2, Math.round(h * 0.25), Lc(3)); Rc(cx - 2 + sway, by - h, 1, 1, Lc(4)); }
    else if (sp === 'kangkong') { // 空芯菜：明るい緑の中空の茎が斜めに伸び、矢じり形の細長い葉が互い違いに付く
      const h = Math.max(2, Math.round((2 + gr * 12) * v)), lean = (i % 2 ? 1 : -1) * Math.round(gr * 3);
      for (let k = 0; k < h; k++) Rc(cx + Math.round(lean * k / h) + (k > h * 0.7 ? sway : 0), by - 1 - k, 1, 1, Lc(k % 3 ? 3 : 2));
      for (let j = 2; j < h; j += 3) { const d = (j / 3 + i) % 2 ? 1 : -1, x = cx + Math.round(lean * j / h) + (j > h * 0.7 ? sway : 0), y = by - 1 - j; Rc(d > 0 ? x + 1 : x - 3, y, 3, 1, Lc(2)); Rc(d > 0 ? x + 2 : x - 2, y - 1, 1, 1, Lc(1)); }
      Rc(cx + lean + sway, by - h - 1, 1, 1, Lc(4)); }
    else if (sp === 'cress') { // クレス：細い茎がびっしり立つ低いじゅうたん。先に小さな双葉
      const h = Math.max(1, Math.round((1 + gr * 6) * v));
      for (let k = -1; k <= 1; k++) { const hh = Math.max(1, h + Math.round((zenHash(i * 5 + k + idx * 3) - 0.5) * 2)); Rc(cx + k, by - hh, 1, hh, k ? Lc(1) : Lc(2)); Rc(cx + k, by - hh - 1, 1, 1, Lc(k === 0 ? 4 : 3)); }
      if (gr > 0.5) { Rc(cx - 2, by - h - 1, 1, 1, Lc(3)); Rc(cx + 2, by - h, 1, 1, Lc(2)); } }
    else if (sp === 'tomato') {
      const h = Math.min(by - 18, Math.round((6 + Math.min(1, gr) * 58) * v)); 
      // 屋根の下まで（つるは梁で折り返す想定）。支柱
      Rc(cx, by - h - 2, 1, h + 2, ZR.wood[3]); Rc(cx + 1, by - h - 2, 1, h + 2, ZR.wood[1]); // 支柱
      Rc(cx + 2, by - h, 1, h, Lc(1));
      for (let j = 0; j < h / 4; j++) { const right = j % 2, ly = by - h + j * 4, sw = sway * (1 - j / (h / 4)), L = 4 + (j % 3 === 0 ? 1 : 0); // 複葉：支柱から左右交互に張り出し、先が垂れる
        const lx = right ? cx + 2 + sw : cx - L - 1 + sw; Rc(lx, ly, L, 2, Lc(2)); Rc(lx + (right ? 0 : 1), ly, L - 1, 1, Lc(3)); Rc(right ? lx + L - 1 : lx, ly + 2, 1, 1, Lc(1)); Rc(right ? lx + L : lx - 1, ly + 3, 1, 1, Lc(1)); // 垂れた先
        Rc(right ? lx + 1 : lx + L - 2, ly + 2, 2, 1, Lc(1)); if (j % 2 === 0) Rc(lx + (right ? 1 : L - 2), ly - 1, 1, 1, Lc(4)); }
      if (gr >= 1) {
        const fr = (p.fruits || []).length, ripe = p.ripe || 0, nShow = Math.min(9, Math.round((fr + ripe) / 4)), nRipe = Math.min(nShow, Math.round(ripe / 2));
        for (let k = 0; k < nShow; k++) { const fy = by - 10 - k * (h - 16) / Math.max(1, nShow), fx = cx + (k % 2 ? 3 : -2), R2 = k < nRipe ? ZR.red : (k % 3 === 0 && fr > 0 ? ['#7a4a1e', '#b0652a', '#d98a3a', '#eaa552', '#f4c27a'] : ZR.leaf);
          Rc(k % 2 ? cx + 3 : cx - 1, fy - 1, 1, 1, Lc(1)); // 実は茎の脇から短い柄でぶら下がる（2026-12-13 前は茎から離れて浮いていた）
          Rc(fx, fy, 2, 2, R2[2]); Rc(fx, fy, 1, 1, R2[4]); Rc(fx + 1, fy + 1, 1, 1, R2[1]); }
      }
    }
  }
}
(function zenLoop(time) { requestAnimationFrame(zenLoop); if (!ZEN.cv || ZEN.wrap.hidden || !S || !isMain(S)) return; if (time - (ZEN.last || 0) < 31) return; ZEN.last = time; zenDraw(time); })(0); // 30コマ/秒（2026-12-13 15→30：ロボの歩きがカクつく）
