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
  const { vw, maxH } = cardsVis();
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
// 中身（ヘドロ・泡・流れ込む粒・浮きかす・人）は2倍細かいドットで描く別の画布（384×216）。最後に重ねる（2026-12-11）
function sepFine() { let F = SEPV.f2; if (!F) { const c = document.createElement('canvas'); c.width = SEPV.W * 2; c.height = SEPV.H * 2; F = SEPV.f2 = { c, g: c.getContext('2d') }; } F.g.clearRect(0, 0, F.c.width, F.c.height); return F; }
// 2色の間の色（#rrggbb）。1コマに数回しか呼ばない
function sepMix(a, b, k) { k = Math.max(0, Math.min(1, k)); const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
// ヘドロの色：浅い所・新しい所は茶色、深い所・腐ると黒（5段）
const SEP_MUD = ['#8a6038', '#6e4a2a', '#4e3520', '#2e2218', '#171a15'];
function sepDraw(time) {
  const g = SEPV.og, Wd = SEPV.W, Hd = SEPV.H, P = SEP_PAL, R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const F = sepFine(), gf = F.g, RF = (x, y, w, h, col) => { gf.fillStyle = col; gf.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const sep = S.sep, solids = sep ? sep.solids : 0, rot = sep ? sep.rot : 0, run = pumpRunning(S), cap = sepCap(S);
  const t = time * 0.001, dt = Math.min(0.2, Math.max(0, t - (SEPX.lt || t))); SEPX.lt = t;
  SEPX.tr = (SEPX.tr || 0) + (run ? dt : 0); const tr = SEPX.tr; // 流れの時計：ポンプが止まると進まない
  // 排泥を見つけたら人の動きを始める
  if (SEPX.pending && sep) { SEPX.pending = false; SEPX.lastDrain = null; SEPX.anim = { t0: t, amt: Math.min(1, (sep.lastDrainOut || 0) / 300) }; }
  if (sep) { if (SEPX.lastDrain != null && sep.lastDrain !== SEPX.lastDrain && sep.lastDrainOut) SEPX.anim = { t0: t, amt: Math.min(1, (sep.lastDrainOut || 0) / 300) }; SEPX.lastDrain = sep.lastDrain; }
  const an = SEPX.anim && t - SEPX.anim.t0 < 8.2 ? SEPX.anim : null, at = an ? t - an.t0 : 99;
  // 状態をまとめる
  const drainK = an && at > 2 && at < 4.5 ? Math.min(1, (at - 2) / 2.5) : (an && at >= 4.5 ? 1 : 0);
  const shown = an ? solids + (1 - drainK) * (an.amt * cap * 0.6) : solids;
  const fill = Math.min(1, shown / cap), mudH = Math.round(fill * 28), mudTop = 83 - mudH;
  const days = sep ? Math.max(0, (S.t - sep.lastDrain) / 24) : 0;
  const fresh = sep && !an ? Math.max(0, 1 - days * 2) * (solids < 60 ? 1 : 0) : 0; // 排泥してから半日：水が澄んで底の鉄が見える
  const N = S.sepN || 1, k = S.pumpPower || 1;
  const inPoop = run ? (S.wPoop || 0) * (1 - Math.pow(0.85, N)) * k : 0, inFood = run ? (S.wFood || 0) * (1 - Math.pow(0.92, N)) * k : 0; // 1時間に流れ込む糞・食べ残し（g）
  const over = sep && run && solids >= cap * 0.97 ? 1 : 0; // 溢れてベッドへ流れている
  const turb = Math.max(0, Math.min(1, rot * 0.65 + Math.min(1, (inPoop + inFood) / 4) * 0.25 + over * 0.45) - fresh * 0.3); // 水の濁り
  const mudCol = SEP_MUD[Math.min(4, Math.floor(0.6 + rot * 3.6))];
  // 背景：壁と土間
  R(0, 0, Wd, Hd, P.sky0); R(0, 0, Wd, 40, P.sky1); R(0, 96, Wd, 12, P.ground); R(0, 103, Wd, 5, P.ground2);
  // ---- 左：魚タンク（IBC）の端。籠の格子・白い壁・水 ----
  R(0, 14, 34, 80, '#3f4b57'); R(0, 18, 30, 74, '#c3cecf'); R(0, 26, 28, 66, P.waterD); R(0, 26, 28, 1, P.waterL);
  for (let y = 14; y < 94; y += 13) R(0, y, 34, 1, '#93a0a6'); R(32, 14, 2, 80, '#93a0a6'); R(16, 14, 1, 80, '#65727c');
  R(-2, 94, 38, 5, '#1d2124'); // パレット
  for (let q = 0; q < 3; q++) R(6 + q * 8 + Math.round(Math.sin(t * 1.5 + q) * 2), 40 + q * 14, 4, 2, '#47524f'); // 魚の影
  // 魚タンクの底に溜まっている糞・食べ残し（流れ込む前の量）
  { const nb = Math.min(26, Math.round(((S.wPoop || 0) + (S.wFood || 0)) * 1.5)); for (let q = 0; q < nb; q++) RF(2 + sepHash(q + 600) * 50, 182 - (q % 3), 2, 1, q % 3 ? '#4a3a26' : '#8a6a44'); }
  // ---- 分離層：円筒 x66..118 y20..62、下はコーンで先 y84 ----
  const cx = 92;
  // 2台目以降：奥に並ぶ影（台数ぶん溜められる）
  for (let q = Math.min(3, N) - 1; q >= 1; q--) { const ox = 66 + q * 5, oy = 20 - q * 3; R(ox, oy, 52, 42, q === 1 ? '#4a545a' : '#3c454a'); R(ox, oy, 52, 1, '#6c777d'); }
  R(64, 84, 56, 2, P.steelD); R(68, 60, 3, 36, P.steelD); R(113, 60, 3, 36, P.steelD); // 架台
  R(66, 20, 52, 42, P.steel); R(68, 20, 48, 42, P.steelD);
  for (let y = 62; y < 84; y++) { const hw = Math.round(26 - (y - 62) * (23 / 22)); R(cx - hw, y, hw * 2, 1, P.steel); R(cx - hw + 2, y, hw * 2 - 4, 1, P.steelD); }
  const inW = y => y < 62 ? 24 : Math.max(2, Math.round(24 - (y - 62) * (23 / 22)) - 1);
  // 水：澄んでいれば青緑、濁ると茶緑。排泥直後は明るく澄む
  const wCol = sepMix(fresh > 0 ? '#3a8a94' : P.water, '#4b5236', turb), wColD = sepMix(P.waterD, '#363b26', turb), wColL = sepMix(P.waterL, '#6a6a44', turb);
  for (let y = 24; y < 83; y++) R(cx - inW(y), y, inW(y) * 2, 1, y > 70 ? wColD : wCol);
  if (fresh > 0.2) for (let y = 74; y < 83; y++) R(cx - inW(y), y, inW(y) * 2, 1, '#6f8a8c'); // 底の鉄が見えている
  for (let q = 0; q < 14; q++) { const ph = (sepHash(q) + tr * 0.08) % 1, y = 80 - ph * 55, side = q % 2 ? 1 : -1, x = cx + side * (inW(y) - 3 - (q % 3)); if (y > 25 && y < mudTop) R(x, y, 2, 1, wColL); }
  // 満杯の線（容量いっぱいの高さ）：外側に赤い印、内側に点線
  const capY = 55; R(64, capY, 3, 1, '#c9473a'); R(117, capY, 3, 1, '#c9473a');
  for (let x = 70; x < 114; x += 4) RF(x * 2, capY * 2, 3, 1, over ? '#e0584a' : 'rgba(201,71,58,.55)');
  // 内壁のぬめり（排泥してからの日数で厚くなる）
  { const th = Math.min(4, Math.round(days / 3.5)); if (th > 0) for (let yf = 50; yf < mudTop * 2; yf += 2) { const y = yf >> 1, w = inW(y) * 2, a = 0.5 + sepHash(yf) * 0.5;
    const l = Math.round(th * a), r = Math.round(th * sepHash(yf + 9)); RF((cx * 2) - w, yf, l, 2, '#4f5a32'); RF((cx * 2) + w - r, yf, r, 2, '#4f5a32'); if (yf % 6 === 0) RF((cx * 2) - w + l, yf, 1, 1, '#6f7a42'); } }
  // ---- ヘドロ（細かいドット）：量で高さ、深さと腐りで色。表面はでこぼこ ----
  const botF = 166, topF = mudTop * 2;
  if (mudH > 0) {
    for (let yf = topF; yf < botF; yf++) { const y = yf >> 1, w = inW(y) * 2, d = (yf - topF) / Math.max(1, botF - topF);
      const lv = Math.min(4, Math.floor(d * 1.6 + rot * 3.2 + sepHash(yf * 3) * 0.6)); RF(cx * 2 - w, yf, w * 2, 1, SEP_MUD[lv]);
      const nd = (w >> 3) + 1; for (let q = 0; q < nd; q++) { const h = sepHash(yf * 17 + q), x = cx * 2 - w + h * (w * 2 - 2);
        RF(x, yf, h < 0.5 ? 2 : 1, 1, lv < 2 ? (h < 0.3 ? '#a07a4c' : SEP_MUD[lv + 1]) : (h < 0.25 && rot > 0.5 ? '#0b0d0b' : SEP_MUD[Math.max(0, lv - 1)])); } // 粒
      if (rot > 0.55 && sepHash(yf * 7 + 1) < (rot - 0.5) * 0.6) RF(cx * 2 - w + sepHash(yf * 5) * (w * 2 - 2), yf, 2, 1, '#8a9a88'); } // 腐ってガスの溜まった小穴
    // 表面のでこぼこ・ふわっとした新しい層
    const wT = inW(mudTop) * 2; for (let x = cx * 2 - wT; x < cx * 2 + wT; x += 3) { const h = Math.round(sepHash(x * 1.3) * 3), b = Math.round(Math.sin(t * 0.8 + x * 0.2) * (run ? 0.5 : 0)); RF(x, topF - h - b, 3, h + b + 1, rot < 0.5 ? SEP_MUD[0] : SEP_MUD[2]); }
    // 新しく積もった食べ残し（オレンジの粒）：流れ込む食べ残しが多いほど
    const nf = Math.min(20, Math.round(inFood * 8)); for (let q = 0; q < nf; q++) RF(cx * 2 - wT + 2 + sepHash(q + 40) * (wT * 2 - 4), topF - 1 + (q % 3), 2, 2, '#c08a44');
  }
  // ---- 流れ込む粒（細かいドット）：糞は細長い茶色、食べ残しは丸いオレンジ。ポンプが止まると来ない ----
  if (run) {
    const mouthF = 104, np = Math.min(36, Math.round(inPoop * 10)), nfd = Math.min(20, Math.round(inFood * 10));
    for (let q = 0; q < np + nfd; q++) { const food = q >= np, sp = (food ? 0.16 : 0.07) + 0.06 * sepHash(q + 200), ph = (sepHash(q + 300) + tr * sp) % 1;
      const y = mouthF + ph * (topF - mouthF), x = cx * 2 + (sepHash(q + 400) - 0.5) * (12 + ph * 50) + Math.sin(tr * 2 + q) * 2;
      if (y < topF - 1) food ? RF(x, y, 2, 2, '#c08a44') : RF(x, y, 1, 3 + (q % 2), q % 3 ? '#4a3420' : '#6b4c2c'); }
    // 口のまわりの渦（流れている）
    for (let q = 0; q < 6; q++) { const a = tr * 3 + q * 1.05; RF(cx * 2 + 1 + Math.cos(a) * 9, 106 + Math.sin(a) * 2.5, 1, 1, 'rgba(207,227,230,.6)'); }
  } else if (sep) { const dp = ((t * 0.4) % 1); RF(cx * 2 + 1, 104, 2, 1 + Math.round(dp * 2), wColL); } // 止まっている：口からしずくが垂れるだけ
  // ---- 溢れ：満杯で、ヘドロの雲が上がって右上の出口からベッドへ流れていく ----
  if (over) {
    for (let q = 0; q < 30; q++) { const ph = (sepHash(q + 500) + tr * (0.12 + 0.08 * sepHash(q + 520))) % 1, y = topF - ph * (topF - 50);
      const x = cx * 2 - 40 + sepHash(q + 540) * 70 + ph * ph * 30; if (x < 230) RF(x, y, 2, q % 3 ? 1 : 2, q % 2 ? '#5a4128' : '#3a2a1c'); }
    for (let yf = 50; yf < topF; yf += 3) RF(cx * 2 - 46 + sepHash(yf) * 92, yf, 3, 1, 'rgba(70,50,30,.5)'); // 舞い上がった濁り
  }
  // ---- 腐り：泡が上がり、水面に黒い浮きかすと泡 ----
  if (sep && rot > 0.2) {
    const nbub = Math.round((rot - 0.2) * 44);
    for (let q = 0; q < nbub; q++) { const sp = 0.12 + 0.12 * sepHash(q + 70), ph = (sepHash(q + 50) + t * sp) % 1, y = topF - ph * (topF - 50), x = cx * 2 - 40 + sepHash(q + 90) * 80 + Math.sin(t * 3 + q) * 1.5, s = 1 + (sepHash(q + 110) * 2.2 | 0);
      if (y > 50 && !(x > 178 && x < 192 && y < 104)) { RF(x, y, s, s, '#a9bba8'); if (s > 1) RF(x, y, 1, 1, '#dfe8de'); } }
    if (rot > 0.4) { const nm = Math.round((rot - 0.4) * 18); for (let q = 0; q < nm; q++) { const w = 6 + sepHash(q + 130) * 12, x = 140 + ((sepHash(q + 150) * 90 + t * 1.5 * (q % 2 ? 1 : -1)) % 90 + 90) % 90;
      if (x + w > 178 && x < 192) continue; RF(x, 48, w, 3, '#22201a'); RF(x + 1, 46, w - 2, 2, '#3a3628'); RF(x + 2, 47, 2, 2, '#c9d4c8'); RF(x + w - 3, 46, 1, 1, '#c9d4c8'); RF(x + 3, 51, w - 6, 1, '#2e2a1e'); } } // 浮きかす
    if (rot > 0.6) for (let q = 0; q < 8; q++) RF(142 + q * 11 + ((t * 3 | 0) % 3), 47, 3, 1, P.foam); // 泡のふち
  }
  if (!run && sep) for (let q = 0; q < 18; q++) RF(140 + sepHash(q + 700) * 90, 48, 1 + (q % 2), 1, '#8d9b94'); // 止まった水面：ほこりが浮いたまま動かない
  if (fresh > 0) for (let q = 0; q < 6; q++) if (((t * 1.3 + sepHash(q + 720)) % 1) < 0.4) RF(cx * 2 - 40 + sepHash(q + 730) * 80, 60 + sepHash(q + 740) * 90, 1, 1, '#d8f0f2'); // 澄んだ水のきらめき
  R(cx - 24, 24, 48, 1, wColL);
  // 流入管：IBCの上から短く来て、真ん中を下へ。口は y50
  R(30, 10, 66, 4, P.pipe); R(30, 10, 66, 1, P.steelL); R(90, 10, 5, 42, P.pipe); R(90, 10, 1, 42, P.steelL); R(88, 50, 9, 2, P.pipeD);
  if (run) { const ph = (tr * 0.7) % 1; R(32 + Math.round(ph * 56), 11, 4, 1, inPoop + inFood > 1 ? '#7a6a48' : P.waterL); }
  // ---- 右：栽培槽の端。溢れ口から短い管で入る ----
  R(116, 24, 46, 4, P.pipe); R(116, 24, 46, 1, P.steelL); R(158, 24, 4, 20, P.pipe);
  if (run) { for (let q = 0; q < (over ? 3 : 1); q++) { const ph = (tr * 0.6 + q / 3) % 1; R(118 + Math.round(ph * 38), 26, 4, 1, over ? '#6b4c2c' : P.waterL); }
    for (let y = 44; y < 47; y++) R(159 + (y % 2), y, 2, 1, over ? '#6b4c2c' : P.waterL); } // 管の先から落ちる水（溢れているとヘドロ色）
  R(150, 44, 42, 20, '#3f4b57'); R(152, 46, 40, 16, '#574032'); for (let i = 0; i < 40; i += 2) R(152 + i, 46, 1, 1, '#7a5d45');
  // ベッドに流れ着いたヘドロ（目詰まりのもと）：黒っぽいしみ
  { const nb = Math.min(14, Math.round(Math.sqrt(S.bedSolids || 0) * 0.9)); for (let q = 0; q < nb; q++) RF(304 + sepHash(q + 900) * 76, 92 + (q % 4), 3 + (q % 3) * 2, 2, q % 2 ? '#2a1e14' : '#3a2a1c'); }
  for (const [lx, h] of [[160, 12], [172, 16], [184, 10]]) { for (let q = 0; q < h; q++) R(lx + Math.round(Math.sin(q * 0.4 + t * 0.6) * 0.6), 45 - q, 1, 1, '#336833'); R(lx - 2, 45 - h, 5, 3, '#56913e'); R(lx - 3, 45 - h * 0.6, 3, 2, '#336833'); R(lx + 1, 45 - h * 0.5, 3, 2, '#56913e'); }
  R(156, 64, 3, 32, '#3f4b57'); R(186, 64, 3, 32, '#3f4b57');
  // ---- 壁の計器 ----
  // ① ヘドロの目盛り（分離層の左）：縦の管に目盛り。8割を超えると赤
  { const gx = 46, gy = 30, gh = 40, f = fill; R(gx - 2, gy - 2, 9, gh + 4, '#1a2328'); R(gx, gy, 5, gh, '#0e1316');
    const fh = Math.round(f * gh); R(gx, gy + gh - fh, 5, fh, f > 0.8 ? '#c9473a' : f > 0.5 ? '#cfa646' : '#5c4330');
    if (over && (t * 2 | 0) % 2) R(gx - 2, gy - 2, 9, 1, '#e0584a');
    for (let q = 0; q <= 4; q++) R(gx + 5, gy + Math.round(q * gh / 4), 2, 1, q === 1 ? '#c9473a' : '#93a0a6'); }
  // ② 流量計（右上の壁）：丸い文字盤の針。ポンプが止まると0へ落ちる
  { const fx = 140, fy = 8, r = 6; R(fx - r - 1, fy - 1, r * 2 + 3, r + 4, '#1a2328'); R(fx - r, fy, r * 2 + 1, r + 2, '#dfe6e3');
    const flow = run ? Math.min(1, 0.55 + 0.05 * Math.sin(t * 3)) : 0, a = Math.PI * (1 - flow); for (let q = 0; q <= r; q++) R(fx + Math.round(Math.cos(a) * q), fy + r - Math.round(Math.sin(a) * q), 1, 1, '#c9473a');
    R(fx, fy + r, 1, 1, '#1c1a1e'); R(fx - r, fy + r + 1, r * 2 + 1, 1, '#93a0a6'); }
  // ---- 排泥バルブとバケツ ----
  const leverOpen = an && at > 1.6 && at < 4.6 ? 1 : 0;
  R(89, 84, 6, 4, P.steelD); R(95, 85, leverOpen ? 2 : 7, leverOpen ? 7 : 2, P.steelL); R(90, 88, 3, 3, P.pipeD);
  const bucketHere = !an || at < 5.4;
  const bFill = an ? Math.min(1, Math.max(0, (at - 2) / 2.5)) * (0.4 + 0.6 * an.amt) : 0;
  if (bucketHere) { const bx = 83, by = 90; R(bx, by, 18, 13, '#6f7a80'); R(bx + 1, by + 1, 16, 11, '#4b545a'); R(bx, by, 18, 1, '#9aa5ab'); R(bx - 1, by + 1, 1, 3, '#9aa5ab'); R(bx + 18, by + 1, 1, 3, '#9aa5ab');
    const fh = Math.round(bFill * 10); if (fh) { R(bx + 1, by + 12 - fh, 16, fh, mudCol); R(bx + 1, by + 12 - fh, 16, 1, P.mud1); } }
  if (leverOpen && at > 2) { for (let y = 91; y < 101 - Math.round(bFill * 10); y++) R(90 + Math.round(Math.sin(y * 0.8 + t * 20) * 0.6), y, 3, 1, y % 2 ? mudCol : P.mud0); // ドロの筋
    for (let q = 0; q < 5; q++) { const a = sepHash(q + 800) * Math.PI, r = ((t * 5 + sepHash(q + 810)) % 1) * 5; R(91 + Math.cos(a) * r * (q % 2 ? 1 : -1), 101 - Math.round(bFill * 10) - Math.sin(a) * r, 1, 1, P.fleck); } }
  // ---- 人：右から来て、しゃがんでレバーを開け、バケツを提げて右へ帰る（細かい画布の上に描いて、ヘドロより手前に） ----
  if (an) {
    const R2 = (x, y, w, h, col) => RF(Math.round(x) * 2, Math.round(y) * 2, Math.max(1, Math.round(w)) * 2, Math.max(1, Math.round(h)) * 2, col);
    const vx = 112; let x, pose, dir;
    if (at < 1) { x = 200 - (200 - vx) * at; pose = 'walk'; dir = -1; }
    else if (at < 5) { x = vx; pose = at > 1.4 && at < 1.9 || at > 4.4 ? 'reach' : 'crouch'; dir = -1; }
    else if (at < 5.4) { x = vx; pose = 'carry'; dir = -1; }
    else { x = vx + (at - 5.4) * 34; pose = 'carry'; dir = 1; }
    humanDraw(R2, x, 103, pose, t, dir, { hand: (hx, hy) => { if (pose === 'carry' && at >= 5.4) { R2(hx - 8, hy, 16, 11, '#6f7a80'); R2(hx - 7, hy + 1, 14, 3, mudCol); R2(hx - 8, hy - 3, 1, 3, '#9aa5ab'); R2(hx + 7, hy - 3, 1, 3, '#9aa5ab'); R2(hx - 8, hy - 4, 16, 1, '#9aa5ab'); } } });
  }
  if (!sep) { gf.clearRect(0, 0, F.c.width, F.c.height); g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, Wd, Hd); }
  const c = SEPV.cv, G = SEPV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(SEPV.off, 0, 0, c.width, c.height); G.drawImage(F.c, 0, 0, c.width, c.height);
  const vis = document.getElementById('cd-vis'), nm = vis && vis.querySelector('.nm');
  if (nm) nm.textContent = sep ? `分離層　ヘドロ ${Math.round(solids)}g・${Math.round(solids / cap * 100)}%・${over ? '溢れている' : rot > 0.6 ? '腐っている' : rot > 0.3 ? '腐りかけ' : days < 1 ? '今日排泥' : Math.floor(days) + '日前に排泥'}${run ? '・触ると排泥' : '・流れが止まっている'}` : '分離層　本編で据える（魚タンク→ここ→栽培槽）';
}
(function sepLoop(time) { SEPV.raf = requestAnimationFrame(sepLoop); if (!SEPV.cv || SEPV.cv.hidden || !S) return; sepDraw(time); })(0);
// 排泥したら（ボタンからでも）分離層の場面へ切り替えて、人の動きを見せる
{ const _d = drainSludge; drainSludge = function (S2) { const r = _d.apply(this, arguments); if (S2 === S) SEPX.pending = true; if (S2 === S && typeof CARDS === 'object' && CARDS.on && isMain(S) && !(typeof rbOn === 'function' && rbOn(S)) && typeof cardsCamTo === 'function') { cardsCamTo('sep'); try { document.getElementById('cd-vis').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} } return r; }; }
