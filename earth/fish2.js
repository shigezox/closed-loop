// ===== 魚（種類ごとの形）。フラットな塗りで、ヒレや顔つきは実物に寄せる =====
function smoothShape(pts) { // 点を通るなめらかな閉じた輪郭
  const n = pts.length;
  ctx.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let m0 = mid(pts[n - 1], pts[0]); ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
  ctx.closePath();
}
const FISH_LAST = {};
// 腹の張り：空腹(sat 0)で 0.86、ふつう 1、満腹(sat 1.2)で 1.22。死んだ魚はそのまま
function bellyF(f) { if (f.dead) return 1; const sat = Math.max(0, Math.min(1.2, f.sat ?? 0.6)); return 0.86 + 0.3 * sat; } // 虫眼鏡用：最後に描いたときの引数
function drawFish(x, y, len, dir, f, t, tilt = 0, mouth = 0) {
  const an = fishAnim[f.id] || {}, z = an.z || 1;
  if (!FV.mag) FISH_LAST[f.id] = { x, y, len, dir, t, tilt, mouth };
  const lit = Math.min(1, sunPPFD(S) / 900 + (ledActive(S) ? 0.5 : 0) + 0.15), gy = TANK_RECT.y + TANK_RECT.h - 16, dist = Math.max(0, gy - y);
  if (!f.dead) { ctx.fillStyle = `rgba(20,30,25,${(0.22 * lit * Math.max(0.2, 1 - dist / 170)).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(x + dist * 0.12, gy, len * 0.45 * (1 + dist / 300), len * 0.07, 0, 0, 7); ctx.fill(); }
  ctx.save(); ctx.globalAlpha = 0.62 + 0.38 * z;
  const face = an.face ?? dir, fx = Math.sign(face || dir) * Math.max(0.18, Math.abs(face)); // 向きを変えるときは薄く見える
  ctx.translate(x, y); ctx.scale(fx * (0.88 + 0.12 * z), (f.dead ? -1 : 1) * (0.88 + 0.12 * z));
  const tl2 = tilt + (f.dead ? 0 : (an.pitch || 0)); if (tl2) ctx.rotate(tl2);
  // 厚みの手がかり：体の倒れ(bank)・振り向き(face)・光の向き(窓は左)・明るさ・時刻
  FV.bank = f.dead ? 0 : (an.bank || 0); FV.face = Math.abs(face); FV.hx = -dir * 0.08 * Math.min(1, sunPPFD(S) / 600); FV.lit = lit; FV.t = t; FV.sleep = f.dead ? 0 : sleepLv(S);
  const L = len, sp01 = an.sp01 ?? 0.4, wp = an.wagPhase ?? t * 9, hover = sp01 < 0.12;
  const wag = f.dead ? 0 : Math.sin(wp) * (0.1 + 0.36 * sp01) * (1 - 0.55 * (FV.sleep || 0)); // 眠いときは尾をほとんど振らない                       // 速いほど尾を大きく速く振る
  const flap = f.dead ? 0 : hover ? Math.sin((an.gill || t) * 2.2) * 0.55 : Math.sin(wp * 0.8) * 0.3; // とどまるときは胸びれでゆっくり漕ぐ
  const env = s => Math.pow(Math.max(0, 0.32 - s) / 0.82, 1.7);                     // 頭は動かず、後ろへ行くほど大きく
  const bend = s => f.dead ? 0 : Math.sin(wp - (0.5 - s) * 2.4) * L * (0.03 + 0.1 * sp01) * env(s); // 体を伝わる波
  const P = (s, yy) => [s * L, bend(s) + yy * L];                                 // 体の座標（s: 前+0.5〜後-0.5）
  if (f.sp === 'tilapia') drawTilapia(L, P, bend, wag, flap, f, mouth);
  else drawGoldfish(L, P, bend, wag, flap, f, mouth);
  if (S.ich && S.ich.on && !f.dead) { ctx.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const q = P(-0.3 + i * 0.07, (i % 2 ? -1 : 1) * 0.08); ctx.beginPath(); ctx.arc(q[0], q[1], 0.9, 0, 7); ctx.fill(); } }
  ctx.restore();
}
const FV = { bank: 0, face: 1, hx: 0, lit: 0.5, t: 0 };
// 体の中に描く共通の質感：水面の光のゆらめき、腹の下の陰
function bodyShading(L, bh, k = 1) {
  if (FV.lit > 0.2) { // 水のゆらめきの光の帯
    ctx.save(); ctx.rotate(0.55);
    for (let k = 0; k < 3; k++) { const x0 = -L * 0.7 + ((k * 0.37 + FV.t * 0.07) % 1) * L * 1.4; const g = ctx.createLinearGradient(x0, 0, x0 + L * 0.1, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.13 * FV.lit})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0, -L, L * 0.1, L * 2); }
    ctx.restore();
  }
  // 厚み：体は断面が楕円の筒。光は左上の窓から。
  // 1) 稜線の影（ターミネーター）：側線のすぐ下、体が光から回り込む所に濃い帯。体の中ほどで濃く、頭と尾に向かって薄れる
  const bank = FV.bank || 0, ty = bh * (0.42 + bank * 0.25);
  const term = ctx.createRadialGradient(0, ty, 0, 0, ty, L * 0.5);
  term.addColorStop(0, `rgba(10,12,20,${0.30 * k})`); term.addColorStop(0.55, `rgba(10,12,20,${0.16 * k})`); term.addColorStop(1, 'rgba(10,12,20,0)');
  ctx.save(); ctx.scale(1, bh * 0.75 / (L * 0.5)); ctx.fillStyle = term; ctx.fillRect(-L * 0.6, ty / (bh * 0.75 / (L * 0.5)) - L * 0.5, L * 1.2, L); ctx.restore();
  // 2) 腹のふちの照り返し：砂利からの反射で、いちばん下の縁だけ少し明るい
  const rim2 = ctx.createLinearGradient(0, bh * 0.72, 0, bh * 1.0); rim2.addColorStop(0, 'rgba(255,245,225,0)'); rim2.addColorStop(0.7, `rgba(255,245,225,${0.22 * k})`); rim2.addColorStop(1, `rgba(255,245,225,${0.1 * k})`);
  ctx.fillStyle = rim2; ctx.fillRect(-L * 0.5, bh * 0.7, L * 0.95, bh * 0.35);
  // 3) 背の稜線のハイライト：上のふちに細く強い光（筒の一番光が当たる線）
  const rim = ctx.createLinearGradient(0, -bh * 1.02, 0, -bh * 0.55); rim.addColorStop(0, `rgba(255,255,255,${0.28 * k})`); rim.addColorStop(0.35, `rgba(255,255,255,${0.12 * k})`); rim.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rim; ctx.fillRect(-L * 0.6, -bh * 1.2, L * 1.2, bh * 0.7);
  // 4) 頭の先と尾の付け根は丸く回り込むので少し暗い（横方向の陰影）
  const ends = ctx.createLinearGradient(-L * 0.5, 0, L * 0.5, 0);
  ends.addColorStop(0, `rgba(10,12,20,${0.22 * k})`); ends.addColorStop(0.18, 'rgba(10,12,20,0)'); ends.addColorStop(0.82, 'rgba(10,12,20,0)'); ends.addColorStop(1, `rgba(10,12,20,${0.16 * k})`);
  ctx.fillStyle = ends; ctx.fillRect(-L * 0.6, -bh * 1.2, L * 1.2, bh * 2.4);
  // 5) 窓からの鏡面ハイライト：前上の肩に、やわらかい光の玉
  const spec = ctx.createRadialGradient(L * (0.12 + FV.hx * 2), -bh * (0.45 - bank * 0.2), 0, L * (0.12 + FV.hx * 2), -bh * (0.45 - bank * 0.2), L * 0.22);
  spec.addColorStop(0, `rgba(255,255,255,${0.22 + 0.18 * FV.lit})`); spec.addColorStop(0.5, `rgba(255,255,255,${0.07 * FV.lit})`); spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save(); ctx.scale(1, 0.55); ctx.fillStyle = spec; ctx.fillRect(-L * 0.6, -bh * 2.4, L * 1.2, bh * 4); ctx.restore();
}
// 手前の胸びれが体に落とす影（厚みの手がかり）
function finShadow(x, y, rot, rx, ry) { ctx.save(); ctx.translate(x + 1.5, y + 2.5); ctx.rotate(rot); ctx.fillStyle = 'rgba(10,12,20,.18)'; ctx.beginPath(); ctx.ellipse(-rx * 0.8, 0, rx, ry * 1.1, 0, 0, 7); ctx.fill(); ctx.restore(); }
// 振り向きの途中で、向こう側の目がのぞく
function farEye(ex, ey, r, dead, iris) {
  if (FV.face >= 0.45) return;
  ctx.save(); ctx.globalAlpha = (0.45 - FV.face) / 0.45; fishEye(0, ex * 0.5, ey - r * 0.9, r * 0.9, dead, iris); ctx.restore();
}
function finRays(base, tips, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.5; for (let i = 0; i < base.length; i++) { ctx.beginPath(); ctx.moveTo(base[i][0], base[i][1]); ctx.lineTo(tips[i][0], tips[i][1]); ctx.stroke(); } }
function fishEye(L, ex, ey, r, dead, iris) {
  ctx.fillStyle = iris || '#e6c25a'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
  ctx.fillStyle = dead ? '#888' : '#111'; ctx.beginPath(); ctx.arc(ex + r * 0.12, ey, r * 0.62, 0, 7); ctx.fill();
  if (!dead) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + r * 0.35, ey - r * 0.3, r * 0.22, 0, 7); ctx.fill(); }
}

// ティラピア（ナイルティラピア）：坂になった額、厚い唇、トゲの並ぶ長い背びれ、縦じまの尾びれ、紫の玉虫色
function drawTilapia(L, P, bend, wag, flap, f, mouth) {
  const dead = f.dead, weak = f.hp < 40, male = f.sex === 'm' && f.w >= 100;
  const finBase = dead ? 'rgba(200,190,180,.7)' : 'rgba(62,84,108,.8)', finEdge = dead ? 'rgba(220,200,190,.6)' : male ? 'rgba(225,70,70,.9)' : 'rgba(215,105,110,.75)';
  // 尾びれ：ほぼまっすぐな後縁（少し丸い）と、縦じま
  const tw = wag * L * 0.32, torn = f.fin || 0;
  const tail = [[-0.44, -0.11], [-0.62, -0.27], [-0.78, -0.25], [-0.82, -0.05], [-0.82, 0.07], [-0.78, 0.25], [-0.62, 0.27], [-0.44, 0.11]].map(([s, yy], k) => [s * L, bend(-0.45) + yy * L + (k > 0 && k < 7 ? tw * (Math.abs(s) - 0.44) * 2.5 : 0)]);
  ctx.fillStyle = finBase; smoothShape(tail); ctx.fill();
  ctx.save(); smoothShape(tail); ctx.clip();
  ctx.fillStyle = 'rgba(25,30,28,.45)'; for (let i = 0; i < 5; i++) ctx.fillRect(-L * (0.52 + i * 0.065), -L * 0.4 + bend(-0.6), L * 0.022, L * 0.8); // 尾の縦じま
  ctx.fillStyle = finEdge; ctx.fillRect(-L * 0.86, -L * 0.5, L * 0.05, L); ctx.restore();
  // 背びれ：前半はトゲ（針状）、後半は軟らかく高く伸びる
  const dorsal = [];
  for (let i = 0; i <= 10; i++) { const s = 0.24 - i * 0.034; dorsal.push(P(s, -0.31 - 0.07 * Math.sin(Math.PI * i / 10))); }
  const dr = 0.55 + 0.6 * (fishAnim[f.id]?.dorsal ?? 0.5), gillPh = fishAnim[f.id]?.gill ?? 0;
  const spineTips = dorsal.map((p, i) => [p[0] - L * 0.03, p[1] - L * (0.12 + 0.03 * Math.sin(Math.PI * i / 10)) * dr]);
  ctx.fillStyle = finBase; ctx.beginPath(); ctx.moveTo(dorsal[0][0], dorsal[0][1]);
  spineTips.forEach((tp, i) => { ctx.lineTo(tp[0], tp[1]); if (i < 10) { const nx = dorsal[i + 1]; ctx.lineTo((tp[0] + nx[0]) / 2 - L * 0.01, (tp[1] + nx[1]) / 2 + L * 0.035); } }); // トゲの間の膜は切れ込む
  const soft = [P(-0.12, -0.31 - 0.19 * dr), P(-0.28, -0.3 - 0.32 * dr), P(-0.4, -0.3 - 0.2 * dr), P(-0.45, -0.16)];
  soft.forEach(p => ctx.lineTo(p[0], p[1]));
  for (let i = 10; i >= 0; i--) ctx.lineTo(dorsal[i][0], dorsal[i][1]);
  ctx.closePath(); ctx.fill();
  finRays(dorsal, spineTips, 'rgba(30,35,32,.7)');
  ctx.strokeStyle = finEdge; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(spineTips[6][0], spineTips[6][1]); soft.slice(0, 3).forEach(p => ctx.lineTo(p[0], p[1])); ctx.stroke();
  ctx.fillStyle = 'rgba(230,230,210,.35)'; for (let i = 0; i < 7; i++) { const q = P(-0.15 - i * 0.04, -0.42 - (i % 2) * 0.06); ctx.beginPath(); ctx.arc(q[0], q[1], L * 0.01, 0, 7); ctx.fill(); } // ヒレの白い斑点
  // 尻びれ（トゲ3本＋軟らかい部分）
  const anal = [P(-0.1, 0.3), P(-0.2, 0.45), P(-0.36, 0.42), P(-0.44, 0.14), P(-0.3, 0.24)];
  ctx.fillStyle = finBase; smoothShape(anal); ctx.fill();
  ctx.strokeStyle = finEdge; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(anal[1][0], anal[1][1]); ctx.lineTo(anal[2][0], anal[2][1]); ctx.stroke();
  // 向こう側の胸びれ（体の後ろに薄く見える）
  ctx.fillStyle = 'rgba(70,95,120,.4)'; ctx.save(); ctx.translate(L * 0.17, -L * 0.04); ctx.rotate(0.15 + flap * 0.5); ctx.beginPath(); ctx.ellipse(-L * 0.09, 0, L * 0.11, L * 0.04, 0, 0, 7); ctx.fill(); ctx.restore();
  // 体：額が坂になり、背が高く、腹は浅い
  const bf = bellyF(f), Pb = (s, yy) => P(s, yy > 0 ? yy * bf : yy);
  const body = [Pb(0.5, 0.03), Pb(0.47, -0.06), Pb(0.36, -0.2), Pb(0.22, -0.31), Pb(0.02, -0.37), Pb(-0.2, -0.32), Pb(-0.38, -0.2), Pb(-0.46, -0.1), Pb(-0.46, 0.1), Pb(-0.36, 0.2), Pb(-0.15, 0.3), Pb(0.08, 0.33), Pb(0.3, 0.24), Pb(0.44, 0.12)];
  const top = dead ? '#b9aea2' : weak ? '#5e6672' : '#2c3f5c', midC = dead ? '#d6cbbf' : '#7d99b4', belly = dead ? '#ebe2d6' : '#e8eef2';
  const bg = ctx.createLinearGradient(0, -L * 0.37, 0, L * 0.33); bg.addColorStop(0, top); bg.addColorStop(Math.max(0.2, Math.min(0.8, 0.5 + FV.bank * 0.35)), midC); bg.addColorStop(1, belly); // 倒れると背中側（濃い）が広く見える
  ctx.fillStyle = bg; smoothShape(body); ctx.fill();
  if (!dead) {
    ctx.save(); smoothShape(body); ctx.clip();
    // 紫の玉虫色：体の中ほどに斜めにかかる怪しいツヤ
    const ir = ctx.createLinearGradient(L * 0.35, -L * 0.3, -L * 0.4, L * 0.25);
    ir.addColorStop(0, 'rgba(120,80,170,0)'); ir.addColorStop(0.3, 'rgba(140,90,190,.3)'); ir.addColorStop(0.55, 'rgba(90,150,190,.22)'); ir.addColorStop(0.8, 'rgba(170,90,170,.24)'); ir.addColorStop(1, 'rgba(120,80,170,0)'); // 青灰の地が見える程度の玉虫色
    ctx.fillStyle = ir; ctx.fillRect(-L * 0.5, -L * 0.5, L, L);
    for (let i = 0; i < 8; i++) { // 縦じま：背で太く濃く、腹に向かって細く薄く（筒が回り込んで見える）
      const sx = -L * 0.36 + i * L * 0.085, by = bend(-0.36 + i * 0.085);
      const sg = ctx.createLinearGradient(0, -L * 0.4, 0, L * 0.35); sg.addColorStop(0, 'rgba(20,35,60,.34)'); sg.addColorStop(0.6, 'rgba(20,35,60,.22)'); sg.addColorStop(1, 'rgba(20,35,60,.04)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(sx - L * 0.018, -L * 0.4 + by); ctx.lineTo(sx + L * 0.018, -L * 0.4 + by); ctx.lineTo(sx + L * 0.008, L * 0.35 + by); ctx.lineTo(sx - L * 0.008, L * 0.35 + by); ctx.closePath(); ctx.fill();
    }
    { const bl = ctx.createRadialGradient(L * 0.1, L * 0.2, 0, L * 0.1, L * 0.2, L * 0.34); bl.addColorStop(0, 'rgba(255,255,255,.30)'); bl.addColorStop(0.6, 'rgba(255,255,255,.1)'); bl.addColorStop(1, 'rgba(255,255,255,0)'); // 腹の白い張り
      ctx.save(); ctx.scale(1, 0.45); ctx.fillStyle = bl; ctx.fillRect(-L * 0.5, 0, L, L); ctx.restore(); }
    ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 0.7; // うろこ
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { const q = P(0.18 - c * 0.085, -0.18 + r * 0.11); ctx.beginPath(); ctx.arc(q[0], q[1], L * 0.04, -1.2, 1.2); ctx.stroke(); }
    if (male) { const rg = ctx.createLinearGradient(0, 0, 0, L * 0.33); rg.addColorStop(0, 'rgba(200,60,50,0)'); rg.addColorStop(1, 'rgba(210,60,50,.45)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, L * 0.5, L * 0.4); } // 婚姻色の赤い喉
    const gl = ctx.createLinearGradient(0, -L * 0.37, 0, -L * 0.1); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.6, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(L * (0.02 + FV.hx), -L * (0.22 - FV.bank * 0.08), L * 0.34, L * 0.07, -0.05, 0, 7); ctx.fill(); // 背の色艶（窓の側に寄る）
    bodyShading(L, L * 0.34, 1.45);
    ctx.restore();
  }
  if (f.brood > 0) { ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(L * 0.33, L * 0.2, L * 0.12, L * 0.1, 0, 0, 7); ctx.fill(); }
  // エラぶたと黒い点
  const go = dead ? 0 : (Math.sin(gillPh) + 1) * 0.5 * L * 0.012; // エラぶたの開閉
  if (!dead) { ctx.strokeStyle = 'rgba(10,15,25,.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L * 0.245 - go, -L * 0.19); ctx.quadraticCurveTo(L * 0.155 - go * 2, L * 0.02, L * 0.255 - go, L * 0.19); ctx.stroke(); } // エラぶたの後ろの影
  ctx.strokeStyle = 'rgba(20,25,22,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L * 0.26 - go, -L * 0.2); ctx.quadraticCurveTo(L * 0.17 - go * 2, L * 0.02, L * 0.27 - go, L * 0.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L * 0.275 - go, -L * 0.19); ctx.quadraticCurveTo(L * 0.185 - go * 2, L * 0.02, L * 0.285 - go, L * 0.19); ctx.stroke(); // エラぶたの縁の光
  ctx.fillStyle = 'rgba(15,20,18,.6)'; ctx.beginPath(); ctx.ellipse(L * 0.22, -L * 0.1, L * 0.025, L * 0.035, 0, 0, 7); ctx.fill();
  // 厚い唇
  ctx.fillStyle = dead ? '#cbbfb1' : '#5a6660'; ctx.beginPath(); ctx.ellipse(L * 0.48, L * 0.02, L * 0.035, L * 0.03, 0.3, 0, 7); ctx.fill();
  const m2 = mouth > 0 ? mouth : dead ? 0 : 0.22 * (0.5 + 0.5 * Math.sin(gillPh + 1)); // 呼吸で口が少し開く
  if (m2 > 0.02) { ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.ellipse(L * 0.5, L * 0.03, L * 0.02, L * 0.05 * m2, 0, 0, 7); ctx.fill(); }
  // 胸びれと腹びれ（腹びれは胸びれの真下：スズキの仲間の特徴）
  if (!dead) finShadow(L * 0.16, L * 0.03, 0.35 + flap, L * 0.11, L * 0.04);
  ctx.fillStyle = 'rgba(150,165,155,.55)'; ctx.save(); ctx.translate(L * 0.16, L * 0.03); ctx.rotate(0.35 + flap); ctx.beginPath(); ctx.ellipse(-L * 0.08, 0, L * 0.11, L * 0.04, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = finBase; ctx.save(); ctx.translate(L * 0.14, L * 0.28); ctx.rotate(0.9 + flap * 0.4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.16, L * 0.02); ctx.lineTo(-L * 0.04, L * 0.06); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(240,240,230,.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.16, L * 0.02); ctx.stroke(); ctx.restore();
  fishEye(L, L * 0.34, -L * 0.11, L * 0.052, dead, '#c9a13a');
  farEye(L * 0.34, -L * 0.11, L * 0.052, dead, '#c9a13a');
}

// 金魚（和金・小赤）：細長い体、二股の尾、前が高い背びれ
function drawGoldfish(L, P, bend, wag, flap, f, mouth) {
  const dead = f.dead, weak = f.hp < 40;
  const finC = dead ? 'rgba(220,205,190,.7)' : weak ? 'rgba(230,150,100,.6)' : 'rgba(255,110,40,.62)';
  const tw = wag * L * 0.34, torn = f.fin || 0, k = torn > 0.25 ? 1 - torn * 0.45 : 1;
  // 二股の尾びれ
  const tail = [[-0.43, -0.07], [-0.66, -0.2], [-0.88 * k, -0.33 * k], [-0.72, -0.04], [-0.66, 0], [-0.72, 0.04], [-0.88 * k, 0.33 * k], [-0.66, 0.2], [-0.43, 0.07]].map(([s, yy]) => [s * L, bend(-0.45) + yy * L + tw * (Math.abs(s) - 0.43) * 2.4]);
  ctx.fillStyle = finC; ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); tail.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  if (torn > 0.25) { ctx.fillStyle = 'rgba(0,0,0,0)'; }
  finRays([tail[0], tail[0], tail[8], tail[8]], [tail[2], tail[4], tail[6], tail[4]], 'rgba(255,255,255,.25)');
  // 背びれ：前の骨（硬い条）が高い
  const dr = 0.6 + 0.5 * (fishAnim[f.id]?.dorsal ?? 0.5), gillPh = fishAnim[f.id]?.gill ?? 0;
  const df = [P(0.06, -0.27), P(0.02, -0.27 - 0.25 * dr), P(-0.08, -0.26 - 0.2 * dr), P(-0.2, -0.33), P(-0.24, -0.22)];
  ctx.fillStyle = finC; ctx.beginPath(); ctx.moveTo(df[0][0], df[0][1]); df.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = dead ? 'rgba(200,180,160,.6)' : 'rgba(200,70,20,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(df[0][0], df[0][1]); ctx.lineTo(df[1][0], df[1][1]); ctx.stroke();
  finRays([df[0], df[4], df[4]], [df[1], df[2], df[3]], 'rgba(255,255,255,.25)');
  // 尻びれ・腹びれ
  ctx.fillStyle = finC;
  smoothShape([P(-0.22, 0.2), P(-0.3, 0.36), P(-0.38, 0.3), P(-0.36, 0.14)]); ctx.fill();
  ctx.save(); ctx.translate(L * 0.02, L * 0.24); ctx.rotate(0.8 + flap * 0.3); ctx.beginPath(); ctx.ellipse(-L * 0.06, 0, L * 0.09, L * 0.035, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.fillStyle = 'rgba(220,120,60,.35)'; ctx.save(); ctx.translate(L * 0.2, -L * 0.02); ctx.rotate(0.25 + flap * 0.5); ctx.beginPath(); ctx.ellipse(-L * 0.08, 0, L * 0.1, L * 0.04, 0, 0, 7); ctx.fill(); ctx.restore(); // 向こう側の胸びれ
  // 体：紡錘形。腹の張りは満腹度で変わる（空腹だと細く、食べた直後はぽっこり）
  const bf = bellyF(f), Pb = (s, yy) => P(s, yy > 0 ? yy * bf : yy);
  const body = [Pb(0.5, 0.02), Pb(0.45, -0.1), Pb(0.3, -0.22), Pb(0.05, -0.28), Pb(-0.2, -0.23), Pb(-0.4, -0.12), Pb(-0.46, -0.06), Pb(-0.46, 0.06), Pb(-0.38, 0.14), Pb(-0.15, 0.24), Pb(0.1, 0.27), Pb(0.32, 0.2), Pb(0.46, 0.09)];
  let top = dead ? '#cdbfae' : weak ? '#c97d4d' : '#dc4a16', mid = dead ? '#ddd0c0' : '#f27a2a', belly = dead ? '#ebe0d2' : weak ? '#efc49d' : '#ffc070';
  if (!dead && FV.sleep) { top = lerpC(top, '#eaa97a', FV.sleep * 0.15); mid = lerpC(mid, '#f6c08a', FV.sleep * 0.15); } // 金魚は夜にほんの少し色がさめる
  const bg = ctx.createLinearGradient(0, -L * 0.28, 0, L * 0.27); bg.addColorStop(0, top); bg.addColorStop(Math.max(0.2, Math.min(0.8, 0.5 + FV.bank * 0.35)), mid); bg.addColorStop(1, belly);
  ctx.fillStyle = bg; smoothShape(body); ctx.fill();
  if (!dead) {
    ctx.save(); smoothShape(body); ctx.clip();
    ctx.strokeStyle = 'rgba(255,230,180,.25)'; ctx.lineWidth = 0.7;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const q = P(0.22 - c * 0.08, -0.15 + r * 0.09); ctx.beginPath(); ctx.arc(q[0], q[1], L * 0.035, -1.2, 1.2); ctx.stroke(); }
    const gl = ctx.createLinearGradient(0, -L * 0.28, 0, -L * 0.05); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.6, 'rgba(255,240,200,.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(L * (0.05 + FV.hx), -L * (0.15 - FV.bank * 0.06), L * 0.3, L * 0.05, -0.05, 0, 7); ctx.fill();
    bodyShading(L, L * 0.27);
    ctx.restore();
  }
  const go = dead ? 0 : (Math.sin(gillPh) + 1) * 0.5 * L * 0.012;
  ctx.strokeStyle = 'rgba(150,40,10,.35)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(L * 0.3 - go, -L * 0.15); ctx.quadraticCurveTo(L * 0.23 - go * 2, L * 0.02, L * 0.3 - go, L * 0.16); ctx.stroke(); // エラぶた
  if (!dead) finShadow(L * 0.2, L * 0.08, 0.45 + flap, L * 0.1, L * 0.04);
  ctx.fillStyle = finC; ctx.save(); ctx.translate(L * 0.2, L * 0.08); ctx.rotate(0.45 + flap); ctx.beginPath(); ctx.ellipse(-L * 0.08, 0, L * 0.1, L * 0.04, 0, 0, 7); ctx.fill(); ctx.restore(); // 胸びれ
  const m2 = mouth > 0 ? mouth : dead ? 0 : 0.25 * (0.5 + 0.5 * Math.sin(gillPh + 1));
  if (m2 > 0.02) { ctx.fillStyle = '#5a1a08'; ctx.beginPath(); ctx.ellipse(L * 0.49, L * 0.02, L * 0.025, L * 0.06 * m2, 0, 0, 7); ctx.fill(); }
  fishEye(L, L * 0.36, -L * 0.07, L * 0.05, dead, '#f3e0b0');
  farEye(L * 0.36, -L * 0.07, L * 0.05, dead, '#f3e0b0');
}
