// ===== 本編の栽培槽 — ドット絵で描き起こす（2026-12-08、2026-12-11 状態が目で読めるように描き直し） =====
// 192×108 を1台ぶん。メディア（ハイドロボール＋水の満ち引き）・NFT（管の中を薄く流れる水）・DWC（いかだと長い根）を描き分ける
// 槽・水・背景は粗いドット（192×108）、株と根は2倍の細かさ（384×216）の別の画布に描いて重ねる
// 株の絵で読めるもの：
//   育ち＝大きさ　窒素不足＝外葉から一様に薄い黄緑　鉄不足＝若い葉が葉脈だけ緑を残して黄色　カリ不足＝外葉のふちが茶色く焼ける
//   カルシウム不足・暑さ＝若い葉の先が茶色く枯れる（チップバーン）／トマトは実の尻が黒い（尻腐れ）　寒さ＝葉が紫がかり黒い斑
//   暑すぎ＝葉が白っぽく褪せて垂れる　乾き＝しおれて垂れ、ふちが乾いて茶色　pH＝葉にまだらの薄い斑　とう立ち＝花茎と花
//   採り遅れ＝間延びして下葉が茶色く枯れ垂れる　寿命・弱り＝全体が茶色く褪せる　アブラムシ＝新芽に緑の粒と、葉のてかり（天敵がいればマミー）
//   トマト＝花（黄）・実（小さな緑→色づき→赤）・熟れすぎ（暗い赤、割れ、落ちた実）
// 根：白く健康／乾くと茶色く縮む／ヘドロ（ベッドの目詰まり）がたまると茶色い泥をかぶる
// 槽：ポンプが止まると水が引く・流れが止まる・注ぎ口の水が切れる。目詰まりは粒のすき間の黒い泥と、水の濁り・水面の膜
const BEDV = { wrap: null, cv: null, g: null, off: null, og: null, f2: null, fg: null, W: 192, H: 108, last: 0, cw: 0, sig: [], clay: [] };
function bedpxShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'bedpx'; }
function bedpxEnsure() {
  if (BEDV.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const wrap = document.createElement('div'); wrap.hidden = true; wrap.style.cssText = 'overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-snap-type:x mandatory;margin:0 auto';
  const c = document.createElement('canvas'); c.style.cssText = 'display:block;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-x pan-y';
  wrap.appendChild(c); vis.insertBefore(wrap, vis.querySelector('.osd')); BEDV.wrap = wrap; BEDV.cv = c; BEDV.g = c.getContext('2d');
  const o = document.createElement('canvas'); BEDV.off = o; BEDV.og = o.getContext('2d');
  const f = document.createElement('canvas'); BEDV.f2 = f; BEDV.fg = f.getContext('2d'); // 株と根（2倍の細かさ）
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
  BEDV.f2.width = BEDV.W * 2 * NB; BEDV.f2.height = BEDV.H * 2; BEDV.sig = []; // 大きさを変えると中身が消えるので、株は描き直す
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * NB * dpr); c.height = Math.round(ch * dpr); c.style.width = (cw * NB) + 'px'; c.style.height = ch + 'px';
  BEDV.wrap.style.width = cw + 'px'; BEDV.wrap.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  // スナップ位置：1台ぶんずつ
  if (!BEDV.snap) { BEDV.snap = document.createElement('div'); BEDV.snap.style.cssText = 'position:absolute;top:0;left:0;height:1px;display:flex;pointer-events:none'; BEDV.wrap.style.position = 'relative'; BEDV.wrap.appendChild(BEDV.snap); }
  BEDV.snap.innerHTML = Array.from({ length: NB }, () => `<i style="flex:none;width:${cw}px;height:1px;scroll-snap-align:start"></i>`).join('');
  vis.style.height = maxH + 'px'; BEDV.last = 0;
  if (typeof ROBOT === 'object' && ROBOT.peek === 'bedpx') { BEDV.wrap.style.overflowX = 'hidden'; BEDV.wrap.scrollLeft = (BEDV.bi || 0) * cw; requestAnimationFrame(() => { BEDV.wrap.scrollLeft = (BEDV.bi || 0) * cw; }); } else BEDV.wrap.style.overflowX = 'auto'; // ロボが覗いたベッド1台だけ
}; }
function bedpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const bedpxC01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
// 四角を塗る。同じ色が続くときは fillStyle を設定し直さない（軽さのため）
function bedpxR(g) { let last = null; return (x, y, w, h, col) => { if (w <= 0 || h <= 0) return; if (col !== last) { g.fillStyle = col; last = col; } g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }; }
const BP = { clay: ['#5a2c18', '#7a3f22', '#a85a30', '#c97a45', '#e0a070'], root: ['#b8ad8c', '#d9d2b8', '#f0ecdc'], pvc: ['#8f9a9e', '#c3cbcd', '#e6eaea'],
  foam: ['#b9c2c4', '#dfe5e6', '#f6f8f8'], water: ['#163a44', '#1d4a57', '#2c6b78', '#4f97a0', '#9fd0d6'], liner: ['#15191b', '#22282b', '#323a3e'],
  brown: ['#2a1a10', '#4a2e1a', '#6b4524', '#8a6030', '#a88050'], // 枯れ・焼け
  cold: ['#1e1428', '#33204a', '#4a2f5e', '#6a4a78', '#8f7096'],  // 寒さで紫がかる
  pale: ['#5e6a52', '#8a9878', '#b0bc9a', '#d0d8bc', '#eef0e0'],  // 暑さで褪せる
  mud: '#2a1d10', mud2: '#3d2c18', aphid: '#9fbf4a', aphidD: '#4f6a22', mummy: '#c9a86a', dew: '#eef6d8' };
// ヘドロ（ベッドの目詰まり）の度合い 0〜1。ベッド1台あたりで見る
function bedpxSol() { return bedpxC01((S.bedSolids || 0) / (Math.max(1, S.slots || 1) * 400)); }
// 粘土の粒（ハイドロボール）は形が変わらないので、乾いた色と濡れた色の2枚を最初に作って使い回す
function bedpxClay(bi) {
  let c = BEDV.clay[bi]; if (c) return c;
  const mk = wet => { const cv = document.createElement('canvas'); cv.width = 172; cv.height = 28; const R = bedpxR(cv.getContext('2d'));
    R(0, 0, 172, 28, wet ? '#3a2418' : '#4a2a1a');
    for (let k = 0; k < 420; k++) { const px = bedpxHash(k + bi * 999) * 170, py = bedpxHash(k * 3 + 7 + bi * 999) * 25;
      R(px, py, 3, 3, BP.clay[wet ? 1 : 2]); R(px, py, 2, 1, BP.clay[wet ? 2 : 3]); R(px, py, 1, 1, BP.clay[wet ? 3 : 4]); R(px + 2, py + 2, 1, 1, BP.clay[0]); }
    return cv; };
  return (BEDV.clay[bi] = { dry: mk(false), wet: mk(true) });
}
// 株の状態をまとめる（どれも 0〜1）。qc は品質を落とした理由の積み重ね（収穫までの葉に残る傷み）、ほかは今の状態
function bedpxState(p) {
  const P = PLANT[p.sp], qc = p.qc || {}, sv = k => bedpxC01(((qc[k] || 0) - 1.5) / 10), Tc = cropT(S), yel = Math.min(1, p.yellow || 0);
  const feDom = p.feLow || (qc.fe || 0) > (qc.n || 0) * 1.2; // 黄ばみの元が鉄か窒素か
  const dryH = p.dryH || 0;
  return {
    nY: Math.max(feDom ? yel * 0.25 : yel, sv('n') * 0.55),        // 窒素不足（とトマトの連続光）：古い外葉から一様に黄色く
    feY: feDom ? Math.max(yel, p.feLow ? 0.35 : 0) : 0,              // 鉄不足：新しい葉が葉脈を残して黄色く
    k: sv('k'), ph: sv('ph') * 0.8,
    tip: Math.max(sv('ca'), sv('heat'), p.caLow && p.g > 0.3 ? 0.35 : 0), // 葉先の焼け（カルシウムが届かない・暑さ）
    ber: P.type === 'fruit' ? Math.max(sv('ca'), p.caLow ? 0.5 : 0) : 0,    // トマトの尻腐れ
    cold: Math.max(sv('cold'), Tc < P.tMin + 2 ? 0.5 : 0),
    hot: Math.max(sv('hot'), Tc > P.tMax ? 0.6 : 0),
    dry: Math.max(sv('dry'), dryH > 6 ? bedpxC01((dryH - 6) / 24) : 0),
    wilt: Math.max(p.hp < 60 ? (60 - p.hp) / 60 : 0, dryH > 4 ? bedpxC01((dryH - 4) / 14) : 0, Tc > P.tMax ? 0.3 : 0),
    pest: p.pest || 0, mummy: (S.predator || 0) > 0 && (p.pest || 0) > 0.03,
    over: P.type === 'fruit' ? 0 : p.over ? Math.max(0.6, bedpxC01((p.g - 1) / 0.3)) : bedpxC01((p.g - 1.15) / 0.2),
    old: P.life ? bedpxC01((p.age / P.life - 0.8) / 0.2) : 0,
    dead: p.hp < 45 ? (45 - p.hp) / 45 : 0,
    root: Math.max(dryH > 6 ? bedpxC01((dryH - 6) / 30) : 0, sv('dry') * 0.6) // 根の傷み（乾き）
  };
}
// 葉の5段の色：黄ばみ・寒さの紫・暑さの褪せ・枯れの茶・夜の暗さ・LEDの赤紫を混ぜる。組み合わせごとに覚えておく
const BEDPAL = new Map();
function bedpxPal(y, cold, hot, dead, dark, lit) {
  const q = v => Math.round(bedpxC01(v) * 10), key = q(y) + ',' + q(cold) + ',' + q(hot) + ',' + q(dead) + ',' + q(dark) + ',' + (lit ? 1 : 0);
  let a = BEDPAL.get(key); if (a) return a;
  a = ZR.leaf.map((c, i) => { let v = zenMix(c, ZR.leafY[Math.min(4, i + 1)], q(y) / 10); /* 黄ばみは明るく薄い色へ */ if (cold > 0.05) v = zenMix(v, BP.cold[i], q(cold) / 20 + 0.1);
    if (hot > 0.05) v = zenMix(v, BP.pale[i], q(hot) / 20); if (dead > 0.05) v = zenMix(v, BP.brown[i], q(dead) / 10 * 0.8);
    if (lit) v = zenMix(v, '#ff6ef0', 0.15); if (dark > 0.05) v = zenMix(v, '#0b1013', q(dark) / 10 * 0.5); return v; });
  BEDPAL.set(key, a); return a;
}
function bedpxDraw(time) {
  const Wd = BEDV.W, Hd = BEDV.H, t = time * 0.001, NB = Math.max(1, S.slots || 1);
  const peek = typeof ROBOT === 'object' && ROBOT.peek === 'bedpx';
  // 見えている台だけ描く（横に送っている途中は2台）
  let vis; if (peek) vis = [Math.max(0, Math.min(NB - 1, BEDV.bi || 0))];
  else { const s = (BEDV.wrap.scrollLeft || 0) / Math.max(1, BEDV.cw), a = Math.max(0, Math.min(NB - 1, Math.floor(s))); vis = [a]; if (s - a > 0.01 && a + 1 < NB) vis.push(a + 1); }
  const R = bedpxR(BEDV.og);
  for (const bi of vis) { bedpxBed(R, bi, t); bedpxPlantsLayer(bi, t); }
  const c = BEDV.cv, G = BEDV.g, dw = c.width / NB; G.imageSmoothingEnabled = false;
  for (const bi of vis) { const dx = Math.round(bi * dw), w = Math.round((bi + 1) * dw) - dx; G.clearRect(dx, 0, w, c.height);
    G.drawImage(BEDV.off, bi * Wd, 0, Wd, Hd, dx, 0, w, c.height); G.drawImage(BEDV.f2, bi * Wd * 2, 0, Wd * 2, Hd * 2, dx, 0, w, c.height); }
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) { const bi = vis[vis.length > 1 && (BEDV.wrap.scrollLeft / Math.max(1, BEDV.cw)) % 1 > 0.5 ? 1 : 0], p = S.plants[bi], P = p && PLANT[p.sp];
    nm.textContent = `栽培槽 ${bi + 1}/${NB}　${p ? `${P.short || P.name} ${Math.round(Math.min(1, p.g) * 100)}%${p.bolted ? '・とう立ち' : ''}${p.ripe ? `・赤い実${p.ripe}` : ''}` : '空き'}${peek ? '' : NB > 1 ? '　⇆' : ''}`; }
}
// 1台ぶんの槽と水（粗いドット）
function bedpxBed(R, bi, t) {
  const Wd = BEDV.W, Hd = BEDV.H, X = bi * Wd, type = S.bedType || 'media', run = pumpRunning(S), air = airRunning(S), lit = bedLedOn(S, bi), sol = bedpxSol(), p = S.plants[bi];
  const sun = Math.min(1, (typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 700);
  const bg0 = zenMix('#0e1418', '#3a4c52', sun * 0.7), bg1 = zenMix('#141c21', '#55707a', sun * 0.8);
  // 背景：ハウスの中。昼は明るく、夜は暗い。上に屋根の骨
  R(X, 0, Wd, Hd, bg0); R(X, 0, Wd, 34, bg1); const rib = zenMix(bg1, '#c6d0d2', 0.15 + sun * 0.2); for (let k = 0; k < 4; k++) R(X + 20 + k * 48, 0, 2, 34, rib);
  R(X, 100, Wd, 8, '#2b2622'); R(X, 104, Wd, 4, '#201c19');
  // 育成LED：上に棒、点灯中は赤紫の光の円錐
  if (S.bedLed && S.bedLed[bi]) {
    if (lit) { for (let y = 8; y < 66; y += 2) { const u = (y - 8) / 58; R(X + 22 - u * 10, y, 148 + u * 20, 2, `rgba(255,90,230,${(0.16 * (1 - u * 0.6)).toFixed(2)})`); } }
    R(X + 22, 5, 148, 3, '#2a2f33'); R(X + 24, 8, 144, 1, lit ? '#ff9af0' : '#3a3f44'); if (lit) for (let k = 0; k < 18; k++) R(X + 26 + k * 8, 8, 2, 1, k % 2 ? '#ff5a8a' : '#7a8aff');
    R(X + 40, 0, 1, 5, '#3a3f44'); R(X + 150, 0, 1, 5, '#3a3f44');
  }
  // 架台
  for (const lx of [14, 94, 174]) R(X + lx, 90, 3, 10, '#3f4b57');
  const top = type === 'nft' ? 70 : 64;
  if (type === 'media') {
    // 黒い槽の断面。中にハイドロボール、下の方は水が満ちたり引いたり（ベルサイフォン）。止まると水が引いたまま
    // 目詰まりすると水はけが悪く、引ききらない
    R(X + 8, 62, 176, 30, BP.liner[1]); R(X + 8, 62, 176, 1, BP.liner[2]);
    const lvl = run ? Math.max(0.5 + 0.5 * Math.sin(t * 0.35), sol * 0.7) : 0, wy = Math.round(88 - lvl * 18), cl = bedpxClay(bi);
    const g = BEDV.og; g.drawImage(cl.dry, 0, 0, 172, wy - 64, X + 10, 64, 172, wy - 64); g.drawImage(cl.wet, 0, wy - 64, 172, 92 - wy, X + 10, wy, 172, 90 - wy);
    if (wy < 90) { R(X + 10, wy, 172, 1, sol > 0.3 ? '#6a5230' : BP.water[3]); // 水面（目詰まりすると茶色い膜）
      if (sol > 0.05) R(X + 10, wy + 1, 172, 89 - wy, `rgba(70,45,15,${(0.15 + sol * 0.35).toFixed(2)})`); } // 濁った水
    // 粒のすき間にたまった黒い泥（上から見えるところにも）
    const nm = Math.round(sol * 150); for (let k = 0; k < nm; k++) { const px = X + 10 + bedpxHash(k * 5 + 3 + bi * 77) * 170, py = 64 + Math.pow(bedpxHash(k * 7 + 1 + bi * 77), 0.6) * 25; R(px, py, k % 3 ? 2 : 3, 1, k % 2 ? BP.mud : BP.mud2); }
    if (sol > 0.4) for (let k = 0; k < Math.round((sol - 0.4) * 40); k++) R(X + 12 + bedpxHash(k + 900 + bi) * 166, 63, 3, 1, BP.mud2); // 表面に泥の皮
    // ベルサイフォン（右端）：水が満ちると一気に吸い出す
    R(X + 168, 66, 6, 25, BP.pvc[0]); R(X + 169, 66, 4, 25, BP.pvc[1]); R(X + 170, 90, 2, 10, BP.pvc[0]);
    if (run && lvl > 0.92) for (let k = 0; k < 4; k++) R(X + 170 + (k % 2), 91 + ((t * 20 + k * 2) % 9), 1, 1, BP.water[4]);
    R(X + 6, 60, 180, 3, BP.liner[2]); // 縁
    // 注ぎ口（左上）：ポンプが動いていれば水が落ちている
    R(X + 4, 48, 14, 3, BP.pvc[0]); R(X + 4, 48, 14, 1, BP.pvc[2]); R(X + 15, 50, 3, 6, BP.pvc[1]);
    if (run) for (let y = 56; y < 63; y++) R(X + 16, y, 1, 1, (y + Math.floor(t * 14)) % 3 ? BP.water[3] : BP.water[4]);
    else R(X + 16, 56, 1, 1, '#5a6468');
  } else if (type === 'nft') {
    // 奥と手前、2本の四角い管。手前は断面で、底を薄く水が流れ、根がマットのように這う。止まると管の底が乾いて白い跡
    const ch = (yy, back) => { const c = back ? BP.pvc.map(v => zenMix(v, '#22343a', 0.35)) : BP.pvc;
      R(X + 6, yy, 180, 10, c[0]); R(X + 6, yy, 180, 1, c[2]); R(X + 8, yy + 2, 176, 7, back ? c[1] : '#1b2a30');
      if (!back) {
        if (run) { R(X + 8, yy + 7, 176, 2, sol > 0.3 ? zenMix(BP.water[2], '#5a4020', sol * 0.7) : BP.water[2]); for (let k = 0; k < 16; k++) R(X + 8 + ((t * 22 + k * 11) % 176), yy + 7, 3, 1, BP.water[4]); } // 流れる水の筋
        else { R(X + 8, yy + 8, 176, 1, '#3a4a4e'); for (let k = 0; k < 20; k++) R(X + 10 + k * 9, yy + 8, 3, 1, '#a9b4b0'); } // 乾いた底と白い跡
        const nm = Math.round(sol * 60); for (let k = 0; k < nm; k++) R(X + 8 + bedpxHash(k * 3 + bi * 41) * 174, yy + 7 + (k % 2), 2 + (k % 3), 1, k % 2 ? BP.mud : BP.mud2); // 底の泥
      }
      R(X + 4, yy - 1, 4, 12, c[1]); R(X + 184, yy - 1, 4, 12, c[1]); };
    ch(top - 14, true); ch(top, false);
    R(X + 186, top + 4, 3, 26, BP.pvc[0]); // 戻りの管
    if (run) for (let k = 0; k < 3; k++) R(X + 187, top + 8 + ((t * 18 + k * 8) % 22), 1, 2, BP.water[4]);
  } else {
    // DWC：黒い水槽にいかだが浮き、網カップから白く長い根が垂れる。底のエアストーンから泡（止まると泡が消える）。目詰まりで水が濁る
    R(X + 8, 62, 176, 30, BP.liner[1]); const w1 = sol > 0.05 ? zenMix(BP.water[1], '#3a2c14', sol * 0.7) : BP.water[1], w0 = sol > 0.05 ? zenMix(BP.water[0], '#2a1d0c', sol * 0.7) : BP.water[0];
    R(X + 10, 64, 172, 21, w1); R(X + 10, 85, 172, 5, w0);
    if (sol > 0.1) for (let k = 0; k < Math.round(sol * 50); k++) R(X + 10 + bedpxHash(k * 3 + bi) * 170, 66 + bedpxHash(k * 11 + bi) * 22, 1, 1, BP.mud2); // 漂う泥
    if (sol > 0.3) R(X + 10, 89, 172, 1, BP.mud); // 底にたまった泥
    const bob = Math.round(Math.sin(t * 0.8) * 0.6);
    R(X + 10, 62 + bob, 172, 4, BP.foam[1]); R(X + 10, 62 + bob, 172, 1, BP.foam[2]); R(X + 10, 65 + bob, 172, 1, BP.foam[0]);
    for (let k = 0; k < 4; k++) R(X + 30 + k * 44, 88, 5, 2, '#5a6468'); // エアストーン
    if (air) for (let k = 0; k < 30; k++) { const ph = (bedpxHash(k + 40) + t * 0.4) % 1, y = 88 - ph * 21; R(X + 16 + (k * 37 % 160) + Math.round(Math.sin(t * 4 + k)), y, 1, 1, BP.water[4]); }
    R(X + 6, 60, 180, 2, BP.liner[2]);
  }
  if (p && PLANT[p.sp].type === 'fruit' && (p.ripeAge || 0) > 24 * 6 && p.ripe > 0) for (let k = 0; k < 3; k++) { const fx = X + 30 + k * 52 + bedpxHash(k + bi) * 10; R(fx, top - 3, 3, 2, '#7a1f1a'); R(fx, top - 3, 1, 1, '#a8392a'); R(fx + 1, top - 2, 2, 1, '#3a1a10'); } // 落ちて腐りかけた実
  if (!p) { for (let k = 0; k < 3; k++) R(X + 60 + k * 30, top - 2, 6, 2, '#2a2f33'); }
  if (bi > 0) R(X, 0, 1, Hd, '#0b0f11'); // 区切りの影
}
// 株と根の層（2倍の細かさ）。状態が変わったときだけ描き直す
// 点の数が多いので、画布に四角を塗る代わりに画素の配列へ直接書き、最後に1回で貼る（そのほうがずっと軽い）
const BEDCOL = new Map();
function bedpxCol(c) { let v = BEDCOL.get(c); if (v != null) return v; const h = parseInt(c.slice(1), 16); v = (255 << 24 | (h & 255) << 16 | (h >> 8 & 255) << 8 | h >> 16) >>> 0; BEDCOL.set(c, v); return v; } // '#rrggbb' → 画素の値
function bedpxPix(W, H) {
  let P = BEDV.pix; if (!P || P.W !== W) { const img = new ImageData(W, H); P = BEDV.pix = { W, H, img, u: new Uint32Array(img.data.buffer) }; } P.u.fill(0);
  const u = P.u; P.R = (x, y, w, h, col) => { x = Math.round(x); y = Math.round(y); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (w <= 0 || h <= 0) return;
    let x0 = x < 0 ? 0 : x, x1 = x + w > W ? W : x + w, y0 = y < 0 ? 0 : y, y1 = y + h > H ? H : y + h; if (x0 >= x1 || y0 >= y1) return; const v = bedpxCol(col);
    for (let yy = y0; yy < y1; yy++) { const o = yy * W; for (let xx = x0; xx < x1; xx++) u[o + xx] = v; } };
  return P;
}
function bedpxPlantsLayer(bi, t) {
  const p = S.plants[bi], type = S.bedType || 'media', lit = bedLedOn(S, bi), sol = bedpxSol();
  const sun = Math.min(1, (typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 700), dark = lit ? 0 : Math.round((1 - Math.min(1, sun * 3)) * 2) / 2;
  const st = p ? bedpxState(p) : null, q = v => Math.round(v * 20);
  const sig = !p ? 'x' + type : [type, p.sp, Math.round(p.g * 100), lit ? 1 : 0, dark, q(sol), p.bolted ? 1 : 0, p.ripe || 0, (p.ripeAge || 0) > 24 * 5 ? 1 : 0, Math.round((p.fruits || []).reduce((a, v) => a + v, 0) * 2), (p.fruits || []).length,
    ...Object.keys(st).map(k => typeof st[k] === 'number' ? q(st[k]) : st[k] ? 1 : 0)].join(',');
  if (BEDV.sig[bi] === sig) return; BEDV.sig[bi] = sig;
  const W2 = BEDV.W * 2, H2 = BEDV.H * 2, P = bedpxPix(W2, H2), R = P.R;
  if (p) {
    const top = type === 'nft' ? 70 : 64, by = (top - 1) * 2 + 1;
    const n = ({ lettuce: 7, basil: 8, chard: 5, cress: 22, tomato: 3, kangkong: 6 })[p.sp] || 6, gr = Math.max(0.05, Math.min(1.3, p.g));
    // 根：育ちに応じて長く。白＝健康、乾くと茶色く縮む、泥をかぶると茶色
    let rc = type === 'dwc' ? BP.root[2] : type === 'nft' ? BP.root[1] : BP.root[0]; if (st.root > 0.05) rc = zenMix(rc, '#6b4a26', st.root); if (sol > 0.1) rc = zenMix(rc, '#6a5232', sol * 0.6);
    const rc2 = zenMix(rc, '#000000', 0.25);
    const ry0 = type === 'nft' ? top * 2 + 4 : type === 'dwc' ? 132 : 128, ry1 = type === 'nft' ? top * 2 + 16 : type === 'dwc' ? 178 : 174;
    for (let i = 0; i < n; i++) {
      const cx = Math.round((16 + (i + 0.5) * (160 / n) + (bedpxHash(i + bi * 17) - 0.5) * 3) * 2);
      if (p.sp !== 'cress') { const rl = (ry1 - ry0) * Math.min(1, 0.2 + gr * 0.8) * (1 - st.root * 0.4);
        for (let r = -4; r <= 4; r += type === 'dwc' ? 1 : 2) { let x = cx + r; const len = rl * (1 - Math.abs(r) * 0.08);
          for (let y = ry0; y < ry0 + len; y++) { x += Math.sin(y * 0.35 + r * 2) * 0.5 + r * 0.04;
            if (type === 'nft' && y >= ry1 - 2) { R(x - 6, ry1, 13, 2, rc); R(x - 6, ry1 + 1, 13, 1, rc2); break; } // 管の底を這う根のマット
            if (type === 'media' && bedpxHash(y * 13 + r * 7 + i) < 0.35) continue; // 粒の陰に隠れるところ
            R(x, y, 1, 1, (y + r) % 5 ? rc : rc2); } }
        if (type !== 'media') { R(cx - 6, by - 4, 14, 6, '#2a2f33'); R(cx - 4, by - 2, 10, 1, '#3a4248'); R(cx - 6, by - 4, 14, 1, '#3e464c'); } } // 網カップ
      bedpxPlant(R, p, cx, by, gr, i, bi, st, lit, dark);
    }
  }
  BEDV.fg.putImageData(P.img, bi * W2, 0);
}
// 1枚の葉（2倍の細かさ）：根元から角度aへ伸び、先ほど幅広。中央に葉脈、ふちは濃い色
// o: { vein 葉脈の色（鉄不足は緑を残す）, tip 先の焼け(0〜1), k ふちの焼け(0〜1), spot まだらの斑(0〜1), spotC 斑の色, wilt しおれ, seed, crinkle 縮れ }
function bedpxLeaf(R, cx, by, a, len, wMax, L, o) {
  const sx = Math.sin(a), cy = Math.cos(a), tipFrom = 1 - 0.22 * (o.tip || 0), sd = o.seed || 0;
  for (let k = 1; k <= len; k++) {
    const u = k / len, droop = (o.wilt || 0) * u * u * len * 0.9, x = cx + sx * k * (1 - (o.wilt || 0) * 0.2), y = by - cy * k + droop, w = Math.max(1, Math.round(wMax * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.85)))), x0 = Math.round(x - w / 2);
    if (o.tip > 0.05 && u > tipFrom) { R(x0, y, w, 1, u > tipFrom + 0.12 ? BP.brown[1] : BP.brown[2]); if (w > 2) R(x0, y, 1, 1, BP.brown[0]); continue; } // 葉先が茶色く枯れる
    const h = w >> 1; R(x0, y, w - h, 1, L[2]); if (h) R(x0 + w - h, y, h, 1, L[3]); // 左が陰、右が日向
    if (o.crinkle && w > 4 && (k + sd) % 3 === 0) R(x0 + 1 + ((k * 7 + sd) % Math.max(1, w - 2)), y, 2, 1, L[1]); // 縮れの影
    if (w >= 3) { const sc = o.k > 0.05 && bedpxHash(sd * 31 + k) < o.k * 1.3; R(x0, y, 1, 1, sc ? BP.brown[2] : L[1]); R(x0 + w - 1, y, 1, 1, sc && bedpxHash(sd * 17 + k) < 0.7 ? BP.brown[3] : L[1]); if (sc && w > 6) R(x0 + 1, y, 1, 1, BP.brown[3]); }
    if (w >= 4) { R(Math.round(x), y, 1, 1, o.vein || L[4]); if (k % 3 === 0 && w >= 6) { const d = Math.max(1, w >> 2); R(Math.round(x) - d, y + 1, d, 1, o.vein || L[3]); R(Math.round(x) + 1, y + 1, d, 1, o.vein || L[3]); } } // 中央と脇の葉脈
    if (o.spot > 0.05 && w >= 3 && bedpxHash(sd * 53 + k * 3) < o.spot * 0.6) R(x0 + 1 + bedpxHash(sd + k * 11) * (w - 2), y, 2, k % 2 ? 2 : 1, o.spotC);
  }
}
// 卵形の葉（バジル）：茎の横に付き、先が少し上を向く。上側が日向、下側が陰。中央に葉脈
// d＝1で右、-1で左。o は bedpxLeaf と同じ（vein, tip, k, spot, spotC, wilt, seed）
function bedpxOval(R, cx, cy, a, b, d, L, o) {
  const sd = o.seed || 0, wl = o.wilt || 0;
  for (let yy = -b; yy <= b; yy++) {
    const hw = Math.max(1, Math.round(a * Math.sqrt(Math.max(0, 1 - (yy / (b + 0.5)) ** 2)))), y = cy + yy;
    for (let xx = -hw; xx < hw; xx++) { const u = (xx * d + a) / (2 * a), x = cx + xx, droop = Math.round((wl * 1.4 - 0.25) * u * u * a); // 外側ほど持ち上がる（しおれると垂れる）
      let c = yy < -b / 3 ? L[3] : yy > b / 3 ? L[1] : L[2];
      if (yy === 0 && u < 0.9) c = o.vein || L[4];
      else if (Math.abs(yy) === b || xx === -hw || xx === hw - 1) { c = L[1]; if (o.k > 0.05 && bedpxHash(sd * 31 + xx * 3 + yy) < o.k * 1.3) c = BP.brown[2]; }
      if (o.tip > 0.05 && u > 1 - 0.3 * o.tip) c = u > 1 - 0.15 * o.tip ? BP.brown[1] : BP.brown[2]; // 先が茶色く枯れる
      if (o.spot > 0.05 && bedpxHash(sd * 53 + xx * 7 + yy * 13) < o.spot * 0.12) c = o.spotC;
      R(x, y + droop, 1, 1, c); }
  }
}
// アブラムシ（新芽に群がる緑の粒）と、下の葉のてかり（甘露）。天敵の寄生バチがいれば金色の丸いマミー
function bedpxAphids(R, cx, ytop, h, st, seed) {
  if (st.pest < 0.03) return; const nA = Math.round(st.pest * 16);
  for (let k = 0; k < nA; k++) { const x = cx - 5 + bedpxHash(k + seed * 9) * 11, y = ytop + bedpxHash(k * 5 + seed) * h * 0.45; R(x, y, 2, 1, BP.aphid); R(x + (k % 2 ? 1 : 0), y + 1, 1, 1, BP.aphidD); }
  if (st.pest > 0.3) for (let k = 0; k < Math.round(st.pest * 8); k++) R(cx - 8 + bedpxHash(k * 3 + seed * 7) * 17, ytop + h * 0.5 + bedpxHash(k * 13 + seed) * h * 0.45, 1, 1, BP.dew);
  if (st.mummy) for (let k = 0; k < 3; k++) { const x = cx - 4 + bedpxHash(k * 19 + seed) * 9, y = ytop + 2 + bedpxHash(k * 23 + seed) * h * 0.4; R(x, y, 2, 2, BP.mummy); R(x, y, 1, 1, '#e8d09a'); }
}
// 1株（2倍の細かさ）。cx, by は細かい画布の座標、葉色は全景と同じ5段に状態を混ぜる
function bedpxPlant(R, p, cx, by, gr, i, bi, st, lit, dark) {
  const sp = p.sp, v = 0.85 + bedpxHash(i + bi * 31) * 0.3, seed = i * 13 + bi * 7, wilt = st.wilt;
  const vary = bedpxHash(i * 5 + bi * 3) * 0.3 - 0.15; // 株ごとの出方のばらつき
  // 古い外葉／若い内葉の色
  const Lold = bedpxPal(Math.min(1, st.nY * (1.1 + vary) + st.old * 0.5 + st.over * 0.35), st.cold, st.hot, Math.min(1, st.dead + st.old * 0.3), dark, lit);
  const Lnew = bedpxPal(Math.max(st.nY * 0.75, st.feY * (0.9 + vary)), st.cold * 0.7, st.hot, st.dead * 0.7, dark, lit);
  const fev = st.feY > 0.15 ? bedpxPal(0, 0, 0, 0, dark, lit)[2] : null; // 鉄不足：葉脈だけ緑のまま
  const spot = Math.max(st.cold * 0.8, st.ph), spotC = st.cold >= st.ph ? '#1a1020' : '#c8cc9a';
  const oOld = { k: Math.max(st.k, st.dry * 0.8), wilt, spot, spotC, seed }, oNew = { vein: fev, tip: st.tip, k: Math.max(st.k * 0.5, st.dry * 0.5), wilt: wilt * 0.7, spot: spot * 0.6, spotC, seed: seed + 3 };
  const Ls = bedpxPal(0, 0, 0, 0, dark, lit);
  // とう立ち：花茎が伸びて花が咲く
  if (p.bolted && (sp === 'lettuce' || sp === 'basil' || sp === 'chard')) {
    const sh = Math.round((28 + gr * 28) * (0.8 + bedpxHash(i + 7) * 0.4)), fc = sp === 'lettuce' ? '#e8d24a' : sp === 'basil' ? '#f1ece4' : '#9fb85a', top = by - sh - 30;
    for (let k = 0; k < sh + 10; k++) R(cx + Math.round(Math.sin(k * 0.08) * 1.5), by - 20 - k, 2, 1, Ls[k % 6 ? 2 : 1]);
    for (let k = 0; k < 6; k++) { const yy = by - 30 - k * Math.round(sh / 6), d = k % 2 ? -1 : 1; R(cx + (d > 0 ? 2 : -4), yy, 4, 2, Ls[3]); R(cx + (d > 0 ? 5 : -5), yy - 1, 1, 1, Ls[4]); } // 茎に付く小さな尖った葉
    for (let k = 0; k < 7; k++) { const fx = cx - 4 + bedpxHash(k + i * 3) * 9, fy = top - bedpxHash(k * 7 + i) * 10; R(fx, fy, 2, 2, fc); R(fx, fy + 2, 1, 2, Ls[2]); }
  }
  if (sp === 'lettuce') { // ロメイン：根元から扇に立ち上がる細長い葉。外葉は古い葉、内葉は若い葉
    const h = Math.max(6, Math.round((6 + Math.min(1.05, gr) * 64) * v * (1 + st.over * 0.25) * (p.bolted ? 0.75 : 1))), spread = (0.16 + bedpxHash(i * 3 + bi) * 0.12) * Math.min(1, 0.4 + gr) * (1 + wilt * 0.8);
    const seq = gr < 0.3 ? [0, -0.8, 0.8] : [-1.5, 1.5, -0.9, 0.9, -0.35, 0.35, 0];
    if (st.over > 0.2 || st.old > 0.2) for (const d of [-1, 1]) bedpxLeaf(R, cx + d * 2, by, d * 0.8, Math.round(h * 0.32), 12, bedpxPal(0.7, 0, 0, 1, dark, lit), { seed: seed + d, wilt: 0.7, k: 0.8 }); // 枯れて垂れた下葉
    seq.forEach((f, k) => { const outer = Math.abs(f) > 1; bedpxLeaf(R, cx, by, f * spread, Math.round(h * (outer ? 0.6 : 0.8 + 0.2 * (1 - Math.abs(f) / 1.4))), Math.max(3, Math.round((outer ? 13 : 17) * Math.min(1, 0.35 + gr))), outer ? Lold : Lnew, Object.assign({}, outer ? oOld : oNew, { seed: seed + k * 5, crinkle: !outer })); });
    R(cx - 4, by, 10, 2, Lold[0]);
    bedpxAphids(R, cx, by - h, h, st, seed);
  } else if (sp === 'basil') { // バジル：茎に卵形の葉が対で付き、下ほど大きい。下の対が古い葉、てっぺんは新芽
    const h = Math.max(6, Math.round((6 + gr * 52) * v * (1 + st.over * 0.25))), nodes = Math.max(1, Math.floor(h / 9)), W = 3 + gr * 7;
    R(cx, by - h, 2, h, st.over > 0.3 ? BP.brown[3] : Ls[1]); if (st.over > 0.3) R(cx, by - h * 0.4, 2, h * 0.4, BP.brown[2]); // 採り遅れると茎が木のように硬くなる
    for (let j = 0; j < nodes; j++) { const old = j < nodes / 3, young = j > nodes * 0.7, yy = by - 5 - j * 9, L = Math.max(3, Math.round(W * (1 - j / (nodes + 1.5)) + 2));
      if (old && st.over > 0.5) continue; // 下葉が落ちて茎だけ
      const Lc = old ? Lold : young ? Lnew : bedpxPal(Math.max(st.nY * 0.8, st.feY * 0.5), st.cold, st.hot, st.dead, dark, lit), o = old ? oOld : young ? oNew : { k: st.dry * 0.6, wilt, spot, spotC, seed, vein: fev && st.feY > 0.3 ? fev : null, tip: st.tip * 0.5 };
      for (const d of [-1, 1]) bedpxOval(R, cx + 1 + d * (L + 1), yy - Math.round(L * 0.25), L, Math.max(2, Math.round(L * 0.55)), d, Lc, Object.assign({}, o, { seed: seed + j * 4 + d }));
    }
    R(cx - 2, by - h - 4, 6, 4, Lnew[3]); R(cx, by - h - 4, 2, 2, Lnew[4]);
    if (st.cold > 0.15) for (let k = 0; k < Math.round(st.cold * 6); k++) R(cx - 8 + bedpxHash(k * 7 + seed) * 16, by - 6 - bedpxHash(k * 3 + seed) * h * 0.8, 2, 2, '#160c16'); // 寒さで葉に黒い斑（バジルの低温障害）
    bedpxAphids(R, cx, by - h - 4, h, st, seed);
  } else if (sp === 'chard') { // チャード：赤や黄の太い茎に、縮れた大きな葉。外側の葉が古い
    const h = Math.max(8, Math.round((8 + gr * 64) * v)), stc = i % 3 === 0 ? ZR.gold : ZR.red;
    if (st.over > 0.3 || st.old > 0.3) bedpxLeaf(R, cx - 3, by, -1.1, Math.round(h * 0.55), 18, bedpxPal(0.8, 0, 0, 1, dark, lit), { seed, wilt: 0.8, k: 0.8 }); // 枯れて垂れた外葉
    [[-4, -0.4, true], [4, 0.4, true], [0, 0.05, false]].forEach(([dx, a, outer], k) => { const sx = Math.sin(a), sl = Math.round(h * 0.45), aw = a * (1 + wilt * 0.6);
      for (let j = 0; j < sl; j++) R(cx + dx + Math.sin(aw) * j, by - j, 2, 1, stc[j % 6 ? 2 : 3]); // 太い茎
      bedpxLeaf(R, cx + dx + Math.sin(aw) * sl, by - sl, aw, Math.round(h * 0.6), Math.round(20 * Math.min(1, 0.4 + gr)), outer ? Lold : Lnew, Object.assign({}, outer ? oOld : oNew, { vein: (outer || !fev) ? stc[3] : stc[3], seed: seed + k * 7, crinkle: true })); });
    bedpxAphids(R, cx, by - h, h, st, seed);
  } else if (sp === 'kangkong') { // 空芯菜：太く明るい中空の茎がしなって伸び、節ごとに矢じり形の細長い葉
    const h = Math.max(6, Math.round((6 + gr * 60) * v)), a0 = (i % 2 ? 0.35 : -0.35) * (1 + wilt * 0.8), stc = bedpxPal(0, st.cold, st.hot, st.dead, dark, lit);
    let x = cx, y = by;
    for (let j = 0; j < h; j++) { const u = j / h, a = a0 * u; x = cx + Math.sin(a) * j * 0.8; y = by - j + wilt * u * u * h * 0.3; R(Math.round(x), Math.round(y), 2, 1, stc[j % 7 ? 3 : 4]); if (j % 7 === 0) R(Math.round(x), Math.round(y), 2, 1, stc[1]); } // 中空の茎（節で色が締まる）
    const nodes = Math.max(1, Math.floor(h / 10));
    for (let j = 1; j <= nodes; j++) { const u = j / (nodes + 0.5), yy = by - u * h + wilt * u * u * h * 0.3, xx = cx + Math.sin(a0 * u) * u * h * 0.8, d = (j + i) % 2 ? 1 : -1, old = j === 1, young = j === nodes;
      bedpxLeaf(R, xx + d, yy, d * (0.9 - u * 0.3) + a0 * u, Math.round((8 + gr * 14) * (young ? 0.7 : 1)), Math.round(4 + gr * 4), old ? Lold : young ? Lnew : stc, Object.assign({}, old ? oOld : young ? oNew : { wilt, seed: seed + j }, { seed: seed + j * 5 })); }
    R(Math.round(x) - 1, Math.round(y) - 2, 3, 2, Lnew[3]);
    bedpxAphids(R, cx, by - h, h, st, seed);
  } else if (sp === 'cress') { // クレス：細い茎がびっしり。先に小さな丸い葉
    const h = Math.max(2, Math.round((2 + gr * 24) * v)), Lc = bedpxPal(Math.max(st.nY, st.feY * 0.8), st.cold, st.hot, st.dead, dark, lit);
    for (let k = -3; k <= 3; k++) { const hh = Math.max(2, h + Math.round((bedpxHash(i * 7 + k + bi * 3) - 0.5) * 8)), x = cx + k * 2, lean = Math.round(wilt * hh * 0.5) * (k < 0 ? -1 : 1);
      for (let y = 0; y < hh; y++) R(x + Math.round(lean * (y / hh) * (y / hh)), by - y, 1, 1, y < 3 ? '#cfd8b0' : Ls[2]);
      const tx = x + lean, ty = by - hh + Math.round(wilt * hh * 0.3), burnt = st.tip > 0.1 && bedpxHash(k + i * 5) < st.tip;
      R(tx - 2, ty - 2, 5, 2, burnt ? BP.brown[2] : Lc[3]); R(tx - 1, ty - 3, 3, 1, burnt ? BP.brown[1] : Lc[4]); R(tx - 2, ty, 5, 1, Lc[2]);
      if (st.k > 0.2 && bedpxHash(k * 3 + i) < st.k) R(tx + 2, ty - 2, 1, 2, BP.brown[2]); }
  } else if (sp === 'tomato') { // トマト：吊り紐に誘引したつる。左右交互の複葉。下の葉が古い。房に花と実
    const h = Math.min(by - 24, Math.round((16 + Math.min(1, gr) * 140) * v));
    R(cx + 2, 18, 1, by - 18, '#b9ad8a'); // 吊り紐
    for (let k = 0; k < h; k++) R(cx + Math.round(Math.sin(k * 0.075) * 2.4), by - k, 3, 1, Ls[k % 8 ? 1 : 0]);
    const nL = Math.floor(h / 12);
    for (let j = 0; j < nL; j++) { const right = j % 2, ly = by - 12 - j * 10, Lseg = 18 + (j % 3 === 0 ? 6 : 0), d = right ? 1 : -1, old = j < nL * 0.35, Lc = old ? Lold : j > nL * 0.75 ? Lnew : bedpxPal(st.nY * 0.6, st.cold, st.hot, st.dead, dark, lit), o = old ? oOld : oNew;
      for (let k = 0; k < Lseg; k++) { const x = cx + d * (3 + k), y = ly + Math.round(k * k / Lseg * 0.5) + Math.round(wilt * k * 0.6); R(x, y, 1, 2, Ls[1]);
        if (k % 5 === 2) { const lw = 4; for (const s of [-1, 1]) { const brn = (o.k > 0.1 && bedpxHash(seed + j * 9 + k + s) < o.k) || (!old && st.tip > 0.1 && k > Lseg - 6 && bedpxHash(j + k) < st.tip);
          R(x - 1, y + (s < 0 ? -lw + 1 : 2), 3, lw - 1, Lc[s < 0 ? 3 : 2]); R(x, y + (s < 0 ? -lw + 1 : 2), 1, lw - 1, fev && !old ? fev : Lc[4]); R(x + d, y + (s < 0 ? -lw + 1 : lw), 1, 1, brn ? BP.brown[2] : Lc[1]);
          if (spot > 0.1 && bedpxHash(seed + k * 3 + j) < spot) R(x - 1, y + (s < 0 ? -2 : 3), 1, 1, spotC); } } } }
    if (gr >= 1) { // 房：上に花、下ほど実が大きく色づく。実の数はいまの着果数と熟した数から
      const fr = (p.fruits || []).slice().sort((a, b) => b - a), ripe = p.ripe || 0, over = (p.ripeAge || 0) > 24 * 5, nT = 5, fruits = [];
      for (let k = 0; k < Math.min(ripe, 8); k++) fruits.push(1.1); for (const f of fr) if (fruits.length < 16) fruits.push(f);
      for (let k = 0; k < nT; k++) { const ty = by - 30 - k * Math.max(14, (h - 50) / nT), tx = cx + (k % 2 ? 9 : -12);
        R(tx, ty - 2, 8, 1, Ls[1]); // 房の軸
        const mine = fruits.filter((_, m) => m % nT === k);
        if (k === nT - 1 || !mine.length) { for (let m = 0; m < 3; m++) { R(tx + m * 3, ty - 1, 2, 2, '#f0d24a'); R(tx + m * 3, ty + 1, 1, 1, '#c8a030'); } continue; } // 花（黄色）
        mine.forEach((f, m) => { const s = f > 1 ? 6 : Math.max(2, Math.round(2 + Math.min(1, f) * 4)), fx = tx + m * 6 - 4, fy = ty + (m % 2) * 3;
          const col = f > 1 ? (over ? ['#4a1414', '#6e1c18', '#8f2a20', '#a8392a', '#c06a50'] : ZR.red) : f > 0.8 ? ['#6a4a1c', '#a8642a', '#d98a3a', '#e9a85a', '#f4d08a'] : ['#2f5a31', '#4f8a3f', '#6fa84a', '#8cbf5a', '#b8d88a'];
          R(fx, fy + 1, s, s - 2, col[2]); R(fx + 1, fy, s - 2, s, col[2]); R(fx + 1, fy + s - 1, s - 2, 1, col[1]); R(fx + 1, fy + 1, 1, 1, col[4]); R(fx + Math.floor(s / 2), fy - 1, 1, 1, Ls[1]); // 丸い実とへた
          if (st.ber > 0.1 && s >= 4 && bedpxHash(m + k * 7) < st.ber) R(fx + 1, fy + s - 2, s - 2, 2, '#1a1208'); // 尻腐れ：実の尻が黒い
          if (over && f > 1 && (m + k) % 2 === 0) R(fx + 2, fy + 1, 1, s - 2, '#e0c08a'); }); } // 熟れすぎ：割れ
    }
    bedpxAphids(R, cx, by - h, h * 0.5, st, seed);
  }
}
(function bedpxLoop(time) { requestAnimationFrame(bedpxLoop); if (!BEDV.cv || BEDV.wrap.hidden || !S || !isMain(S)) return; if (time - BEDV.last < 66) return; BEDV.last = time; bedpxDraw(time); })(0);
