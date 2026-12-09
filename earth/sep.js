// ===== 分離層（沈殿槽）の場面 — ドット絵の試作。縦持ちカードの「分離層」。本体を触ると排泥 =====
// 192×108 の小さな画布に平らな色で描き、拡大して出す（ぼかさない）。状態（ヘドロの量・腐り・流れ込む糞）は数式で描く
const SEPV = { cv: null, g: null, off: null, og: null, W: 192, H: 108, raf: 0 };
const SEP_PAL = { sky0: '#1c2a2f', sky1: '#22343a', wall: '#2b3a40', ground: '#3a3330', ground2: '#2d2825',
  steel: '#8a949a', steelD: '#5c666c', steelL: '#b6bfc4', pipe: '#6f7a80', pipeD: '#4b545a',
  water: '#2f6f7a', waterL: '#3f8a93', waterD: '#255a63', foam: '#cfe3e6',
  mud0: '#7a5230', mud1: '#4e3520', mud2: '#2a1d16', mud3: '#141a14', gas: '#9fb3a0', fleck: '#8a6a44', ink: '#e6e9ea' };
function sepEnsure() {
  if (SEPV.cv) return;
  const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.id = 'sepcv'; c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-y';
  vis.insertBefore(c, vis.querySelector('.osd')); SEPV.cv = c; SEPV.g = c.getContext('2d');
  const o = document.createElement('canvas'); o.width = SEPV.W; o.height = SEPV.H; SEPV.off = o; SEPV.og = o.getContext('2d');
  c.addEventListener('click', () => { if (!S.sep) { toast('分離層は本編で据える'); return; } act(() => drainSludge(S), '排泥した'); if (typeof cardsRender === 'function') cardsRender(true); });
}
function sepShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'sep'; }
// 場面の一覧に足す（栽培槽の次）
CARD_CAMS.splice(2, 0, { id: 'sep', name: '分離層', px: true, r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; sepEnsure(); const c = SEPV.cv; if (!c) return;
  const on = sepShown(); c.hidden = !on; const st = $('stage'); st.style.display = on ? 'none' : ''; if (!on) return; // 場所を取らないように消す（visibility だと下に押し出される）
  const emp = document.getElementById('cd-visempty'), vis = document.getElementById('cd-vis');
  emp.hidden = true;
  const vw = Math.min(innerWidth - 20, 640), maxH = Math.round(Math.min(innerHeight * 0.4, vw * 0.9));
  let cw = vw, ch = Math.round(vw * SEPV.H / SEPV.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * SEPV.W / SEPV.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px';
}; }
// ---- 描く ----
function sepHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// 並び（2026-12-09 描き直し）：左に魚タンク（IBC）の端 → 短い管 → 分離層 → 短い管 → 右に栽培槽の端。底のバルブの下に排泥バケツ、壁に計器2つ
// 排泥したら人が来てしゃがみ、レバーを開けてバケツに受け、ミズアブの箱へ運んでいく（SEPX.anim）
const SEPX = { lastDrain: null, anim: null };
function sepDraw(time) {
  const g = SEPV.og, Wd = SEPV.W, Hd = SEPV.H, P = SEP_PAL, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const sep = S.sep, solids = sep ? sep.solids : 0, rot = sep ? sep.rot : 0, run = pumpRunning(S);
  const t = time * 0.001;
  // 排泥を見つけたら人の動きを始める
  if (SEPX.pending && sep) { SEPX.pending = false; SEPX.lastDrain = null; SEPX.anim = { t0: t, amt: Math.min(1, (sep.lastDrainOut || 0) / 300) }; }
  if (sep) { if (SEPX.lastDrain != null && sep.lastDrain !== SEPX.lastDrain && sep.lastDrainOut) SEPX.anim = { t0: t, amt: Math.min(1, (sep.lastDrainOut || 0) / 300) }; SEPX.lastDrain = sep.lastDrain; }
  const an = SEPX.anim && t - SEPX.anim.t0 < 8.2 ? SEPX.anim : null, at = an ? t - an.t0 : 99;
  // 背景：壁と土間
  R(0, 0, Wd, Hd, P.sky0); R(0, 0, Wd, 40, P.sky1); R(0, 96, Wd, 12, P.ground); R(0, 103, Wd, 5, P.ground2);
  // ---- 左：魚タンク（IBC）の端。籠の格子・白い壁・水 ----
  R(0, 14, 34, 80, '#3f4b57'); R(0, 18, 30, 74, '#c3cecf'); R(0, 26, 28, 66, P.waterD); R(0, 26, 28, 1, P.waterL);
  for (let y = 14; y < 94; y += 13) R(0, y, 34, 1, '#93a0a6'); R(32, 14, 2, 80, '#93a0a6'); R(16, 14, 1, 80, '#65727c');
  R(-2, 94, 38, 5, '#1d2124'); // パレット
  for (let k = 0; k < 3; k++) R(6 + k * 8 + Math.round(Math.sin(t * 1.5 + k) * 2), 40 + k * 14, 4, 2, '#47524f'); // 魚の影
  // ---- 分離層：円筒 x66..118 y20..62、下はコーンで先 y84 ----
  const cx = 92;
  R(64, 84, 56, 2, P.steelD); R(68, 60, 3, 36, P.steelD); R(113, 60, 3, 36, P.steelD); // 架台
  R(66, 20, 52, 42, P.steel); R(68, 20, 48, 42, P.steelD);
  for (let y = 62; y < 84; y++) { const hw = Math.round(26 - (y - 62) * (23 / 22)); R(cx - hw, y, hw * 2, 1, P.steel); R(cx - hw + 2, y, hw * 2 - 4, 1, P.steelD); }
  const inW = y => y < 62 ? 24 : Math.max(2, Math.round(24 - (y - 62) * (23 / 22)) - 1);
  for (let y = 24; y < 83; y++) R(cx - inW(y), y, inW(y) * 2, 1, P.water);
  for (let k = 0; k < 14; k++) { const ph = (sepHash(k) + (run ? t * 0.08 : 0)) % 1, y = 80 - ph * 55, side = k % 2 ? 1 : -1, x = cx + side * (inW(y) - 3 - (k % 3)); if (y > 25 && y < 82) R(x, y, 2, 1, P.waterL); }
  // ヘドロ：量で高さ、腐りで色。排泥中はみるみる減る
  const drainK = an && at > 2 && at < 4.5 ? Math.min(1, (at - 2) / 2.5) : (an && at >= 4.5 ? 1 : 0);
  const shown = an ? solids + (1 - drainK) * (an.amt * SEP_CAP_G * 0.6) : solids;
  const fill = Math.min(1.3, shown / SEP_CAP_G), mudH = Math.round(fill * 28);
  const mudCol = rot < 0.2 ? P.mud0 : rot < 0.45 ? P.mud1 : rot < 0.75 ? P.mud2 : P.mud3;
  for (let y = 82; y > 82 - mudH && y > 24; y--) { const w = inW(y); R(cx - w, y, w * 2, 1, mudCol); if ((y + (t * 2 | 0)) % 7 === 0 && rot < 0.45) R(cx - w + 1, y, 1, 1, P.fleck); }
  if (mudH > 0) R(cx - inW(83 - mudH), 82 - mudH, inW(83 - mudH) * 2, 1, rot < 0.45 ? P.mud1 : P.mud3);
  if (rot > 0.3) { const n = Math.round(2 + rot * 10); for (let k = 0; k < n; k++) { const ph = (sepHash(k + 50) + t * (0.15 + 0.1 * sepHash(k + 70))) % 1, y0 = 82 - mudH, y = y0 - ph * (y0 - 24), x = cx - 10 + Math.round(sepHash(k + 90) * 20); if (y > 25) { R(x, y, 2, 2, P.gas); if (y < 27) R(x - 1, 24, 4, 1, P.foam); } } }
  R(cx - 24, 24, 48, 1, P.waterL); if (rot > 0.6) for (let k = 0; k < 6; k++) R(cx - 20 + k * 7 + ((t * 3 | 0) % 3), 24, 3, 1, P.foam);
  // 流入管：IBCの上から短く来て、真ん中を下へ。口は y50
  R(30, 10, 66, 4, P.pipe); R(30, 10, 66, 1, P.steelL); R(90, 10, 5, 42, P.pipe); R(90, 10, 1, 42, P.steelL); R(88, 50, 9, 2, P.pipeD);
  if (run) { const ph = (t * 0.7) % 1; R(32 + Math.round(ph * 56), 11, 4, 1, P.waterL); }
  const inflow = run ? Math.min(1, ((S.wPoop || 0) + (S.wFood || 0) * 0.5) / 3) : 0;
  for (let k = 0; k < Math.round(inflow * 24); k++) { const sp = 0.05 + 0.06 * sepHash(k + 200), ph = (sepHash(k + 300) + t * sp) % 1, y = 52 + ph * (82 - mudH - 52), x = cx - 8 + Math.round(sepHash(k + 400) * 16) + Math.round(Math.sin(t * 2 + k) * 1.5); if (y < 82 - mudH) R(x, y, k % 3 ? 1 : 2, 1, k % 4 ? P.mud0 : P.fleck); }
  // ---- 右：栽培槽の端。溢れ口から短い管で入る ----
  R(116, 24, 46, 4, P.pipe); R(116, 24, 46, 1, P.steelL); R(158, 24, 4, 20, P.pipe);
  if (run) { const ph = (t * 0.6) % 1; R(118 + Math.round(ph * 38), 26, 4, 1, P.waterL); }
  R(150, 44, 42, 20, '#3f4b57'); R(152, 46, 40, 16, '#574032'); for (let i = 0; i < 40; i += 2) R(152 + i, 46, 1, 1, '#7a5d45');
  for (const [lx, h] of [[160, 12], [172, 16], [184, 10]]) { for (let k = 0; k < h; k++) R(lx + Math.round(Math.sin(k * 0.4 + t * 0.6) * 0.6), 45 - k, 1, 1, '#336833'); R(lx - 2, 45 - h, 5, 3, '#56913e'); R(lx - 3, 45 - h * 0.6, 3, 2, '#336833'); R(lx + 1, 45 - h * 0.5, 3, 2, '#56913e'); }
  R(156, 64, 3, 32, '#3f4b57'); R(186, 64, 3, 32, '#3f4b57');
  // ---- 壁の計器 ----
  // ① ヘドロの目盛り（分離層の左）：縦の管に目盛り。8割を超えると赤
  { const gx = 46, gy = 30, gh = 40, f = Math.min(1, shown / SEP_CAP_G); R(gx - 2, gy - 2, 9, gh + 4, '#1a2328'); R(gx, gy, 5, gh, '#0e1316');
    const fh = Math.round(f * gh); R(gx, gy + gh - fh, 5, fh, f > 0.8 ? '#c9473a' : f > 0.5 ? '#cfa646' : '#5c4330');
    for (let k = 0; k <= 4; k++) R(gx + 5, gy + Math.round(k * gh / 4), 2, 1, k === 1 ? '#c9473a' : '#93a0a6'); }
  // ② 流量計（右上の壁）：丸い文字盤の針。ポンプが止まると0へ落ちる
  { const fx = 140, fy = 8, r = 6; R(fx - r - 1, fy - 1, r * 2 + 3, r + 4, '#1a2328'); R(fx - r, fy, r * 2 + 1, r + 2, '#dfe6e3');
    const flow = run ? Math.min(1, 0.55 + 0.05 * Math.sin(t * 3)) : 0, a = Math.PI * (1 - flow); for (let k = 0; k <= r; k++) R(fx + Math.round(Math.cos(a) * k), fy + r - Math.round(Math.sin(a) * k), 1, 1, '#c9473a');
    R(fx, fy + r, 1, 1, '#1c1a1e'); R(fx - r, fy + r + 1, r * 2 + 1, 1, '#93a0a6'); }
  // ---- 排泥バルブとバケツ ----
  const leverOpen = an && at > 1.6 && at < 4.6 ? 1 : 0;
  R(89, 84, 6, 4, P.steelD); R(95, 85, leverOpen ? 2 : 7, leverOpen ? 7 : 2, P.steelL); R(90, 88, 3, 3, P.pipeD);
  const bucketHere = !an || at < 5.4;
  const bFill = an ? Math.min(1, Math.max(0, (at - 2) / 2.5)) * (0.4 + 0.6 * an.amt) : 0;
  if (bucketHere) { const bx = 83, by = 90; R(bx, by, 18, 13, '#6f7a80'); R(bx + 1, by + 1, 16, 11, '#4b545a'); R(bx, by, 18, 1, '#9aa5ab'); R(bx - 1, by + 1, 1, 3, '#9aa5ab'); R(bx + 18, by + 1, 1, 3, '#9aa5ab');
    const fh = Math.round(bFill * 10); if (fh) { R(bx + 1, by + 12 - fh, 16, fh, mudCol); R(bx + 1, by + 12 - fh, 16, 1, P.mud1); } }
  if (leverOpen && at > 2) { for (let y = 91; y < 101 - Math.round(bFill * 10); y++) R(90 + Math.round(Math.sin(y * 0.8 + t * 20) * 0.6), y, 3, 1, y % 2 ? mudCol : P.mud0); // ドロの筋
    for (let k = 0; k < 5; k++) { const a = sepHash(k + 800) * Math.PI, r = ((t * 5 + sepHash(k + 810)) % 1) * 5; R(91 + Math.cos(a) * r * (k % 2 ? 1 : -1), 101 - Math.round(bFill * 10) - Math.sin(a) * r, 1, 1, P.fleck); } }
  // ---- 人：右から来て、しゃがんでレバーを開け、バケツを提げて右へ帰る ----
  if (an) {
    const vx = 112; let x, pose, dir;
    if (at < 1) { x = 200 - (200 - vx) * at; pose = 'walk'; dir = -1; }
    else if (at < 5) { x = vx; pose = at > 1.4 && at < 1.9 || at > 4.4 ? 'reach' : 'crouch'; dir = -1; }
    else if (at < 5.4) { x = vx; pose = 'carry'; dir = -1; }
    else { x = vx + (at - 5.4) * 34; pose = 'carry'; dir = 1; }
    humanDraw(R, x, 103, pose, t, dir, { hand: (hx, hy) => { if (pose === 'carry' && at >= 5.4) { R(hx - 8, hy, 16, 11, '#6f7a80'); R(hx - 7, hy + 1, 14, 3, mudCol); R(hx - 8, hy - 3, 1, 3, '#9aa5ab'); R(hx + 7, hy - 3, 1, 3, '#9aa5ab'); R(hx - 8, hy - 4, 16, 1, '#9aa5ab'); } } });
  }
  if (!sep) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, Wd, Hd); }
  const c = SEPV.cv, G = SEPV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(SEPV.off, 0, 0, c.width, c.height);
  const vis = document.getElementById('cd-vis'), nm = vis && vis.querySelector('.nm');
  if (nm) nm.textContent = sep ? `分離層　ヘドロ ${Math.round(solids)}g・${rot > 0.6 ? '腐っている' : rot > 0.3 ? '腐りかけ' : Math.floor((S.t - sep.lastDrain) / 24) + '日前に排泥'}・触ると排泥` : '分離層　本編で据える（魚タンク→ここ→栽培槽）';
}
(function sepLoop(time) { SEPV.raf = requestAnimationFrame(sepLoop); if (!SEPV.cv || SEPV.cv.hidden || !S) return; sepDraw(time); })(0);
// 排泥したら（ボタンからでも）分離層の場面へ切り替えて、人の動きを見せる
{ const _d = drainSludge; drainSludge = function (S2) { const r = _d.apply(this, arguments); if (S2 === S) SEPX.pending = true; if (S2 === S && typeof CARDS === 'object' && CARDS.on && isMain(S) && typeof cardsCamTo === 'function') { cardsCamTo('sep'); try { document.getElementById('cd-vis').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} } return r; }; }
