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
function sepDraw(time) {
  const g = SEPV.og, Wd = SEPV.W, Hd = SEPV.H, P = SEP_PAL, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const sep = S.sep, solids = sep ? sep.solids : 0, rot = sep ? sep.rot : 0, run = pumpRunning(S);
  const t = time * 0.001;
  // 背景：壁と地面（平らな帯）
  R(0, 0, Wd, Hd, P.sky0); R(0, 0, Wd, 40, P.sky1); R(0, 92, Wd, 16, P.ground); R(0, 100, Wd, 8, P.ground2);
  // 架台
  R(66, 86, 60, 2, P.steelD); R(70, 72, 3, 20, P.steelD); R(119, 72, 3, 20, P.steelD);
  // 槽の外形：円筒 x70..122 y22..70、下はコーン、先 x93..99 y92
  const cx = 96;
  R(70, 22, 52, 48, P.steel); R(72, 22, 48, 48, P.steelD);
  for (let y = 70; y < 92; y++) { const hw = Math.round(26 - (y - 70) * (23 / 22)); R(cx - hw, y, hw * 2, 1, P.steel); R(cx - hw + 2, y, hw * 2 - 4, 1, P.steelD); }
  // 水（内側）：水面 y26
  const inW = (y) => y < 70 ? 24 : Math.max(2, Math.round(24 - (y - 70) * (23 / 22)) - 1);
  for (let y = 26; y < 91; y++) R(cx - inW(y), y, inW(y) * 2, 1, P.water);
  // 水の上昇（ゆっくり上がる斑）：壁ぎわに薄い点。ポンプが動いているときだけ動く
  for (let k = 0; k < 14; k++) { const ph = (sepHash(k) + (run ? t * 0.08 : 0)) % 1, y = 88 - ph * 60, side = k % 2 ? 1 : -1, x = cx + side * (inW(y) - 3 - (k % 3)); if (y > 27 && y < 90) R(x, y, 2, 1, P.waterL); }
  // ヘドロ：コーンの底から積もる。量で高さ、腐りで色
  const fill = Math.min(1.3, solids / SEP_CAP_G), mudH = Math.round(fill * 30);
  const mudCol = rot < 0.2 ? P.mud0 : rot < 0.45 ? P.mud1 : rot < 0.75 ? P.mud2 : P.mud3;
  for (let y = 90; y > 90 - mudH && y > 26; y--) { const w = inW(y); R(cx - w, y, w * 2, 1, mudCol); if ((y + (t * 2 | 0)) % 7 === 0 && rot < 0.45) R(cx - w + 1, y, 1, 1, P.fleck); }
  if (mudH > 0) R(cx - inW(91 - mudH), 90 - mudH, inW(91 - mudH) * 2, 1, rot < 0.45 ? P.mud1 : P.mud3); // 表面の縁
  // 腐りのガス：泡が上がる
  if (rot > 0.3) { const n = Math.round(2 + rot * 10); for (let k = 0; k < n; k++) { const ph = (sepHash(k + 50) + t * (0.15 + 0.1 * sepHash(k + 70))) % 1, y0 = 90 - mudH, y = y0 - ph * (y0 - 26), x = cx - 10 + Math.round(sepHash(k + 90) * 20); if (y > 27) { R(x, y, 2, 2, P.gas); if (y < 29) R(x - 1, 26, 4, 1, P.foam); } } }
  // 水面
  R(cx - 24, 26, 48, 1, P.waterL); if (rot > 0.6) for (let k = 0; k < 6; k++) R(cx - 20 + k * 7 + ((t * 3 | 0) % 3), 26, 3, 1, P.foam);
  // 中央の流入管：左上（魚タンク側）から来て、真ん中を下へ。開口は y54
  R(0, 12, 96, 4, P.pipe); R(0, 12, 96, 1, P.steelL); R(94, 12, 5, 44, P.pipe); R(94, 12, 1, 44, P.steelL); R(92, 54, 9, 2, P.pipeD);
  // 流れ込む糞と食べ残し：管の口から出て、ゆっくり沈む。量はタンクの底の糞に比例
  const inflow = run ? Math.min(1, ((S.wPoop || 0) + (S.wFood || 0) * 0.5) / 3) : 0;
  const nF = Math.round(inflow * 24);
  for (let k = 0; k < nF; k++) { const sp = 0.05 + 0.06 * sepHash(k + 200), ph = (sepHash(k + 300) + t * sp) % 1, y = 56 + ph * (90 - mudH - 56), x = cx - 8 + Math.round(sepHash(k + 400) * 16) + Math.round(Math.sin(t * 2 + k) * 1.5); if (y < 90 - mudH) R(x, y, k % 3 ? 1 : 2, 1, k % 4 ? P.mud0 : P.fleck); }
  // 溢れ出口：右の縁から栽培槽へ
  R(120, 26, 60, 4, P.pipe); R(120, 26, 60, 1, P.steelL); R(176, 26, 5, 50, P.pipe); R(176, 26, 1, 50, P.steelL);
  if (run) { const ph = (t * 0.6) % 1; R(124 + Math.round(ph * 48), 28, 5, 1, P.waterL); }
  // 排泥バルブ：コーンの先。レバー
  R(93, 92, 6, 4, P.steelD); R(99, 93, 7, 2, P.steelL); R(95, 96, 2, 4, P.pipeD);
  // 左右の相手：魚タンク（左の壁）と栽培槽（右）の気配
  R(0, 16, 14, 76, P.wall); R(2, 30, 10, 62, P.waterD); R(178, 76, 14, 16, P.wall); R(180, 78, 10, 12, P.mud0);
  // 本編前：薄く
  if (!sep) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, Wd, Hd); }
  // 画面へ（拡大・ぼかさない）
  const c = SEPV.cv, G = SEPV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(SEPV.off, 0, 0, c.width, c.height);
  // 見出しに数字（ドットの上に文字を描かない）
  const vis = document.getElementById('cd-vis'), nm = vis && vis.querySelector('.nm');
  if (nm) nm.textContent = sep ? `分離層　ヘドロ ${Math.round(solids)}g・${rot > 0.6 ? '腐っている' : rot > 0.3 ? '腐りかけ' : Math.floor((S.t - sep.lastDrain) / 24) + '日前に排泥'}・触ると排泥` : '分離層　本編で据える（魚タンク→ここ→栽培槽）';
}
(function sepLoop(time) { SEPV.raf = requestAnimationFrame(sepLoop); if (!SEPV.cv || SEPV.cv.hidden || !S) return; sepDraw(time); })(0);
