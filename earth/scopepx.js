// ===== 顕微鏡 — ドット絵で描き起こし（2026-12-08） =====
// 接眼レンズの丸い視野に、培地の粒の表面（素焼きの穴）とぬめり（バイオフィルム）。菌は小さく、数は住みかの埋まり具合に比例（最大220匹ずつ）
// 少ないと素焼きの地肌に数匹、多いとぬめりの中に群体がびっしり。アンモニア（青）を食べる菌が亜硝酸（桃）を出し、それを別の菌が食べて硝酸（緑）が溜まる
const SCPX = { cv: null, g: null, off: null, og: null, W: 192, H: 108, last: 0, a: [], b: [], nh: [], no2: [], no3: [], spark: [], bg: null };
const SC_R = 50, SC_CX = 96, SC_CY = 54;
function scpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function scpxShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'scope' && S.eq.scope && S.scopeAt != null; }
function scpxEnsure() {
  if (SCPX.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-y';
  vis.insertBefore(c, vis.querySelector('.osd')); SCPX.cv = c; SCPX.g = c.getContext('2d');
  const o = document.createElement('canvas'); o.width = SCPX.W; o.height = SCPX.H; SCPX.off = o; SCPX.og = o.getContext('2d');
}
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; scpxEnsure(); const c = SCPX.cv; if (!c) return;
  const on = scpxShown(); c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * SCPX.H / SCPX.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * SCPX.W / SCPX.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px'; vis.style.height = maxH + 'px';
}; }
function scpxIn(x, y, m) { return (x - SC_CX) ** 2 + (y - SC_CY) ** 2 < (SC_R - (m || 0)) ** 2; }
function scpxRand(m) { for (;;) { const x = SC_CX - SC_R + Math.random() * SC_R * 2, y = SC_CY - SC_R + Math.random() * SC_R * 2; if (scpxIn(x, y, m || 3)) return { x, y }; } }
// 素焼きの地肌（1回だけ作る）：赤茶の粒に、大小の穴
function scpxBg() {
  if (SCPX.bg) return SCPX.bg; const c = document.createElement('canvas'); c.width = 192; c.height = 108; const g = c.getContext('2d');
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let y = 0; y < 108; y++) for (let x = 0; x < 192; x++) { const n = scpxHash(x * 3.1 + y * 17.7), m = scpxHash(Math.floor(x / 6) * 9 + Math.floor(y / 6) * 31); R(x, y, 1, 1, n < 0.15 ? '#3a2a22' : m < 0.3 ? '#54403a' : n < 0.6 ? '#4a3830' : '#5c463c'); } // 粒の地肌は暗く落ち着いた色に（菌と粒が目立つように）
  for (let k = 0; k < 40; k++) { const x = scpxHash(k + 11) * 192, y = scpxHash(k + 23) * 108, r = 1 + scpxHash(k + 37) * 4; g.fillStyle = '#231915'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#3a2a22'; g.fillRect(x - r + 1, y - r + 1, 1, 1); } // 穴
  SCPX.bg = c; return c;
}
function scpxDraw(time) {
  const g = SCPX.og, t = time * 0.001, dt = Math.min(0.08, Math.max(0.01, t - (SCPX.lt || t))); SCPX.lt = t;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const capA = Math.max(1, S.bedL * 10), fA = Math.min(1, S.aob / capA), fB = Math.min(1, S.nob / (capA * 1.2));
  const nA = Math.round(fA * 120), nB = Math.round(fB * 120), actA = S.actA || 0, actB = S.actB || 0;
  // 菌の群体の芯（ぬめりの島）。菌は島のまわりに集まる
  const cores = Array.from({ length: 9 }, (_, k) => ({ x: SC_CX + (scpxHash(k + 300) - 0.5) * SC_R * 1.5, y: SC_CY + (scpxHash(k + 310) - 0.5) * SC_R * 1.5 }));
  const spawn = k => { const c = cores[k % cores.length], a = Math.random() * 6.28, d = Math.random() * Math.random() * 14; let p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }; if (!scpxIn(p.x, p.y, 3)) p = scpxRand(); return Object.assign(p, { ph: Math.random() * 6, ang: Math.random() * 6, flash: 0, home: k % cores.length }); };
  while (SCPX.a.length < nA) SCPX.a.push(spawn(SCPX.a.length)); SCPX.a.length = Math.min(SCPX.a.length, nA);
  while (SCPX.b.length < nB) SCPX.b.push(spawn(SCPX.b.length + 4)); SCPX.b.length = Math.min(SCPX.b.length, nB);
  // 水中の粒：濃さに比例
  const wantNH = Math.min(120, Math.round(C.tan(S) * N_TO_NH4 * 40)), wantNO2 = Math.min(120, Math.round(C.no2(S) * N_TO_NO2 * 30)), wantNO3 = Math.min(150, Math.round(C.no3(S) * N_TO_NO3 * 1.2));
  if (SCPX.nh.length < wantNH && Math.random() < 0.6) SCPX.nh.push(Object.assign(scpxRand(), { vx: 0, vy: 0 })); while (SCPX.nh.length > wantNH + 4) SCPX.nh.shift();
  if (SCPX.no2.length < wantNO2 && Math.random() < 0.3) SCPX.no2.push(Object.assign(scpxRand(), { vx: 0, vy: 0 })); while (SCPX.no2.length > wantNO2 + 6) SCPX.no2.shift();
  if (SCPX.no3.length < wantNO3 && Math.random() < 0.5) SCPX.no3.push(Object.assign(scpxRand(), { vx: 0, vy: 0 })); while (SCPX.no3.length > wantNO3 + 4) SCPX.no3.shift();
  const step = (list, foods, act, onEat) => { for (const b of list) {
    b.ph += dt * (2 + act * 6); b.flash = Math.max(0, b.flash - dt * 1.4); // 食べた光：0.7秒ほどで消える
    let tx = null, best = 14 * 14; for (const m of foods) { const d = (m.x - b.x) ** 2 + (m.y - b.y) ** 2; if (d < best) { best = d; tx = m; } }
    if (tx && act > 0.05) { const a = Math.atan2(tx.y - b.y, tx.x - b.x); b.ang = a; b.x += Math.cos(a) * dt * (3 + act * 10); b.y += Math.sin(a) * dt * (3 + act * 10);
      if (best < 3 && Math.random() < act * 0.7) { foods.splice(foods.indexOf(tx), 1); b.flash = 1; onEat(b); } }
    else { const c = cores[b.home], a = Math.atan2(c.y - b.y, c.x - b.x); b.ang += Math.sin(b.ph * 0.7) * dt * 2; b.x += (Math.cos(b.ang) * 2 + Math.cos(a) * 1.2) * dt; b.y += (Math.sin(b.ang) * 2 + Math.sin(a) * 1.2) * dt; }
    if (!scpxIn(b.x, b.y, 3)) { b.x += (SC_CX - b.x) * 0.05; b.y += (SC_CY - b.y) * 0.05; } } };
  step(SCPX.a, SCPX.nh, actA, b => SCPX.no2.push({ x: b.x + 1, y: b.y + 1, vx: Math.random() * 4 - 2, vy: Math.random() * 4 - 2 }));
  step(SCPX.b, SCPX.no2, actB, b => SCPX.no3.push({ x: b.x, y: b.y, vx: Math.random() * 4 - 2, vy: Math.random() * 4 - 2 }));
  for (const m of SCPX.nh.concat(SCPX.no2, SCPX.no3)) { m.vx += (Math.random() - 0.5) * 10 * dt; m.vy += (Math.random() - 0.5) * 10 * dt + 0.6 * dt; m.vx *= 0.96; m.vy *= 0.96; m.x += m.vx * dt * 3 + 0.8 * dt; m.y += m.vy * dt * 3; if (!scpxIn(m.x, m.y, 2)) { const p = scpxRand(); m.x = p.x; m.y = p.y; } }
  // ---- 描く ----
  R(0, 0, 192, 108, '#07090a');
  g.save(); g.beginPath(); g.arc(SC_CX, SC_CY, SC_R, 0, 7); g.clip();
  g.drawImage(scpxBg(), 0, 0);
  // ぬめり：菌が多いほど島が大きく濃くなり、地肌を覆う
  const cov = Math.min(1, (fA + fB) / 2);
  if (cov > 0.02) for (const [k, c] of cores.entries()) { const rr = 3 + cov * 16 * (0.7 + 0.6 * scpxHash(k + 400)); for (let y = -rr; y <= rr; y++) { const w = Math.sqrt(Math.max(0, rr * rr - y * y)) * (1 + 0.3 * Math.sin(y * 0.6 + k)); g.fillStyle = `rgba(120,118,108,${(0.25 + cov * 0.3).toFixed(2)})`; g.fillRect(Math.round(c.x - w), Math.round(c.y + y), Math.round(w * 2), 1); } }
  if (cov > 0.5) { g.fillStyle = `rgba(120,118,108,${((cov - 0.5) * 0.4).toFixed(2)})`; g.fillRect(0, 0, 192, 108); }
  // 流れる水のきらめき
  for (let k = 0; k < 12; k++) { const x = ((scpxHash(k + 500) * 192 + t * 6) % 120) + SC_CX - 60, y = SC_CY - 40 + scpxHash(k + 510) * 80; R(x, y, 2, 1, 'rgba(170,220,215,.18)'); }
  // 色は2系統だけ：黄＝アンモニアとそれを食べる菌、青＝亜硝酸とそれを食べる菌。粒は小さな1ドット、菌は縁取りのある大きめの体
  // （硝酸は作物が吸う最後の形。ここでは描かない）
  for (const m of SCPX.nh) R(m.x, m.y, 1, 1, '#f3e6a6');
  for (const m of SCPX.no2) R(m.x, m.y, 1, 1, '#a6e2f3');
  const glow = (b, rgb) => { if (b.flash <= 0.02) return; const f = Math.sin(Math.min(1, b.flash) * Math.PI / 2) ** 2; // やわらかい丸い光（外ほど薄い）。食べた瞬間がいちばん明るい
    for (let r = 6; r >= 1; r--) { const a = f * 0.07 * (7 - r) / 3; g.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(b.x - w), Math.round(b.y + y), w * 2 + 1, 1); } } };
  const body = (pts, col, edge) => { for (const [x, y] of pts) R(x - 1, y - 1, 3, 3, edge); for (const [x, y] of pts) R(x, y, 2, 2, col); };
  // アンモニアを食べる菌：太く短い棒（長さ5ドットほど）。くねりながら進む
  for (const b of SCPX.a) { const c = Math.cos(b.ang), s2 = Math.sin(b.ang), w = Math.sin(b.ph * 2) * 0.5;
    glow(b, '255,236,160');
    body([[b.x - c * 1.5, b.y - s2 * 1.5], [b.x, b.y + w * 0.5], [b.x + c * 1.5, b.y + s2 * 1.5]], b.flash > 0.05 ? zenMix('#e8b84a', '#fff6d0', b.flash * 0.6) : '#e8b84a', '#2a1c0c'); R(b.x + c * 1.5, b.y + s2 * 1.5, 1, 1, '#fff0b8'); }
  // 亜硝酸を食べる菌：くの字に曲がった細長い体（ねじれて揺れる）
  for (const b of SCPX.b) { const c = Math.cos(b.ang), s2 = Math.sin(b.ang), w = Math.sin(b.ph * 2) > 0 ? 1.6 : -1.6;
    glow(b, '160,230,255');
    body([[b.x - c * 2 - s2 * w, b.y - s2 * 2 + c * w], [b.x, b.y], [b.x + c * 2 - s2 * w, b.y + s2 * 2 + c * w]], b.flash > 0.05 ? zenMix('#4fb8d8', '#e0f8ff', b.flash * 0.6) : '#4fb8d8', '#0c1e26'); R(b.x, b.y, 1, 1, '#c8f2ff'); }
  g.restore();
  // 接眼レンズの縁：周りを暗く落とす
  for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(0,0,0,${0.55 - k * 0.12})`; g.lineWidth = 1; g.beginPath(); g.arc(SC_CX, SC_CY, SC_R - k - 0.5, 0, 7); g.stroke(); }
  g.strokeStyle = '#2a3034'; g.beginPath(); g.arc(SC_CX, SC_CY, SC_R + 1.5, 0, 7); g.stroke();
  // 左に菌の量のメーター（上＝アンモニアを食べる菌、下＝亜硝酸を食べる菌）
  const bar = (x, y, f, col) => { R(x, y, 26, 3, '#1a2024'); R(x, y, Math.round(26 * f), 3, col); };
  R(12, 29, 5, 4, '#2a1c0c'); R(13, 30, 3, 2, '#e8b84a'); bar(20, 30, fA, '#e8b84a');
  R(12, 39, 5, 4, '#0c1e26'); R(13, 40, 1, 2, '#4fb8d8'); R(14, 41, 1, 1, '#4fb8d8'); R(15, 40, 1, 2, '#4fb8d8'); bar(20, 40, fB, '#4fb8d8');
  const c = SCPX.cv, G = SCPX.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(SCPX.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) nm.textContent = `顕微鏡　黄＝アンモニアを食べる菌 ${Math.round(fA * 100)}%・青＝亜硝酸を食べる菌 ${Math.round(fB * 100)}%（住める数のうち）`;
}
(function scpxLoop(time) { requestAnimationFrame(scpxLoop); if (!SCPX.cv || SCPX.cv.hidden || !S) return; if (time - SCPX.last < 50) return; SCPX.last = time; scpxDraw(time); })(0);
