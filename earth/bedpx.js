// ===== 本編の栽培槽 — ドット絵で描き起こす（2026-12-08）。1枚に1台、指で横に送る =====
// 192×108 を1台ぶん。メディア（ハイドロボール＋水の満ち引き）・NFT（管の中を薄く流れる水）・DWC（いかだと長い根）を描き分ける
// 野菜は全景より大きく、株ごとに描く。育ち・黄ばみ・とう立ち・アブラムシ・トマトの実はいまの状態から
const BEDV = { wrap: null, cv: null, g: null, off: null, og: null, W: 192, H: 108, last: 0, cw: 0 };
function bedpxShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'bedpx'; }
function bedpxEnsure() {
  if (BEDV.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const wrap = document.createElement('div'); wrap.hidden = true; wrap.style.cssText = 'overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-snap-type:x mandatory;margin:0 auto';
  const c = document.createElement('canvas'); c.style.cssText = 'display:block;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-x pan-y';
  wrap.appendChild(c); vis.insertBefore(wrap, vis.querySelector('.osd')); BEDV.wrap = wrap; BEDV.cv = c; BEDV.g = c.getContext('2d');
  const o = document.createElement('canvas'); BEDV.off = o; BEDV.og = o.getContext('2d');
  wrap.addEventListener('scroll', () => { BEDV.last = 0; });
}
{ const i = CARD_CAMS.findIndex(c => c.id === 'bed');
  CARD_CAMS.splice(i + 1, 0, { id: 'bedpx', name: '栽培槽', px: true, hide: () => !isMain(S), r: () => ({ x: 0, y: 0, w: W, h: H }) });
  const old = CARD_CAMS[i]; if (old) old.hide = () => isMain(S); }
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; bedpxEnsure(); const c = BEDV.cv; if (!c) return;
  const on = bedpxShown(); BEDV.wrap.hidden = !on; BEDV.wrap.style.display = on ? '' : 'none'; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const NB = Math.max(1, S.slots || 1), { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * BEDV.H / BEDV.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * BEDV.W / BEDV.H); }
  BEDV.off.width = BEDV.W * NB; BEDV.off.height = BEDV.H; BEDV.cw = cw;
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * NB * dpr); c.height = Math.round(ch * dpr); c.style.width = (cw * NB) + 'px'; c.style.height = ch + 'px';
  BEDV.wrap.style.width = cw + 'px'; BEDV.wrap.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  // スナップ位置：1台ぶんずつ
  if (!BEDV.snap) { BEDV.snap = document.createElement('div'); BEDV.snap.style.cssText = 'position:absolute;top:0;left:0;height:1px;display:flex;pointer-events:none'; BEDV.wrap.style.position = 'relative'; BEDV.wrap.appendChild(BEDV.snap); }
  BEDV.snap.innerHTML = Array.from({ length: NB }, () => `<i style="flex:none;width:${cw}px;height:1px;scroll-snap-align:start"></i>`).join('');
  vis.style.height = maxH + 'px'; BEDV.last = 0;
  if (typeof ROBOT === 'object' && ROBOT.peek === 'bedpx') { BEDV.wrap.style.overflowX = 'hidden'; BEDV.wrap.scrollLeft = (BEDV.bi || 0) * cw; requestAnimationFrame(() => { BEDV.wrap.scrollLeft = (BEDV.bi || 0) * cw; }); } else BEDV.wrap.style.overflowX = 'auto'; // ロボが覗いたベッド1台だけ
}; }
function bedpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const BP = { clay: ['#5a2c18', '#7a3f22', '#a85a30', '#c97a45', '#e0a070'], root: ['#b8ad8c', '#d9d2b8', '#f0ecdc'], pvc: ['#8f9a9e', '#c3cbcd', '#e6eaea'],
  foam: ['#b9c2c4', '#dfe5e6', '#f6f8f8'], water: ['#163a44', '#1d4a57', '#2c6b78', '#4f97a0', '#9fd0d6'], liner: ['#15191b', '#22282b', '#323a3e'], aphid: '#9fbf4a' };
function bedpxDraw(time) {
  const g = BEDV.og, Wd = BEDV.W, Hd = BEDV.H, t = time * 0.001, NB = Math.max(1, S.slots || 1), type = S.bedType || 'media', run = pumpRunning(S), air = airRunning(S);
  const R = (x, y, w, h, col) => { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const sun = Math.min(1, (typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 700);
  const bg0 = zenMix('#0e1418', '#3a4c52', sun * 0.7), bg1 = zenMix('#141c21', '#55707a', sun * 0.8);
  for (let bi = 0; bi < NB; bi++) {
    const X = bi * Wd, p = S.plants[bi], lit = bedLedOn(S, bi);
    // 背景：ハウスの中。昼は明るく、夜は暗い。上に屋根の骨
    R(X, 0, Wd, Hd, bg0); R(X, 0, Wd, 34, bg1); for (let k = 0; k < 4; k++) R(X + 20 + k * 48, 0, 2, 34, zenMix(bg1, '#c6d0d2', 0.15 + sun * 0.2));
    R(X, 100, Wd, 8, '#2b2622'); R(X, 104, Wd, 4, '#201c19');
    // 育成LED：上に棒、点灯中は赤紫の光の円錐
    if (S.bedLed && S.bedLed[bi]) {
      if (lit) { for (let y = 8; y < 66; y++) { const u = (y - 8) / 58; g.fillStyle = `rgba(255,90,230,${(0.16 * (1 - u * 0.6)).toFixed(3)})`; g.fillRect(X + 22 - u * 10, y, 148 + u * 20, 1); } }
      R(X + 22, 5, 148, 3, '#2a2f33'); R(X + 24, 8, 144, 1, lit ? '#ff9af0' : '#3a3f44'); if (lit) for (let k = 0; k < 18; k++) R(X + 26 + k * 8, 8, 2, 1, k % 2 ? '#ff5a8a' : '#7a8aff');
      R(X + 40, 0, 1, 5, '#3a3f44'); R(X + 150, 0, 1, 5, '#3a3f44');
    }
    // 架台
    for (const lx of [14, 94, 174]) R(X + lx, 90, 3, 10, '#3f4b57');
    const top = type === 'nft' ? 70 : 64; // 株元の高さ
    let roots = [];
    if (type === 'media') {
      // 黒い槽の断面。中にハイドロボール、下の方は水が満ちたり引いたり（ベルサイフォン）
      R(X + 8, 62, 176, 30, BP.liner[1]); R(X + 8, 62, 176, 1, BP.liner[2]);
      const lvl = run ? 0.5 + 0.5 * Math.sin(t * 0.35) : 0, wy = Math.round(88 - lvl * 18);
      R(X + 10, wy, 172, 90 - wy, BP.water[1]); R(X + 10, wy, 172, 1, BP.water[3]);
      for (let y = 64; y < 90; y++) R(X + 10, y, 172, 1, y > wy ? '#3a2418' : '#4a2a1a');
      for (let k = 0; k < 420; k++) { const hx = bedpxHash(k + bi * 999), hy = bedpxHash(k * 3 + 7 + bi * 999), px = X + 10 + hx * 170, py = 64 + hy * 25, wet = py > wy;
        R(px, py, 3, 3, BP.clay[wet ? 1 : 2]); R(px, py, 2, 1, BP.clay[wet ? 2 : 3]); R(px, py, 1, 1, BP.clay[wet ? 3 : 4]); R(px + 2, py + 2, 1, 1, BP.clay[0]); }
      // ベルサイフォン（右端）：水が満ちると一気に吸い出す
      R(X + 168, 66, 6, 25, BP.pvc[0]); R(X + 169, 66, 4, 25, BP.pvc[1]); R(X + 170, 90, 2, 10, BP.pvc[0]);
      if (run && lvl > 0.92) for (let k = 0; k < 4; k++) R(X + 170 + (k % 2), 91 + ((t * 20 + k * 2) % 9), 1, 1, BP.water[4]);
      R(X + 6, 60, 180, 3, BP.liner[2]); // 縁
      roots = { y0: 64, y1: 86, col: BP.root[0] };
    } else if (type === 'nft') {
      // 奥と手前、2本の四角い管。手前は断面で、底を薄く水が流れ、根がマットのように這う
      const ch = (yy, back) => { const c = back ? BP.pvc.map(v => zenMix(v, '#22343a', 0.35)) : BP.pvc;
        R(X + 6, yy, 180, 10, c[0]); R(X + 6, yy, 180, 1, c[2]); R(X + 8, yy + 2, 176, 7, back ? c[1] : '#1b2a30');
        if (!back) { R(X + 8, yy + 7, 176, 2, BP.water[2]); if (run) for (let k = 0; k < 16; k++) R(X + 8 + ((t * 22 + k * 11) % 176), yy + 7, 3, 1, BP.water[4]); } // 流れる水の筋
        R(X + 4, yy - 1, 4, 12, c[1]); R(X + 184, yy - 1, 4, 12, c[1]); };
      ch(top - 14, true); ch(top, false);
      R(X + 186, top + 4, 3, 26, BP.pvc[0]); // 戻りの管
      roots = { y0: top + 2, y1: top + 8, col: BP.root[1], mat: true };
    } else {
      // DWC：黒い水槽にいかだが浮き、網カップから白く長い根が垂れる。底のエアストーンから泡
      R(X + 8, 62, 176, 30, BP.liner[1]); R(X + 10, 64, 172, 26, BP.water[1]); for (let y = 76; y < 90; y++) R(X + 10, y, 172, 1, y > 84 ? BP.water[0] : BP.water[1]);
      const bob = Math.round(Math.sin(t * 0.8) * 0.6);
      R(X + 10, 62 + bob, 172, 4, BP.foam[1]); R(X + 10, 62 + bob, 172, 1, BP.foam[2]); R(X + 10, 65 + bob, 172, 1, BP.foam[0]);
      if (air) for (let k = 0; k < 30; k++) { const ph = (bedpxHash(k + 40) + t * 0.4) % 1, y = 88 - ph * 21; R(X + 16 + (k * 37 % 160) + Math.round(Math.sin(t * 4 + k)), y, 1, 1, BP.water[4]); }
      R(X + 6, 60, 180, 2, BP.liner[2]);
      roots = { y0: 66, y1: 88, col: BP.root[2], long: true };
    }
    // 株
    const n = !p ? 0 : ({ lettuce: 7, basil: 8, chard: 5, cress: 22, tomato: 3 })[p.sp] || 6;
    const gr = p ? Math.max(0.05, Math.min(1.3, p.g)) : 0;
    for (let i = 0; i < n; i++) {
      const cx = X + 16 + (i + 0.5) * (160 / n) + (bedpxHash(i + bi * 17) - 0.5) * 3;
      // 根：育ちに応じて長く
      if (p && p.sp !== 'cress') { const rl = (roots.y1 - roots.y0) * Math.min(1, 0.2 + gr * 0.8);
        for (let r = -2; r <= 2; r += (type === 'dwc' ? 1 : 2)) { let x = cx + r; for (let y = roots.y0; y < roots.y0 + rl * (1 - Math.abs(r) * 0.15); y++) { x += Math.sin(y * 0.7 + r * 2 + (roots.long ? t * 0.8 : 0)) * 0.35; if (roots.mat && y >= roots.y1 - 1) { R(x - 3, roots.y1, 7, 1, roots.col); break; } R(x, y, 1, 1, roots.col); } }
        if (type !== 'media') { R(cx - 3, top - 2, 7, 3, '#2a2f33'); R(cx - 2, top - 1, 5, 1, '#3a4248'); } } // 網カップ
      bedpxPlant(R, p, cx, top - 1, gr, i, bi, t, lit);
    }
    if (!p) { for (let k = 0; k < 3; k++) R(X + 60 + k * 30, top - 2, 6, 2, '#2a2f33'); }
    // 区切りの影
    if (bi > 0) R(X, 0, 1, Hd, '#0b0f11');
  }
  const c = BEDV.cv, G = BEDV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(BEDV.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) { const bi = typeof ROBOT === 'object' && ROBOT.peek === 'bedpx' ? (BEDV.bi || 0) : Math.max(0, Math.min(NB - 1, Math.round((BEDV.wrap.scrollLeft || 0) / Math.max(1, BEDV.cw)))), p = S.plants[bi], P = p && PLANT[p.sp];
    nm.textContent = `栽培槽 ${bi + 1}/${NB}　${p ? `${P.short || P.name} ${Math.round(Math.min(1, p.g) * 100)}%${p.bolted ? '・とう立ち' : ''}${p.ripe ? `・赤い実${p.ripe}` : ''}` : '空き'}${typeof ROBOT === 'object' && ROBOT.peek === 'bedpx' ? (S.eq.scope ? '　培地をタップで顕微鏡' : '') : NB > 1 ? '　⇆' : ''}`; }
}
// 1株（大きめ）。by＝株元、葉色は全景と同じ5段（黄ばみは別の段）
function bedpxPlant(R, p, cx, by, gr, i, bi, t, lit) {
  if (!p) return;
  const sp = p.sp, LR = (p.yellow || 0) > 0.35 ? ZR.leafY : ZR.leaf, tint = lit ? c => zenMix(c, '#ff6ef0', 0.25) : c => c;
  const Lc = k => tint(LR[Math.max(0, Math.min(4, k))]), v = 0.85 + bedpxHash(i + bi * 31) * 0.3, sway = Math.sin(t * 0.7 + i) * 0.8, wilt = p.hp < 50 ? (50 - p.hp) / 50 : 0;
  const leaf = (a, len, wMax, c0, c1, c2) => { // 根元から角度aへ伸びる1枚の葉。先ほど幅広、中央に明るい葉脈
    const sx = Math.sin(a), cy = Math.cos(a);
    for (let k = 1; k <= len; k++) { const u = k / len, droop = wilt * u * u * 4, x = cx + sx * k + (u > 0.5 ? sway * (u - 0.5) : 0), y = by - cy * k + droop, w = Math.max(1, Math.round(wMax * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.85))));
      R(x - w / 2, y, w, 1, u > 0.9 ? c2 : c0); if (w > 2) { R(x - w / 2, y, 1, 1, c1); R(x, y, 1, 1, c2); } } };
  if (p.bolted && (sp === 'lettuce' || sp === 'basil' || sp === 'chard') && i % 2 === 0) {
    const sh = Math.round(14 + gr * 14), fc = sp === 'lettuce' ? '#e8d24a' : sp === 'basil' ? '#f1ece4' : '#9fb85a';
    R(cx, by - sh - 10, 1, sh, Lc(2)); for (let k = 0; k < 4; k++) { R(cx - 1 + (k % 2) * 2, by - sh - 10 - k * 2, 1, 1, fc); R(cx + (k % 2 ? -2 : 2), by - sh - 6 - k * 3, 2, 1, Lc(3)); } }
  if (sp === 'lettuce') { // ロメイン：根元から扇に立ち上がる細長い葉。外葉は濃く、内葉は明るい
    const h = Math.max(3, Math.round((3 + gr * 32) * v)), spread = (0.16 + bedpxHash(i * 3 + bi) * 0.12) * Math.min(1, 0.4 + gr), seq = gr < 0.3 ? [0, -0.8, 0.8] : [-1.5, 1.5, -0.9, 0.9, -0.35, 0.35, 0];
    seq.forEach((f, k) => { const outer = Math.abs(f) > 1; leaf(f * spread, Math.round(h * (outer ? 0.6 : 0.8 + 0.2 * (1 - Math.abs(f) / 1.4))), Math.max(2, Math.round((outer ? 4 : 7) * Math.min(1, 0.35 + gr))), outer ? Lc(1) : Lc(2 + (k % 2)), Lc(1), Lc(4)); });
    R(cx - 2, by, 5, 1, Lc(0)); }
  else if (sp === 'basil') { // バジル：茎に丸い葉が対で付き、下ほど大きい。てっぺんは明るい新芽
    const h = Math.max(3, Math.round((3 + gr * 26) * v)), nodes = Math.max(1, Math.floor(h / 4)), W = 2 + gr * 5;
    R(cx, by - h, 1, h, Lc(1));
    for (let j = 0; j < nodes; j++) { const yy = by - 3 - j * 4, L = Math.max(1, Math.round(W * (1 - j / (nodes + 1)) + 0.5)), sw = j > nodes / 2 ? Math.round(sway) : 0, dr = Math.round(wilt * 2);
      for (const d of [-1, 1]) { const x0 = d < 0 ? cx - L + sw : cx + 1 + sw, c = (j + (d > 0 ? 1 : 0)) % 2 ? Lc(2) : Lc(3); // 丸い葉：上下の角を落とす
        R(x0 + (d < 0 ? 1 : 0), yy + dr - 1, L - 1, 1, c); R(x0, yy + dr, L, 3, c); R(x0 + (d < 0 ? 1 : 0), yy + dr + 3, L - 1, 1, Lc(1)); R(x0 + (d < 0 ? 1 : L - 2), yy + dr, 1, 1, Lc(4)); } }
    R(cx - 1 + Math.round(sway), by - h - 2, 3, 2, Lc(3)); R(cx + Math.round(sway), by - h - 2, 1, 1, Lc(4)); }
  else if (sp === 'chard') { // チャード：赤や黄の太い茎に、縮れた大きな葉
    const h = Math.max(4, Math.round((4 + gr * 32) * v)), st = i % 3 === 0 ? ZR.gold : ZR.red;
    for (const [dx, a] of [[-2, -0.35], [2, 0.35], [0, 0]]) { const sx = Math.sin(a); for (let k = 0; k < h * 0.45; k++) R(cx + dx + sx * k, by - k, 1, 1, st[k % 5 ? 2 : 3]);
      const lx = cx + dx + sx * h * 0.45, ly = by - h * 0.45; for (let k = 0; k < h * 0.6; k++) { const u = k / (h * 0.6), w = Math.round(10 * Math.min(1, 0.4 + gr) * Math.sin(Math.PI * Math.min(1, 0.15 + u))); R(lx - w / 2 + sx * k + sway * u, ly - k, w, 1, Lc(k % 4 === 0 ? 1 : (k + i) % 4 === 2 ? 3 : 2)); R(lx - w / 2 + sx * k + sway * u, ly - k, 1, 1, Lc(1)); R(lx + sx * k + sway * u, ly - k, 1, 1, st[3]); } } }
  else if (sp === 'cress') { // クレス：細い茎がびっしり。先に小さな双葉
    const h = Math.max(1, Math.round((1 + gr * 12) * v));
    for (let k = -3; k <= 3; k++) { const hh = Math.max(1, h + Math.round((bedpxHash(i * 7 + k + bi * 3) - 0.5) * 4)), x = cx + k; R(x, by - hh, 1, hh, k % 2 ? Lc(1) : '#cfd8b0'); R(x - 1, by - hh - 1, 3, 1, Lc(3)); R(x, by - hh - 1, 1, 1, Lc(4)); } }
  else if (sp === 'tomato') { // トマト：吊り紐に誘引したつる。左右交互の複葉、房に実（緑→赤）
    const h = Math.min(by - 12, Math.round((8 + Math.min(1, gr) * 70) * v));
    R(cx + 1, 9, 1, by - 9, '#b9ad8a'); // 吊り紐
    for (let k = 0; k < h; k++) R(cx + Math.round(Math.sin(k * 0.15) * 1.2), by - k, 2, 1, Lc(k % 4 ? 1 : 0));
    for (let j = 0; j < h / 6; j++) { const right = j % 2, ly = by - 6 - j * 5, L = 9 + (j % 3 === 0 ? 3 : 0), d = right ? 1 : -1;
      for (let k = 0; k < L; k++) { const x = cx + d * (2 + k), y = ly + Math.round(k * k / L * 0.5) + Math.round(wilt * k * 0.3); R(x, y, 1, 2, Lc(2)); if (k % 3 === 1) { R(x, y - 1, 1, 1, Lc(3)); R(x - d, y - 1, 1, 1, Lc(3)); R(x, y + 2, 1, 1, Lc(1)); R(x + d, y + 2, 1, 1, Lc(2)); } } }
    if (gr >= 1) { const fr = (p.fruits || []).length, ripe = p.ripe || 0, nT = Math.min(5, Math.max(1, Math.round((fr + ripe) / 6)));
      for (let k = 0; k < nT; k++) { const ty = by - 14 - k * Math.max(6, (h - 24) / nT), tx = cx + (k % 2 ? 5 : -6), nR = k < Math.round(ripe / 3) ? 3 : 0;
        for (let m = 0; m < 3; m++) { const col = m < nR ? ZR.red : (fr ? ['#2f5a31', '#4f8a3f', '#6fa84a', '#8cbf5a', '#b8d88a'] : ZR.leaf); const fx = tx + m * 3 - 3, fy = ty + (m % 2) * 2; R(fx, fy, 3, 3, col[2]); R(fx, fy, 1, 1, col[4]); R(fx + 2, fy + 2, 1, 1, col[1]); } } } }
  if ((p.pest || 0) > 0.2 && sp !== 'cress') for (let k = 0; k < Math.round(p.pest * 8); k++) R(cx - 3 + bedpxHash(k + i * 9) * 7, by - 3 - bedpxHash(k * 5 + i) * 10 * Math.max(0.3, gr), 1, 1, BP.aphid); // アブラムシ
}
(function bedpxLoop(time) { requestAnimationFrame(bedpxLoop); if (!BEDV.cv || BEDV.wrap.hidden || !S || !isMain(S)) return; if (time - BEDV.last < 66) return; BEDV.last = time; bedpxDraw(time); })(0);
