// ===== 顕微鏡 — ドット絵で描き起こし（2026-12-08） =====
// 接眼レンズの丸い視野に、培地の粒の表面（素焼きの穴）とぬめり（バイオフィルム）。菌は数が住みかの埋まり具合に比例（最大120匹ずつ）、2倍の細かさで描く
// 菌の調子（水温・pH・酸素・遊離アンモニア・流れ）で動き・色が変わる。死ぬと灰色の抜け殻、増えるときは分裂。メーターの白い目盛＝今の汚れに要る菌の量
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
// 細かい画布（384×216）：菌と水中の粒はここに2倍の細かさで描き、最後に重ねる
function scpxFine() { let F = SCPX.f2; if (!F) { const c = document.createElement('canvas'); c.width = SCPX.W * 2; c.height = SCPX.H * 2; F = SCPX.f2 = { c, g: c.getContext('2d') }; } F.g.clearRect(0, 0, F.c.width, F.c.height); return F; }
// 菌の調子を読む：水温・pH・酸素・遊離アンモニア・水の流れ・エア。sim.js の硝化菌の式と同じ係数
function scpxEnv() {
  const T = S.T, ph = pH(S);
  const fT = T < 4 ? 0 : (T > 36 ? 0.2 : Math.min(1.25, Math.pow(2, (T - 25) / 10)));
  const fpH = Math.max(0.05, Math.min(1, (ph - 5.5) / 1.5)), fDO = Math.max(0, Math.min(1, S.DO / 2.5));
  const inhib = 1 / (1 + nh3Free(S) / 0.5), pump = pumpRunning(S), air = airRunning(S);
  const hA = Math.min(1, S.actA ?? fT * fpH * fDO), hB = Math.min(1, S.actB ?? fT * fpH * fDO * inhib);
  // 足りているか：1日に入ってくる窒素を、今の調子で片づけるのに要る菌の割合（住める数のうち）
  const cap = Math.max(1, bioCap(S)), nIn = S.nInAvg || 0;
  const needA = nIn > 1 ? nIn / (cap * Math.max(0.05, hA) * 0.6) : 0, needB = nIn > 1 ? nIn / (cap * 1.2 * Math.max(0.05, hB) * 0.6) : 0;
  // 溜まっている濃さでも見る：アンモニア1mg/L・亜硝酸0.5mg/Lを超えたら、その菌が追いついていない
  const nhC = C.tan(S) * N_TO_NH4, no2C = C.no2(S) * N_TO_NO2;
  return { T, ph, fT, fpH, fDO, inhib, pump, air, hA, hB, needA, needB, nhC, no2C, shortA: needA > 0.02 && scpxFA() < needA || nhC > 1, shortB: needB > 0.02 && scpxFB() < needB || no2C > 0.5 };
}
function scpxFA() { return Math.min(1, S.aob / Math.max(1, bioCap(S))); }
function scpxFB() { return Math.min(1, S.nob / (Math.max(1, bioCap(S)) * 1.2)); }

function scpxDraw(time) {
  const g = SCPX.og, t = time * 0.001, dt = Math.min(0.08, Math.max(0.01, t - (SCPX.lt || t))); SCPX.lt = t;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const F = scpxFine(), f = F.g, P = (x, y, w, h, col) => { f.fillStyle = col; f.fillRect(Math.round(x), Math.round(y), w, h); }; // 細かい画布に描く（座標は2倍）
  const E = scpxEnv(), fA = scpxFA(), fB = scpxFB();
  const nA = Math.round(fA * 120), nB = Math.round(fB * 120), actA = E.hA, actB = E.hB;
  // 菌の群体の芯（ぬめりの島）。菌は島のまわりに集まる
  const cores = SCPX.cores || (SCPX.cores = Array.from({ length: 9 }, (_, k) => ({ x: SC_CX + (scpxHash(k + 300) - 0.5) * SC_R * 1.5, y: SC_CY + (scpxHash(k + 310) - 0.5) * SC_R * 1.5 })));
  const spawn = k => { const c = cores[k % cores.length], a = Math.random() * 6.28, d = Math.random() * Math.random() * 14; let p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }; if (!scpxIn(p.x, p.y, 3)) p = scpxRand(); return Object.assign(p, { ph: Math.random() * 6, ang: Math.random() * 6, flash: 0, born: 0, home: k % cores.length }); };
  // 増えるとき：少しずつなら、いる菌が2つに分かれて増える（分裂）。一度にたくさんなら（初めてのぞいた時など）そのまま置く
  const grow = (list, n, off) => { const many = n - list.length > 6;
    while (list.length < n) { const par = !many && list.length ? list[Math.floor(Math.random() * list.length)] : null;
      if (par) { const a = par.ang + 1.57; list.push(Object.assign({}, par, { x: par.x + Math.cos(a) * 1.2, y: par.y + Math.sin(a) * 1.2, ph: Math.random() * 6, flash: 0, born: 1 })); }
      else list.push(spawn(list.length + off)); } };
  // 減るとき：死んだ菌は灰色の抜け殻になり、ゆっくり沈んで消える
  const SCG = SCPX.ghost || (SCPX.ghost = []);
  const shrink = (list, n, kind) => { while (list.length > n) { const b = list.splice(Math.floor(Math.random() * list.length), 1)[0]; if (SCG.length < 80) SCG.push({ x: b.x, y: b.y, ang: b.ang, kind, life: 1 }); } };
  grow(SCPX.a, nA, 0); shrink(SCPX.a, nA, 'a'); grow(SCPX.b, nB, 4); shrink(SCPX.b, nB, 'b');
  // 水中の粒：濃さに比例
  const wantNH = Math.min(140, Math.round(C.tan(S) * N_TO_NH4 * 40)), wantNO2 = Math.min(140, Math.round(C.no2(S) * N_TO_NO2 * 30));
  if (SCPX.nh.length < wantNH && Math.random() < 0.6) SCPX.nh.push(Object.assign(scpxRand(), { vx: 0, vy: 0 })); while (SCPX.nh.length > wantNH + 4) SCPX.nh.shift();
  if (SCPX.no2.length < wantNO2 && Math.random() < 0.3) SCPX.no2.push(Object.assign(scpxRand(), { vx: 0, vy: 0 })); while (SCPX.no2.length > wantNO2 + 6) SCPX.no2.shift();
  const step = (list, foods, act, onEat) => { for (const b of list) {
    b.ph += dt * (0.5 + act * 7.5); b.flash = Math.max(0, b.flash - dt * 1.4); b.born = Math.max(0, b.born - dt * 0.5); // 食べた光：0.7秒ほどで消える。分裂：2秒で離れる
    let tx = null, best = 14 * 14; if (act > 0.05) for (const m of foods) { const d = (m.x - b.x) ** 2 + (m.y - b.y) ** 2; if (d < best) { best = d; tx = m; } }
    if (tx) { const a = Math.atan2(tx.y - b.y, tx.x - b.x); b.ang = a; b.x += Math.cos(a) * dt * (1 + act * 12); b.y += Math.sin(a) * dt * (1 + act * 12);
      if (best < 3 && Math.random() < act * 0.7) { foods.splice(foods.indexOf(tx), 1); b.flash = 1; onEat(b); } }
    else { const c = cores[b.home], a = Math.atan2(c.y - b.y, c.x - b.x), v = 0.3 + act * 1.7; b.ang += Math.sin(b.ph * 0.7) * dt * 2 * act; b.x += (Math.cos(b.ang) * 2 * v + Math.cos(a) * 1.2) * dt; b.y += (Math.sin(b.ang) * 2 * v + Math.sin(a) * 1.2) * dt; }
    if (!scpxIn(b.x, b.y, 3)) { b.x += (SC_CX - b.x) * 0.05; b.y += (SC_CY - b.y) * 0.05; } } };
  step(SCPX.a, SCPX.nh, actA, b => { if (SCPX.no2.length < 160) SCPX.no2.push({ x: b.x + 1, y: b.y + 1, vx: Math.random() * 4 - 2, vy: Math.random() * 4 - 2 }); });
  step(SCPX.b, SCPX.no2, actB, () => {});
  const flow = E.pump ? 0.8 : 0; // ポンプが止まると水が流れない（粒は漂うだけ、きらめきも止まる）
  for (const m of SCPX.nh.concat(SCPX.no2)) { m.vx += (Math.random() - 0.5) * 10 * dt; m.vy += (Math.random() - 0.5) * 10 * dt + 0.6 * dt; m.vx *= 0.96; m.vy *= 0.96; m.x += m.vx * dt * (E.pump ? 3 : 1) + flow * dt; m.y += m.vy * dt * (E.pump ? 3 : 1); if (!scpxIn(m.x, m.y, 2)) { const p = scpxRand(); m.x = p.x; m.y = p.y; } }
  for (let i = SCG.length - 1; i >= 0; i--) { const q = SCG[i]; q.life -= dt / 8; q.y += dt * 0.8; if (q.life <= 0 || !scpxIn(q.x, q.y, 2)) SCG.splice(i, 1); }
  // ---- 背景（粗い画布） ----
  R(0, 0, 192, 108, '#07090a');
  g.save(); g.beginPath(); g.arc(SC_CX, SC_CY, SC_R, 0, 7); g.clip();
  g.drawImage(scpxBg(), 0, 0);
  // ぬめり：菌が多いほど島が大きく濃くなり、地肌を覆う。酸素が足りないと黒ずむ（酸素の無い所で腐る色）
  const cov = Math.min(1, (fA + fB) / 2), slime = zenRgb(zenMix('#2c2a22', '#787668', Math.min(1, E.fDO * 1.2))).join(',');
  if (cov > 0.02) for (const [k, c] of cores.entries()) { const rr = 3 + cov * 16 * (0.7 + 0.6 * scpxHash(k + 400)); g.fillStyle = `rgba(${slime},${(0.25 + cov * 0.3).toFixed(2)})`; for (let y = -rr; y <= rr; y++) { const w = Math.sqrt(Math.max(0, rr * rr - y * y)) * (1 + 0.3 * Math.sin(y * 0.6 + k)); g.fillRect(Math.round(c.x - w), Math.round(c.y + y), Math.round(w * 2), 1); } }
  if (cov > 0.5) { g.fillStyle = `rgba(${slime},${((cov - 0.5) * 0.4).toFixed(2)})`; g.fillRect(0, 0, 192, 108); }
  // 流れる水のきらめき（流れが止まると消える）
  if (E.pump) for (let k = 0; k < 12; k++) { const x = ((scpxHash(k + 500) * 192 + t * 6) % 120) + SC_CX - 60, y = SC_CY - 40 + scpxHash(k + 510) * 80; R(x, y, 2, 1, 'rgba(170,220,215,.18)'); }
  // 酸素が足りない：視野全体が茶黒くよどむ
  if (E.fDO < 0.7) { g.fillStyle = `rgba(20,16,10,${((0.7 - E.fDO) * 0.6).toFixed(3)})`; g.fillRect(0, 0, 192, 108); }
  // 溜まりすぎた汚れ：アンモニアが濃いと黄色く、亜硝酸が濃いと青白く霞む
  if (E.nhC > 1) { g.fillStyle = `rgba(230,210,120,${Math.min(0.18, (E.nhC - 1) * 0.04).toFixed(3)})`; g.fillRect(0, 0, 192, 108); }
  if (E.no2C > 0.5) { g.fillStyle = `rgba(140,210,235,${Math.min(0.2, (E.no2C - 0.5) * 0.06).toFixed(3)})`; g.fillRect(0, 0, 192, 108); }
  // 水温の色：冷たいと青白く曇り、4℃を切ると霜のような白い点。熱すぎると赤くよどむ
  if (E.T < 18) { g.fillStyle = `rgba(150,190,225,${Math.min(0.3, (18 - E.T) * 0.02).toFixed(3)})`; g.fillRect(0, 0, 192, 108); }
  if (E.T < 4) for (let k = 0; k < 50; k++) { const x = SC_CX - SC_R + scpxHash(k + 700) * SC_R * 2, y = SC_CY - SC_R + scpxHash(k + 720) * SC_R * 2; R(x, y, 1, 1, '#d8e8f4'); R(x + 1, y, 1, 1, 'rgba(216,232,244,.5)'); }
  if (E.T > 32) { g.fillStyle = `rgba(200,90,50,${Math.min(0.28, (E.T - 32) * 0.05).toFixed(3)})`; g.fillRect(0, 0, 192, 108); }
  g.restore();
  // ---- 菌と粒（細かい画布） ----
  f.save(); f.beginPath(); f.arc(SC_CX * 2, SC_CY * 2, SC_R * 2 - 1, 0, 7); f.clip();
  // 色は2系統だけ：黄＝アンモニアとそれを食べる菌、青＝亜硝酸とそれを食べる菌（硝酸は作物が吸う最後の形。ここでは描かない）
  // 粒は十字の小さな点。濃いほど数が増え、水が黄色・青に霞んで見える
  for (const m of SCPX.nh) { const x = m.x * 2, y = m.y * 2; P(x, y, 2, 2, '#f3e6a6'); }
  for (const m of SCPX.no2) { const x = m.x * 2, y = m.y * 2; P(x, y, 2, 2, '#a6e2f3'); }
  // 死んだ菌の抜け殻：灰色の輪郭だけ
  for (const q of SCG) { const c = Math.cos(q.ang), s = Math.sin(q.ang), a = Math.min(1, q.life * 1.3), bend = q.kind === 'b' ? 0.9 : 0;
    const pt = i => [Math.round(q.x * 2 + c * i * 1.7 - s * Math.abs(i) * bend), Math.round(q.y * 2 + s * i * 1.7 + c * Math.abs(i) * bend)];
    f.fillStyle = `rgba(196,192,180,${(a * 0.8).toFixed(2)})`; for (let i = -2; i <= 2; i++) { const [x, y] = pt(i); f.fillRect(x - 1, y - 1, 4, 4); } // 白っぽい殻
    f.fillStyle = `rgba(40,36,32,${(a * 0.9).toFixed(2)})`; for (let i = -1; i <= 1; i++) { const [x, y] = pt(i); f.fillRect(x, y, 2, 2); } } // 中は空っぽで暗い
  const glow = (b, rgb) => { if (b.flash <= 0.02) return; const k = Math.sin(Math.min(1, b.flash) * Math.PI / 2) ** 2; // やわらかい丸い光（外ほど薄い）。食べた瞬間がいちばん明るい
    for (let r = 10; r >= 2; r -= 2) { const a = k * 0.08 * (12 - r) / 6; f.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; for (let y = -r; y <= r; y += 2) { const w = Math.round(Math.sqrt(r * r - y * y)); f.fillRect(Math.round(b.x * 2 - w), Math.round(b.y * 2 + y), w * 2 + 2, 2); } } };
  // 菌の調子の色：元気なら鮮やか、弱ると灰色にくすむ。止まりかけは丸く縮こまる
  const tone = (base, h) => zenMix('#77736a', base, Math.min(1, 0.15 + h * 1.1));
  const colA = tone('#e8b84a', actA), hiA = tone('#fff0b8', actA), colB = tone('#4fb8d8', actB), hiB = tone('#c8f2ff', actB);
  // 体：芯の点を並べ、縁取り→中身→つやの順に塗る（2倍の細かさ）
  const body = (pts, col, edge, hi, th) => { for (const [x, y] of pts) P(x - th, y - th, th * 2 + 2, th * 2 + 2, edge); for (const [x, y] of pts) P(x - th + 1, y - th + 1, th * 2, th * 2, col); P(pts[1][0] - 1, pts[1][1] - 1, 1, 1, hi); };
  // アンモニアを食べる菌：太く短い楕円の棒。中に粒（蓄えた養分）。くねりながら進む
  for (const b of SCPX.a) { const sc = 1 - b.born * 0.35, curl = actA < 0.2 ? 0.45 : 1, L = 1.6 * sc * curl, c = Math.cos(b.ang) * L, s = Math.sin(b.ang) * L, w = Math.sin(b.ph * 2) * 0.6 * actA, X = b.x * 2, Y = b.y * 2;
    glow(b, '255,236,160');
    const pts = [[X - c * 2, Y - s * 2], [X - c * 0.7 - s * w, Y - s * 0.7 + c * w], [X + c * 0.7 - s * w, Y + s * 0.7 + c * w], [X + c * 2, Y + s * 2]];
    body(pts, b.flash > 0.05 ? zenMix(colA, '#fff6d0', b.flash * 0.6) : colA, '#2a1c0c', hiA, 2);
    if (actA > 0.3) P(X + c * 0.6, Y + s * 0.6, 1, 1, '#a8782a'); }
  // 亜硝酸を食べる菌：くの字に曲がった細長い体。尾の毛（べん毛）を振って泳ぐ
  for (const b of SCPX.b) { const sc = 1 - b.born * 0.35, curl = actB < 0.2 ? 0.5 : 1, L = 1.8 * sc * curl, c = Math.cos(b.ang) * L, s = Math.sin(b.ang) * L, bend = (Math.sin(b.ph * 2) > 0 ? 1.4 : -1.4) * (0.4 + 0.6 * Math.min(1, actB * 1.5)), X = b.x * 2, Y = b.y * 2;
    glow(b, '160,230,255');
    const pts = [[X - c * 2 - s * bend, Y - s * 2 + c * bend], [X - c, Y - s], [X, Y], [X + c, Y + s], [X + c * 2 - s * bend, Y + s * 2 + c * bend]];
    body(pts, b.flash > 0.05 ? zenMix(colB, '#e0f8ff', b.flash * 0.6) : colB, '#0c1e26', hiB, 1);
    if (actB > 0.15) { const wv = Math.sin(b.ph * 5); for (let i = 1; i <= 3; i++) P(X - c * (2 + i * 0.9) + s * wv * i * 0.5, Y - s * (2 + i * 0.9) - c * wv * i * 0.5, 1, 1, 'rgba(200,240,255,.55)'); } }
  f.restore();
  // 接眼レンズの縁：周りを暗く落とす（細かい画布の上から）
  for (let k = 0; k < 4; k++) { f.strokeStyle = `rgba(0,0,0,${0.55 - k * 0.12})`; f.lineWidth = 2; f.beginPath(); f.arc(SC_CX * 2, SC_CY * 2, SC_R * 2 - k * 2 - 1, 0, 7); f.stroke(); }
  g.strokeStyle = '#2a3034'; g.lineWidth = 1; g.beginPath(); g.arc(SC_CX, SC_CY, SC_R + 1.5, 0, 7); g.stroke();
  // 左に菌の量のメーター（上＝アンモニアを食べる菌、下＝亜硝酸を食べる菌）
  // 棒の長さ＝住める数のうち何割いるか。棒の色＝元気さ（くすむと弱っている）。白い目盛＝今の汚れを片づけるのに要る量。目盛に届かないと目盛が赤く点滅
  const blink = Math.sin(t * 5) > 0;
  const bar = (x, y, f0, col, need, short) => { R(x, y - 1, 28, 5, '#0c1013'); R(x + 1, y, 26, 3, '#1a2024'); R(x + 1, y, Math.round(26 * f0), 3, col);
    const nd = short ? Math.max(need, f0 + 0.12) : need; // 足りないときは、棒の少し先に赤い目盛（ここまで要る）
    if (nd > 0.02) { const nx = x + 1 + Math.min(26, Math.round(26 * nd)); R(nx, y - 2, 1, 7, short ? (blink ? '#e0604c' : '#6a2a22') : '#d8dcd8'); } };
  R(12, 29, 5, 4, '#2a1c0c'); R(13, 30, 3, 2, colA); bar(19, 30, fA, colA, E.needA, E.shortA);
  R(12, 39, 5, 4, '#0c1e26'); R(13, 40, 1, 2, colB); R(14, 41, 1, 1, colB); R(15, 40, 1, 2, colB); bar(19, 40, fB, colB, E.needB, E.shortB);
  const cv = SCPX.cv, G = SCPX.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, cv.width, cv.height); G.drawImage(SCPX.off, 0, 0, cv.width, cv.height); G.drawImage(F.c, 0, 0, cv.width, cv.height);
  // 見出し：菌の割合と、いま見えていること（いちばん効いている順に2つまで）
  if (time - (SCPX.lastNm || 0) > 500) { SCPX.lastNm = time;
    const why = [], cause = [];
    if (SCG.length > 15) why.push('菌が死んでいる');
    if (fA < 0.15 && fB < 0.15) why.push('菌がまだ少ない');
    else if (E.shortA && E.shortB) why.push('どちらの菌も足りない'); else if (E.shortA) why.push('アンモニアを食べる菌が足りない'); else if (E.shortB) why.push('亜硝酸を食べる菌が足りない');
    // 弱っているわけ（いちばん効いているもの1つ）
    if (E.T < 4) cause.push('冷たすぎて止まっている'); else if (E.fT < 0.6) cause.push('水が冷たく動きが鈍い');
    if (E.T > 36) cause.push('熱すぎて弱っている');
    if (E.fDO < 0.6) cause.push('酸素が足りない');
    if (!E.pump) cause.push('水が流れていない');
    if (!E.air && (S.chipL ?? 1) > 0 && isMain(S)) cause.push('エアが止まっている');
    if (E.fpH < 0.7) cause.push('pHが低く働きにくい');
    if (E.inhib < 0.6) cause.push('アンモニアが濃く青の菌が弱る');
    if (cause.length) why.push(cause[0]);
    const nm = document.querySelector('#cd-vis .nm');
    if (nm) nm.textContent = `顕微鏡　黄＝アンモニアを食べる菌 ${Math.round(fA * 100)}%・青＝亜硝酸を食べる菌 ${Math.round(fB * 100)}%　${why.length ? why.slice(0, 3).join('・') : '菌は元気に食べている'}`; }
}
(function scpxLoop(time) { requestAnimationFrame(scpxLoop); if (!SCPX.cv || SCPX.cv.hidden || !S) return; if (time - SCPX.last < 50) return; SCPX.last = time; scpxDraw(time); })(0);
