// ===== 描き込み強化版の絵（壁・窓・台・LED・水槽の質感・魚・ベッド・作物） =====
const LAYERS = {};
const VIS = { light: null, day: 0, t: 0 }; // 画面に出す明るさ（なじませた値）
function mkLayer(w, h, fn) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); fn(g, w, h); return c; }
function drawSofa(g, x, fy) { // x: 左端, fy: 床に接する線。グレージュの布張り2.5人掛け
  const w = 262, seatY = fy - 42, backY = fy - 86, armW = 24;
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x + w / 2 + 6, fy + 1, w / 2 + 4, 4, 0, 0, 7); g.fill();  // 床の影
  g.fillStyle = '#9d9891'; [x + 12, x + w - 16].forEach(lx => g.fillRect(lx, fy - 8, 4, 8));                          // 脚（細い木）
  g.fillStyle = '#6a5a48'; [x + 12, x + w - 16].forEach(lx => g.fillRect(lx, fy - 8, 4, 8));
  const body = g.createLinearGradient(0, backY, 0, fy); body.addColorStop(0, '#c9c4bb'); body.addColorStop(1, '#aaa49a');
  g.fillStyle = body;
  rr(g, x + armW, backY, w - armW * 2, fy - 8 - backY, 4);                                                           // 背もたれ
  rr(g, x, seatY - 14, armW, fy - 8 - (seatY - 14), 6); rr(g, x + w - armW, seatY - 14, armW, fy - 8 - (seatY - 14), 6); // 肘掛け
  g.fillStyle = '#bdb7ad'; rr(g, x + armW + 2, seatY, w - armW * 2 - 4, 16, 4);                                      // 座面
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + armW + 2, seatY + 15, w - armW * 2 - 4, 2);
  g.fillStyle = '#d2cdc4'; rr(g, x + armW + 4, backY + 6, (w - armW * 2) / 2 - 6, seatY - backY - 8, 5); rr(g, x + w / 2 + 2, backY + 6, (w - armW * 2) / 2 - 6, seatY - backY - 8, 5); // 背クッション
  g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + armW + 4, seatY - 3, w - armW * 2 - 8, 2);
  g.fillStyle = '#7f95a8'; g.save(); g.translate(x + armW + 36, seatY - 12); g.rotate(-0.12); rr(g, -15, -15, 30, 30, 4); g.restore(); // クッション（くすんだ青）
  g.fillStyle = '#d9c8a8'; g.save(); g.translate(x + w - armW - 38, seatY - 11); g.rotate(0.1); rr(g, -14, -14, 28, 28, 4); g.restore(); // クッション（生成り）
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + armW, backY, w - armW * 2, 2);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
function layer(name, w) {
  const key = name + (w || '');
  if (LAYERS[key]) return LAYERS[key];
  let c;
  if (name.startsWith('lensbg')) { const r = +name.slice(6); c = mkLayer(2 * r, 2 * r, g => { // ハイドロコーンの表面：赤茶の焼き物に大小の穴、うっすらバイオフィルム
      const bg = g.createRadialGradient(r * 0.6, r * 0.6, 4, r, r, r * 1.2); bg.addColorStop(0, '#e2ad7c'); bg.addColorStop(1, '#b87a4b'); g.fillStyle = bg; g.fillRect(0, 0, 2 * r, 2 * r);
      let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${120 + rn() * 60},${70 + rn() * 40},${40 + rn() * 20},.35)`; g.fillRect(rn() * 2 * r, rn() * 2 * r, 1.2, 1.2); } // 粒子
      for (let i = 0; i < 26; i++) { const x = rn() * 2 * r, y = rn() * 2 * r, a = 2 + rn() * 6, b = a * (0.6 + rn() * 0.3), t = rn() * 3;
        g.fillStyle = 'rgba(90,48,22,.55)'; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); // 穴（菌の住みか）
        g.strokeStyle = 'rgba(255,225,190,.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x - 0.6, y - 0.6, a, b, t, 3.3, 5.2); g.stroke(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(120,190,170,.13)'; g.beginPath(); g.ellipse(rn() * 2 * r, rn() * 2 * r, 12 + rn() * 18, 7 + rn() * 10, rn() * 3, 0, 7); g.fill(); } // ぬめり
    }); LAYERS[key] = c; return c; }
  if (name === 'wall') c = mkLayer(W, H, (g) => {
    // モデルハウスのリビング：塗り壁調の白（グレージュ）、天井の見切り、白い幅木
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4f1ea'); gr.addColorStop(0.6, '#ebe6dd'); gr.addColorStop(1, '#e1dbd0');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,110,95'},${Math.random() * 0.05})`; const r = 0.6 + Math.random() * 1.6; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, r, 0, 7); g.fill(); } // 漆喰のざらつき
    g.fillStyle = '#d9d3c9'; g.fillRect(0, 0, W, 3); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 3, W, 5);   // 天井との見切り（廻り縁）とその影
    // 奥の壁は y=322 で床に落ちる。水槽のローボードは部屋の手前に置かれていて、その間に床が見える（奥行き）
    const FY = 322;
    g.fillStyle = '#f9f7f2'; g.fillRect(0, FY - 10, W, 10); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, FY - 12, W, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, FY - 1, W, 1); // 幅木
    // 床：ナチュラルオークのフローリング。奥ほど板が細く見える（遠近）
    const fg = g.createLinearGradient(0, FY, 0, 440); fg.addColorStop(0, '#dcc4a0'); fg.addColorStop(1, '#c8a677');
    g.fillStyle = fg; g.fillRect(0, FY, W, 440 - FY);
    let yy = FY, row = 0;
    for (const hgt of [6, 7, 8, 9, 11, 13, 15, 18, 21, 24]) {
      g.fillStyle = 'rgba(90,60,30,.18)'; g.fillRect(0, yy, W, 1);                     // 板の継ぎ目（横）
      const off = (row * 137) % 260;                                                   // 板の端（縦）は段ごとにずらす
      for (let x = off - 260; x < W; x += 260) { g.fillStyle = 'rgba(90,60,30,.16)'; g.fillRect(x, yy, 1, hgt); }
      for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(120,85,45,${0.05 + Math.random() * 0.05})`; g.lineWidth = 0.6; const y0 = yy + 1 + Math.random() * (hgt - 2); g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 50) g.lineTo(x, y0 + Math.sin(x * 0.01 + row + k) * 0.6); g.stroke(); }
      yy += hgt; row++;
    }
    const sheen = g.createLinearGradient(0, FY, 0, 440); sheen.addColorStop(0, 'rgba(255,255,255,.22)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.04)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(0, FY, W, 440 - FY);                               // 奥の床は窓明かりで白っぽく
    // ラグとソファ（水槽の向こう側、部屋の奥）
    g.fillStyle = '#e4dfd6'; g.beginPath(); g.moveTo(440, 404); g.lineTo(760, 404); g.lineTo(790, 440); g.lineTo(405, 440); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(405, 439, 385, 1);
    drawSofa(g, 468, 432);
    // フロアランプ（右奥）
    g.fillStyle = '#2d2d2f'; g.beginPath(); g.ellipse(756, 437, 11, 2.5, 0, 0, 7); g.fill(); g.fillRect(755, 322, 2, 115);
    const lg = g.createLinearGradient(740, 0, 772, 0); lg.addColorStop(0, '#f4efe4'); lg.addColorStop(0.5, '#fffdf7'); lg.addColorStop(1, '#ddd6c8');
    g.fillStyle = lg; g.beginPath(); g.moveTo(744, 296); g.lineTo(768, 296); g.lineTo(772, 324); g.lineTo(740, 324); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(740, 323, 32, 1.5);
  });
  else if (name === 'table') c = mkLayer(W, 40, (g) => {
    // ナチュラルオークのローボード（天板＋前板）。木目は淡く、艶は控えめ
    g.fillStyle = '#e3cba4'; g.fillRect(0, 0, W, 9);                                   // 天板
    const gr = g.createLinearGradient(0, 9, 0, 40); gr.addColorStop(0, '#cfae7e'); gr.addColorStop(1, '#b8945f');
    g.fillStyle = gr; g.fillRect(0, 9, W, 31);                                         // 前板
    for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(120,85,45,${0.07 + Math.random() * 0.08})`; g.lineWidth = 0.5 + Math.random() * 0.8; const y0 = 10 + Math.random() * 30; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 40) g.lineTo(x, y0 + Math.sin(x * 0.008 + i) * 1.8); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(140,100,55,.12)'; g.lineWidth = 0.6; const y0 = 1 + Math.random() * 7; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 60) g.lineTo(x, y0 + Math.sin(x * 0.006 + i) * 0.8); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, 1.5);                   // 天板の照り
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 9, W, 1.5);                         // 天板の小口の影
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 10.5, W, 1);
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 24, W, 1); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 25, W, 1); // 引き出しの目地
  });
  else if (name === 'gravel') c = mkLayer(440, 16, (g) => {
    g.fillStyle = '#6d6255'; g.fillRect(0, 0, 440, 16);
    const cols = ['#8c8072', '#a39684', '#6e6458', '#b8ab97', '#7d6f5e', '#94897a'];
    for (let i = 0; i < 520; i++) { const x = Math.random() * 440, y = 2 + Math.random() * 14, r = 1.2 + Math.random() * 2.2; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x, y, r * 1.2, r, Math.random() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); g.fill(); }
  });
  else if (name === 'hydro') c = mkLayer(w, 24, (g) => {
    g.fillStyle = '#5a3820'; g.fillRect(0, 0, w, 24);
    for (let row = 0; row < 5; row++) for (let i = 0; i < w / 5.8 + 1; i++) {
      const x = i * 5.8 + (row % 2) * 2.9 + (Math.random() - 0.5) * 2, y = 3 + row * 4.9 + (Math.random() - 0.5) * 1.2, r = 2.3 + Math.random() * 1.5;
      const wet = Math.random() < 0.22, dark = row >= 3;
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
      const base = wet ? ['#9a5a30', '#6e3a18', '#3e1f0c'] : dark ? ['#c06e36', '#96501f', '#5f2f12'] : ['#e8945a', '#b4602a', '#7a3d18'];
      gr.addColorStop(0, base[0]); gr.addColorStop(0.6, base[1]); gr.addColorStop(1, base[2]);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = 'rgba(40,20,8,.35)'; g.beginPath(); g.arc(x + r * 0.45, y + r * 0.4, r * 0.35, 0, 7); g.fill(); // 粒の下側の陰
      if (Math.random() < 0.35) { g.fillStyle = 'rgba(60,30,10,.5)'; g.beginPath(); g.arc(x + r * 0.2, y - r * 0.1, 0.6, 0, 7); g.fill(); } // 焼き物の穴
      if (Math.random() < 0.25) { g.fillStyle = 'rgba(255,240,220,.55)'; g.beginPath(); g.arc(x - r * 0.4, y - r * 0.45, r * 0.22, 0, 7); g.fill(); } // 照り
    }
  });
  else if (name === 'vig') c = mkLayer(W, H, (g) => {
    const gr = g.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.95);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,15,5,.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  LAYERS[key] = c; return c;
}

function draw(time) {
  if (!S) return;
  if (!cv.style.height) fit();
  const sun = sunPPFD(S), dayRaw = Math.min(1, sun / 900), led = ledActive(S);
  const hr = hourOf(S) + (speed ? acc : 0);
  // 部屋の明るさは目に優しく：急に切り替えず数秒かけてなじませ、早送り中はさらにゆっくり（昼夜がチカチカしない）。夜も真っ暗にはしない
  const lightRaw = Math.min(1, 0.22 + dayRaw * 1.1 + (led ? 0.25 : 0));
  { const dt = Math.min(0.1, Math.max(0, time - (VIS.t || time))); VIS.t = time;
    const tau = speed > 1 ? 7 : 2.5, k = 1 - Math.exp(-dt / tau);
    if (VIS.light == null) { VIS.light = lightRaw; VIS.day = dayRaw; }
    VIS.light += (lightRaw - VIS.light) * k; VIS.day += (dayRaw - VIS.day) * k; }
  const light = VIS.light, day = VIS.day;
  const extra = sceneExtra();
  if (H !== 480 + extra) { H = 480 + extra; fit(); }
  const nb = Math.min(BEDS.length, Math.ceil(S.slots / 4)); sceneTopY = 214; // 本編（24株）の絵は別に作る。今の場面はベッド5列まで
  BADGES.length = 0;
  ctx.drawImage(layer('wall'), 0, 0, W, H);
  if (VIEW.mx > 0) drawMargins(VIEW.mx);
  if (VIEW.my > 0 || VIEW.myB > 0) drawMarginsV(VIEW.my, VIEW.myB);
  ctx.save(); ctx.translate(0, extra);
  drawWindow(time, hr, dayRaw);
  // 日だまり：窓から右下へ斜めに差し込む光
  if (sun > 0) {
    const a = Math.min(0.3, sun / 5000);
    const gr = ctx.createLinearGradient(310, 0, 760, 0); gr.addColorStop(0, `rgba(255,236,190,${a})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(316, 30); ctx.lineTo(316, 270); ctx.lineTo(790, 300); ctx.lineTo(790, 170); ctx.closePath(); ctx.fill();
  }
  if (sun > 0) { // 光の中を舞うほこり
    for (let i = 0, N = nq(36); i < N; i++) {
      const px = 330 + ((i * 97.3 + time * (3 + i % 5)) % 450), py = 40 + ((i * 53.7 + Math.sin(time * 0.3 + i) * 12) % 230) + (px - 330) * 0.08;
      const tw = (Math.sin(time * 2 + i * 1.7) + 1) / 2;
      ctx.fillStyle = `rgba(255,248,220,${(0.15 + 0.45 * tw) * Math.min(1, sun / 1200)})`; ctx.fillRect(px, py, 1.4, 1.4);
    }
  }
  drawClock(358, sceneTopY - 180, 17, hr);
  { ctx.save(); ctx.font = '600 8px ui-monospace,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; const lab = speedLabel(speed); const w = ctx.measureText(lab).width + 8; ctx.fillStyle = speed === RT ? 'rgba(40,44,46,.7)' : 'rgba(200,80,40,.85)'; ctx.beginPath(); ctx.roundRect(358 - w / 2, sceneTopY - 158, w, 11, 3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(lab, 358, sceneTopY - 156.5); ctx.restore(); }
  drawWallThermo(306, sceneTopY - 186);
  drawAircon(time);
  ctx.drawImage(layer('table'), 0, 440, W, 40);
  drawVase(262, 441); // 観葉植物は撤去（育てる作物と紛らわしいため）。花瓶だけ残す
  const Lw = dayLength(S), rise = 12 - Lw / 2, sunny = S.weather === 'sunny';
  const warmRaw = Math.max(0, 1 - Math.abs(hr - rise) / 1.6) + Math.max(0, 1 - Math.abs(hr - rise - Lw) / 1.6); // 朝焼け・夕焼けの度合い
  { const k = 1 - Math.exp(-Math.min(0.1, Math.max(0, time - (VIS.tw || time))) / (speed > 1 ? 7 : 2.5)); VIS.tw = time; VIS.warm = (VIS.warm ?? warmRaw) + (warmRaw - (VIS.warm ?? warmRaw)) * k; }
  const warm = VIS.warm;
  if (sun > 0) { // 窓から床に落ちる日だまり（太陽が低いほど奥まで伸びる）
    const reach = 120 + (1 - Math.min(1, sun / 1400)) * 220, a = Math.min(0.22, sun / 4500) * (sunny ? 1 : 0.5);
    const fg = ctx.createLinearGradient(330, 0, 330 + reach, 0); fg.addColorStop(0, `rgba(255,236,190,${a})`); fg.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(110, 323); ctx.lineTo(330 + reach, 323); ctx.lineTo(330 + reach + 70, 440); ctx.lineTo(20, 440); ctx.closePath(); ctx.fill();
  }
  if (light < 0.55) { // 夜：水槽の光が壁と床を青白く照らす
    const g2 = ctx.createRadialGradient(TANK_RECT.x + TANK_RECT.w / 2, TANK_RECT.y + TANK_RECT.h / 2, 60, TANK_RECT.x + TANK_RECT.w / 2, TANK_RECT.y + TANK_RECT.h / 2, 420); const k = (0.55 - light) / 0.55;
    g2.addColorStop(0, `rgba(90,170,200,${0.28 * k})`); g2.addColorStop(1, 'rgba(90,170,200,0)'); ctx.fillStyle = g2; ctx.fillRect(-VIEW.mx, -extra - VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB);
  }
  // 水槽の影
  const sh = ctx.createLinearGradient(0, 440, 0, 456); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh; ctx.fillRect(TANK_RECT.x - 8, 440, TANK_RECT.w + 16, 16);
  if (S.eq.led) drawLED(led, time, sceneTopY - 214);
  if (S.eq.circ) drawCirc(time);
  drawTank(time);
  if (day > 0.05) for (let b = 0; b < nb; b++) { const B = BEDS[b], off = 10 + 14 * (1 - Math.min(1, sun / 1400)); ctx.fillStyle = `rgba(30,25,20,${0.16 * day})`; ctx.fillRect(B.x + off, B.y + 6, B.w, 54); ctx.fillStyle = `rgba(30,25,20,${0.08 * day})`; ctx.fillRect(B.x + off + 6, B.y + 10, B.w, 58); }
  drawPlumbing(time);
  for (let b = 0; b < nb; b++) drawBed(b, time);
  drawDrain(time);
  drawAirFx(time);
  drawSpots(time);
  if (S.eq.net) for (let b = 0; b < nb; b++) drawNet(BEDS[b]);
  if (S.eq.scope && S.scopeAt != null) drawLens(time);
  if (typeof drawMag === 'function') drawMag(time);
  if (typeof drawPlantHover === 'function') drawPlantHover(time);
  if (typeof drawEqLabel === 'function') drawEqLabel(time);
  if (S.eq.robot) drawRobot(time);
  else if (S.eq.helper && !S.helperOff) { drawHelper(time); drawHelperVoice(time); }
  drawWormBin(time);
  drawFeedBag(time);
  drawFlicks(time);
  drawKnocks(time);
  if (S.sprayFx > 0) { S.sprayFx--; drawSpray(time); }
  if (day > 0.02) {
    const kg = ctx.createLinearGradient(240, 0, W, 0); kg.addColorStop(0, 'rgba(25,20,30,0)'); kg.addColorStop(1, `rgba(25,20,30,${0.17 * day * (sunny ? 1 : 0.6)})`);
    ctx.fillStyle = kg; ctx.fillRect(-VIEW.mx, -extra - VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB);
  }
  ctx.restore();
  if (light < 0.8) { // フロアランプが点く
    const k = (0.8 - light) / 0.8, lg2 = ctx.createRadialGradient(756, 312, 6, 756, 312, 120);
    lg2.addColorStop(0, `rgba(255,214,150,${0.5 * k})`); lg2.addColorStop(1, 'rgba(255,214,150,0)'); ctx.fillStyle = lg2; ctx.fillRect(630, 190, 170, 250);
    ctx.fillStyle = `rgba(255,246,220,${0.85 * k})`; ctx.beginPath(); ctx.moveTo(745, 297); ctx.lineTo(767, 297); ctx.lineTo(771, 323); ctx.lineTo(741, 323); ctx.closePath(); ctx.fill();
  }
  if (light < 0.8) { // 天井の間接照明（折り上げ天井のコーブ）：暗くなると壁の上をふわっと照らす
    const k = (0.8 - light) / 0.8, cg = ctx.createLinearGradient(0, 0, 0, 120);
    cg.addColorStop(0, `rgba(255,222,170,${0.55 * k})`); cg.addColorStop(1, 'rgba(255,222,170,0)'); ctx.fillStyle = cg; ctx.fillRect(0, 0, W, 120);
    ctx.fillStyle = `rgba(255,240,210,${0.9 * k})`; ctx.fillRect(0, 0, W, 2);
  }
  // 部屋の明るさ（夜は暗く、LEDだけのときは紫がかる）
  if (light < 1) { ctx.fillStyle = `rgba(8,14,32,${(1 - light) * 0.42})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  if (led && day < 0.4) { ctx.fillStyle = `rgba(80,10,90,${0.12 * (1 - day / 0.4)})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  if (warm > 0 && day > 0.02) { ctx.fillStyle = `rgba(255,186,120,${Math.min(0.3, 0.3 * warm) * (sunny ? 1 : 0.5)})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  if (!sunny && day > 0.05) { ctx.fillStyle = `rgba(205,212,225,${0.25 * day})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  if (led && day < 0.5) { ctx.fillStyle = `rgba(235,205,245,${0.35 * (1 - day / 0.5)})`; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); }
  ctx.restore();
  ctx.drawImage(layer('vig'), -VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB);
  if (DRAG.on) { ctx.save(); ctx.translate(0, extra); drawDragHand(time); ctx.restore(); }
  if (S.outage) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-VIEW.mx, -VIEW.my, W + 2 * VIEW.mx, H + VIEW.my + VIEW.myB); ctx.fillStyle = '#fff'; ctx.font = '600 22px ' + getComputedStyle(document.body).fontFamily; ctx.fillText('停電中', 360, 40); }
}

function drawWindow(time, hr, day) {
  const wx = 24, wy = 24, ww = 286, wh = 250;
  const L = dayLength(S), rise = 12 - L / 2, sunny = S.weather === 'sunny';
  // 白い額縁（ケーシング）と、その内側の奥行きの影
  ctx.fillStyle = '#faf8f4'; ctx.fillRect(wx - 16, wy - 16, ww + 32, wh + 32);
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(wx - 16, wy + wh + 14, ww + 32, 2);
  ctx.fillStyle = 'rgba(60,50,40,.22)'; ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
  // 空
  const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
  const dawn = Math.max(0, 1 - Math.abs(hr - rise) / 1.2) + Math.max(0, 1 - Math.abs(hr - rise - L) / 1.2);
  sky.addColorStop(0, lerpC('#081226', sunny ? '#3f8ad0' : '#8796a3', day));
  sky.addColorStop(0.7, lerpC(lerpC('#101c38', '#e79a66', Math.min(1, dawn)), sunny ? '#a9d4f0' : '#b9c1c7', day));
  sky.addColorStop(1, lerpC(lerpC('#14203a', '#f2b77c', Math.min(1, dawn)), sunny ? '#d6ecf7' : '#c9ced1', day));
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  ctx.fillStyle = sky; ctx.fillRect(wx, wy, ww, wh);
  if (day < 0.15) {
    for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(time * 2 + i)})`; ctx.fillRect(wx + (i * 97 % ww), wy + (i * 53 % (wh * 0.55)), 1.4, 1.4); }
    const mx = wx + ww * 0.72, my = wy + 50; // 月
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 34); mg.addColorStop(0, 'rgba(240,240,220,.35)'); mg.addColorStop(1, 'rgba(240,240,220,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#f1efdc'; ctx.beginPath(); ctx.arc(mx, my, 10, 0, 7); ctx.fill();
    ctx.fillStyle = lerpC('#081226', '#3f8ad0', day); ctx.beginPath(); ctx.arc(mx + 5, my - 3, 9, 0, 7); ctx.fill();
  }
  if (hr > rise && hr < rise + L) { // 太陽と光の輪
    const f = (hr - rise) / L, sx = wx + 20 + f * (ww - 40), sy = wy + wh - 40 - Math.sin(Math.PI * f) * (wh - 90);
    const sg = ctx.createRadialGradient(sx, sy, 6, sx, sy, sunny ? 70 : 45);
    sg.addColorStop(0, sunny ? 'rgba(255,240,180,.9)' : 'rgba(255,245,220,.5)'); sg.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, 7); ctx.fill();
    ctx.fillStyle = sunny ? '#fff3c4' : 'rgba(255,248,225,.8)'; ctx.beginPath(); ctx.arc(sx, sy, 13, 0, 7); ctx.fill();
  }
  // 遠くの山・町並み・木
  const far = lerpC('#18233a', '#9db8b0', day), mid = lerpC('#131c2c', '#6f8f7e', day), near = lerpC('#0e1520', '#4c6650', day);
  ctx.fillStyle = far; ctx.beginPath(); ctx.moveTo(wx, wy + 190);
  for (let x = 0; x <= ww; x += 20) ctx.lineTo(wx + x, wy + 172 - Math.sin(x * 0.018) * 22 - Math.sin(x * 0.05) * 6);
  ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(wx, wy + wh); ctx.fill();
  ctx.fillStyle = mid; // 家々
  [[10, 40, 26], [58, 30, 34], [96, 46, 22], [150, 34, 30], [196, 52, 26], [240, 38, 32]].forEach(([x, w2, h2]) => {
    ctx.fillRect(wx + x, wy + 214 - h2, w2, h2 + 40); ctx.beginPath(); ctx.moveTo(wx + x - 4, wy + 214 - h2); ctx.lineTo(wx + x + w2 / 2, wy + 200 - h2); ctx.lineTo(wx + x + w2 + 4, wy + 214 - h2); ctx.fill();
  });
  if (day < 0.25) { ctx.fillStyle = 'rgba(255,214,120,.85)'; [[20, 186], [70, 190], [106, 182], [162, 192], [210, 178], [252, 188]].forEach(([x, y]) => ctx.fillRect(wx + x, wy + y, 5, 5)); }
  ctx.fillStyle = near; ctx.beginPath(); ctx.arc(wx + ww - 30, wy + 170, 34, 0, 7); ctx.arc(wx + ww - 58, wy + 190, 26, 0, 7); ctx.arc(wx + ww - 8, wy + 196, 26, 0, 7); ctx.fill(); ctx.fillRect(wx + ww - 34, wy + 190, 8, 60);
  ctx.fillRect(wx, wy + 232, ww, 20);
  // 雲
  if (S.weather !== 'sunny' || true) {
    const n = sunny ? 2 : S.weather === 'cloudy' ? 5 : 7, cc = sunny ? 'rgba(255,255,255,.55)' : S.weather === 'cloudy' ? 'rgba(232,236,240,.82)' : 'rgba(130,140,150,.9)';
    for (let i = 0; i < n; i++) {
      const cx = wx + ((i * 97 + time * (4 + i)) % (ww + 140)) - 70, cy = wy + 30 + (i * 37 % 90);
      ctx.fillStyle = cc; ctx.beginPath(); ctx.ellipse(cx, cy, 42, 13, 0, 0, 7); ctx.arc(cx - 16, cy - 6, 15, 0, 7); ctx.arc(cx + 8, cy - 11, 19, 0, 7); ctx.arc(cx + 28, cy - 3, 13, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(cx + 6, cy - 15, 12, 0, 7); ctx.fill();
    }
  }
  if (S.weather === 'rain' || S.weather === 'typhoon') {
    ctx.strokeStyle = 'rgba(200,215,230,.55)'; ctx.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const x = wx + (i * 37 + time * 140 * (S.weather === 'typhoon' ? 1.8 : 1)) % ww, y = wy + (i * 61 + time * 320) % wh; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (S.weather === 'typhoon' ? 9 : 3), y + 13); ctx.stroke(); }
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(220,235,245,.35)'; ctx.beginPath(); ctx.arc(wx + (i * 41 % ww), wy + ((i * 67 + time * 12) % wh), 2.2, 0, 7); ctx.fill(); }
  }
  if (typeof drawWindowWalker === 'function') drawWindowWalker(time, wx, wy, ww, wh);
  // ガラスの映り込み
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(wx + 30, wy); ctx.lineTo(wx + 80, wy); ctx.lineTo(wx + 10, wy + wh); ctx.lineTo(wx - 40, wy + wh); ctx.fill();
  ctx.beginPath(); ctx.moveTo(wx + 170, wy); ctx.lineTo(wx + 190, wy); ctx.lineTo(wx + 130, wy + wh); ctx.lineTo(wx + 110, wy + wh); ctx.fill();
  ctx.restore();
  // 細いチャコールのアルミサッシ（引き違い）
  ctx.strokeStyle = '#2e3134'; ctx.lineWidth = 6; ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1; ctx.strokeRect(wx + 3.5, wy + 3.5, ww - 7, wh - 7); // サッシの角のハイライト
  ctx.fillStyle = '#4a4e52'; ctx.fillRect(wx + ww / 2 - 1.5, wy + wh * 0.48, 3, 14);                               // クレセント錠
  // 石目の窓台（人工大理石）
  const sl = ctx.createLinearGradient(0, wy + wh + 3, 0, wy + wh + 17); sl.addColorStop(0, '#fbfaf7'); sl.addColorStop(1, '#e2ded6');
  ctx.fillStyle = sl; ctx.fillRect(wx - 20, wy + wh + 3, ww + 40, 14);
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(wx - 20, wy + wh + 17, ww + 40, 4);
  ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(wx - 20, wy + wh + 21, ww + 40, 6);
  // レースカーテン（左に寄せてある）と、その外側の生成りのドレープ
  ctx.save(); ctx.globalAlpha = 0.78;
  const lc = ctx.createLinearGradient(0, 0, 74, 0);
  for (let i = 0; i <= 10; i++) lc.addColorStop(i / 10, i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(236,236,240,.92)');
  ctx.fillStyle = lc; ctx.beginPath(); ctx.moveTo(30, 10); ctx.lineTo(78, 10); ctx.quadraticCurveTo(66, 150, 84, 300); ctx.lineTo(26, 300); ctx.closePath(); ctx.fill();
  ctx.restore();
  const dp = ctx.createLinearGradient(0, 0, 40, 0);
  for (let i = 0; i <= 6; i++) dp.addColorStop(i / 6, i % 2 ? '#cfc8bb' : '#e6e0d5');
  ctx.fillStyle = dp; ctx.beginPath(); ctx.moveTo(2, 10); ctx.lineTo(40, 10); ctx.quadraticCurveTo(30, 150, 44, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(40, 10, 3, 290);
  // 細いカーテンレール（黒）
  ctx.fillStyle = '#2a2a2c'; ctx.fillRect(0, 6, wx + ww + 34, 3); ctx.fillRect(wx + ww + 32, 4, 3, 7);
}

function drawLED(led, time, dy = 0) {
  if (led) {
    ctx.save(); ctx.translate(0, dy);
    const gl = ctx.createLinearGradient(0, 62, 0, 262);
    gl.addColorStop(0, 'rgba(226,90,240,.5)'); gl.addColorStop(0.5, 'rgba(214,70,230,.22)'); gl.addColorStop(1, 'rgba(214,70,230,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(404, 62); ctx.lineTo(696, 62); ctx.lineTo(772, 262); ctx.lineTo(328, 262); ctx.closePath(); ctx.fill();
    const pool = ctx.createRadialGradient(550, 205, 20, 550, 205, 230); pool.addColorStop(0, 'rgba(240,120,255,.25)'); pool.addColorStop(1, 'rgba(240,120,255,0)');
    ctx.fillStyle = pool; ctx.fillRect(320, 150, 460, 120); ctx.restore();
  }
  ctx.save(); ctx.translate(0, dy);
  ctx.strokeStyle = '#3a3f42'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(430, 0); ctx.lineTo(430, 44); ctx.moveTo(670, 0); ctx.lineTo(670, 44); ctx.stroke();
  const hg = ctx.createLinearGradient(0, 44, 0, 64); hg.addColorStop(0, '#4a5156'); hg.addColorStop(1, '#1d2226');
  ctx.fillStyle = hg; ctx.fillRect(400, 46, 300, 18);
  ctx.fillStyle = '#2c3236'; for (let i = 0; i < 30; i++) ctx.fillRect(404 + i * 10, 40, 5, 7); // 放熱フィン
  for (let i = 0; i < 14; i++) {
    const lx = 415 + i * 21;
    if (led) { const dg = ctx.createRadialGradient(lx, 63, 0, lx, 63, 9); dg.addColorStop(0, i % 3 ? 'rgba(255,120,160,1)' : 'rgba(150,140,255,1)'); dg.addColorStop(1, 'rgba(255,120,200,0)'); ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(lx, 63, 9, 0, 7); ctx.fill(); }
    ctx.fillStyle = led ? '#fff0fb' : '#3a444a'; ctx.fillRect(lx - 4, 61, 8, 3);
  }
  ctx.restore();
}

// 水槽の質感（drawTank の中から呼ぶ）
function tankBack(x, y, w, h, wy, time) {
  const no3 = C.no3(S) * N_TO_NO3;
  const base = lerpC('#58b2c2', '#86b866', Math.min(1, no3 / 300));
  const hex = base.replace(/rgb\((\d+),(\d+),(\d+)\)/, (m, r, g, b) => '#' + [r, g, b].map(v => (+v).toString(16).padStart(2, '0')).join(''));
  const top = Math.min(y + h - 4, wy);
  const gr = ctx.createLinearGradient(0, top, 0, y + h);
  gr.addColorStop(0, lerpC(hex, '#d8f1f4', 0.35)); gr.addColorStop(1, lerpC(hex, '#123a48', 0.45));
  ctx.globalAlpha = 0.7; ctx.fillStyle = gr; ctx.fillRect(x, top, w, y + h - top); ctx.globalAlpha = 1; // 水越しに部屋の奥（床・ソファ）がうっすら見える
  if (S.corpses > 1) { ctx.fillStyle = `rgba(150,140,90,${Math.min(0.5, S.corpses / 60)})`; ctx.fillRect(x, top, w, y + h - top); }
  // 光のゆらめき（コースティクス）
  const lit = Math.min(1, sunPPFD(S) / 900 + (ledActive(S) ? 0.6 : 0));
  if (lit > 0.05) {
    ctx.strokeStyle = `rgba(255,255,255,${0.1 * lit})`; ctx.lineWidth = 1.2;
    for (let i = 0, N = nq(9); i < N; i++) {
      ctx.beginPath(); const yy = y + h - 16 - (i % 3) * 4;
      for (let k = 0; k <= 10; k++) { const xx = x + 10 + i * 48 + k * 4; ctx.lineTo(xx, yy + Math.sin(time * 1.6 + i + k * 0.9) * 2); }
      ctx.stroke();
    }
    for (let i = 0, N = nq(6); i < N; i++) { // 差し込む光の筋
      const sx = x + 40 + i * 70 + Math.sin(time * 0.5 + i) * 10;
      const rg = ctx.createLinearGradient(0, top, 0, y + h); rg.addColorStop(0, `rgba(255,255,255,${0.08 * lit})`); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx + 14, top); ctx.lineTo(sx + 34, y + h); ctx.lineTo(sx + 12, y + h); ctx.fill();
    }
  }
  ctx.drawImage(layer('gravel'), x, y + h - 14, w, 14);
  // 水中を漂う細かい浮遊物
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0, N = nq(26); i < N; i++) { const px = x + 8 + ((i * 61.7 + time * (1.5 + i % 3)) % (w - 16)), py = top + 6 + ((i * 37.3 + Math.sin(time * 0.4 + i) * 8 + time * 1.2) % Math.max(10, y + h - 20 - top)); ctx.fillRect(px, py, 1.1, 1.1); }
}
function tankSurface(x, w, wy, time) {
  for (let i = 0; i < 7; i++) { // 水面の下で流れるきらめき
    const sx = x + ((i * 71 + time * (12 + i * 3)) % (w + 60)) - 30;
    const sg = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.28)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(Math.max(x, sx - 30), wy + 1 + (i % 3), Math.min(60, x + w - Math.max(x, sx - 30)), 2);
  }
  ctx.strokeStyle = 'rgba(235,250,255,.75)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let k = 0; k <= w; k += 8) ctx.lineTo(x + k, wy + Math.sin(time * 2 + k * 0.08) * 0.9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, wy, w, 5);
}
function tankGlass(x, y, w, h) {
  // 縁（上下の黒いフレーム）
  const rim = ctx.createLinearGradient(0, y - 7, 0, y + 2); rim.addColorStop(0, '#41484c'); rim.addColorStop(1, '#14191c');
  ctx.fillStyle = rim; ctx.fillRect(x - 4, y - 7, w + 8, 8);
  ctx.fillStyle = '#14191c'; ctx.fillRect(x - 4, y + h - 2, w + 8, 7);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '600 10px sans-serif'; ctx.fillText(`${tankWidthCm(S)}cm水槽・${S.cap}L`, x + w - 92, y + h + 4);
  ctx.strokeStyle = 'rgba(210,235,240,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.stroke();
  // 映り込み
  ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.beginPath(); ctx.moveTo(x + 8, y + 2); ctx.lineTo(x + 30, y + 2); ctx.lineTo(x + 18, y + h - 3); ctx.lineTo(x + 6, y + h - 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); ctx.moveTo(x + w * 0.62, y + 2); ctx.lineTo(x + w * 0.7, y + 2); ctx.lineTo(x + w * 0.6, y + h - 3); ctx.lineTo(x + w * 0.52, y + h - 3); ctx.fill();
}
function drawHeater(x, y, h = 190) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, h / 190); ctx.translate(-x, -y);
  const tg = ctx.createLinearGradient(x, 0, x + 10, 0); tg.addColorStop(0, 'rgba(230,240,242,.9)'); tg.addColorStop(0.5, 'rgba(255,255,255,.5)'); tg.addColorStop(1, 'rgba(180,195,200,.9)');
  ctx.fillStyle = tg; ctx.fillRect(x, y + 30, 10, 112);
  ctx.fillStyle = '#2d3438'; ctx.fillRect(x - 2, y + 18, 14, 14);
  ctx.fillStyle = S.heaterOn ? '#ff8a3d' : '#5b666b'; ctx.fillRect(x + 3, y + 22, 4, 4);
  ctx.strokeStyle = S.heaterOn ? 'rgba(255,120,40,.9)' : 'rgba(120,130,135,.8)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); for (let i = 0; i < 9; i++) { ctx.moveTo(x + 2, y + 100 + i * 4); ctx.lineTo(x + 8, y + 102 + i * 4); } ctx.stroke();
  if (S.heaterOn) { const hg = ctx.createRadialGradient(x + 5, y + 118, 2, x + 5, y + 118, 26); hg.addColorStop(0, 'rgba(255,140,60,.35)'); hg.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x + 5, y + 118, 26, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawPump(x, y, time = 0) {
  const run = pumpRunning(S);
  // 吸盤（底に3つ）
  ctx.fillStyle = 'rgba(40,40,45,.8)'; [[6, 0], [20, 0], [34, 0]].forEach(([dx]) => { ctx.beginPath(); ctx.ellipse(x + dx, y + 31, 4, 1.6, 0, 0, 7); ctx.fill(); });
  // 本体（黒い樹脂、角丸）
  const pg = ctx.createLinearGradient(x, y, x, y + 30); pg.addColorStop(0, '#3e4c56'); pg.addColorStop(0.5, '#263037'); pg.addColorStop(1, '#141b20');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, 40, 30, 5) : ctx.rect(x, y, 40, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + 0.5, y + 0.5, 39, 29, 5) : ctx.rect(x + 0.5, y + 0.5, 39, 29); ctx.stroke();
  // 正面の吸い込みグリル（縦スリット）と、流量ダイヤル
  ctx.fillStyle = '#0d1115'; for (let i = 0; i < 6; i++) ctx.fillRect(x + 5 + i * 5, y + 9, 2.4, 16);
  ctx.fillStyle = '#5a6a75'; ctx.beginPath(); ctx.arc(x + 35, y + 7, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#c9d2d8'; ctx.fillRect(x + 34.4, y + 4.5, 1.2, 3);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '600 5px sans-serif'; ctx.fillText('300', x + 5, y + 7); // 型番風の小さな文字
  // 吐出口（上面の継手）。ここから黒いホースが立ち上がる
  ctx.fillStyle = '#4b5861'; ctx.fillRect(x + 16, y - 6, 8, 7); ctx.fillStyle = '#2a333a'; ctx.fillRect(x + 15, y - 8, 10, 3);
  if (run) { // 吸い込まれる水：グリルへ向かって細かい粒が集まる
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (let k = 0; k < 10; k++) { const t = ((time * 0.9 + k * 0.1) % 1), ang = -1.2 + (k % 5) * 0.6, r0 = 26 * (1 - t); ctx.beginPath(); ctx.arc(x + 20 + Math.cos(ang - 1.57) * r0 - (k % 2) * 6, y + 17 + Math.sin(ang - 1.57) * r0 * 0.5, 0.8 + t * 0.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = `rgba(120,200,120,${0.6 + 0.4 * Math.sin(time * 6)})`; ctx.beginPath(); ctx.arc(x + 4, y + 4, 1.2, 0, 7); ctx.fill(); // 通電ランプ
  }
}
function bubble(x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.6, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,.6)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

function drawBed(b, time) {
  const B = BEDS[b];
  const y = B.y, h = 48;
  if (b > 0) { // 棚のベッド：右端から戻り管で水槽へ。左端は給水の立ち上がり管（床を這うホースからポンプの水が来る）
    ctx.strokeStyle = '#2b3d48'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(B.x + B.w, y + 20); ctx.lineTo(TANK_RECT.x + 6, y + 20 > 440 ? 430 : y + 20); ctx.stroke();
    ctx.strokeStyle = '#1f2529'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(B.x - 10, 440); ctx.lineTo(TANK_RECT.x + 8, 440); ctx.stroke(); // 床を這う給水ホース（水槽の下からポンプへ）
    ctx.strokeStyle = '#1f2529'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(B.x - 10, 440); ctx.lineTo(B.x - 10, y - 10); ctx.lineTo(B.x + 10, y - 10); ctx.lineTo(B.x + 10, y - 2); ctx.stroke(); ctx.lineCap = 'butt';
    if (pumpRunning(S)) {
      ctx.fillStyle = 'rgba(170,225,245,.85)'; const L1 = 440 - (y - 10), L2 = 20;
      for (let k = 0; k < 6; k++) { let t = (time * 70 + k * 40) % (L1 + L2 + 8); if (t < L1) { ctx.beginPath(); ctx.ellipse(B.x - 10, 440 - t, 1.6, 2.6, 0, 0, 7); ctx.fill(); } else if (t < L1 + L2) { ctx.beginPath(); ctx.ellipse(B.x - 10 + (t - L1), y - 10, 2.6, 1.6, 0, 0, 7); ctx.fill(); } }
      ctx.strokeStyle = 'rgba(200,235,250,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(B.x + 10, y - 2); ctx.quadraticCurveTo(B.x + 12, y, B.x + 15 + Math.sin(time * 9), y + 4); ctx.stroke();
      ctx.fillStyle = 'rgba(190,230,245,.8)'; for (let k = 0; k < 4; k++) { const t = (time * 2 + k * 0.25) % 1; ctx.beginPath(); ctx.arc(B.x + B.w + 4 + t * 18, y + 20 + Math.sin(t * 6) * 1.5, 1.2, 0, 7); ctx.fill(); } // 戻り管へ流れ込む
    }
  }
  if (b >= 2) { ctx.fillStyle = '#8a6a4b'; ctx.fillRect(B.x, y + h, 8, 392 - (y + h)); ctx.fillRect(B.x + B.w - 8, y + h, 8, 392 - (y + h)); } // 窓の前の棚の支柱
  // トレー
  const tg = ctx.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, '#3b4a51'); tg.addColorStop(1, '#1d262b');
  ctx.fillStyle = tg; ctx.fillRect(B.x, y, B.w, h);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(B.x, y + h - 3, B.w, 1);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(B.x, y + h, B.w, 4);
  ctx.drawImage(layer('hydro', B.w), B.x, y - 4, B.w, 24);
  ctx.fillStyle = '#4a5a61'; ctx.fillRect(B.x - 2, y - 5, B.w + 4, 3); // 縁
  if (pumpRunning(S)) { // ベッドの中を流入口から排水口へ流れる水（メインは右→左、棚のベッドは左→右）
    const dir = b > 0 ? 1 : -1, inX = dir < 0 ? B.x + B.w : B.x;          // 注ぎ口のある端
    const fx = u => dir < 0 ? B.x + B.w - u : B.x + u;                       // 注ぎ口からの距離 u → 画面x
    const wl = y + 22, wb = y + h - 4;
    ctx.save(); ctx.beginPath(); ctx.rect(B.x + 2, wl - 3, B.w - 4, wb - wl + 3); ctx.clip();
    const wg = ctx.createLinearGradient(0, wl, 0, wb); wg.addColorStop(0, 'rgba(110,180,205,.42)'); wg.addColorStop(1, 'rgba(60,120,150,.5)');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(B.x, wb);
    for (let k = 0; k <= B.w; k += 10) ctx.lineTo(B.x + k, wl + Math.sin(time * 3 + k * 0.05) * 1.2 + Math.sin(time * 1.3 - k * 0.02) * 0.8);
    ctx.lineTo(B.x + B.w, wb); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = 0; k <= B.w; k += 10) ctx.lineTo(B.x + k, wl + Math.sin(time * 3 + k * 0.05) * 1.2 + Math.sin(time * 1.3 - k * 0.02) * 0.8);
    ctx.stroke();
    for (let i = 0; i < Math.round(B.w / 34); i++) { // 流れの筋（左へ）
      const px = fx((i * 53.7 + time * 34) % (B.w + 20)), py = wl + 4 + (i * 7.3) % (wb - wl - 8);
      const sg = ctx.createLinearGradient(px, 0, px - dir * 22, 0); sg.addColorStop(0, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(Math.min(px, px - dir * 22), py, 22, 1.2);
    }
    ctx.restore();
    // 粒の間を伝う水：右端の注ぎ口まわりは濡れて暗く、粒の表面をきらめきが左へ伝い、下のトレーへしずくが落ちる
    const wet = ctx.createRadialGradient(fx(24), y - 2, 4, fx(24), y - 2, 60); wet.addColorStop(0, 'rgba(50,25,10,.45)'); wet.addColorStop(1, 'rgba(50,25,10,0)');
    ctx.fillStyle = wet; ctx.fillRect(Math.min(inX, fx(90)), y - 4, 90, 24);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < Math.round(B.w / 22); i++) { const px = fx(6 + (i * 37.3 + time * 26) % (B.w - 10)), py = y - 2 + (i % 4) * 4; ctx.fillRect(px, py, 5 + (i % 2) * 3, 1.2); }
    ctx.fillStyle = 'rgba(200,235,250,.8)';
    for (let i = 0; i < Math.round(B.w / 60); i++) { const t = (time * 1.6 + i * 0.41) % 1, px = B.x + 20 + (i * 97.3) % (B.w - 40); ctx.beginPath(); ctx.arc(px, y + 14 + t * (wl - y - 14), 0.9 + t * 0.5, 0, 7); ctx.fill(); } // 下へしみ出すしずく
  }
  for (let k = 0; k < 4; k++) {
    const i = b * 4 + k, p = S.plants[i]; if (!p) continue;
    const cx = B.x + B.w * (k + 0.5) / 4, base = y + 2, g = Math.min(1.4, p.g);
    ctx.fillStyle = 'rgba(40,20,5,.3)'; ctx.beginPath(); ctx.ellipse(cx + 5, base - 1, 6 + g * 16, 2.2, 0, 0, 7); ctx.fill(); // 株の根元の影
    // 根：粒の上に白い根がのぞく
    ctx.strokeStyle = 'rgba(245,240,225,.75)'; ctx.lineWidth = 0.8;
    for (let r = 0; r < 2 + Math.floor(g * 4); r++) { ctx.beginPath(); ctx.moveTo(cx + (r - 2) * 3, base - 2); ctx.quadraticCurveTo(cx + (r - 2) * 6, base + 2, cx + (r - 2) * 8 + Math.sin(r * 3) * 3, base + 7); ctx.stroke(); }
    plantPose(p, i, cx, time);
    ctx.save(); ctx.translate(cx, base); ctx.rotate(PV.lean); ctx.scale(1, 0.84 + 0.16 * PV.perk); ctx.translate(-cx, -base); // 光の方へ傾き、暗いと背が縮む
    const glow = typeof plantGlow === 'function' ? plantGlow(i) : 0; // 収穫できる株にマウスを乗せると外周に沿って光る（トマトは実だけ）
    if (glow && PLANT[p.sp].type !== 'fruit') { ctx.shadowColor = `rgba(170,255,190,${0.9 * glow})`; ctx.shadowBlur = 10 + 6 * glow; }
    if (p.g < 0.12) drawSeedling(cx, base, p, time);
    else ({ lettuce: drawLettuce, tomato: drawTomato, basil: drawBasil, chard: drawChard, cress: drawCress, kangkong: drawKangkong }[p.sp] || drawLettuce)(cx, base, p, time, i);
    ctx.restore(); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
    if (p.g >= 0.12) plantBadge(cx, base, p, time);
  }
}
// ===== 作物の「個体差」と「動き」 =====
// 本物の植物は早送りで見るとよく動く。光が当たると張りが出て葉を立て（膨圧）、暗いと葉を下げてしおれ気味になり（就眠運動）、
// 光の来る方へ体を傾け（屈光性）、伸びている先端は常にゆっくり首を振っている（回旋運動）。株ごとに葉の数・長さ・向きも少しずつ違う。
const PV = { perk: 1, lean: 0, seed: 0, r: i => 0.5, sway: i => 0 };
const plantAnim = {};
function plantPose(p, idx, cx, time) {
  if (p.seed == null) p.seed = Math.floor(Math.random() * 1e6);
  const seed = p.seed;
  PV.seed = seed;
  PV.r = i => { const x = Math.sin(seed * 0.0137 + i * 12.9898) * 43758.5453; return x - Math.floor(x); }; // 株固有の乱数（描くたびに同じ値）
  const sun = sunPPFD(S), led = ledActive(S);
  // 張り（0=しおれ・夜 〜 1=日中ピンと）
  let target = Math.min(1, sun / 350 + (led ? 0.85 : 0));
  if (!S.pumpOk || S.outage) target *= 0.45;                      // 水が回らないとしおれる
  if (p.hp < 50) target *= 0.6 + 0.4 * p.hp / 50;
  // 傾き：窓（左）からの日差しと、頭上のLED（x=550あたり）の強い方へ
  const toSun = -0.13 * Math.min(1, sun / 500), toLed = led ? Math.max(-0.07, Math.min(0.07, (550 - cx) / 2600)) : 0;
  const leanT = (toSun * sun + toLed * 600 * (led ? 1 : 0)) / Math.max(1, sun + (led ? 600 : 0));
  const an = plantAnim[idx] || (plantAnim[idx] = { perk: target, lean: leanT, lt: time });
  const dt = Math.min(0.1, Math.max(0, time - (an.lt || time))); an.lt = time;
  const k = 1 - Math.exp(-dt * (speed > 1 ? 1.2 : 0.35));           // ゆっくり変わる（早送り中は少し速く）
  an.perk += (target - an.perk) * k; an.lean += (leanT - an.lean) * k;
  PV.perk = an.perk; PV.lean = an.lean + Math.sin(time * 0.21 + seed) * 0.012;
  const young = Math.max(0.3, 1.2 - Math.min(1, p.g));              // 若い株ほどよく動く
  const wind = S.eq.circ && !S.outage ? 1 : 0;                      // サーキュレーターの風：細かく速い揺れが加わる（風上＝右から）
  PV.sway = i => Math.sin(time * 0.33 + seed * 0.01 + i * 1.7) * 0.028 * young + Math.sin(time * 0.9 + i * 2.3 + seed) * 0.006
    + wind * (Math.sin(time * 5.5 + i * 1.3 + seed) * 0.02 + Math.sin(time * 2.1 + seed * 0.3) * 0.015 - 0.02);
}
// ===== 水の循環（流れの向きが見えるように） =====
// 水中ポンプ → 立ち上がりのホース → ベッド右端の吐出口 → 粒の間を右から左へ → 左端の排水管 → 水槽へ落ちる
function drawPlumbing(time) {
  const B = BEDS[0], run = pumpRunning(S);
  const T = TANK_RECT, px = T.x + T.w - 40, py = T.y + T.h - 40, rimX = T.x + T.w + 6; // ポンプの上面／水槽の外側
  const path = [[px, py], [px, T.y - 10], [rimX, T.y - 10], [rimX, B.y - 14], [B.x + B.w - 14, B.y - 14], [B.x + B.w - 14, B.y - 4]];
  // ホース（黒いシリコンチューブ）
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#1f2529'; ctx.lineWidth = 6; ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.5; ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x - 1.5, y - 1.5) : ctx.moveTo(x - 1.5, y - 1.5)); ctx.stroke();
  // ホースの留め具（水槽のふちと、ベッドのふち）
  ctx.fillStyle = '#5a6670'; ctx.fillRect(rimX - 5, T.y - 14, 10, 8); ctx.fillRect(B.x + B.w - 19, B.y - 10, 10, 6);
  if (run) { // 中を流れる水：明るい点がポンプからベッドへ向かって進む
    const segs = []; let L = 0;
    for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push([path[i - 1], path[i], d]); L += d; }
    ctx.fillStyle = 'rgba(170,225,245,.85)';
    for (let k = 0; k < 10; k++) {
      let t = ((time * 70 + k * (L / 10)) % L);
      for (const [a, b, d] of segs) { if (t <= d) { const u = t / d, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; ctx.beginPath(); ctx.ellipse(x, y, 2.6, 1.6, Math.atan2(b[1] - a[1], b[0] - a[0]), 0, 7); ctx.fill(); break; } t -= d; }
    }
    // 吐出口：ベッド右端にちょろちょろと落ちる
    const ox = B.x + B.w - 14, oy = B.y - 4;
    ctx.strokeStyle = 'rgba(200,235,250,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox - 4, oy + 2, ox - 7 + Math.sin(time * 9) * 1, oy + 6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 4; i++) { const a = time * 7 + i * 1.7; ctx.beginPath(); ctx.arc(ox - 8 + Math.cos(a) * 5, oy + 5 + Math.abs(Math.sin(a)) * -3, 0.9, 0, 7); ctx.fill(); }
  }
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}
function drawDrain(time) {
  const B = BEDS[0], run = pumpRunning(S);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 排水管（左端のスタンドパイプ）：ベッドから水槽へ水が落ちる
  const dx = B.x + 12, dTop = B.y - 16, dBot = B.y + 52;
  ctx.fillStyle = '#4b555d'; ctx.fillRect(dx - 3, dTop, 6, B.y - 2 - dTop); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(dx - 2, dTop, 1.2, B.y - 2 - dTop); // 粒の上に出ている部分
  ctx.fillStyle = '#5a6670'; ctx.fillRect(dx - 5, dTop - 2, 10, 3);
  ctx.fillStyle = '#4b555d'; ctx.fillRect(dx - 4, B.y + 48, 8, 8); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(dx - 3, B.y + 48, 1.5, 8); // トレーの底から出る口
  if (run) {
    const wy = tankWY, len = wy - dBot;
    ctx.save(); ctx.globalAlpha = 0.75;
    for (let s = -1; s <= 1; s++) { // 落ちる水：3本のゆらぐ筋（真ん中は太く白く）
      ctx.strokeStyle = s ? 'rgba(190,230,245,.8)' : 'rgba(240,252,255,.95)'; ctx.lineWidth = s ? 1.4 : 2.8; ctx.beginPath();
      for (let k = 0; k <= 10; k++) { const t = k / 10, yy = dBot + len * t; ctx.lineTo(dx + s * 2.2 + Math.sin(time * 14 - t * 9 + s) * (0.6 + t * 1.6), yy); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 6; k++) { const t = ((time * 2.2 + k * 0.37) % 1); ctx.beginPath(); ctx.arc(dx + (k % 2 ? 1.5 : -1.5), dBot + len * t, 1 + t * 0.6, 0, 7); ctx.fill(); } // 落ちる水滴
    // 水面の波紋としぶき
    for (let k = 0; k < 3; k++) { const t = ((time * 1.1 + k / 3) % 1); ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(dx, wy + 1, 3 + t * 16, 1 + t * 4, 0, 0, 7); ctx.stroke(); }
    for (let k = 0; k < 5; k++) { const a = time * 9 + k * 1.3; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(dx + Math.cos(a) * 7, wy - 2 - Math.abs(Math.sin(a * 1.3)) * 6, 0.9, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
}
// 横長画面のとき、絵の左右に部屋を描き足す（壁・幅木・床・ローボード）。壁のレイヤーの端を引き伸ばすのではなく同じ配色で塗る
function drawMargins(mx) {
  [[-mx, mx], [W, mx]].forEach(([x0, w0]) => {
    const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4f1ea'); gr.addColorStop(0.6, '#ebe6dd'); gr.addColorStop(1, '#e1dbd0');
    ctx.fillStyle = gr; ctx.fillRect(x0, 0, w0, H);
    ctx.fillStyle = '#d9d3c9'; ctx.fillRect(x0, 0, w0, 3); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(x0, 3, w0, 5);
    ctx.fillStyle = '#f9f7f2'; ctx.fillRect(x0, 312, w0, 10); ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(x0, 310, w0, 2);
    const fg = ctx.createLinearGradient(0, 322, 0, 440); fg.addColorStop(0, '#dcc4a0'); fg.addColorStop(1, '#c8a677');
    ctx.fillStyle = fg; ctx.fillRect(x0, 322, w0, 118);
    let yy = 322; for (const hgt of [6, 7, 8, 9, 11, 13, 15, 18, 21, 24]) { ctx.fillStyle = 'rgba(90,60,30,.18)'; ctx.fillRect(x0, yy, w0, 1); yy += hgt; }
    const sheen = ctx.createLinearGradient(0, 322, 0, 440); sheen.addColorStop(0, 'rgba(255,255,255,.22)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.04)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(x0, 322, w0, 118);
    ctx.fillStyle = '#e3cba4'; ctx.fillRect(x0, 440, w0, 9);
    const tg = ctx.createLinearGradient(0, 449, 0, 480); tg.addColorStop(0, '#cfae7e'); tg.addColorStop(1, '#b8945f');
    ctx.fillStyle = tg; ctx.fillRect(x0, 449, w0, 31);
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(x0, 449, w0, 1.5); ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(x0, 464, w0, 1);
  });
}
// サーキュレーター：ベッドの右端、壁ぎわの棚に置いた小型扇風機。羽根が回り、風の筋がベッドの上を左へ流れる
function drawCirc(time) {
  const cx = 782, cy = 150, run = !S.outage;
  ctx.fillStyle = '#d8d6d0'; ctx.fillRect(cx - 14, cy + 22, 28, 4); ctx.fillStyle = '#b9b6ae'; ctx.fillRect(cx - 2, cy + 14, 4, 9); // 台座
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(cx + 2, cy + 27, 16, 2.5, 0, 0, 7); ctx.fill();
  const bg = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 17); bg.addColorStop(0, '#f6f5f1'); bg.addColorStop(1, '#cfccc4');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, 7); ctx.fill();                                                        // 丸い本体
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.clip();
  ctx.fillStyle = '#2f3438'; ctx.fillRect(cx - 14, cy - 14, 28, 28);
  ctx.save(); ctx.translate(cx, cy); if (run) ctx.rotate(time * 22);
  ctx.fillStyle = 'rgba(200,205,210,.75)'; for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -7, 3.2, 7, 0.35, 0, 7); ctx.fill(); }
  ctx.restore();
  if (run) { ctx.fillStyle = 'rgba(200,205,210,.18)'; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill(); }                      // 回転の残像
  ctx.strokeStyle = 'rgba(230,230,225,.6)'; ctx.lineWidth = 0.8; for (let r = 4; r <= 12; r += 4) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); } // 前面ガード
  ctx.restore();
  ctx.fillStyle = '#4a5055'; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, 7); ctx.fill();
  if (run) { // 風の筋：右から左へ、ベッドの上をなでるように
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const t = ((time * 0.6 + i * 0.143) % 1), x0 = cx - 20 - t * 400, y0 = cy - 6 + i * 4 + Math.sin(t * 6 + i) * 4 + t * 20;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + 14, y0 - 2, x0 + 28, y0 + 1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
// 縦長画面のとき、絵の上に天井、下に床の手前を描き足す
function drawMarginsV(top, bot) {
  if (top > 0) { // 天井：折り上げの面。壁より少し暗い白。下端に廻り縁の影
    const cg = ctx.createLinearGradient(0, -top, 0, 0); cg.addColorStop(0, '#e9e5de'); cg.addColorStop(1, '#f1ede6');
    ctx.fillStyle = cg; ctx.fillRect(-VIEW.mx, -top, W + 2 * VIEW.mx, top);
    ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(-VIEW.mx, -6, W + 2 * VIEW.mx, 6);
    if (top > 40) { ctx.fillStyle = '#f7f4ee'; ctx.fillRect(-VIEW.mx, -top, W + 2 * VIEW.mx, Math.min(14, top * 0.3)); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(-VIEW.mx, -top + Math.min(14, top * 0.3), W + 2 * VIEW.mx, 2); } // 天井の段（折り上げ）
  }
  if (bot > 0) { // 床の手前：ローボードの前板の下から、手前の床（板が大きく見える）
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-VIEW.mx, H, W + 2 * VIEW.mx, 3);
    const fg = ctx.createLinearGradient(0, H, 0, H + bot); fg.addColorStop(0, '#c9a878'); fg.addColorStop(1, '#b8945f');
    ctx.fillStyle = fg; ctx.fillRect(-VIEW.mx, H + 3, W + 2 * VIEW.mx, bot);
    let yy = H + 3; const hs = [26, 30, 34, 40, 46, 54, 62];
    for (let i = 0; yy < H + bot; i++) { const hgt = hs[Math.min(i, hs.length - 1)]; ctx.fillStyle = 'rgba(90,60,30,.2)'; ctx.fillRect(-VIEW.mx, yy, W + 2 * VIEW.mx, 1); const off = (i * 173) % 300; for (let x = -VIEW.mx + off - 300; x < W + VIEW.mx; x += 300) { ctx.fillStyle = 'rgba(90,60,30,.16)'; ctx.fillRect(x, yy, 1, hgt); } yy += hgt; }
    const sh = ctx.createLinearGradient(0, H, 0, H + 40); sh.addColorStop(0, 'rgba(0,0,0,.22)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(-VIEW.mx, H + 3, W + 2 * VIEW.mx, 40); // ローボードの影
  }
}
// 苗：双葉と小さな本葉
function drawSeedling(cx, base, p, time) {
  const k = p.g / 0.12, col = toHex(leafColor(p));
  ctx.strokeStyle = '#8fbf5a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 8 - 8 * k); ctx.stroke();
  ctx.fillStyle = '#a6d16a';
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(cx, base - 8 - 6 * k); ctx.rotate(s * 1.1 + Math.sin(time + s) * 0.03); ctx.beginPath(); ctx.ellipse(0, -5, 3.2, 5, 0, 0, 7); ctx.fill(); ctx.restore(); }
  if (k > 0.5) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, base - 16 - 8 * k, 2.6 * k, 4 * k, 0, 0, 7); ctx.fill(); }
}
// ギザギザのふちの小葉（トマト用）
function leaflet(x, y, len, wid, ang, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const lg = ctx.createLinearGradient(0, 0, 0, -len); lg.addColorStop(0, lerpC(col, '#2c5e22', 0.3)); lg.addColorStop(1, col);
  ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, 0);
  const n = 6;
  for (let i = 1; i <= n; i++) { const t = i / n, w2 = wid * Math.sin(Math.PI * Math.min(1, t * 1.1)); ctx.lineTo(w2 * (i % 2 ? 1 : 0.75), -len * t + (i % 2 ? 0 : -len * 0.03)); }
  for (let i = n; i >= 1; i--) { const t = i / n, w2 = wid * Math.sin(Math.PI * Math.min(1, t * 1.1)); ctx.lineTo(-w2 * (i % 2 ? 1 : 0.75), -len * t - len / n * 0.5); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(235,250,210,.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.9); ctx.stroke();
  ctx.restore();
}

function leafColor(p, age = 1) { // age: 0=いちばん新しい葉 〜 1=いちばん古い葉。鉄不足の黄化は古い葉に残り、鉄が足りている今は新しい葉が緑で出る
  const base = toHex(lerpC(p.hp < 40 ? '#7a8f45' : '#3f9a3a', PV.r(7) < 0.5 ? '#2f8a4e' : '#5aa63a', PV.r(8) * 0.35));
  const y = Math.min(1, p.yellow) * (p.feLow ? 1 : Math.max(0, (age - 0.25) / 0.75));
  return lerpC(base, '#d6cc4f', y);
}
function leafPath(len, wid, ruffle, curl = 0, tipR = 0.3) { // 先が丸い（鈍頭の）葉。curl>0 で先端が内側（-x）へ巻く
  const n = 8, wf = t => wid * Math.pow(Math.min(1, t / 0.22), 0.6) * (1 - Math.pow(Math.max(0, (t - 0.5) / 0.5), 2.4) * (1 - tipR)); // 根元で開き、先は丸く残す
  const xo = t => -curl * len * t * t;
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (let i = 1; i <= n; i++) { const t = i / n, t0 = (i - 0.5) / n; ctx.quadraticCurveTo(xo(t0) + wf(t0) + ruffle * (i % 2 ? 1 : -0.5), -len * t0, xo(t) + wf(t), -len * t); }
  ctx.quadraticCurveTo(xo(1), -len - wid * tipR * 1.1, xo(1) - wf(1), -len);             // 丸い葉先
  for (let i = n; i >= 1; i--) { const t = i / n, t0 = (i - 0.5) / n; ctx.quadraticCurveTo(xo(t0) - wf(t0) - ruffle * (i % 2 ? 1 : -0.5), -len * t0, xo(t - 1 / n) - wf(t - 1 / n), -len * (t - 1 / n)); }
  ctx.closePath();
}
// ロメインレタス：実物の生育に合わせて形を変える
//  幼苗(〜0.3) へら形の小さな葉がロゼット状にほぼ水平に広がる → 生育中(0.3〜0.7) 葉が長く立ち上がり外葉は斜めに開く
//  → 結球期(0.7〜1.1) 内葉が直立して内側へ抱き込み、白菜に似た丸い頭の「砲弾型」の半結球。外葉は濃緑、内葉は淡い黄緑
//  → 過熟(1.1〜) 頭がゆるみ、1.25〜 とう立ち（芯が伸びて開く。このときだけ先がとがる）
function drawLettuce(cx, base, p, time) {
  const g = Math.min(1.4, p.g);
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const head = ss(0.45, 0.85, g), loose = ss(1.1, 1.4, g);                // 結球の度合い／ゆるみ
  const hgt = (9 + 82 * Math.min(1, g) + (g > 1 ? (g - 1) * 12 : 0)) * (0.92 + 0.16 * PV.r(1)), n = 4 + Math.floor(Math.min(1, g) * 9) + (PV.r(2) > 0.6 ? 1 : 0);
  const spread = (1.3 - 0.45 * head + 0.35 * loose) * (1 + 0.3 * (1 - PV.perk)) * (0.92 + 0.16 * PV.r(3)); // 暗い・しおれると葉が開いて下がる                           // 外葉の最大開き（ラジアン）
  const leaves = [];
  for (let i = 0; i < n; i++) { const rel = n === 1 ? 0 : i / (n - 1) * 2 - 1; leaves.push({ i, rel }); }
  leaves.sort((u, v) => Math.abs(v.rel) - Math.abs(u.rel));                 // 外葉から描き、内葉を上に重ねる
  for (const { i, rel } of leaves) {
    const ar = Math.abs(rel), sg = rel < 0 ? -1 : 1;
    const a = sg * Math.pow(ar, 1 + 1.8 * head) * spread + (PV.r(10 + i) - 0.5) * 0.14 + PV.sway(i);
    const outer = ar > 0.6, inner = ar < 0.35, hex = toHex(leafColor(p, ar));
    // 内葉は結球期に内側へ巻く。外葉はロゼット期に外へ反って垂れる
    const curl = inner ? 0.42 * head * (1 - ar) * (1 - loose) : outer ? -0.22 * (1 - head * 0.6) : 0.1 * head;
    const lh = hgt * (outer ? 0.78 + 0.14 * (1 - head) : inner ? 0.98 - 0.08 * ar : 0.9) * (0.9 + 0.2 * PV.r(30 + i)), lw = (6 + 11 * Math.min(1, g)) * (outer ? 1 : inner ? 1.15 : 1.05) * (0.92 + 0.16 * PV.r(50 + i));
    ctx.save(); ctx.translate(cx, base); ctx.rotate(a);
    const lg = ctx.createLinearGradient(0, 0, 0, -lh);
    const pale = inner ? 0.25 + 0.45 * head : 0.15;                           // 結球すると内葉が淡い黄緑に
    lg.addColorStop(0, '#edf5cc'); lg.addColorStop(0.3, lerpC(hex, '#e7efa6', pale)); lg.addColorStop(1, outer ? lerpC(hex, '#1f4f1d', 0.35) : lerpC(hex, '#cfe58a', pale * 0.8));
    ctx.fillStyle = lg; leafPath(lh, lw, 0.8 + g * 0.8, curl, 0.32); ctx.fill();
    ctx.strokeStyle = 'rgba(25,60,20,.35)'; ctx.lineWidth = 0.7; ctx.stroke();
    ctx.save(); leafPath(lh, lw, 0.8 + g * 0.8, curl, 0.32); ctx.clip();
    ctx.strokeStyle = 'rgba(235,250,210,.45)'; ctx.lineWidth = 0.6;          // 側脈（中肋から斜め上へ）
    for (let k = 1; k < 7; k++) { const t = k / 7.5, yy = -lh * t, xo = -curl * lh * t * t; ctx.beginPath(); ctx.moveTo(xo, yy); ctx.quadraticCurveTo(xo + lw * 0.4, yy - lh * 0.04, xo + lw, yy - lh * 0.1); ctx.moveTo(xo, yy); ctx.quadraticCurveTo(xo - lw * 0.4, yy - lh * 0.04, xo - lw, yy - lh * 0.1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 8; k++) { const t = 0.3 + (k * 0.083) % 0.6; ctx.beginPath(); ctx.ellipse(-curl * lh * t * t + ((k * 37) % 10 - 5) * lw / 6, -lh * t, lw * 0.15, lh * 0.03, 0.4, 0, 7); ctx.fill(); } // ちぢれの凹凸
    ctx.restore();
    // 太い白い中肋：根元で太く、先端近くまで続く（ロメインの特徴）
    ctx.strokeStyle = 'rgba(248,255,232,.8)'; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const t0 = k / 4, t1 = (k + 1) / 4 * 0.88; ctx.lineWidth = (1.2 + 1.8 * Math.min(1, g)) * (1 - t0 * 0.7); ctx.beginPath(); ctx.moveTo(-curl * lh * t0 * t0, -lh * t0); ctx.lineTo(-curl * lh * t1 * t1, -lh * t1); ctx.stroke(); }
    if (p.q < 60 && g > 0.6) { ctx.fillStyle = 'rgba(130,80,30,.5)'; ctx.beginPath(); ctx.arc(-curl * lh, -lh * 0.97, 3, 0, 7); ctx.fill(); } // 葉先の傷み（チップバーン）
    ctx.restore();
  }
  if (p.g > 1.25) { // とう立ち：芯が伸びて、先がとがった小さな葉とつぼみ
    const st = (p.g - 1.25) / 0.15, top = base - hgt - 30 * st;
    ctx.strokeStyle = '#8fae45'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, base - hgt * 0.6); ctx.lineTo(cx, top); ctx.stroke();
    ctx.fillStyle = '#9cc050'; for (let k = 0; k < 3; k++) { const y = top + 8 + k * 9, sgn = k % 2 ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx, y); ctx.quadraticCurveTo(cx + sgn * 6, y - 4, cx + sgn * 9, y - 10); ctx.quadraticCurveTo(cx + sgn * 3, y - 2, cx, y + 2); ctx.fill(); }
    ctx.fillStyle = '#e8d44a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx + (i % 2 ? 4 : -4), top + 4 - i * 3, 2.2, 0, 7); ctx.fill(); }
  }
  pestsDots(cx, base - hgt * 0.5, p, 14 + g * 10, hgt * 0.4);
}
function drawTomato(cx, base, p, time) {
  const g = Math.min(1, p.g), hgt = (18 + 170 * g) * (0.9 + 0.2 * PV.r(1));
  if (g > 0.4) { ctx.strokeStyle = '#a8946e'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx + 13, base); ctx.lineTo(cx + 13, base - hgt - 6); ctx.stroke(); } // 支柱
  ctx.strokeStyle = '#4f7d2a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + 8, base - hgt / 2, cx - 2, base - hgt); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,230,150,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 1, base); ctx.quadraticCurveTo(cx + 7, base - hgt / 2, cx - 3, base - hgt); ctx.stroke();
  { // 茎の先端：生長点。まだ開いていない小さな複葉が数枚、たがいに抱き合うように上を向いて密に集まる（新しい葉ほど内側・淡い・縮れている）
    const tipC = toHex(leafColor(p, 0)), ty = base - hgt, sw2 = PV.sway(99) * 2, pale = lerpC(tipC, '#d5ec9a', 0.45);
    ctx.save(); ctx.translate(cx - 2, ty); ctx.rotate(sw2);
    // 開きかけの葉（1段下、斜め上向き、小さい複葉）：左右に1枚ずつ
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.rotate(sd * 1.0); ctx.strokeStyle = '#6f9d40'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(1, -6, 0, -12); ctx.stroke();
      leaflet(0, -11, 6, 2.6, 0, lerpC(tipC, '#c8e48a', 0.25)); leaflet(sd * 1.2, -6, 4.5, 2, sd * 0.9, lerpC(tipC, '#c8e48a', 0.25)); leaflet(-sd * 1.2, -4, 4, 1.8, -sd * 0.9, lerpC(tipC, '#c8e48a', 0.25));
      ctx.restore();
    }
    // 芯：短い茎から、折りたたまれた若葉が3〜4枚、内側へ抱き込む（先が少し内に巻く）
    ctx.strokeStyle = '#7fae48'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, -4); ctx.stroke();
    for (const [ang, len, w] of [[-0.55, 7, 2.2], [0.5, 7.5, 2.2], [-0.18, 9, 2.4], [0.15, 6, 1.8]]) {
      ctx.save(); ctx.translate(0, -3); ctx.rotate(ang);
      const lg = ctx.createLinearGradient(0, 0, 0, -len); lg.addColorStop(0, lerpC(pale, '#2c5e22', 0.35)); lg.addColorStop(1, pale);
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(w, -len * 0.45, w * 0.35, -len * 0.92); ctx.quadraticCurveTo(-ang * 1.5, -len * 1.02, -w * 0.35, -len * 0.92); ctx.quadraticCurveTo(-w, -len * 0.45, 0, 0); ctx.fill(); // 縦にたたまれた葉：細長く、先は内へ
      ctx.strokeStyle = 'rgba(40,80,30,.35)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.9); ctx.stroke(); // 折り目
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(-0.5, -8, 1.6, 2.4, 0, 0, 7); ctx.fill(); // 産毛の光
    ctx.restore();
  }
  const nl = 2 + Math.floor(g * 8);
  for (let i = 0; i < nl; i++) { // 複葉：葉柄に小葉が2対＋先端1枚、ふちはギザギザ
    const hex = toHex(leafColor(p, 1 - i / Math.max(1, nl - 1)));
    const yy = base - (i + 1) * hgt / (nl + 1), s = i % 2 ? 1 : -1, sway = PV.sway(i) * 1.6 + (PV.r(10 + i) - 0.5) * 0.3 + 0.3 * (1 - PV.perk); // 暗いと葉柄が垂れる
    ctx.fillStyle = '#3f6a22'; ctx.beginPath(); ctx.arc(cx + 1, yy, 2.4, 0, 7); ctx.fill(); // 節
    ctx.save(); ctx.translate(cx + 2, yy); ctx.rotate(s * (1.05 + sway) );
    ctx.strokeStyle = '#4a7a2a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1.5, -14, 0, -27); ctx.stroke();
    for (let k = 0; k < 2; k++) for (const side of [-1, 1]) leaflet(side * 1.2, -7 - k * 8, 9 + (1 - k) * 2, 4, side * (0.95 - k * 0.1), hex);
    leaflet(0, -26, 10, 4.2, 0, hex);
    ctx.restore();
  }
  const tomato = (x, y, r, c) => {
    const tg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
    tg.addColorStop(0, lerpC(c, '#ffffff', 0.35)); tg.addColorStop(0.7, c); tg.addColorStop(1, lerpC(c, '#000000', 0.25));
    ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d6b22'; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.moveTo(x, y - r * 0.85); ctx.lineTo(x + Math.cos(a) * r * 0.55, y - r * 0.85 + Math.sin(a) * r * 0.35 + r * 0.25); } ctx.lineWidth = 1.4; ctx.strokeStyle = '#3d6b22'; ctx.stroke();
  };
  if (g >= 1) { // 黄色い花（房になって咲く）
    const nf = Math.max(0, 6 - Math.floor(p.fruits.length / 3));
    for (let i = 0; i < nf; i++) { const fx = cx + (i % 2 ? 14 : -12), fy = base - 50 - i * (hgt - 60) / 6;
      ctx.strokeStyle = '#5d8a33'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx + 2, fy + 6); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = '#f2d23c'; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + time * 0.2; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 2.4, fy + Math.sin(a) * 2.4, 2.2, 0.9, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#d9a020'; ctx.beginPath(); ctx.arc(fx, fy, 1.2, 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = '#5d8a33'; ctx.lineWidth = 0.9; // 実の房の柄
  p.fruits.slice(0, 16).forEach((a, i) => { const fx = cx + (i % 2 ? 10 : -8), fy = base - 30 - i * (hgt - 40) / 16; ctx.beginPath(); ctx.moveTo(cx + 2, fy - 8); ctx.quadraticCurveTo(fx, fy - 9, fx, fy - 3 - a * 4); ctx.stroke(); });
  p.fruits.slice(0, 16).forEach((a, i) => tomato(cx + (i % 2 ? 10 : -8), base - 30 - i * (hgt - 40) / 16, 3 + a * 4, a < 0.7 ? '#7fb046' : lerpC('#7fb046', '#e0a431', (a - 0.7) / 0.3)));
  { const glow = typeof plantGlow === 'function' ? plantGlow(S.plants.indexOf(p)) : 0; ctx.save();
    if (glow) { ctx.shadowColor = `rgba(255,200,60,${glow})`; ctx.shadowBlur = 14 + 8 * glow; ctx.fillStyle = `rgba(255,240,170,${0.8 * glow})`; // 熟した実だけ、まわりに光の幕（2回重ねて濃く）
      for (let pass = 0; pass < 3; pass++) for (let i = 0; i < Math.min(8, p.ripe); i++) { ctx.beginPath(); ctx.arc(cx + (i % 2 ? -10 : 9), base - 40 - i * 14, 10, 0, 7); ctx.fill(); } }
    for (let i = 0; i < Math.min(8, p.ripe); i++) tomato(cx + (i % 2 ? -10 : 9), base - 40 - i * 14, 7, '#d8322a'); ctx.restore(); }
  pestsDots(cx, base - hgt * 0.6, p, 18, hgt * 0.35);
}

function toHex(c) { return c.startsWith('#') ? c : c.replace(/rgb\((\d+),(\d+),(\d+)\)/, (m, r, g2, b) => '#' + [r, g2, b].map(v => (+v).toString(16).padStart(2, '0')).join('')); }
// バジル：つやのある丸い葉が対になって茂る
function drawBasil(cx, base, p, time) {
  const g = Math.min(1.35, p.g), hgt = (10 + 58 * g) * (0.9 + 0.2 * PV.r(1));
  for (const dx of [-7, 0, 7]) {
    ctx.strokeStyle = '#5c8f34'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + dx * 0.4, base); ctx.lineTo(cx + dx, base - hgt); ctx.stroke();
    const nPair = 2 + Math.floor(g * 4);
    for (let k = 0; k < nPair; k++) {
      const t = (k + 1) / (nPair + 0.5), yy = base - hgt * t, xx = cx + dx * t, s = 6 + g * 4 - k * 0.5, col = toHex(leafColor(p, 1 - k / Math.max(1, nPair - 1)));
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(xx, yy); ctx.rotate(side * (0.9 + 0.35 * (1 - PV.perk) + (PV.r(20 + k * 3 + dx) - 0.5) * 0.25) + PV.sway(k + dx) * 1.5);
        const lg = ctx.createLinearGradient(0, 0, 0, -s * 1.6); lg.addColorStop(0, lerpC(col, '#2e6b22', 0.2)); lg.addColorStop(1, lerpC(col, '#9fd26a', 0.25));
        ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, -s * 0.8, s * 0.55, s * 0.85, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.95, s * 0.15, s * 0.35, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = toHex(leafColor(p, 0)); ctx.beginPath(); ctx.ellipse(cx + dx, base - hgt - 3, 4, 5, 0, 0, 7); ctx.fill(); // 先端の新芽はいちばん新しい
  }
  pestsDots(cx, base - hgt * 0.5, p, 14, hgt * 0.4);
}
// スイスチャード：赤や黄色の茎に、しわのある濃い緑の大きな葉
function drawChard(cx, base, p, time, idx) {
  const g = Math.min(1.35, p.g), hgt = (12 + 78 * g) * (0.9 + 0.2 * PV.r(1));
  const stemC = ['#d23a4a', '#e8b630', '#e0742e', '#c2367a'][(idx || 0) % 4];
  const n = 4 + Math.floor(g * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.2 * (1 + 0.3 * (1 - PV.perk)) + (PV.r(10 + i) - 0.5) * 0.16 + PV.sway(i);
    const col = toHex(leafColor(p, Math.abs(i / Math.max(1, n - 1) - 0.5) * 2));
    ctx.save(); ctx.translate(cx, base); ctx.rotate(a); ctx.scale(1, 0.9 + 0.2 * PV.r(30 + i));
    ctx.strokeStyle = stemC; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -hgt * 0.45); ctx.stroke();
    const lg = ctx.createLinearGradient(0, -hgt * 0.4, 0, -hgt); lg.addColorStop(0, lerpC(col, '#1d4a1c', 0.35)); lg.addColorStop(1, lerpC(col, '#2f6a2a', 0.15));
    ctx.fillStyle = lg; ctx.save(); ctx.translate(0, -hgt * 0.38); leafPath(hgt * 0.62, 7 + g * 8, 2 + g * 1.5); ctx.fill(); ctx.restore();
    ctx.strokeStyle = stemC; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -hgt * 0.4); ctx.lineTo(0, -hgt * 0.92); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 0.8; for (let k = 1; k < 5; k++) { const yy = -hgt * (0.45 + k * 0.1); ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(-6 - g * 4, yy - 5); ctx.moveTo(0, yy); ctx.lineTo(6 + g * 4, yy - 5); ctx.stroke(); }
    ctx.restore();
  }
  pestsDots(cx, base - hgt * 0.6, p, 16, hgt * 0.35);
}
// 空芯菜：中空の太い茎がしなって伸び、矢じり形の細長い葉が互い違いに付く
function drawKangkong(cx, base, p, time, idx) {
  const g = Math.min(1.35, p.g), hgt = (10 + 80 * g) * (0.85 + 0.25 * PV.r(1)), n = 3 + Math.floor(g * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / Math.max(1, n - 1) - 0.5) * 0.9 * (1 + 0.4 * (1 - PV.perk)) + (PV.r(10 + i) - 0.5) * 0.2 + PV.sway(i), L = hgt * (0.75 + 0.25 * PV.r(20 + i));
    const col = toHex(leafColor(p, Math.abs(i / Math.max(1, n - 1) - 0.5) * 2));
    ctx.save(); ctx.translate(cx, base); ctx.rotate(a);
    ctx.strokeStyle = lerpC(col, '#c8e6a0', 0.45); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(a * 18, -L * 0.5, a * 30, -L); ctx.stroke();
    for (let k = 1; k <= 3 + Math.floor(g * 2); k++) { const u = k / (4 + g * 2), x = a * 30 * u * u, y = -L * u, d = k % 2 ? 1 : -1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(d * (1.0 - u * 0.4)); ctx.fillStyle = col;
      const ll = 10 + g * 12, lw = 2.5 + g * 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-lw * 1.6, -ll * 0.12); ctx.lineTo(-lw, -ll * 0.3); ctx.quadraticCurveTo(-lw, -ll * 0.7, 0, -ll); ctx.quadraticCurveTo(lw, -ll * 0.7, lw, -ll * 0.3); ctx.lineTo(lw * 1.6, -ll * 0.12); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  pestsDots(cx, base - hgt * 0.6, p, 14, hgt * 0.35);
}
// クレソン：低く広がる、小さな丸い葉の茂み
function drawCress(cx, base, p, time) {
  const g = Math.min(1.35, p.g), hgt = (8 + 34 * g) * (0.8 + 0.2 * PV.perk) * (0.9 + 0.2 * PV.r(1)), wid = (10 + 22 * g) * (0.9 + 0.2 * PV.r(2));
  ctx.strokeStyle = '#4f7f33'; ctx.lineWidth = 1.2;
  for (let s = 0; s < 7; s++) { ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + (s - 3) * wid / 5, base - hgt * 0.5, cx + (s - 3) * wid / 3.5, base - hgt * (0.6 + (s % 3) * 0.15)); ctx.stroke(); }
  const n = 14 + Math.floor(g * 26);
  for (let i = 0; i < n; i++) {
    const t = (i * 0.618) % 1, a = i * 2.39996, r = Math.sqrt(t);
    const xx = cx + Math.cos(a) * wid * r, yy = base - hgt * (0.25 + 0.75 * (1 - Math.abs(Math.cos(a)) * r)) + PV.sway(i) * 25, col = toHex(leafColor(p, r));
    const lg = ctx.createRadialGradient(xx - 1, yy - 1, 0.5, xx, yy, 4.5); lg.addColorStop(0, lerpC(col, '#b8e07e', 0.4)); lg.addColorStop(1, lerpC(col, '#24521f', 0.25));
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(xx, yy, 3.4 + g * 0.8, 0, 7); ctx.fill();
  }
  pestsDots(cx, base - hgt * 0.5, p, wid * 0.7, hgt * 0.4);
}

function speech(x, y, text) {
  ctx.font = '13px ' + getComputedStyle(document.body).fontFamily;
  const w = ctx.measureText(text).width + 16, bx = Math.min(W - w - 6, Math.max(6, x - 10));
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, y - 18, w, 26, 8); else ctx.rect(bx, y - 18, w, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.lineTo(x + 6, y + 8); ctx.lineTo(x - 6, y + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#18302a'; ctx.fillText(text, bx + 8, y);
}

function drawClock(cx, cy, r, hr) {
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(cx + 2, cy + 2, r + 2, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3532'; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, 7); ctx.fill();
  ctx.fillStyle = '#f7f3ea'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); ctx.stroke(); }
  const h12 = hr % 12, ah = (h12 / 12) * Math.PI * 2 - Math.PI / 2, am = ((hr % 1) * Math.PI * 2) - Math.PI / 2;
  ctx.strokeStyle = '#222'; ctx.lineCap = 'round';
  ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ah) * r * 0.5, cy + Math.sin(ah) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(am) * r * 0.75, cy + Math.sin(am) * r * 0.75); ctx.stroke();
  ctx.fillStyle = '#c23b2b'; ctx.beginPath(); ctx.arc(cx, cy, 1.6, 0, 7); ctx.fill();
}

// 台の上の餌袋（つまんで水槽へ）
function drawFeedBag(time) {
  // 餌のスタンドパウチ：マット白地に濃紺のラベルと橙の帯、上はジップと留めクリップ。中身が減ると上がくたっと倒れる
  const { x, y, w, h } = BAG, fill = Math.max(0.12, Math.min(1, S.inv.feed / 200));
  const base = y + h, cx = x + w / 2, slump = (1 - fill) * 14, topY = y + slump, topW = w * (0.78 - (1 - fill) * 0.22);
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx + 5, base + 1, w * 0.56, 4, 0, 0, 7); ctx.fill();
  // 袋の形：底はマチで広く、上は細い
  const bagPath = () => { ctx.beginPath(); ctx.moveTo(cx - topW / 2, topY); ctx.lineTo(cx + topW / 2, topY); ctx.quadraticCurveTo(x + w, y + h * 0.55, x + w - 2, base - 3); ctx.quadraticCurveTo(cx, base + 2, x + 2, base - 3); ctx.quadraticCurveTo(x, y + h * 0.55, cx - topW / 2, topY); ctx.closePath(); };
  const pg = ctx.createLinearGradient(x, 0, x + w, 0); pg.addColorStop(0, '#d9d5cc'); pg.addColorStop(0.35, '#f4f1ea'); pg.addColorStop(0.7, '#ece8df'); pg.addColorStop(1, '#c9c4b8');
  ctx.fillStyle = pg; bagPath(); ctx.fill();
  ctx.save(); bagPath(); ctx.clip();
  // ラベル：濃紺の面に橙の帯、白い魚のシルエット、文字
  const ly = topY + 14, lh = base - 10 - ly;
  ctx.fillStyle = '#1f2f4a'; ctx.fillRect(x - 2, ly, w + 4, lh);
  ctx.fillStyle = '#e8762b'; ctx.fillRect(x - 2, ly, w + 4, 7);
  ctx.fillStyle = '#f3f0e6'; ctx.beginPath(); ctx.ellipse(cx - 3, ly + lh * 0.36, 11, 5.5, -0.1, 0, 7); ctx.fill(); // 魚の体
  ctx.beginPath(); ctx.moveTo(cx + 7, ly + lh * 0.36); ctx.lineTo(cx + 14, ly + lh * 0.36 - 5); ctx.lineTo(cx + 14, ly + lh * 0.36 + 5); ctx.closePath(); ctx.fill(); // 尾
  ctx.fillStyle = '#1f2f4a'; ctx.beginPath(); ctx.arc(cx - 9, ly + lh * 0.36 - 1, 1.1, 0, 7); ctx.fill(); // 目
  ctx.fillStyle = '#f3f0e6'; ctx.font = '700 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('金魚の餌', cx, ly + lh - 5); ctx.textAlign = 'start';
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '6px sans-serif'; ctx.fillText('200g', x + 5, ly + 14);
  // 袋のしわ・光
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 7, topY + 6); ctx.quadraticCurveTo(x + 5, y + h * 0.5, x + 6, base - 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.moveTo(x + w - 7, topY + 6); ctx.quadraticCurveTo(x + w - 4, y + h * 0.5, x + w - 6, base - 6); ctx.stroke();
  ctx.restore();
  // 上のジップと、折り返して留めたクリップ
  ctx.fillStyle = '#b9b4a9'; ctx.fillRect(cx - topW / 2, topY, topW, 3);
  ctx.fillStyle = '#2b2f36'; ctx.fillRect(cx - topW / 2 + 4, topY - 4, topW - 8, 6); ctx.fillStyle = '#5a6068'; ctx.fillRect(cx - topW / 2 + 4, topY - 4, topW - 8, 1.5); // クリップ
  ctx.fillStyle = '#9aa7b0'; ctx.fillRect(x + w - 2, y + h * 0.35, 3, h * 0.55); ctx.fillStyle = '#d7dde0'; ctx.beginPath(); ctx.ellipse(x + w - 0.5, y + h * 0.33, 5.5, 3.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x + w - 0.5, y + h * 0.33, 3.5, 1.8, 0, 0, 7); ctx.fill(); // 計量スプーン
  if ((S.stats.dragFeeds || 0) < 3 && !DRAG.on) { // 最初のうちは使い方の目印
    const k = (Math.sin(time * 3) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,255,${0.6 + 0.3 * k})`; ctx.font = '10px sans-serif'; ctx.fillText('つまんで水槽へ →', x + w + 12 + k * 4, base - 12);
  }
}
function drawDragHand(time) {
  const { x, y, w, h } = TANK_RECT;
  if (DRAG.over) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, w - 6, h - 6); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ここで離すと餌が落ちる', x + w / 2, y + 30); ctx.textAlign = 'start'; }
  const hx = DRAG.x, hy = DRAG.y;
  ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(hx + 3, hy + 14, 12, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.ellipse(hx, hy, 11, 9, -0.3, 0, 7); ctx.fill(); // 手
  ctx.beginPath(); ctx.ellipse(hx - 9, hy + 4, 5, 3.5, 0.6, 0, 7); ctx.fill(); // 親指
  ctx.fillStyle = '#a8702f'; for (let i = 0; i < 4; i++) { ctx.fillRect(hx - 6 + i * 3.5 + Math.sin(time * 6 + i) * 0.6, hy + 6 + (i % 2) * 2, 2.6, 2.2); } // つまんだ餌
}

// 手やりのとき：水面の上で手をひらいて「ぱらっ」と撒く（0.7秒）
function drawScatterHand(fx, time) {
  const a = (time - fx.t0) / 0.7, hx = fx.x, hy = fx.y - a * 6, open = Math.min(1, a * 3);
  ctx.save(); ctx.globalAlpha = a < 0.8 ? 1 : (1 - a) / 0.2;
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(hx + 2, fx.y + 40, 14, 3, 0, 0, 7); ctx.fill();
  ctx.translate(hx, hy); ctx.scale(0.8, 0.8); ctx.rotate(-0.5 + open * 0.9);               // 手首を返す
  ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, 7); ctx.fill(); // 手のひら
  ctx.strokeStyle = '#f1c9a5'; ctx.lineCap = 'round'; ctx.lineWidth = 4.2;
  for (let i = 0; i < 4; i++) { const ang = -1.1 + i * 0.42 + open * (i - 1.5) * 0.18; ctx.beginPath(); ctx.moveTo(4, -2 + i * 2.2); ctx.lineTo(4 + Math.cos(ang) * 12 * (0.7 + 0.3 * open), -2 + i * 2.2 + Math.sin(ang) * 12); ctx.stroke(); } // 指がひらく
  ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(-11, 9); ctx.stroke();                     // 親指
  ctx.restore();
}
// 株をタップしてアブラムシを取ったときの手と、はじかれて落ちる虫
function drawFlicks(time) {
  for (let i = flicks.length - 1; i >= 0; i--) {
    const fl = flicks[i], age = time - fl.t0; if (age > 0.45) { flicks.splice(i, 1); continue; }
    const k = age / 0.45, hx = fl.x + 14 - Math.sin(k * Math.PI) * 10, hy = fl.y + 18 - Math.sin(k * Math.PI) * 14;
    ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(hx, hy); ctx.rotate(-0.6 + k * 0.5);
    ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 7, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f1c9a5'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-11, -16); ctx.moveTo(2, -6); ctx.lineTo(-3, -18); ctx.stroke(); // つまむ指
    ctx.restore();
  }
  for (let i = bugFall.length - 1; i >= 0; i--) {
    const b = bugFall[i]; b.life -= 1 / 45; b.vy += 3; b.x += b.vx / 60; b.y += b.vy / 60;
    if (b.life <= 0) { bugFall.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(200,220,80,${b.life})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, 2.2, 1.5, b.vx * 0.05, 0, 7); ctx.fill();
  }
}

// ガラスを叩いた所から広がる輪
function drawKnocks(time) {
  for (let i = knocks.length - 1; i >= 0; i--) {
    const k = knocks[i], age = time - k.t0; if (age > 0.7) { knocks.splice(i, 1); continue; }
    for (let j = 0; j < 3; j++) { const ph = Math.max(0, age - j * 0.09) / 0.6; if (ph <= 0 || ph > 1) continue; ctx.strokeStyle = `rgba(255,255,255,${(1 - ph) * 0.7})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(k.x, k.y, 4 + ph * 34, 3 + ph * 26, 0, 0, 7); ctx.stroke(); }
    if (age < 0.12) { ctx.fillStyle = `rgba(255,255,255,${0.25 * (1 - age / 0.12)})`; ctx.fillRect(TANK_RECT.x, TANK_RECT.y, TANK_RECT.w, TANK_RECT.h); } // ガラスがかすかに光る
  }
}

// 葉面散布の霧
function drawSpray(time) {
  const nb = Math.min(BEDS.length, Math.ceil(S.slots / 4));
  for (let i = 0; i < S.plants.length; i++) {
    const p = S.plants[i]; if (!p) continue;
    const B = BEDS[Math.floor(i / 4)]; if (!B) continue; const cx = B.x + B.w * ((i % 4) + 0.5) / 4, base = B.y + 2, hgt = 30 + 60 * Math.min(1, p.g);
    for (let k = 0; k < 10; k++) { const ph = ((time * 0.9 + k * 0.1 + i * 0.3) % 1); ctx.fillStyle = `rgba(230,240,255,${(1 - ph) * 0.55})`; ctx.beginPath(); ctx.arc(cx - 26 + ph * 52 + Math.sin(k * 7) * 8, base - hgt * 0.5 + Math.cos(k * 5) * hgt * 0.4 - ph * 6, 1.2 + ph * 2.5, 0, 7); ctx.fill(); }
  }
}

// 共通のバッジ：赤「！」＝すぐ手当て、橙「！」＝気にかけて、緑「✓」＝収穫どき
const BADGES = []; // このフレームに描いたバッジ（タップで説明を出すため）
function badge(bx, by, kind, time, glyph, info) {
  if (info) BADGES.push({ x: bx, y: by, kind, info });
  const pulse = kind === 'bad' ? 1 + Math.sin(time * 4) * 0.08 : 1;
  ctx.save(); ctx.translate(bx, by); ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(1, 1.5, 8, 0, 7); ctx.fill();
  ctx.fillStyle = kind === 'bad' ? '#c23b2b' : kind === 'warn' ? '#d08a10' : '#2d8a4e'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  if (glyph === '!') { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-1.4, -5, 2.8, 6.4, 1.4) : ctx.rect(-1.4, -5, 2.8, 6.4); ctx.fill(); ctx.beginPath(); ctx.arc(0, 3.6, 1.5, 0, 7); ctx.fill(); }
  else { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-3.8, 0.2); ctx.lineTo(-1, 3); ctx.lineTo(4, -3); ctx.stroke(); }
  ctx.restore();
}
// 株ごとの状態を見て、いちばん大事なバッジを1つ出す
function plantBadge(cx, base, p, time) {
  const P = PLANT[p.sp], g = Math.min(1.4, p.g);
  const hgt = P.type === 'fruit' ? 20 + 175 * Math.min(1, p.g) : 20 + 85 * g;
  let kind = null, glyph = '!', why = '', fix = [];
  const i = S.plants.indexOf(p), Tc = cropT(S);
  const harvestItem = { a: 'harvest', i, label: P.type === 'fruit' ? '熟した実を収穫' : '収穫して出荷', cls: 'primary' };
  if (!pumpRunning(S)) { kind = 'bad'; why = '水が来ていません。ポンプが止まっていて根が乾き、しおれています。'; fix = [S.pumpOk ? { a: 'goequip', label: '設備を見る' } : { a: 'goshop', label: 'ポンプを買い直す', cls: 'primary' }]; }
  else if (p.pest > 0.5) { kind = 'bad'; why = `アブラムシの大発生（${Math.round(p.pest * 100)}%）。汁を吸われて生育が止まり、放っておくと隣の株にも移ります。`; fix = [{ a: 'pick', label: '手で取る（株をタップでも）', cls: 'primary' }, S.inv.spray > 0 ? null : { a: 'goshop', label: '防虫ネット・天敵をショップで' }]; }
  else if (Tc > P.tMax) { kind = 'bad'; why = `暑すぎます（作物が感じる温度 ${Tc.toFixed(1)}℃、${P.short}の上限${P.tMax}℃）。傷んで弱っていきます。`; fix = [{ a: 'goequip', label: '冷却ファン・遮光を見る' }]; }
  else if (Tc < P.tMin) { kind = 'bad'; why = `寒すぎます（作物が感じる温度 ${Tc.toFixed(1)}℃、${P.short}の下限${P.tMin}℃）。生育が止まり、傷みます。`; fix = [{ a: 'goequip', label: 'ヒーターの設定を見る' }]; }
  else if (p.hp < 50) { kind = 'bad'; why = `かなり弱っています（元気${Math.round(p.hp)}）。原因は${plantCauseText(p)}。`; fix = [{ a: 'uproot', i, label: '抜いて植え直す' }]; }
  else if (p.pest > 0.12) { kind = 'warn'; why = `アブラムシが付いています（${Math.round(p.pest * 100)}%）。少ないうちに取れば広がりません。`; fix = [{ a: 'pick', label: '手で取る（株をタップでも）', cls: 'primary' }]; }
  else if (p.yellow > 0.35) { kind = 'warn'; why = '葉が黄色くなっています。鉄が足りないと新しい葉から黄色くなります（クロロシス）。水に鉄を入れても古い葉は戻りにくく、葉面散布なら数日で戻ります。'; fix = [S.inv.spray > 0 ? { a: 'spray', label: '葉に鉄をスプレー（応急）', cls: 'primary' } : null, S.inv.fe >= 0.4 ? { a: 'iron', label: '鉄キレートを入れる' } : { a: 'goshop', label: '鉄キレートをショップで' }, { a: 'tip', id: 'regreen', label: '黄色い葉は戻る？' }]; }
  else if (P.bolt && p.g > 1.25) { kind = 'warn'; why = 'とう立ちしています。芯が伸びて花が咲く準備に入り、葉が固く苦くなります。早めに収穫を。'; fix = [harvestItem]; }
  else if (P.bolt && Tc > P.bolt && p.g > 0.5) { kind = 'warn'; why = `暑さでチップバーン（葉先の枯れ）が出やすい温度です（${Tc.toFixed(1)}℃、${P.short}は${P.bolt}℃から）。品質が下がります。`; fix = [S.eq.circ ? null : { a: 'goshop', label: 'サーキュレーター（風で半減）' }, { a: 'goequip', label: '温度の設定を見る' }]; }
  else if (P.type === 'fruit' && p.ripe > 0 && (p.ripeAge || 0) > 24 * 5) { kind = 'warn'; why = '熟した実が付いたまま日が経っています。落ちて腐る前に収穫を。'; fix = [harvestItem]; }
  else if (p.hp < 70) { kind = 'warn'; why = `少し弱っています（元気${Math.round(p.hp)}）。原因は${plantCauseText(p)}。`; }
  else if ((P.type === 'fruit' && p.ripe > 0) || (P.type === 'cut' && p.g >= 1.1) || (P.type === 'head' && p.g >= 1)) { kind = 'ok'; glyph = 'v'; why = `収穫どきです（今売ると 約¥${salePrice(S, p)}）。`; fix = [harvestItem]; }
  if (!kind) return;
  badge(cx + 14, base - hgt - 10, kind, time, glyph, { title: `${P.name}：${kind === 'ok' ? '収穫どき' : kind === 'bad' ? '要対処' : '注意'}`, why, items: fix });
}

function plantCauseText(p) { // 弱った原因のうち大きいもの
  const c = p.cause || {}, names = { dry: '水切れ（停電や故障でポンプが止まり、根が乾いた）', hot: '暑さ', cold: '寒さ', light24: '暗い時間が無い（LEDつけっぱなし）', pest: 'アブラムシ', n: '肥料不足', fe: '鉄不足', ph: 'pHの偏り', light: '光不足' };
  const top = Object.entries(c).filter(([k]) => names[k]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => names[k]);
  return top.length ? top.join('と') : '不明';
}
// ローボードの上の観葉植物（モンステラ・白い鉢）：VGA流、平らな形に切れ込みと揺れで本物らしさを出す
function drawMonstera(cx, base, time) {
  // 鉢（白のテーパー鉢、受け皿つき）
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(cx + 3, base + 1, 20, 3, 0, 0, 7); ctx.fill();
  const pg = ctx.createLinearGradient(cx - 17, 0, cx + 17, 0); pg.addColorStop(0, '#f3f1ec'); pg.addColorStop(0.45, '#ffffff'); pg.addColorStop(1, '#d9d5cd');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.moveTo(cx - 17, base - 34); ctx.lineTo(cx + 17, base - 34); ctx.lineTo(cx + 13, base); ctx.lineTo(cx - 13, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4e0d8'; ctx.fillRect(cx - 18, base - 36, 36, 3);
  ctx.fillStyle = '#3b2a1c'; ctx.beginPath(); ctx.ellipse(cx, base - 34, 15, 2.5, 0, 0, 7); ctx.fill(); // 土
  // 茎と葉
  const leaves = [[-0.9, 44, 1.0, -0.2], [0.75, 52, 1.15, 0.25], [-0.35, 66, 0.9, -0.05], [0.25, 74, 1.0, 0.12], [-0.6, 30, 0.7, -0.35]];
  leaves.forEach(([dx, h, sc, rot], i) => {
    const sw = Math.sin(time * 0.9 + i * 1.3) * 0.03;
    const tipx = cx + dx * 36, tipy = base - 34 - h;
    ctx.strokeStyle = '#4f7a3c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + dx * 4, base - 34); ctx.quadraticCurveTo(cx + dx * 20, base - 40 - h * 0.5, tipx, tipy + 6); ctx.stroke();
    ctx.save(); ctx.translate(tipx, tipy); ctx.rotate(rot + sw); ctx.scale(sc, sc);
    const col = i % 2 ? '#2f6b3a' : '#3a7d44';
    ctx.fillStyle = col; ctx.beginPath(); // ハート形の葉
    ctx.moveTo(0, 14); ctx.bezierCurveTo(-30, 8, -30, -22, -6, -16); ctx.bezierCurveTo(-3, -22, 3, -22, 6, -16); ctx.bezierCurveTo(30, -22, 30, 8, 0, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 12); ctx.stroke(); // 主脈
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';   // 切れ込み（本体を抜く）
    [[-1, -8], [-1, 0], [1, -6], [1, 2]].forEach(([s, y]) => { ctx.beginPath(); ctx.moveTo(s * 26, y); ctx.lineTo(s * 8, y + 2.5); ctx.lineTo(s * 26, y + 6); ctx.closePath(); ctx.fill(); });
    ctx.restore();
    ctx.save(); ctx.translate(tipx, tipy); ctx.rotate(rot + sw); ctx.scale(sc, sc); // 葉の照り
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(-8, -8, 9, 3.5, -0.6, 0, 7); ctx.fill(); ctx.restore();
  });
}
// ガラスの花瓶（一輪挿し）
function drawVase(cx, base) {
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(cx + 2, base + 1, 8, 2, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,215,220,.55)'; ctx.beginPath(); ctx.moveTo(cx - 4, base - 30); ctx.lineTo(cx + 4, base - 30); ctx.lineTo(cx + 8, base - 10); ctx.lineTo(cx + 6, base); ctx.lineTo(cx - 6, base); ctx.lineTo(cx - 8, base - 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(150,190,200,.5)'; ctx.fillRect(cx - 6, base - 12, 12, 11); // 水
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(cx - 5, base - 26, 1.5, 22);
  ctx.strokeStyle = '#6f8f3c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx + 1, base - 2); ctx.quadraticCurveTo(cx - 2, base - 30, cx + 4, base - 50); ctx.stroke(); // 枝
  ctx.fillStyle = '#7f9c4a'; [[cx + 2, base - 36, -0.6], [cx + 5, base - 44, 0.5], [cx - 1, base - 26, -1.1]].forEach(([x, y, r]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.4, 0, 0, 7); ctx.fill(); ctx.restore(); });
}

// ===== 流木（3本）：先細りの幹に枝・節・木目・白っぽく洗われた稜線。上面にウィローモス =====
function woodBranch(g, pts, w0, w1, dark, base, light) {
  // pts: 折れ線 [[x,y],...]。根元 w0 → 先端 w1 に細くなる。影→地→ハイライトの3層で丸みを出す
  const n = pts.length - 1;
  const seg = (ox, oy, wid, col) => { g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; g.lineWidth = Math.max(0.8, wid(t0)); g.beginPath(); g.moveTo(pts[i][0] + ox, pts[i][1] + oy); g.lineTo(pts[i + 1][0] + ox, pts[i + 1][1] + oy); g.stroke(); } };
  seg(1.5, 2, t => w0 + (w1 - w0) * t, dark);                                 // 影（右下）
  seg(0, 0, t => (w0 + (w1 - w0) * t) * 0.92, base);                        // 地
  seg(-0.6, -(w0 * 0.22), t => (w0 + (w1 - w0) * t) * 0.3, light);          // 洗われた稜線（左上）
  // 木目：長さ方向の細い筋
  g.strokeStyle = 'rgba(40,24,12,.35)'; g.lineWidth = 0.7;
  for (let k = -1; k <= 1; k++) { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, wd = (w0 + (w1 - w0) * t); g.lineTo(pts[i][0] + k * wd * 0.22, pts[i][1] + k * wd * 0.2 + Math.sin(i * 2.1 + k) * 0.5); } g.stroke(); }
}
function woodKnot(g, x, y, r) {
  g.fillStyle = '#2e1b0e'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.3, 0, 7); g.fill();
  g.strokeStyle = 'rgba(150,110,70,.5)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 1.05, 0.3, 0, 7); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.1, r * 0.45, r * 0.3, 0.3, 0, 7); g.fill();
}
function drawDriftwood(x, y, w, h, time, n) {
  const kx = w / 440; // 120cm水槽を基準に、狭い水槽では流木も小さく（配置は同じ）
  ctx.save(); ctx.translate(x, y + h); ctx.scale(kx, kx); ctx.translate(-x, -(y + h));
  const lim = (n || 3) >= 3 ? 440 : n === 2 ? 320 : 220; // 1本目＝寝た幹、2本目＝細い枝、3本目＝切り株
  ctx.beginPath(); ctx.rect(x - 20, y + h - 260, lim + 20, 280); ctx.clip();
  drawDriftwoodAt(x, y + h - 190, 440, 190, time);
  ctx.restore();
}
function drawDriftwoodAt(x, y, w, h, time) {
  const gnd = y + h - 14;
  const L = layer('wood' + w, w);
  ctx.drawImage(L, x, y, w, h);
  // バリスネリア（奥）：細長いリボン状の葉が根元から束になって伸び、水流でゆるやかになびく
  vallis(x + 36, gnd + 2, 7, 96, time, 0);
  vallis(x + w - 112, gnd + 2, 5, 70, time, 3);
  // アヌビアス・ナナ：流木Aの股に活着。濃い緑の厚い楕円の葉、はっきりした主脈
  anubias(x + 134, gnd - 24, time);
  // ウィローモス：幹の上面に房になって付き、細い枝分かれした糸状の葉が水流で小さくゆれる
  const tufts = [[x + 72, gnd - 24, 44, 0], [x + 108, gnd - 27, 24, 0.2], [x + 160, gnd - 27, 26, -0.1], [x + 196, gnd - 42, 14, -0.3], [x + 268, gnd - 24, 22, -0.3], [x + 300, gnd - 50, 12, -0.5], [x + 350, gnd - 42, 16, 0]];
  tufts.forEach(([tx, ty, tw, tilt], j) => {
    const nS = Math.round(tw / 2.2);
    for (let i = 0; i < nS; i++) {
      const u = i / Math.max(1, nS - 1), bx = tx + (u - 0.5) * tw, ang = tilt + (u - 0.5) * 1.6 + Math.sin(time * 1.2 + i * 0.9 + j) * 0.08;
      const len = 5 + ((i * 7) % 6) + Math.sin(u * Math.PI) * 3;
      ctx.strokeStyle = i % 3 ? '#3b7a33' : '#56973f'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(bx, ty + 1);
      const ex = bx + Math.sin(ang) * len, ey = ty + 1 - Math.cos(ang) * len; ctx.quadraticCurveTo(bx + Math.sin(ang) * len * 0.5 + 1.5, ty - len * 0.5, ex, ey); ctx.stroke();
      ctx.fillStyle = i % 2 ? '#4a8a3a' : '#2f6428';
      for (let k = 1; k <= 3; k++) { const t = k / 3.5, px = bx + (ex - bx) * t, py = ty + 1 + (ey - ty - 1) * t, side = k % 2 ? 1 : -1; ctx.beginPath(); ctx.ellipse(px + side * 1.3, py, 1.5, 0.7, ang + side * 0.9, 0, 7); ctx.fill(); } // 細かい葉
    }
  });
}
function vallis(bx, by, n, maxH, time, ph) {
  for (let i = 0; i < n; i++) {
    const hgt = maxH * (0.6 + 0.4 * ((i * 0.618) % 1)), lean = (i / (n - 1) - 0.5) * 0.5, wv = Math.sin(time * 0.9 + i * 0.8 + ph);
    const g = ctx.createLinearGradient(0, by, 0, by - hgt); g.addColorStop(0, '#2f6b2a'); g.addColorStop(1, '#8cc45a');
    ctx.strokeStyle = g; ctx.lineWidth = 2.2 - (i % 2) * 0.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + (i - n / 2) * 2, by);
    for (let k = 1; k <= 6; k++) { const t = k / 6; ctx.lineTo(bx + (i - n / 2) * 2 + lean * hgt * t * t + Math.sin(t * 3 + wv) * t * t * 10 + wv * t * 4, by - hgt * t); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(bx + (i - n / 2) * 2 - 0.5, by - 4);
    for (let k = 1; k <= 6; k++) { const t = k / 6; ctx.lineTo(bx + (i - n / 2) * 2 - 0.5 + lean * hgt * t * t + Math.sin(t * 3 + wv) * t * t * 10 + wv * t * 4, by - hgt * t); }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
function anubias(bx, by, time) {
  const leaves = [[-0.9, 22, 1], [-0.35, 28, 1.1], [0.3, 26, 1.05], [0.95, 20, 0.9], [-0.1, 16, 0.7]];
  leaves.forEach(([ang, len, sc], i) => {
    const a = ang + Math.sin(time * 0.7 + i) * 0.03;
    ctx.strokeStyle = '#2b5a26'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(a) * len * 0.55, by - Math.cos(a) * len * 0.55); ctx.stroke(); // 葉柄
    ctx.save(); ctx.translate(bx + Math.sin(a) * len * 0.55, by - Math.cos(a) * len * 0.55); ctx.rotate(a); ctx.scale(sc, sc);
    const g = ctx.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, '#1f4f1e'); g.addColorStop(0.5, '#2e6e2a'); g.addColorStop(1, '#1b4419');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -10, 6.5, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(190,220,160,.45)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -19); ctx.stroke();
    for (let k = 1; k < 4; k++) { ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -4 - k * 4); ctx.lineTo(5, -7 - k * 4); ctx.moveTo(0, -4 - k * 4); ctx.lineTo(-5, -7 - k * 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(-2.5, -12, 2, 5, 0.2, 0, 7); ctx.fill(); // 厚い葉の照り
    ctx.restore();
  });
  ctx.fillStyle = '#3d5a2a'; ctx.beginPath(); ctx.ellipse(bx, by, 5, 2.5, 0, 0, 7); ctx.fill(); // 根茎
}
// 流木の形はレイヤーに1回だけ描く（水槽幅ごと）
const _mk = mkLayer;
(function () {
  const orig = layer;
  layer = function (name, w) {
    if (!name.startsWith('wood')) return orig(name, w);
    const key = name; if (LAYERS[key]) return LAYERS[key];
    const h = 190, gnd = h - 14;
    const c = mkLayer(w, h, g => {
      const dark = '#31200f', base = '#5c3f25', light = '#9b7a52';
      // 影（砂利の上）
      g.fillStyle = 'rgba(0,0,0,.22)'; [[100, 60], [280, 34], [350, 16]].forEach(([cx, r]) => { g.beginPath(); g.ellipse(cx, gnd + 3, r, 4, 0, 0, 7); g.fill(); });
      // A: 横たわる太い幹。左が根元（太い）、右へ細く反りながら伸び、途中から上へ2本の枝
      woodBranch(g, [[40, gnd - 10], [75, gnd - 16], [110, gnd - 20], [145, gnd - 18], [175, gnd - 24], [200, gnd - 34]], 16, 5, dark, base, light);
      woodBranch(g, [[118, gnd - 20], [124, gnd - 36], [128, gnd - 52], [136, gnd - 66]], 7, 2.5, dark, base, light);
      woodBranch(g, [[128, gnd - 52], [118, gnd - 60], [112, gnd - 70]], 3, 1.2, dark, base, light);
      woodBranch(g, [[150, gnd - 18], [156, gnd - 30], [166, gnd - 40]], 5, 2, dark, base, light);
      woodBranch(g, [[46, gnd - 10], [36, gnd - 4], [30, gnd + 2]], 7, 3, dark, base, light);   // 根の切り株
      woodKnot(g, 92, gnd - 15, 3.2); woodKnot(g, 160, gnd - 21, 2.4);
      // B: 細い枝流木。右へ倒れ、先が上に跳ねる
      woodBranch(g, [[236, gnd - 4], [256, gnd - 14], [278, gnd - 22], [296, gnd - 36], [304, gnd - 54]], 9, 2.5, dark, base, light);
      woodBranch(g, [[272, gnd - 20], [284, gnd - 18], [300, gnd - 22]], 3.5, 1.4, dark, base, light);
      woodBranch(g, [[250, gnd - 12], [248, gnd - 24], [252, gnd - 32]], 3, 1.2, dark, base, light);
      woodKnot(g, 262, gnd - 17, 2);
      // C: 立った切り株。上面は白っぽく割れている
      woodBranch(g, [[348, gnd - 2], [346, gnd - 20], [350, gnd - 40]], 13, 10, dark, base, light);
      g.fillStyle = '#8b6d48'; g.beginPath(); g.ellipse(350, gnd - 40, 5.2, 2.6, 0.1, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,24,12,.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(346, gnd - 41); g.lineTo(354, gnd - 39); g.moveTo(348, gnd - 42); g.lineTo(352, gnd - 38); g.stroke();
      g.fillStyle = '#9b7a52'; g.beginPath(); g.ellipse(344, gnd - 30, 1.6, 4, 0.2, 0, 7); g.fill(); // 皮がはがれた白い部分
      // 全体に、水の中で見える緑がかった沈着
      g.fillStyle = 'rgba(60,90,50,.12)'; g.fillRect(0, gnd - 70, w, 70);
    });
    LAYERS[key] = c; return c;
  };
})();
