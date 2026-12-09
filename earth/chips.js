// ===== バイオチップ槽のアップ（2026-12-09） =====
// 青いドラム缶の断面。底のエアストーンから泡が上がり、真ん中で上へ・壁ぞいに下へ回る流れで白いチップが転がる。
// チップの表面には菌の膜（ぬめり）が付き、菌が増えるほど茶色っぽくなる。エアが止まるとチップは沈んで底にたまる
const CHPX = { cv: null, g: null, off: null, og: null, W: 192, H: 108, last: 0, chips: [], bub: [], t0: 0 };
const CH_X0 = 60, CH_X1 = 132, CH_Y0 = 22, CH_Y1 = 94; // 缶の内側（水の入る所）
function chpxShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'chips'; }
function chpxEnsure() {
  if (CHPX.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-y';
  vis.insertBefore(c, vis.querySelector('.osd')); CHPX.cv = c; CHPX.g = c.getContext('2d');
  const o = document.createElement('canvas'); o.width = CHPX.W; o.height = CHPX.H; CHPX.off = o; CHPX.og = o.getContext('2d');
  for (let k = 0; k < 620; k++) CHPX.chips.push({ x: CH_X0 + 3 + Math.random() * (CH_X1 - CH_X0 - 6), y: CH_Y0 + 6 + Math.random() * (CH_Y1 - CH_Y0 - 10), vx: 0, vy: 0, sp: Math.random() * 4 | 0, d: 0.85 + Math.random() * 0.3 });
}
CARD_CAMS.push({ id: 'chips', name: 'バイオチップ槽', px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === 'chips'), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; chpxEnsure(); const c = CHPX.cv; if (!c) return;
  const on = chpxShown(); c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * CHPX.H / CHPX.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * CHPX.W / CHPX.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px'; vis.style.height = maxH + 'px';
}; }
function chpxDraw(time) {
  const g = CHPX.og, t = time * 0.001, dt = Math.min(0.1, CHPX.t0 ? t - CHPX.t0 : 0.05); CHPX.t0 = t;
  const R = (x, y, w, h, col) => { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const air = airRunning(S), cap = Math.max(1, bioCap(S)), film = Math.min(1, ((S.aob || 0) + (S.nob || 0) / 1.2) / (cap * 2)), W0 = CH_X1 - CH_X0, H0 = CH_Y1 - CH_Y0;
  // 背景：ハウスの隅
  R(0, 0, 192, 108, '#141b1f'); R(0, 0, 192, 30, '#1a2328'); R(0, 98, 192, 10, '#2b2622'); R(0, 104, 192, 4, '#201c19');
  // 入りの管（左上・分離層から）と出の管（右上・ベッドへ）
  R(14, 26, CH_X0 - 14, 4, '#65727c'); R(14, 26, CH_X0 - 14, 1, '#93a0a6'); R(CH_X1, 30, 192 - CH_X1 - 14, 4, '#65727c'); R(CH_X1, 30, 192 - CH_X1 - 14, 1, '#93a0a6');
  // 缶の壁（断面）：青い厚み、上に締め輪、リブ
  const DB = ['#0d2440', '#16385f', '#1f4f86', '#2f6bb0', '#5e95d4'];
  R(CH_X0 - 5, CH_Y0 - 8, 5, H0 + 12, DB[3]); R(CH_X0 - 5, CH_Y0 - 8, 1, H0 + 12, DB[4]); R(CH_X0 - 1, CH_Y0 - 8, 1, H0 + 12, DB[1]);
  R(CH_X1, CH_Y0 - 8, 5, H0 + 12, DB[2]); R(CH_X1 + 4, CH_Y0 - 8, 1, H0 + 12, DB[0]); R(CH_X1, CH_Y0 - 8, 1, H0 + 12, DB[1]);
  R(CH_X0 - 5, CH_Y1, W0 + 10, 4, DB[1]); R(CH_X0 - 5, CH_Y1 + 3, W0 + 10, 1, DB[0]);
  R(CH_X0 - 7, CH_Y0 - 10, W0 + 14, 3, '#1c2024'); R(CH_X0 - 7, CH_Y0 - 7, W0 + 14, 1, '#93a0a6'); // 開けた口の黒い縁と銀の締め輪
  // 水：上ほど明るい。水面がゆれる（エアが回っていると波立つ）
  for (let y = CH_Y0; y < CH_Y1; y++) R(CH_X0, y, W0, 1, y < CH_Y0 + 20 ? '#1d4a57' : y < CH_Y0 + 50 ? '#163f4b' : '#11313b');
  for (let x = CH_X0; x < CH_X1; x++) { const wv = Math.round(Math.sin(x * 0.4 + t * (air ? 6 : 1.5)) * (air ? 1 : 0.4)); R(x, CH_Y0 + wv, 1, 1, '#4f97a0'); }
  // エアストーンと泡（真ん中を上る）
  const cx = (CH_X0 + CH_X1) / 2; R(cx - 6, CH_Y1 - 3, 12, 3, '#3a4248'); R(cx - 6, CH_Y1 - 3, 12, 1, '#5c666c'); R(cx, CH_Y0 - 9, 1, H0 + 6, '#2a2f33');
  if (air) { if (CHPX.bub.length < 90) for (let k = 0; k < 3; k++) CHPX.bub.push({ x: cx - 5 + Math.random() * 10, y: CH_Y1 - 4, r: Math.random() < 0.3 ? 2 : 1 }); }
  CHPX.bub = CHPX.bub.filter(b => { b.y -= dt * (30 + b.r * 10); b.x += Math.sin(b.y * 0.3 + b.r) * 0.3 + (b.x - cx) * dt * 0.4; return b.y > CH_Y0 + 1; });
  for (const b of CHPX.bub) R(b.x, b.y, b.r, b.r, b.r > 1 ? '#9fd0d6' : '#7fbac2');
  // チップ：流れ（真ん中で上へ、壁ぞいに下へ。左右2つの渦）。エアが止まると沈む
  const chipCol = zenMix('#e6ebe4', '#a8854a', film * 0.85), chipDk = zenMix('#b9c2bd', '#6e5428', film * 0.85);
  for (const c of CHPX.chips) {
    const u = (c.x - CH_X0) / W0, v = (c.y - CH_Y0) / H0;
    if (air) { // 左右2つの渦。チップごとに回る輪の大きさ（r）と位置（th）を持ち、真ん中で上へ・壁ぞいに下へ回る
      if (c.r == null) { c.side = c.x < (CH_X0 + CH_X1) / 2 ? -1 : 1; c.r = Math.sqrt(Math.random()) * 1.25; c.th = Math.random() * 6.28; }
      c.th += dt * (0.9 + 0.5 * c.d) / (0.4 + c.r); c.r = Math.max(0.02, Math.min(1.25, c.r + (Math.random() - 0.5) * dt * 1.2)); // 輪をときどき乗り換える（ぐしゃぐしゃに混ざる）
      const ox = W0 / 4, oy = H0 / 2, ccx = CH_X0 + (c.side < 0 ? ox : 3 * ox), wob = Math.sin(t * 2.6 + c.d * 50) * 3;
      const tx = ccx - c.side * Math.cos(c.th) * (ox + 2) * c.r + wob, ty = CH_Y0 + oy - Math.sin(c.th) * (oy - 2) * c.r + Math.cos(t * 2.1 + c.d * 70) * 2;
      c.vx = (tx - c.x) * 4; c.vy = (ty - c.y) * 4; }
    if (!air) { c.vx *= 1 - dt * 2; c.vy += (14 - c.vy) * dt * 1.5; c.r = null; }
    c.x += c.vx * Math.min(dt, 0.2); c.y += c.vy * Math.min(dt, 0.2);
    if (c.x < CH_X0 + 2) { c.x = CH_X0 + 2; c.vx = Math.abs(c.vx) * 0.3; } if (c.x > CH_X1 - 4) { c.x = CH_X1 - 4; c.vx = -Math.abs(c.vx) * 0.3; }
    if (c.y < CH_Y0 + 3) { c.y = CH_Y0 + 3; c.vy = Math.abs(c.vy) * 0.3; }
    if (c.y > CH_Y1 - 4) { c.y = CH_Y1 - 4; c.vy = 0; }
  }
  if (!air) { // 底に積もる：重なったら上へずらす
    const cols = {}; CHPX.chips.slice().sort((a, b) => b.y - a.y).forEach(c => { if (c.y < CH_Y1 - 12) return; const k = Math.round(c.x / 3), top = cols[k] ?? CH_Y1 - 4; if (c.y > top) c.y = top; cols[k] = c.y - 1.35; }); }
  for (const c of CHPX.chips) { // 小さな車輪の形（外の輪に十字）。回転で見え方が4通り
    const x = Math.round(c.x), y = Math.round(c.y); c.sp = (c.sp + (air ? (Math.abs(c.vx) + Math.abs(c.vy)) * dt * 0.5 : 0)) % 4; const s = c.sp | 0;
    if (s % 2 === 0) { R(x, y, 3, 3, chipCol); R(x + 1, y + 1, 1, 1, '#163f4b'); R(x, y + 2, 3, 1, chipDk); }
    else { R(x, y + 1, 3, 1, chipCol); R(x, y, 3, 1, chipDk); }
  }
  // ふた：上の締め輪のさらに上に、のぞき込むロボの影（少しだけ）
  for (let x = 0; x < 192; x++) R(x, 0, 1, 2, '#0e1316');
  const c = CHPX.cv, G = CHPX.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(CHPX.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) nm.textContent = `バイオチップ槽　チップの菌の膜 ${Math.round(film * 100)}%・${air ? 'エアで転がっている' : 'エアが止まって沈んでいる'}　（タップで全景へ）`;
}
(function chpxLoop(time) { requestAnimationFrame(chpxLoop); if (!CHPX.cv || CHPX.cv.hidden || !S) return; if (time - CHPX.last < 50) return; CHPX.last = time; chpxDraw(time); })(0);
