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
// 分離層：左に魚タンクの端 → 管 → 分離層（円筒＋円すいの断面）→ 管 → 右にバイオチップ槽の端。底のバルブの下に排泥バケツ、壁に計器2つ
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
  // 出口の管：右上からバイオチップ槽へ（栽培槽はその先）
  l2PipeH(b, 116, 160, 26, 2); l2PipeV(b, 160, 26, 44, 2); l2Elbow(b, 160, 26, 2);
  // 右：バイオチップ槽の端（青い200Lドラムの断面。水とチップ）
  l2Shadow(b, 176, 97, 24);
  b.fillStyle = lnLin(b, 0, 40, 0, 96, [[0, '#2c4a5a'], [1, '#0f1e28']]); b.fillRect(155, 40, 45, 56);
  b.fillStyle = lnLin(b, 150, 0, 155, 0, [[0, '#5e95d4'], [0.35, '#2f6bb0'], [1, '#16385f']]); b.fillRect(150, 34, 5, 64);
  b.fillStyle = lnLin(b, 0, 96, 0, 100, [[0, '#16385f'], [1, '#0b1f36']]); b.fillRect(150, 96, 50, 3);
  for (const ry of [56, 80]) { b.fillStyle = lnLin(b, 0, ry - 1.6, 0, ry + 1.6, [[0, '#4a86c8'], [0.5, '#2a5f9c'], [1, '#123158']]); b.beginPath(); b.roundRect(148.5, ry - 1.6, 2.4, 3.2, 1); b.fill(); }
  b.fillStyle = '#1c2024'; b.fillRect(148, 32, 52, 2.4);
  b.fillStyle = 'rgba(120,170,185,.35)'; b.fillRect(155, 40, 45, 0.6); // 水面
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
  // ---- 溢れ：満杯で、ヘドロの雲が上がって右上の出口からバイオチップ槽へ ----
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
    // 管の先からバイオチップ槽へ落ちる水
    g.strokeStyle = over ? 'rgba(110,80,45,.85)' : 'rgba(180,228,235,.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(160, 44); g.lineTo(160.2, 44); g.moveTo(160, 37); g.quadraticCurveTo(160.4 + Math.sin(t * 9) * 0.15, 38.6, 160.2, 40); g.stroke();
    g.strokeStyle = 'rgba(200,235,240,.4)'; g.lineWidth = 0.3; g.beginPath(); const sp2 = (t * 2) % 1; g.ellipse(160.2, 40.2, 1 + sp2 * 2, 0.4 + sp2 * 0.4, 0, Math.PI, 0); g.stroke();
  }
  // バイオチップ：エアで回る白い車輪。溢れたヘドロは水を濁らせる
  if (over) { g.fillStyle = 'rgba(80,58,34,.35)'; g.fillRect(155, 40.6, 45, 55.4); }
  for (let q = 0; q < 34; q++) { const sp = 0.03 + 0.03 * l2H(q + 940), ph = (l2H(q + 950) + t * sp) % 1, x = 158 + l2H(q + 960) * 39 + Math.sin(t * 0.8 + q) * 2, y = 43 + ((q % 2 ? ph : 1 - ph)) * 50;
    g.strokeStyle = over ? '#8a7a5c' : '#d8e2dc'; g.lineWidth = 0.5; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.moveTo(x - 1.2, y); g.lineTo(x + 1.2, y); g.moveTo(x, y - 1.2); g.lineTo(x, y + 1.2); g.stroke(); }
  g.fillStyle = 'rgba(210,235,240,.55)'; for (let q = 0; q < 10; q++) { const ph = (l2H(q + 980) + t * 0.35) % 1; g.beginPath(); g.arc(172 + l2H(q + 990) * 22 + Math.sin(t * 3 + q) * 0.6, 94 - ph * 53, 0.35 + ph * 0.3, 0, 7); g.fill(); }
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
// コンポスト（ミズアブの箱）：30Lほどの黒い樹脂の箱の断面（自分で這い出す型）。2026-12-11 描き直し
// 下から：すのこ（穴あきの底板）の下に汁だまり（左の蛇口から瓶へ抜く）→ 糞砂（フラス＝フンと食べかすの黒い砂。ふるって畑の肥料に）
//        → その上に入れたばかりの餌（ヘドロと野菜くず。まだ食べていない分）。幼虫は餌と糞砂の境目あたりで食べる
// 幼虫は育つと白→クリーム→灰色がかった茶、食べ終えると黒い前蛹になって、右の坂（約35°）を上り、壁の穴から管を落ちて受けのバケツへ
// 右半分はふた（通気の網つき）。左は餌を入れる口
// 読める状態：餌の量（餌の層の厚み）・糞砂の厚み・臭う（汁が浮く・白カビ・小バエ・壁を這い上がって逃げる）・汁だまり・あふれ
//            幼虫の数と大きさ・集め時（坂を上る前蛹・バケツ）・集めた直後・寒い・暑すぎ・ザバっと注ぐ
// =====================================================================
const L2B = { X0: 26, X1: 138, Y0: 50, Yp: 83, Yb: 87, RX0: 100, LID: 94 }; // 箱の内側・すのこ・底・坂の下端・ふたの左端
function l2BsfBg(b) {
  const { X0, X1, Y0, Yp, Yb } = L2B;
  l2Room(b, 98);
  l2Shadow(b, 82, 99, 62); l2Shadow(b, 164, 99, 13); l2Shadow(b, 17, 99, 7);
  // 台：コンクリートブロック2つ（蛇口の下に瓶を置くため、箱を浮かせる）
  for (const x of [32, 112]) { b.fillStyle = lnLin(b, 0, Yb + 2.5, 0, 98, [[0, '#6d6a66'], [1, '#4a4744']]); b.fillRect(x, Yb + 2.5, 18, 98 - Yb - 2.5);
    b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(x + 3, Yb + 4.5, 4.5, 98 - Yb - 7); b.fillRect(x + 10.5, Yb + 4.5, 4.5, 98 - Yb - 7); b.fillStyle = 'rgba(255,255,255,.08)'; b.fillRect(x, Yb + 2.5, 18, 0.4); }
  // 箱：黒い樹脂（断面）。壁の厚み・上の縁のつば
  b.fillStyle = lnLin(b, 0, Y0 - 3, 0, Yb + 3, [[0, '#3c4347'], [0.08, '#262b2e'], [1, '#1a1e20']]); b.beginPath(); b.roundRect(X0 - 2.5, Y0 - 2, X1 - X0 + 5, Yb - Y0 + 4.5, 1.2); b.fill();
  b.fillStyle = '#2f3539'; b.fillRect(X0 - 4, Y0 - 3, X1 - X0 + 8, 1.6); b.fillStyle = 'rgba(255,255,255,.14)'; b.fillRect(X0 - 4, Y0 - 3, X1 - X0 + 8, 0.4);
  // 内側の奥の壁
  b.fillStyle = lnLin(b, 0, Y0, 0, Yb, [[0, '#2a2622'], [0.5, '#1d1a17'], [1, '#121010']]); b.fillRect(X0, Y0 - 1.4, X1 - X0, Yb - Y0 + 1.4);
  b.fillStyle = lnLin(b, X0, 0, X0 + 10, 0, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); b.fillRect(X0, Y0, 10, Yb - Y0); b.fillStyle = lnLin(b, X1, 0, X1 - 10, 0, [[0, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]); b.fillRect(X1 - 10, Y0, 10, Yb - Y0);
  b.strokeStyle = 'rgba(255,255,255,.05)'; b.lineWidth = 0.3; b.beginPath(); for (let x = X0 + 14; x < X1; x += 14) { b.moveTo(x, Y0); b.lineTo(x, Yp); } b.stroke(); // 奥の壁のうね
  // 通気の穴（壁の上の方に一列）
  b.fillStyle = '#0b0d0e'; b.beginPath(); for (let x = X0 + 6; x < X1 - 4; x += 5) { b.moveTo(x + 0.55, Y0 + 2.2); b.arc(x, Y0 + 2.2, 0.55, 0, 7); } b.fill();
  // 汁だまり（すのこの下）の奥と、左の蛇口
  b.fillStyle = '#0d0b09'; b.fillRect(X0, Yp, X1 - X0, Yb - Yp);
  b.fillStyle = lnLin(b, 0, Yp + 1, 0, Yp + 3.4, [[0, '#9aa5ab'], [0.5, '#5c666c'], [1, '#2f363a']]); b.fillRect(X0 - 9, Yp + 1.2, 7, 2); // 蛇口の管
  b.fillStyle = '#3f474c'; b.fillRect(X0 - 9.2, Yp + 2.8, 2.2, 2.2); b.fillStyle = '#b24a3a'; b.fillRect(X0 - 7.6, Yp - 0.9, 3.2, 1.3); b.fillRect(X0 - 6.5, Yp - 0.4, 1, 1.8); // 口と赤い取っ手
  // 受けの瓶（汁を抜く）
  b.fillStyle = 'rgba(200,215,220,.10)'; b.beginPath(); b.roundRect(11, 89, 12, 9, 1); b.fill();
  b.strokeStyle = 'rgba(210,225,230,.45)'; b.lineWidth = 0.45; b.beginPath(); b.roundRect(11, 89, 12, 9, 1); b.stroke(); b.fillStyle = 'rgba(210,225,230,.35)'; b.fillRect(10.6, 88.6, 12.8, 0.8);
  // 出口の管（壁の穴から外へ下る）と受けのバケツ
  b.strokeStyle = lnLin(b, 0, Y0 + 3, 0, 70, [[0, '#7c868c'], [1, '#4b545a']]); b.lineWidth = 3.6; b.lineCap = 'round'; b.beginPath(); b.moveTo(X1 + 1, Y0 + 5); b.lineTo(160, 66); b.stroke();
  b.strokeStyle = '#151a1c'; b.lineWidth = 2.2; b.beginPath(); b.moveTo(X1 + 1, Y0 + 5); b.lineTo(160, 66); b.stroke(); b.lineCap = 'butt';
  b.fillStyle = lnLin(b, 153, 0, 175, 0, [[0, '#4b545a'], [0.3, '#9aa5ab'], [0.6, '#6f7a80'], [1, '#3f474c']]); b.beginPath(); b.moveTo(152, 68); b.lineTo(176, 68); b.lineTo(174.6, 98); b.lineTo(153.4, 98); b.closePath(); b.fill();
  b.fillStyle = '#1c2124'; b.beginPath(); b.moveTo(153.6, 69.4); b.lineTo(174.4, 69.4); b.lineTo(173.2, 96.6); b.lineTo(154.8, 96.6); b.closePath(); b.fill();
  b.strokeStyle = '#b6bfc4'; b.lineWidth = 0.5; b.beginPath(); b.moveTo(151.8, 68.2); b.lineTo(176.2, 68.2); b.stroke();
}
function l2Bsf(g, t, dt, sc) {
  const X = L2.bf, b = S.bsf || { food: 0, larvae: 0, act: 0 }, H = l2H, { X0, X1, Y0, Yp, Yb, RX0, LID } = L2B;
  const food = b.food || 0, lv = b.larvae || 0, act = b.act || 0;
  const KEEP = S.bsf && typeof bsfKeep === 'function' ? bsfKeep(S) : typeof BSF_KEEP === 'number' ? BSF_KEEP : 100;
  const CAP = typeof BSF_CAP === 'number' ? BSF_CAP : 8000, EAT = typeof BSF_EAT === 'number' ? BSF_EAT : 2.5;
  const frass = b.frass != null ? b.frass : Math.min(2000, 400 + food * 0.1);
  if (X.lastFood != null && food > X.lastFood + 15) X.pour = { t0: t, amt: Math.min(1, (food - X.lastFood) / 600) }; X.lastFood = food;
  if (X.lastLarvae != null && lv < X.lastLarvae - 20) X.col = t; X.lastLarvae = lv;
  const pour = X.pour && t - X.pour.t0 < 4 ? X.pour : null, pt = pour ? t - pour.t0 : 9;
  const justCol = t - X.col < 12 ? 1 - (t - X.col) / 12 : 0;
  const T = S.bsf && typeof outdoorT === 'function' ? outdoorT(S) : 25;
  const cold = S.bsf && act <= 0, hot = S.bsf && !cold ? Math.max(0, Math.min(1, (T - 34) / 5)) : 0, slow = cold ? 0 : act;
  // 何日ぶんの餌が積もっているか（今の幼虫の食べる速さで）。3日を超えると食べきれずに腐りはじめる
  const days = food / Math.max(40, EAT * Math.max(0.15, act) * Math.max(10, lv));
  const sour = S.bsf ? Math.max(0, Math.min(1, (days - 3) / 6)) * Math.min(1, food / 600) + (cold && food > 300 ? Math.min(0.5, food / 3000) : 0) : 0;
  const tot = food + frass, spill = S.bsf && b.spillT != null && S.t - b.spillT < 24;
  const over = S.bsf ? Math.max(spill ? 0.35 : 0, Math.min(1, (tot - CAP) / 3000)) : 0;
  const wet = S.bsf ? Math.min(1, sour * 0.9 + Math.min(0.5, (b.inAvg || 0) / 800) + over * 0.5) : 0; // 汁の多さ（ヘドロが多い・腐る・あふれる）
  const ripe = lv > KEEP ? Math.min(1, (lv - KEEP) / 300) : 0, ready = typeof bsfReady === 'function' && S.bsf ? bsfReady(S) : false;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(l2Bg(`bsf2|${L2.cv.width}|${L2.cv.height}`, sc, l2BsfBg), 0, 0); g.restore();
  const W = X1 - X0, Hin = Yp - Y0;
  // ---- 汁だまり（すのこの下）：汁が多いと水位が上がり、すのこを越えて糞砂の底が水を吸って黒くなる ----
  const lq = S.bsf ? Math.min(Yb - Yp, 0.6 + wet * 3.2) : 0, sog = Math.max(0, wet - 0.75) * 4 * 3; // すのこより上に浸かる厚み
  g.fillStyle = lnLin(g, 0, Yb - lq, 0, Yb, [[0, '#4a3a1e'], [1, '#22190c']]); g.fillRect(X0, Yb - lq, W, lq);
  g.fillStyle = 'rgba(210,190,130,.35)'; g.fillRect(X0, Yb - lq, W, 0.3);
  // ---- 糞砂（フラス）：黒っぽいコーヒーかすのような砂。量の分だけ厚い ----
  const fH = Math.max(1.2, Math.min(Hin - 2, frass / CAP * Hin)), Yf = x => Yp - fH + Math.sin(x * 0.21) * 0.35 + Math.sin(x * 0.57 + 1) * 0.25;
  const dry = S.bsf && food < 60 ? 1 - food / 60 : 0;
  g.save(); g.beginPath(); g.rect(X0, Y0 - 8, W, Yp - Y0 + 8); g.clip();
  g.fillStyle = lnLin(g, 0, Yp - fH, 0, Yp, [[0, dry > 0 ? zenMix('#3a2c20', '#5e4e3e', dry) : '#3a2c20'], [0.25, '#2c2119'], [1, '#1b140f']]);
  g.beginPath(); g.moveTo(X0, Yp); for (let x = X0; x <= X1; x += 2) g.lineTo(x, Yf(x)); g.lineTo(X1, Yp); g.closePath(); g.fill();
  if (sog > 0) { g.fillStyle = lnLin(g, 0, Yp - sog, 0, Yp, [[0, 'rgba(20,16,8,0)'], [0.4, 'rgba(25,20,10,.7)'], [1, 'rgba(30,24,12,.9)']]); g.fillRect(X0, Yp - Math.min(fH, sog), W, Math.min(fH, sog)); } // 水浸し
  g.fillStyle = 'rgba(120,100,80,.30)'; g.beginPath(); for (let i = 0; i < 160; i++) { const x = X0 + H(i + 2000) * W, y = Yp - H(i + 2100) * (fH - 0.4); if (y < Yf(x) + 0.3) continue; g.moveTo(x + 0.3, y); g.arc(x, y, 0.22 + H(i + 2150) * 0.2, 0, 7); } g.fill(); // 粒
  g.fillStyle = 'rgba(8,5,3,.5)'; g.beginPath(); for (let i = 0; i < 110; i++) { const x = X0 + H(i + 2200) * W, y = Yp - H(i + 2300) * (fH - 0.4); if (y < Yf(x) + 0.3) continue; g.moveTo(x + 0.35, y); g.ellipse(x, y, 0.4, 0.25, 0, 0, 7); } g.fill();
  if (frass > 200) { g.strokeStyle = 'rgba(60,46,34,.6)'; g.lineWidth = 0.4; g.beginPath(); for (let i = 0; i < 6; i++) { const x = X0 + 6 + H(i + 2400) * (W - 12), y = Yp - 0.6 - H(i + 2410) * (fH - 1.5); g.moveTo(x, y); g.lineTo(x + 1.6, y - 0.5); } g.stroke(); } // 抜け殻（前蛹が脱いだ皮）
  if (dry > 0) { g.strokeStyle = l2A('#120c08', 0.9 * dry); g.lineWidth = 0.35; g.beginPath(); for (let i = 0; i < 14; i++) { const x = X0 + 4 + H(i + 1300) * (W - 8), L = 1.2 + H(i + 1310) * 2.5; g.moveTo(x, Yf(x)); g.lineTo(x + 0.6, Yf(x) + L * 0.5); g.lineTo(x + 0.1, Yf(x) + L); } g.stroke(); } // 乾いたひび
  // ---- 餌の層：入れたばかりでまだ食べていない分。量（面積）で、口の下（左寄り）に山、多いと全体に広がる ----
  const pileX = 58, SA = X.surf, area = food / CAP * W * Hin + (pour ? Math.min(1, pt / 1.2) * pour.amt * 60 : 0);
  const room = x => Yf(x) - (Y0 - 1 - over * 3), wd = 14 + Math.min(1, area / 500) * 26;
  let amp = area / (wd * 1.772), flat = 0; const ampMax = Math.max(1, (Yp - fH - Y0) * 0.7);
  if (amp > ampMax) { flat = (area - ampMax * wd * 1.772) / W; amp = ampMax; }
  for (let x = 0; x < 192; x++) { const xx = Math.max(X0, Math.min(X1, x)); let h = food < 15 && !pour ? 0 : flat + amp * Math.exp(-Math.pow((xx - pileX) / wd, 2)) + (amp > 2 ? Math.sin(xx * 0.9) * 0.3 : 0);
    h = Math.min(room(xx), h); if (justCol > 0) h = Math.max(0, h - justCol * 3 * Math.exp(-Math.pow((xx - 112) / 8, 2))); SA[x] = Yf(xx) - Math.max(0, h); }
  const surf = x => { const i = Math.max(0, Math.min(190, Math.floor(x))), f = Math.max(0, Math.min(1, x - i)); return SA[i] * (1 - f) + SA[i + 1] * f; };
  const hasFood = food >= 15 || !!pour;
  // 新しい餌：オリーブがかった湿った茶色（ヘドロ）に野菜くず。糞砂よりはっきり明るい。腐ると灰緑に黒ずむ
  const cT = sour > 0.5 ? '#5a5634' : sour > 0.2 ? '#6a5a38' : hot > 0.3 ? '#8a6a42' : '#7a6440', cA = sour > 0.5 ? '#3a3420' : '#5a4930';
  if (hasFood) {
    g.fillStyle = lnLin(g, 0, Y0, 0, Yp, [[0, cT], [0.6, zenMix(cT, cA, 0.6)], [1, cA]]); g.beginPath(); g.moveTo(X0, Yf(X0)); for (let x = X0; x <= X1; x++) g.lineTo(x, SA[x]); for (let x = X1; x >= X0; x -= 2) g.lineTo(x, Yf(x) + 0.2); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(25,18,12,.7)'; g.lineWidth = 0.35; g.beginPath(); let on = false; for (let x = X0; x <= X1; x++) { const th = Yf(x) - SA[x]; if (th > 0.4) { on ? g.lineTo(x, Yf(x)) : g.moveTo(x, Yf(x)); on = true; } else on = false; } g.stroke(); // 餌と糞砂の境目
    g.strokeStyle = l2A(zenMix(cT, '#d8c090', sour > 0.3 ? 0.5 : 0.3), sour > 0.3 ? 0.9 : 0.6); g.lineWidth = 0.4; g.beginPath(); on = false; for (let x = X0; x <= X1; x++) { if (Yf(x) - SA[x] > 0.3) { on ? g.lineTo(x, SA[x]) : g.moveTo(x, SA[x]); on = true; } else on = false; } g.stroke(); // 表面（臭うと汁でてかる）
    const nS = Math.round(10 + Math.min(1, area / 1500) * 70); // 野菜くず・トマトの皮・ヘドロの塊
    for (let k = 0; k < nS; k++) { const x = X0 + 2 + H(k + 900) * (W - 4), s0 = surf(x), th = Yf(x) - s0; if (th < 0.8) continue;
      const y = s0 + 0.4 + H(k + 950) * Math.min(th - 0.6, 5), rt = H(k + 960) < sour;
      g.fillStyle = rt ? (k % 2 ? '#2a2a1c' : '#4a4128') : k % 3 ? (k % 4 ? '#6f8a3a' : '#8fae4a') : k % 2 ? '#c98a3a' : '#b4532c';
      g.beginPath(); g.ellipse(x, y, 0.9 + (k % 3 === 0 ? 0.5 : 0), k % 4 ? 0.4 : 0.6, H(k + 970) * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(40,30,18,.35)'; g.beginPath(); for (let i = 0; i < 60; i++) { const x = X0 + 1 + H(i + 2500) * (W - 2), s0 = surf(x), th = Yf(x) - s0; if (th < 1.2) continue; const y = s0 + 0.5 + H(i + 2600) * (th - 1); g.moveTo(x + 0.5, y); g.ellipse(x, y, 0.6, 0.3, 0, 0, 7); } g.fill();
    if (sour > 0.15) { g.fillStyle = 'rgba(232,230,215,.9)'; g.beginPath(); for (let k = 0; k < Math.round(sour * 80); k++) { const x = X0 + 2 + H(k + 1500) * (W - 4); if (Yf(x) - surf(x) < 0.8) continue; const y = surf(x) - 0.2, r = 0.3 + H(k + 1510) * 0.45; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); } // 白カビ
  }
  // 汁が浮く：食べきれずに腐ると、表面のくぼみに茶色い汁がたまる
  if (wet > 0.55 && hasFood) { const pw = (wet - 0.55) * 2.2; g.fillStyle = 'rgba(58,46,22,.92)'; g.strokeStyle = 'rgba(220,205,150,.5)'; g.lineWidth = 0.3;
    for (const cx of [X0 + 8, pileX + wd * 1.4, X1 - 12]) { if (cx > X1 - 4) continue; const y = surf(cx) + 0.2, w = 3 + pw * 7; g.beginPath(); g.ellipse(cx, y, w, 0.6 + pw * 0.4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - w * 0.6, y - 0.3); g.lineTo(cx + w * 0.2, y - 0.3); g.stroke(); } }
  // ---- 幼虫：重さ1gで約0.5匹ぶん描く（最大280匹）。若い白・育ったクリーム・大きい灰茶・黒い前蛹 ----
  const nL = S.bsf ? Math.min(280, Math.round(10 + lv * 0.5)) : 0, pull = !hasFood ? 0 : slow * Math.min(1, 0.4 + food / 300);
  const pDark = ready ? 0.04 + ripe * 0.16 : ripe * 0.03, pYoung = Math.min(0.75, 0.32 - ripe * 0.15 + justCol * 0.4), pBig = 0.12 + ripe * 0.35 - justCol * 0.1;
  const bk = {}, add = (key, f) => (bk[key] || (bk[key] = [])).push(f), heads = [], esc = sour > 0.45 && !cold ? (sour - 0.45) * 0.12 : 0;
  for (let k = 0; k < nL; k++) {
    const r = H(k + 60), st = r < pDark ? 3 : r < pDark + pYoung ? 0 : r < pDark + pYoung + pBig ? 2 : 1; // 0若い 1中 2大 3前蛹
    const len = [1.6, 2.8, 4.0, 4.2][st] + (H(k + 50) - 0.5) * 0.6, big = st >= 2;
    const spd = (0.6 + H(k + 20)) * (0.2 + slow) * (1 + hot) * (st === 3 ? 0.5 : 1), ph = H(k + 30) * 6.28;
    let x, y, vert = false;
    if (cold) { const a = H(k + 70) * 6.28, rr = Math.sqrt(H(k + 80)) * (5 + Math.min(10, lv / 40)); x = Math.max(X0 + 2, Math.min(X1 - 2, pileX + Math.cos(a) * rr * 1.5)); y = Math.min(Yp - 1, Math.max(surf(x) + 1.5, Yf(x) - 1 + Math.sin(a) * rr * 0.35)); } // 寒いと固まって動かない
    else if ((hot > 0 && H(k + 90) < hot * 0.08) || (esc > 0 && H(k + 91) < esc)) { vert = true; const side = H(k + 95) < 0.6, p2 = (H(k + 96) * 0.8 + t * 0.03 * (0.5 + H(k + 98))) % 1; x = side ? X0 + 0.8 + H(k + 97) * 2 : RX0 - 6 - H(k + 97) * 2; y = surf(x) - p2 * (surf(x) - Y0 - 1) - 1; } // 暑い・腐ると壁を這い上がる
    else if (st === 3 && H(k + 92) < 0.5) { const p2 = H(k + 93); x = X0 + 4 + p2 * (RX0 - X0 - 4) + Math.sin(t * spd + ph) * 2; y = surf(x) + 0.3; } // 前蛹は餌を離れて表面をうろつく（出口をさがす）
    else { const hx = X0 + 2 + H(k + 10) * (W - 6), wander = !hasFood ? Math.sin(t * spd * 0.25 + ph) * 10 * slow : 0;
      const a0 = hx + wander + (pileX + (H(k + 70) - 0.5) * (wd * 2.4 + flat * 6) - hx) * pull * (0.5 + 0.5 * H(k + 80));
      x = Math.max(X0 + 2.5, Math.min(X1 - 2.5, a0 + Math.sin(t * spd + ph) * (1.2 + 1.8 * slow)));
      const s = surf(x), into = H(k + 40), fd = Yf(x) - s; // 餌の層と、糞砂の上の方（3升）で食べる
      y = Math.min(Yp - 1, s + 0.6 + into * into * (fd + 3) * (1 - hot * 0.9) + Math.sin(t * spd * 1.7 + ph) * slow * 0.8); }
    const deep = !vert && y - surf(x) > 3.5;
    const col = (st === 3 ? 'd' : cold ? 'c' : ['y', 'm', 'b'][st]) + (deep ? '2' : '');
    const bend = cold ? 0.6 : Math.sin(t * 6 * (0.3 + slow) * (1 + hot) + k), dir = cold ? (k % 2 ? 1 : -1) : Math.sin(t * spd + ph) > 0 ? 1 : -1;
    let hx2, hy2, tx2, ty2, mx, my;
    if (vert) { hx2 = x; hy2 = y - len; tx2 = x; ty2 = y; mx = x + Math.sin(t * 4 + k) * 0.5; my = y - len / 2; }
    else { hx2 = x + dir * len / 2; tx2 = x - dir * len / 2; hy2 = ty2 = y; mx = x; my = y - bend * (0.4 + len * 0.12); }
    add(col + (big ? 'B' : 'S'), [tx2, ty2, mx, my, hx2, hy2]); if (!deep) heads.push(hx2, hy2);
  }
  const LCOL = { y: ['#f4eedc', null], m: ['#e6d6ae', '#fbf3da'], b: ['#b8a47e', '#d8c8a2'], c: ['#b9b4a4', '#d6d1c2'], d: ['#2a2018', '#6a5440'],
    y2: ['rgba(200,190,160,.3)', null], m2: ['rgba(190,172,130,.3)', null], b2: ['rgba(160,140,105,.35)', null], c2: ['rgba(143,138,124,.5)', null], d2: ['#1e1712', null] }; // 2＝餌や糞砂にもぐっている（断面越しに薄く見える）
  for (const key in bk) { const cc = LCOL[key.slice(0, -1)], big = key.endsWith('B'), arr = bk[key], dk = key[0] === 'd';
    if (!dk && !key.slice(0, -1).endsWith('2')) { g.strokeStyle = 'rgba(30,20,12,.5)'; g.lineWidth = big ? 1.5 : key[0] === 'y' ? 0.85 : 1.1; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); } g.stroke(); }
    g.strokeStyle = cc[0]; g.lineWidth = big ? 1.15 : key[0] === 'y' ? 0.5 : 0.78; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[2], a[3], a[4], a[5]); } g.stroke();
    if (cc[1]) { g.strokeStyle = cc[1]; g.lineWidth = 0.3; g.beginPath(); for (const a of arr) { g.moveTo(a[0], a[1] - 0.25); g.quadraticCurveTo(a[2], a[3] - 0.3, a[4], a[5] - 0.25); } g.stroke(); }
    if (big) { g.strokeStyle = dk ? 'rgba(0,0,0,.4)' : 'rgba(0,0,0,.2)'; g.lineWidth = 0.18; g.beginPath(); for (const a of arr) for (let s = 0.25; s < 0.9; s += 0.18) { const u = 1 - s, px = u * u * a[0] + 2 * u * s * a[2] + s * s * a[4], py = u * u * a[1] + 2 * u * s * a[3] + s * s * a[5]; g.moveTo(px, py - 0.5); g.lineTo(px, py + 0.5); } g.stroke(); } } // 節
  g.fillStyle = '#1c130d'; g.beginPath(); for (let i = 0; i < heads.length; i += 2) { g.moveTo(heads[i] + 0.3, heads[i + 1]); g.arc(heads[i], heads[i + 1], 0.28, 0, 7); } g.fill(); // 頭（黒い口）
  g.restore();
  // ---- すのこ（穴あきの底板）：糞砂の下、汁だけ下へ落とす ----
  g.fillStyle = '#3a4146'; g.fillRect(X0, Yp - 0.2, W, 0.9); g.fillStyle = '#0d0b09'; for (let x = X0 + 2; x < X1 - 1; x += 3) g.fillRect(x, Yp - 0.2, 1, 0.9);
  if (wet > 0.25 && !cold) { const dy = (t * 0.9 + 0.3) % 1; g.fillStyle = 'rgba(90,70,36,.9)'; for (const x0 of [44, 77, 119]) { g.beginPath(); g.ellipse(x0, Yp + 0.8 + dy * (Yb - lq - Yp - 0.8), 0.3, 0.45, 0, 0, 7); g.fill(); } } // すのこから汁がしたたる
  // ---- 坂（右の壁ぞい、約35°）：表面より上に出ている所だけ見える。筋が付いていて、前蛹が上れる ----
  const rx = u => RX0 + u * (X1 - RX0), ry = u => Yp - u * (Yp - Y0 - 5), rTop = Y0 + 5;
  g.strokeStyle = lnLin(g, RX0, 0, X1, 0, [[0, '#4a5258'], [1, '#6c767c']]); g.lineWidth = 1.3; g.beginPath(); let u0 = 0; while (u0 < 1 && ry(u0) > surf(rx(u0)) - 0.4) u0 += 0.02; g.moveTo(rx(u0), ry(u0)); g.lineTo(X1, rTop); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.25; g.beginPath(); for (let u = u0 + 0.04; u < 1; u += 0.06) { g.moveTo(rx(u) - 0.3, ry(u) - 0.7); g.lineTo(rx(u) + 0.3, ry(u) + 0.6); } g.stroke(); // 坂の筋
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(rx(u0), ry(u0) - 0.6); g.lineTo(X1, rTop - 0.6); g.stroke();
  g.fillStyle = '#0b0d0e'; g.fillRect(X1 - 0.4, rTop - 2.6, 3, 2.6); // 壁の穴（出口）
  // 坂を上る前蛹（寒いと止まる）。管を通ってバケツへ落ちる
  const nUp = !S.bsf || cold ? 0 : ready ? 2 + Math.round(ripe * 6) : lv > 60 ? 1 : 0;
  if (nUp) { g.strokeStyle = '#231a12'; g.lineWidth = 1.1; g.beginPath(); const hs = [];
    for (let k = 0; k < nUp; k++) { const ph = (H(k + 500) + t * 0.025 * (0.5 + act)) % 1, u = u0 + ph * (1 - u0), x = rx(u), y = ry(u) - 0.9, w = Math.sin(t * 5 + k) * 0.25, c = 0.82, s = 0.57;
      g.moveTo(x - 2 * c, y + 2 * s); g.quadraticCurveTo(x + w, y - 0.3, x + 2 * c, y - 2 * s); hs.push(x + 2 * c, y - 2 * s); } g.stroke();
    g.fillStyle = '#0c0806'; g.beginPath(); for (let i = 0; i < hs.length; i += 2) { g.moveTo(hs[i] + 0.35, hs[i + 1]); g.arc(hs[i], hs[i + 1], 0.35, 0, 7); } g.fill();
    if (ready) { const ph = (t * 0.25) % 1; if (ph < 0.6) { const q = ph / 0.6, x = X1 + 2 + q * (158 - X1 - 2), y = rTop + 1 + q * (65 - rTop - 1) + q * q * 3; g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(x, y, 1.6, 0.6, 0.55, 0, 7); g.fill(); } } } // 管の中を滑り落ちる
  // ---- ふた（右半分。通気の網つき）。左は餌を入れる口 ----
  g.fillStyle = lnLin(g, 0, Y0 - 5, 0, Y0 - 3, [[0, '#4a5357'], [1, '#262c2f']]); g.fillRect(LID, Y0 - 4.6, X1 + 4 - LID, 1.8);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(LID, Y0 - 4.6, X1 + 4 - LID, 0.35);
  g.fillStyle = '#121618'; g.fillRect(LID + 12, Y0 - 4.3, 18, 1.2); g.strokeStyle = 'rgba(170,180,185,.5)'; g.lineWidth = 0.15; g.beginPath(); for (let x = LID + 12.5; x < LID + 30; x += 0.8) { g.moveTo(x, Y0 - 4.3); g.lineTo(x, Y0 - 3.1); } g.stroke(); // 網
  // ---- 受けのバケツの中：集められる分（種を残した残り）だけ黒い前蛹がたまる。集めた直後は空 ----
  const inB = S.bsf ? Math.min(60, Math.round(Math.max(0, lv - KEEP) / 8)) : 0;
  if (inB) { g.strokeStyle = '#2a2018'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < inB; k++) { const row = Math.floor(k / 6), x = 157 + (k % 6) * 2.7 + (row % 2) * 1, y = 95.5 - row * 1.05 + (H(k + 1700) > 0.5 ? 0.3 : 0), a = (H(k + 1710) - 0.5) * 0.8; g.moveTo(x - 1.1 * Math.cos(a), y - 1.1 * Math.sin(a)); g.lineTo(x + 1.1 * Math.cos(a), y + 1.1 * Math.sin(a)); } g.stroke();
    g.strokeStyle = 'rgba(110,90,64,.6)'; g.lineWidth = 0.3; g.beginPath(); for (let k = 0; k < inB; k++) { const row = Math.floor(k / 6), x = 157 + (k % 6) * 2.7 + (row % 2) * 1, y = 95.5 - row * 1.05 - 0.3; g.moveTo(x - 0.6, y); g.lineTo(x + 0.6, y); } g.stroke();
    if (ready && !cold) { const k = Math.floor(t * 2) % 7; g.strokeStyle = '#4a3a2a'; g.lineWidth = 0.8; g.beginPath(); const y = 95 - Math.floor(inB / 6) * 1.05 - 0.8; g.moveTo(157 + k * 2, y); g.lineTo(159 + k * 2, y - 0.3); g.stroke(); } } // 縁でもぞもぞ
  // ---- 糞砂の袋：ふるって取り出した糞砂（肥料）を袋に詰めて、売りに出すまで3日ほど箱の下に置いておく ----
  if (S.bsf && b.siftT != null && S.t - b.siftT < 72) { const x = 92, y = 98;
    g.fillStyle = lnLin(g, x - 8, 0, x + 8, 0, [[0, '#7a6a4c'], [0.4, '#a8946c'], [1, '#6a5a40']]); g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x - 8.5, y - 4, x - 6, y - 7.5); g.lineTo(x + 6, y - 7.5); g.quadraticCurveTo(x + 8.5, y - 4, x + 7, y); g.closePath(); g.fill();
    g.fillStyle = '#5a4a34'; g.fillRect(x - 6.2, y - 8.4, 12.4, 1.2); g.strokeStyle = 'rgba(40,30,20,.5)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(x - 4, y - 5.5); g.lineTo(x + 4, y - 5.5); g.moveTo(x - 3, y - 4.2); g.lineTo(x + 3, y - 4.2); g.stroke(); // 口の折り返しと字の代わりの線
    g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(x - 9.5, y - 0.4, 2.2, 0.5, 0, 0, 7); g.fill(); } // こぼれた糞砂
  // ---- 瓶の汁（蛇口から抜いた分）。汁が多いと蛇口から垂れる ----
  if (S.bsf) { const jl = Math.min(7.5, 0.8 + wet * 6.5); g.fillStyle = 'rgba(80,58,24,.85)'; g.fillRect(11.6, 97.6 - jl, 10.8, jl); g.fillStyle = 'rgba(220,190,120,.35)'; g.fillRect(11.6, 97.6 - jl, 10.8, 0.3);
    if (wet > 0.4) { const dy = (t * 1.4) % 1; g.fillStyle = '#5a4220'; g.beginPath(); g.ellipse(X0 - 8.1, Yp + 5 + dy * (97.6 - jl - Yp - 5), 0.35, 0.55, 0, 0, 7); g.fill(); } }
  // ---- あふれ：縁を越えて左の外壁を垂れ、床に汁だまり ----
  if (over > 0) {
    g.fillStyle = cT; g.beginPath(); g.moveTo(X0 - 4.2, Y0 - 3); for (let x = X0 - 4.2; x <= LID; x += 2) g.lineTo(x, Y0 - 3.2 - (H(Math.round(x) + 1410) < over ? 1 : 0.4) - over * 2 * Math.exp(-Math.pow((x - pileX) / 18, 2))); g.lineTo(LID, Y0 - 3); g.closePath(); g.fill();
    const dn = 6 + over * 38; g.strokeStyle = '#5a4630'; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { const L = Math.min(98 - Y0 + 3, dn * (1 - k * 0.25)); g.lineWidth = 1.1 - k * 0.25; g.beginPath(); g.moveTo(X0 - 4 + (k - 1) * 0.8, Y0 - 3); g.lineTo(X0 - 4 + (k - 1) * 0.8, Y0 - 3 + L); g.stroke(); } g.lineCap = 'butt';
    g.fillStyle = lnRad(g, X0 + 2, 98.8, 10 + over * 14, [[0, 'rgba(70,58,34,.95)'], [0.7, 'rgba(50,42,24,.8)'], [1, 'rgba(40,34,20,0)']]); g.beginPath(); g.ellipse(X0 + 2, 98.8, 10 + over * 14, 1.5, 0, 0, 7); g.fill();
    const dy = (t * 1.3) % 1; g.fillStyle = '#6a5434'; g.beginPath(); g.ellipse(X0 - 4, Y0 - 3 + dn + dy * Math.max(0, 98 - Y0 - dn), 0.45, 0.7, 0, 0, 7); g.fill(); // しずく
  }
  const top = Math.min(...[pileX - 20, pileX, pileX + 20].map(surf)) - 1;
  // ---- 湯気：盛んに食べていると箱の上がほんのり揺らぐ（幼虫の群れは熱を出す） ----
  if (!cold && act > 0.3 && nL > 70 && hasFood) { g.lineWidth = 0.6; for (let k = 0; k < 5; k++) { const ph = (H(k + 600) + t * 0.15) % 1, x = pileX - 16 + k * 8; g.strokeStyle = `rgba(225,225,215,${(0.16 * (1 - ph)).toFixed(3)})`; g.beginPath(); g.moveTo(x, Y0 - 4 - ph * 12); g.bezierCurveTo(x + 1.5, Y0 - 6 - ph * 12, x - 1.5, Y0 - 8 - ph * 12, x + Math.sin(t + k), Y0 - 10 - ph * 12); g.stroke(); } }
  if (hot > 0) { g.fillStyle = lnRad(g, 82, Y0 - 3, 46, [[0, `rgba(255,160,90,${(0.16 * hot).toFixed(3)})`], [1, 'rgba(255,160,90,0)']]); g.fillRect(0, 0, 192, Y0 - 3);
    g.lineWidth = 0.3; for (let k = 0; k < 8; k++) { const x0 = X0 + 8 + k * 14 + Math.sin(t * 0.7 + k) * 2; g.strokeStyle = `rgba(255,200,150,${(0.15 * hot).toFixed(3)})`; g.beginPath();
      for (let j = 0; j <= 12; j++) { const y = Y0 - 5 - j * 2, x = x0 + Math.sin(j * 0.9 - t * 6 + k) * (0.4 + j * 0.06); j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } } // 陽炎
  // 臭気：すっぱい腐敗臭の筋と、寄ってくる小バエ（ミズアブではない別のハエ）
  if (sour > 0.15) {
    g.lineWidth = 0.55; for (let k = 0; k < 3; k++) { const ph = (t * 0.25 + k / 3) % 1, x0 = pileX - 18 + k * 16; g.strokeStyle = `rgba(180,190,90,${(0.5 * Math.min(1, sour + 0.3) * (1 - ph)).toFixed(3)})`; g.beginPath(); for (let j = 0; j <= 10; j++) { const y = Math.min(Y0 - 4, top) - 2 - ph * 16 - j * 0.9, x = x0 + Math.sin(j * 0.9 + t * 2 + k) * 2; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    if (!cold) for (let k = 0; k < Math.round(sour * 12); k++) { const a = t * (2 + H(k + 1800) * 3) + k, x = pileX + (H(k + 1810) - 0.5) * 56 + Math.cos(a) * 6, y = Math.min(Y0 - 4, top) - 3 - H(k + 1820) * 14 + Math.sin(a * 1.7) * 3, fl = Math.sin(a * 19) * 0.5;
      g.fillStyle = 'rgba(190,205,215,.6)'; g.beginPath(); g.ellipse(x - 0.4, y - 0.5, 0.6, 0.25 + fl * 0.2, -0.5, 0, 7); g.ellipse(x + 0.4, y - 0.5, 0.6, 0.25 - fl * 0.2, 0.5, 0, 7); g.fill(); g.fillStyle = '#060606'; g.beginPath(); g.ellipse(x, y, 0.55, 0.38, 0, 0, 7); g.fill(); }
  }
  // 寒い：縁に霜、箱の中が青白い
  if (cold) {
    g.fillStyle = 'rgba(120,160,200,.12)'; g.fillRect(X0, Y0, W, Yb - Y0);
    const fr = T < 8 ? 1 : 0.5; g.fillStyle = 'rgba(207,226,238,.85)'; g.beginPath();
    for (let x = X0 - 4; x < X1 + 4; x += 0.8) if (H(Math.round(x * 2) + 1900) < 0.55 * fr) { const r = 0.25 + H(Math.round(x * 2) + 1920) * 0.35; const yy = x > LID ? Y0 - 4.8 : Y0 - 3.2; g.moveTo(x + r, yy); g.arc(x, yy, r, 0, 7); }
    for (let y = Y0; y < Yb; y += 1.5) if (H(y + 1950) < 0.4 * fr) { g.moveTo(X0 - 2.2, y); g.arc(X0 - 2.5, y, 0.3, 0, 7); g.moveTo(X1 + 2.8, y + 0.7); g.arc(X1 + 2.5, y + 0.7, 0.3, 0, 7); } g.fill();
  }
  // ザバっ：左上のバケツが傾き、泥の筋が口から落ちて跳ねる
  if (pour) {
    const tilt = Math.min(1, pt / 0.4) * (pt < 3 ? 1 : Math.max(0, 1 - (pt - 3)));
    g.save(); g.translate(40 + tilt * 6, 15 - tilt * 2); g.rotate(tilt * 0.9);
    g.fillStyle = lnLin(g, -9, 0, 9, 0, [[0, '#4b545a'], [0.3, '#9aa5ab'], [1, '#3f474c']]); g.beginPath(); g.moveTo(-9, -7); g.lineTo(9, -7); g.lineTo(8, 7); g.lineTo(-8, 7); g.closePath(); g.fill();
    g.fillStyle = '#5a4930'; g.beginPath(); g.ellipse(0, -6.6, 8.6, 1.2, 0, 0, 7); g.fill(); g.restore();
    if (pt > 0.35 && pt < 2.6) { const sx = pileX - 4, sy = surf(sx); g.strokeStyle = '#5a4930'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(56.5, 16.5); g.quadraticCurveTo(sx, 18, sx, 24); for (let y = 24; y < sy; y += 2) g.lineTo(sx + Math.sin(y * 0.3 + t * 12) * 0.8, y); g.stroke();
      g.fillStyle = '#6a5636'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = H(k + 700) * Math.PI, r = ((t * 6 + H(k + 710)) % 1) * 12, x = sx + Math.cos(a) * r * (k % 2 ? 1 : -1), y = sy - Math.sin(a) * r * 0.8; g.moveTo(x + 0.5, y); g.arc(x, y, 0.5, 0, 7); } g.fill(); }
  }
  if (!S.bsf) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, 192, 108); }
  const st = cold ? '寒くて止まっている' : hot > 0.2 ? '暑くて這い出している' : over > 0 ? '餌が多すぎてあふれた' : !hasFood ? '餌が無い' : sour > 0.4 ? '食べきれず臭う' : '食べている';
  const fs = frass > (typeof BSF_FRASS_SIFT === 'number' ? BSF_FRASS_SIFT : 2000) * 0.8 ? '・糞砂がたまってきた' : '';
  return S.bsf ? `ミズアブ　${Math.round(lv)}g・約${(Math.round(lv * 6 / 10) * 10).toLocaleString()}匹・${st}${justCol > 0 ? '・集めたばかり' : ready ? '・集め時' : ''}${fs}` : 'ミズアブ（本編）';
}
