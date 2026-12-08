// ===== ミズアブ（BSF）の箱 — 描き起こし（2026-12-08） =====
// 箱の断面。底に糞砂（フラス）、その上に餌の山。数百〜千の幼虫がひしめいて山に群がり、表面が沸き立つように動く
// 餌が増えた瞬間（排泥・収穫くず）は、左上からバケツでザバっと注ぐ。育ちきった黒い幼虫（前蛹）は右の坂を這い上がり、受けのバケツへ落ちる
const BSFX = { lastFood: null, pour: null };
function bsfpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
bsfDraw = function (time) {
  if (time - (BSFX.last || 0) < 60) return; BSFX.last = time; // 16コマ/秒で十分（幼虫が多いので）
  const g = BSFV.og, t = time * 0.001, b = S.bsf || { food: 0, larvae: 0, act: 0 }, H = bsfpxHash;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  // 餌が増えたらザバっと
  if (BSFX.lastFood != null && b.food > BSFX.lastFood + 15) BSFX.pour = { t0: t, amt: Math.min(1, (b.food - BSFX.lastFood) / 600) };
  BSFX.lastFood = b.food;
  const pour = BSFX.pour && t - BSFX.pour.t0 < 4 ? BSFX.pour : null, pt = pour ? t - pour.t0 : 9;
  const act = b.act || 0;
  // 背景：ハウスの隅の暗がり
  R(0, 0, 192, 108, '#141b1f'); R(0, 0, 192, 34, '#1a2328'); R(0, 98, 192, 10, '#2b2622'); R(0, 104, 192, 4, '#201c19');
  // 箱（黒いコンテナの断面）：内側 x22..150, y44..95
  const X0 = 22, X1 = 150, Y0 = 52, Yb = 95;
  R(X0 - 3, Y0 - 3, X1 - X0 + 6, Yb - Y0 + 6, '#262b2e'); R(X0 - 3, Y0 - 3, X1 - X0 + 6, 1, '#3a4146'); R(X0, Y0, X1 - X0, Yb - Y0, '#120e0b');
  // 右の坂（前蛹が這い上がる）と受けのバケツ
  for (let k = 0; k < 26; k++) R(X1 + Math.round(k * 0.85), Yb - 6 - k * 1.6, 3, 2, '#3a4146');
  R(170, 52, 8, 2, '#3a4146'); R(174, 62, 16, 34, '#5c666c'); R(175, 62, 14, 1, '#8a949a'); R(176, 64, 12, 30, '#2a2f33');
  // 底の糞砂（フラス）：食べた分だけ厚くなる（見た目は控えめ）
  const frass = 6 + Math.min(10, (S.stats.bsfFeed || 0) / 400);
  for (let y = Yb - frass; y < Yb; y++) for (let x = X0; x < X1; x += 2) R(x, y, 2, 1, (x * 7 + y * 13) % 5 ? '#3d2b1f' : '#2a1d16');
  // 餌の山：量で高さ。注ぐ場所（左寄り）に盛り上がる
  const fill = Math.min(1, b.food / 2500), pileX = 70, pileW = 34 + fill * 30, pileH = 6 + fill * 30 + (pour ? Math.min(1, pt / 1.2) * pour.amt * 8 : 0);
  const surf = x => Yb - frass - Math.max(0, pileH * Math.exp(-Math.pow((x - pileX) / pileW, 2))) - 1;
  for (let x = X0; x < X1; x++) { const s = surf(x); for (let y = Math.round(s); y < Yb - frass; y++) R(x, y, 1, 1, (x * 5 + y * 3) % 7 ? '#4e3520' : '#5c4330'); R(x, s, 1, 1, '#6a4a2c'); }
  for (let k = 0; k < Math.round(10 + fill * 40); k++) { const x = pileX + (H(k + 900) - 0.5) * pileW * 2, s = surf(x); if (x > X0 && x < X1) R(x, s + 1 + H(k + 950) * 4, 2, 1, k % 3 ? '#6f8a3a' : k % 2 ? '#c98a3a' : '#8a6a44'); } // 野菜くず・トマトの皮
  // 幼虫：重さ1gで約6匹ぶん。最大900匹描く。活動度が高いほど山に寄り、速くうねる
  const nL = Math.min(900, Math.round(20 + (b.larvae || 0) * 2.2)), pull = act * Math.min(1, 0.3 + b.food / 400);
  const dark = Math.min(0.25, (b.larvae || 0) / 3000); // 育ちきった黒いのの割合
  for (let k = 0; k < nL; k++) {
    const hx = X0 + 2 + H(k + 10) * (X1 - X0 - 6), into = H(k + 40);
    // 山の中心へ寄せる（群がる）。山の表面〜少し下にひしめく
    const ax = hx + (pileX + (H(k + 70) - 0.5) * pileW * 1.6 - hx) * pull * (0.5 + 0.5 * H(k + 80));
    const sp = (0.6 + H(k + 20)) * (0.2 + act), ph = H(k + 30) * 6.28;
    const x = ax + Math.sin(t * sp + ph) * (1.5 + 2 * act) + Math.sin(t * sp * 2.3 + k) * act;
    const s = surf(x), depth = into * into * 10 * (1 - pull * 0.5);
    const y = Math.min(Yb - 3, s + 1 + depth + Math.sin(t * sp * 1.7 + ph) * act * 1.5);
    const isDark = H(k + 60) < dark, len = isDark ? 5 : 3 + (H(k + 50) > 0.5 ? 1 : 0), dir = Math.sin(t * sp + ph) > 0 ? 1 : -1, bend = Math.sin(t * 6 * (0.3 + act) + k) > 0 ? 1 : 0;
    const c0 = isDark ? '#4a3a2a' : depth > 6 ? '#bfb291' : '#efe6c8', c1 = isDark ? '#2e241a' : depth > 6 ? '#9c8f70' : '#cdbf98';
    // うねる：真ん中が1ドット上下する
    for (let j = 0; j < len; j++) R(x + j * dir, y + (j === 1 || j === 2 ? -bend : 0), 1, 1, j === 0 ? '#2a1d16' : j === len - 1 ? c1 : c0);
  }
  // 坂を這い上がる前蛹（いくつか）と、バケツの中
  if (act > 0 && (b.larvae || 0) > 30) for (let k = 0; k < 4; k++) { const ph = (H(k + 500) + t * 0.03 * (0.5 + act)) % 1, x = X1 + ph * 22, y = Yb - 7 - ph * 35; R(x, y, 4, 1, '#4a3a2a'); R(x + 3, y - 1, 1, 1, '#2a1d16'); }
  const inB = Math.min(26, Math.round((b.larvae || 0) / 40)); for (let k = 0; k < inB; k++) R(177 + (k * 5) % 10, 92 - Math.floor(k / 2), 3, 1, k % 2 ? '#4a3a2a' : '#3a2e22');
  // 湯気：盛んに食べていると箱の上がほんのり揺らぐ（中は30℃を超える）
  if (act > 0.3 && nL > 200) for (let k = 0; k < 8; k++) { const ph = (H(k + 600) + t * 0.2) % 1; R(pileX - 20 + k * 6 + Math.sin(t * 2 + k) * 2, Y0 - 2 - ph * 14, 1, 1, `rgba(220,220,210,${(0.25 * (1 - ph)).toFixed(2)})`); }
  // ザバっ：左上のバケツが傾き、泥の筋が落ちて跳ねる
  if (pour) {
    const tilt = Math.min(1, pt / 0.4) * (pt < 3 ? 1 : Math.max(0, 1 - (pt - 3)));
    const bx = 34 + tilt * 6, by = 8 - tilt * 2; R(bx, by, 18, 14, '#6f7a80'); R(bx, by, 18, 1, '#9aa5ab'); R(bx + 1, by + 1, 16, 3, '#4e3520'); R(bx - 2, by + 4 - tilt * 3, 3, 2, '#6f7a80');
    if (pt > 0.35 && pt < 2.6) { const sx = pileX - 6; for (let y = by + 6; y < surf(sx); y += 1) { const w = 3 + Math.round(Math.sin(y * 0.5 + t * 30) * 1); R(sx + Math.sin(y * 0.3 + t * 12) * 1.5, y, w, 1, y % 3 ? '#4e3520' : '#5c4330'); }
      for (let k = 0; k < 14; k++) { const a = H(k + 700) * Math.PI, r = ((t * 6 + H(k + 710)) % 1) * 12; R(sx + Math.cos(a) * r * (k % 2 ? 1 : -1), surf(sx) - Math.sin(a) * r * 0.8, 1, 1, k % 3 ? '#5c4330' : '#8a6a44'); } }
  }
  if (!S.bsf) { g.fillStyle = 'rgba(15,21,23,.72)'; g.fillRect(0, 0, 192, 108); }
  const c = BSFV.cv, G = BSFV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(BSFV.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) nm.textContent = S.bsf ? `ミズアブ　${Math.round(b.larvae)}g・約${(Math.round(b.larvae * 6 / 10) * 10).toLocaleString()}匹・${act > 0 ? (b.food > 30 ? '食べている' : '餌が無い') : '寒くて止まっている'}` : 'ミズアブ（本編）';
};
