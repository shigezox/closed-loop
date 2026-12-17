// ===== 水中カメラ — タンクに沈めたカメラの映像を線画で（2026-12-11 試し） =====
// ドット絵の魚タンク（ibc）で水の中をタップすると、ロボが水中カメラの映像を見せる。映像をタップするとドット絵へ戻る。
// ドット絵＝目で見た断面、線画＝カメラの映像。切り替わるときは映像が粗いモザイクから鮮明になる（つながる途中のように）。
// 魚・餌・泡・フン・底の山は、昔の線画版の水槽から移したもの。見た目だけで、計算には触らない。セーブもしない。
const LN = { cv: null, g: null, W: 400, H: 225, last: 0, lt: 0, on0: 0, st: new WeakMap(), pel: [], poops: [], puffs: [], rip: [], spl: [], lastFood: null, lastFoodS: null, gc: new WeakMap(), ms: 0, n: 0, sm: null };
const IBCV = { ti: 0 }; // どのタンクを見ているか（robot.js が入れる）。昔はドット絵の ibc.js にあった
const LN_PIPE = 372;
// 大きさの物差し：水深（約85cm）が画面の水の高さ（約196画素）に入る＝1cm≈2.3画素。魚の絵は口から尾の先まで体長の1.32倍あるので、その分を割り戻す
// 体長は体重から（ティラピア 3g≈5.6cm、100g≈18cm、500g≈31cm、800g≈36cm）。2026-12-11：前の3.2画素は尾の分を数えておらず大きすぎた
const LN_PXCM = 2.3 / 1.32; // 吸い込み管のx（右の壁ぎわ）
function lnShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'ucam'; }
function lnEnsure() {
  if (LN.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;touch-action:pan-y;border-radius:6px';
  vis.insertBefore(c, vis.querySelector('.osd')); LN.cv = c; LN.g = c.getContext('2d');
}
CARD_CAMS.push({ id: 'ucam', name: '水中カメラ', px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === 'ucam'), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; lnEnsure(); const c = LN.cv; if (!c) return;
  const on = lnShown(), was = !c.hidden; c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * LN.H / LN.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * LN.W / LN.H); }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1); // 線画はなめらかなので1.5倍で十分（画素を減らして軽く）
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px'; LN.vig = null;
  if (!was) { LN.on0 = performance.now(); LN.lt = 0; }
}; }
// ドット絵からカメラへ：水の中をタップ。カメラからドット絵へ：どこでもタップ（ロボの「全景へ戻る」より先に受け取る）
window.addEventListener('click', e => {
  if (typeof S !== 'object' || !S || !CARDS.on || typeof ROBOT !== 'object' || !isMain(S)) return;
  const vis = document.getElementById('cd-vis'); if (!vis || !vis.contains(e.target)) return; if (e.target.closest && e.target.closest('#lb-prev,#lb-next')) return; // 送りボタンは戻らない
  if (ROBOT.peek === 'ucam') { e.stopPropagation(); e.preventDefault(); if (typeof rbPeekEnd === 'function') rbPeekEnd(); else cardsCamTo('zen'); return; }
}, true);
// 本編の魚タンクは線画だけ（2026-12-11 繁田さん）：ドット絵の断面へ行くところを、水中カメラへ振り替える
{ const _c = cardsCamTo; cardsCamTo = function (id) { if (id === 'ibc' && typeof S === 'object' && S && isMain(S) && typeof ROBOT === 'object') { ROBOT.peek = 'ucam'; id = 'ucam'; } return _c(id); }; }

// ---- ミズアブの幼虫（2026-12-11）：集めた幼虫は餌の在庫に混ざる。その割合だけ、水槽に白いうねうねが入る ----
{ const _c = bsfCollect; bsfCollect = function (S2) { const b0 = S2.stats.bsfFeed || 0, r = _c(S2); const d = (S2.stats.bsfFeed || 0) - b0; if (d > 0) S2.inv.feedBsf = (S2.inv.feedBsf || 0) + d; return r; }; }
{ const _t = takeFeed; takeFeed = function (S2, g) { const inv = S2.inv.feed, fb = Math.min(inv, S2.inv.feedBsf || 0), fr = inv > 0 ? fb / inv : 0; const r = _t(S2, g);
  if (fr > 0) { S2.inv.feedBsf = Math.max(0, fb - g * fr); S2.bsfDrop = (S2.t - (S2.bsfDropT ?? -99) < 2 ? (S2.bsfDrop || 0) : 0) + g * fr; S2.bsfDropT = S2.t; } return r; }; }
// ---- 線画の部品 ----
function lnShape(g, p) { const n = p.length; g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); }
// グラデーションは魚の体を1とした座標で作るので、大きさが違っても使い回せる（毎コマ作らない＝軽い）
function lnGrad(g, key, mk) { let m = LN.gc.get(g); if (!m) LN.gc.set(g, m = new Map()); let v = m.get(key); if (!v) { v = mk(); m.set(key, v); } return v; }
function lnLin(g, x0, y0, x1, y1, st) { const gr = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of st) gr.addColorStop(o, c); return gr; }
function lnRad(g, x, y, r, st) { const gr = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of st) gr.addColorStop(o, c); return gr; }
const LN_SP = { // 色（ティラピアは昔の線画版のまま。ほかは同じ形で色だけ替える）
  tilapia: { top: '#2c3f5c', mid: '#7d99b4', bel: '#e8eef2', fin: 'rgba(62,84,108,.8)', iris: '#c9a13a', bars: 1, iri: 1 },
  trout: { top: '#4e5a49', mid: '#9aa58e', bel: '#e3e4da', fin: 'rgba(102,112,95,.8)', iris: '#d8c690', band: 'rgba(213,138,134,.45)' },
  catfish: { top: '#30291f', mid: '#4a4036', bel: '#9a8c76', fin: 'rgba(59,51,42,.85)', iris: '#8a7a50', barbel: 1 },
  goldfish: { top: '#a8501c', mid: '#e07a2c', bel: '#f6c08a', fin: 'rgba(255,110,40,.62)', iris: '#e6c25a' },
};
const LN_TAIL = [[-0.44, -0.11], [-0.62, -0.27], [-0.78, -0.25], [-0.82, -0.05], [-0.82, 0.07], [-0.78, 0.25], [-0.62, 0.27], [-0.44, 0.11]];
const LN_TAIL_A = [[-0.54, -0.17], [-0.66, -0.25], [-0.8, -0.31], [-0.86, -0.2], [-0.875, 0], [-0.86, 0.2], [-0.8, 0.31], [-0.66, 0.25], [-0.54, 0.17]]; // 成魚：大きく、縁はほぼまっすぐ（2026-12-11 実物の写真と見比べ）
const LN_BODY_A = [[0.47, -0.012], [0.445, -0.07], [0.405, -0.14], [0.355, -0.205], [0.29, -0.262], [0.22, -0.305], [0.14, -0.335], [0.07, -0.345], [-0.1, -0.318], [-0.3, -0.258], [-0.46, -0.19], [-0.54, -0.15], [-0.565, -0.13], [-0.565, 0.12], [-0.5, 0.15], [-0.36, 0.21], [-0.2, 0.265], [-0.06, 0.3], [0.08, 0.298], [0.2, 0.258], [0.32, 0.18], [0.42, 0.1], [0.48, 0.055], [0.5, 0.03], [0.495, 0.01]]; // 2026-12-16 作者の指摘で作り直し：体高があってひし形に近い（背びれの付け根と腹びれのあたりが角）、背びれの付け根から口先へ弧を描いて下るおでこ、下あごが少し前に出た口
const LN_BODY = [[0.5, 0.03], [0.47, -0.06], [0.36, -0.2], [0.22, -0.31], [0.02, -0.37], [-0.2, -0.32], [-0.38, -0.2], [-0.46, -0.1], [-0.46, 0.1], [-0.36, 0.2], [-0.15, 0.3], [0.08, 0.33], [0.3, 0.24], [0.44, 0.12]];
// ティラピアの見た目（2026-12-11 調べものから）：稚魚＝半透明で縦じまがはっきり／幼魚＝背びれに黒点（ティラピアマーク）
// 成熟（30g〜）のオス：いちばん強い1匹は体が暗く、ひれの縁と喉が赤い（婚姻色）。ほかのオスは白っぽく縦じまが浮く（負けた色）
// 成熟したメス：茶色がかり、腹は銀白
function lnLook(f) { if (f.sp !== 'tilapia' || f.dead) return ''; if (f.w < 10) return 'F'; if (f.w < 30) return 'J'; return f.sex === 'm' ? (f === LN.domF ? 'D' : 'S') : 'W'; }
const LN_LOOK = { // 成魚はオリーブがかった灰緑（写真）
  F: { top: '#5d6b6c', mid: '#a9b5b0', bel: '#e8eeea', bar: 0.45 },
  J: { top: '#3a4a58', mid: '#8a9cab', bel: '#e6ecef', bar: 0.34 },
  D: { top: '#66707e', mid: '#c2b8c2', bel: '#3e3f4a', bar: 0.08, red: 1 }, // 2026-12-16 調べ直し：強いオスは明るい青みのピンク灰で、喉・腹・下のひれが暗い（前は逆に暗くしていた）
  S: { top: '#242c29', mid: '#4f5a55', bel: '#a9afa6', bar: 0.55, dark: 1 }, // 負けたオスは体も目も暗く、縦帯がくっきり
  W: { top: '#4a4535', mid: '#958c74', bel: '#ecebe2', bar: 0.22 }, // メスは茶色がかり腹は銀白、細い縦帯
};


// ---- ニジマス（2026-12-16 調べものから）----
// 形：細長い流線形（体高は全長の2割強）、尖った頭、目の下まで切れた口、小さな脂びれ（縁が黒い）、尾は若いうち浅い二又・成魚はほぼ角形
// 色：稚魚はわき腹に楕円の斑紋（パーマーク）8〜13個／若魚は斑紋が薄れて銀色、黒い小斑点が背・背びれ・尾びれに／成魚は背が青緑〜オリーブ・わき腹は銀・側線に沿ってピンク〜赤の帯・斑点は尾びれに多い
function lnTroutLook(f) { return f.w < 10 ? 'F' : f.w < 300 ? 'J' : 'A'; }
const LN_TR = { F: { top: '#6d7660', mid: '#b4baa8', bel: '#eceee6', parr: 0.42, band: 0, spot: 0.25 }, J: { top: '#55614f', mid: '#aab2a6', bel: '#eef0ea', parr: 0.12, band: 0.3, spot: 0.6 },
  A: { top: '#3f5249', mid: '#9ea9a2', bel: '#f0f0ea', parr: 0, band: 0.6, spot: 0.8 } };
function lnTrout(g, f, a, L, wp, sp01, mouth, lod, lit) {
  const lk = lnTroutLook(f), C = LN_TR[lk], dead = f.dead, weak = f.hp < 40, lw = px => px / L, adult = lk === 'A';
  const wag = dead ? 0 : Math.sin(wp) * (0.1 + 0.36 * sp01), flap = dead ? 0 : Math.sin(wp * 0.8) * 0.3;
  const env = s => Math.pow(Math.max(0, 0.3 - s) / 0.8, 1.7), bend = s => dead ? 0 : Math.sin(wp - (0.5 - s) * 2.4) * (0.03 + 0.1 * sp01) * env(s);
  const P = (s, yy) => [s, bend(s) + yy], hsh = i => { const v = Math.sin((f.id || 1) * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }, hsh2 = i => { const v = Math.sin((f.id || 1) * 39.346 + i * 11.135) * 24634.6345; return v - Math.floor(v); }; // ばらけた点（前は一列に並んだ）
  const top = dead ? '#b9aea2' : weak ? '#6a6f72' : C.top, midC = dead ? '#d6cbbf' : C.mid, bel = dead ? '#ebe2d6' : C.bel, fin = dead ? 'rgba(200,190,180,.7)' : 'rgba(150,152,128,.6)';
  // 尾びれ：若いうちは浅い二又、成魚はほぼ角形
  const tb = bend(-0.47), tw = wag * 0.3, tl = (yy, k) => tb + yy + tw * k + (dead ? 0 : Math.sin(wp - 2.2) * 0.04 * k), notch = adult ? -0.66 : -0.62;
  const tail = [[-0.46, tl(-0.045, 0)], [-0.58, tl(-0.12, 0.6)], [-0.7, tl(-0.2, 1)], [notch, tl(0, 0.8)], [-0.7, tl(0.2, 1)], [-0.58, tl(0.12, 0.6)], [-0.46, tl(0.045, 0)]];
  g.fillStyle = fin; g.beginPath(); tail.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill();
  if (lod > 0 && C.spot > 0) { g.save(); g.clip(); g.fillStyle = `rgba(20,22,22,${C.spot})`; g.beginPath(); for (let i = 0; i < 14; i++) { const q = [-0.5 - hsh(i + 40) * 0.2, tb + (hsh2(i + 40) - 0.5) * 0.34], r = 0.007; g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 7); } g.fill(); g.restore(); } // 尾びれの黒点（多い）
  if (lod > 0) {
    // 背びれ（中ほど）と、縁の黒い脂びれ
    const d0 = P(0.12, -0.12), d1 = P(0.06, -0.27 - 0.03 * (a.dorsal ?? 0.5)), d2 = P(-0.06, -0.2), d3 = P(-0.07, -0.11);
    g.fillStyle = fin; g.beginPath(); g.moveTo(d0[0], d0[1]); g.lineTo(d1[0], d1[1]); g.quadraticCurveTo(d2[0] + 0.03, d1[1] + 0.04, d2[0], d2[1]); g.lineTo(d3[0], d3[1]); g.closePath(); g.fill();
    if (C.spot > 0) { g.save(); g.clip(); g.fillStyle = `rgba(20,22,22,${C.spot})`; g.beginPath(); for (let i = 0; i < 6; i++) { const q = [0.08 - hsh(i + 60) * 0.14, -0.13 - hsh2(i + 60) * 0.12]; g.moveTo(q[0] + 0.007, q[1]); g.arc(q[0], q[1], 0.007, 0, 7); } g.fill(); g.restore(); }
    const p0 = P(-0.3, -0.075), p1 = P(-0.34, -0.12), p2 = P(-0.39, -0.06); g.fillStyle = 'rgba(130,135,115,.75)'; g.beginPath(); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(p1[0], p1[1] - 0.015, p2[0], p2[1]); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(15,15,15,.7)'; g.lineWidth = lw(0.8); g.beginPath(); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(p1[0], p1[1] - 0.015, p2[0], p2[1]); g.stroke();
    // しりびれ・腹びれ
    g.fillStyle = fin; g.beginPath(); const an = [P(-0.2, 0.085), P(-0.25, 0.17), P(-0.33, 0.15), P(-0.36, 0.06)]; lnShape(g, an); g.fill();
    g.save(); g.translate(-0.02, 0.11); g.rotate(0.6 + flap * 0.2); g.beginPath(); g.ellipse(-0.05, 0, 0.065, 0.022, 0, 0, 7); g.fill(); g.restore();
  }
  // 体：細長い流線形
  const body = [[0.5, 0.01], [0.48, -0.035], [0.4, -0.08], [0.27, -0.115], [0.12, -0.13], [-0.05, -0.12], [-0.22, -0.095], [-0.36, -0.065], [-0.46, -0.045], [-0.46, 0.045], [-0.36, 0.06], [-0.2, 0.09], [0, 0.115], [0.18, 0.11], [0.32, 0.085], [0.43, 0.05], [0.49, 0.03]].map(([s0, yy]) => P(s0, yy));
  const bq = Math.round(Math.max(-0.75, Math.min(0.75, a.bank || 0)) * 5) / 5;
  g.fillStyle = lod > 0 ? lnGrad(g, 'tb' + top + midC + bel + bq, () => lnLin(g, 0, -0.13, 0, 0.115, [[0, top], [Math.max(0.25, Math.min(0.7, 0.45 + bq * 0.3)), midC], [0.75, bel], [1, bel]])) : midC;
  lnShape(g, body); g.fill();
  if (!dead && lod > 0) {
    g.save(); lnShape(g, body); g.clip();
    if (C.parr > 0) { g.fillStyle = `rgba(55,60,70,${C.parr})`; g.beginPath(); for (let i = 0; i < 9; i++) { const q = P(0.28 - i * 0.085, -0.005); g.moveTo(q[0] + 0.022, q[1]); g.ellipse(q[0], q[1], 0.022, 0.04, 0, 0, 7); } g.fill(); } // パーマーク
    if (C.band > 0) { g.fillStyle = lnGrad(g, 'tband' + C.band, () => lnLin(g, 0, -0.05, 0, 0.04, [[0, 'rgba(215,110,130,0)'], [0.5, `rgba(220,105,125,${C.band})`], [1, 'rgba(215,110,130,0)']])); g.fillRect(-0.5, -0.05, 0.96, 0.09); } // 側線に沿ったピンクの帯
    if (C.spot > 0) { g.fillStyle = `rgba(20,22,22,${C.spot * 0.85})`; g.beginPath(); const n = adult ? 26 : 16; for (let i = 0; i < n; i++) { const q = P(0.36 - hsh(i) * 0.82, -0.115 + hsh2(i) * (adult ? 0.14 : 0.09)), r = 0.005 + (i % 3) * 0.002; g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 7); } g.fill(); } // 黒い小斑点（背側に多い）
    if (lod > 1) { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = lw(0.6); g.beginPath(); for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const q = P(0.26 - c * 0.055 - (r % 2) * 0.027, -0.07 + r * 0.045); g.moveTo(q[0] + 0.022 * Math.cos(Math.PI - 1.2), q[1] + 0.022 * Math.sin(Math.PI - 1.2)); g.arc(q[0], q[1], 0.022, Math.PI - 1.2, Math.PI + 1.2); } g.stroke(); } // 細かいうろこ
    g.strokeStyle = `rgba(255,255,255,${(0.22 + 0.25 * Math.min(1, lit)).toFixed(2)})`; g.lineWidth = lw(lod > 1 ? 1 : 0.7); g.beginPath(); for (let i = 0; i <= 9; i++) { const q = P(0.4 - i * 0.085, -0.095 + Math.pow((i - 3) / 6, 2) * 0.03); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); // 銀の照り
    g.restore();
  }
  // えらぶた・胸びれ・口・目
  if (lod > 0) { g.strokeStyle = 'rgba(30,30,30,.35)'; g.lineWidth = lw(0.9); g.beginPath(); g.moveTo(0.31, -0.08); g.quadraticCurveTo(0.27, 0.0, 0.32, 0.08); g.stroke(); }
  if (lod > 0) { g.save(); g.translate(0.28, 0.07); g.rotate(0.4 + flap * 0.35); g.fillStyle = fin; g.beginPath(); g.ellipse(-0.06, 0, 0.075, 0.022, 0, 0, 7); g.fill(); g.restore(); }
  g.strokeStyle = dead ? 'rgba(150,140,130,.7)' : 'rgba(40,40,40,.65)'; g.lineWidth = lw(0.9); g.beginPath(); g.moveTo(0.495, 0.018); g.lineTo(0.4, 0.035 + (mouth > 0 ? mouth * 0.02 : 0)); g.stroke(); // 目の下まで切れた口
  const er = lk === 'F' ? 0.032 : 0.025; g.fillStyle = '#c8b98a'; g.beginPath(); g.arc(0.42, -0.035, er, 0, 7); g.fill(); g.fillStyle = dead ? '#888' : '#0b0b0d'; g.beginPath(); g.arc(0.422, -0.035, er * 0.66, 0, 7); g.fill();
  if (!dead && lod > 0) { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(0.428, -0.042, er * 0.22, 0, 7); g.fill(); }
  if (S.ich && S.ich.on && !dead && lod > 0) { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 9; i++) { const q = P(-0.3 + i * 0.07, (i % 2 ? -1 : 1) * 0.05); g.moveTo(q[0] + 0.012, q[1]); g.arc(q[0], q[1], 0.012, 0, 7); } g.fill(); } // 白点病
}
// ---- ナマズ（チャネルキャットフィッシュに寄せた。2026-12-16 調べものから）----
// 形：鱗のない細長い円筒形の体（体高は全長の2割強）、小さめで少し平たい頭、上あごが出た下向きの口、ひげ8本（口の端の2本が最長・あご下4本は白っぽい・鼻2本）、
//     高く短い背びれ（棘1本）、小さな脂びれ、縁の丸い長いしりびれ、深く切れ込んだ二又の尾、棘のある胸びれ、まっすぐな側線
// 色：浮上したての稚魚は黒く無地／若い魚は背が淡い灰色〜オリーブ・わき腹は銀・小さな黒い斑点がはっきり散る／成魚は背がオリーブ褐色〜青灰で斑点が薄れる／大型は背が青黒く斑点なし。腹は白
function lnCatLook(f) { return f.w < 5 ? 'F' : f.w < 150 ? 'J' : f.w < 1000 ? 'A' : 'B'; }
const LN_CAT = { F: { top: '#1d2226', mid: '#2e353a', bel: '#59615f', spot: 0 }, J: { top: '#6b7268', mid: '#aab3b0', bel: '#eef0ea', spot: 0.85 },
  A: { top: '#4d5547', mid: '#8d9897', bel: '#e9ebe4', spot: 0.4 }, B: { top: '#26313f', mid: '#5f6f7c', bel: '#e4e6e0', spot: 0 } };
function lnCat(g, f, a, L, wp, sp01, mouth, lod, lit) {
  const lk = lnCatLook(f), C = LN_CAT[lk], dead = f.dead, weak = f.hp < 40, lw = px => px / L, fry = lk === 'F';
  const wag = dead ? 0 : Math.sin(wp) * (0.1 + 0.34 * sp01), flap = dead ? 0 : Math.sin(wp * 0.8) * 0.3;
  const env = s => Math.pow(Math.max(0, 0.3 - s) / 0.8, 1.6), bend = s => dead ? 0 : Math.sin(wp - (0.5 - s) * 2.6) * (0.035 + 0.11 * sp01) * env(s); // 体の後ろ半分を大きくくねらせる
  const P = (s, yy) => [s, bend(s) + yy];
  const top = dead ? '#b9aea2' : weak ? '#6a6f72' : C.top, midC = dead ? '#d6cbbf' : C.mid, bel = dead ? '#ebe2d6' : C.bel, fin = dead ? 'rgba(200,190,180,.7)' : fry ? 'rgba(40,44,46,.8)' : 'rgba(150,140,105,.62)', finEdge = 'rgba(20,22,24,.55)';
  if (fry) g.globalAlpha *= 0.9;
  // 尾びれ：深い二又（上下の葉が尖る）
  const tb = bend(-0.5), tw = wag * 0.3, tl = (yy, k) => tb + yy + tw * k + (dead ? 0 : Math.sin(wp - 2.2) * 0.04 * k);
  const tail = [[-0.47, tl(-0.04, 0)], [-0.56, tl(-0.09, 0.5)], [-0.7, tl(-0.19, 1)], [-0.65, tl(-0.09, 0.9)], [-0.58, tl(0, 0.7)], [-0.65, tl(0.09, 0.9)], [-0.69, tl(0.18, 1)], [-0.56, tl(0.085, 0.5)], [-0.47, tl(0.04, 0)]];
  g.fillStyle = fin; g.beginPath(); tail.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill();
  if (lod > 0) { g.strokeStyle = finEdge; g.lineWidth = lw(0.7); g.beginPath(); g.moveTo(tail[1][0], tail[1][1]); g.lineTo(tail[2][0], tail[2][1]); g.lineTo(tail[3][0], tail[3][1]); g.lineTo(tail[4][0], tail[4][1]); g.lineTo(tail[5][0], tail[5][1]); g.lineTo(tail[6][0], tail[6][1]); g.stroke(); } // ひれの縁の細い黒線
  if (lod > 0) {
    // しりびれ：長く、縁が丸い
    g.fillStyle = fin; g.beginPath(); const an = [P(-0.13, 0.085), P(-0.19, 0.13), P(-0.33, 0.13), P(-0.42, 0.09), P(-0.46, 0.045), P(-0.3, 0.065)]; lnShape(g, an); g.fill();
    // 背びれ：高く短い。前縁に硬い棘
    const d0 = P(0.24, -0.11), d1 = P(0.17, -0.3 - 0.03 * (a.dorsal ?? 0.5)), d2 = P(0.1, -0.19), d3 = P(0.08, -0.12);
    g.fillStyle = fin; g.beginPath(); g.moveTo(d0[0], d0[1]); g.lineTo(d1[0], d1[1]); g.quadraticCurveTo(d2[0] + 0.01, d1[1] + 0.06, d2[0], d2[1]); g.lineTo(d3[0], d3[1]); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,30,28,.75)'; g.lineWidth = lw(1.1); g.beginPath(); g.moveTo(d0[0], d0[1]); g.lineTo(d1[0], d1[1]); g.stroke();
    // 脂びれ：小さな肉のひれ
    g.fillStyle = 'rgba(120,115,95,.7)'; g.beginPath(); const p0 = P(-0.33, -0.065), p1 = P(-0.38, -0.12), p2 = P(-0.44, -0.048); g.moveTo(p0[0], p0[1]); g.quadraticCurveTo(p1[0], p1[1] - 0.02, p2[0], p2[1]); g.closePath(); g.fill();
  }
  // 体：鱗のない細長い円筒。頭は少し平たく、上あごが前に出る
  const body = [[0.5, 0.03], [0.49, -0.015], [0.45, -0.05], [0.36, -0.085], [0.24, -0.115], [0.12, -0.125], [0, -0.12], [-0.15, -0.1], [-0.3, -0.075], [-0.42, -0.05], [-0.49, -0.035], [-0.49, 0.035], [-0.42, 0.045], [-0.3, 0.065], [-0.12, 0.095], [0.05, 0.11], [0.22, 0.105], [0.36, 0.085], [0.45, 0.06]].map(([s0, yy]) => P(s0, yy));
  const bq = Math.round(Math.max(-0.75, Math.min(0.75, a.bank || 0)) * 5) / 5;
  g.fillStyle = lod > 0 ? lnGrad(g, 'cb' + top + midC + bel + bq, () => lnLin(g, 0, -0.13, 0, 0.11, [[0, top], [Math.max(0.25, Math.min(0.75, 0.5 + bq * 0.3)), midC], [0.8, bel], [1, bel]])) : midC;
  lnShape(g, body); g.fill();
  if (!dead && lod > 0) {
    g.save(); lnShape(g, body); g.clip();
    if (C.spot > 0) { g.fillStyle = `rgba(16,18,20,${C.spot})`; g.beginPath(); const n = lk === 'J' ? 22 : 12; for (let i = 0; i < n; i++) { const v1 = Math.sin((f.id || 1) * 12.9898 + i * 78.233) * 43758.5453, v2 = Math.sin((f.id || 1) * 39.346 + i * 11.135) * 24634.6345, h1 = v1 - Math.floor(v1), h2 = v2 - Math.floor(v2), q = P(0.32 - h1 * 0.78, -0.09 + h2 * 0.13), r = 0.008 + (i % 3) * 0.003; g.moveTo(q[0] + r, q[1]); g.arc(q[0], q[1], r, 0, 7); } g.fill(); } // 小さな丸い黒い斑点（若い魚ではっきり、大きくなると薄れる）
    if (lod > 1) { g.strokeStyle = 'rgba(235,235,225,.28)'; g.lineWidth = lw(0.7); g.beginPath(); for (let i = 0; i <= 10; i++) { const q = P(0.3 - i * 0.078, -0.012 + i * 0.002); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); } // まっすぐな側線
    g.strokeStyle = `rgba(255,255,255,${(0.2 + 0.25 * Math.min(1, lit)).toFixed(2)})`; g.lineWidth = lw(lod > 1 ? 1 : 0.7); g.beginPath(); for (let i = 0; i <= 9; i++) { const q = P(0.4 - i * 0.085, -0.085 + Math.pow((i - 3) / 6, 2) * 0.03); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); // ぬめった肌の照り
    if (lod > 1) { g.fillStyle = lnGrad(g, 'ctm', () => lnLin(g, 0, -0.13, 0, 0.11, [[0, 'rgba(255,255,255,.18)'], [0.35, 'rgba(255,255,255,0)'], [0.75, 'rgba(10,12,20,0)'], [1, 'rgba(10,12,20,.25)']])); g.fillRect(-0.55, -0.15, 1.1, 0.3); }
    g.restore();
  }
  // 胸びれ（硬い棘つき）と腹びれ
  if (lod > 0) {
    g.save(); g.translate(0.3, 0.075); g.rotate(0.35 + flap * 0.35); g.fillStyle = fin; g.beginPath(); g.moveTo(0, -0.012); g.quadraticCurveTo(-0.1, -0.02, -0.17, 0.02); g.quadraticCurveTo(-0.08, 0.045, 0, 0.018); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,30,28,.7)'; g.lineWidth = lw(0.9); g.beginPath(); g.moveTo(0, -0.012); g.quadraticCurveTo(-0.1, -0.02, -0.17, 0.02); g.stroke(); g.restore();
    g.save(); g.translate(0.0, 0.105); g.rotate(0.55 + flap * 0.2); g.fillStyle = fin; g.beginPath(); g.ellipse(-0.05, 0, 0.065, 0.02, 0, 0, 7); g.fill(); g.restore();
  }
  // 口（下向き・上あごが前）と、ひげ8本
  const m2 = mouth > 0 ? mouth : dead ? 0 : 0.15;
  g.fillStyle = dead ? '#cbbfb1' : '#2a2420'; g.beginPath(); g.ellipse(0.475, 0.048, 0.02, 0.007 + 0.016 * m2, 0.25, 0, 7); g.fill();
  if (lod > 0 || fry) {
    const sw = dead ? 0 : Math.sin(wp * 0.7) * 0.02, mx = fry ? 1.5 : lk === 'J' ? 1.15 : 1; // 稚魚は上あごのひげが頭より長い
    g.lineCap = 'round';
    g.strokeStyle = dead ? 'rgba(150,140,130,.7)' : 'rgba(30,28,26,.85)'; g.lineWidth = lw(1.1); g.beginPath();
    g.moveTo(0.45, 0.035); g.quadraticCurveTo(0.42 - 0.08 * mx, 0.02 + sw, 0.42 - 0.3 * mx, 0.13 + sw * 2); // 口の端のひげ（最長）
    g.moveTo(0.47, -0.02); g.quadraticCurveTo(0.49, -0.07, 0.44, -0.1 + sw); g.stroke(); // 鼻のひげ
    g.strokeStyle = dead ? 'rgba(200,190,180,.7)' : 'rgba(225,220,205,.85)'; g.lineWidth = lw(0.8); g.beginPath(); // あご下の4本（白っぽい）
    for (const [x0, l] of [[0.43, 0.1], [0.4, 0.12], [0.37, 0.1], [0.34, 0.08]]) { g.moveTo(x0, 0.085); g.quadraticCurveTo(x0 - 0.02, 0.085 + l * 0.6, x0 - 0.05 + sw, 0.085 + l); }
    g.stroke(); g.lineCap = 'butt';
  }
  // 目：小さめ、頭の前寄り・やや上
  const er = fry ? 0.03 : 0.02; g.fillStyle = '#8a7a50'; g.beginPath(); g.arc(0.39, -0.045, er, 0, 7); g.fill(); g.fillStyle = dead ? '#888' : '#0b0b0d'; g.beginPath(); g.arc(0.392, -0.045, er * 0.72, 0, 7); g.fill();
  if (!dead && lod > 0) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(0.396, -0.052, er * 0.22, 0, 7); g.fill(); }
  if (S.ich && S.ich.on && !dead && lod > 0) { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 9; i++) { const q = P(-0.3 + i * 0.07, (i % 2 ? -1 : 1) * 0.05); g.moveTo(q[0] + 0.012, q[1]); g.arc(q[0], q[1], 0.012, 0, 7); } g.fill(); } // 白点病
}
// 魚1匹（体長を1とした座標で描く）。lod: 0 遠い・小さい、1 ふつう、2 大きく写っている
function lnTila(g, f, a, L, wp, sp01, mouth, lod, lit) {
  if (f.sp === 'catfish') return lnCat(g, f, a, L, wp, sp01, mouth, lod, lit);
  if (f.sp === 'trout') return lnTrout(g, f, a, L, wp, sp01, mouth, lod, lit);
  const lk = LN_LOOK[lnLook(f)], C = lk ? Object.assign({}, LN_SP.tilapia, lk) : (LN_SP[f.sp] || LN_SP.tilapia), dead = f.dead, weak = f.hp < 40, male = !!(lk && lk.red), lw = px => px / L;
  if (lk === LN_LOOK.F) g.globalAlpha *= 0.82; // 稚魚はうっすら透ける
  // 体高（2026-12-11 本物と見比べ）：ナイルティラピアの体高は全長の4割ほど。前は5割を超えてディスカスのように丸かった
  const adult = !!lk && lk !== LN_LOOK.F && lk !== LN_LOOK.J, ys = f.sp === 'tilapia' ? (adult ? 0.9 : lk === LN_LOOK.J ? 0.8 : 0.78) : 0.86;
  const led = !dead && lit > 0 && typeof ledActive === 'function' && typeof S !== 'undefined' && S && ledActive(S);
  g.save(); g.scale(1, ys);
  const wag = dead ? 0 : Math.sin(wp) * (0.1 + 0.36 * sp01), flap = dead ? 0 : sp01 < 0.12 ? Math.sin((a.gill || 0) * 2.2) * 0.55 : Math.sin(wp * 0.8) * 0.3;
  const env = s => Math.pow(Math.max(0, 0.32 - s) / 0.82, 1.7), bend = s => dead ? 0 : Math.sin(wp - (0.5 - s) * 2.4) * (0.03 + 0.1 * sp01) * env(s);
  const P = (s, yy) => [s, bend(s) + yy];
  const finBase = dead ? 'rgba(200,190,180,.7)' : adult ? (male ? 'rgba(150,84,96,.62)' : 'rgba(92,102,96,.58)') : C.fin, finEdge = dead ? 'rgba(220,200,190,.6)' : male ? 'rgba(35,35,45,.85)' : 'rgba(60,64,70,.7)'; // 背びれの縁は灰〜黒（赤い縁はブルーティラピアの特徴）。強いオスはひれ全体に赤み
  // 尾びれ（縦じま）
  const tw = wag * 0.32, tb = bend(-0.45), tail = (adult ? LN_TAIL_A : LN_TAIL).map(([s, yy], k) => [s, tb + yy + (k > 0 && k < (adult ? 8 : 7) ? tw * (Math.abs(s) - 0.44) * 2.5 + (dead ? 0 : Math.sin(wp - 2.2) * (Math.abs(s) - 0.44) * (adult ? 0.25 : 0.12)) : 0)]); // 尾の縁は振りより少し遅れてしなる
  g.fillStyle = finBase; lnShape(g, tail); g.fill();
  if (lod > 0 && C.bars) { g.save(); g.clip(); g.fillStyle = adult ? 'rgba(25,30,28,.22)' : 'rgba(25,30,28,.45)'; for (let i = 0; i < 8; i++) g.fillRect(adult ? -(0.6 + i * 0.034) : -(0.5 + i * 0.042), -0.4 + bend(-0.6), adult ? 0.012 : 0.016, 0.8); /* 尾びれの規則正しい縦じま（この種の決め手） */ if (adult) { g.fillStyle = lnGrad(g, 'tr' + male, () => lnLin(g, -0.6, 0, -0.9, 0, [[0, 'rgba(200,60,80,0)'], [0.6, male ? 'rgba(200,60,70,.4)' : 'rgba(190,75,90,.28)'], [1, male ? 'rgba(215,55,65,.75)' : 'rgba(200,70,85,.6)']])); g.fillRect(-0.95, -0.5, 0.4, 1); } else { g.fillStyle = finEdge; g.fillRect(-0.86, -0.5, 0.05, 1); } g.restore(); } // 尾の縁の赤
  // 背びれ：前はトゲ、後ろは軟らかく高く
  const dr = 0.55 + 0.6 * (a.dorsal ?? 0.5);
  if (lod > 0) {
    const dorsal = [], tips = [];
    const topA = s => { const U = LN_BODY_A.slice(1, 12); for (let j = 0; j < U.length - 1; j++) if (s <= U[j][0] && s >= U[j + 1][0]) return U[j][1] + (U[j + 1][1] - U[j][1]) * (U[j][0] - s) / (U[j][0] - U[j + 1][0]); return -0.15; };
    for (let i = 0; i <= 10; i++) { if (adult) { const s = 0.16 - i * 0.044, q = P(s, topA(s) + 0.012); dorsal.push(q); tips.push([q[0] - 0.04, q[1] - (0.13 + 0.015 * i / 10) * dr]); continue; } // 成魚：頭のすぐ後ろから、ほぼ同じ高さで長く続く
      const s = 0.24 - i * 0.034, q = P(s, -0.31 - 0.07 * Math.sin(Math.PI * i / 10)); dorsal.push(q); tips.push([q[0] - 0.03, q[1] - (0.12 + 0.03 * Math.sin(Math.PI * i / 10)) * dr]); }
    g.fillStyle = finBase; g.beginPath(); g.moveTo(dorsal[0][0], dorsal[0][1]);
    tips.forEach((tp, i) => { g.lineTo(tp[0], tp[1]); if (i < 10) { const nx = dorsal[i + 1]; g.lineTo((tp[0] + nx[0]) / 2 - 0.01, (tp[1] + nx[1]) / 2 + 0.035); } });
    const fl = k => dead ? 0 : Math.sin(wp - k) * (adult ? 0.035 : 0.02); // 軟条はうしろへ行くほど遅れてなびく
    const soft = adult ? [P(-0.33, topA(-0.33) - 0.17 * dr), P(-0.46, topA(-0.46) - 0.16 * dr + fl(1)), P(-0.58, -0.3 + fl(1.8)), P(-0.66, -0.21 + fl(2.4)), P(-0.55, -0.19)] : [P(-0.12, -0.31 - 0.19 * dr), P(-0.28, -0.3 - 0.32 * dr), P(-0.4, -0.3 - 0.2 * dr), P(-0.45, -0.16)];
    if (adult) { let pv = tips[10]; for (let i = 0; i < soft.length; i++) { const q = soft[i], nx = soft[i + 1]; if (nx && i < soft.length - 2) g.quadraticCurveTo(q[0], q[1], (q[0] + nx[0]) / 2, (q[1] + nx[1]) / 2); else g.lineTo(q[0], q[1]); pv = q; } } // 成魚の軟条はなめらかに
    else for (const q of soft) g.lineTo(q[0], q[1]);
    for (let i = 10; i >= 0; i--) g.lineTo(dorsal[i][0], dorsal[i][1]); g.closePath(); g.fill();
    if (lod > 1) { g.strokeStyle = 'rgba(30,35,32,.7)'; g.lineWidth = lw(0.5); g.beginPath(); for (let i = 0; i <= 10; i++) { g.moveTo(dorsal[i][0], dorsal[i][1]); g.lineTo(tips[i][0], tips[i][1]); } g.stroke(); }
    g.strokeStyle = finEdge; g.lineWidth = lw(1.2); g.beginPath(); g.moveTo(tips[6][0], tips[6][1]); if (adult) { g.quadraticCurveTo(soft[0][0], soft[0][1], (soft[0][0] + soft[1][0]) / 2, (soft[0][1] + soft[1][1]) / 2); g.quadraticCurveTo(soft[1][0], soft[1][1], (soft[1][0] + soft[2][0]) / 2, (soft[1][1] + soft[2][1]) / 2); g.quadraticCurveTo(soft[2][0], soft[2][1], soft[3][0], soft[3][1]); } else for (let i = 0; i < 3; i++) g.lineTo(soft[i][0], soft[i][1]); g.stroke();
    if (lod > 1 && C.bars) { g.fillStyle = 'rgba(230,230,210,.35)'; g.beginPath(); for (let i = 0; i < 7; i++) { const q = adult ? P(-0.15 - i * 0.045, -0.37 - (i % 2) * 0.035 + i * 0.012) : P(-0.15 - i * 0.04, -0.42 - (i % 2) * 0.06); g.moveTo(q[0] + 0.01, q[1]); g.arc(q[0], q[1], 0.01, 0, 7); } g.fill(); }
    if (lnLook(f) === 'J' || lnLook(f) === 'F') { const q = P(-0.3, -0.42 - 0.1 * dr); g.fillStyle = 'rgba(10,12,12,.85)'; g.beginPath(); g.ellipse(q[0], q[1], 0.035, 0.03, 0, 0, 7); g.fill(); } // ティラピアマーク
    // 尻びれ
    const anal = adult ? [P(-0.25, 0.28), P(-0.33, 0.42 - fl(1)), P(-0.5, 0.4 - fl(1.8)), P(-0.65, 0.28 - fl(2.4)), P(-0.54, 0.19), P(-0.42, 0.24)] : [P(-0.1, 0.3), P(-0.2, 0.45), P(-0.36, 0.42), P(-0.44, 0.14), P(-0.3, 0.24)];
    g.fillStyle = finBase; if (adult) { g.beginPath(); g.moveTo(anal[0][0], anal[0][1]); g.quadraticCurveTo(anal[1][0], anal[1][1], (anal[1][0] + anal[2][0]) / 2, (anal[1][1] + anal[2][1]) / 2); g.quadraticCurveTo(anal[2][0], anal[2][1], anal[3][0], anal[3][1]); for (let i = 4; i < anal.length; i++) g.lineTo(anal[i][0], anal[i][1]); g.closePath(); } else lnShape(g, anal); g.fill(); g.strokeStyle = finEdge; g.lineWidth = lw(1); g.beginPath(); g.moveTo(anal[1][0], anal[1][1]); g.lineTo(anal[2][0], anal[2][1]); g.stroke();
    // 向こう側の胸びれ
    g.fillStyle = 'rgba(70,95,120,.4)'; g.save(); g.translate(adult ? 0.2 : 0.17, adult ? 0.1 : -0.04); g.rotate(0.15 + flap * 0.5); g.beginPath(); g.ellipse(-0.09, 0, 0.11, 0.04, 0, 0, 7); g.fill(); g.restore();
  } else { g.fillStyle = finBase; g.beginPath(); const a0 = P(0.2, -0.3), a1 = P(-0.28, -0.3 - 0.3 * dr), a2 = P(-0.44, -0.15); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.lineTo(a2[0], a2[1]); g.closePath(); g.fill(); }
  // 体：額が坂、背が高く、腹は浅い
  const body = (adult ? LN_BODY_A : LN_BODY).map(([s, yy]) => P(s, yy)), top = dead ? '#b9aea2' : weak ? '#5e6672' : C.top, midC = dead ? '#d6cbbf' : C.mid, bel = dead ? '#ebe2d6' : C.bel;
  const bq = Math.round(Math.max(-0.75, Math.min(0.75, a.bank || 0)) * 5) / 5;
  g.fillStyle = lod > 0 ? lnGrad(g, 'b' + top + midC + bel + bq, () => lnLin(g, 0, -0.37, 0, 0.33, [[0, top], [Math.max(0.2, Math.min(0.8, 0.5 + bq * 0.35)), midC], [1, bel]])) : midC;
  lnShape(g, body); g.fill();
  if (!dead && lod > 0) {
    g.save(); g.clip();
    if (C.iri && lod > 1 && !adult) { g.fillStyle = lnGrad(g, 'iri', () => lnLin(g, 0.35, -0.3, -0.4, 0.25, [[0, 'rgba(120,80,170,0)'], [0.3, 'rgba(140,90,190,.3)'], [0.55, 'rgba(90,150,190,.22)'], [0.8, 'rgba(170,90,170,.24)'], [1, 'rgba(120,80,170,0)']])); g.fillRect(-0.5, -0.5, 1, 1); }
    if (C.iri && lod > 0 && adult) { // 成魚のぬめった玉虫色：青・赤紫・紫が体の曲がりにつれて流れる。育成LEDの桃色の光でいっそう強く出る
      const ph = Math.round(((wp % 6.2832) + 6.2832) % 6.2832 / 6.2832 * 8) / 8, kq = led ? 2 : lit > 0.5 ? 1 : 0, s0 = 0.12 * Math.sin(ph * 6.2832), A = [0.3, 0.4, 0.9][kq];
      g.globalCompositeOperation = 'screen';
      g.fillStyle = lnGrad(g, 'iriA' + ph + kq, () => lnLin(g, 0.45, -0.32, -0.45, 0.3, [[0, 'rgba(40,60,160,0)'], [0.18 + s0, `rgba(60,110,230,${0.55 * A})`], [0.36 + s0, `rgba(150,60,200,${0.6 * A})`], [0.52 + s0, `rgba(220,60,120,${0.5 * A})`], [0.7 + s0, `rgba(70,150,210,${0.45 * A})`], [0.88 + s0, `rgba(150,70,190,${0.4 * A})`], [1, 'rgba(40,60,160,0)']]));
      g.fillRect(-0.6, -0.45, 1.2, 0.9); g.globalCompositeOperation = 'source-over';
      if (led) { g.fillStyle = lnGrad(g, 'ledw', () => lnLin(g, 0, -0.4, 0, 0.35, [[0, 'rgba(255,90,200,.28)'], [0.5, 'rgba(200,80,230,.12)'], [1, 'rgba(120,60,200,0)']])); g.fillRect(-0.6, -0.45, 1.2, 0.9); } // 上から来る桃色の光
    }
    if (C.bars) { const ba = C.bar ?? 0.34; g.fillStyle = lnGrad(g, 'bar' + ba, () => lnLin(g, 0, -0.4, 0, 0.35, [[0, `rgba(20,35,60,${ba})`], [0.6, `rgba(20,35,60,${ba * 0.65})`], [1, 'rgba(20,35,60,.04)']])); g.beginPath();
      for (let i = 0; i < 8; i++) { const sx = -0.36 + i * 0.085, by = bend(sx); g.moveTo(sx - 0.018, -0.4 + by); g.lineTo(sx + 0.018, -0.4 + by); g.lineTo(sx + 0.008, 0.35 + by); g.lineTo(sx - 0.008, 0.35 + by); g.closePath(); } g.fill(); }
    if (C.band) { g.fillStyle = C.band; g.fillRect(-0.5, -0.04, 1, 0.07); }
    if (C.barbel === undefined && lod > 1) { g.fillStyle = lnGrad(g, 'bl', () => lnRad(g, 0.1, 0.45, 0.34, [[0, 'rgba(255,255,255,.30)'], [0.6, 'rgba(255,255,255,.1)'], [1, 'rgba(255,255,255,0)']])); g.save(); g.scale(1, 0.45); g.fillRect(-0.5, 0, 1, 1); g.restore(); }
    if (lod > 0 && adult) { g.lineWidth = lw(lod > 1 ? 0.9 : 0.6); for (const [cs, dx] of [['rgba(15,25,20,.3)', 0], ['rgba(255,255,240,.12)', -0.008]]) { g.strokeStyle = cs; g.beginPath(); for (let r = 0; r < 7; r++) for (let c = 0; c < 15; c++) { const q = P(0.17 - c * 0.05 - (r % 2) * 0.026 + dx, -0.25 + r * 0.075); g.moveTo(q[0] + 0.03 * Math.cos(Math.PI - 1.3), q[1] + 0.03 * Math.sin(Math.PI - 1.3)); g.arc(q[0], q[1], 0.03, Math.PI - 1.3, Math.PI + 1.3); } g.stroke(); } } // うろこの網目（写真ではっきり見える）
    else if (lod > 1) { g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = lw(0.7); g.beginPath(); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const q = P(0.18 - c * 0.085, -0.18 + r * 0.11); g.moveTo(q[0] + 0.04 * Math.cos(-1.2), q[1] + 0.04 * Math.sin(-1.2)); g.arc(q[0], q[1], 0.04, -1.2, 1.2); } g.stroke(); } // うろこ
    if (male) { g.fillStyle = lnGrad(g, 'thr2', () => lnRad(g, 0.28, 0.28, 0.34, [[0, 'rgba(25,25,35,.55)'], [0.6, 'rgba(25,25,35,.22)'], [1, 'rgba(25,25,35,0)']])); g.fillRect(-0.1, -0.1, 0.65, 0.5); g.fillStyle = lnGrad(g, 'hdp', () => lnRad(g, 0.38, -0.05, 0.22, [[0, 'rgba(230,140,160,.35)'], [1, 'rgba(230,140,160,0)']])); g.fillRect(0.15, -0.3, 0.4, 0.5); } // 婚姻色：喉と腹は暗く、頭は淡いピンク
    g.fillStyle = lnGrad(g, 'gl', () => lnLin(g, 0, -0.37, 0, -0.1, [[0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]));
    if (!adult) { g.beginPath(); g.ellipse(0.02, -(0.22 - bq * 0.08), 0.34, 0.07, -0.05, 0, 7); g.fill(); } // 背の色艶（成魚はぬめりの筋だけ）
    if (adult && lod > 1) { g.strokeStyle = led ? 'rgba(255,200,240,.55)' : `rgba(255,255,255,${(0.25 + 0.3 * Math.min(1, lit)).toFixed(2)})`; g.lineWidth = lw(1.1); g.beginPath(); for (let i = 0; i <= 10; i++) { const q = P(0.3 - i * 0.065, -0.27 + Math.pow((i - 4) / 6, 2) * 0.06); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); } // ぬめりの照り（細く鋭い光の筋）
    if (lod > 1) { // 厚み：稜線の影・腹の照り返し・背のハイライト・頭と尾の回り込み
      g.fillStyle = lnGrad(g, 'tm' + bq, () => lnRad(g, 0, 0.34 * (0.42 + bq * 0.25), 0.5, [[0, 'rgba(10,12,20,.43)'], [0.55, 'rgba(10,12,20,.23)'], [1, 'rgba(10,12,20,0)']])); g.fillRect(-0.6, -0.2, 1.2, 0.6);
      g.fillStyle = lnGrad(g, 'r2', () => lnLin(g, 0, 0.24, 0, 0.34, [[0, 'rgba(255,245,225,0)'], [0.7, 'rgba(255,245,225,.3)'], [1, 'rgba(255,245,225,.14)']])); g.fillRect(-0.5, 0.24, 0.95, 0.12);
      g.fillStyle = lnGrad(g, 'r1', () => lnLin(g, 0, -0.35, 0, -0.19, [[0, 'rgba(255,255,255,.4)'], [0.35, 'rgba(255,255,255,.17)'], [1, 'rgba(255,255,255,0)']])); g.fillRect(-0.6, -0.41, 1.2, 0.24);
      g.fillStyle = lnGrad(g, 'en', () => lnLin(g, -0.5, 0, 0.5, 0, [[0, 'rgba(10,12,20,.32)'], [0.18, 'rgba(10,12,20,0)'], [0.82, 'rgba(10,12,20,0)'], [1, 'rgba(10,12,20,.23)']])); g.fillRect(-0.6, -0.41, 1.2, 0.82);
      if (lit > 0.2) { const k = Math.round(lit * 4) / 4; g.fillStyle = lnGrad(g, 'sp' + k, () => lnRad(g, 0.12, -0.15, 0.22, [[0, `rgba(255,255,255,${0.22 + 0.18 * k})`], [0.5, `rgba(255,255,255,${0.07 * k})`], [1, 'rgba(255,255,255,0)']])); g.fillRect(-0.15, -0.4, 0.55, 0.5); }
    }
    g.restore();
  }
  if (f.brood > 0) { g.fillStyle = midC; g.globalAlpha *= 0.85; g.beginPath(); g.ellipse(0.31, 0.2, 0.1, 0.075, 0.2, 0, 7); g.fill(); g.globalAlpha /= 0.85; } // 口の中で卵を守っている（あごがふくらむ）
  // エラぶた（開け閉め）と黒い点
  const gillPh = a.gill || 0, go = dead ? 0 : (Math.sin(gillPh) + 1) * 0.5 * 0.012;
  if (lod > 0) {
    if (!dead && lod > 1) { g.strokeStyle = 'rgba(10,15,25,.28)'; g.lineWidth = lw(3); g.beginPath(); g.moveTo(0.245 - go, -0.19); g.quadraticCurveTo(0.155 - go * 2, 0.02, 0.255 - go, 0.19); g.stroke(); }
    g.strokeStyle = 'rgba(20,25,22,.4)'; g.lineWidth = lw(1); g.beginPath(); g.moveTo(0.26 - go, -0.2); g.quadraticCurveTo(0.17 - go * 2, 0.02, 0.27 - go, 0.2); g.stroke();
    if (lod > 1) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(0.275 - go, -0.19); g.quadraticCurveTo(0.185 - go * 2, 0.02, 0.285 - go, 0.19); g.stroke(); }
    if (C.bars) { g.fillStyle = 'rgba(15,20,18,.6)'; g.beginPath(); g.ellipse(0.22, -0.1, 0.025, 0.035, 0, 0, 7); g.fill(); }
    if (C.bars && !adult) { g.fillStyle = 'rgba(15,20,18,.55)'; g.beginPath(); g.ellipse(-0.44, -0.12 + bend(-0.44), 0.03, 0.025, 0, 0, 7); g.fill(); } // 若い魚は尾の付け根の上に黒い斑点
  }
  // 厚い唇・口（呼吸で少し開く）
  g.fillStyle = dead ? '#cbbfb1' : '#5a6660'; g.beginPath(); g.ellipse(0.462, -0.005, 0.028, 0.02, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.488, 0.032, 0.03, 0.022, 0.35, 0, 7); g.fill(); // 厚い唇。下あごが上あごより少し前に出る（2026-12-16）
  const m2 = mouth > 0 ? mouth : dead ? 0 : 0.22 * (0.5 + 0.5 * Math.sin(gillPh + 1));
  if (m2 > 0.02 && lod > 0) { g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(0.49, 0.012, 0.018, 0.045 * m2, -0.3, 0, 7); g.fill(); }
  if (C.barbel) { g.strokeStyle = 'rgba(40,34,26,.8)'; g.lineWidth = lw(0.8); g.beginPath(); g.moveTo(0.46, 0.04); g.quadraticCurveTo(0.6, 0.12 + flap * 0.05, 0.62, 0.22); g.moveTo(0.44, 0.08); g.quadraticCurveTo(0.52, 0.22, 0.5, 0.3); g.stroke(); }
  // 胸びれと腹びれ
  if (lod > 0) {
    if (!dead && lod > 1 && !adult) { g.save(); g.translate(0.175, 0.055); g.rotate(0.35 + flap); g.fillStyle = 'rgba(10,12,20,.18)'; g.beginPath(); g.ellipse(-0.088, 0, 0.11, 0.044, 0, 0, 7); g.fill(); g.restore(); }
    if (adult) { g.save(); g.translate(0.19, 0.12); g.rotate(0.3 + flap * 0.3); g.fillStyle = lnGrad(g, 'pec' + male, () => lnLin(g, 0, 0, -0.32, 0, [[0, 'rgba(150,130,120,.5)'], [0.6, male ? 'rgba(200,95,95,.5)' : 'rgba(185,110,108,.42)'], [1, 'rgba(205,95,100,.22)']])); g.beginPath(); g.moveTo(0, -0.035); g.quadraticCurveTo(-0.17, -0.06, -0.36, 0.005); g.quadraticCurveTo(-0.17, 0.065, 0, 0.04); g.closePath(); g.fill(); g.restore(); } // 胸びれ：細長く赤みがある
    else { g.fillStyle = 'rgba(150,165,155,.55)'; g.save(); g.translate(0.16, 0.03); g.rotate(0.35 + flap); g.beginPath(); g.ellipse(-0.08, 0, 0.11, 0.04, 0, 0, 7); g.fill(); g.restore(); }
    if (adult) { g.fillStyle = finBase; g.save(); g.translate(0.15, 0.26); g.rotate(0.75 + flap * 0.2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.12, 0.01, -0.24, 0.05); g.quadraticCurveTo(-0.1, 0.07, -0.02, 0.05); g.closePath(); g.fill(); g.restore(); } else {
    g.fillStyle = finBase; g.save(); g.translate(0.14, 0.28); g.rotate(0.9 + flap * 0.4); g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.16, 0.02); g.lineTo(-0.04, 0.06); g.closePath(); g.fill();
    if (lod > 1) { g.strokeStyle = 'rgba(240,240,230,.7)'; g.lineWidth = lw(0.8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.16, 0.02); g.stroke(); } g.restore(); }
  }
  g.restore(); // ここまで体高を詰めて描いた。目は丸いまま
  // 目（振り向きの途中は向こう側の目がのぞく）。成魚は小さめで黒目が大きく、光は小さく鈍く（落ち着いた顔に。前はまんがの目だった）
  const eye = (ex, ey, r) => { ey *= ys; if (adult && lod > 0) { g.fillStyle = 'rgba(15,18,24,.55)'; g.beginPath(); g.arc(ex, ey, r * 1.22, 0, 7); g.fill(); }
    g.fillStyle = lk && lk.dark ? '#2e2a22' : adult ? (led ? '#b7884a' : '#a8873a') : C.iris; /* 負けたオスは目も暗い */ g.beginPath(); g.arc(ex, ey, r, 0, 7); g.fill(); g.fillStyle = dead ? '#888' : '#0b0b0d'; g.beginPath(); g.arc(ex + r * (adult ? 0.06 : 0.12), ey, r * (adult ? 0.8 : 0.62), 0, 7); g.fill();
    if (!dead && lod > 0) { g.fillStyle = adult ? 'rgba(255,255,255,.6)' : '#fff'; g.beginPath(); g.arc(ex + r * 0.3, ey - r * 0.32, r * (adult ? 0.13 : 0.22), 0, 7); g.fill(); } };
  const er = adult ? 0.031 : lod > 0 ? 0.052 : 0.06;
  eye(adult ? 0.375 : 0.34, adult ? -0.085 : -0.11, er);
  if (lod > 1 && Math.abs(a.face ?? 1) < 0.45) { g.save(); g.globalAlpha *= (0.45 - Math.abs(a.face)) / 0.45; eye(0.17, -0.11 - 0.047, er * 0.9); g.restore(); }
  if (S.ich && S.ich.on && !dead && lod > 0) { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 9; i++) { const q = P(-0.3 + i * 0.07, (i % 2 ? -1 : 1) * 0.08 * ys); g.moveTo(q[0] + 0.012, q[1]); g.arc(q[0], q[1], 0.012, 0, 7); } g.fill(); } // 白点病
}
// 魚は「絵はがき」にして使い回す：形（尾の振りの段階8つ・速さ2段・口2段）と大きさの段ごとに一度だけ描いて、あとは貼るだけ
// 向きの切り替えの縮み・傾き・奥行きの薄さは貼るときに付ける。新しく描くのは1コマに数枚まで（足りなければ近い絵で代用）
const LN_SPR = new Map();
function lnSprite(key, Lb, f, wp, sp01, mouth, lit) {
  let c = LN_SPR.get(key); if (c) { LN_SPR.delete(key); LN_SPR.set(key, c); return c; }
  if (LN.bud <= 0) return null; LN.bud--;
  c = document.createElement('canvas'); c.width = Math.ceil(Lb * 1.62) + 4; c.height = Math.ceil(Lb * 1.36) + 4; c.ox = Lb * 0.94 + 2; c.oy = Lb * 0.82 + 2;
  const g = c.getContext('2d'); g.translate(c.ox, c.oy); g.scale(Lb, Lb);
  lnTila(g, f, { gill: wp, dorsal: sp01 > 0.4 ? 1 : 0.45, bank: 0, face: 1 }, Lb, wp, sp01, mouth, Lb < 22 ? 0 : Lb < 60 ? 1 : 2, lit);
  LN_SPR.set(key, c); if (LN_SPR.size > 360) LN_SPR.delete(LN_SPR.keys().next().value);
  return c;
}
function lnFish(g, x, y, L, dir, f, a, tilt, mouth, lit, devPx) {
  const z = a.z || 1, face = a.face ?? dir, fx = Math.sign(face || dir) * Math.max(0.18, Math.abs(face));
  const sb = Math.ceil(Math.log(Math.max(12, Math.min(300, L * devPx)) / 12) / Math.log(1.5)), Lb = 12 * Math.pow(1.5, sb); // 大きさは1.5倍きざみ。大きい方の絵を縮めて貼る
  const NQ = f.w >= 30 && !f.dead ? 16 : 8; // 成魚は振りの段階を倍にして、ゆらりと滑らかに
  const wq = Math.round(((a.wagPhase || 0) % 6.2832 + 6.2832) % 6.2832 / 6.2832 * NQ) % NQ, mq = mouth > 0.45 ? 1 : 0, lq = (Lb >= 60 || (f.w >= 30 && Lb >= 22)) && lit > 0.2 ? 1 : 0, ledK = lq && f.w >= 30 && typeof ledActive === 'function' && ledActive(S) ? 'L' : '';
  const kind = f.sp + (f.dead ? 'd' : '') + (f.hp < 40 ? 'w' : '') + lnLook(f) + (f.sp === 'catfish' ? lnCatLook(f) + (f.id || 0) % 7 : f.sp === 'trout' ? lnTroutLook(f) + (f.id || 0) % 7 : '') + (f.brood > 0 ? 'b' : '') + (S.ich && S.ich.on ? 'i' : '') + '|' + sb + '|' + lq + ledK + '|';
  let c = lnSprite(kind + wq + mq, Lb, f, wq / NQ * 6.2832, f.w >= 30 ? 0.55 : 0.45, mq ? 0.9 : 0.12, lq);
  for (let d = 1; d < NQ && !c; d++) for (const k2 of [kind + ((wq + d) % NQ) + mq, kind + ((wq + NQ - d) % NQ) + mq, kind + ((wq + d) % NQ) + (1 - mq)]) if (LN_SPR.has(k2)) { c = LN_SPR.get(k2); break; }
  g.save(); g.globalAlpha = 0.5 + 0.5 * z; g.translate(x, y); g.scale(fx, f.dead ? -1 : 1);
  const tl = tilt + (f.dead ? 0 : (a.pitch || 0)); if (tl) g.rotate(tl);
  if (c) { const k = L / Lb; g.scale(k, k); g.drawImage(c, -c.ox, -c.oy); }
  else { g.scale(L, L); lnTila(g, f, a, L, a.wagPhase ?? 0, a.sp01 ?? 0.4, mouth, 0, lit); } // まだ絵はがきが無いときは簡単な形で
  g.restore();
}
// ---- 魚の動き（昔の線画版の泳ぎ方：流す・とどまる・ダッシュ・滑る・泡に乗る・水面で鼻上げ・底をつつく・餌に突進） ----
function lnMove(f, a, L, t, dt, E) {
  const k = dt * 60, app = fishAppetite(S.T, f.sp), act = Math.max(0.15, app) * (f.hp > 40 ? 1 : 0.4), tough = a.tough;
  const yLo = E.top + L * 0.5, yHi = E.pileTop(a.x) - 3 - L * 0.42;
  { // 動きの記録：泳ぐ速さから尾の振り・向きの切り替え・エラ・背びれ
    const dyv = (a.y - (a.py ?? a.y)) / dt, mv = Math.hypot(a.x - (a.px ?? a.x), a.y - (a.py ?? a.y)) / dt; a.px = a.x; a.py = a.y;
    a.pitch = (a.pitch || 0) + (Math.max(-0.35, Math.min(0.35, dyv / (L * 1.2))) - (a.pitch || 0)) * Math.min(1, 0.1 * k);
    a.sp01 = (a.sp01 ?? 0.3) + (Math.min(1, mv / (L * 0.9)) - (a.sp01 ?? 0.3)) * Math.min(1, 0.12 * k);
    const big = f.w >= 30 && !a.rush && a.mode !== 'dart' && !((a.flee || 0) > t); // 成魚は落ち着いて、大きな体をゆっくりくねらせる（尾の振りは遅く）
    a.wagPhase = (a.wagPhase || 0) + dt * (f.dead ? 0 : (big ? 1.7 + 6 * a.sp01 : 3 + 11 * a.sp01) * (a.mode === 'glide' ? 0.35 : 1));
    // 向きは簡単には変えない：逆向きの速さがはっきり出て、しばらく続き、前の切り返しから間があいたときだけ（2026-12-11）
    if (a.dirS == null) a.dirS = a.vx < 0 ? -1 : 1;
    a.turnCd = Math.max(0, (a.turnCd || 0) - dt);
    const want = Math.abs(a.vx) > L * 0.35 ? (a.vx < 0 ? -1 : 1) : a.dirS;
    a.oppT = want !== a.dirS ? (a.oppT || 0) + dt : 0;
    if (want !== a.dirS && a.oppT > ((a.mode === 'dart' || a.rush) ? 0.25 : 0.4) && a.turnCd <= 0) { a.dirS = want; a.oppT = 0; a.turnCd = (a.mode === 'dart' || a.rush) ? 1.2 : 1.8; }
    const dn = a.dirS;
    if (dn !== (a.lastDir ?? dn)) { const quick = a.mode === 'dart' || a.rush, r = Math.random(); a.turnRate = quick ? 7 + r * 4 : f.w >= 30 ? 1.3 + r * 1.4 : r < 0.3 ? 5 + r * 4 : r < 0.75 ? 3 + r * 2 : 1.6 + r; /* 成魚はゆっくり向きを変える */ a.turnKick = quick ? 0.5 + Math.random() * 0.35 : 0; if (quick) a.wagPhase += 1.2; }
    a.lastDir = dn; a.face = (a.face ?? dn) + (dn - (a.face ?? dn)) * Math.min(1, dt * (a.turnRate || 7)); a.turnKick = (a.turnKick || 0) * Math.max(0, 1 - dt * 5);
    a.bank = Math.max(-0.75, Math.min(0.75, (a.pitch || 0) * 0.6 + (1 - Math.abs(a.face)) * (0.45 + a.turnKick * 0.6)));
    a.gill = (a.gill || 0) + dt * (1.6 + 3.5 * (1 - Math.min(1, (S.DO || 6) / 6)) + 2 * a.sp01);
    a.dorsal = (a.dorsal ?? 0.4) + (((a.mode === 'dart' || a.rush) ? 1 : a.mode === 'hover' ? 0.7 : 0.35) * (1 - 0.5 * E.sleep) - (a.dorsal ?? 0.4)) * Math.min(1, dt * 4);
  }
  const gasping = E.gasp > 0 && tough < E.gasp * 1.4, hungry = app > 0.2 && (f.sat || 0) < 1.2 && f.hp > 30 && !(f.brood > 0);
  const forage = !gasping && hungry && !E.pel.length && E.bfood && E.sleep < 0.5 && ((t * 0.09 + tough * 5) % 1) < 0.5;
  a.tilt = (a.tilt || 0) + ((gasping ? -(0.5 + 0.35 * E.gasp) : forage ? 0.75 : 0) - (a.tilt || 0)) * Math.min(1, (forage ? 0.06 : 0.04) * k);
  a.rush = false; a.mouth = 0;
  const xLo = 10 + L * 0.55, xHi = LN_PIPE - 8 - L * 0.55;
  if (forage) { // 底の食べ残しをつつく：頭を下げてついばみ、つつくたびに粒が舞う
    if (a.fx == null || Math.random() < 0.12 * dt) a.fx = xLo + ((tough * 977 + t * 3) % Math.max(1, xHi - xLo));
    const dx = a.fx - a.x; if (Math.abs(dx) > 4) { a.vx = Math.sign(dx) * Math.abs(a.vx); a.x += a.vx * act * 1.2 * dt; } else a.x += Math.sin(t * 0.8 + a.ph) * 0.15 * k;
    const dir = (a.dirS ?? (a.vx < 0 ? -1 : 1)), mx = a.x + dir * Math.cos(a.tilt) * L * 0.5, peck = Math.max(0, Math.sin(t * 6 + a.ph * 3));
    const ty = E.pileTop(mx) - Math.sin(Math.max(0, a.tilt)) * L * 0.5 - 1 - 6 * (1 - peck);
    a.y += (ty - a.y) * Math.min(1, (Math.abs(a.y - ty) > 20 ? 0.03 : 0.2) * k);
    if (peck > 0.97 && Math.abs(a.y - ty) < 3 && LN.puffs.length < 90 && Math.random() < 0.5 * k) for (let j = 0; j < 3; j++) LN.puffs.push({ x: mx + (Math.random() - 0.5) * 6, y: E.pileTop(mx) - 1, vx: (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 10, life: 1, c: Math.random() < E.pf ? 1 : 0 });
    a.mouth = peck > 0.8 ? 0.8 : 0.2;
  } else if (gasping) { // 酸欠：水面に口を出してぱくぱく。波紋と小さな泡
    a.x += a.vx * act * 0.18 * dt + Math.sin(t * 1.7 + a.ph) * 0.15 * k;
    if (a.x < xLo) { a.x = xLo; a.vx = Math.abs(a.vx); } if (a.x > xHi) { a.x = xHi; a.vx = -Math.abs(a.vx); }
    const ty = E.surf + Math.sin(-a.tilt) * L * 0.5 + 1 + Math.max(0, Math.sin(t * 2.3 + a.ph)) * 3; a.y += (ty - a.y) * Math.min(1, 0.06 * k);
    const dir = (a.dirS ?? (a.vx < 0 ? -1 : 1)), mx = a.x + dir * Math.cos(a.tilt) * L * 0.5; if (a.y - E.surf < L * 0.6) LN.rip.push({ x: mx, ph: a.ph });
    a.mouth = 0.35 + 0.65 * Math.abs(Math.sin((t + a.ph) * 7));
  } else {
    const cat = f.sp === 'catfish', sleep = cat ? (1 - E.sleep) * 0.6 : E.sleep, night = sleep > 0.3; // ナマズは夜に動き、昼は底や物陰でじっとする（2026-12-16）
    if (!a.mode || t > (a.modeUntil || 0)) {
      const r = Math.random(); a.mode = night || E.cold > 0.5 ? (r < 0.9 ? 'hover' : 'glide') : f.w < 10 ? (r < 0.45 ? 'cruise' : r < 0.7 ? 'dart' : 'hover') : f.w >= 30 ? (r < 0.5 ? 'cruise' : r < 0.78 ? 'hover' : r < 0.97 ? 'glide' : 'dart') : r < 0.5 ? 'cruise' : r < 0.74 ? 'hover' : r < 0.9 ? 'dart' : 'glide'; // 成魚はめったに急がない
      a.modeUntil = t + (a.mode === 'dart' ? 0.5 + Math.random() * 0.5 : a.mode === 'glide' ? 1.2 + Math.random() * 1.5 : night ? 8 + Math.random() * 12 : (f.w >= 30 ? 5 + Math.random() * 8 : 3 + Math.random() * 6));
      if (a.mode === 'dart') { a.dartBoost = 3.5; if (Math.random() < 0.4) a.vx = -a.vx; }
      const band = lnBand(f); if (a.mode === 'hover') a.hy = night || E.cold > 0.5 ? yHi - Math.random() * (yHi - yLo) * 0.1 : yLo + (band[0] + Math.random() * (band[1] - band[0])) * (yHi - yLo); // 夜と寒いときは底でじっと
      if (f.sp === 'tilapia' && f.w < 60 && !night && E.air && E.stones.length && f.hp > 50 && Math.random() < 0.08) { // 泡の柱に乗って浮き上がり、くるっと落ちる。「遊ぶ」という裏付けは無いので、水の動きに寄ってくる小さい魚がたまにだけ（2026-12-11 調べ）
        let bx = E.stones[0]; for (const q of E.stones) if (Math.abs(q - a.x) < Math.abs(bx - a.x)) bx = q;
        a.mode = 'bubble'; a.bx = bx + (Math.random() - 0.5) * 10; a.modeUntil = t + 4 + Math.random() * 5; a.bph = Math.random() * 6;
      }
    }
    let mult = a.mode === 'cruise' ? 1 : a.mode === 'hover' ? 0.1 : a.mode === 'bubble' ? (Math.abs(a.x - a.bx) > L * 0.3 ? 1.4 : 0.02) : a.mode === 'dart' ? a.dartBoost : 0.35;
    if (a.mode === 'dart') a.dartBoost = Math.max(1, a.dartBoost - 0.07 * k);
    if (f.w >= 30 && a.mode !== 'dart') mult *= 0.6; // 成魚は無駄に動かない
    mult *= 1 - 0.85 * sleep; if ((a.turnRate || 7) < 9) mult *= 0.3 + 0.7 * Math.abs(a.face ?? 1);
    const bd = lnBand(f); let ty = a.mode === 'hover' && a.hy != null ? a.hy : E.top + 20 + (bd[0] + (bd[1] - bd[0]) * (Math.sin(t * 0.3 + a.ph) + 1) / 2) * (E.bot - E.top - 30), rate = a.mode === 'hover' ? 0.02 : 0.01;
    if (E.cold > 0) mult *= 1 - 0.8 * E.cold; // 20℃を切ると動きが鈍り、底に沈む
    ({ ty, rate, mult } = lnSocial(f, a, L, t, dt, E, ty, rate, mult, xLo, xHi, yLo, yHi));
    if (a.mode === 'bubble' && Math.abs(a.x - a.bx) <= L * 0.3) {
      const cyc = (t * 0.55 + a.bph) % 1, up = cyc < 0.65 ? cyc / 0.65 : 1 - (cyc - 0.65) / 0.35;
      ty = Math.max(yLo, yHi - up * (yHi - yLo) * 0.8) + Math.sin(t * 9 + a.bph) * 2; rate = 0.06;
      a.tilt = (cyc < 0.65 ? -0.35 * up : 0.5 * (1 - up)) + Math.sin(t * 7 + a.bph) * 0.08; if (cyc > 0.62 && cyc < 0.7 && Math.random() < 0.25 * k) a.vx = -a.vx;
      a.mouth = cyc < 0.5 && Math.sin(t * 11) > 0.6 ? 0.6 : 0;
    } else if (a.mode === 'bubble') { a.vx = Math.sign(a.bx - a.x || 1) * Math.abs(a.vx); a.tilt = 0; }
    // 餌：腹がすいていれば、決めた粒へ突進して口を開けて食べる
    const lvs = E.lvs, eager = lvs.length > 0 && app > 0.2 && f.hp > 30 && !(f.brood > 0); // 幼虫には満腹でも寄ってくる
    const pel = eager ? lvs[a.pi % lvs.length] : hungry && E.pel.length ? E.pel[a.pi % E.pel.length] : null;
    if (pel) { const dir = (a.dirS ?? (a.vx < 0 ? -1 : 1)), up = pel.y < E.surf + 10, mx = a.x + dir * Math.cos(a.tilt) * L * 0.47, my = a.y + Math.sin(a.tilt) * L * 0.47; // 水面の粒には頭を上げて食いつく
      if (Math.abs(pel.x - mx) > L * 0.15) a.vx = Math.sign(pel.x - mx) * Math.abs(a.vx); a.x += a.vx * act * (pel.lv ? 3.4 : 2) * dt * (Math.sign(a.vx) === a.dirS ? 1 : 0.3); ty = up ? E.surf + L * 0.42 : pel.y; rate = 0.07; a.rush = true; mult *= 0.6;
      a.tilt += ((up && Math.abs(pel.x - mx) < L ? -0.5 : 0) - a.tilt) * Math.min(1, 0.12 * k);
      if (Math.abs(pel.x - mx) < L * 0.2 + 3 && Math.abs(pel.y - my) < L * 0.15 + 5) { pel.eaten = true; a.gulp = 0.25; if (pel.lv) a.shake = 0.6; } a.mouth = Math.abs(pel.x - mx) < L * 0.8 ? 0.7 : 0.2; }
    if ((a.gulp = Math.max(0, (a.gulp || 0) - dt)) > 0) a.mouth = 1;
    if ((a.shake = Math.max(0, (a.shake || 0) - dt)) > 0) { a.tilt = Math.sin(t * 40) * 0.25 * (a.shake / 0.6); a.dorsal = 1; } // くわえた幼虫を頭を振ってのみ込む
    if (a.dirS && Math.sign(a.vx) !== a.dirS) mult *= 0.35; // 頭と逆へは、後ずさりのようにゆっくり
    a.x += a.vx * act * mult * dt;
    if (a.x < xLo) { a.x = xLo; a.vx = Math.abs(a.vx); } if (a.x > xHi) { a.x = xHi; a.vx = -Math.abs(a.vx); }
    ty = Math.max(a.rush ? E.surf + L * 0.4 : yLo, Math.min(yHi, ty)); a.y += (ty - a.y) * Math.min(1, rate * k) + (a.mode === 'hover' ? Math.sin(t * 1.3 + a.ph) * 0.12 * k : 0);
    if (!a.rush && a.mode !== 'bubble') a.tilt *= Math.max(0, 1 - 2 * dt);
  }
  a.y = Math.max(E.surf + 2, Math.min(E.bot, a.y));
}

// ---- ティラピアの暮らし（2026-12-11 調べものから） ----
// よくいる深さ（0＝水面、1＝底）。稚魚は水面近く、幼魚は中ほど、成魚は中層から底
function lnBand(f) { if (f.sp === 'catfish') return f.w < 150 ? [0.35, 1] : [0.55, 1]; /* ナマズは底寄り。若い魚は少し広く動く */ if (f.sp === 'trout') return f.w < 10 ? [0.05, 0.45] : [0.1, 0.7]; /* ニジマスは中層〜上で泳ぎ続ける。稚魚は浅い所 */ if (f.sp !== 'tilapia') return [0, 1]; if (f.w < 10) return [0, 0.4]; if (f.w < 30) return [0.15, 0.7]; return f.sex === 'm' && f !== LN.domF ? [0.05, 0.55] : [0.35, 1]; }
// 群れ・なわばり・子育て。戻り値で目標の深さ・寄り方・速さを差し替える
function lnSocial(f, a, L, t, dt, E, ty, rate, mult, xLo, xHi, yLo, yHi) {
  if (f.sp !== 'tilapia' || E.sleep > 0.5 || E.cold > 0.5) return { ty, rate, mult };
  const toward = (x, m) => { if (Math.abs(x - a.x) > L * 0.2) a.vx = Math.sign(x - a.x) * Math.abs(a.vx); return m; };
  // 逃げる：強いオスに追われた魚は、上の方へ一気に離れる
  if ((a.flee || 0) > t) { a.vx = a.fleeDir * Math.abs(a.vx); a.dorsal = 0.2; return { ty: yLo + (yHi - yLo) * 0.15, rate: 0.05, mult: 3.2 }; }
  // 酸素が減ってくると、鼻上げの前にまずエアの泡の柱へ寄る
  if (E.gasp > 0 && E.air && E.stones.length && a.mode !== 'bubble') { let bx = E.stones[0]; for (const q of E.stones) if (Math.abs(q - a.x) < Math.abs(bx - a.x)) bx = q; return { ty: (yLo + yHi) / 2, rate: 0.03, mult: toward(bx + Math.sin(a.ph) * 20, 1.2) }; }
  // 稚魚：寄り集まって群れで動く（群れの真ん中へ寄り、少しずつずれて並ぶ）
  if (f.w < 10 && E.fryC && E.fryN > 2) { const cx = E.fryC.x + Math.sin(a.ph * 3) * 18, cy = E.fryC.y + Math.cos(a.ph * 5) * 10;
    if (Math.abs(cx - a.x) > 25) mult = toward(cx, Math.max(mult, 1.1)); return { ty: Math.min(yLo + (yHi - yLo) * 0.5, cy), rate: 0.03, mult }; }
  // 口で子育て中のメス：群れを離れて隅でじっと。口をもぐもぐさせて卵に水を送る
  if (f.brood > 0) { a.mode = 'hover'; a.mouth = 0.25 + 0.25 * Math.sin(t * 3 + a.ph); return { ty: yLo + (yHi - yLo) * 0.55, rate: 0.02, mult: toward(xHi - 10, Math.abs(xHi - 10 - a.x) > L * 0.5 ? 0.8 : 0.05) }; }
  // いちばん強いオス：底の左の一角をなわばりにして見張る。入ってきたオスは追い払い、メスの周りは回って誘う
  if (f === LN.domF) {
    const T0 = xLo, T1 = xLo + Math.max(110, L * 1.6), it = E.intr && E.intr.a !== a ? E.intr : null; a.dorsal = 1;
    if (it) { const dx = it.a.x - a.x, dy = it.a.y - a.y, d = Math.hypot(dx, dy);
      if (it.f.sex === 'f') { const cx = it.a.x + Math.cos(t * 1.6) * it.L * 0.9, cy = it.a.y + Math.sin(t * 1.6) * it.L * 0.35; return { ty: cy, rate: 0.05, mult: toward(cx, 1.3) }; } // 旋回して巣へ誘う
      if (d < L * 0.9) { if (!a.dispT) a.dispT = t; if (t - a.dispT > 0.8) { it.a.flee = t + 1.4; it.a.fleeDir = Math.sign(it.a.x - a.x) || 1; a.dispT = 0; } return { ty: it.a.y, rate: 0.04, mult: 0.15 }; } // 横を見せて尾で水を打つ（誇示）→ 相手が逃げる
      a.dispT = 0; return { ty: it.a.y, rate: 0.06, mult: toward(it.a.x, 2.6) }; } // 追いかける
    a.dispT = 0;
    if ((t + a.ph * 7) % 14 < 2.2) { // ときどき底を掘る（裸の底でも口でつつく真似をする）
      a.tilt += (0.8 - a.tilt) * Math.min(1, dt * 4); const dir = a.dirS ?? 1, mx = a.x + dir * L * 0.45, peck = Math.max(0, Math.sin(t * 7 + a.ph));
      if (peck > 0.95 && LN.puffs.length < 90 && Math.random() < 0.4) for (let j = 0; j < 3; j++) LN.puffs.push({ x: mx + (Math.random() - 0.5) * 6, y: E.pileTop(mx) - 1, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10, life: 1, c: Math.random() < E.pf ? 1 : 0 });
      return { ty: E.pileTop(mx) - Math.sin(0.8) * L * 0.45 - 2, rate: 0.05, mult: 0.05 }; }
    const gx = T0 + ((Math.sin(t * 0.25 + a.ph) + 1) / 2) * (T1 - T0); return { ty: yHi - (yHi - yLo) * 0.12, rate: 0.03, mult: toward(gx, 0.5) };
  }
  // ほかの成熟したオス：なわばりに入らない（端へよける）
  if (f.sex === 'm' && f.w >= 30 && LN.domF && E.terr && a.x < E.terr[1] && a.y > yLo + (yHi - yLo) * 0.5) return { ty: yLo + (yHi - yLo) * 0.3, rate: 0.03, mult: toward(E.terr[1] + L, Math.max(mult, 1)) };
  // 幼魚：ときどき壁のぬめり（バイオフィルム）をこそげる
  if (f.w >= 10 && f.w < 60 && ((t * 0.07 + a.ph) % 1) < 0.12) { const wx = a.x < (xLo + xHi) / 2 ? xLo : xHi; a.mouth = Math.max(0, Math.sin(t * 9 + a.ph)) * 0.8; return { ty, rate, mult: toward(wx, Math.abs(wx - a.x) > 4 ? 1 : 0.02) }; }
  return { ty, rate, mult };
}
// ---- 1コマ ----
function lnDraw(time) {
  const c = LN.cv, G = LN.g, t = time / 1000, dt = Math.min(0.05, Math.max(0.001, t - (LN.lt || t + -1 / 30))); LN.lt = t;
  const age = (time - LN.on0) / 1000, mo = age < 0.8 ? [16, 10, 6, 4, 3, 2][Math.min(5, (age / 0.13) | 0)] : 1; // つながる途中：粗いモザイク→鮮明
  let g = G, cw = c.width, ch = c.height;
  if (mo > 1) { const w2 = Math.max(8, Math.ceil(cw / mo)), h2 = Math.max(5, Math.ceil(ch / mo)); if (!LN.sm) { LN.sm = document.createElement('canvas'); LN.smg = LN.sm.getContext('2d'); } if (LN.sm.width !== w2 || LN.sm.height !== h2) { LN.sm.width = w2; LN.sm.height = h2; } g = LN.smg; cw = w2; ch = h2; }
  const sc = cw / LN.W; g.setTransform(sc, 0, 0, sc, 0, 0); LN.bud = mo > 1 ? 10 : 4; LN.dev = LN.cv.width / LN.W;
  lnScene(g, t, dt, sc);
  if (mo > 1) { G.setTransform(1, 0, 0, 1, 0, 0); G.imageSmoothingEnabled = false; G.drawImage(LN.sm, 0, 0, c.width, c.height); G.imageSmoothingEnabled = true; }
  // カメラの枠：四隅のかぎ・周辺減光・小さな文字（冷たく静かに）
  G.setTransform(c.width / LN.W, 0, 0, c.width / LN.W, 0, 0);
  if (!LN.vig) LN.vig = [lnLin(G, 0, 0, 0, 18, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, LN.H, 0, LN.H - 18, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 0, 24, 0, [[0, 'rgba(4,8,10,.45)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, LN.W, 0, LN.W - 24, 0, [[0, 'rgba(4,8,10,.45)'], [1, 'rgba(4,8,10,0)']])];
  G.fillStyle = LN.vig[0]; G.fillRect(0, 0, LN.W, 18); G.fillStyle = LN.vig[1]; G.fillRect(0, LN.H - 18, LN.W, 18); G.fillStyle = LN.vig[2]; G.fillRect(0, 0, 24, LN.H); G.fillStyle = LN.vig[3]; G.fillRect(LN.W - 24, 0, 24, LN.H); // 周辺を少し暗く（ふちの帯だけ）
  G.strokeStyle = 'rgba(200,215,220,.35)'; G.lineWidth = 0.8; G.beginPath();
  for (const [x, y, sx, sy] of [[8, 8, 1, 1], [LN.W - 8, 8, -1, 1], [8, LN.H - 8, 1, -1], [LN.W - 8, LN.H - 8, -1, -1]]) { G.moveTo(x, y + sy * 10); G.lineTo(x, y); G.lineTo(x + sx * 10, y); } G.stroke();
  const h = hourOf(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 60), NT = Math.max(1, S.tanks || 1);
  G.font = '500 7px ui-monospace,Menlo,monospace'; G.fillStyle = 'rgba(205,220,224,.62)'; G.textBaseline = 'top';
  G.fillText(`水中${NT > 1 ? ' ' + ((IBCV.ti || 0) + 1) : ''}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  ${(S.T || 0).toFixed(1)}℃`, 14, LN.H - 18);
  if (S.outage) { G.fillStyle = 'rgba(217,83,63,.8)'; G.fillText('停電', LN.W - 36, LN.H - 18); } else if (((t * 0.6) % 1) < 0.5) { G.fillStyle = 'rgba(127,208,160,.7)'; G.beginPath(); G.arc(LN.W - 18, LN.H - 14.5, 1.6, 0, 7); G.fill(); }
  if (mo > 1) { G.fillStyle = 'rgba(205,220,224,.55)'; G.fillText('接続中…', 14, LN.H - 28); }
}
function lnScene(g, t, dt, sc) {
  const W0 = LN.W, H0 = LN.H, NT = Math.max(1, S.tanks || 1), ti = Math.min(NT - 1, Math.max(0, IBCV.ti || 0));
  const lvl = Math.max(0.2, Math.min(1, S.vol / Math.max(1, S.cap))), surf = 16 + (1 - lvl) * 120, BOT = 212;
  const run = pumpRunning(S), air = airRunning(S), sleep = sleepLv(S);
  const lit = Math.min(1, sunPPFD(S) / 900 + (ledActive(S) ? 0.5 : 0) + 0.12), dark = Math.max(0, 0.75 - lit) / 0.75;
  const wP = (S.wPoop || 0) / NT, wF = (S.wFood || 0) / NT, waste = wP + wF, pf = waste > 0 ? wP / waste : 0.5;
  // 動かない背景（タンクの内側・水の色・奥の籠・底・差し込む光）は1枚の絵にしておき、変わったときだけ描き直す
  const no3 = typeof C === 'object' && C.no3 ? C.no3(S) * (typeof N_TO_NO3 === 'number' ? N_TO_NO3 : 4.43) : 40, nq = Math.round(Math.min(1, no3 / 300) * 8) / 8, lq = Math.round(Math.min(1, lit) * 4) / 4;
  const bk = [g.canvas.width, g.canvas.height, Math.round(surf), nq, lq].join('|');
  if (LN.bgk !== bk) { LN.bgk = bk; const B = LN.bg || (LN.bg = document.createElement('canvas')); B.width = g.canvas.width; B.height = g.canvas.height; const b = B.getContext('2d'); b.setTransform(sc, 0, 0, sc, 0, 0);
    // 水面より上：白いタンクの内側（籠の格子が透けて見える）
    b.fillStyle = '#7f8c90'; b.fillRect(0, 0, W0, surf); b.fillStyle = 'rgba(40,50,55,.35)'; for (let x = 18; x < W0; x += 52) b.fillRect(x, 0, 3, surf);
    // 水：硝酸が多いと少し緑がかる。上は明るく、下は暗い
    const base = lerpC('#3f8f9e', '#6e9a55', nq), hx = '#' + base.match(/\d+/g).map(v => (+v).toString(16).padStart(2, '0')).join('');
    b.fillStyle = lnLin(b, 0, surf, 0, H0, [[0, lerpC(hx, '#cfe9ee', 0.3)], [1, lerpC(hx, '#0e2f3a', 0.55)]]); b.fillRect(0, surf, W0, H0 - surf);
    b.strokeStyle = 'rgba(20,45,55,.18)'; b.lineWidth = 2; b.beginPath(); for (let x = 18; x < W0; x += 52) { b.moveTo(x, surf); b.lineTo(x, BOT); } for (let y = BOT - 46; y > surf; y -= 46) { b.moveTo(0, y); b.lineTo(W0, y); } b.stroke(); // 奥の籠の格子
    b.fillStyle = '#5f7378'; b.fillRect(0, BOT, W0, H0 - BOT); b.fillStyle = 'rgba(255,255,255,.12)'; b.fillRect(0, BOT, W0, 1.5); // タンクの底（白い樹脂）
    if (lq > 0.2) { b.fillStyle = lnLin(b, 0, surf, 0, BOT, [[0, `rgba(255,255,255,${(0.09 * lq).toFixed(3)})`], [1, 'rgba(255,255,255,0)']]); b.beginPath(); // 差し込む光の筋
      for (let i = 0; i < 6; i++) { const sx = 30 + i * 62 + Math.sin(i * 2.1) * 10; b.moveTo(sx, surf); b.lineTo(sx + 14, surf); b.lineTo(sx + 34, BOT); b.lineTo(sx + 12, BOT); } b.fill(); }
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(LN.bg, 0, 0); g.restore();
  if (lit > 0.2) { // 底の光のゆらめき
    g.strokeStyle = `rgba(255,255,255,${(0.1 * lit).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath();
    for (let i = 0; i < 8; i++) { const yy = BOT - 4 - (i % 3) * 4; for (let k = 0; k <= 10; k++) { const xx = 8 + i * 48 + k * 4, y2 = yy + Math.sin(t * 1.6 + i + k * 0.9) * 2; k ? g.lineTo(xx, y2) : g.moveTo(xx, y2); } } g.stroke();
  }
  // 底の山：下はフンの暗い沈殿、上に食べ残しの橙の粒。吸い込み口のまわりは吸われて浅い
  const pileH = Math.min(34, Math.max(0, Math.sqrt(waste) - 1) * 1.9);
  const pileTop = px => { if (pileH < 0.5) return BOT; const edge = Math.min(1, px / 40, Math.max(0, LN_PIPE - 14 - px) / 60), bump = 0.72 + 0.16 * Math.sin(px * 0.045) + 0.12 * Math.sin(px * 0.13 + 1.7); return BOT - pileH * bump * Math.sqrt(Math.max(0, edge)); };
  if (pileH < 0.5 && waste > 0.2) { const n = Math.min(40, Math.ceil(waste * 12)); for (let i = 0; i < n; i++) { const px = 8 + ((i * 53.1) % (LN_PIPE - 30)); g.fillStyle = i % 3 ? 'rgba(40,36,30,.7)' : '#9c6a33'; g.fillRect(px, BOT - 1 - (i % 2), i % 3 ? 1.5 : 2.5, 1.5); } }
  if (pileH >= 0.5) {
    const pq = Math.round(pf * 4) / 4;
    g.fillStyle = lnGrad(g, 'pile' + pq + '|' + Math.round(pileH / 2), () => lnLin(g, 0, BOT - pileH, 0, BOT, [[0, lerpC(waste > 60 ? '#6e5a2c' : '#8a5a2b', '#3d3a33', pq)], [1, lerpC('#3a2814', '#24221e', pq)]]));
    g.beginPath(); g.moveTo(0, BOT); for (let px = 0; px <= LN_PIPE; px += 6) g.lineTo(px, pileTop(px)); g.lineTo(LN_PIPE, BOT); g.closePath(); g.fill();
    const np = Math.min(140, Math.ceil(wP * 3)); g.fillStyle = 'rgba(40,36,30,.8)';
    for (let i = 0; i < np; i++) { const px = 6 + ((i * 29.3) % (LN_PIPE - 20)), py = pileTop(px) + 1 + ((i * 7) % Math.max(2, pileH * 0.9)); g.fillRect(px, py, i % 5 ? 1.5 : 3, 1.2); }
    const nf = Math.min(160, Math.ceil(wF * 4));
    for (let i = 0; i < nf; i++) { const px = 6 + ((i * 37.7) % (LN_PIPE - 20)), py = pileTop(px) + ((i * 13) % Math.max(2, pileH * 0.5)); g.fillStyle = i % 3 ? '#9c6a33' : '#b77d3d'; g.fillRect(px, py, 3, 2.2); }
    if (waste > 60) { // カビ（白い綿）
      g.strokeStyle = 'rgba(240,240,232,.6)'; g.lineWidth = 1; g.beginPath(); const m = Math.min(60, Math.floor((waste - 60) / 4));
      for (let i = 0; i < m; i++) { const px = 10 + ((i * 61.3) % (LN_PIPE - 40)), py = pileTop(px), len = 4 + (i % 5) * 2 + Math.min(14, waste / 30); g.moveTo(px, py); g.quadraticCurveTo(px + Math.sin(t * 1.3 + i) * 4, py - len / 2, px + Math.sin(t + i) * 3, py - len); } g.stroke(); }
    if (waste > 150) { g.fillStyle = 'rgba(70,60,30,.55)'; g.beginPath(); const m = Math.min(24, Math.floor((waste - 150) / 8)); // 腐敗ガスの泡
      for (let i = 0; i < m; i++) { const px = 20 + ((i * 89.1) % (LN_PIPE - 60)), py0 = pileTop(px), span = Math.max(10, py0 - surf), yy = py0 - ((t * (14 + i % 7) + i * 31) % span), r = 1.5 + (i % 3), x2 = px + Math.sin(t * 2 + i) * 3; g.moveTo(x2 + r, yy); g.arc(x2, yy, r, 0, 7); } g.fill(); }
  }
  // カキ殻：砕いたカキ殻（1〜3cmの薄いかけら）をネット袋に詰めて、タンクの底の左に沈めてある（10kg＝1袋）。lnShell
  lnShell(g, t, BOT, ti, NT, waste);
  // 吸い込み管（右）：底の口からフンと食べ残しを吸って、上の管で分離層へ。ポンプが動くと流れが見える
  const PX = LN_PIPE, mouthY = BOT - 10;
  if (run && waste > 0.3) { // 床の上をすべって口へ寄っていく粒
    const m = Math.min(50, 8 + Math.ceil(Math.sqrt(waste) * 4)); g.beginPath();
    for (let i = 0; i < m; i++) { const h1 = ((i * 0.6180339) % 1), u = (t * (0.18 + 0.12 * ((i * 0.37) % 1)) + h1) % 1, d0 = 30 + h1 * 110, d = d0 * Math.pow(1 - u, 1.4), x = PX - 2 - d, y = Math.min(pileTop(Math.max(0, x)), BOT) - 1 - Math.pow(u, 6) * (BOT - mouthY - 2) - Math.sin(u * 9 + i) * 0.8;
      g.rect(x, y, i % 3 ? 2 : 3, 1.8); }
    g.fillStyle = 'rgba(48,36,24,.95)'; g.fill();
    g.strokeStyle = 'rgba(220,235,240,.12)'; g.lineWidth = 0.8; g.beginPath(); // 口へ向かう水の筋
    for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i * 0.25) % 1, x0 = PX - 70 + ph * 50; g.moveTo(x0, BOT - 3 - i * 2); g.quadraticCurveTo(PX - 14, BOT - 4 - i * 2, PX - 4, mouthY + 4); } g.stroke();
  }
  g.fillStyle = 'rgba(150,165,170,.5)'; g.fillRect(PX - 6, 0, 12, mouthY); // 管（半透明の灰）
  g.fillStyle = 'rgba(40,55,60,.55)'; g.fillRect(PX - 4, 0, 8, mouthY);
  g.fillStyle = '#6f7a80'; g.beginPath(); g.moveTo(PX - 6, mouthY - 2); g.lineTo(PX + 6, mouthY - 2); g.lineTo(PX + 11, mouthY + 4); g.lineTo(PX - 11, mouthY + 4); g.closePath(); g.fill(); // 口の広がり
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(PX - 6, 0, 1.5, mouthY);
  if (run) { const m = Math.min(26, 5 + Math.ceil(Math.sqrt(waste) * 2.5)); g.fillStyle = 'rgba(70,52,34,.9)'; g.beginPath(); // 管の中を昇るフン
    for (let i = 0; i < m; i++) { const u = ((i * 0.7548) % 1 + t * 0.55) % 1, y = mouthY - u * (mouthY + 6); g.rect(PX - 3 + ((i * 3) % 6), y, i % 2 ? 1.5 : 2.2, i % 3 ? 2 : 3); } g.fill(); }
  // ヒーター（左のガラス管）
  if (S.eq.heater) { const on = !S.outage && (S.eq.heatpump ? S.backupOn : S.heaterOn), hx = 14;
    g.fillStyle = 'rgba(220,235,240,.45)'; g.fillRect(hx, surf - 10, 7, BOT - surf - 20); g.fillStyle = '#2d3438'; g.fillRect(hx - 1, surf - 16, 9, 8);
    g.strokeStyle = on ? 'rgba(255,120,40,.9)' : 'rgba(120,130,135,.8)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 10; i++) { const y = BOT - 60 + i * 4; g.moveTo(hx + 1.5, y); g.lineTo(hx + 5.5, y + 2); } g.stroke();
    if (on) { g.fillStyle = 'rgba(255,140,60,.08)'; g.beginPath(); g.ellipse(hx + 3.5, BOT - 42, 10, 26, 0, 0, 7); g.fill(); } }
  // エアストーンと泡の柱：上がるほど広がり、ゆらゆら
  const ns = Math.max(1, Math.round((S.airStones || 3) / NT + 0.4)), stones = ns === 1 ? [190] : ns === 2 ? [130, 250] : [100, 190, 280];
  const lpm = air ? airLpm(S) / NT / ns : 0;
  for (const sx of stones) {
    g.strokeStyle = 'rgba(190,210,220,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx + 7, BOT - 5); g.quadraticCurveTo(sx + 20, BOT - 8, sx + 24, BOT - 30); g.lineTo(sx + 24, 0); g.stroke(); // チューブ
    g.fillStyle = '#6f7a80'; g.fillRect(sx - 8, BOT - 7, 16, 5); g.fillStyle = '#8b959a'; g.fillRect(sx - 8, BOT - 7, 16, 1.2);
    if (air) {
      const n = Math.min(70, Math.round(24 + lpm * 2.5)), span = Math.max(20, BOT - 8 - surf);
      for (let b = 0; b < 3; b++) { g.fillStyle = `rgba(255,255,255,${[0.85, 0.65, 0.45][b]})`; g.beginPath();
        for (let kk = b; kk < n; kk += 3) { const sp = 55 + (kk * 37 % 40), prog = ((t * sp + kk * 19.7 + sx) % span) / span; if (Math.floor(prog * 3) !== b) continue;
          const by = BOT - 8 - prog * span, spread = 3 + prog * (10 + Math.min(30, lpm)), bx = sx + Math.sin(kk * 12.9 + sx) * spread + Math.sin(t * 4 + kk) * 1.2, r = 0.6 + (kk % 4) * 0.3 + prog * 0.5;
          g.moveTo(bx + r, by); g.arc(bx, by, r, 0, 7); } g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(sx, BOT - 8, 11, 4, 0, 0, 7); g.fill(); // 吹き出し口のもや
      g.strokeStyle = 'rgba(240,250,255,.5)'; g.lineWidth = 1; g.beginPath(); for (let j = 0; j < 3; j++) { const ph = (t * 1.8 + j / 3) % 1; g.moveTo(sx - 4 - ph * 14, surf + 0.5); g.ellipse(sx, surf + 0.5, 4 + ph * 14, 1 + ph * 2, 0, Math.PI, 0); } g.stroke(); // 水面の泡立ち
    }
  }
  // 餌：増えた分だけ上から降ってきて、しばらく浮いてから沈む。沈む餌はすぐ沈む
  const food = (S.food || 0) / NT, foodS = (S.foodS || 0) / NT;
  const spawn = (gr, floatT) => { const n = Math.max(6, Math.min(140 - LN.pel.length, Math.ceil(gr * 4))), cx = 60 + Math.random() * (LN_PIPE - 160);
    for (let i = 0; i < n && LN.pel.length < 140; i++) LN.pel.push({ x: cx + (Math.random() - 0.5) * 130, y: -4 - Math.random() * 30, vy: 20 + Math.random() * 40, air: true, float: floatT ? 2 + Math.random() * floatT : 0, sw: Math.random() * 6 }); };
  if (LN.lastFood != null && food > LN.lastFood + 0.02) { const n0 = LN.pel.length, add = food - LN.lastFood; spawn(add, 10);
    const lvF = S.t - (S.bsfDropT ?? -99) < 2 ? Math.min(1, (S.bsfDrop || 0) / Math.max(0.01, add * NT)) : 0;
    if (lvF > 0) { // 幼虫は1匹ずつ大きいので数は少なめ（多くても20匹）。その分のペレットは減らす
      const nNew = LN.pel.length - n0, nLv = Math.max(3, Math.min(20, Math.round(nNew * lvF * 0.25))), nKeep = Math.round(nNew * (1 - lvF));
      LN.pel.length = n0 + nKeep; for (let i = 0; i < nLv; i++) LN.pel.push({ x: 40 + Math.random() * (LN_PIPE - 80), y: -4 - Math.random() * 40, vy: 15 + Math.random() * 30, air: true, float: 0, sw: Math.random() * 6, lv: true, len: 5 + Math.random() * 1.5 }); // 実物は1.5〜2cm
      S.bsfDrop = 0; LN.lvAt = t; } }
  LN.lastFood = food;
  if (LN.lastFoodS != null && foodS > LN.lastFoodS + 0.02) spawn(foodS - LN.lastFoodS, 0); LN.lastFoodS = foodS;
  const wpel = [];
  for (let i = LN.pel.length - 1; i >= 0; i--) { const p = LN.pel[i];
    if (p.eaten) { LN.pel.splice(i, 1); LN.spl.push({ x: p.x, y: p.y, t: 0, s: p.y < surf + 4 }); continue; }
    if (p.lv && !p.air && p.y >= pileTop(p.x) - 2) { p.y = pileTop(p.x) - 2; p.x += Math.sin(t * 3 + p.sw) * 3 * dt; if (!p.air) wpel.push(p); continue; } // 底に落ちても、しばらくくねくね動いている
    if (p.air) { p.vy += 300 * dt; p.y += p.vy * dt; if (p.y >= surf) { p.air = false; p.y = surf + 1; p.vy = p.float > 0 ? 0 : 6; LN.spl.push({ x: p.x, y: surf, t: 0, s: true }); } }
    else if (p.float > 0 && food > 0.01) { p.float -= dt; p.y = surf + 1.5 + p.sw * 0.25 + Math.sin(t * 2 + p.sw) * 0.4; p.x += Math.sin(t * 0.7 + p.sw) * 3 * dt; }
    else { p.vy = Math.min(p.lv ? 9 : 16, p.vy + 6 * dt); p.y += p.vy * dt; if (p.lv) p.x += Math.sin(t * 7 + p.sw) * 6 * dt; p.x += Math.sin(t * 2 + p.sw) * 4 * dt; if (p.y >= pileTop(p.x)) { LN.pel.splice(i, 1); continue; } }
    if (!p.air) wpel.push(p);
  }
  // 魚：写る数は匹数から（多くても28匹）。奥の魚は小さく薄く
  const alive = S.fish.filter(f => !f.dead).filter(f => tankOf(S, f) === ti), nShow = Math.min(alive.length, 6 + Math.round(Math.sqrt(alive.length) * 2.2), 24);
  const gasp = S.outage || S.DO < 4.5 ? Math.max(0, Math.min(1, (4.5 - S.DO) / 2.5)) : 0;
  const E = { lvs: wpel.filter(p => p.lv), top: surf + 4, bot: BOT - 8, surf, pileTop, pel: wpel, gasp, sleep, bfood: wF > 0.3 || waste > 3, pf, air, stones, lit, cold: Math.max(0, Math.min(1, (22 - S.T) / 5)) };
  { // いちばん大きく元気な成熟オスが、暖かいとき（22℃〜）だけなわばりを持つ
    let dm = null; if (S.T >= 22) for (const f of alive) if (f.sp === 'tilapia' && f.sex === 'm' && f.w >= 30 && f.hp > 50 && (!dm || f.w > dm.w)) dm = f; LN.domF = dm;
    const prev = LN.prev || [], dA = dm && LN.st.get(dm), fr = prev.filter(p => p.f.w < 10);
    E.fryN = fr.length; E.fryC = fr.length ? { x: fr.reduce((s2, p) => s2 + p.a.x, 0) / fr.length, y: fr.reduce((s2, p) => s2 + p.a.y, 0) / fr.length } : null;
    if (dA) { const L0 = dA.L || 60, T1 = 10 + L0 * 0.55 + Math.max(110, L0 * 1.6); E.terr = [0, T1]; E.intr = prev.find(p => p.f !== dm && p.f.w >= 30 && !(p.f.brood > 0) && p.a.x < T1 && p.a.y > surf + (BOT - surf) * 0.5 && !((p.a.flee || 0) > t)) || null; } }
  // 写す魚を選ぶ：稚魚（10g未満）も必ず何匹か入れる（大きい魚だけで画面が埋まって、生まれた稚魚が見えなかった）
  const small = alive.filter(f => f.w < 10), large = alive.filter(f => f.w >= 10), nS = Math.min(small.length, Math.max(small.length ? 5 : 0, Math.round(nShow * small.length / Math.max(1, alive.length)))), nL = Math.min(large.length, nShow - nS);
  const pick = [...Array.from({ length: nS }, (_, i) => small[Math.floor(i * small.length / nS)]), ...Array.from({ length: nL }, (_, i) => large[Math.floor(i * large.length / nL)])];
  const shown = []; LN.rip.length = 0; let area = 0;
  for (let i = 0; i < nShow; i++) { if (area > LN.W * (BOT - surf) * 0.9) break; /* 大きい魚ばかりなら写る数を減らす */ const f = pick[i]; if (!f) break;
    let a = LN.st.get(f); if (!a) { a = { x: 40 + Math.random() * (LN_PIPE - 80), y: surf + 20 + Math.random() * (BOT - surf - 50), vx: (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 14), ph: Math.random() * 6, z: 0.35 + Math.random() * 0.65, tough: Math.random(), pi: (Math.random() * 997) | 0 }; LN.st.set(f, a); }
    if (f.w < 10 && !a.zFry) { a.zFry = 1; a.z = 0.75 + Math.random() * 0.25; } // 稚魚は水面近く・壁ぎわ＝カメラの手前に寄せて見えるように
    const L = Math.max(f.w < 10 ? 9 : 8, Math.min(180, fishLen(f) * LN_PXCM) * (0.55 + 0.45 * a.z)); a.L = L; a.vx = Math.sign(a.vx || 1) * Math.max(9, (0.35 + (a.pi % 10) * 0.03) * L) * (f.w < 10 ? 1.4 : 1); // ふだんは体長の0.35〜0.65倍/秒（稚魚はせわしない）
    lnMove(f, a, L, t, dt, E); shown.push({ f, a, L }); area += L * L * 0.3;
  }
  LN.prev = shown.slice(); shown.sort((p, q) => p.a.z - q.a.z);
  if (lit > 0.25) { g.fillStyle = `rgba(15,25,22,${(0.16 * lit).toFixed(3)})`; g.beginPath(); for (const { a, L } of shown) { const d = Math.max(0, BOT - a.y), sx = a.x + d * 0.1, rx = L * 0.42 * (1 + d / 300); g.moveTo(sx + rx, BOT + 1); g.ellipse(sx, BOT + 1, rx, L * 0.06, 0, 0, 7); } g.fill(); } // 底に落ちる影
  for (const { f, a, L } of shown) {
    lnFish(g, a.x, a.y, L, (a.dirS ?? (a.vx < 0 ? -1 : 1)), f, a, a.tilt || 0, a.mouth || 0, lit, LN.dev);
    // フン：よく食べた魚ほど出す。尻の後ろに細い糸がぶら下がり、切れて沈む
    if (LN.poops.length < 60 && Math.random() < dt * 0.04 * ((f.sat || 0) > 0.2 ? 1 : 0.15) * Math.min(1, L / 40 + 0.3)) { const dir = (a.dirS ?? (a.vx < 0 ? -1 : 1)); LN.poops.push({ a, dx: L * 0.4, dy: L * 0.16, x: a.x - dir * L * 0.4, y: a.y + L * 0.16, L: 2 + L * 0.14, hang: 0.6 + Math.random() * 0.8, ph: Math.random() * 6, z: a.z }); }
  }
  // 死んだ魚：腹を上にして水面に
  S.fish.filter(f => f.dead).filter(f => tankOf(S, f) === ti).slice(0, 8).forEach((f, j) => { let a = LN.st.get(f); if (!a) { a = { x: 40 + ((j * 97) % (LN_PIPE - 80)), z: 0.9, face: j % 2 ? 1 : -1, vx: j % 2 ? 1 : -1 }; LN.st.set(f, a); }
    const L = Math.max(8, Math.min(180, fishLen(f) * LN_PXCM)) * 0.9; a.x += Math.sin(t * 0.3 + j) * 2 * dt; lnFish(g, a.x, surf + L * 0.12, L, a.vx, f, a, 0.05, 0, lit, LN.dev); });
  // つついて舞い上がった粒
  for (let i = LN.puffs.length - 1; i >= 0; i--) { const p = LN.puffs[i]; p.life -= dt * 1.2; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= Math.pow(0.1, dt); p.vx *= Math.pow(0.1, dt); if (p.life <= 0) { LN.puffs.splice(i, 1); continue; }
    g.fillStyle = p.c ? `rgba(55,46,36,${(p.life * 0.8).toFixed(2)})` : `rgba(140,95,45,${(p.life * 0.8).toFixed(2)})`; g.fillRect(p.x, p.y, 2.2, 2.2); }
  // フンの糸：魚にぶら下がる → 切れて沈む → ポンプが動いていれば底で吸い込み口へ流される
  g.lineCap = 'round';
  for (let i = LN.poops.length - 1; i >= 0; i--) { const q = LN.poops[i];
    if (q.hang > 0) { q.hang -= dt; const dir = q.a.dirS ?? (q.a.vx < 0 ? -1 : 1); q.x = q.a.x - dir * q.dx; q.y = q.a.y + q.dy; }
    else { q.y += 12 * dt; q.x += Math.sin(t * 1.5 + q.ph) * 6 * dt; q.age = (q.age || 0) + dt; if (run && q.y > BOT - 60) q.x += Math.min(30, (PX - q.x) * 0.25) * dt; }
    if (q.y >= pileTop(q.x) - 2 || (run && q.x > PX - 10 && q.y > mouthY - 6) || q.age > 14) { LN.poops.splice(i, 1); continue; }
    g.strokeStyle = 'rgba(52,50,38,.9)'; g.lineWidth = 1.2 * (0.6 + 0.4 * q.z); g.beginPath();
    for (let k = 0; k <= 4; k++) { const u = k / 4, x = q.x + Math.sin(t * 3 + q.ph + u * 4) * 0.8 * (q.hang > 0 ? u : 1), y = q.y + u * q.L; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.lineCap = 'butt';
  // 浮いている・沈んでいく餌
  g.fillStyle = '#a8702f'; g.beginPath(); for (const p of LN.pel) if (!p.lv) g.rect(p.x, p.y, 3, 2.4); g.fill();
  { const lv = LN.pel.filter(p => p.lv); if (lv.length) { g.lineCap = 'round';
    for (const [w, c] of [[2.4, '#c9bc94'], [1.6, '#f1ead3']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath();
      for (const p of lv) { const L2 = p.len || 6, wq = Math.sin(t * 9 + p.sw * 3) * 0.9; g.moveTo(p.x - L2 / 2, p.y + Math.sin(wq) * 1.2);
        for (let k = 1; k <= 4; k++) { const u = k / 4; g.lineTo(p.x - L2 / 2 + L2 * u, p.y + Math.sin(wq + u * 3.2) * 1.4 * (1 - Math.abs(u - 0.5))); } } g.stroke(); }
    g.fillStyle = '#3a2a1c'; g.beginPath(); for (const p of lv) { const L2 = p.len || 6; g.rect(p.x + L2 / 2 - 0.6, p.y - 0.6 + Math.sin(Math.sin(t * 9 + p.sw * 3) * 0.9 + 3.2) * 0, 1.2, 1.2); } g.fill(); // 黒っぽい頭
    g.lineCap = 'butt'; } }
  // 鼻上げの波紋と口から出る泡
  if (LN.rip.length) { g.lineWidth = 1.2;
    for (let j = 0; j < 2; j++) for (const r of LN.rip.slice(0, 16)) { const ph = (t * 1.4 + r.ph + j * 0.5) % 1; g.strokeStyle = `rgba(235,250,255,${((1 - ph) * 0.8).toFixed(2)})`; g.beginPath(); g.ellipse(r.x, surf, 3 + ph * 16, 1 + ph * 3, 0, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); for (const r of LN.rip.slice(0, 16)) { const bp = (t * 2 + r.ph) % 1, x = r.x + Math.sin(r.ph) * 4, y = surf - 2 - bp * 6, rr = 1.6 * (1 - bp) + 0.5; g.moveTo(x + rr, y); g.arc(x, y, rr, 0, 7); } g.fill(); }
  // しぶき（粒が落ちた所・食いついた所）
  g.lineWidth = 0.8;
  for (let i = LN.spl.length - 1; i >= 0; i--) { const s = LN.spl[i]; s.t += dt; const a2 = s.t / 0.5; if (a2 >= 1 || LN.spl.length > 60) { LN.spl.splice(i, 1); continue; }
    g.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - a2)).toFixed(2)})`; g.beginPath(); if (s.s) g.ellipse(s.x, surf, 1 + a2 * 7, 0.5 + a2 * 2, 0, 0, 7); else g.arc(s.x, s.y, 1 + a2 * 4, 0, 7); g.stroke(); }
  // 漂う細かい浮遊物
  g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); for (let i = 0; i < 24; i++) { const px = 8 + ((i * 61.7 + t * (1.5 + i % 3)) % (W0 - 16)), py = surf + 6 + ((i * 37.3 + Math.sin(t * 0.4 + i) * 8 + t * 1.2) % Math.max(10, BOT - 14 - surf)); g.rect(px, py, 1.1, 1.1); } g.fill();
  // 白濁・アオコ・汚れの濁り
  const wh = H0 - surf;
  if ((S.cloud || 0) > 0.03) { g.fillStyle = `rgba(236,238,230,${Math.min(0.7, S.cloud * 0.9).toFixed(2)})`; g.fillRect(0, surf, W0, wh); }
  if ((S.green || 0) > 0.03) { g.fillStyle = `rgba(70,140,60,${Math.min(0.65, S.green * 0.8).toFixed(2)})`; g.fillRect(0, surf, W0, wh); }
  const murk = Math.min(0.6, waste / 400);
  if (murk > 0.03) { g.fillStyle = `rgba(104,88,44,${murk.toFixed(2)})`; g.fillRect(0, surf, W0, wh); g.fillStyle = `rgba(170,140,80,${Math.min(0.9, murk + 0.2).toFixed(2)})`; g.beginPath();
    for (let i = 0, n = Math.min(120, Math.floor(waste / 3)); i < n; i++) { const px = (i * 47.3 + t * (3 + i % 4)) % W0, py = surf + ((i * 29.7 + Math.sin(t * 0.5 + i) * 6) % wh); g.rect(px, py, 1.6, 1.6); } g.fill(); }
  // 水面：ゆれる線と、下で流れるきらめき
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, surf, W0, 5);
  g.strokeStyle = 'rgba(235,250,255,.7)'; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k <= W0; k += 8) { const y = surf + Math.sin(t * 2 + k * 0.08) * 0.9; k ? g.lineTo(k, y) : g.moveTo(k, y); } g.stroke();
  // 夜・暗いとき：映像を暗く
  if (dark > 0.02) { g.fillStyle = `rgba(4,10,14,${(0.6 * dark).toFixed(2)})`; g.fillRect(0, 0, W0, H0); }
  const nm = document.querySelector('#cd-vis .nm'); if (nm) nm.textContent = `水中カメラ　${alive.length}匹のうち${shown.length}匹${S.outage ? '・停電' : run ? '' : '・ポンプ停止'}${gasp > 0.2 ? '・鼻上げ' : ''}${performance.now() - LN.on0 < 6000 ? '　タップで戻る' : ''}`;
}
(function lnLoop(time) { requestAnimationFrame(lnLoop); if (!LN.cv || LN.cv.hidden || typeof S !== 'object' || !S || !isMain(S) || document.hidden) return; if (time - LN.last < 30) return; LN.last = time;
  const t0 = performance.now(); lnDraw(time); const ms = performance.now() - t0; LN.ms = LN.ms ? LN.ms * 0.95 + ms * 0.05 : ms; LN.n++; })(0);

// ===== カキ殻の袋（2026-12-11）=====
// 実物：カキ殻は砕いて1〜3cmの薄い板状のかけらにしたもの。外側は灰色〜紫がかった茶色で、木の年輪のような成長の筋（層）が重なり、
// 縁は薄く欠けてぎざぎざ。内側は白くつやがない。玉ねぎ袋のような菱形の目のネット袋（オレンジや白）に詰めて、口を結んで沈める。
// 水の中では表面に菌の膜がついて薄茶色にくすみ、pHが7を切ると少しずつ溶けて角が丸く、白っぽく粉をふいたようになる。袋は中身が減るとしぼむ。
function lnShell(g, t, BOT, ti, NT, waste) {
  const kg = (S.shell || 0) / 1000; if (kg <= 0.01) return;
  const bags = Math.ceil(kg / 10 - 1e-6), mine = []; for (let i = ti; i < bags; i += NT) mine.push(i); if (!mine.length) return;
  const H = (k) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const film = Math.min(0.55, 0.18 + waste / 300); // 菌の膜・沈殿でくすむ
  mine.forEach((bi, j) => {
    const fill = bi === bags - 1 ? Math.max(0.15, (kg - (bags - 1) * 10) / 10) : 1; // 最後の袋は溶けた分だけしぼむ
    const w = 46 + 26 * Math.sqrt(fill), h = 18 + 20 * Math.sqrt(fill), cx = 96 + j * 72 + w / 2, by = BOT;
    const sway = Math.sin(t * 0.7 + bi) * 0.6;
    // 袋の形：底は平ら、上はなだらかに盛り上がる（中身がかけらなのでごつごつ）
    const pts = []; for (let k = 0; k <= 18; k++) { const u = k / 18, x = cx - w / 2 + u * w, top = by - h * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.9 + 0.1 * H(bi * 31 + k)); pts.push([x, top]); }
    g.save(); g.beginPath(); g.moveTo(cx - w / 2, by); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(cx + w / 2, by); g.closePath();
    g.fillStyle = 'rgba(20,30,32,.45)'; g.fill(); g.clip();
    // かけら：奥から手前へ重ねる。外側（灰紫〜茶、成長の筋）と内側（白）が混ざる
    const n = Math.round(26 + 34 * fill);
    for (let q = 0; q < n; q++) { const r = H(bi * 97 + q), r2 = H(bi * 53 + q * 7), r3 = H(q * 13 + bi), x = cx - w / 2 + 3 + r * (w - 6), y = by - 2 - r2 * h * 0.95;
      const sz = 4 + r3 * 5.5, ang = r * 6.28, ins = r2 > 0.62, nv = 6, P = [];
      for (let v = 0; v < nv; v++) { const a = ang + v / nv * 6.28, rr = sz * (v % 2 ? 0.55 + 0.25 * H(q + v * 3) : 0.85 + 0.2 * H(q * 2 + v)); P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.62]); } // 平たく、縁はぎざぎざ
      const base = ins ? '#e4e1d6' : ['#9d9488', '#8f8492', '#a89a86', '#7e7a74'][q % 4];
      g.fillStyle = lerpC(base, '#7a6a48', film * (0.6 + 0.4 * r3)); g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(30,32,30,.55)'; g.lineWidth = 0.7; g.stroke();
      if (!ins) { g.strokeStyle = 'rgba(235,230,215,.35)'; g.lineWidth = 0.5; g.beginPath(); for (let l = 1; l <= 2; l++) { const k2 = 0.35 * l; g.moveTo(P[0][0] + (x - P[0][0]) * k2, P[0][1] + (y - P[0][1]) * k2); g.quadraticCurveTo(x, y - sz * 0.15 * l, P[3][0] + (x - P[3][0]) * k2, P[3][1] + (y - P[3][1]) * k2); } g.stroke(); } // 成長の筋（層）
      else { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(x - sz * 0.15, y - sz * 0.1, sz * 0.3, sz * 0.12, ang, 0, 6.28); g.fill(); } }
    // ネット：菱形の目（オレンジ）。袋の形に沿って斜めに2方向
    g.strokeStyle = 'rgba(214,120,52,.75)'; g.lineWidth = 0.8; g.beginPath();
    for (let x0 = cx - w / 2 - h; x0 < cx + w / 2 + h; x0 += 7) { g.moveTo(x0, by); g.lineTo(x0 + h * 1.1, by - h * 1.1); g.moveTo(x0, by - h * 1.1); g.lineTo(x0 + h * 1.1, by); } g.stroke();
    g.restore();
    g.strokeStyle = 'rgba(214,120,52,.9)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(cx - w / 2, by); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(cx + w / 2, by); g.stroke(); // 袋のふち
    // 口を結んだ所と、ひもの端（水の流れで少しゆれる）
    const kx = pts[9][0], ky = pts[9][1]; g.fillStyle = '#c86a2e'; g.beginPath(); g.ellipse(kx, ky - 1.5, 3, 2.2, 0, 0, 6.28); g.fill();
    g.strokeStyle = 'rgba(214,120,52,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(kx, ky - 3); g.quadraticCurveTo(kx + 4 + sway * 2, ky - 9, kx + 2 + sway * 4, ky - 15); g.moveTo(kx, ky - 3); g.quadraticCurveTo(kx - 3 + sway, ky - 8, kx - 5 + sway * 3, ky - 11); g.stroke();
    if (S.ph != null ? S.ph < 7 : (typeof pH === 'function' && pH(S) < 7)) { g.fillStyle = 'rgba(240,240,232,.5)'; for (let q = 0; q < 5; q++) { const ph2 = (t * 0.25 + q / 5 + bi * 0.13) % 1; g.fillRect(kx - 12 + q * 6 + Math.sin(t + q) * 2, ky - 4 - ph2 * 20, 1.2, 1.2); } } // 溶けているとき：白い粉がかすかに舞う
  });
}
