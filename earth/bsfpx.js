// ===== ミズアブ（BSF）の箱 — 描き起こし（2026-12-08、状態の見える化 2026-12-11） =====
// 箱の断面。底に糞砂（フラス）、その上に餌の山。幼虫がひしめいて山に群がり、表面が沸き立つように動く
// 餌が増えた瞬間（排泥・収穫くず）は、左上からバケツでザバっと注ぐ。育ちきった黒い幼虫（前蛹）は右の坂を這い上がり、受けのバケツへ落ちる
// 状態の読み方（文字なしで）：
//   餌の量   … 山の高さ。空っぽ＝乾いた糞砂だけで幼虫が散らばってうろつく／あふれる＝縁を越えて外壁を垂れ、床に汁だまり
//   臭う     … 食べきれない餌が残ると山が黒ずみ、白カビの点・小バエ・ゆらぐ臭気
//   幼虫     … 数＝粒の多さ、大きさ＝重さが増すほど太く長い（集めた直後は細く小さい）
//   集め時   … 黒い前蛹が増え、坂を何匹も這い上がり、受けのバケツが黒く満ちる
//   集めた直後 … 山にスコップでえぐった跡、バケツは空
//   寒い     … 幼虫は山の奥で丸く固まり動かない。縁に霜、箱の中が青白い
//   暑すぎ   … 幼虫が表面と壁へ逃げ出し、壁を這い上がる。箱の上に陽炎
// 幼虫と餌の粒は 384×216 の細かい画布（BSFX.f2）に描いて最後に重ねる
const BSFX = { lastFood: null, pour: null, lastLarvae: null, col: -99, surf: new Float32Array(192), f2: null };
function bsfpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function bsfFine() { let F = BSFX.f2; if (!F) { const c = document.createElement('canvas'); c.width = 384; c.height = 216; F = BSFX.f2 = { c, g: c.getContext('2d') }; } F.g.clearRect(0, 0, 384, 216); return F; }
bsfDraw = function (time) {
  if (time - (BSFX.last || 0) < 60) return; BSFX.last = time; // 16コマ/秒で十分（幼虫が多いので）
  const g = BSFV.og, t = time * 0.001, b = S.bsf || { food: 0, larvae: 0, act: 0 }, H = bsfpxHash;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const F = bsfFine(), f = F.g, R2 = (x, y, w, h, col) => { f.fillStyle = col; f.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }; // 細かい画布（座標は粗い画布の2倍）
  const food = b.food || 0, lv = b.larvae || 0, act = b.act || 0, KEEP = typeof BSF_KEEP === 'number' ? BSF_KEEP : 100;
  // 餌が増えたらザバっと／幼虫が急に減ったら「集めた」
  if (BSFX.lastFood != null && food > BSFX.lastFood + 15) BSFX.pour = { t0: t, amt: Math.min(1, (food - BSFX.lastFood) / 600) };
  BSFX.lastFood = food;
  if (BSFX.lastLarvae != null && lv < BSFX.lastLarvae - 20) BSFX.col = t;
  BSFX.lastLarvae = lv;
  const pour = BSFX.pour && t - BSFX.pour.t0 < 4 ? BSFX.pour : null, pt = pour ? t - pour.t0 : 9;
  const justCol = t - BSFX.col < 12 ? 1 - (t - BSFX.col) / 12 : 0; // 集めた直後（12秒かけて薄れる）
  const T = S.bsf && typeof outdoorT === 'function' ? outdoorT(S) : 25;
  const cold = S.bsf && act <= 0, hot = S.bsf && !cold ? Math.max(0, Math.min(1, (T - 34) / 5)) : 0; // 暑すぎ：34℃から這い出し始め、39℃で大半
  const slow = cold ? 0 : act; // 動きの速さ
  // 食べる力（1日に食べる量）と餌の釣り合い → 食べ残しが臭う
  const pop = Math.min(1, 0.1 + lv / KEEP);
  const fill = Math.min(1, food / 3000), over = Math.max(0, Math.min(1, (food - 3000) / 4000));
  const sour = S.bsf ? Math.max(0, Math.min(1, (food - 1200) / 2500)) * (1 - 0.7 * Math.min(1, act * pop)) + (cold && food > 300 ? Math.min(0.5, food / 3000) : 0) : 0;
  const ripe = lv > KEEP ? Math.min(1, (lv - KEEP) / 300) : 0, ready = typeof bsfReady === 'function' && S.bsf ? bsfReady(S) : false; // 育ち具合
  const size = Math.min(1, 0.15 + Math.min(1, lv / KEEP) * 0.3 + ripe * 0.55) * (1 - justCol * 0.35); // 平均の太さ・長さ
  // 背景：ハウスの隅の暗がり
  R(0, 0, 192, 108, '#141b1f'); R(0, 0, 192, 34, '#1a2328'); R(0, 98, 192, 10, '#2b2622'); R(0, 104, 192, 4, '#201c19');
  // 箱（黒いコンテナの断面）：内側 x22..150, y52..95
  const X0 = 22, X1 = 150, Y0 = 52, Yb = 95;
  R(X0 - 3, Y0 - 3, X1 - X0 + 6, Yb - Y0 + 6, '#262b2e'); R(X0 - 3, Y0 - 3, X1 - X0 + 6, 1, '#3a4146'); R(X0, Y0, X1 - X0, Yb - Y0, cold ? '#0f1013' : '#120e0b');
  // 右の坂（前蛹が這い上がる）と受けのバケツ
  for (let k = 0; k < 26; k++) R(X1 + Math.round(k * 0.85), Yb - 6 - k * 1.6, 3, 2, '#3a4146');
  R(170, 52, 8, 2, '#3a4146'); R(174, 62, 16, 34, '#5c666c'); R(175, 62, 14, 1, '#8a949a'); R(176, 64, 12, 30, '#2a2f33');
  // 底の糞砂（フラス）：食べた分だけ厚くなる。餌が無いと上が乾いて白っぽく、ひびが入る
  const frass = 6 + Math.min(10, (S.stats.bsfFeed || 0) / 400), Yf = Yb - frass, dry = food < 60 ? 1 - food / 60 : 0;
  R(X0, Yf, X1 - X0, Yb - Yf, '#3d2b1f'); g.fillStyle = '#2a1d16'; for (let y = Math.ceil(Yf); y < Yb; y++) for (let x = X0 + ((y * 3) % 5) * 2; x < X1; x += 10) g.fillRect(x, y, 2, 1);
  if (dry > 0) for (let x = X0; x < X1; x += 2) { R(x, Yf, 2, 1, (x * 3) % 7 ? '#5a4636' : '#4a382b'); if (H(x + 1300) < 0.12 * dry) R(x, Yf, 1, 2 + H(x + 1310) * 3, '#1a120d'); } // 乾いた表面とひび
  // 餌の山：量で高さ。注ぐ場所（左寄り）に盛り上がる。あふれると縁まで平らに満ちて、その上に小山
  const pileX = 70, pileW = 34 + fill * 34 + over * 30, pileH = food < 30 ? 0 : 2 + fill * 36 + (pour ? Math.min(1, pt / 1.2) * pour.amt * 8 : 0);
  const top = Y0 - 1 - over * 3, SA = BSFX.surf;
  for (let x = 0; x < 192; x++) { let s = Yf - Math.max(0, pileH * Math.exp(-Math.pow((x - pileX) / pileW, 2))) - 1; if (s < top) s = top; if (justCol > 0) s += justCol * 6 * Math.exp(-Math.pow((x - 108) / 9, 2)); SA[x] = Math.min(Yf - 1, s); } // 集めた直後は右寄りをスコップでえぐった凹み
  const surf = x => SA[Math.max(0, Math.min(191, Math.round(x)))];
  // 山の色：新しい餌は茶色、食べ残しが臭ってくると黒緑に湿る
  const cA = sour > 0.5 ? '#2f2a1c' : sour > 0.2 ? '#3f3020' : '#4e3520', cB = sour > 0.5 ? '#3c3a26' : sour > 0.2 ? '#4f3e2a' : '#5c4330', cT = sour > 0.5 ? '#4b4a30' : sour > 0.2 ? '#5d4a30' : hot > 0.3 ? '#7a5a3a' : '#6a4a2c';
  if (pileH > 0) { g.fillStyle = cA; for (let x = X0; x < X1; x++) { const s = Math.round(SA[x]); g.fillRect(x, s, 1, Math.ceil(Yf) - s); } g.fillStyle = cB; for (let x = X0; x < X1; x++) for (let y = Math.round(SA[x]) + ((x * 5) % 7); y < Yf; y += 7) g.fillRect(x, y, 1, 1); for (let x = X0; x < X1; x++) { R(x, SA[x], 1, 1, cT); if (sour > 0.3 && (x * 11) % 9 === 0) R(x, SA[x], 1, 1, '#7e7a52'); } } // 臭うと表面に汁のてかり
  if (justCol > 0) for (let k = 0; k < 6; k++) R(100 + k * 3, surf(100 + k * 3) + 1, 2, 1, '#2a1d16'); // えぐった跡の筋
  // あふれ：縁を越えて左の外壁を垂れ、床に汁だまり
  if (over > 0) {
    for (let x = X0 - 3; x < X1 + 3; x++) if (H(x + 1400) < 0.5 + over * 0.5) R(x, Y0 - 3 - (H(x + 1410) < over ? 1 : 0), 1, 1, cT);
    const dn = Math.round(6 + over * 40), sp2 = '#6a5434', sp3 = '#4a3a24';
    for (const [x0, d] of [[X0 - 4, 1], [X1 + 1, 0.6]]) for (let k = 0; k < 4; k++) { const L = Math.min(98 - Y0 + 3, dn * d * (1 - k * 0.22)); R(x0 + k * 0.7, Y0 - 3, 2, L, k === 1 ? sp2 : sp3); R(x0 + k * 0.7, Y0 - 3 + L - 1, 1, 2, sp2); }
    R(X0 - 10 - over * 12, 98, 14 + over * 26, 2, '#3a3220'); R(X0 - 8 - over * 10, 99, 10 + over * 20, 1, '#2a2416'); R(X0 - 6, 98, 4, 1, '#7a7050'); R(X0 - 9 - over * 8, 98, 2, 1, '#6a6244'); // 汁だまりとてかり
    const dy = (t * 1.3) % 1; R(X0 - 3, Y0 - 3 + dn + dy * Math.max(0, 98 - Y0 - dn), 1, 1, sp2); // しずく
  }
  // 餌の粒（細かい画布）：野菜くず・トマトの皮。臭うと色が抜けて黒ずみ、白カビが点々と
  if (pileH > 0) {
    const nS = Math.round(14 + fill * 70);
    for (let k = 0; k < nS; k++) {
      const x = pileX + (H(k + 900) - 0.5) * pileW * 2.2; if (x <= X0 + 1 || x >= X1 - 1) continue;
      const y = surf(x) + 0.5 + H(k + 950) * (2 + fill * 4), rot = H(k + 960) < sour;
      const col = rot ? (k % 2 ? '#2a2a1c' : '#4a4128') : k % 3 ? (k % 4 ? '#6f8a3a' : '#8fae4a') : k % 2 ? '#c98a3a' : '#b4532c';
      R2(x * 2, y * 2, 2 + (k % 3 === 0 ? 1 : 0), k % 4 ? 1 : 2, col);
    }
    if (sour > 0.15) for (let k = 0; k < Math.round(sour * 140); k++) { const x = pileX + (H(k + 1500) - 0.5) * pileW * 2; if (x <= X0 || x >= X1) continue; const y = surf(x); const X = x * 2 + (H(k + 1510) > 0.5 ? 1 : 0), Y = y * 2; R2(X, Y - 1, 2, 2, k % 4 ? '#e4e2d4' : '#b8c094'); if (k % 3 === 0) R2(X + 1, Y - 2, 1, 1, '#f4f2e6'); } // 白カビ（ふわっとした点）
  }
  // 幼虫（細かい画布）：数は重さ1gで約1匹ぶん描く（最大520匹）。活動度が高いほど山に寄り、速くうねる
  const nL = S.bsf ? Math.min(520, Math.round(18 + lv * 0.9)) : 0;
  const pull = food < 30 ? 0 : slow * Math.min(1, 0.3 + food / 400);
  const dark = ready ? 0.06 + ripe * 0.3 : ripe * 0.04; // 前蛹（黒）の割合
  for (let k = 0; k < nL; k++) {
    const hx = X0 + 2 + H(k + 10) * (X1 - X0 - 6), into = H(k + 40), isDark = H(k + 60) < dark;
    const sp = (0.6 + H(k + 20)) * (0.2 + slow) * (1 + hot), ph = H(k + 30) * 6.28;
    // 大きさ：一匹ずつばらつき、育つほど長く太い。前蛹はいちばん大きい
    const sz = isDark ? 1 : Math.max(0, Math.min(1, size + (H(k + 50) - 0.5) * 0.5)), len = Math.round(3 + sz * 7), th = sz > 0.55 ? 2 : 1;
    let x, y, vert = false;
    if (cold) { // 寒い：山の奥で団子になって動かない
      const a = H(k + 70) * 6.28, r = Math.sqrt(H(k + 80)) * (6 + Math.min(10, lv / 40));
      x = pileX + Math.cos(a) * r * 1.4; y = Math.min(Yb - 3, Math.max(SA[Math.round(Math.max(X0, Math.min(X1 - 1, x)))] + 3, Yf - 4 - (pileH > 8 ? pileH * 0.35 : 0) + Math.sin(a) * r * 0.5));
    } else if (hot > 0 && H(k + 90) < hot * 0.08) { // 暑すぎ：壁を這い上がって逃げる
      vert = true; const side = H(k + 95) < 0.5, ph2 = (H(k + 96) * 0.8 + t * 0.03 * (0.5 + H(k + 98))) % 1;
      x = side ? X0 + 0.5 + H(k + 97) * 3 : X1 - 2 - H(k + 97) * 3; y = surf(x) - ph2 * (surf(x) - Y0 - 1) - 1;
    } else {
      const wander = food < 30 ? Math.sin(t * sp * 0.25 + ph) * 12 * slow : 0; // 餌が無いと散らばってうろつく
      const ax = hx + wander + (pileX + (H(k + 70) - 0.5) * pileW * 1.6 - hx) * pull * (0.5 + 0.5 * H(k + 80));
      x = ax + Math.sin(t * sp + ph) * (1.5 + 2 * slow) + Math.sin(t * sp * 2.3 + k) * slow;
      x = Math.max(X0 + 1, Math.min(X1 - 5, x));
      const s = surf(x), depth = food < 30 ? into * 2 : into * into * 10 * (1 - pull * 0.5) * (1 - hot * 0.9);
      y = Math.min(Yb - 3, s + 1 + depth + Math.sin(t * sp * 1.7 + ph) * slow * 1.5);
    }
    const deep = !vert && y - surf(x) > 6;
    const c0 = isDark ? '#2e241a' : cold ? (deep ? '#8f8a7c' : '#b9b4a4') : deep ? '#bfb291' : '#efe6c8';
    const c1 = isDark ? '#1e1610' : cold ? '#7a7668' : deep ? '#9c8f70' : '#cdbf98', hd = isDark ? '#1a120c' : '#2a1d16';
    const X = Math.round(x * 2), Y = Math.round(y * 2);
    if (vert) { for (let j = 0; j < len; j++) R2(X + (j % 3 === 1 ? 1 : 0), Y - j, th, 1, j === len - 1 ? hd : j % 2 ? c1 : c0); continue; } // 頭を上に
    const dir = cold ? (k % 2 ? 1 : -1) : Math.sin(t * sp + ph) > 0 ? 1 : -1, bend = cold ? 1 : Math.sin(t * 6 * (0.3 + slow) * (1 + hot) + k);
    // うねる：胴の真ん中が上下に反る。同じ高さの節はまとめて1本で塗る（軽くするため）。大きいものは背につや
    const amp = -bend * (sz > 0.4 ? 1.5 : 1), sh = isDark ? '#6a5640' : cold ? '#cfcabb' : '#fbf5e0';
    let j0 = 1, y0 = Y + Math.round(amp * Math.sin(Math.PI / Math.max(1, len - 1)));
    for (let j = 2; j <= len - 1; j++) {
      const yy = j < len - 1 ? Y + Math.round(amp * Math.sin((j / (len - 1)) * Math.PI)) : NaN;
      if (yy !== y0) { const xa = dir > 0 ? X + j0 : X - (j - 1); f.fillStyle = c0; f.fillRect(xa, y0, j - j0, th); if (th === 2) { f.fillStyle = sh; f.fillRect(xa, y0, j - j0, 1); } j0 = j; y0 = yy; }
    }
    R2(X, Y, 1, th, hd); R2(X + (len - 1) * dir, Y, 1, th, c1); // 頭（黒い口）としっぽ
  }
  // 坂を這い上がる前蛹：育ちきると数が増える（寒いと止まる）
  const nUp = !S.bsf || cold ? 0 : ready ? 2 + Math.round(ripe * 7) : lv > 30 ? 1 : 0;
  for (let k = 0; k < nUp; k++) { const ph = (H(k + 500) + t * 0.03 * (0.5 + act)) % 1, x = X1 + ph * 22, y = Yb - 7 - ph * 35, X = x * 2, Y = y * 2; for (let j = 0; j < 8; j++) { R2(X + j, Y - Math.round(j * 0.9), 1, 2, j === 7 ? '#0c0806' : j % 2 ? '#1e1610' : '#2a2018'); if (j > 0 && j < 7) R2(X + j, Y - Math.round(j * 0.9), 1, 1, '#6a5640'); } }
  // 受けのバケツの中：集められる分（種の100gを超えた分）だけ黒い前蛹がたまる。集めた直後は空
  const inB = S.bsf ? Math.min(52, Math.round(Math.max(0, lv - KEEP) / 8)) : 0;
  for (let k = 0; k < inB; k++) { const row = Math.floor(k / 4), X = 353 + (k % 4) * 5 + (row % 2) * 2, Y = 186 - row * 2 + (H(k + 1700) > 0.5 ? 1 : 0); R2(X, Y, 5, 2, k % 3 ? '#2a2018' : '#1e1610'); R2(X + 1, Y, 3, 1, k % 2 ? '#6a5640' : '#584632'); R2(X + (k % 2 ? 0 : 4), Y, 1, 1, '#0c0806'); }
  if (ready && !cold) { const k = Math.floor(t * 2) % 6, X = 355 + k * 3, Y = 186 - Math.floor(inB / 4) * 2 - 1; R2(X, Y - 1, 4, 1, '#4a3a2a'); } // 縁でもぞもぞ
  // 湯気：盛んに食べていると箱の上がほんのり揺らぐ（中は30℃を超える）
  if (!cold && act > 0.3 && nL > 150 && food > 30) for (let k = 0; k < 8; k++) { const ph = (H(k + 600) + t * 0.2) % 1; R(pileX - 20 + k * 6 + Math.sin(t * 2 + k) * 2, Y0 - 2 - ph * 14, 1, 1, `rgba(220,220,210,${(0.25 * (1 - ph)).toFixed(2)})`); }
  // 陽炎：暑すぎ
  if (hot > 0) for (let k = 0; k < 14; k++) { const ph = (H(k + 1600) + t * 0.5) % 1, x = X0 + k * 9 + Math.sin(t * 5 + k * 1.7) * 2; R(x, Y0 - 4 - ph * 20, 2, 1, `rgba(255,190,120,${(0.3 * hot * (1 - ph)).toFixed(2)})`); }
  // 臭気：ゆらぐ黄緑の筋と小バエ
  if (sour > 0.15) {
    for (let k = 0; k < 3; k++) { const ph = (t * 0.25 + k / 3) % 1, x0 = pileX - 18 + k * 18; for (let j = 0; j < 8; j++) R(x0 + Math.sin(j * 0.9 + t * 2 + k) * 2, top - 3 - ph * 16 - j, 1, 1, `rgba(180,190,90,${(0.6 * Math.min(1, sour + 0.3) * (1 - ph)).toFixed(2)})`); }
    if (!cold) for (let k = 0; k < Math.round(sour * 12); k++) { const a = t * (2 + H(k + 1800) * 3) + k, x = pileX + (H(k + 1810) - 0.5) * 60 + Math.cos(a) * 6, y = top - 4 - H(k + 1820) * 14 + Math.sin(a * 1.7) * 3; R2(x * 2, y * 2, 2, 2, '#050505'); R2(x * 2 - (Math.sin(a * 9) > 0 ? 1 : -1), y * 2 - 1, 2, 1, 'rgba(190,205,215,.75)'); }
  }
  // 寒い：縁に霜、箱の中が青白い
  if (cold) {
    g.fillStyle = 'rgba(120,160,200,.10)'; g.fillRect(X0, Y0, X1 - X0, Yb - Y0);
    const fr = T < 8 ? 1 : 0.5;
    for (let x = X0 - 3; x < X1 + 3; x++) if (H(x + 1900) < 0.55 * fr) R2(x * 2 + (x % 2), (Y0 - 3) * 2 - (H(x + 1910) < 0.4 ? 1 : 0), 1, 1, H(x + 1920) < 0.5 ? '#cfe2ee' : '#9fb8c8');
    for (let y = Y0; y < Yb; y += 2) if (H(y + 1950) < 0.4 * fr) { R2((X0 - 3) * 2, y * 2, 1, 1, '#9fb8c8'); R2((X1 + 2) * 2 + 1, y * 2 + 1, 1, 1, '#9fb8c8'); }
  }
  // ザバっ：左上のバケツが傾き、泥の筋が落ちて跳ねる
  if (pour) {
    const tilt = Math.min(1, pt / 0.4) * (pt < 3 ? 1 : Math.max(0, 1 - (pt - 3)));
    const bx = 34 + tilt * 6, by = 8 - tilt * 2; R(bx, by, 18, 14, '#6f7a80'); R(bx, by, 18, 1, '#9aa5ab'); R(bx + 1, by + 1, 16, 3, '#4e3520'); R(bx - 2, by + 4 - tilt * 3, 3, 2, '#6f7a80');
    if (pt > 0.35 && pt < 2.6) { const sx = pileX - 6; for (let y = by + 6; y < surf(sx); y += 1) { const w = 3 + Math.round(Math.sin(y * 0.5 + t * 30) * 1); R(sx + Math.sin(y * 0.3 + t * 12) * 1.5, y, w, 1, y % 3 ? '#4e3520' : '#5c4330'); }
      for (let k = 0; k < 14; k++) { const a = H(k + 700) * Math.PI, r = ((t * 6 + H(k + 710)) % 1) * 12; R(sx + Math.cos(a) * r * (k % 2 ? 1 : -1), surf(sx) - Math.sin(a) * r * 0.8, 1, 1, k % 3 ? '#5c4330' : '#8a6a44'); } }
  }
  const c = BSFV.cv, G = BSFV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(BSFV.off, 0, 0, c.width, c.height); G.drawImage(F.c, 0, 0, c.width, c.height);
  if (!S.bsf) { G.fillStyle = 'rgba(15,21,23,.72)'; G.fillRect(0, 0, c.width, c.height); }
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) {
    const st = cold ? '寒くて止まっている' : hot > 0.2 ? '暑くて這い出している' : food < 30 ? '餌が無い' : sour > 0.4 ? '食べきれず臭う' : '食べている';
    nm.textContent = S.bsf ? `ミズアブ　${Math.round(lv)}g・約${(Math.round(lv * 6 / 10) * 10).toLocaleString()}匹・${st}${justCol > 0 ? '・集めたばかり' : ready ? '・集め時' : ''}` : 'ミズアブ（本編）';
  }
};
