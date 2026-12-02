// ===== 火星版：舞台をハビタットの農業区画に置き換える層。計算（sim）はそのまま、環境値と絵だけを差し替える =====
const MARS = true;
// --- 環境：火星の太陽光は地球の43%、外は-60℃前後、室内は空調で21℃前後。天気は「晴れ／薄い塵／砂嵐（光が落ち、電力も落ちる）」 ---
{ const _sun = sunPPFD, _out = outdoorT, _room = roomT;
  sunPPFD = S => _sun(S) * 0.43;
  outdoorT = S => -63 + 30 * Math.max(0, Math.sin((hourOf(S) - 6) / 24 * Math.PI * 2)) * 0.5 + (S.weather === 'typhoon' ? 8 : 0);
  roomT = S => 21 + Math.sin(S.t / 24 * Math.PI * 2) * 0.6 - (S.outage ? 4 : 0);
}
// --- 壁：インターステラー／オデッセイ系の内装。白のハードパネルとチャコールの構造材、角は面取り、継ぎ目は深い溝、床はダークグレー ---
{ const _layer = layer;
  layer = function (name, w) {
    if (name === 'wall') { const key = 'marswall2'; if (LAYERS[key]) return LAYERS[key];
      const c = mkLayer(W, H, g => {
        g.fillStyle = '#e9eaea'; g.fillRect(0, 0, W, 322);
        // 大きな白パネル（縦長の長方形、角の面取り）と深い溝
        g.fillStyle = '#1e2124'; g.fillRect(0, 20, W, 280);
        for (let x = 150; x < W; x += 300) { const dg = g.createRadialGradient(x, 24, 4, x, 24, 120); dg.addColorStop(0, 'rgba(255,250,235,.28)'); dg.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = dg; g.fillRect(x - 120, 20, 240, 160); } // ダウンライトの光だまり（白パネルの上に重なる前に描くので淡い）
        for (let x = -60; x < W + 60; x += 300) { for (const [y, hh] of [[26, 150], [182, 112]]) { g.fillStyle = '#eef0f0'; g.fillRect(x + 2, y, 294, hh); g.fillStyle = '#ffffff'; g.fillRect(x + 2, y, 294, 2); g.fillStyle = '#d6d9da'; g.fillRect(x + 2, y + hh - 6, 294, 6); } }
        g.fillStyle = '#1e2124'; g.fillRect(0, 0, W, 20); g.fillStyle = '#2c3034'; g.fillRect(0, 20, W, 3); // 天井の構造材
        g.fillStyle = '#2c3034'; g.fillRect(0, 300, W, 22); g.fillStyle = '#1a1d20'; g.fillRect(0, 300, W, 2); // 腰の黒い帯（ダクト）
        for (let x = 30; x < W; x += 90) { g.fillStyle = '#44494e'; g.fillRect(x, 306, 30, 10); g.fillStyle = '#9be0ff'; g.fillRect(x + 4, 309, 4, 4); }
        const fg = g.createLinearGradient(0, 322, 0, 440); fg.addColorStop(0, '#3a3e42'); fg.addColorStop(1, '#25282b'); g.fillStyle = fg; g.fillRect(0, 322, W, 118); // 床
        g.fillStyle = 'rgba(255,255,255,.04)'; for (let y = 330; y < 440; y += 14) g.fillRect(0, y, W, 1);
        g.fillStyle = '#e4b24a'; g.fillRect(0, 322, W, 2); g.fillStyle = '#111'; g.fillRect(0, 324, W, 1);
        g.fillStyle = '#44494e'; g.fillRect(0, 372, W, 10); g.fillStyle = '#1e2124'; g.fillRect(0, 372, W, 2); // 床の段差（1本）
        // --- 作り込み：壁の設備。窓の右の細い壁（x 338〜424）に縦に積み、ECLSSラックは右端の壁（x 690〜790）に ---
        // ホワイトボード：ソルの計画、ポラロイド（地球の青）
        g.fillStyle = '#f4f4f1'; g.fillRect(338, 150, 86, 62); g.strokeStyle = '#8a8f94'; g.lineWidth = 1.5; g.strokeRect(338, 150, 86, 62); g.fillStyle = '#1e2124'; g.font = '700 6px sans-serif'; g.fillText('SOL PLAN', 343, 160);
        g.strokeStyle = '#2b5f9e'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(343, 168 + i * 10); g.lineTo(343 + 30 + (i * 23) % 36, 168 + i * 10); g.stroke(); } g.strokeStyle = '#c23b2b'; g.beginPath(); g.moveTo(400, 170); g.lineTo(408, 178); g.moveTo(408, 170); g.lineTo(400, 178); g.stroke(); g.fillStyle = '#c23b2b'; g.fillRect(343, 204, 30, 3);
        g.fillStyle = '#f6f6f3'; g.fillRect(396, 186, 24, 28); g.fillStyle = '#2b5f9e'; g.fillRect(398, 188, 20, 19); g.fillStyle = '#5b9bd5'; g.beginPath(); g.arc(408, 197, 7, 0, 7); g.fill(); g.fillStyle = '#3f8f3a'; g.fillRect(405, 194, 5, 5);
        // 計器類：圧力計・非常灯・消火器（窓の右下）
        g.fillStyle = '#eef0f0'; g.beginPath(); g.arc(352, 236, 10, 0, 7); g.fill(); g.strokeStyle = '#1e2124'; g.lineWidth = 2; g.beginPath(); g.arc(352, 236, 10, 0, 7); g.stroke(); g.beginPath(); g.moveTo(352, 236); g.lineTo(357, 230); g.stroke(); g.fillStyle = '#c23b2b'; g.fillRect(358, 227, 2, 5);
        g.fillStyle = '#1e2124'; g.fillRect(372, 228, 28, 15); g.fillStyle = '#e4b24a'; g.fillRect(375, 231, 22, 9); g.fillStyle = '#111'; g.font = '700 6px sans-serif'; g.fillText('EXIT', 378, 238);
        g.fillStyle = '#c23b2b'; g.fillRect(410, 226, 9, 28); g.fillStyle = '#1e2124'; g.fillRect(411, 222, 7, 5); g.fillStyle = '#ddd'; g.fillRect(412, 234, 5, 7);
        // ECLSS（生命維持）ラック：右端の壁。黒い筐体にインジケータ、配管が天井へ
        g.fillStyle = '#17191c'; g.fillRect(690, 150, 104, 146); g.fillStyle = '#2c3034'; g.fillRect(694, 154, 96, 138);
        for (let i = 0; i < 5; i++) { g.fillStyle = '#1e2124'; g.fillRect(699, 160 + i * 24, 86, 19); g.fillStyle = '#44494e'; g.fillRect(703, 164 + i * 24, 36, 11); for (let k = 0; k < 5; k++) { g.fillStyle = k < 3 ? '#5cc27e' : k === 3 ? '#e4b24a' : '#44494e'; g.fillRect(746 + k * 8, 168 + i * 24, 5, 4); } }
        g.fillStyle = '#9aa0a6'; g.font = '700 6px ui-monospace, monospace'; g.fillText('ECLSS  H2O RECOVERY', 700, 289);
        for (let i = 0; i < 2; i++) { g.fillStyle = '#6d7277'; g.fillRect(712 + i * 40, 20, 10, 132); g.fillStyle = '#9aa0a6'; g.fillRect(710 + i * 40, 26, 14, 4); g.fillRect(710 + i * 40, 142, 14, 4); } // 天井から下りる配管
        // 手すり（窓の下）
        g.fillStyle = '#9aa0a6'; g.fillRect(0, 292, 330, 5); g.fillStyle = '#6d7277'; for (let x = 20; x < 330; x += 90) g.fillRect(x, 288, 6, 12);
        // モニターの下：白い収納ボックスの棚（培地・フィルター・試薬・予備品）
        g.fillStyle = '#f2f3f3'; g.fillRect(28, 250, 212, 5); g.fillStyle = '#c9ccce'; g.fillRect(28, 255, 212, 2);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#dfe3e5' : '#cfd3d5'; g.fillRect(36 + i * 50, 212, 42, 38); g.fillStyle = '#1e2124'; g.fillRect(40 + i * 50, 216, 34, 4); g.fillStyle = '#9aa0a6'; g.font = '700 5px ui-monospace, monospace'; g.fillText(['MEDIA', 'FILTERS', 'TEST KIT', 'SPARES'][i], 41 + i * 50, 244); } // 白い収納ボックス
        // 床：ケーブルカバー（黒い帯）
        g.fillStyle = '#1e2124'; g.fillRect(0, 430, W, 6); g.fillStyle = '#44494e'; g.fillRect(0, 431, W, 1);
      }); LAYERS[key] = c; return c; }
    if (name === 'table') { const key = 'marsbench2'; if (LAYERS[key]) return LAYERS[key];
      const c = mkLayer(W, 40, g => { // 黒い作業台（ソリッド）
        g.fillStyle = '#c9ccce'; g.fillRect(0, 0, W, 8); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, 0, W, 1.5);
        g.fillStyle = '#1e2124'; g.fillRect(0, 8, W, 32); g.fillStyle = '#2c3034'; g.fillRect(0, 8, W, 3);
        for (let x = 0; x < W; x += 140) { g.fillStyle = '#121416'; g.fillRect(x, 11, 2, 29); g.fillStyle = '#44494e'; g.fillRect(x + 50, 22, 40, 4); }
      }); LAYERS[key] = c; return c; }
    return _layer(name, w);
  };
}
drawMargins = function (mx) { [[-mx, mx], [W, mx]].forEach(([x0, w0]) => { ctx.fillStyle = '#e9eaea'; ctx.fillRect(x0, 0, w0, 322); ctx.fillStyle = '#1e2124'; ctx.fillRect(x0, 0, w0, 20); ctx.fillStyle = '#2c3034'; ctx.fillRect(x0, 300, w0, 22); const fg = ctx.createLinearGradient(0, 322, 0, 440); fg.addColorStop(0, '#3a3e42'); fg.addColorStop(1, '#25282b'); ctx.fillStyle = fg; ctx.fillRect(x0, 322, w0, 118); ctx.fillStyle = '#e4b24a'; ctx.fillRect(x0, 322, w0, 2); ctx.fillStyle = '#c9ccce'; ctx.fillRect(x0, 440, w0, 8); ctx.fillStyle = '#1e2124'; ctx.fillRect(x0, 448, w0, 32); }); };
drawMarginsV = function (top, bot) { if (top > 0) { ctx.fillStyle = '#1e2124'; ctx.fillRect(-VIEW.mx, -top, W + 2 * VIEW.mx, top); ctx.fillStyle = '#2c3034'; for (let y = -top + 20; y < 0; y += 40) ctx.fillRect(-VIEW.mx, y, W + 2 * VIEW.mx, 2); } if (bot > 0) { ctx.fillStyle = '#25282b'; ctx.fillRect(-VIEW.mx, H, W + 2 * VIEW.mx, bot); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-VIEW.mx, H, W + 2 * VIEW.mx, 4); } };
drawVase = function () {};
drawMonstera = function () {};
drawLED = function (led, time, dy) {};
// --- 窓：厚いフレームの観測窓。外は赤褐色の大地と黄土色の空、低い太陽、塵、砂嵐。夜は星と2つの月（フォボスは速い） ---
// --- 外の景色（共通）：wx,wy,ww,wh の矩形に描く。呼び出し側でクリップしておく ---
function marsLandscape(time, hr, day, wx, wy, ww, wh) {
  const L = dayLength(S), rise = 12 - L / 2, dust = S.weather === 'typhoon' ? 1 : S.weather === 'rain' || S.weather === 'cloudy' ? 0.45 : 0.15;
  const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
  const skyTop = lerpC('#07060a', toHex(lerpC('#9c5a3a', '#6e4a36', dust)), day), skyBot = lerpC('#120c0c', toHex(lerpC('#d99a66', '#9c6f4c', dust)), day);
  sky.addColorStop(0, skyTop); sky.addColorStop(1, skyBot); ctx.fillStyle = sky; ctx.fillRect(wx, wy, ww, wh);
  if (day < 0.2) { for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.sin(time * 2 + i)})`; ctx.fillRect(wx + (i * 89 % ww), wy + (i * 47 % (wh * 0.6)), 1.2, 1.2); }
    const ph = (time * 0.02 + 0.3) % 1; ctx.fillStyle = '#d8d2c8'; ctx.beginPath(); ctx.ellipse(wx + ww * ph, wy + wh * 0.24, 5, 3.5, 0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(wx + ww * 0.7, wy + wh * 0.16, 1.6, 0, 7); ctx.fill(); }
  if (hr > rise && hr < rise + L) { const f = (hr - rise) / L, sx = wx + 20 + f * (ww - 40), sy = wy + wh - 40 - Math.sin(Math.PI * f) * (wh - 100);
    const sg = ctx.createRadialGradient(sx, sy, 3, sx, sy, 40); sg.addColorStop(0, `rgba(190,215,255,${0.9 - dust * 0.5})`); sg.addColorStop(1, 'rgba(190,215,255,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 40, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(230,240,255,${0.95 - dust * 0.5})`; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, 7); ctx.fill(); }
  const far = lerpC('#1e110c', toHex(lerpC('#a85a34', '#7f4e36', dust)), day), near = lerpC('#170d09', toHex(lerpC('#8a3f22', '#6a3a22', dust)), day), mid = lerpC('#1a0f0b', toHex(lerpC('#9b4d2a', '#75452c', dust)), day);
  const hz = wy + wh * 0.7;
  ctx.fillStyle = far; ctx.beginPath(); ctx.moveTo(wx, hz + 10); for (let x = 0; x <= ww; x += 16) ctx.lineTo(wx + x, hz - Math.sin(x * 0.02 + 1) * 14 - Math.sin(x * 0.07) * 4); ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(wx, wy + wh); ctx.fill();
  ctx.fillStyle = lerpC('#2a2a2a', '#cfcfcf', day); ctx.fillRect(wx + ww * 0.68, hz - 2, ww * 0.15, 10); ctx.beginPath(); ctx.arc(wx + ww * 0.755, hz - 2, ww * 0.075, Math.PI, 0); ctx.fill(); ctx.fillStyle = lerpC('#111', '#6b6b6b', day); ctx.fillRect(wx + ww * 0.75, hz - 22, 2, 20); // 遠くの隣モジュール
  ctx.fillStyle = lerpC('#0f141c', '#2a3a55', day); for (let i = 0; i < 3; i++) ctx.fillRect(wx + ww * 0.07 + i * ww * 0.08, hz + 6, ww * 0.06, 4); // 太陽光パネル
  ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(wx, hz + 14); for (let x = 0; x <= ww; x += 10) ctx.lineTo(wx + x, hz + 8 - Math.sin(x * 0.05 + 2) * 5 - Math.sin(x * 0.17) * 2); ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(wx, wy + wh); ctx.fill();
  ctx.fillStyle = near; ctx.fillRect(wx, hz + 20, ww, wh);
  for (let i = 0; i < 40; i++) { const rx = wx + (i * 41.7 % ww), ry = hz + 23 + (i * 17.3 % (wh * 0.22)), rr = 2 + (i % 4) * 2.2; ctx.fillStyle = i % 3 ? lerpC('#120a07', '#5e2f1b', day) : lerpC('#1a0f0a', '#a7664a', day); ctx.beginPath(); ctx.ellipse(rx, ry, rr * 1.4, rr, (i % 5) * 0.3, 0, 7); ctx.fill(); }
  // 手前：ハビタットを覆うレゴリスの土手（上から見下ろすので、窓のすぐ下に盛り土の斜面）
  ctx.fillStyle = lerpC('#0e0806', '#6a3a24', day); ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, hz + wh * 0.22); for (let x = 0; x <= ww; x += 12) ctx.lineTo(wx + x, hz + wh * 0.2 + Math.sin(x * 0.08) * 3); ctx.lineTo(wx + ww, wy + wh); ctx.fill();
  for (let i = 0; i < 30; i++) { ctx.fillStyle = lerpC('#140a07', '#8a4a2e', day); ctx.beginPath(); ctx.arc(wx + (i * 29.7 % ww), hz + wh * 0.24 + (i * 7.1 % (wh * 0.06)), 1 + (i % 3), 0, 7); ctx.fill(); }
  if (dust > 0.3) { ctx.fillStyle = `rgba(200,140,90,${0.25 * dust})`; for (let i = 0; i < 60; i++) { const x = wx + ((i * 37 + time * 180) % (ww + 40)) - 20, y = wy + ((i * 61 + time * 40) % wh); ctx.fillRect(x, y, 6, 1); } }
  ctx.fillStyle = `rgba(210,150,100,${0.35 * dust})`; ctx.fillRect(wx, wy, ww, wh);
}
// --- 窓：小さく厚い円形の観測窓（多層ガラス）。外の全景は壁の「外部カメラ」モニターで見る ---
const CLEAN = { t0: -99 };
drawWindow = function (time, hr, day) {
  const dust = S.weather === 'typhoon' ? 1 : S.weather === 'rain' || S.weather === 'cloudy' ? 0.45 : 0.15;
  if (typeof NO_VIEWPORT === 'undefined' || !NO_VIEWPORT) {
  // 1) 円形の観測窓（直径 約30cm相当）
  const cx = 290, cy = 232, r = 26;
  ctx.fillStyle = '#f2f3f3'; ctx.beginPath(); ctx.arc(cx, cy, r + 16, 0, 7); ctx.fill(); ctx.fillStyle = '#1e2124'; ctx.beginPath(); ctx.arc(cx, cy, r + 11, 0, 7); ctx.fill(); ctx.fillStyle = '#44494e'; ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, 7); ctx.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillStyle = '#8a8f94'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 13), cy + Math.sin(a) * (r + 13), 1.4, 0, 7); ctx.fill(); }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); marsLandscape(time, hr, day, cx - 90, cy - 58, 180, 104);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.45, r * 0.18, -0.7, 0, 7); ctx.fill(); // 多層ガラスの反射
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, 7); ctx.stroke(); // 内側のガラス層
  ctx.restore();
  { const d = S.dustFilm || 0; if (d > 0.02) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
      const dg = ctx.createRadialGradient(cx, cy + r * 0.3, r * (0.9 - d * 0.7), cx, cy + r * 0.3, r * 1.1); dg.addColorStop(0, 'rgba(190,120,80,0)'); dg.addColorStop(1, `rgba(190,120,80,${0.25 + 0.7 * d})`); ctx.fillStyle = dg; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = `rgba(200,130,90,${0.5 * d})`; for (let i = 0; i < 60 * d; i++) { const a = Math.PI * (0.15 + Math.random() * 0.7), rr = r * (0.55 + Math.random() * 0.45); ctx.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.5, 1); }
      ctx.restore(); } }
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.fillStyle = '#1e2124'; ctx.font = '700 6px sans-serif'; ctx.fillText('VIEWPORT 2', cx - 16, cy + r + 24);
  }
  // 2) 外部カメラのモニター（16:9、壁掛け）。全景と気象のテレメトリ
  const mx = 40, my = 36, mw = 300, mh = 169;
  ctx.fillStyle = '#17191c'; ctx.fillRect(mx - 8, my - 8, mw + 16, mh + 22); ctx.fillStyle = '#000'; ctx.fillRect(mx, my, mw, mh);
  ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
  if (S.outage) { ctx.fillStyle = '#0a0a0a'; ctx.fillRect(mx, my, mw, mh); ctx.fillStyle = '#c23b2b'; ctx.font = '700 8px ui-monospace, monospace'; ctx.fillText('NO SIGNAL', mx + 60, my + 54); }
  else {
    marsLandscape(time, hr, day, mx, my, mw, mh);
    { const d = S.dustFilm || 0; if (d > 0.02) { ctx.fillStyle = `rgba(200,140,100,${0.45 * d})`; ctx.fillRect(mx, my, mw, mh); ctx.fillStyle = `rgba(220,170,130,${0.5 * d})`; for (let i = 0; i < 40 * d; i++) ctx.beginPath(), ctx.arc(mx + (i * 37.3 % mw), my + (i * 23.7 % mh), 1 + (i % 3), 0, 7), ctx.fill(); } }
    { const k = Math.max(0, 1 - (time - (CLEAN.t0 || -99)) / 6); if (k > 0) { ctx.fillStyle = `rgba(255,255,255,${0.12 * k})`; ctx.fillRect(mx, my, mw, mh); } } // 拭いた直後だけ、映像が明るく澄む
    ctx.fillStyle = `rgba(0,0,0,${0.18 * Math.min(1, (time - (CLEAN.t0 || -99)) / 6)})`; for (let y = my; y < my + mh; y += 3) ctx.fillRect(mx, y, mw, 1); // 走査線（拭いた直後は消える）
    ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(mx, my + ((time * 18) % (mh + 20)) - 10, mw, 6); // ノイズの帯
    ctx.fillStyle = '#9be0ff'; ctx.font = '700 6px ui-monospace, monospace';
    ctx.fillText(`CAM 3  EXT-N   SOL ${Math.floor((S.t - (90 * 24 + 8)) / 24) + 1}  ${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')} LMST`, mx + 4, my + 9);
    ctx.fillText(`T ${outdoorT(S).toFixed(0)}C  P 0.61kPa  WIND ${(6 + dust * 22).toFixed(0)}m/s  TAU ${(0.4 + dust * 4).toFixed(1)}`, mx + 4, my + mh - 5);
    ctx.fillStyle = '#c23b2b'; ctx.beginPath(); ctx.arc(mx + mw - 8, my + 7, 2, 0, 7); ctx.fill(); ctx.fillStyle = '#ddd'; ctx.fillText('REC', mx + mw - 22, my + 9);
  }
  ctx.restore();
  ctx.strokeStyle = '#44494e'; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, mh);
  ctx.fillStyle = '#9aa0a6'; ctx.font = '700 6px ui-monospace, monospace'; ctx.fillText('EXTERNAL CAMERA  CAM 3  NORTH', mx, my + mh + 11); ctx.fillStyle = '#5cc27e'; ctx.fillRect(mx + mw - 10, my + mh + 4, 6, 3);
};
// --- 魚タンク：断熱した円筒の樹脂タンク。中は覗き窓（丸）からだけ見える ---
{ const _tank = drawTank;
  drawTank = function (time) {
    const { x, y, w, h } = TANK_RECT; const vx = x + 18, vy = y + 22, vw = w - 36, vh = h - 34, vr = 18; // 点検窓（角丸）
    // 外装（覗き窓の後ろに描く部分）
    const bg = ctx.createLinearGradient(x, 0, x + w, 0); bg.addColorStop(0, '#cfd2d4'); bg.addColorStop(0.08, '#eceeee'); bg.addColorStop(0.92, '#e4e6e7'); bg.addColorStop(1, '#b9bdc0');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 6, y - 6, w + 12, h + 10, 14) : ctx.rect(x - 6, y - 6, w + 12, h + 10); ctx.fill();
    const win = () => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(vx, vy, vw, vh, vr) : ctx.rect(vx, vy, vw, vh); };
    ctx.save(); win(); ctx.clip(); _tank(time); ctx.restore(); // 中身は点検窓の中だけ
    ctx.strokeStyle = '#1e2124'; ctx.lineWidth = 8; win(); ctx.stroke(); ctx.strokeStyle = '#8a8f94'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(vx - 6, vy - 6, vw + 12, vh + 12, vr + 4) : ctx.rect(vx - 6, vy - 6, vw + 12, vh + 12); ctx.stroke();
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#2f3438'; ctx.beginPath(); ctx.arc(vx + 10 + i * (vw - 20) / 5, vy - 6, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(vx + 10 + i * (vw - 20) / 5, vy + vh + 6, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.moveTo(vx + 10, vy + 4); ctx.lineTo(vx + 40, vy + 4); ctx.lineTo(vx + 18, vy + vh - 4); ctx.lineTo(vx + 6, vy + vh - 4); ctx.fill(); // ガラスの反射
    // 銘板・センサー・配管口
    ctx.fillStyle = '#1e2124'; ctx.fillRect(x + 18, y - 2, 150, 18); ctx.fillStyle = '#5cc27e'; ctx.font = '700 8px ui-monospace, monospace';
    ctx.fillText(`${S.T.toFixed(1)}C  DO ${S.DO.toFixed(1)}  pH ${pH(S).toFixed(2)}  ${S.vol.toFixed(0)}L`, x + 22, y + 10);
    ctx.fillStyle = '#cfd3d6'; ctx.font = '700 7px sans-serif'; ctx.fillText('FISH TANK 01', x + w - 70, y + 10);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#1e2124'; ctx.fillRect(x + 20 + i * 14, y - 12, 8, 8); } // 上部の配管口
    ctx.fillStyle = '#1e2124'; ctx.fillRect(x - 6, y + h - 10, w + 12, 14); // 台座の黒い帯
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x - 6, y + h - 2, w + 12, 6);
  };
}
// --- 栽培ベッド：APH型の密閉棚。ベッドの前に透明パネルと枠、内側のLEDバー ---
{ const _bed = drawBed;
  drawBed = function (b, time) {
    _bed(b, time);
    const B = BEDS[b], top = B.y - (B === BEDS[0] && S.plants.slice(0, 4).some(p => p && PLANT[p.sp].type === 'fruit') ? 205 : 110), bot = B.y + 52;
    ctx.fillStyle = 'rgba(200,225,240,.10)'; ctx.fillRect(B.x - 6, top, B.w + 12, bot - top); // 透明パネル
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(B.x - 6, top, 14, bot - top); // 反射
    ctx.strokeStyle = '#1e2124'; ctx.lineWidth = 6; ctx.strokeRect(B.x - 8, top - 2, B.w + 16, bot - top + 4); ctx.strokeStyle = '#8a8f94'; ctx.lineWidth = 1; ctx.strokeRect(B.x - 8, top - 2, B.w + 16, bot - top + 4);
    ctx.fillStyle = '#f2f3f3'; ctx.fillRect(B.x - 8, top - 14, B.w + 16, 12); ctx.fillStyle = '#1e2124'; ctx.fillRect(B.x - 8, top - 4, B.w + 16, 3); const on = ledActive(S); // 上部のLEDバー
    for (let i = 0; i < Math.floor(B.w / 18); i++) { ctx.fillStyle = on ? (i % 4 === 3 ? '#8aa8ff' : '#ff8fb0') : '#9a9fa4'; ctx.fillRect(B.x + 2 + i * 18, top - 9, 10, 3); }
    if (on) { const lg = ctx.createLinearGradient(0, top, 0, top + 60); lg.addColorStop(0, 'rgba(255,140,190,.28)'); lg.addColorStop(1, 'rgba(255,140,190,0)'); ctx.fillStyle = lg; ctx.fillRect(B.x - 6, top, B.w + 12, 60); }
    ctx.fillStyle = '#1e2124'; ctx.font = '700 7px sans-serif'; ctx.fillText(`GROW RACK ${b + 1}`, B.x + B.w - 56, top - 18);
  };
}
// --- 壁の系統図：水の輪（タンク→ポンプ→ラック→排水→タンク）。流れている所が点滅 ---
drawClock = function (cx, cy, r, hr) {
  const px = 338, py = 30, pw = 86, ph = 70; // 系統図パネル（窓の右の細い壁）
  ctx.fillStyle = '#121416'; ctx.fillRect(px, py, pw, ph); ctx.strokeStyle = '#44494e'; ctx.lineWidth = 1; ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#9aa0a6'; ctx.font = '700 7px ui-monospace, monospace'; ctx.fillText('LOOP A  ' + (pumpRunning(S) ? 'RUN' : 'STOP'), px + 6, py + 11);
  const n = [[px + 14, py + 52, 'TANK'], [px + 34, py + 28, 'PUMP'], [px + 58, py + 20, 'RACK'], [px + 74, py + 46, 'DRAIN']];
  ctx.strokeStyle = pumpRunning(S) ? '#5cc27e' : '#6a7077'; ctx.lineWidth = 2; ctx.beginPath(); n.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(n[0][0], n[0][1]); ctx.stroke();
  n.forEach(([x, y, t]) => { ctx.fillStyle = '#d6d9dc'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#9aa0a6'; ctx.font = '5px ui-monospace, monospace'; ctx.fillText(t, x - 8, y + 10); });
  if (pumpRunning(S)) { const t = (performance.now() / 1000 * 0.4) % 1, seg = Math.floor(t * 4), u = t * 4 - seg, a = n[seg], b = n[(seg + 1) % 4]; ctx.fillStyle = '#9be0ff'; ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 2.5, 0, 7); ctx.fill(); }
  // 小さなデジタル時計
  ctx.fillStyle = '#121416'; ctx.fillRect(px, py + ph + 8, pw, 22); ctx.fillStyle = '#9be0ff'; ctx.font = '700 11px ui-monospace, monospace'; const hh = Math.floor(hr), mm = Math.floor((hr % 1) * 60); ctx.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, px + 6, py + ph + 23);
  ctx.fillStyle = '#9aa0a6'; ctx.font = '7px ui-monospace, monospace'; ctx.fillText('SOL ' + (Math.floor((S.t - (90 * 24 + 8)) / 24) + 1), px + 46, py + ph + 23);
};
