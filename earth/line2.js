// ===== 分離層・バイオチップ槽・コンポスト（ミズアブ）の線画（本編、2026-12-11） =====
// 本編でロボットが覗き込むアップを、ドット絵から線画（なめらかな線とグラデーション）に替える。水中カメラ（line.js）と同じ作り：
// cd-vis の中に自分の画布を置き、fit で大きさを合わせ、自分のループで描く。ドット絵の場面（sep/chips/bsf）へ行くところを lsep/lchips/lbsf へ振り替える。
// 見せる状態はドット絵と同じ（同じ S の値を読む）。見た目だけで、計算には触らない。セーブもしない。
// 座標はドット絵と同じ 192×108 の升目で考え、なめらかに拡大して描く（1升＝スマホ縦で約2px）。
// タップは水中カメラと同じく、どこでも全景へ戻る（ロボの「全景へ戻る」がそのまま受け取る）。
const L2 = { cv: null, g: null, W: 192, H: 108, last: 0, lt: 0, on0: 0, id: null, bg: null, bgk: '', vig: null,
  sp: { lastDrain: null, anim: null, tr: 0 },
  ch: { chips: [], bub: [], gas: [], flocs: [], spr: null, sprk: '' },
  bf: { lastFood: null, lastLarvae: null, pour: null, col: -99, surf: new Float32Array(192) } };
const L2_MAP = { sep: 'lsep', chips: 'lchips', bsf: 'lbsf' };
const L2_NAME = { lsep: '分離層', lchips: 'バイオチップ槽', lbsf: 'ミズアブ' };
function l2H(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function l2A(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${(+a).toFixed(3)})`; }
function l2Shown() { const c = CARDS.on && CARD_CAMS[CARDS.cam]; return c && L2_NAME[c.id] ? c.id : null; }
function l2Ensure() {
  if (L2.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;touch-action:pan-y;border-radius:6px';
  vis.insertBefore(c, vis.querySelector('.osd')); L2.cv = c; L2.g = c.getContext('2d');
}
for (const id of ['lsep', 'lchips', 'lbsf']) CARD_CAMS.push({ id, name: L2_NAME[id], px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === id), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; l2Ensure(); const c = L2.cv; if (!c) return;
  const id = l2Shown(), was = !c.hidden; c.hidden = !id; if (!id) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * L2.H / L2.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * L2.W / L2.H); }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px'; L2.vig = null;
  if (!was || L2.id !== id) { L2.on0 = performance.now(); L2.lt = 0; L2.id = id; }
}; }
// 本編の分離層・チップ槽・ミズアブは線画だけ：ドット絵の場面へ行くところを振り替える
{ const _c = cardsCamTo; cardsCamTo = function (id) { if (L2_MAP[id] && typeof S === 'object' && S && isMain(S) && typeof ROBOT === 'object') { ROBOT.peek = L2_MAP[id]; id = L2_MAP[id]; } return _c(id); }; }

// ---- 部品 ----
// 横・縦の管（上が明るく下が暗い円筒の陰影）
function l2PipeH(g, x0, x1, y, r) { g.fillStyle = lnLin(g, 0, y - r, 0, y + r, [[0, '#4b545a'], [0.25, '#b6bfc4'], [0.5, '#7c868c'], [1, '#2f363a']]); g.fillRect(x0, y - r, x1 - x0, r * 2); }
function l2PipeV(g, x, y0, y1, r) { g.fillStyle = lnLin(g, x - r, 0, x + r, 0, [[0, '#4b545a'], [0.3, '#b6bfc4'], [0.55, '#7c868c'], [1, '#2f363a']]); g.fillRect(x - r, y0, r * 2, y1 - y0); }
function l2Elbow(g, x, y, r) { g.fillStyle = lnRad(g, x - r * 0.3, y - r * 0.3, r * 1.6, [[0, '#b6bfc4'], [0.6, '#6f7a80'], [1, '#2f363a']]); g.beginPath(); g.arc(x, y, r * 1.15, 0, 7); g.fill(); }
// 部屋の奥の壁と床（3つの場面で共通）
function l2Room(b, floorY) {
  b.fillStyle = lnLin(b, 0, 0, 0, floorY, [[0, '#1f2f35'], [0.6, '#18252a'], [1, '#141e22']]); b.fillRect(0, 0, 192, floorY);
  b.fillStyle = lnRad(b, 96, -14, 120, [[0, 'rgba(190,215,220,.10)'], [1, 'rgba(190,215,220,0)']]); b.fillRect(0, 0, 192, floorY);
  b.strokeStyle = 'rgba(255,255,255,.035)'; b.lineWidth = 0.4; b.beginPath(); for (let x = 24; x < 192; x += 48) { b.moveTo(x, 0); b.lineTo(x, floorY); } b.moveTo(0, 38); b.lineTo(192, 38); b.stroke();
  b.fillStyle = lnLin(b, 0, floorY, 0, 108, [[0, '#3a3431'], [0.35, '#2d2826'], [1, '#1a1716']]); b.fillRect(0, floorY, 192, 108 - floorY);
  b.fillStyle = 'rgba(255,255,255,.07)'; b.fillRect(0, floorY, 192, 0.4);
}
function l2Shadow(b, x, y, w) { b.fillStyle = lnRad(b, 0, 0, 1, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]); b.save(); b.translate(x, y); b.scale(w, 2.2); b.beginPath(); b.arc(0, 0, 1, 0, 7); b.fill(); b.restore(); }
// 静かな背景は1枚にとっておく（大きさ・場面・台数が変わったときだけ描き直す）
function l2Bg(key, sc, draw) {
  const c = L2.cv; if (L2.bgk === key && L2.bg) return L2.bg;
  const B = L2.bg || (L2.bg = document.createElement('canvas')); B.width = c.width; B.height = c.height; const b = B.getContext('2d');
  b.setTransform(sc, 0, 0, sc, 0, 0); draw(b); L2.bgk = key; return B;
}

// ---- 1コマ ----
function l2Draw(time) {
  const id = l2Shown(); if (!id) return;
  const c = L2.cv, G = L2.g, t = time / 1000, dt = Math.min(0.1, Math.max(0.001, t - (L2.lt || t - 1 / 30))); L2.lt = t;
  const sc = c.width / L2.W; G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, c.width, c.height);
  G.setTransform(sc, 0, 0, sc, 0, 0); G.lineCap = 'round'; G.lineJoin = 'round';
  let label = '';
  if (id === 'lsep') label = l2Sep(G, t, dt, sc); else if (id === 'lchips') label = l2Chips(G, t, dt, sc); else label = l2Bsf(G, t, dt, sc);
  G.setTransform(sc, 0, 0, sc, 0, 0);
  // 夜は部屋が暗く、停電はさらに暗い
  const lit = Math.min(1, sunPPFD(S) / 900 + (ledActive(S) ? 0.5 : 0) + 0.12), night = Math.max(0, 0.75 - lit) / 0.75;
  if (night > 0.02) { G.fillStyle = `rgba(4,10,14,${(0.3 * night).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  if (S.outage) { G.fillStyle = 'rgba(4,6,12,.42)'; G.fillRect(0, 0, 192, 108); }
  // 周辺減光（ふちの帯だけ）と小さな文字
  if (!L2.vig) L2.vig = [lnLin(G, 0, 0, 0, 9, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 108, 0, 99, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 0, 12, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 192, 0, 180, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']])];
  G.fillStyle = L2.vig[0]; G.fillRect(0, 0, 192, 9); G.fillStyle = L2.vig[1]; G.fillRect(0, 99, 192, 9); G.fillStyle = L2.vig[2]; G.fillRect(0, 0, 12, 108); G.fillStyle = L2.vig[3]; G.fillRect(180, 0, 12, 108);
  const h = hourOf(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  G.font = '500 3.4px ui-monospace,Menlo,monospace'; G.textBaseline = 'top'; G.fillStyle = 'rgba(205,220,224,.6)';
  G.fillText(`${L2_NAME[id]}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 6, 100.5);
  if (S.outage) { G.fillStyle = 'rgba(217,83,63,.85)'; G.fillText('停電', 176, 100.5); }
  // 出てきたとき：暗いところからふっと明るくなる
  const age = (time - L2.on0) / 1000; if (age < 0.35) { G.fillStyle = `rgba(8,12,14,${(1 - age / 0.35).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  const nm = document.querySelector('#cd-vis .nm'); if (nm) nm.textContent = label + '　（タップで全景へ）';
}
(function l2Loop(time) { requestAnimationFrame(l2Loop); if (!L2.cv || L2.cv.hidden || typeof S !== 'object' || !S || !isMain(S) || document.hidden) return; if (time - L2.last < 30) return; L2.last = time; l2Draw(time); })(0);

// =====================================================================
// 分離層：左に魚タンクの端 → 管 → 分離層（円筒＋円すいの断面）→ 管 → 右に栽培槽の端。底のバルブの下に排泥バケツ、壁に計器2つ
// 読める状態：ヘドロの量（高さ）・腐り（黒さ・ガスの泡・浮きかす）・流れ込む糞と食べ残し・溢れ・水の濁り・内壁のぬめり・ポンプの流れ・排泥
// =====================================================================
const L2S_CX = 92, L2S_TOP = 22, L2S_SURF = 24, L2S_CYL = 62, L2S_TIP = 84, L2S_CAP = 55;
function l2sInW(y) { return y < L2S_CYL ? 24 : Math.max(1.2, 24 - (y - L2S_CYL) * (22.8 / 22)); }
function l2sPath(g, pad) { const cx = L2S_CX, w = 24 + pad; g.beginPath(); g.moveTo(cx - w, L2S_TOP - pad * 0.4); g.lineTo(cx - w, L2S_CYL); g.lineTo(cx - 1.2 - pad * 0.5, L2S_TIP + pad); g.lineTo(cx + 1.2 + pad * 0.5, L2S_TIP + pad); g.lineTo(cx + w, L2S_CYL); g.lineTo(cx + w, L2S_TOP - pad * 0.4); g.closePath(); }
function l2SepBg(b, N) {
  l2Room(b, 96);
  // 左：魚タンク（IBC）の端。白い樹脂の壁に水、外に銀の籠
  l2Shadow(b, 16, 97, 22);
  b.fillStyle = lnLin(b, 0, 0, 30, 0, [[0, '#a9b5b7'], [1, '#c9d3d4']]); b.fillRect(-2, 18, 32, 76);
  b.fillStyle = lnLin(b, 0, 26, 0, 92, [[0, '#4f98a2'], [0.4, '#2f6f7a'], [1, '#173f48']]); b.fillRect(-2, 26, 30, 66);
  b.fillStyle = 'rgba(255,255,255,.18)'; b.fillRect(-2, 26, 30, 0.6);
  b.strokeStyle = '#93a0a6'; b.lineWidth = 0.7; b.beginPath(); for (let y = 14; y <= 94; y += 13.3) { b.moveTo(-2, y); b.lineTo(34, y); } b.moveTo(33, 14); b.lineTo(33, 94); b.moveTo(16, 14); b.lineTo(16, 94); b.stroke();
  b.fillStyle = '#1d2124'; b.fillRect(-2, 94, 38, 3.5); b.fillStyle = '#2b3034'; for (let x = 0; x < 34; x += 9) b.fillRect(x, 95, 5, 2.5);
  // 2台目以降：奥に並ぶ（台数ぶん溜められる）
  for (let q = Math.min(3, N) - 1; q >= 1; q--) { b.save(); b.translate(q * 6, -q * 3.2); l2sPath(b, 2); b.fillStyle = lnLin(b, 66, 0, 118, 0, [[0, '#323a3f'], [0.3, q === 1 ? '#5a656b' : '#48525a'], [1, '#262c30']]); b.fill(); b.restore(); }
  // 架台
  l2Shadow(b, 92, 97, 30);
  b.fillStyle = lnLin(b, 66, 0, 72, 0, [[0, '#3c454a'], [0.4, '#7c868c'], [1, '#30373b']]); b.fillRect(68, 58, 3, 38); b.fillRect(113, 58, 3, 38);
  b.fillStyle = '#4b545a'; b.fillRect(68, 80, 48, 1.6);
  // 本体：ステンレスの円筒（外側）。円筒らしく左右が暗く、左寄りに光の帯
  l2sPath(b, 2); b.fillStyle = lnLin(b, 66, 0, 118, 0, [[0, '#454e54'], [0.16, '#9aa5ab'], [0.24, '#d4dbde'], [0.34, '#8f9aa0'], [0.75, '#68737a'], [1, '#3a4248']]); b.fill();
  b.strokeStyle = 'rgba(15,20,22,.6)'; b.lineWidth = 0.5; b.stroke();
  // 上の縁（リップ）
  b.fillStyle = lnLin(b, 0, 19.5, 0, 22.5, [[0, '#dfe5e8'], [1, '#5c666c']]); b.fillRect(L2S_CX - 27.2, 19.6, 54.4, 2.4);
  // 流入管：魚タンクの上から、分離層の真ん中を下へ
  l2PipeH(b, 30, 92, 12, 2.1); l2PipeV(b, 92, 12, 52, 2.1); l2Elbow(b, 92, 12, 2.1);
  b.fillStyle = '#2a3034'; b.fillRect(89.4, 50.8, 5.2, 1.6); // 口のつば
  // 出口の管：右上から栽培槽へ
  l2PipeH(b, 116, 160, 26, 2); l2PipeV(b, 160, 26, 44, 2); l2Elbow(b, 160, 26, 2);
  // 右：栽培槽の端（枠と培地）
  l2Shadow(b, 172, 97, 22);
  b.fillStyle = lnLin(b, 0, 44, 0, 64, [[0, '#56636e'], [1, '#2f3942']]); b.fillRect(150, 44, 44, 20);
  b.fillStyle = lnLin(b, 0, 46, 0, 62, [[0, '#6b4f3c'], [1, '#3e2c22']]); b.fillRect(152, 46, 42, 16);
  b.fillStyle = 'rgba(150,120,95,.5)'; for (let i = 0; i < 70; i++) { b.beginPath(); b.arc(152.5 + l2H(i + 40) * 41, 46.5 + l2H(i + 90) * 15, 0.45 + l2H(i + 7) * 0.5, 0, 7); b.fill(); }
  b.fillStyle = '#3f4b57'; b.fillRect(156, 64, 2.4, 32); b.fillRect(186, 64, 2.4, 32);
  // 計器の枠：左にヘドロの目盛り管、右上に流量計
  b.fillStyle = '#121a1e'; b.beginPath(); b.roundRect(43.5, 27.5, 10, 45, 1.6); b.fill(); b.strokeStyle = 'rgba(160,175,180,.25)'; b.lineWidth = 0.4; b.stroke();
  b.fillStyle = lnLin(b, 46, 0, 51, 0, [[0, '#0a0f12'], [0.5, '#141c20'], [1, '#0a0f12']]); b.fillRect(46, 30, 5, 40);
  b.fillStyle = '#121a1e'; b.beginPath(); b.arc(140, 14, 8, Math.PI, 0); b.lineTo(148, 17); b.lineTo(132, 17); b.closePath(); b.fill();
  b.fillStyle = lnRad(b, 139, 12, 8, [[0, '#eef2f0'], [1, '#bfc9c6']]); b.beginPath(); b.arc(140, 15, 6.4, Math.PI, 0); b.closePath(); b.fill();
  b.strokeStyle = '#5c666c'; b.lineWidth = 0.35; b.beginPath(); for (let q = 0; q <= 6; q++) { const a = Math.PI * (1 - q / 6); b.moveTo(140 + Math.cos(a) * 5.2, 15 - Math.sin(a) * 5.2); b.lineTo(140 + Math.cos(a) * 6.2, 15 - Math.sin(a) * 6.2); } b.stroke();
  b.strokeStyle = 'rgba(201,71,58,.8)'; b.lineWidth = 0.6; b.beginPath(); b.arc(140, 15, 5.7, Math.PI * 0.05, Math.PI * 0.0001, true); b.stroke();
  // 排泥バルブ（本体）とバケツ
  b.fillStyle = lnLin(b, 89, 0, 95, 0, [[0, '#4b545a'], [0.4, '#9aa5ab'], [1, '#3a4248']]); b.fillRect(89.6, 84.5, 4.8, 4); b.fillRect(90.6, 88, 2.8, 3);
  l2Shadow(b, 92, 103.5, 11);
}
function l2Sep(g, t, dt, sc) {
  const X = L2.sp, sep = S.sep, solids = sep ? sep.solids : 0, rot = sep ? sep.rot : 0, run = pumpRunning(S), cap = sepCap(S), cx = L2S_CX;
  X.tr += run ? dt : 0; const tr = X.tr;
  // 排泥を見つけたら（ロボがバルブを開けた）、バケツに受ける動きを見せる
  if (sep) { if (X.lastDrain != null && sep.lastDrain !== X.lastDrain && sep.lastDrainOut && S.t - sep.lastDrain < 3) X.anim = { t0: t, amt: Math.min(1, (sep.lastDrainOut || 0) / 300) }; X.lastDrain = sep.lastDrain; }
  const an = X.anim && t - X.anim.t0 < 7 ? X.anim : null, at = an ? t - an.t0 : 99;
  const drainK = an && at > 1 && at < 3.8 ? (at - 1) / 2.8 : an && at >= 3.8 ? 1 : 0;
  const shown = an ? solids + (1 - drainK) * (an.amt * cap * 0.6) : solids;
  const fill = Math.min(1, shown / cap), mudTop = L2S_TIP - 1 - fill * 28;
  const days = sep ? Math.max(0, (S.t - sep.lastDrain) / 24) : 0;
  const fresh = sep && !an ? Math.max(0, 1 - days * 2) * (solids < 60 ? 1 : 0) : 0;
  const N = S.sepN || 1, k = S.pumpPower || 1;
  const inPoop = run ? (S.wPoop || 0) * (1 - Math.pow(0.85, N)) * k : 0, inFood = run ? (S.wFood || 0) * (1 - Math.pow(0.92, N)) * k : 0;
  const over = sep && run && solids >= cap * 0.97 ? 1 : 0;
  const turb = Math.max(0, Math.min(1, rot * 0.65 + Math.min(1, (inPoop + inFood) / 4) * 0.25 + over * 0.45) - fresh * 0.3);
  const MUD = ['#8a6038', '#6e4a2a', '#4e3520', '#2e2218', '#171a15'], mudCol = MUD[Math.min(4, Math.floor(0.6 + rot * 3.6))];
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(l2Bg(`sep|${L2.cv.width}|${L2.cv.height}|${Math.min(3, N)}`, sc, b => l2SepBg(b, N)), 0, 0); g.restore();
  // ---- 魚タンクの中：魚の影と、底にたまった糞・食べ残し ----
  g.save(); g.beginPath(); g.rect(-2, 26, 30, 66); g.clip();
  g.fillStyle = 'rgba(30,45,48,.55)';
  for (let q = 0; q < 3; q++) { const x = 8 + q * 8 + Math.sin(t * 0.7 + q * 2) * 4, y = 42 + q * 15 + Math.sin(t * 0.5 + q) * 1.5, d = Math.cos(t * 0.7 + q * 2) > 0 ? 1 : -1;
    g.beginPath(); g.ellipse(x, y, 4.2, 1.5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - d * 3.8, y); g.lineTo(x - d * 6.2, y - 1.6); g.lineTo(x - d * 6.2, y + 1.6); g.closePath(); g.fill(); }
  { const nb = Math.min(40, Math.round(((S.wPoop || 0) + (S.wFood || 0)) * 1.5)); for (let q = 0; q < nb; q++) { g.fillStyle = q % 3 ? '#4a3a26' : '#a4743c'; g.beginPath(); g.ellipse(1 + l2H(q + 600) * 26, 91.2 - (q % 3) * 0.5, q % 3 ? 0.9 : 0.6, 0.45, 0, 0, 7); g.fill(); } }
  g.restore();
  // ---- 分離層の中（断面） ----
  g.save(); l2sPath(g, 0); g.clip();
  g.fillStyle = '#20292c'; g.fillRect(cx - 25, L2S_TOP - 1, 50, L2S_SURF - L2S_TOP + 1); // 水面より上の暗がり
  const wTop = zenMix(fresh > 0 ? '#4aa2ab' : '#3f8d97', '#55603e', turb), wBot = zenMix('#1d4d56', '#2e3320', turb);
  g.fillStyle = lnLin(g, 0, L2S_SURF, 0, L2S_TIP, [[0, wTop], [1, wBot]]); g.fillRect(cx - 25, L2S_SURF, 50, L2S_TIP - L2S_SURF + 1);
  if (fresh > 0.2) { g.fillStyle = `rgba(150,175,178,${(0.5 * fresh).toFixed(2)})`; g.fillRect(cx - 25, 72, 50, 13); } // 排泥直後：底の鉄が見えている
  // 上から差し込む柔らかい光の筋（ゆっくり動く）
  g.fillStyle = lnLin(g, 0, L2S_SURF, 0, 70, [[0, `rgba(230,250,255,${(0.1 * (1 - turb * 0.7)).toFixed(3)})`], [1, 'rgba(230,250,255,0)']]); g.beginPath();
  for (let i = 0; i < 4; i++) { const sx = cx - 20 + i * 12 + Math.sin(t * 0.3 + i * 1.7) * 2.5; g.moveTo(sx, L2S_SURF); g.lineTo(sx + 4, L2S_SURF); g.lineTo(sx + 9, 70); g.lineTo(sx + 3, 70); } g.fill();
  // 内壁のぬめり（排泥してからの日数で厚くなる）
  { const th = Math.min(2.2, days / 6); if (th > 0.15) { g.strokeStyle = l2A('#4f5a32', 0.85); g.lineWidth = th * 2; g.beginPath(); g.moveTo(cx - 24, L2S_SURF + 2); g.lineTo(cx - 24, L2S_CYL); g.lineTo(cx - 1.2, L2S_TIP); g.lineTo(cx + 1.2, L2S_TIP); g.lineTo(cx + 24, L2S_CYL); g.lineTo(cx + 24, L2S_SURF + 2); g.stroke();
    g.fillStyle = l2A('#7a8648', 0.7); for (let i = 0; i < 18; i++) { const y = L2S_SURF + 4 + l2H(i + 30) * (mudTop - L2S_SURF - 4), s = i % 2 ? -1 : 1; g.beginPath(); g.ellipse(cx + s * (l2sInW(y) - th * 0.8), y, th * 0.55, th * 1.2, 0, 0, 7); g.fill(); } } }
  // 流れの筋（壁ぞいに回る）：ポンプが止まると止まる
  g.strokeStyle = l2A(zenMix('#9fd3da', '#a09a6a', turb), 0.35); g.lineWidth = 0.4; g.beginPath();
  for (let q = 0; q < 10; q++) { const ph = (l2H(q) + tr * 0.08) % 1, y = 80 - ph * 54, side = q % 2 ? 1 : -1, x = cx + side * (l2sInW(y) - 2.5 - (q % 3)); if (y > L2S_SURF + 1 && y < mudTop - 1) { g.moveTo(x, y); g.lineTo(x - side * 0.6, y - 2.6); } } g.stroke();
  // 満杯の線（容量いっぱいの高さ）：内側に点線
  g.strokeStyle = over ? 'rgba(232,96,80,.9)' : 'rgba(201,71,58,.55)'; g.lineWidth = 0.4; g.setLineDash([1.6, 1.4]); g.beginPath(); g.moveTo(cx - 24, L2S_CAP); g.lineTo(cx + 24, L2S_CAP); g.stroke(); g.setLineDash([]);
  // ---- ヘドロ：量で高さ、深さと腐りで色。表面はやわらかいでこぼこ ----
  if (fill > 0.005) {
    const li = Math.min(4, 0.6 + rot * 3.6), c0 = zenMix(MUD[Math.floor(Math.min(3, li))], MUD[Math.min(4, Math.floor(li) + 1)], li % 1), c1 = MUD[Math.min(4, Math.round(li + 1.6))];
    const surfY = x => mudTop - (0.7 + 0.6 * Math.sin(x * 0.9) + 0.5 * Math.sin(x * 0.37 + 2)) * Math.min(1, fill * 6) - (run ? Math.sin(t * 0.8 + x * 0.3) * 0.15 : 0);
    g.fillStyle = lnLin(g, 0, mudTop - 2, 0, L2S_TIP, [[0, rot < 0.5 ? zenMix(c0, '#a07a4c', 0.25) : c0], [0.35, c0], [1, c1]]);
    g.beginPath(); const w0 = l2sInW(mudTop); g.moveTo(cx - w0 - 1, L2S_TIP + 1); for (let x = cx - w0 - 1; x <= cx + w0 + 1; x += 1.5) g.lineTo(x, surfY(x)); g.lineTo(cx + w0 + 1, L2S_TIP + 1); g.closePath(); g.fill();
    // 層のすじ（古いものほど下で締まる）
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.35; g.beginPath(); for (let j = 1; j < 4; j++) { const y = mudTop + (L2S_TIP - mudTop) * j / 4.2; if (y < mudTop + 1.5) continue; const w = l2sInW(y); g.moveTo(cx - w, y); g.quadraticCurveTo(cx, y + 0.8, cx + w, y - 0.3); } g.stroke();
    // 粒：新しいうちは明るい茶色、腐ると黒い粒
    const ng = Math.min(70, Math.round(fill * 90));
    for (let q = 0; q < ng; q++) { const y = mudTop + 1 + l2H(q * 3 + 1) * (L2S_TIP - mudTop - 1.5), w = l2sInW(y) - 0.6, x = cx + (l2H(q * 3 + 2) - 0.5) * 2 * w, h = l2H(q * 3 + 7);
      g.fillStyle = rot > 0.5 && h < 0.4 ? '#0b0d0b' : h < 0.3 ? '#a07a4c' : h < 0.6 ? MUD[Math.min(4, Math.round(li))] : '#5a4128'; g.beginPath(); g.ellipse(x, y, 0.55 + h * 0.4, 0.35, 0, 0, 7); g.fill(); }
    // 腐ってガスがたまった小穴
    if (rot > 0.55) { g.fillStyle = 'rgba(150,170,150,.75)'; for (let q = 0; q < Math.round((rot - 0.5) * 24); q++) { const y = mudTop + 1.5 + l2H(q + 333) * (L2S_TIP - mudTop - 2), w = l2sInW(y) - 1, x = cx + (l2H(q + 344) - 0.5) * 2 * w; g.beginPath(); g.arc(x, y, 0.35 + l2H(q + 355) * 0.45, 0, 7); g.fill(); } }
    // 新しく積もった食べ残し（橙の粒）
    const nf = Math.min(20, Math.round(inFood * 8)); g.fillStyle = '#d0954a'; for (let q = 0; q < nf; q++) { const x = cx + (l2H(q + 40) - 0.5) * 2 * (w0 - 1); g.beginPath(); g.arc(x, surfY(x) + 0.3 + (q % 3) * 0.4, 0.55, 0, 7); g.fill(); }
  }
  // ---- 流れ込む粒：糞は細長い茶色、食べ残しは丸い橙。ポンプが止まると来ない ----
  if (run) {
    const mouth = 52.5, np = Math.min(36, Math.round(inPoop * 10)), nfd = Math.min(20, Math.round(inFood * 10));
    for (let q = 0; q < np + nfd; q++) { const food = q >= np, sp = (food ? 0.16 : 0.07) + 0.06 * l2H(q + 200), ph = (l2H(q + 300) + tr * sp) % 1;
      const y = mouth + ph * (mudTop - mouth), x = cx + (l2H(q + 400) - 0.5) * (3 + ph * 12.5) + Math.sin(tr * 2 + q) * 0.5;
      if (y > mudTop - 0.8) continue;
      if (food) { g.fillStyle = '#c98f48'; g.beginPath(); g.arc(x, y, 0.55, 0, 7); g.fill(); }
      else { g.strokeStyle = q % 3 ? '#4a3420' : '#6b4c2c'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(x, y - 0.9); g.quadraticCurveTo(x + 0.4, y, x - 0.1, y + 0.9 + (q % 2) * 0.4); g.stroke(); } }
    g.strokeStyle = 'rgba(207,227,230,.45)'; g.lineWidth = 0.3; g.beginPath(); for (let q = 0; q < 3; q++) { const a = tr * 3 + q * 2.1; g.ellipse(cx, 53.4, 3.6 + q * 0.7, 1.1, 0, a, a + 1.6); } g.stroke(); // 口のまわりの渦
  } else if (sep) { const dp = (t * 0.4) % 1; g.fillStyle = l2A('#7fbcc4', 0.8 * (1 - dp)); g.beginPath(); g.ellipse(cx, 53 + dp * 4, 0.45, 0.6 + dp * 0.3, 0, 0, 7); g.fill(); } // 止まっている：口からしずくが垂れるだけ
  // ---- 溢れ：満杯で、ヘドロの雲が上がって右上の出口から栽培槽へ ----
  if (over) {
    g.fillStyle = 'rgba(70,50,30,.32)'; for (let q = 0; q < 8; q++) { const ph = (l2H(q + 560) + tr * 0.05) % 1; g.beginPath(); g.ellipse(cx - 14 + l2H(q + 570) * 30 + ph * 6, mudTop - ph * (mudTop - L2S_SURF - 3), 4 + l2H(q + 580) * 4, 2.2, 0, 0, 7); g.fill(); }
    for (let q = 0; q < 26; q++) { const ph = (l2H(q + 500) + tr * (0.12 + 0.08 * l2H(q + 520))) % 1, y = mudTop - ph * (mudTop - 25), x = cx - 20 + l2H(q + 540) * 35 + ph * ph * 14; g.fillStyle = q % 2 ? '#5a4128' : '#3a2a1c'; g.beginPath(); g.arc(x, y, 0.45 + (q % 3) * 0.2, 0, 7); g.fill(); }
  }
  // ---- 腐り：底からガスの泡が上がる ----
  if (sep && rot > 0.2) {
    const nbub = Math.round((rot - 0.2) * 36); g.fillStyle = 'rgba(170,190,170,.35)'; g.strokeStyle = 'rgba(220,232,220,.75)'; g.lineWidth = 0.25; g.beginPath();
    for (let q = 0; q < nbub; q++) { const sp = 0.12 + 0.12 * l2H(q + 70), ph = (l2H(q + 50) + t * sp) % 1, y = mudTop - ph * (mudTop - 26), x = cx - 19 + l2H(q + 90) * 38 + Math.sin(t * 3 + q) * 0.7, r = 0.45 + l2H(q + 110) * 0.8 * (0.6 + ph * 0.5);
      if (Math.abs(x - cx) < 3.2 && y < 54) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); g.stroke();
  }
  // 濁り（全体にうすくかける）
  if (turb > 0.05) { g.fillStyle = `rgba(90,82,48,${(turb * 0.28).toFixed(3)})`; g.fillRect(cx - 25, L2S_SURF, 50, mudTop - L2S_SURF); }
  if (fresh > 0) { g.fillStyle = 'rgba(225,245,248,.9)'; for (let q = 0; q < 6; q++) if (((t * 1.3 + l2H(q + 720)) % 1) < 0.4) { g.beginPath(); g.arc(cx - 20 + l2H(q + 730) * 40, 30 + l2H(q + 740) * 45, 0.35, 0, 7); g.fill(); } } // 澄んだ水のきらめき
  // ---- 水面：浮きかす・泡・止まった水のほこり ----
  g.strokeStyle = l2A(zenMix('#cfeaee', '#a8a27a', turb), 0.75); g.lineWidth = 0.5; g.beginPath(); for (let x = cx - 25; x <= cx + 25; x += 2) { const y = L2S_SURF + (run ? Math.sin(t * 2 + x * 0.5) * 0.25 : 0); x === cx - 25 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  if (sep && rot > 0.4) { const nm = Math.round((rot - 0.4) * 14); for (let q = 0; q < nm; q++) { const w = 2.5 + l2H(q + 130) * 5, x = cx - 22 + ((l2H(q + 150) * 44 + t * 0.6 * (q % 2 ? 1 : -1)) % 44 + 44) % 44;
    if (Math.abs(x + w / 2 - cx) < 4) continue; g.fillStyle = '#26231b'; g.beginPath(); g.ellipse(x + w / 2, L2S_SURF + 0.4, w / 2, 0.9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(210,220,205,.85)'; g.beginPath(); g.arc(x + 1, L2S_SURF - 0.2, 0.4, 0, 7); g.arc(x + w - 1.2, L2S_SURF - 0.1, 0.3, 0, 7); g.fill(); } }
  if (sep && rot > 0.6) { g.fillStyle = 'rgba(225,235,230,.8)'; g.beginPath(); for (let q = 0; q < 14; q++) { const x = cx - 22 + q * 3.3 + Math.sin(t * 2 + q) * 0.4; if (Math.abs(x - cx) < 3) continue; g.moveTo(x + 0.7, L2S_SURF - 0.3); g.arc(x, L2S_SURF - 0.3, 0.5 + l2H(q + 160) * 0.4, 0, 7); } g.fill(); }
  if (!run && sep) { g.fillStyle = 'rgba(160,172,168,.7)'; for (let q = 0; q < 14; q++) { const x = cx - 22 + l2H(q + 700) * 44; if (Math.abs(x - cx) < 3) continue; g.fillRect(x, L2S_SURF - 0.1, 0.5 + (q % 2) * 0.4, 0.35); } }
  g.restore();
  // 流入管の水の中の部分（水を描いたあとで手前に。水面より下は少し水の色をかぶる）
  l2PipeV(g, cx, L2S_TOP - 1, 52, 2.1); g.fillStyle = l2A(wTop, 0.35); g.fillRect(cx - 2.1, L2S_SURF, 4.2, 52 - L2S_SURF); g.fillStyle = '#2a3034'; g.fillRect(cx - 2.6, 50.8, 5.2, 1.6);
  // ガラスのようなつや（内側の左寄りにうすい光）・内壁の線
  g.fillStyle = lnLin(g, cx - 24, 0, cx - 10, 0, [[0, 'rgba(255,255,255,0)'], [0.4, 'rgba(255,255,255,.07)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(cx - 24, L2S_SURF, 14, L2S_CYL - L2S_SURF);
  l2sPath(g, 0); g.strokeStyle = 'rgba(18,24,26,.85)'; g.lineWidth = 0.7; g.stroke();
  g.strokeStyle = '#c9473a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx - 27.5, L2S_CAP); g.lineTo(cx - 25.5, L2S_CAP); g.moveTo(cx + 25.5, L2S_CAP); g.lineTo(cx + 27.5, L2S_CAP); g.stroke(); // 外の赤い印
  // ---- 管の中を流れる水（ポンプの流れ）。汚れが多いと茶色い ----
  if (run) { g.strokeStyle = inPoop + inFood > 1 ? 'rgba(150,130,90,.7)' : 'rgba(170,225,232,.6)'; g.lineWidth = 0.6; g.beginPath();
    for (let q = 0; q < 3; q++) { const ph = (tr * 0.5 + q / 3) % 1, x = 32 + ph * 56; g.moveTo(x, 11.4); g.lineTo(x + 3, 11.4); } for (let q = 0; q < 2; q++) { const ph = (tr * 0.6 + q / 2) % 1, y = 16 + ph * 33; g.moveTo(91.4, y); g.lineTo(91.4, y + 3); } g.stroke();
    const oc = over ? 'rgba(120,88,50,.8)' : 'rgba(170,225,232,.6)'; g.strokeStyle = oc; g.beginPath(); for (let q = 0; q < (over ? 3 : 2); q++) { const ph = (tr * 0.6 + q / 3) % 1, x = 118 + ph * 38; g.moveTo(x, 25.4); g.lineTo(x + 3, 25.4); } g.stroke();
    // 管の先から栽培槽へ落ちる水
    g.strokeStyle = over ? 'rgba(110,80,45,.85)' : 'rgba(180,228,235,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(160, 44); g.quadraticCurveTo(160.4 + Math.sin(t * 9) * 0.15, 45.2, 160.2, 46.4); g.stroke();
    g.strokeStyle = 'rgba(200,235,240,.4)'; g.lineWidth = 0.3; g.beginPath(); const sp2 = (t * 2) % 1; g.ellipse(160.2, 46.4, 1 + sp2 * 2, 0.4 + sp2 * 0.4, 0, Math.PI, 0); g.stroke();
  }
  // 栽培槽に流れ着いたヘドロ（目詰まりのもと）：黒っぽいしみ
  { const nb = Math.min(14, Math.round(Math.sqrt(S.bedSolids || 0) * 0.9)); for (let q = 0; q < nb; q++) { g.fillStyle = q % 2 ? 'rgba(30,20,14,.85)' : 'rgba(55,40,28,.85)'; g.beginPath(); g.ellipse(153 + l2H(q + 900) * 38, 46.6 + (q % 4) * 0.6, 1.2 + (q % 3) * 0.8, 0.6, 0, 0, 7); g.fill(); } }
  // 葉もの（ゆれる）
  for (const [lx, h, s] of [[163, 11, 1], [173, 15, -1], [184, 9, 1]]) { const sw = Math.sin(t * 0.6 + lx) * 0.6;
    g.strokeStyle = '#3c7a3a'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(lx, 46); g.quadraticCurveTo(lx + sw * 0.5, 46 - h * 0.5, lx + sw, 46 - h); g.stroke();
    for (const [f, ang, L] of [[0.95, -0.5 * s, 4.6], [0.98, 0.6 * s - 3.14, 4], [0.6, 0.5 * s, 4], [0.55, -0.6 * s - 3.14, 3.6], [0.3, -0.3 * s, 3]]) { const px = lx + sw * f, py = 46 - h * f; g.save(); g.translate(px, py); g.rotate(ang + sw * 0.15 - 0.4);
      g.fillStyle = lnLin(g, 0, 0, L, 0, [[0, '#3f7f35'], [1, '#8cc35e']]); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.3, -L * 0.6, L * 1.05, -L * 0.45, L, 0); g.bezierCurveTo(L * 0.9, L * 0.35, L * 0.3, L * 0.3, 0, 0); g.fill();
      g.strokeStyle = 'rgba(210,240,190,.45)'; g.lineWidth = 0.2; g.beginPath(); g.moveTo(0.3, 0); g.quadraticCurveTo(L * 0.5, -L * 0.08, L * 0.92, -0.1); g.stroke(); g.restore(); } }
  // ---- 壁の計器 ----
  { const f = fill, gy = 30, gh = 40, fh = f * gh; // ① ヘドロの目盛り：8割を超えると赤
    g.fillStyle = lnLin(g, 46, 0, 51, 0, [[0, f > 0.8 ? '#8f2e25' : f > 0.5 ? '#9c7a2c' : '#3f2e22'], [0.45, f > 0.8 ? '#e0584a' : f > 0.5 ? '#e0b85a' : '#7a5a40'], [1, f > 0.8 ? '#8f2e25' : f > 0.5 ? '#9c7a2c' : '#3f2e22']]); g.fillRect(46, gy + gh - fh, 5, fh);
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(46.8, gy, 0.7, gh);
    g.strokeStyle = '#93a0a6'; g.lineWidth = 0.35; g.beginPath(); for (let q = 0; q <= 8; q++) { const y = gy + q * gh / 8; g.moveTo(51.3, y); g.lineTo(q % 2 ? 52.3 : 53, y); } g.stroke();
    g.strokeStyle = '#c9473a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(51.3, gy + gh / 4); g.lineTo(53.2, gy + gh / 4); g.stroke();
    if (over && (t * 2 | 0) % 2) { g.strokeStyle = 'rgba(232,96,80,.9)'; g.lineWidth = 0.6; g.strokeRect(44, 28, 9, 44); } }
  { const flow = run ? Math.min(1, 0.55 + 0.04 * Math.sin(t * 3)) : 0, a = Math.PI * (1 - flow); // ② 流量計：止まると0へ落ちる
    g.strokeStyle = '#b8372b'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(140, 15); g.lineTo(140 + Math.cos(a) * 5.2, 15 - Math.sin(a) * 5.2); g.stroke(); g.fillStyle = '#1c1a1e'; g.beginPath(); g.arc(140, 15, 0.7, 0, 7); g.fill(); }
  // ---- 排泥：レバーが開き、ヘドロがバケツへ流れ落ちる。終わるとバケツはミズアブの箱へ運ばれて空になる ----
  const open = an && at > 0.6 && at < 4.2 ? 1 : 0, bFill = an ? Math.min(1, Math.max(0, (at - 1) / 2.8)) * (0.4 + 0.6 * an.amt) * (at > 5.6 ? Math.max(0, 1 - (at - 5.6) / 0.8) : 1) : 0;
  g.strokeStyle = '#c3ccd0'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(94.2, 86.4); open ? g.lineTo(95.4, 92) : g.lineTo(100, 86.4); g.stroke(); g.fillStyle = '#2b3236'; g.beginPath(); g.arc(94.2, 86.4, 0.6, 0, 7); g.fill();
  // バケツ（手前に描く台形）
  const bx = 83.5, by = 90.5, bw = 17, bh = 12.5;
  g.fillStyle = lnLin(g, bx, 0, bx + bw, 0, [[0, '#4b545a'], [0.3, '#9aa5ab'], [0.6, '#6f7a80'], [1, '#3f474c']]);
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + bw, by); g.lineTo(bx + bw - 1.4, by + bh); g.lineTo(bx + 1.4, by + bh); g.closePath(); g.fill();
  g.fillStyle = '#22292c'; g.beginPath(); g.ellipse(bx + bw / 2, by, bw / 2, 1.3, 0, 0, 7); g.fill();
  if (bFill > 0.02) { g.fillStyle = mudCol; g.beginPath(); g.ellipse(bx + bw / 2, by + 0.2, bw / 2 - 0.6, 1.0 * bFill + 0.15, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#b6bfc4'; g.lineWidth = 0.4; g.beginPath(); g.ellipse(bx + bw / 2, by, bw / 2, 1.3, 0, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(bx + 0.4, by + 0.4); g.quadraticCurveTo(bx + bw / 2, by - 6, bx + bw - 0.4, by + 0.4); g.strokeStyle = 'rgba(160,170,175,.55)'; g.lineWidth = 0.3; g.stroke(); // 取っ手
  if (open && at > 1) { g.strokeStyle = mudCol; g.lineWidth = 1.6; g.beginPath(); g.moveTo(92, 90.6); for (let y = 91; y <= 91.5; y += 0.5) g.lineTo(92 + Math.sin(y * 0.8 + t * 20) * 0.15, y); g.stroke(); // 細い口から短く落ちる
    g.strokeStyle = l2A('#8a6a44', 0.8); g.lineWidth = 0.4; g.beginPath(); for (let q = 0; q < 5; q++) { const a = l2H(q + 800) * Math.PI, r = ((t * 5 + l2H(q + 810)) % 1) * 2.4; g.moveTo(92 + Math.cos(a) * r * (q % 2 ? 1 : -1), 91 - Math.sin(a) * r * 0.6); g.lineTo(92 + Math.cos(a) * (r + 0.4) * (q % 2 ? 1 : -1), 91 - Math.sin(a) * (r + 0.4) * 0.6); } g.stroke(); }
  if (!sep) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, 192, 108); }
  return sep ? `分離層　ヘドロ ${Math.round(solids)}g・${Math.round(solids / cap * 100)}%・${over ? '溢れている' : rot > 0.6 ? '腐っている' : rot > 0.3 ? '腐りかけ' : days < 1 ? '今日排泥' : Math.floor(days) + '日前に排泥'}${run ? '' : '・流れが止まっている'}` : '分離層　本編で据える（魚タンク→ここ→栽培槽）';
}

// =====================================================================
// バイオチップ槽：青いドラム缶の断面。底のエアストーンから泡、真ん中で上へ・壁ぞいに下へ回る流れで白いチップが転がる
// 読める状態：菌の膜（チップの色）・汚れ（黒茶・けば・浮きかす・底のヘドロ）・酸欠（黒い斑・ガス）・エアの有無と強さ・水面の泡・濁り・ポンプの流れ・停電
// 動きはドット絵版（chips.js）と同じ決まりで、同じ升目の上で計算する
// =====================================================================
const L2C = { x0: 60, x1: 132, y0: 22, y1: 94 };
// チップの絵：K1のような車輪形。向き6つ×個体差3つを、膜・汚れ・酸欠の段ごとに1枚に描いてとっておく
function l2ChipSheet(film, dirt, ax, s) {
  const q = [Math.round(film * 10), Math.round(dirt * 6), Math.round(ax * 6), Math.round(s * 4)], key = q.join();
  const C = L2.ch; if (C.sprk === key && C.spr) return C.spr;
  const cell = Math.ceil(5 * s), sh = C.spr || document.createElement('canvas'); sh.width = cell * 6; sh.height = cell * 3; const g = sh.getContext('2d'); g.clearRect(0, 0, sh.width, sh.height);
  const fl = q[0] / 10, dr = q[1] / 6, an = q[2] / 6;
  for (let v = 0; v < 3; v++) {
    const f = Math.min(1, fl * [0.75, 1, 1.25][v]);
    let fc = f < 0.35 ? zenMix('#eef2ec', '#d2c491', f / 0.35) : f < 0.75 ? zenMix('#d2c491', '#9c7440', (f - 0.35) / 0.4) : zenMix('#9c7440', '#6f4e26', (f - 0.75) / 0.25);
    fc = zenMix(fc, '#3f3a31', dr * 0.75);
    const body = zenMix('#eef2ec', fc, Math.min(1, f * 1.1 + dr * 0.5)), hole = zenMix(fc, '#241a10', 0.15 + f * 0.3);
    for (let o = 0; o < 6; o++) {
      const sx = Math.max(0.2, Math.abs(Math.cos(o / 6 * Math.PI))); g.save(); g.translate((o + 0.5) * cell, (v + 0.5) * cell); g.scale(s, s); g.rotate((v - 1) * 0.5); g.scale(sx, 1);
      // 穴：膜が薄いうちは向こうが透け、育つと穴の中から埋まる
      g.fillStyle = l2A(hole, Math.min(1, f * 1.6) * 0.9); g.beginPath(); g.arc(0, 0, 1.45, 0, 7); g.fill();
      g.strokeStyle = body; g.lineWidth = 0.55; g.beginPath(); g.arc(0, 0, 1.55, 0, 7); g.moveTo(-1.5, 0); g.lineTo(1.5, 0); g.moveTo(0, -1.5); g.lineTo(0, 1.5); g.stroke();
      g.strokeStyle = 'rgba(30,26,20,.45)'; g.lineWidth = 0.2; g.beginPath(); g.arc(0, 0, 1.86, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.18; g.beginPath(); g.arc(0, 0, 1.6, 3.6, 4.9); g.stroke(); // 縁のつや
      if (sx < 0.5) { g.strokeStyle = body; g.lineWidth = 0.3; g.beginPath(); for (let k = -3; k <= 3; k += 2) { g.moveTo(-1.6, k * 0.42); g.lineTo(-2.2, k * 0.42); g.moveTo(1.6, k * 0.42); g.lineTo(2.2, k * 0.42); } g.stroke(); } // 横から見た外のひれ
      // けば立ち：膜が厚い・汚れていると外へはみ出し、汚れると糸を引く
      const fz = Math.max(0, f - 0.6) * 2.5 + dr * 1.5;
      if (fz > 0) { g.strokeStyle = dr > 0.4 ? '#3b3329' : fc; g.lineWidth = 0.22; g.beginPath(); for (let k = 0; k < 10; k++) { const h = l2H(v * 13 + o * 5 + k * 3.7); if (h > fz * 0.5) continue; const a = k / 10 * 6.28 + h; g.moveTo(Math.cos(a) * 1.8, Math.sin(a) * 1.8); g.lineTo(Math.cos(a + 0.2) * (2.2 + h * (dr > 0.5 ? 1.2 : 0.4)), Math.sin(a + 0.2) * (2.2 + h * (dr > 0.5 ? 1.6 : 0.4))); } g.stroke(); }
      // 酸欠の黒い斑
      if (an > 0) { for (let k = 0; k < 8; k++) { const h = l2H(v * 97 + o * 31 + k * 7); if (h > an * 0.55) continue; g.fillStyle = h < an * 0.25 ? '#15130f' : '#2c2a24'; g.beginPath(); g.arc(Math.cos(k * 0.8) * 1.2, Math.sin(k * 1.3) * 1.2, 0.45, 0, 7); g.fill(); } }
      g.restore();
    }
  }
  C.spr = sh; C.sprk = key; C.cell = cell; return sh;
}
function l2ChipsBg(b) {
  const { x0, x1, y0, y1 } = L2C;
  l2Room(b, 98);
  // 入りの管（左・分離層から）と出の管（右・ベッドへ）
  l2PipeH(b, 8, x0 - 4, 28, 2); l2PipeH(b, x1 + 4, 186, 32, 2);
  b.fillStyle = '#3a4248'; b.fillRect(x0 - 5, 25.5, 2, 5); b.fillRect(x1 + 3, 29.5, 2, 5); // つなぎ目
  l2Shadow(b, 96, 99, 44);
  // 缶の壁（断面）：青い樹脂。外は明るく、内側は暗い。転がし用の輪（リブ）2本
  const wall = (xa, xb, light) => { b.fillStyle = lnLin(b, xa, 0, xb, 0, light ? [[0, '#5e95d4'], [0.35, '#2f6bb0'], [1, '#16385f']] : [[0, '#16385f'], [0.55, '#1f4f86'], [1, '#0f2a4a']]); b.fillRect(xa, y0 - 8, xb - xa, y1 - y0 + 12); };
  wall(x0 - 5, x0, true); wall(x1, x1 + 5, false);
  b.fillStyle = lnLin(b, 0, y1, 0, y1 + 4, [[0, '#16385f'], [1, '#0b1f36']]); b.fillRect(x0 - 5, y1, x1 - x0 + 10, 4);
  for (const ry of [y0 + 22, y0 + 50]) { b.fillStyle = lnLin(b, 0, ry - 1.6, 0, ry + 1.6, [[0, '#4a86c8'], [0.5, '#2a5f9c'], [1, '#123158']]); b.beginPath(); b.roundRect(x0 - 6.5, ry - 1.6, 2.4, 3.2, 1); b.roundRect(x1 + 4.1, ry - 1.6, 2.4, 3.2, 1); b.fill(); }
  // 開けた口：黒い縁と銀の締め輪
  b.fillStyle = '#1c2024'; b.fillRect(x0 - 7, y0 - 10, x1 - x0 + 14, 3);
  b.fillStyle = lnLin(b, 0, y0 - 7.4, 0, y0 - 5.8, [[0, '#dfe5e8'], [1, '#6f7a80']]); b.fillRect(x0 - 7, y0 - 7.4, x1 - x0 + 14, 1.5);
  // 水面より上の内側（暗がり）
  b.fillStyle = lnLin(b, 0, y0 - 8, 0, y0, [[0, '#0d1a26'], [1, '#132a3a']]); b.fillRect(x0, y0 - 7, x1 - x0, 7);
  // エアの管（真ん中を下りる）とエアストーン
  const cx = (x0 + x1) / 2; b.strokeStyle = '#2a2f33'; b.lineWidth = 0.7; b.beginPath(); b.moveTo(cx + 0.5, y0 - 10); b.lineTo(cx + 0.5, y1 - 3); b.stroke();
}
function l2Chips(g, t, dt, sc) {
  const CH = L2.ch, { x0: X0, x1: X1, y0: Y0, y1: Y1 } = L2C, W0 = X1 - X0, H0 = Y1 - Y0, cx = (X0 + X1) / 2;
  if (!CH.chips.length) { for (let k = 0; k < 300; k++) CH.chips.push({ x: X0 + 3 + Math.random() * (W0 - 6), y: Y0 + 6 + Math.random() * (H0 - 10), vx: 0, vy: 0, sp: Math.random() * 6, d: 0.85 + Math.random() * 0.3, vr: k % 3, lazy: Math.random() });
    for (let k = 0; k < 70; k++) CH.flocs.push({ x: X0 + 2 + Math.random() * (W0 - 4), y: Y0 + 3 + Math.random() * (H0 - 6), k: Math.random() }); }
  const V = S.chipVis || { ax: 0, sl: 0 };
  const air = airRunning(S), pump = pumpRunning(S), ap = air ? Math.max(0.25, Math.min(1, S.airPower || 1)) : 0, pf = pump ? (S.pumpPower || 1) : 0;
  const cap = Math.max(1, bioCap(S)), film = Math.min(1, ((S.aob || 0) + (S.nob || 0) / 1.2) / (cap * 2));
  const cloud = Math.min(1, S.cloud || 0), green = Math.min(1, S.green || 0), load = (S.nInAvg || 0) / cap;
  const dirt = Math.min(1, V.sl + cloud * 0.35), ax = V.ax;
  const nn = Math.min(1, (C.tan(S) + C.no2(S)) / 3); // アンモニア＋亜硝酸（mg/L）が多い＝菌の手が回っていない
  const foam = air ? Math.max(0, Math.min(1, (load - 0.4) * 1.5 + cloud * 0.7 + nn * 0.8 + dirt * 0.3)) : 0;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(l2Bg(`ch|${L2.cv.width}|${L2.cv.height}`, sc, l2ChipsBg), 0, 0); g.restore();
  // ---- 水：上ほど明るい。白濁は乳白へ、アオコは緑へ、汚れ・酸欠は暗い茶へ ----
  const wTint = c => { let w = c; if (green > 0.02) w = zenMix(w, '#3f6a2c', green * 0.7); if (cloud > 0.02) w = zenMix(w, '#7f9a98', cloud * 0.6); if (dirt > 0.05 || ax > 0.2) w = zenMix(w, '#2b261c', Math.min(0.6, dirt * 0.4 + (air ? 0 : ax * 0.3))); return w; };
  g.save(); g.beginPath(); g.rect(X0, Y0 - 1.5, W0, H0 + 1.5); g.clip();
  const wv = x => Y0 + Math.sin(x * 0.4 + t * (air ? 3 + 3 * ap : 1.5)) * (air ? 0.25 + 0.4 * ap : 0.12);
  g.fillStyle = lnLin(g, 0, Y0, 0, Y1, [[0, wTint('#2a6a78')], [0.3, wTint('#1d4a57')], [1, wTint('#0e2a33')]]);
  g.beginPath(); g.moveTo(X0, Y1); for (let x = X0; x <= X1; x += 2) g.lineTo(x, wv(x)); g.lineTo(X1, Y1); g.closePath(); g.fill();
  // 中央の明るみ（泡の柱が光を散らす）
  if (air) { g.fillStyle = lnLin(g, cx - 10, 0, cx + 10, 0, [[0, 'rgba(180,230,235,0)'], [0.5, `rgba(180,230,235,${(0.08 * ap).toFixed(3)})`], [1, 'rgba(180,230,235,0)']]); g.fillRect(cx - 10, Y0, 20, H0); }
  // エアストーン
  g.fillStyle = lnLin(g, 0, Y1 - 3, 0, Y1, [[0, '#6c767c'], [1, '#2f363a']]); g.beginPath(); g.roundRect(cx - 6, Y1 - 3, 12, 2.8, 1.2); g.fill();
  // ---- 底のヘドロ：汚れがたまるほど厚い。酸欠で黒い ----
  const slH = dirt > 0.12 ? (dirt - 0.12) * 7 + (air ? 0 : 0.75) : 0;
  if (slH > 0) { const sc0 = ax > 0.4 ? '#1d1a15' : '#3a2f22', sh = ax > 0.4 ? '#2f2a21' : '#5a4832';
    g.fillStyle = lnLin(g, 0, Y1 - slH * 1.3, 0, Y1, [[0, sh], [0.3, sc0], [1, '#14110d']]); g.beginPath(); g.moveTo(X0, Y1); for (let x = X0; x <= X1; x += 1.5) g.lineTo(x, Y1 - slH * (0.75 + 0.5 * l2H(Math.round(x * 2) * 0.37))); g.lineTo(X1, Y1); g.closePath(); g.fill(); }
  // ---- 流れの筋：入りの管から入り、出の管へ抜ける。汚れた水は茶色い ----
  if (pump) { g.strokeStyle = dirt > 0.3 ? 'rgba(150,125,85,.7)' : 'rgba(130,195,205,.6)'; g.lineWidth = 0.4; g.beginPath();
    for (let k = 0; k < 7; k++) { const ph = (t * (0.6 + 0.6 * pf) + k / 7) % 1, x = X0 + 1 + ph * 23 * (0.6 + 0.4 * pf), y = 27 + (k % 3) + Math.sin(ph * 6 + k) * 0.75; g.moveTo(x, y); g.lineTo(x + 2.5 - ph * 2, y + 0.1); }
    for (let k = 0; k < 5; k++) { const ph = (t * (0.6 + 0.6 * pf) + k / 5) % 1, x = X1 - 17 + ph * 16, y = 31 + (k % 3) - ph; g.moveTo(x, y); g.lineTo(x + 0.5 + ph * 2, y - 0.2); } g.stroke(); }
  // ---- 泡（真ん中を上る）：エアの強さで数と勢い ----
  if (air) { const n = Math.round(1 + 3 * ap); if (CH.bub.length < 30 + 70 * ap) for (let k = 0; k < n; k++) CH.bub.push({ x: cx - 5 + Math.random() * 10, y: Y1 - 3.5, r: Math.random() < 0.25 ? 1.2 : Math.random() < 0.5 ? 0.8 : 0.45 }); }
  CH.bub = CH.bub.filter(b => { b.y -= dt * (22 + b.r * 12) * (0.6 + 0.6 * ap); b.x += Math.sin(b.y * 0.3 + b.r * 5) * 0.15 + (b.x - cx) * dt * 0.5; return b.y > Y0 + 0.5 + foam * 2; });
  if (CH.bub.length) { g.fillStyle = cloud > 0.4 ? 'rgba(200,220,220,.3)' : 'rgba(170,225,232,.28)'; g.strokeStyle = 'rgba(225,245,248,.75)'; g.lineWidth = 0.22; g.beginPath(); for (const b of CH.bub) { g.moveTo(b.x + b.r, b.y); g.arc(b.x, b.y, b.r, 0, 7); } g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (const b of CH.bub) if (b.r > 0.6) { g.moveTo(b.x - b.r * 0.35, b.y - b.r * 0.35); g.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, 7); } g.fill(); }
  // 酸欠のガス：エアが止まって長いと、底から大きめの泡がたまにぽこっと上がる
  if (!air && ax > 0.4 && Math.random() < dt * ax * 1.5 && CH.gas.length < 6) CH.gas.push({ x: X0 + 4 + Math.random() * (W0 - 8), y: Y1 - 3 - slH / 2 });
  CH.gas = CH.gas.filter(b => { b.y -= dt * 9; b.x += Math.sin(b.y * 0.5) * 0.05; return b.y > Y0 + 1; });
  if (CH.gas.length) { g.fillStyle = 'rgba(90,106,98,.6)'; g.strokeStyle = 'rgba(170,185,172,.8)'; g.lineWidth = 0.25; g.beginPath(); for (const b of CH.gas) { g.moveTo(b.x + 1.4, b.y); g.ellipse(b.x, b.y, 1.4, 1.15, 0, 0, 7); } g.fill(); g.stroke(); }
  // ---- チップ：真ん中で上へ、壁ぞいに下へ（左右2つの渦）。エアが止まると沈む。弱いと回りきれないチップが底に寝る ----
  for (const c of CH.chips) {
    const up = air && c.lazy < 0.15 + ap * 0.95;
    if (up) {
      if (c.r == null) { c.side = c.x < cx ? -1 : 1; c.r = Math.sqrt(Math.random()) * 1.25; c.th = Math.random() * 6.28; }
      c.th += dt * (0.9 + 0.5 * c.d) * (0.45 + 0.55 * ap) / (0.4 + c.r); c.r = Math.max(0.02, Math.min(1.25, c.r + (Math.random() - 0.5) * dt * 1.2));
      const ox = W0 / 4, oy = H0 / 2, ccx = X0 + (c.side < 0 ? ox : 3 * ox), wob = Math.sin(t * 2.6 + c.d * 50) * 3, yr = 0.45 + 0.55 * ap;
      const tx = ccx - c.side * Math.cos(c.th) * (ox + 2) * c.r + wob, ty = Y1 - (H0 - oy) * yr - Math.sin(c.th) * (oy - 2) * c.r * yr + Math.cos(t * 2.1 + c.d * 70) * 2;
      c.vx = (tx - c.x) * 4; c.vy = (ty - c.y) * 4; }
    else { c.vx *= 1 - dt * 2; c.vy += (14 - c.vy) * dt * 1.5; c.r = null; }
    c.x += c.vx * Math.min(dt, 0.2); c.y += c.vy * Math.min(dt, 0.2);
    if (c.x < X0 + 2) { c.x = X0 + 2; c.vx = Math.abs(c.vx) * 0.3; } if (c.x > X1 - 2) { c.x = X1 - 2; c.vx = -Math.abs(c.vx) * 0.3; }
    if (c.y < Y0 + 2.2) { c.y = Y0 + 2.2; c.vy = Math.abs(c.vy) * 0.3; }
    const bot = Y1 - 2 - slH * 0.8; if (c.y > bot) { c.y = bot; c.vy = 0; }
  }
  if (!air || ap < 0.9) { const cols = {}, bot = Y1 - 2 - slH * 0.8; CH.chips.filter(c => c.r == null).sort((a, b) => b.y - a.y).forEach(c => { if (c.y < bot - 14) return; const k = Math.round(c.x / 3.2), top = cols[k] ?? bot; if (c.y > top) c.y = top; cols[k] = c.y - 1.6; }); } // 底に積もる
  const sp = l2ChipSheet(film, dirt, Math.max(0, ax - 0.15), sc), cell = CH.cell;
  for (const c of CH.chips) { c.sp = (c.sp + (c.r != null ? (Math.abs(c.vx) + Math.abs(c.vy)) * dt * 0.6 : 0)) % 6; const o = c.r != null ? c.sp | 0 : (c.vr === 0 ? 0 : 3);
    g.drawImage(sp, o * cell, c.vr * cell, cell, cell, c.x - 2.5, c.y - 2.5, 5, 5); }
  // ---- 浮きかす：汚れているほど多い。エアがあれば流れに乗って回り、無ければゆっくり沈む ----
  const nf = Math.round(dirt * 70);
  if (nf) { g.fillStyle = '#6a5438'; g.beginPath();
    for (let i = 0; i < nf; i++) { const f = CH.flocs[i];
      if (air) { const side = f.x < cx ? -1 : 1, ccx = X0 + (side < 0 ? W0 / 4 : 3 * W0 / 4), oy = Y0 + H0 / 2, dx = f.x - ccx, dy = f.y - oy, d = Math.max(4, Math.hypot(dx, dy));
        f.x += (side * dy / d * 14 + (Math.random() - 0.5) * 6) * dt * ap; f.y += (-side * dx / d * 14 + (Math.random() - 0.5) * 6) * dt * ap; }
      else f.y += dt * (1 + f.k * 2);
      if (f.x < X0 + 1 || f.x > X1 - 2) f.x = X0 + 2 + Math.random() * (W0 - 4); if (f.y < Y0 + 2) f.y = Y0 + 3; if (f.y > Y1 - 1 - slH) { if (air) f.y = Y0 + 4 + Math.random() * (H0 - 8); else f.y = Y1 - 1 - slH; }
      g.moveTo(f.x + 0.5, f.y); g.ellipse(f.x, f.y, f.k < 0.3 ? 0.8 : 0.5, 0.35, f.k * 3, 0, 7); } g.fill(); }
  // 濁り：チップの上から乳白・緑をうすくかける（濁るほど霞む）
  if (cloud > 0.05 || green > 0.05) { g.fillStyle = `rgba(${Math.round(150 - green * 80)},${Math.round(175 + green * 10)},${Math.round(170 - green * 90)},${Math.min(0.55, cloud * 0.45 + green * 0.35).toFixed(2)})`; g.fillRect(X0, Y0, W0, H0); }
  // 水面の線
  g.strokeStyle = l2A(wTint('#9fd3da'), 0.7); g.lineWidth = 0.45; g.beginPath(); for (let x = X0; x <= X1; x += 2) x === X0 ? g.moveTo(x, wv(x)) : g.lineTo(x, wv(x)); g.stroke();
  // 水面の泡：負荷が菌の手に余ると立つ。若い槽は白、育った槽は茶色
  if (foam > 0.03) { const fc = zenMix('#e4ece8', '#b49a6c', Math.min(1, film * 0.9 + dirt * 0.4)), hgt = 1 + foam * 8;
    g.fillStyle = l2A(zenMix(fc, '#3a3226', 0.3), 0.9); g.beginPath(); for (let x = X0 + 0.5; x < X1; x += 1.3) { const h = l2H(Math.round(x * 3) * 0.71); if (h > foam * 1.4) continue; const r = (0.6 + h * 1.1) * (0.5 + foam * 0.8); const y = Y0 - hgt * h * 0.6 + Math.sin(t * 3 * ap + x) * 0.2; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill();
    g.fillStyle = l2A(fc, 0.95); g.beginPath(); for (let x = X0 + 0.5; x < X1; x += 1.3) { const h = l2H(Math.round(x * 3) * 0.71); if (h > foam * 1.4) continue; const r = (0.45 + h * 0.9) * (0.5 + foam * 0.8); const y = Y0 - hgt * h * 0.6 - 0.3 + Math.sin(t * 3 * ap + x) * 0.2; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); }
  g.restore();
  // 内側のつや（樹脂の内壁に沿ったうすい光）
  g.fillStyle = lnLin(g, X0, 0, X0 + 6, 0, [[0, 'rgba(255,255,255,.08)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(X0, Y0, 6, H0);
  const st = [film < 0.15 ? 'チップはまだ白い' : film < 0.6 ? 'チップに菌の膜が付いてきた' : 'チップは菌の膜で茶色い'];
  st.push(S.outage ? '停電でエアが止まって沈んでいる' : !air ? 'エアが止まって沈んでいる' : ap < 0.6 ? 'エアが弱く底に寝たチップがある' : 'エアで転がっている');
  if (dirt > 0.35) st.push('汚れがたまっている'); if (ax > 0.5 && !air) st.push('底が黒ずんできた'); if (foam > 0.3) st.push('水面が泡立っている'); if (cloud > 0.3) st.push('水が白く濁っている');
  return `バイオチップ槽　${st.join('・')}`;
}

// =====================================================================
// コンポスト（ミズアブの箱）：箱の断面。底に糞砂、その上に餌の山。幼虫が群がってうねる。右の坂を黒い前蛹が這い上がり、受けのバケツへ
// 読める状態：餌の量（山の高さ・あふれ）・臭う（黒ずみ・白カビ・小バエ・臭気）・幼虫の数と大きさ・集め時・集めた直後・寒い・暑すぎ・ザバっと注ぐ
// =====================================================================
function l2BsfBg(b) {
  const X0 = 22, X1 = 150, Y0 = 52, Yb = 95;
  l2Room(b, 98);
  l2Shadow(b, 86, 99, 70); l2Shadow(b, 182, 99, 10);
  // 箱：黒い樹脂のコンテナ（断面）。壁の厚み・上の縁
  b.fillStyle = lnLin(b, 0, Y0 - 3, 0, Yb + 3, [[0, '#3c4347'], [0.08, '#262b2e'], [1, '#1a1e20']]); b.beginPath(); b.roundRect(X0 - 3, Y0 - 3, X1 - X0 + 6, Yb - Y0 + 6, 1.2); b.fill();
  b.fillStyle = 'rgba(255,255,255,.12)'; b.fillRect(X0 - 3, Y0 - 3, X1 - X0 + 6, 0.5);
  b.fillStyle = lnLin(b, 0, Y0, 0, Yb, [[0, '#2a231d'], [0.5, '#1a1511'], [1, '#0f0c0a']]); b.fillRect(X0, Y0, X1 - X0, Yb - Y0);
  b.fillStyle = lnLin(b, X0, 0, X0 + 10, 0, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); b.fillRect(X0, Y0, 10, Yb - Y0); b.fillStyle = lnLin(b, X1, 0, X1 - 10, 0, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); b.fillRect(X1 - 10, Y0, 10, Yb - Y0); // 奥の角の暗がり
  b.strokeStyle = 'rgba(255,255,255,.05)'; b.lineWidth = 0.3; b.beginPath(); for (let x = X0 + 16; x < X1; x += 16) { b.moveTo(x, Y0 + 1); b.lineTo(x, Yb); } b.stroke(); // 箱の奥の壁のうね
  // 右の坂（前蛹が這い上がる）
  b.strokeStyle = lnLin(b, X1, 0, X1 + 24, 0, [[0, '#3a4146'], [1, '#5c666c']]); b.lineWidth = 2; b.beginPath(); b.moveTo(X1 - 1, Yb - 5); b.lineTo(X1 + 22, Yb - 46); b.stroke();
  b.strokeStyle = 'rgba(255,255,255,.12)'; b.lineWidth = 0.35; b.beginPath(); b.moveTo(X1 - 1, Yb - 6); b.lineTo(X1 + 22, Yb - 47); b.stroke();
  b.fillStyle = '#3a4146'; b.fillRect(169, 48, 9, 2); // 坂の上から落ちる口
  // 受けのバケツ
  b.fillStyle = lnLin(b, 174, 0, 190, 0, [[0, '#4b545a'], [0.3, '#9aa5ab'], [0.6, '#6f7a80'], [1, '#3f474c']]); b.beginPath(); b.moveTo(174, 62); b.lineTo(190, 62); b.lineTo(189, 96); b.lineTo(175, 96); b.closePath(); b.fill();
  b.fillStyle = '#1c2124'; b.fillRect(175.6, 63.5, 12.8, 31);
  b.strokeStyle = '#b6bfc4'; b.lineWidth = 0.5; b.beginPath(); b.moveTo(173.8, 62.2); b.lineTo(190.2, 62.2); b.stroke();
}
function l2Bsf(g, t, dt, sc) {
  const X = L2.bf, b = S.bsf || { food: 0, larvae: 0, act: 0 }, H = l2H;
  const food = b.food || 0, lv = b.larvae || 0, act = b.act || 0, KEEP = typeof BSF_KEEP === 'number' ? BSF_KEEP : 100;
  if (X.lastFood != null && food > X.lastFood + 15) X.pour = { t0: t, amt: Math.min(1, (food - X.lastFood) / 600) }; X.lastFood = food;
  if (X.lastLarvae != null && lv < X.lastLarvae - 20) X.col = t; X.lastLarvae = lv;
  const pour = X.pour && t - X.pour.t0 < 4 ? X.pour : null, pt = pour ? t - pour.t0 : 9;
  const justCol = t - X.col < 12 ? 1 - (t - X.col) / 12 : 0;
  const T = S.bsf && typeof outdoorT === 'function' ? outdoorT(S) : 25;
  const cold = S.bsf && act <= 0, hot = S.bsf && !cold ? Math.max(0, Math.min(1, (T - 34) / 5)) : 0, slow = cold ? 0 : act;
  const pop = Math.min(1, 0.1 + lv / KEEP), fill = Math.min(1, food / 3000), over = Math.max(0, Math.min(1, (food - 3000) / 4000));
  const sour = S.bsf ? Math.max(0, Math.min(1, (food - 1200) / 2500)) * (1 - 0.7 * Math.min(1, act * pop)) + (cold && food > 300 ? Math.min(0.5, food / 3000) : 0) : 0;
  const ripe = lv > KEEP ? Math.min(1, (lv - KEEP) / 300) : 0, ready = typeof bsfReady === 'function' && S.bsf ? bsfReady(S) : false;
  const size = Math.min(1, 0.15 + Math.min(1, lv / KEEP) * 0.3 + ripe * 0.55) * (1 - justCol * 0.35);
  const X0 = 22, X1 = 150, Y0 = 52, Yb = 95;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(l2Bg(`bsf|${L2.cv.width}|${L2.cv.height}`, sc, l2BsfBg), 0, 0); g.restore();
  // ---- 底の糞砂（フラス）：食べた分だけ厚い。餌が無いと上が乾いて白っぽく、ひびが入る ----
  const frass = 6 + Math.min(10, (S.stats.bsfFeed || 0) / 400), Yf = Yb - frass, dry = food < 60 ? 1 - food / 60 : 0;
  g.save(); g.beginPath(); g.rect(X0, Y0 - 6, X1 - X0, Yb - Y0 + 6); g.clip();
  g.fillStyle = lnLin(g, 0, Yf, 0, Yb, [[0, dry > 0 ? zenMix('#4a3628', '#6a5644', dry) : '#4a3628'], [0.2, '#3d2b1f'], [1, '#22170f']]); g.fillRect(X0, Yf, X1 - X0, Yb - Yf);
  g.fillStyle = 'rgba(20,12,8,.55)'; g.beginPath(); for (let i = 0; i < 90; i++) { const x = X0 + H(i + 2000) * (X1 - X0), y = Yf + 1 + H(i + 2100) * (Yb - Yf - 1.5); g.moveTo(x + 0.4, y); g.ellipse(x, y, 0.55, 0.3, 0, 0, 7); } g.fill();
  if (dry > 0) { g.strokeStyle = l2A('#1a120d', 0.9 * dry); g.lineWidth = 0.35; g.beginPath(); for (let i = 0; i < 16; i++) { const x = X0 + 4 + H(i + 1300) * (X1 - X0 - 8), L = 1.5 + H(i + 1310) * 3; g.moveTo(x, Yf); g.lineTo(x + 0.6, Yf + L * 0.5); g.lineTo(x + 0.1, Yf + L); } g.stroke(); }
  // ---- 餌の山：量で高さ。注ぐ場所（左寄り）に盛り上がる。あふれると縁まで満ちて、その上に小山 ----
  const pileX = 70, pileW = 34 + fill * 34 + over * 30, pileH = food < 30 ? 0 : 2 + fill * 36 + (pour ? Math.min(1, pt / 1.2) * pour.amt * 8 : 0);
  const top = Y0 - 1 - over * 3, SA = X.surf;
  for (let x = 0; x < 192; x++) { let s = Yf - Math.max(0, pileH * Math.exp(-Math.pow((x - pileX) / pileW, 2))) - 1; if (s < top) s = top; if (justCol > 0) s += justCol * 6 * Math.exp(-Math.pow((x - 108) / 9, 2)); SA[x] = Math.min(Yf - 1, s); }
  const surf = x => { const i = Math.max(0, Math.min(190, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)); return SA[i] * (1 - f) + SA[i + 1] * f; };
  const cA = sour > 0.5 ? '#2f2a1c' : sour > 0.2 ? '#3f3020' : '#4e3520', cT = sour > 0.5 ? '#4b4a30' : sour > 0.2 ? '#5d4a30' : hot > 0.3 ? '#7a5a3a' : '#6e4e30';
  if (pileH > 0) {
    g.fillStyle = lnLin(g, 0, top, 0, Yf, [[0, cT], [0.25, zenMix(cT, cA, 0.6)], [1, cA]]); g.beginPath(); g.moveTo(X0, Yf + 0.5); for (let x = X0; x <= X1; x++) g.lineTo(x, SA[x]); g.lineTo(X1, Yf + 0.5); g.closePath(); g.fill();
    g.strokeStyle = l2A(zenMix(cT, '#c9a878', sour > 0.3 ? 0.15 : 0.35), 0.8); g.lineWidth = 0.4; g.beginPath(); for (let x = X0; x <= X1; x++) x === X0 ? g.moveTo(x, SA[x]) : g.lineTo(x, SA[x]); g.stroke(); // 表面のつや（臭うと汁でてかる）
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); for (let i = 0; i < 70; i++) { const x = X0 + 1 + H(i + 2200) * (X1 - X0 - 2), s0 = SA[Math.round(x)]; if (s0 >= Yf - 1.5) continue; const y = s0 + 1 + H(i + 2300) * (Yf - s0 - 1.5); g.moveTo(x + 0.5, y); g.ellipse(x, y, 0.6, 0.3, 0, 0, 7); } g.fill();
  }
  if (justCol > 0) { g.strokeStyle = l2A('#2a1d16', justCol); g.lineWidth = 0.5; g.beginPath(); for (let k = 0; k < 5; k++) { const x = 101 + k * 3; g.moveTo(x, surf(x) + 0.6); g.lineTo(x + 2, surf(x + 2) + 1.2); } g.stroke(); } // えぐった跡
  // 餌の粒：野菜くず・トマトの皮。臭うと色が抜けて黒ずむ
  if (pileH > 0) {
    const nS = Math.round(14 + fill * 70);
    for (let k = 0; k < nS; k++) { const x = pileX + (H(k + 900) - 0.5) * pileW * 2.2; if (x <= X0 + 1 || x >= X1 - 1) continue;
      const y = surf(x) + 0.4 + H(k + 950) * (1 + fill * 2), rt = H(k + 960) < sour;
      g.fillStyle = rt ? (k % 2 ? '#2a2a1c' : '#4a4128') : k % 3 ? (k % 4 ? '#6f8a3a' : '#8fae4a') : k % 2 ? '#c98a3a' : '#b4532c';
      g.beginPath(); g.ellipse(x, y, 0.8 + (k % 3 === 0 ? 0.4 : 0), k % 4 ? 0.4 : 0.6, H(k + 970) * 3, 0, 7); g.fill(); }
    if (sour > 0.15) { g.fillStyle = 'rgba(232,230,215,.9)'; g.beginPath(); for (let k = 0; k < Math.round(sour * 90); k++) { const x = pileX + (H(k + 1500) - 0.5) * pileW * 2; if (x <= X0 || x >= X1) continue; const y = surf(x) - 0.2, r = 0.35 + H(k + 1510) * 0.45; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); } // 白カビ（ふわっとした点）
  }
  // ---- 幼虫：数は重さ1gで約0.6匹ぶん描く（最大320匹）。活動度が高いほど山に寄り、速くうねる ----
  const nL = S.bsf ? Math.min(320, Math.round(12 + lv * 0.6)) : 0, pull = food < 30 ? 0 : slow * Math.min(1, 0.3 + food / 400), dark = ready ? 0.06 + ripe * 0.3 : ripe * 0.04;
  const bk = {}, add = (key, f) => (bk[key] || (bk[key] = [])).push(f), heads = [];
  for (let k = 0; k < nL; k++) {
    const hx = X0 + 2 + H(k + 10) * (X1 - X0 - 6), into = H(k + 40), isDark = H(k + 60) < dark;
    const spd = (0.6 + H(k + 20)) * (0.2 + slow) * (1 + hot), ph = H(k + 30) * 6.28;
    const sz = isDark ? 1 : Math.max(0, Math.min(1, size + (H(k + 50) - 0.5) * 0.5)), len = 1.6 + sz * 3.4, th = 0.55 + sz * 0.6;
    let x, y, vert = false;
    if (cold) { const a = H(k + 70) * 6.28, r = Math.sqrt(H(k + 80)) * (6 + Math.min(10, lv / 40)); x = pileX + Math.cos(a) * r * 1.4; y = Math.min(Yb - 3, Math.max(surf(Math.max(X0, Math.min(X1 - 1, x))) + 3, Yf - 4 - (pileH > 8 ? pileH * 0.35 : 0) + Math.sin(a) * r * 0.5)); }
    else if (hot > 0 && H(k + 90) < hot * 0.08) { vert = true; const side = H(k + 95) < 0.5, p2 = (H(k + 96) * 0.8 + t * 0.03 * (0.5 + H(k + 98))) % 1; x = side ? X0 + 0.8 + H(k + 97) * 2 : X1 - 0.8 - H(k + 97) * 2; y = surf(x) - p2 * (surf(x) - Y0 - 1) - 1; }
    else { const wander = food < 30 ? Math.sin(t * spd * 0.25 + ph) * 12 * slow : 0;
      const a0 = hx + wander + (pileX + (H(k + 70) - 0.5) * pileW * 1.6 - hx) * pull * (0.5 + 0.5 * H(k + 80));
      x = Math.max(X0 + 2.5, Math.min(X1 - 2.5, a0 + Math.sin(t * spd + ph) * (1.5 + 2 * slow) + Math.sin(t * spd * 2.3 + k) * slow));
      const s = surf(x), depth = food < 30 ? into * 2 : into * into * 10 * (1 - pull * 0.5) * (1 - hot * 0.9);
      y = Math.min(Yb - 2, s + 0.8 + depth + Math.sin(t * spd * 1.7 + ph) * slow * 1.2); }
    const deep = !vert && y - surf(x) > 6;
    const col = isDark ? 'd' : cold ? (deep ? 'cd' : 'c') : deep ? 'w2' : 'w';
    const bend = cold ? 0.6 : Math.sin(t * 6 * (0.3 + slow) * (1 + hot) + k), dir = cold ? (k % 2 ? 1 : -1) : Math.sin(t * spd + ph) > 0 ? 1 : -1;
    let hx2, hy2, tx2, ty2, mx, my;
    if (vert) { hx2 = x; hy2 = y - len; tx2 = x; ty2 = y; mx = x + Math.sin(t * 4 + k) * 0.5; my = y - len / 2; }
    else { hx2 = x + dir * len / 2; tx2 = x - dir * len / 2; hy2 = ty2 = y; mx = x; my = y - bend * (0.5 + sz * 0.6); }
    add(col + (th > 0.9 ? 'B' : 'S'), [tx2, ty2, mx, my, hx2, hy2]); heads.push(hx2, hy2, isDark);
  }
  const LCOL = { w: ['#ece0bd', '#fdf7e2'], w2: ['#b4a684', null], c: ['#b9b4a4', '#d6d1c2'], cd: ['#8f8a7c', null], d: ['#2a2018', '#5e4c38'] };
  for (const key in bk) { const cc = LCOL[key.slice(0, -1)], big = key.endsWith('B'), arr = bk[key];
    if (key[0] !== 'd') { g.strokeStyle = 'rgba(40,28,18,.55)'; g.lineWidth = big ? 1.5 : 1; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); } g.stroke(); }
    g.strokeStyle = cc[0]; g.lineWidth = big ? 1.15 : 0.7; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); } g.stroke();
    if (big && cc[1]) { g.strokeStyle = cc[1]; g.lineWidth = 0.35; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1] - 0.25); g.quadraticCurveTo(a[2], a[3] - 0.3, a[4], a[5] - 0.25); } g.stroke(); }
    if (big) { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 0.18; g.beginPath(); for (const a of arr) for (let s = 0.25; s < 0.9; s += 0.2) { const u = 1 - s, px = u * u * a[0] + 2 * u * s * a[2] + s * s * a[4], py = u * u * a[1] + 2 * u * s * a[3] + s * s * a[5]; g.moveTo(px, py - 0.5); g.lineTo(px, py + 0.5); } g.stroke(); } } // 節
  g.fillStyle = '#1c130d'; g.beginPath(); for (let i = 0; i < heads.length; i += 3) { g.moveTo(heads[i] + 0.35, heads[i + 1]); g.arc(heads[i], heads[i + 1], 0.32, 0, 7); } g.fill(); // 頭（黒い口）
  g.restore();
  // ---- あふれ：縁を越えて外壁を垂れ、床に汁だまり ----
  if (over > 0) {
    g.fillStyle = cT; g.beginPath(); g.moveTo(X0 - 3.5, Y0 - 2.5); for (let x = X0 - 3.5; x <= X1 + 3.5; x += 2) g.lineTo(x, Y0 - 3 - (H(Math.round(x) + 1410) < over ? 0.8 : 0.3)); g.lineTo(X1 + 3.5, Y0 - 2.5); g.closePath(); g.fill();
    const dn = 6 + over * 40; g.strokeStyle = '#5a4630'; g.lineCap = 'round';
    for (const [x0, d] of [[X0 - 3.5, 1], [X1 + 3.5, 0.6]]) for (let k = 0; k < 3; k++) { const L = Math.min(98 - Y0 + 3, dn * d * (1 - k * 0.25)); g.lineWidth = 1.1 - k * 0.25; g.beginPath(); g.moveTo(x0 + (k - 1) * 0.8, Y0 - 3); g.lineTo(x0 + (k - 1) * 0.8, Y0 - 3 + L); g.stroke(); }
    g.fillStyle = lnRad(g, X0 - 6 - over * 6, 98.8, 10 + over * 14, [[0, 'rgba(70,58,34,.95)'], [0.7, 'rgba(50,42,24,.8)'], [1, 'rgba(40,34,20,0)']]); g.beginPath(); g.ellipse(X0 - 6 - over * 6, 98.8, 10 + over * 14, 1.6, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,190,150,.4)'; g.beginPath(); g.ellipse(X0 - 9, 98.4, 2, 0.3, 0, 0, 7); g.fill(); // てかり
    const dy = (t * 1.3) % 1; g.fillStyle = '#6a5434'; g.beginPath(); g.ellipse(X0 - 3.5, Y0 - 3 + dn + dy * Math.max(0, 98 - Y0 - dn), 0.45, 0.7, 0, 0, 7); g.fill(); // しずく
  }
  // ---- 坂を這い上がる前蛹（寒いと止まる） ----
  const nUp = !S.bsf || cold ? 0 : ready ? 2 + Math.round(ripe * 7) : lv > 30 ? 1 : 0;
  if (nUp) { g.strokeStyle = '#231a12'; g.lineWidth = 1.1; g.beginPath(); const hs = [];
    for (let k = 0; k < nUp; k++) { const ph = (H(k + 500) + t * 0.03 * (0.5 + act)) % 1, x = X1 + ph * 21, y = Yb - 6.4 - ph * 39.5 - 0.9, w = Math.sin(t * 5 + k) * 0.25; g.moveTo(x - 1.6, y + 2.9); g.quadraticCurveTo(x + w, y - 0.2, x + 1.6, y - 2.9); hs.push(x + 1.6, y - 2.9); } g.stroke();
    g.fillStyle = '#0c0806'; g.beginPath(); for (let i = 0; i < hs.length; i += 2) { g.moveTo(hs[i] + 0.4, hs[i + 1]); g.arc(hs[i], hs[i + 1], 0.38, 0, 7); } g.fill(); }
  // ---- 受けのバケツの中：集められる分（種の100gを超えた分）だけ黒い前蛹がたまる。集めた直後は空 ----
  const inB = S.bsf ? Math.min(52, Math.round(Math.max(0, lv - KEEP) / 8)) : 0;
  if (inB) { g.strokeStyle = '#2a2018'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < inB; k++) { const row = Math.floor(k / 4), x = 177 + (k % 4) * 2.6 + (row % 2) * 1, y = 93.5 - row * 1.05 + (H(k + 1700) > 0.5 ? 0.3 : 0), a = (H(k + 1710) - 0.5) * 0.8; g.moveTo(x - 1.1 * Math.cos(a), y - 1.1 * Math.sin(a)); g.lineTo(x + 1.1 * Math.cos(a), y + 1.1 * Math.sin(a)); } g.stroke();
    g.strokeStyle = 'rgba(110,90,64,.6)'; g.lineWidth = 0.3; g.beginPath(); for (let k = 0; k < inB; k++) { const row = Math.floor(k / 4), x = 177 + (k % 4) * 2.6 + (row % 2) * 1, y = 93.5 - row * 1.05 - 0.3; g.moveTo(x - 0.6, y); g.lineTo(x + 0.6, y); } g.stroke(); }
  if (ready && !cold) { const k = Math.floor(t * 2) % 6; g.strokeStyle = '#4a3a2a'; g.lineWidth = 0.8; g.beginPath(); const y = 93 - Math.floor(inB / 4) * 1.05 - 0.8; g.moveTo(177.5 + k * 1.5, y); g.lineTo(179.5 + k * 1.5, y - 0.3); g.stroke(); } // 縁でもぞもぞ
  // ---- 湯気：盛んに食べていると箱の上がほんのり揺らぐ ----
  if (!cold && act > 0.3 && nL > 75 && food > 30) { g.lineWidth = 0.6; for (let k = 0; k < 6; k++) { const ph = (H(k + 600) + t * 0.15) % 1, x = pileX - 18 + k * 7; g.strokeStyle = `rgba(225,225,215,${(0.18 * (1 - ph)).toFixed(3)})`; g.beginPath(); g.moveTo(x, Y0 - 2 - ph * 12); g.bezierCurveTo(x + 1.5, Y0 - 4 - ph * 12, x - 1.5, Y0 - 6 - ph * 12, x + Math.sin(t + k), Y0 - 8 - ph * 12); g.stroke(); } }
  // 陽炎：暑すぎ
  if (hot > 0) { g.fillStyle = lnRad(g, 86, Y0 - 3, 46, [[0, `rgba(255,160,90,${(0.16 * hot).toFixed(3)})`], [1, 'rgba(255,160,90,0)']]); g.fillRect(0, 0, 192, Y0 - 3); // 箱の上の熱気
    g.lineWidth = 0.3; for (let k = 0; k < 9; k++) { const x0 = X0 + 8 + k * 14 + Math.sin(t * 0.7 + k) * 2; g.strokeStyle = `rgba(255,200,150,${(0.15 * hot).toFixed(3)})`; g.beginPath();
      for (let j = 0; j <= 12; j++) { const y = Y0 - 3 - j * 2, x = x0 + Math.sin(j * 0.9 - t * 6 + k) * (0.4 + j * 0.06); j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } } // 陽炎：立ちのぼる揺らぎ
  // 臭気：ゆらぐ黄緑の筋と小バエ
  if (sour > 0.15) {
    g.lineWidth = 0.55; for (let k = 0; k < 3; k++) { const ph = (t * 0.25 + k / 3) % 1, x0 = pileX - 18 + k * 18; g.strokeStyle = `rgba(180,190,90,${(0.55 * Math.min(1, sour + 0.3) * (1 - ph)).toFixed(3)})`; g.beginPath(); for (let j = 0; j <= 10; j++) { const y = top - 3 - ph * 16 - j * 0.9, x = x0 + Math.sin(j * 0.9 + t * 2 + k) * 2; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    if (!cold) for (let k = 0; k < Math.round(sour * 12); k++) { const a = t * (2 + H(k + 1800) * 3) + k, x = pileX + (H(k + 1810) - 0.5) * 60 + Math.cos(a) * 6, y = top - 4 - H(k + 1820) * 14 + Math.sin(a * 1.7) * 3, fl = Math.sin(a * 19) * 0.5;
      g.fillStyle = 'rgba(190,205,215,.6)'; g.beginPath(); g.ellipse(x - 0.4, y - 0.6, 0.7, 0.3 + fl * 0.2, -0.5, 0, 7); g.ellipse(x + 0.4, y - 0.6, 0.7, 0.3 - fl * 0.2, 0.5, 0, 7); g.fill(); g.fillStyle = '#060606'; g.beginPath(); g.ellipse(x, y, 0.7, 0.45, 0, 0, 7); g.fill(); }
  }
  // 寒い：縁に霜、箱の中が青白い
  if (cold) {
    g.fillStyle = 'rgba(120,160,200,.12)'; g.fillRect(X0, Y0, X1 - X0, Yb - Y0);
    const fr = T < 8 ? 1 : 0.5; g.fillStyle = 'rgba(207,226,238,.85)'; g.beginPath();
    for (let x = X0 - 3; x < X1 + 3; x += 0.8) if (H(Math.round(x * 2) + 1900) < 0.55 * fr) { const r = 0.25 + H(Math.round(x * 2) + 1920) * 0.35; g.moveTo(x + r, Y0 - 3.2); g.arc(x, Y0 - 3.2, r, 0, 7); }
    for (let y = Y0; y < Yb; y += 1.5) if (H(y + 1950) < 0.4 * fr) { g.moveTo(X0 - 2.4, y); g.arc(X0 - 2.7, y, 0.3, 0, 7); g.moveTo(X1 + 3, y + 0.7); g.arc(X1 + 2.7, y + 0.7, 0.3, 0, 7); } g.fill();
  }
  // ザバっ：左上のバケツが傾き、泥の筋が落ちて跳ねる
  if (pour) {
    const tilt = Math.min(1, pt / 0.4) * (pt < 3 ? 1 : Math.max(0, 1 - (pt - 3)));
    g.save(); g.translate(43 + tilt * 6, 15 - tilt * 2); g.rotate(tilt * 0.9);
    g.fillStyle = lnLin(g, -9, 0, 9, 0, [[0, '#4b545a'], [0.3, '#9aa5ab'], [1, '#3f474c']]); g.beginPath(); g.moveTo(-9, -7); g.lineTo(9, -7); g.lineTo(8, 7); g.lineTo(-8, 7); g.closePath(); g.fill();
    g.fillStyle = '#4e3520'; g.beginPath(); g.ellipse(0, -6.6, 8.6, 1.2, 0, 0, 7); g.fill(); g.restore();
    if (pt > 0.35 && pt < 2.6) { const sx = pileX - 6, sy = surf(sx); g.strokeStyle = '#4e3520'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(59.5, 16.5); g.quadraticCurveTo(sx, 18, sx, 24); for (let y = 24; y < sy; y += 2) g.lineTo(sx + Math.sin(y * 0.3 + t * 12) * 0.8, y); g.stroke();
      g.fillStyle = '#5c4330'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = H(k + 700) * Math.PI, r = ((t * 6 + H(k + 710)) % 1) * 12, x = sx + Math.cos(a) * r * (k % 2 ? 1 : -1), y = sy - Math.sin(a) * r * 0.8; g.moveTo(x + 0.5, y); g.arc(x, y, 0.5, 0, 7); } g.fill(); }
  }
  if (!S.bsf) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, 192, 108); }
  const st = cold ? '寒くて止まっている' : hot > 0.2 ? '暑くて這い出している' : food < 30 ? '餌が無い' : sour > 0.4 ? '食べきれず臭う' : '食べている';
  return S.bsf ? `ミズアブ　${Math.round(lv)}g・約${(Math.round(lv * 6 / 10) * 10).toLocaleString()}匹・${st}${justCol > 0 ? '・集めたばかり' : ready ? '・集め時' : ''}` : 'ミズアブ（本編）';
}
