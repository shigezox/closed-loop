// ===== 栽培槽のアップ — 線画（本編、2026-12-11） =====
// 本編でロボットがベッドをのぞくアップを、ドット絵（bedpx.js）から線画に替える。水中カメラ（line.js）・分離層など（line2.js）と同じ作り：
// cd-vis の中に自分の画布を置き、fit で大きさを合わせ、自分のループで描く。ドット絵の場面（bedpx）へ行くところを lbed へ振り替える。
// 見せる状態はドット絵と同じ（同じ S の値を読み、状態のまとめは bedpxState を使う）。見た目だけで、計算には触らない。セーブもしない。
// 座標は 192×108 の升目。暗い背景に細い淡い線で描く。黄ばみ・寒さ・暑さ・枯れは線の色、しおれは垂れと線の細さ、
// 害虫・斑・焼けはまばらな点。タップはほかのアップと同じく、どこでも全景へ戻る（ロボの「全景へ戻る」がそのまま受け取る）。
const LB = { cv: null, g: null, W: 192, H: 108, last: 0, lt: 0, on0: 0, bg: null, bgk: '', wet: null, wetk: '', pl: null, plk: '', vig: null, balls: null };
function lbShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'lbed'; }
function lbEnsure() {
  if (LB.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;touch-action:pan-y;border-radius:6px';
  vis.insertBefore(c, vis.querySelector('.osd')); LB.cv = c; LB.g = c.getContext('2d');
}
CARD_CAMS.push({ id: 'lbed', name: '栽培槽', px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === 'lbed'), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; lbEnsure(); const c = LB.cv; if (!c) return;
  const on = lbShown(), was = !c.hidden; c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * LB.H / LB.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * LB.W / LB.H); }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px'; LB.vig = null; LB.bgk = ''; LB.wetk = ''; LB.plk = '';
  if (!was) { LB.on0 = performance.now(); LB.lt = 0; }
}; }
// 本編の栽培槽は線画だけ：ドット絵のベッドへ行くところを振り替える（どのベッドかは robot.js が BEDV.bi に入れる）
{ const _c = cardsCamTo; cardsCamTo = function (id) { if (id === 'bedpx' && typeof S === 'object' && S && isMain(S) && typeof ROBOT === 'object') { ROBOT.peek = 'lbed'; id = 'lbed'; } return _c(id); }; }

// ---- 部品 ----
const lbC01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function lbBi() { const NB = Math.max(1, S.slots || 1); return Math.max(0, Math.min(NB - 1, (typeof BEDV === 'object' && BEDV.bi) || 0)); }
// 線の色：健康な緑から、黄ばみ・寒さの紫・暑さの褪せ・枯れの茶へ寄せる。育成LEDの下では赤紫がかる
function lbCol(y, cold, hot, dead, lit) {
  let c = zenMix('#8fc77e', '#e2d46c', lbC01(y));
  if (cold > 0.05) c = zenMix(c, '#ad8fd0', lbC01(cold) * 0.55);
  if (hot > 0.05) c = zenMix(c, '#dfe3d0', lbC01(hot) * 0.5);
  if (dead > 0.05) c = zenMix(c, '#a5794c', lbC01(dead) * 0.85);
  if (lit) c = zenMix(c, '#ff8fe6', 0.22);
  return c;
}
const LB_BROWN = '#b07c48', LB_BROWN2 = '#8a5a34';
function lbDot(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
// 1枚の葉の輪郭。根元(x,y)から角度a（0＝真上、右が正）へ長さlen、幅wid。
// o: { shape 'lance'|'oval'|'arrow', wilt しおれ, tip 葉先の焼け, k ふちの焼け, spot 斑, spotC 斑の色, vein 葉脈の色, crinkle 縮れ, seed, lw, al }
function lbLeaf(g, x, y, a, len, wid, col, o) {
  if (len < 0.6) return;
  const wl = o.wilt || 0, sh = o.shape || 'lance', sd = o.seed || 0, dx = Math.sin(a), dy = -Math.cos(a);
  const Tx = x + dx * len * (1 + wl * 0.15), Ty = y + dy * len + wl * len * 0.85, Cx = x + dx * len * 0.55, Cy = y + dy * len * 0.55 - wl * len * 0.05;
  const P = u => [(1 - u) * (1 - u) * x + 2 * u * (1 - u) * Cx + u * u * Tx, (1 - u) * (1 - u) * y + 2 * u * (1 - u) * Cy + u * u * Ty];
  const D = u => { const tx = 2 * (1 - u) * (Cx - x) + 2 * u * (Tx - Cx), ty = 2 * (1 - u) * (Cy - y) + 2 * u * (Ty - Cy), l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l]; };
  const Wf = u => { let w = sh === 'oval' ? Math.sin(Math.PI * Math.min(1, u * 1.05)) : sh === 'arrow' ? (u < 0.12 ? 0.6 + u / 0.12 * 0.4 : Math.max(0, 1 - (u - 0.12) / 0.88) ** 0.9) : Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.9)) ** 0.8;
    if (o.crinkle) w *= 1 + 0.12 * Math.sin(u * 19 + sd); return w * wid / 2; };
  const N = 9, L = [], R = [];
  for (let k = 0; k <= N; k++) { const u = k / N, p = P(u), n = D(u), w = Wf(u); L.push([p[0] + n[0] * w, p[1] + n[1] * w]); R.push([p[0] - n[0] * w, p[1] - n[1] * w]); }
  const poly = L.concat(R.reverse()), lw = (o.lw || 0.42) * (1 - wl * 0.3), al = (o.al ?? 0.9);
  g.globalAlpha = al * 0.07; g.fillStyle = col; lnShape(g, poly); g.fill();
  g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.stroke();
  // 葉脈：中央の1本と、長い葉には脇の数本
  g.globalAlpha = al * 0.55; g.strokeStyle = o.vein || col; g.lineWidth = lw * (o.vein ? 1.1 : 0.7); g.beginPath();
  const m0 = P(0), m1 = P(0.45), m2 = P(0.9); g.moveTo(m0[0], m0[1]); g.quadraticCurveTo(m1[0], m1[1], m2[0], m2[1]);
  if (len > 9) for (let k = 1; k < 3; k++) { const u = k / 3.2, p = P(u), q = P(u + 0.12), n = D(u), w = Wf(u) * 0.75; for (const s of [-1, 1]) { g.moveTo(p[0], p[1]); g.lineTo(q[0] + n[0] * w * s, q[1] + n[1] * w * s); } }
  g.stroke();
  // 葉先が茶色く枯れる（カルシウム・暑さ）
  if ((o.tip || 0) > 0.05) { const u0 = 1 - 0.3 * Math.min(1, o.tip); g.globalAlpha = 0.9; g.strokeStyle = LB_BROWN; g.lineWidth = lw * 1.5; g.beginPath();
    for (let k = 0; k <= 4; k++) { const u = u0 + (1 - u0) * k / 4, p = P(u), n = D(u), w = Wf(u); k ? g.lineTo(p[0] + n[0] * w, p[1] + n[1] * w) : g.moveTo(p[0] + n[0] * w, p[1] + n[1] * w); }
    for (let k = 4; k >= 0; k--) { const u = u0 + (1 - u0) * k / 4, p = P(u), n = D(u), w = Wf(u); g.lineTo(p[0] - n[0] * w, p[1] - n[1] * w); } g.stroke(); }
  // ふちの焼け（カリ不足・乾き）と、まだらの斑（寒さ・pH）：まばらな点
  if ((o.k || 0) > 0.05) { g.globalAlpha = 0.9; g.fillStyle = LB_BROWN; g.beginPath(); for (let k = 1; k < N; k++) for (const s of [0, 1]) if (l2H(sd * 31 + k * 7 + s * 3) < o.k * 1.1) { const q = (s ? R[N - k] : L[k]); lbDot(g, q[0], q[1], 0.36); } g.fill(); }
  if ((o.spot || 0) > 0.05) { g.globalAlpha = 0.85; g.fillStyle = o.spotC || '#d8dcae'; g.beginPath(); for (let k = 0; k < 8; k++) if (l2H(sd * 53 + k * 11) < o.spot * 0.7) { const u = 0.2 + l2H(sd + k * 13) * 0.65, p = P(u), n = D(u), w = Wf(u) * (l2H(sd * 3 + k) * 1.4 - 0.7); lbDot(g, p[0] + n[0] * w, p[1] + n[1] * w, 0.3); } g.fill(); }
  g.globalAlpha = 1;
}
// アブラムシ（新芽に群がる緑の点）と、下の葉のてかり（甘露）。天敵の寄生バチがいれば金色の輪（マミー）
function lbAphids(g, cx, ytop, h, st, seed) {
  if (st.pest < 0.03) return; const nA = Math.round(st.pest * 16);
  g.fillStyle = '#b4dc5c'; g.beginPath(); for (let k = 0; k < nA; k++) lbDot(g, cx - 2.5 + l2H(k + seed * 9) * 5, ytop + l2H(k * 5 + seed) * h * 0.4, 0.38); g.fill();
  if (st.pest > 0.3) { g.fillStyle = 'rgba(238,246,216,.85)'; g.beginPath(); for (let k = 0; k < Math.round(st.pest * 8); k++) lbDot(g, cx - 4 + l2H(k * 3 + seed * 7) * 8, ytop + h * 0.5 + l2H(k * 13 + seed) * h * 0.45, 0.25); g.fill(); }
  if (st.mummy) { g.strokeStyle = '#dcc088'; g.lineWidth = 0.3; g.beginPath(); for (let k = 0; k < 3; k++) lbDot(g, cx - 2 + l2H(k * 19 + seed) * 4.5, ytop + 1 + l2H(k * 23 + seed) * h * 0.35, 0.55); g.stroke(); }
}
function lbLine(g, pts) { g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }

// ---- 1株 ----
function lbPlant(g, p, cx, by, gr, i, bi, st, lit) {
  const sp = p.sp, v = 0.85 + l2H(i + bi * 31) * 0.3, seed = i * 13 + bi * 7, wilt = st.wilt, vary = l2H(i * 5 + bi * 3) * 0.3 - 0.15;
  const Cold = lbCol(Math.min(1, st.nY * (1.1 + vary) + st.old * 0.5 + st.over * 0.35), st.cold, st.hot, Math.min(1, st.dead + st.old * 0.3), lit);
  const Cnew = lbCol(Math.max(st.nY * 0.75, st.feY * (0.9 + vary)), st.cold * 0.7, st.hot, st.dead * 0.7, lit);
  const Cmid = lbCol(Math.max(st.nY * 0.8, st.feY * 0.5), st.cold, st.hot, st.dead, lit), Cg = lbCol(0, 0, 0, st.dead * 0.5, lit), Cdead = lbCol(0.7, 0, 0, 1, lit);
  const fev = st.feY > 0.15 ? lbCol(0, 0, 0, 0, lit) : null; /* 鉄不足：葉脈だけ緑のまま */
  const spot = Math.max(st.cold * 0.8, st.ph), spotC = st.cold >= st.ph ? '#b892e0' : '#e0e4b0';
  const al = 0.92 - st.dead * 0.35;
  const oOld = { k: Math.max(st.k, st.dry * 0.8), wilt, spot, spotC, seed, al }, oNew = { vein: fev, tip: st.tip, k: Math.max(st.k * 0.5, st.dry * 0.5), wilt: wilt * 0.7, spot: spot * 0.6, spotC, seed: seed + 3, al };
  g.lineCap = 'round'; g.lineJoin = 'round';
  // とう立ち：花茎が伸びて花が咲く
  if (p.bolted && (sp === 'lettuce' || sp === 'basil' || sp === 'chard')) {
    const sh = (14 + gr * 14) * (0.8 + l2H(i + 7) * 0.4), fc = sp === 'lettuce' ? '#f0dc5a' : sp === 'basil' ? '#f4f0e8' : '#c8dc78', top = by - sh - 12;
    g.strokeStyle = Cg; g.lineWidth = 0.5; g.globalAlpha = al; const pts = []; for (let k = 0; k <= 10; k++) pts.push([cx + Math.sin(k * 0.8) * 0.5, by - 8 - (sh + 4) * k / 10]); lbLine(g, pts);
    for (let k = 0; k < 5; k++) { const d = k % 2 ? -1 : 1; lbLeaf(g, cx, by - 12 - k * sh / 5, d * 1.0, 2.2, 1.1, Cmid, { seed: seed + k, al }); }
    g.fillStyle = fc; g.beginPath(); for (let k = 0; k < 7; k++) lbDot(g, cx - 2 + l2H(k + i * 3) * 4.5, top - l2H(k * 7 + i) * 5, 0.55); g.fill(); g.globalAlpha = 1;
  }
  if (sp === 'lettuce') { // ロメイン：根元から扇に立ち上がる細長い葉。外葉は古い葉、内葉は若い葉
    const h = Math.max(3, (3 + Math.min(1.05, gr) * 38) * v * (1 + st.over * 0.25) * (p.bolted ? 0.75 : 1)), spread = (0.22 + l2H(i * 3 + bi) * 0.12) * Math.min(1, 0.4 + gr) * (1 + wilt * 0.8);
    const seq = gr < 0.3 ? [0, -0.8, 0.8] : [-1.5, 1.5, -0.8, 0.8, 0];
    if (st.over > 0.2 || st.old > 0.2) for (const d of [-1, 1]) lbLeaf(g, cx + d, by, d * 0.9, h * 0.32, 5, Cdead, { seed: seed + d, wilt: 0.7, k: 0.8, al: 0.7 }); // 枯れて垂れた下葉
    seq.forEach((f, k) => { const outer = Math.abs(f) > 1; lbLeaf(g, cx, by, f * spread, h * (outer ? 0.6 : 0.8 + 0.2 * (1 - Math.abs(f) / 1.4)), Math.max(1.4, (outer ? 6 : 7.5) * Math.min(1, 0.35 + gr)), outer ? Cold : Cnew, Object.assign({}, outer ? oOld : oNew, { seed: seed + k * 5, crinkle: !outer })); });
    lbAphids(g, cx, by - h, h, st, seed);
  } else if (sp === 'basil') { // バジル：茎に卵形の葉が対で付き、下ほど大きい。下の対が古い葉、てっぺんは新芽
    const h = Math.max(3, (3 + gr * 32) * v * (1 + st.over * 0.25)), nodes = Math.max(1, Math.floor(h / 4.5)), Wb = 1.5 + gr * 3.5;
    g.strokeStyle = st.over > 0.3 ? LB_BROWN : Cg; g.lineWidth = st.over > 0.3 ? 0.65 : 0.5; g.globalAlpha = al; lbLine(g, [[cx, by], [cx + Math.sin(i) * 0.4, by - h * 0.5], [cx, by - h]]); g.globalAlpha = 1; // 採り遅れると茎が木のように硬くなる
    for (let j = 0; j < nodes; j++) { const old = j < nodes / 3, young = j > nodes * 0.7, yy = by - 2.5 - j * 4.5, L = Math.max(1.2, Wb * (1 - j / (nodes + 1.5)) + 0.8);
      if (old && st.over > 0.5) continue; // 下葉が落ちて茎だけ
      const Cc = old ? Cold : young ? Cnew : Cmid, o = old ? oOld : young ? oNew : { k: st.dry * 0.6, wilt, spot, spotC, seed, vein: fev && st.feY > 0.3 ? fev : null, tip: st.tip * 0.5, al };
      for (const d of [-1, 1]) lbLeaf(g, cx + d * 0.3, yy, d * (1.15 - j * 0.04), L * 2, L * 1.25, Cc, Object.assign({}, o, { shape: 'oval', seed: seed + j * 4 + d })); }
    for (const d of [-1, 1]) lbLeaf(g, cx, by - h, d * 0.35, 1.8, 1.1, Cnew, Object.assign({}, oNew, { shape: 'oval' }));
    if (st.cold > 0.15) { g.fillStyle = '#b892e0'; g.beginPath(); for (let k = 0; k < Math.round(st.cold * 6); k++) lbDot(g, cx - 4 + l2H(k * 7 + seed) * 8, by - 3 - l2H(k * 3 + seed) * h * 0.8, 0.45); g.fill(); } // 寒さの斑（バジルの低温障害）
    lbAphids(g, cx, by - h - 2, h, st, seed);
  } else if (sp === 'chard') { // チャード：赤や黄の太い茎に、縮れた大きな葉。外側の葉が古い
    const h = Math.max(4, (4 + gr * 38) * v), stc = zenMix(i % 3 === 0 ? '#e9c454' : '#e46a58', LB_BROWN, st.dead * 0.6);
    if (st.over > 0.3 || st.old > 0.3) lbLeaf(g, cx - 1.5, by, -1.2, h * 0.55, 8, Cdead, { seed, wilt: 0.8, k: 0.8, al: 0.7, crinkle: true }); // 枯れて垂れた外葉
    [[-2, -0.4, true], [2, 0.4, true], [0, 0.05, false]].forEach(([dx, a, outer], k) => { const sl = h * 0.45, aw = a * (1 + wilt * 0.6);
      g.strokeStyle = stc; g.lineWidth = 0.8; g.globalAlpha = al; lbLine(g, [[cx + dx * 0.4, by], [cx + dx * 0.4 + Math.sin(aw) * sl, by - Math.cos(aw) * sl]]); g.globalAlpha = 1; // 太い茎
      lbLeaf(g, cx + dx * 0.4 + Math.sin(aw) * sl, by - Math.cos(aw) * sl, aw, h * 0.6, 10 * Math.min(1, 0.4 + gr), outer ? Cold : Cnew, Object.assign({}, outer ? oOld : oNew, { vein: stc, seed: seed + k * 7, crinkle: true })); });
    lbAphids(g, cx, by - h, h, st, seed);
  } else if (sp === 'kangkong') { // 空芯菜：中空の茎がしなって伸び、節ごとに矢じり形の細長い葉
    const h = Math.max(3, (3 + gr * 36) * v), a0 = (i % 2 ? 0.35 : -0.35) * (1 + wilt * 0.8), pts = [];
    for (let k = 0; k <= 16; k++) { const u = k / 16, j = u * h; pts.push([cx + Math.sin(a0 * u) * j * 0.8, by - j + wilt * u * u * h * 0.3]); }
    g.strokeStyle = Cg; g.globalAlpha = al; g.lineWidth = 0.4; for (const off of [-0.45, 0.45]) lbLine(g, pts.map(q => [q[0] + off, q[1]])); // 中空の茎は2本の線で
    g.lineWidth = 0.35; g.beginPath(); for (let k = 2; k < 16; k += 3) { const q = pts[k]; g.moveTo(q[0] - 0.6, q[1]); g.lineTo(q[0] + 0.6, q[1]); } g.stroke(); g.globalAlpha = 1; // 節
    const nodes = Math.max(1, Math.floor(h / 5));
    for (let j = 1; j <= nodes; j++) { const u = j / (nodes + 0.5), yy = by - u * h + wilt * u * u * h * 0.3, xx = cx + Math.sin(a0 * u) * u * h * 0.8, d = (j + i) % 2 ? 1 : -1, old = j === 1, young = j === nodes;
      lbLeaf(g, xx, yy, d * (0.95 - u * 0.3) + a0 * u, (4 + gr * 7) * (young ? 0.7 : 1), 1.8 + gr * 1.8, old ? Cold : young ? Cnew : Cmid, Object.assign({}, old ? oOld : young ? oNew : { wilt, al }, { shape: 'arrow', seed: seed + j * 5 })); }
    lbAphids(g, pts[16][0], by - h, h, st, seed);
  } else if (sp === 'cress') { // クレソン：細い茎がびっしり。先に小さな丸い葉
    const h = Math.max(1, (1 + gr * 14) * v);
    for (let k = -3; k <= 3; k++) { const hh = Math.max(1, h + (l2H(i * 7 + k + bi * 3) - 0.5) * 4), x = cx + k * 1, lean = wilt * hh * 0.5 * (k < 0 ? -1 : 1);
      g.strokeStyle = Cg; g.lineWidth = 0.3; g.globalAlpha = al * 0.8; g.beginPath(); g.moveTo(x, by); g.quadraticCurveTo(x, by - hh * 0.6, x + lean, by - hh + wilt * hh * 0.3); g.stroke();
      const tx = x + lean, ty = by - hh + wilt * hh * 0.3, burnt = st.tip > 0.1 && l2H(k + i * 5) < st.tip;
      g.globalAlpha = al; g.strokeStyle = burnt ? LB_BROWN : Cmid; g.lineWidth = 0.38; g.beginPath(); g.ellipse(tx, ty - 0.6, 1.0, 0.7, 0, 0, 7); g.stroke();
      if (st.k > 0.2 && l2H(k * 3 + i) < st.k) { g.fillStyle = LB_BROWN; g.beginPath(); lbDot(g, tx + 0.9, ty - 0.6, 0.3); g.fill(); } }
    g.globalAlpha = 1;
  } else if (sp === 'tomato') { // トマト：吊り紐に誘引したつる。左右交互の複葉。下の葉が古い。房に花と実
    const h = Math.min(by - 12, (8 + Math.min(1, gr) * 70) * v);
    g.strokeStyle = 'rgba(200,190,160,.35)'; g.lineWidth = 0.25; lbLine(g, [[cx + 1, 9], [cx + 1, by]]); // 吊り紐
    const vine = []; for (let k = 0; k <= 24; k++) { const y = by - h * k / 24; vine.push([cx + Math.sin(k * 0.9) * 0.9, y]); }
    g.strokeStyle = Cg; g.lineWidth = 0.6; g.globalAlpha = al; lbLine(g, vine); g.globalAlpha = 1;
    const nL = Math.floor(h / 6);
    for (let j = 0; j < nL; j++) { const d = j % 2 ? 1 : -1, ly = by - 6 - j * 5, Lseg = 9 + (j % 3 === 0 ? 3 : 0), old = j < nL * 0.35, Cc = old ? Cold : j > nL * 0.75 ? Cnew : Cmid, o = old ? oOld : oNew;
      const ex = cx + d * Lseg, ey = ly + 1.5 + wilt * Lseg * 0.6, mx = cx + d * Lseg * 0.5, my = ly - 1 + wilt * Lseg * 0.2;
      g.strokeStyle = Cg; g.lineWidth = 0.35; g.globalAlpha = al; g.beginPath(); g.moveTo(cx, ly); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); g.globalAlpha = 1;
      for (let k = 1; k <= 3; k++) { const u = k / 3.4, px = (1 - u) * (1 - u) * cx + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * ly + 2 * u * (1 - u) * my + u * u * ey;
        for (const s of [-1, 1]) lbLeaf(g, px, py, d * (1.57 + s * 0.9) * (1 - wilt * 0.3), 3, 1.8, Cc, Object.assign({}, o, { shape: 'oval', seed: seed + j * 9 + k * 2 + s, lw: 0.35 })); }
      lbLeaf(g, ex, ey, d * (1.6 + wilt * 0.6), 3.2, 2, Cc, Object.assign({}, o, { shape: 'oval', seed: seed + j * 9, lw: 0.35 })); }
    if (gr >= 1) { // 房：上に花、下ほど実が大きく色づく。実の数はいまの着果数と熟した数から
      const fr = (p.fruits || []).slice().sort((a, b) => b - a), ripe = p.ripe || 0, over = (p.ripeAge || 0) > 24 * 5, nT = 5, fruits = [];
      for (let k = 0; k < Math.min(ripe, 8); k++) fruits.push(1.1); for (const f of fr) if (fruits.length < 16) fruits.push(f);
      for (let k = 0; k < nT; k++) { const ty = by - 15 - k * Math.max(7, (h - 25) / nT), tx = cx + (k % 2 ? 2.5 : -6);
        g.strokeStyle = Cg; g.lineWidth = 0.3; lbLine(g, [[cx, ty - 1.5], [tx + 4, ty - 1]]); // 房の軸
        const mine = fruits.filter((_, m) => m % nT === k);
        if (k === nT - 1 || !mine.length) { g.strokeStyle = '#f0d24a'; g.lineWidth = 0.3; g.beginPath(); for (let m = 0; m < 3; m++) { const fx = tx + 1 + m * 1.6, fy = ty - 0.4; for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * 0.7, fy + Math.sin(a) * 0.7); } } g.stroke(); continue; } // 花（黄色の星）
        mine.forEach((f, m) => { const r = f > 1 ? 1.5 : 0.5 + Math.min(1, f) * 1.0, fx = tx + m * 3 - 1, fy = ty + (m % 2) * 1.6 + r;
          const col = f > 1 ? (over ? '#a8443a' : '#ec5d4c') : f > 0.8 ? '#e8a656' : '#9ccc72';
          g.strokeStyle = col; g.lineWidth = f > 1 ? 0.55 : 0.42; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.stroke();
          g.globalAlpha = 0.5; g.lineWidth = 0.25; g.beginPath(); g.arc(fx, fy, r * 0.6, -2.4, -1.6); g.stroke(); g.globalAlpha = 1; // 照り
          g.strokeStyle = Cg; g.lineWidth = 0.3; g.beginPath(); g.moveTo(fx - 0.5, fy - r); g.lineTo(fx + 0.5, fy - r); g.stroke(); // へた
          if (st.ber > 0.1 && r >= 1 && l2H(m + k * 7) < st.ber) { g.strokeStyle = '#1e140a'; g.lineWidth = 0.7; g.beginPath(); g.arc(fx, fy, r * 0.75, 0.5, 2.6); g.stroke(); } // 尻腐れ：実の尻が黒い
          if (over && f > 1 && (m + k) % 2 === 0) { g.strokeStyle = '#f0d49a'; g.lineWidth = 0.25; lbLine(g, [[fx - 0.2, fy - r * 0.6], [fx + 0.3, fy], [fx, fy + r * 0.5]]); } }); } // 熟れすぎ：割れ
    }
    lbAphids(g, cx, by - h, h * 0.5, st, seed);
  }
}

// ---- 静かな背景：部屋・LEDの棒・槽の線・粒（乾いた色）。大きさ・型・昼の明るさが変わったときだけ描き直す ----
function lbBallsList() {
  if (LB.balls) return LB.balls; const a = [];
  for (let r = 0; r < 9; r++) for (let k = 0; k < 53; k++) { const x = 11 + (r % 2) * 1.6 + k * 3.3 + (l2H(r * 97 + k) - 0.5) * 0.8, y = 67.4 + r * 2.85 + (l2H(r * 31 + k * 7) - 0.5) * 0.6, rr = 1.2 + l2H(r * 13 + k * 5) * 0.4;
    if (x + rr < 182 && x - rr > 10 && y + rr < 92) a.push([x, y, rr]); }
  return (LB.balls = a);
}
function lbBallsDraw(b, col, al) { b.strokeStyle = col; b.globalAlpha = al; b.lineWidth = 0.32; b.beginPath(); for (const [x, y, r] of lbBallsList()) { b.moveTo(x + r, y); b.arc(x, y, r, 0, 7); } b.stroke(); b.globalAlpha = 1; }
function lbLayer(key, prop, sc, draw) {
  const c = LB.cv; if (LB[prop + 'k'] === key && LB[prop]) return LB[prop];
  const B = LB[prop] || (LB[prop] = document.createElement('canvas')); if (B.width !== c.width || B.height !== c.height) { B.width = c.width; B.height = c.height; }
  const b = B.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, B.width, B.height); b.setTransform(sc, 0, 0, sc, 0, 0); b.lineCap = 'round'; b.lineJoin = 'round'; draw(b); LB[prop + 'k'] = key; return B;
}
function lbBg(b, type, sun, fix) {
  b.fillStyle = lnLin(b, 0, 0, 0, 100, [[0, zenMix('#0e161a', '#2a3c42', sun * 0.75)], [1, zenMix('#0a1013', '#1c282c', sun * 0.6)]]); b.fillRect(0, 0, 192, 108);
  if (sun > 0.05) { b.fillStyle = lnRad(b, 96, -20, 130, [[0, `rgba(220,235,235,${(0.08 * sun).toFixed(3)})`], [1, 'rgba(220,235,235,0)']]); b.fillRect(0, 0, 192, 100); }
  b.strokeStyle = `rgba(200,215,220,${(0.05 + sun * 0.05).toFixed(3)})`; b.lineWidth = 0.3; b.beginPath(); // ハウスの屋根の骨と、奥の棚の線
  for (const x of [20, 68, 116, 164]) { b.moveTo(x, 0); b.lineTo(x, 26); } b.moveTo(0, 26); b.lineTo(192, 26); b.stroke();
  b.fillStyle = '#121012'; b.fillRect(0, 100, 192, 8); b.strokeStyle = 'rgba(200,190,180,.16)'; b.lineWidth = 0.4; lbLine(b, [[0, 100], [192, 100]]); // 床
  b.strokeStyle = 'rgba(150,165,175,.4)'; b.lineWidth = 0.5; b.beginPath(); for (const lx of [16, 96, 176]) { b.moveTo(lx, type === 'nft' ? 80 : 94); b.lineTo(lx, 100); } b.stroke(); // 架台の脚
  if (fix) { b.strokeStyle = 'rgba(170,180,188,.45)'; b.lineWidth = 0.4; b.beginPath(); b.moveTo(40, 0); b.lineTo(40, 3.5); b.moveTo(152, 0); b.lineTo(152, 3.5); b.stroke(); b.fillStyle = '#15191c'; b.fillRect(22, 3.5, 148, 2); b.strokeStyle = 'rgba(170,180,188,.5)'; b.strokeRect(22, 3.5, 148, 2); } // 育成LEDの棒
  const wall = 'rgba(178,192,198,.62)';
  if (type === 'media') {
    b.fillStyle = '#090d0f'; b.fillRect(8, 63, 176, 31); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(8, 63, 176, 31); lbLine(b, [[6, 62.2], [186, 62.2]]); // 黒い槽と縁
    lbBallsDraw(b, '#c08a62', 0.3);
    b.strokeStyle = 'rgba(178,192,198,.55)'; b.lineWidth = 0.4; b.strokeRect(167.5, 66, 6, 26); lbLine(b, [[170.5, 92], [170.5, 100]]); // ベルサイフォン（右）
    lbLine(b, [[0, 48], [16.5, 48], [16.5, 55]]); lbLine(b, [[0, 50], [14.5, 50], [14.5, 55]]); // 注ぎ口（左）
  } else if (type === 'nft') {
    b.strokeStyle = 'rgba(178,192,198,.28)'; b.lineWidth = 0.45; b.strokeRect(6, 56, 180, 8); // 奥の管
    b.fillStyle = '#090d0f'; b.fillRect(6, 70, 180, 10); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(6, 70, 180, 10); // 手前の管の断面
    b.lineWidth = 0.4; lbLine(b, [[186, 74], [189, 74], [189, 100]]);
  } else {
    b.fillStyle = '#090d0f'; b.fillRect(8, 63, 176, 31); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(8, 63, 176, 31); lbLine(b, [[6, 62.2], [186, 62.2]]);
    b.strokeStyle = 'rgba(150,165,175,.5)'; b.lineWidth = 0.4; b.beginPath(); for (let k = 0; k < 4; k++) b.rect(30 + k * 44, 91.5, 5, 1.2); b.stroke(); // エアストーン
  }
}
// ---- 株と根の層。状態が変わったときだけ描き直す ----
function lbPlantsLayer(b, p, bi, st, type, lit, sol) {
  const by = type === 'dwc' ? 63.4 : type === 'nft' ? 69.6 : 66;
  const n = ({ lettuce: 7, basil: 8, chard: 5, cress: 22, tomato: 3, kangkong: 6 })[p.sp] || 6, gr = Math.max(0.05, Math.min(1.3, p.g));
  let rc = type === 'dwc' ? '#eee8d6' : '#d8d0b4'; if (st.root > 0.05) rc = zenMix(rc, '#8a5e30', st.root); if (sol > 0.1) rc = zenMix(rc, '#7a603a', sol * 0.6);
  const ry0 = by + 1, ry1 = type === 'nft' ? 79 : type === 'dwc' ? 92 : 91;
  for (let i = 0; i < n; i++) {
    const cx = 16 + (i + 0.5) * (160 / n) + (l2H(i + bi * 17) - 0.5) * 1.5;
    // 根：育ちに応じて長く。白＝健康、乾くと茶色く縮む、泥をかぶると茶色。培地の中は粒の陰で途切れて見える
    if (p.sp !== 'cress') { const rl = (ry1 - ry0) * Math.min(1, 0.2 + gr * 0.8) * (1 - st.root * 0.4);
      b.strokeStyle = rc; b.lineWidth = type === 'dwc' ? 0.3 : 0.36; b.globalAlpha = type === 'media' ? 0.8 : 0.75; if (type === 'media') b.setLineDash([2.2, 0.8]);
      const ns = type === 'dwc' ? 7 : 4;
      for (let r = 0; r < ns; r++) { const off = (r - (ns - 1) / 2) * (type === 'dwc' ? 0.9 : 1.2), len = rl * (1 - Math.abs(off) * 0.08) * (0.85 + l2H(i * 7 + r) * 0.3), pts = [];
        for (let k = 0; k <= 10; k++) { const u = k / 10, y = ry0 + len * u; let x = cx + off * (1 + u * 1.5) + Math.sin(u * 6 + r * 2 + i) * 0.6; if (type === 'nft' && y > ry1 - 0.6) { pts.push([x, ry1 - 0.6]); break; } pts.push([x, y]); }
        lbLine(b, pts);
        if (type !== 'nft' && len > 8) { const q = pts[5]; b.beginPath(); b.moveTo(q[0], q[1]); b.lineTo(q[0] + (r % 2 ? 1.6 : -1.6), q[1] + 2.4); b.stroke(); } } // ひげ根
      b.setLineDash([]);
      if (type === 'nft' && rl > ry1 - ry0 - 1) { b.lineWidth = 0.4; lbLine(b, [[cx - 4, ry1 - 0.5], [cx + 4, ry1 - 0.6]]); } // 管の底を這う根のマット
      b.globalAlpha = 1;
      if (type !== 'media') { b.strokeStyle = 'rgba(170,180,186,.55)'; b.lineWidth = 0.35; b.beginPath(); b.moveTo(cx - 2.4, by - 0.6); b.lineTo(cx + 2.4, by - 0.6); b.lineTo(cx + 1.6, by + 2); b.lineTo(cx - 1.6, by + 2); b.closePath(); b.stroke(); } } // 網カップ
    lbPlant(b, p, cx, by, gr, i, bi, st, lit);
  }
  if (type === 'dwc') { b.strokeStyle = 'rgba(220,226,228,.6)'; b.lineWidth = 0.45; b.strokeRect(10, 62.4, 172, 2.6); } // いかだ
}

// ---- 1コマ ----
function lbDraw(time) {
  const c = LB.cv, G = LB.g, t = time / 1000; LB.lt = t;
  const sc = c.width / LB.W, bi = lbBi(), NB = Math.max(1, S.slots || 1), p = S.plants[bi], type = S.bedType || 'media';
  const run = pumpRunning(S), air = airRunning(S), lit = bedLedOn(S, bi), fix = !!(S.bedLed && S.bedLed[bi]), sol = bedpxSol();
  const sun = Math.min(1, (typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 700);
  G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, c.width, c.height);
  G.drawImage(lbLayer([type, fix ? 1 : 0, Math.round(sun * 10), c.width].join('|'), 'bg', sc, b => lbBg(b, type, Math.round(sun * 10) / 10, fix)), 0, 0);
  G.setTransform(sc, 0, 0, sc, 0, 0); G.lineCap = 'round'; G.lineJoin = 'round';
  // 育成LED：点いていれば棒が光り、下へ淡い赤紫の光の筋
  if (fix) {
    if (lit) { G.fillStyle = lnLin(G, 0, 5.5, 0, 66, [[0, 'rgba(255,110,230,.13)'], [1, 'rgba(255,110,230,0)']]); G.beginPath(); G.moveTo(22, 5.5); G.lineTo(170, 5.5); G.lineTo(180, 66); G.lineTo(12, 66); G.closePath(); G.fill();
      G.strokeStyle = 'rgba(255,150,236,.9)'; G.lineWidth = 0.6; lbLine(G, [[23, 5.5], [169, 5.5]]);
      G.strokeStyle = 'rgba(255,140,230,.06)'; G.lineWidth = 0.5; G.beginPath(); for (let k = 0; k < 9; k++) { const x = 28 + k * 17; G.moveTo(x, 6); G.lineTo(x + (x - 96) * 0.12, 62); } G.stroke(); }
    else { G.strokeStyle = 'rgba(120,128,136,.5)'; G.lineWidth = 0.3; lbLine(G, [[23, 5.5], [169, 5.5]]); }
  }
  // ---- 槽の水 ----
  if (type === 'media') {
    // ベルサイフォン：ポンプが動くと水が満ちては一気に引く。止まると引いたまま。目詰まりすると引ききらない
    const lvl = run ? Math.max(0.5 + 0.5 * Math.sin(t * 0.35), sol * 0.7) : 0, wy = 91 - lvl * 22;
    if (wy < 91.5) {
      G.save(); G.beginPath(); G.rect(9, wy, 174, 93 - wy); G.clip(); G.fillStyle = sol > 0.05 ? `rgba(70,50,22,${(0.18 + sol * 0.3).toFixed(2)})` : 'rgba(40,90,100,.16)'; G.fillRect(9, wy, 174, 93 - wy);
      G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(lbLayer(String(c.width), 'wet', sc, b => lbBallsDraw(b, '#8cc4cc', 0.34)), 0, 0); G.restore();
      G.strokeStyle = sol > 0.3 ? 'rgba(170,140,90,.8)' : 'rgba(160,215,222,.8)'; G.lineWidth = 0.45; G.beginPath(); for (let x = 9; x <= 183; x += 3) { const y = wy + Math.sin(t * 1.6 + x * 0.3) * 0.18; x === 9 ? G.moveTo(x, y) : G.lineTo(x, y); } G.stroke(); // 水面（目詰まりすると茶色い膜）
    }
    if (sol > 0.05) { G.fillStyle = 'rgba(30,20,10,.95)'; G.beginPath(); for (let k = 0, nm = Math.round(sol * 120); k < nm; k++) lbDot(G, 10.5 + l2H(k * 5 + 3 + bi * 77) * 171, 65 + Math.pow(l2H(k * 7 + 1 + bi * 77), 0.6) * 26, 0.45 + (k % 3) * 0.12); G.fill(); // 粒のすき間の泥（明るい縁取りで見せる）
      G.strokeStyle = 'rgba(150,110,60,.55)'; G.lineWidth = 0.22; G.stroke(); }
    if (run && lvl > 0.92) { G.strokeStyle = 'rgba(170,225,232,.7)'; G.lineWidth = 0.4; G.beginPath(); for (let k = 0; k < 2; k++) { const y = 92 + ((t * 9 + k * 4) % 8); G.moveTo(170.5, y); G.lineTo(170.5, y + 1.5); } G.stroke(); } // 一気に吸い出す
    if (run) { G.strokeStyle = 'rgba(170,225,232,.75)'; G.lineWidth = 0.4; G.setLineDash([1, 1.2]); G.lineDashOffset = -t * 8; lbLine(G, [[15.5, 55.5], [15.5, 62]]); G.setLineDash([]); } // 注ぎ口から落ちる水
    else { G.fillStyle = 'rgba(130,150,155,.7)'; G.beginPath(); lbDot(G, 15.5, 56.3, 0.35); G.fill(); }
  } else if (type === 'nft') {
    // 管の底を薄く水が流れる。止まると底が乾いて白い跡
    if (run) { G.strokeStyle = sol > 0.3 ? 'rgba(170,140,90,.7)' : 'rgba(150,210,220,.65)'; G.lineWidth = 0.4; lbLine(G, [[7, 78.6], [185, 78.6]]);
      G.strokeStyle = 'rgba(200,240,245,.6)'; G.lineWidth = 0.35; G.beginPath(); for (let k = 0; k < 14; k++) { const x = 7 + ((t * 11 + k * 12.7) % 176); G.moveTo(x, 79.1); G.lineTo(x + 2, 79.1); } G.stroke();
      G.beginPath(); for (let k = 0; k < 3; k++) { const y = 76 + ((t * 9 + k * 8) % 22); G.moveTo(189, y); G.lineTo(189, y + 1.4); } G.stroke(); }
    else { G.strokeStyle = 'rgba(200,205,200,.45)'; G.lineWidth = 0.3; G.setLineDash([1.2, 2]); lbLine(G, [[8, 79.2], [184, 79.2]]); G.setLineDash([]); }
    if (sol > 0.05) { G.fillStyle = 'rgba(150,110,60,.8)'; G.beginPath(); for (let k = 0, nm = Math.round(sol * 50); k < nm; k++) lbDot(G, 8 + l2H(k * 3 + bi * 41) * 176, 78.8 + (k % 2) * 0.4, 0.35); G.fill(); }
  } else {
    // DWC：水がいかだの下まで。底のエアストーンから泡（止まると泡が消える）。目詰まりで濁る
    G.fillStyle = sol > 0.05 ? `rgba(70,50,22,${(0.15 + sol * 0.3).toFixed(2)})` : 'rgba(40,90,100,.16)'; G.fillRect(9, 65.2, 174, 28.3);
    G.strokeStyle = 'rgba(160,215,222,.25)'; G.lineWidth = 0.25; G.beginPath(); for (let y = 70; y < 93; y += 5) { G.moveTo(10, y); G.lineTo(182, y); } G.stroke();
    if (air) { G.strokeStyle = 'rgba(200,238,244,.6)'; G.lineWidth = 0.25; G.beginPath(); for (let k = 0; k < 26; k++) { const ph = (l2H(k + 40) + t * 0.35) % 1, y = 91 - ph * 25, x = 32 + (k % 4) * 44 + (l2H(k + 70) - 0.5) * 5 + Math.sin(t * 3 + k) * 0.5, r = 0.3 + ph * 0.35; G.moveTo(x + r, y); G.arc(x, y, r, 0, 7); } G.stroke(); }
    if (sol > 0.1) { G.fillStyle = 'rgba(150,110,60,.7)'; G.beginPath(); for (let k = 0; k < Math.round(sol * 50); k++) lbDot(G, 10 + l2H(k * 3 + bi) * 172, 67 + l2H(k * 11 + bi) * 25, 0.3); G.fill(); }
  }
  // ---- 株と根 ----
  if (p) {
    const st = bedpxState(p), q = v => Math.round(v * 20);
    const sig = [c.width, type, bi, p.sp, Math.round(p.g * 100), lit ? 1 : 0, q(sol), p.bolted ? 1 : 0, p.ripe || 0, (p.ripeAge || 0) > 24 * 5 ? 1 : 0, Math.round((p.fruits || []).reduce((a, v) => a + v, 0) * 2), (p.fruits || []).length,
      ...Object.keys(st).map(k => typeof st[k] === 'number' ? q(st[k]) : st[k] ? 1 : 0)].join(',');
    G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(lbLayer(sig, 'pl', sc, b => lbPlantsLayer(b, p, bi, st, type, lit, sol)), 0, 0); G.restore();
    if (PLANT[p.sp].type === 'fruit' && (p.ripeAge || 0) > 24 * 6 && p.ripe > 0) { G.strokeStyle = '#a8443a'; G.lineWidth = 0.45; G.beginPath(); for (let k = 0; k < 3; k++) { const fx = 30 + k * 52 + l2H(k + bi) * 10, y = (type === 'nft' ? 69 : 61.4); G.moveTo(fx + 1.2, y); G.arc(fx, y, 1.2, 0, 7); } G.stroke(); } // 落ちて腐りかけた実
  }
  // 夜は暗く、停電はさらに暗い（LEDが点いていれば明るい）
  const lite = Math.min(1, sunPPFD(S) / 900 + (lit ? 0.6 : 0) + 0.12), night = Math.max(0, 0.75 - lite) / 0.75;
  if (night > 0.02) { G.fillStyle = `rgba(3,6,9,${(0.68 * night).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  if (S.outage) { G.fillStyle = 'rgba(3,5,10,.4)'; G.fillRect(0, 0, 192, 108); }
  if (!LB.vig) LB.vig = [lnLin(G, 0, 0, 0, 9, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 108, 0, 99, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 0, 12, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 192, 0, 180, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']])];
  G.fillStyle = LB.vig[0]; G.fillRect(0, 0, 192, 9); G.fillStyle = LB.vig[1]; G.fillRect(0, 99, 192, 9); G.fillStyle = LB.vig[2]; G.fillRect(0, 0, 12, 108); G.fillStyle = LB.vig[3]; G.fillRect(180, 0, 12, 108);
  // 小さな文字：台・時刻・株元の気温。右に停電かLED
  const h = hourOf(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  G.font = '500 3.4px ui-monospace,Menlo,monospace'; G.textBaseline = 'top'; G.fillStyle = 'rgba(205,220,224,.6)';
  G.fillText(`栽培槽 ${bi + 1}/${NB}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  ${cropT(S).toFixed(1)}℃`, 6, 100.5);
  if (S.outage) { G.fillStyle = 'rgba(217,83,63,.85)'; G.fillText('停電', 176, 100.5); } else if (lit) { G.fillStyle = 'rgba(255,150,236,.7)'; G.fillText('LED', 175, 100.5); }
  const age = (time - LB.on0) / 1000; if (age < 0.35) { G.fillStyle = `rgba(8,12,14,${(1 - age / 0.35).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  const nm = document.querySelector('#cd-vis .nm'); if (nm) { const P = p && PLANT[p.sp];
    nm.textContent = `栽培槽 ${bi + 1}/${NB}　${p ? `${P.short || P.name} ${p.n || 1}株 ${Math.round(Math.min(1, p.g) * 100)}%${p.bolted ? '・とう立ち' : ''}${p.ripe ? `・赤い実${p.ripe}` : ''}` : '空き'}${S.outage ? '・停電' : run ? '' : '・ポンプ停止'}${age < 6 ? '　（タップで全景へ）' : ''}`; }
}
(function lbLoop(time) { requestAnimationFrame(lbLoop); if (!LB.cv || LB.cv.hidden || typeof S !== 'object' || !S || !isMain(S) || document.hidden) return; if (time - LB.last < 50) return; LB.last = time; lbDraw(time); })(0);
