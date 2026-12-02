// ===== 壁の計器：水槽の様子は画面を開かずに読める。水質ボード／ECLSSボード／乗員ボード。飾りは置かない =====
var BOARD = { water: { x: 362, y: 36, w: 260, h: 150 }, eclss: { x: 642, y: 36, w: 230, h: 150 }, crew: { x: 892, y: 36, w: 220, h: 150 } };
var BCOL = { good: '#9fe3b1', warn: '#ffb04a', bad: '#ff6b5a', mute: '#8a9096', ink: '#e6e8ea', dim: '#5f656a' };
function panel(B, title, right) { ctx.fillStyle = '#17191c'; ctx.fillRect(B.x - 4, B.y - 4, B.w + 8, B.h + 8); ctx.fillStyle = '#1e2124'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = '#121416'; ctx.fillRect(B.x, B.y, B.w, 13); ctx.fillStyle = BCOL.mute; ctx.font = '800 6px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.fillText(title, B.x + 6, B.y + 9); if (right) { ctx.textAlign = 'right'; ctx.fillText(right, B.x + B.w - 6, B.y + 9); ctx.textAlign = 'left'; } }
function tile(x, y, w, h, k, v, col, sub) { ctx.fillStyle = '#121416'; ctx.fillRect(x, y, w, h); ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.fillText(k, x + 4, y + 8); ctx.fillStyle = col || BCOL.ink; ctx.font = '700 10px ui-monospace, Menlo, monospace'; ctx.fillText(v, x + 4, y + 19); if (sub) { ctx.fillStyle = BCOL.dim; ctx.font = '600 4.5px ui-monospace, Menlo, monospace'; ctx.fillText(sub, x + 4, y + h - 3); } if (col === BCOL.bad) { ctx.fillStyle = BCOL.bad; ctx.fillRect(x, y, 2, h); } }
const gc = (v, g, w) => BCOL[gaugeCls(v, g, w)];
function drawWaterBoard(time, hr) {
  const B = BOARD.water; panel(B, 'RAS 01  ·  WATER QUALITY', `${S.vol.toFixed(0)} / ${S.cap} L`);
  const tw = (B.w - 16) / 3, th = 32, x0 = B.x + 4, y0 = B.y + 17;
  const T = S.T, ph = pH(S), DO = S.DO, tan = C.tan(S), no2 = C.no2(S), no3 = C.no3(S) * N_TO_NO3, kh = C.kh(S), fe = C.fe(S);
  const need = S.nInAvg || 0, okB = S.aob >= need * 1.1 && S.nob >= need * 1.1;
  const rows = [
    [['TEMP', T.toFixed(1) + ' °C', gc(T, [24, 30], [18, 32]), 'tilapia 26-30'], ['pH', ph.toFixed(2), gc(ph, [6.6, 7.4], [6.2, 7.8]), 'set ' + (S.phSet || 7).toFixed(1)], ['DO', DO.toFixed(1) + ' mg/L', gc(DO, [5, 12], [3.5, 12]), 'sat ' + doSat(T).toFixed(1)]],
    [['NH3/NH4', tan.toFixed(2), gc(tan, [0, 0.5], [0, 1]), 'mg/L N'], ['NO2', no2.toFixed(2), gc(no2, [0, 0.5], [0, 1]), 'mg/L'], ['NO3', no3.toFixed(0), no3 < 10 ? BCOL.warn : no3 <= 150 ? BCOL.good : no3 <= 300 ? BCOL.warn : BCOL.bad, no3 < 10 ? 'LOW · crops' : no3 > 300 ? 'HIGH · fish' : 'mg/L']],
    [['KH', kh.toFixed(1) + ' °dH', gc(kh, [3, 10], [1, 15]), `K2CO3 ${((S.inv.k2co3 || 0) / 1000).toFixed(1)} kg`], ['Fe', fe.toFixed(2), gc(fe, [0.3, 2], [0.15, 3]), 'mg/L'], ['BIOFILTER', need < 1 ? 'IDLE' : okB ? 'OK' : 'GROWING', need < 1 ? BCOL.mute : okB ? BCOL.good : BCOL.warn, `AOB ${Math.round(S.aob)} NOB ${Math.round(S.nob)}`]],
  ];
  rows.forEach((r, i) => r.forEach((t, j) => tile(x0 + j * (tw + 4), y0 + i * (th + 4), tw, th, t[0], t[1], t[2], t[3])));
  // 下段：ループ状態と時計（装飾の系統図の代わり）
  const yb = y0 + 3 * (th + 4), run = pumpRunning(S); ctx.fillStyle = '#121416'; ctx.fillRect(x0, yb, B.w - 8, 22);
  ctx.fillStyle = run ? BCOL.good : BCOL.bad; ctx.beginPath(); ctx.arc(x0 + 9, yb + 11, 3, 0, 7); ctx.fill();
  ctx.fillStyle = BCOL.ink; ctx.font = '700 7px ui-monospace, Menlo, monospace'; ctx.fillText(`LOOP A ${run ? 'RUN' : 'STOP'} · P1${S.pumpOk ? '' : ' FAULT'} · FEEDER ${Math.round(S.feederStock || 0)}g`, x0 + 18, yb + 14);
  const hh = Math.floor(hr), mm = Math.floor((hr % 1) * 60); ctx.textAlign = 'right'; ctx.fillStyle = '#9be0ff'; ctx.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  SOL ${solOf(S)}`, x0 + B.w - 12, yb + 14); ctx.textAlign = 'left';
}
function drawEclssBoard() {
  const B = BOARD.eclss; panel(B, 'ECLSS  ·  AG MODULE 2', S.outage ? 'LOAD SHED' : 'NOMINAL');
  const cap = S.kwhCap || MARS_ECON.powerKwhPerSol, u = S.kwhToday || 0, storm = S.weather === 'typhoon', F = S.rations || {}, solsLeft = Math.max(0, Math.ceil((S.nextShip - S.t) / 24)), days = typeof foodDaysLeft === 'function' ? foodDaysLeft(S) : 0;
  const tw = (B.w - 16) / 3, th = 32, x0 = B.x + 4, y0 = B.y + 17;
  const rows = [
    [['CABIN', '101.3 kPa', BCOL.good, 'O2 20.8 %'], ['CO2', storm ? '0.64 %' : '0.41 %', storm ? BCOL.warn : BCOL.good, 'RH ' + Math.round(55 + (S.vol / S.cap) * 8) + ' %'], ['PWR TODAY', `${u.toFixed(1)}/${cap.toFixed(0)}`, u > cap * 0.9 ? BCOL.bad : u > cap * 0.7 ? BCOL.warn : BCOL.good, 'kWh · solar ' + Math.round((1 - (S.dustFilm || 0) * 0.4) * (storm ? 30 : 100)) + ' %']],
    [['DUST', Math.round((S.dustFilm || 0) * 100) + ' %', (S.dustFilm || 0) > 0.5 ? BCOL.bad : (S.dustFilm || 0) > 0.3 ? BCOL.warn : BCOL.good, 'panels · camera'], ['EVA O2', `${S.inv.evaO2 || 0} / ${S.inv.suitFilter || 0}`, (S.inv.evaO2 || 0) < 1 || (S.inv.suitFilter || 0) < 1 ? BCOL.bad : BCOL.good, 'sorties / CO2 cart'], ['H2O LOOP', pumpRunning(S) ? 'OK' : 'STOP', pumpRunning(S) ? BCOL.good : BCOL.bad, S.no3Scrub ? 'NO3 scrub ON' : 'urine-N ' + (S.eclssNDay === Math.floor(S.t / 24) ? 'used' : 'ready')]],
    [['RATIONS', days + ' sol', days < solsLeft * 0.9 ? BCOL.bad : BCOL.good, `resupply T-${solsLeft}`], ['RATION', Math.round((F.ration || 1) * 100) + ' %', (F.ration || 1) < 0.85 ? BCOL.bad : (F.ration || 1) < 0.95 ? BCOL.warn : BCOL.good, 'auto-stretched'], ['FARM 7d', ((F.farmPct || 0) * 100).toFixed(1) + ' %', (F.farmPct || 0) > 0.06 ? BCOL.good : BCOL.mute, 'of 10,000 kcal']],
  ];
  rows.forEach((r, i) => r.forEach((t, j) => tile(x0 + j * (tw + 4), y0 + i * (th + 4), tw, th, t[0], t[1], t[2], t[3])));
  const yb = y0 + 3 * (th + 4); ctx.fillStyle = '#121416'; ctx.fillRect(x0, yb, B.w - 8, 22); ctx.fillStyle = BCOL.ink; ctx.font = '700 7px ui-monospace, Menlo, monospace'; { const loss = typeof crewLoss === 'function' ? crewLoss(S) : 0; ctx.fillText(`PAYLOAD ${(S.massLeft || 0).toFixed(1)} kg · FEED ${((S.inv.feed || 0) / 1000).toFixed(1)} kg`, x0 + 6, yb + 14); ctx.textAlign = 'right'; ctx.fillStyle = loss > 9 ? BCOL.bad : loss > 5 ? BCOL.warn : BCOL.ink; ctx.fillText(`CREW AVG ${loss > 0.05 ? '−' : ''}${loss.toFixed(1)} kg`, x0 + B.w - 14, yb + 14); ctx.textAlign = 'left'; }
}
// ===== 乗員：4人の顔（ドット絵）。表情とひとことだけ。会話劇はしない =====
var CREW = [
  { id: 'cdr', role: 'CDR', skin: '#c68e6a', hair: '#2b1d16', hs: 'short' }, { id: 'fe', role: 'FE', skin: '#f0c9a8', hair: '#d9b36b', hs: 'bun' },
  { id: 'ms', role: 'MS', skin: '#8d5a3b', hair: '#1a1210', hs: 'buzz' }, { id: 'doc', role: 'MO', skin: '#e8b592', hair: '#5a3a2a', hs: 'long' },
];
var CREW_LINES = {
  open: ['便は26か月後。訓練どおりだ。', '帰還機は無い。ここで回す。', '水は1滴も捨てない。', '数字を見ろ。感想はいらない。'],
  calm: ['数字は落ち着いてる。', 'ラックの様子、悪くない。', '今日の配給、少し薄い。', 'ティラピアが寄ってくる。', 'pHは7.0で安定。', '砂が積もってきたな。', '魚のサイズ、揃ってきた。'],
  tired: ['少し痩せたか。', 'ジャガイモはまだか。', '配給9割、慣れる。', '夜のLEDがまぶしい。', '計算上は持つ。計算上は。'],
  worried: ['体重の落ち方が早い。', '農場が止まると終わる。', '誰も口にしないが、分かってる。', '手を止めるな。', '備蓄の箱を数えた。'],
  grim: ['歩くのがつらい。', '話す回数が減った。', 'まだ笑える。たぶん。', '次の便まで、あと何ソル。'],
  relief: ['収穫だ。', '今夜は芋がある。', '魚をさばいた。久しぶりの脂だ。'],
  alert: ['警報だ。見ろ。', '酸素の数字が変だ。', '亜硝酸が上がってる。', '節電。LEDを落とした。', '砂嵐。カメラが映らない。'],
};
function crewMood() { const F = S.rations || {}, loss = typeof crewLoss === 'function' ? crewLoss(S) : 0; const recentBad = (S.chain || []).slice(-4).some(c => c.cls === 'bad' && solOf(S) - c.sol <= 1); const recentHarvest = (S.chain || []).slice(-3).some(c => /収穫|食卓へ/.test(c.msg) && solOf(S) - c.sol <= 0);
  if (F.collapsed) return 'grim'; if (recentBad) return 'alert'; if (recentHarvest && loss < 9) return 'relief'; if (solOf(S) <= 2) return 'open'; if (loss > 9) return 'grim'; if (loss > 5 || (F.ration || 1) < 0.85) return 'worried'; if (loss > 2 || (F.ration || 1) < 0.93) return 'tired'; return 'calm'; }
var FACE = { // 12x14 のドット。0=透明 1=肌 2=髪 3=目 4=口 5=眉 6=白目
  base: ['000222222000', '002222222200', '022222222220', '021111111120', '021111111120', '011111111110', '011111111110', '011111111110', '011111111110', '011111111110', '001111111100', '000111111000', '000011110000', '000111111000'],
};
function drawFace(x, y, c, mood, sc = 2) {
  const g = FACE.base.map(r => r.split('').map(Number)); // 髪型
  if (c.hs === 'buzz') { for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) if (g[r][k] === 2 && r < 2) g[r][k] = r === 0 ? 0 : 2; }
  if (c.hs === 'long') { for (let r = 3; r < 11; r++) { g[r][1] = 2; g[r][10] = 2; } for (let r = 11; r < 13; r++) { g[r][2] = 2; g[r][9] = 2; } }
  if (c.hs === 'bun') { g[0][4] = 0; g[0][7] = 0; g[0][5] = 2; g[0][6] = 2; }
  // 目・眉・口（表情）
  const eyeR = 6, L = 3, R = 7;
  const tired = mood === 'tired' || mood === 'grim', worry = mood === 'worried' || mood === 'alert' || mood === 'grim', smile = mood === 'relief' || mood === 'calm' && ((solOf(S) + c.id.length) % 5 === 0);
  g[eyeR][L] = 3; g[eyeR][L + 1] = tired ? 1 : 6; g[eyeR][R] = tired ? 6 : 3; g[eyeR][R + 1] = 3; if (tired) { g[eyeR][L] = 1; g[eyeR][L + 1] = 3; g[eyeR][R] = 3; g[eyeR][R + 1] = 1; g[eyeR - 1][L] = 3; g[eyeR - 1][L + 1] = 3; g[eyeR - 1][R] = 3; g[eyeR - 1][R + 1] = 3; }
  if (worry) { g[eyeR - 2][L] = 5; g[eyeR - 2][L + 1] = 5; g[eyeR - 3][L + 2] = 5; g[eyeR - 2][R + 1] = 5; g[eyeR - 2][R] = 5; g[eyeR - 3][R - 1] = 5; } else { g[eyeR - 2][L] = 5; g[eyeR - 2][L + 1] = 5; g[eyeR - 2][R] = 5; g[eyeR - 2][R + 1] = 5; }
  if (smile) { g[10][4] = 4; g[11][5] = 4; g[11][6] = 4; g[10][7] = 4; } else if (mood === 'grim') { g[11][4] = 4; g[10][5] = 4; g[10][6] = 4; g[11][7] = 4; } else { g[10][4] = 4; g[10][5] = 4; g[10][6] = 4; g[10][7] = 4; }
  const col = { 1: c.skin, 2: c.hair, 3: '#15181b', 4: mood === 'grim' ? '#6b3a3a' : '#8a4b3f', 5: c.hair, 6: '#f4f4f4' };
  for (let r = 0; r < 14; r++) for (let k = 0; k < 12; k++) { const v = g[r][k]; if (!v) continue; ctx.fillStyle = col[v]; ctx.fillRect(x + k * sc, y + r * sc, sc, sc); }
  // 痩せ：頬に影
  const loss = typeof crewLoss === 'function' ? crewLoss(S) : 0; if (loss > 5) { ctx.fillStyle = `rgba(40,20,20,${Math.min(0.5, (loss - 5) / 12)})`; ctx.fillRect(x + 2 * sc, y + 8 * sc, sc, 2 * sc); ctx.fillRect(x + 9 * sc, y + 8 * sc, sc, 2 * sc); }
}
function crewLine() { const sol = solOf(S), mood = crewMood(); const pool = CREW_LINES[mood] || CREW_LINES.calm; const h = Math.floor(hourOf(S) / 8); const i = (sol * 7 + h * 3) % pool.length, who = (sol * 5 + h) % CREW.length; return { who, text: pool[i], mood }; }
function drawCrewBoard() {
  const B = BOARD.crew; const loss = typeof crewLoss === 'function' ? crewLoss(S) : 0; panel(B, 'CREW  ·  4', `AVG ${loss > 0.05 ? '−' : ''}${loss.toFixed(1)} kg`);
  const { who, text, mood } = crewLine();
  CREW.forEach((c, i) => { const x = B.x + 10 + i * 52, y = B.y + 22; ctx.fillStyle = '#121416'; ctx.fillRect(x - 4, y - 4, 44, 56); if (i === who) { ctx.fillStyle = '#2f6fb0'; ctx.fillRect(x - 4, y - 4, 44, 2); } drawFace(x + 6, y, c, i === who || mood === 'grim' || mood === 'alert' ? mood : (mood === 'open' ? 'calm' : mood)); ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText(c.role, x + 18, y + 36); ctx.textAlign = 'left';
    const w = 36 * Math.max(0.3, 1 - loss / 20); ctx.fillStyle = '#2c3034'; ctx.fillRect(x, y + 42, 36, 3); ctx.fillStyle = loss > 9 ? BCOL.bad : loss > 5 ? BCOL.warn : BCOL.good; ctx.fillRect(x, y + 42, w, 3); });
  // ひとこと（話者の名で、1行だけ）
  const yb = B.y + 92; ctx.fillStyle = '#121416'; ctx.fillRect(B.x + 4, yb, B.w - 8, 54);
  ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.fillText(`${CREW[who].role}  ·  SOL ${solOf(S)}`, B.x + 10, yb + 10);
  ctx.fillStyle = mood === 'grim' || mood === 'alert' ? '#ffd6d0' : BCOL.ink; ctx.font = '600 8px sans-serif'; ctx.fillText(text, B.x + 10, yb + 26);
  ctx.fillStyle = BCOL.dim; ctx.font = '600 5px ui-monospace, Menlo, monospace'; ctx.fillText(mood === 'open' ? 'NOMINAL' : mood.toUpperCase(), B.x + 10, yb + 48);
}
function drawBoards(time, hr) { drawWaterBoard(time, hr); drawEclssBoard(); } // 乗員の顔ボードは使わない（顔は marscrew.js の受信メッセージで出す）
drawClock = function () {};
// ボードをタップ：水質ボード→水槽の様子、ECLSS→帳簿（補給と電力）、乗員→帳簿
{ const _tap = sceneTap; sceneTap = function (q) { const inB = B => q.x >= B.x && q.x <= B.x + B.w && q.y >= B.y && q.y <= B.y + B.h; if (inB(BOARD.water)) { openSheet('tank'); return; } if (inB(BOARD.eclss)) { recView = 'fin'; openSheet('rec'); return; } return _tap(q); }; }
// ===== タンク内カメラ：タンク01の中に固定したカメラの映像。同じ魚が同じ動きで、寄りで映る =====
var TCAM = { x: 892, y: 36, w: 220, h: 150, k: 5 };
function drawTankCam(time) {
  const B = TCAM, T = TANK_RECT, k = B.k, cw = B.w / k, ch = B.h / k, camX = T.x + T.w * 0.5 - cw / 2, camY = T.y + T.h * 0.52 - ch / 2; // タンク中央やや下を映す
  ctx.fillStyle = '#17191c'; ctx.fillRect(B.x - 4, B.y - 4, B.w + 8, B.h + 20); ctx.fillStyle = '#000'; ctx.fillRect(B.x, B.y, B.w, B.h);
  const low = S.outage; ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip();
  if (!low) {
    ctx.translate(B.x, B.y); ctx.scale(k, k); ctx.translate(-camX, -camY);
    // 水：暗い青緑、奥ほど暗い。硝酸が多いとやや緑に
    const no3 = C.no3(S) * N_TO_NO3; const g = ctx.createLinearGradient(0, camY, 0, camY + ch); g.addColorStop(0, no3 > 200 ? '#1f4a3a' : '#173d44'); g.addColorStop(1, '#07161a'); ctx.fillStyle = g; ctx.fillRect(camX, camY, cw, ch);
    if (S.corpses > 1 || (S.cloud || 0) > 0.2) { ctx.fillStyle = `rgba(160,150,110,${Math.min(0.35, (S.cloud || 0) * 0.5 + S.corpses / 80)})`; ctx.fillRect(camX, camY, cw, ch); }
    // 浮遊物と泡
    ctx.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0, N = nq(22); i < N; i++) { const px = camX + ((i * 37.3 + time * (1 + i % 3)) % cw), py = camY + ((i * 23.7 + Math.sin(time * 0.4 + i) * 6) % ch); ctx.fillRect(px, py, 0.5, 0.5); }
    if (airRunning(S)) { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 10; i++) { const ph = (time * 0.25 + i * 0.1) % 1; ctx.beginPath(); ctx.arc(camX + cw * 0.82 + Math.sin(i * 2.1 + time) * 3, camY + ch - ph * ch, 0.6 + (i % 3) * 0.3, 0, 7); ctx.fill(); } }
    // 魚（奥→手前）
    const alive = S.fish.slice().sort((p, q) => ((fishAnim[p.id] || {}).z || 1) - ((fishAnim[q.id] || {}).z || 1));
    for (const f of alive) { const a = fishAnim[f.id]; if (!a || !a.len) continue; if (a.x < camX - a.len || a.x > camX + cw + a.len || a.y < camY - a.len || a.y > camY + ch + a.len) continue; const dir = (a.face != null ? (a.face < 0 ? -1 : 1) : (a.vx < 0 ? -1 : 1)); drawFish(a.x, a.y, a.len, dir, f, time + (a.ph || 0), a.tilt || 0, f.dead ? 0 : 0.2 + 0.1 * Math.sin(time * 3 + (a.ph || 0))); }
    // 浮いている餌
    if (typeof pellets !== 'undefined') { ctx.fillStyle = '#a8702f'; for (const p of pellets) if (!p.air) ctx.fillRect(p.x - 0.7, p.y - 0.5, 1.4, 1); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip();
    // 画面の質感：周辺減光・走査線・わずかなノイズ
    const vg = ctx.createRadialGradient(B.x + B.w / 2, B.y + B.h / 2, B.h * 0.3, B.x + B.w / 2, B.y + B.h / 2, B.w * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = vg; ctx.fillRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = B.y + ((time * 20) % 3); y < B.y + B.h; y += 3) ctx.fillRect(B.x, y, B.w, 1);
    ctx.fillStyle = `rgba(255,255,255,${0.02 + 0.02 * Math.random()})`; ctx.fillRect(B.x, B.y, B.w, B.h);
  } else { ctx.fillStyle = '#0a0c0e'; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.fillStyle = BCOL.bad; ctx.font = '700 9px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText('LOW POWER · CAM OFF', B.x + B.w / 2, B.y + B.h / 2 + 3); ctx.textAlign = 'left'; }
  ctx.restore();
  // OSD
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(B.x, B.y, B.w, 11); ctx.fillStyle = '#dfe3e6'; ctx.font = '700 6px ui-monospace, Menlo, monospace'; ctx.fillText('CAM-T1  TANK 01  IN-TANK', B.x + 5, B.y + 8);
  const alive = S.fish.filter(f => !f.dead).length; ctx.textAlign = 'right'; ctx.fillStyle = BCOL.good; ctx.fillText(`${S.T.toFixed(1)}°C  DO ${S.DO.toFixed(1)}  n=${alive}`, B.x + B.w - 5, B.y + 8); ctx.textAlign = 'left';
  if (!low) { ctx.fillStyle = '#e23b2b'; ctx.beginPath(); ctx.arc(B.x + B.w - 8, B.y + B.h - 8, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 6px ui-monospace, Menlo, monospace'; ctx.textAlign = 'right'; ctx.fillText('REC', B.x + B.w - 13, B.y + B.h - 6); ctx.textAlign = 'left'; }
  ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.fillText('IN-TANK CAMERA  ·  FIXED', B.x + 2, B.y + B.h + 11);
}
drawBoards = function (time, hr) { drawWaterBoard(time, hr); drawEclssBoard(); drawTankCam(time); };
// タンクカメラをタップ → タンクの作業メニュー（魚の様子）
{ const _tap = sceneTap; sceneTap = function (q) { if (q.x >= TCAM.x && q.x <= TCAM.x + TCAM.w && q.y >= TCAM.y && q.y <= TCAM.y + TCAM.h) { openSheet('tank'); return; } return _tap(q); }; }
