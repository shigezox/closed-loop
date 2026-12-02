// ===== アルバイト（作り直し）：この絵は水槽に寄ったカメラなので、人は画面に入りきらない。
// だから「人そのもの」は描かず、画面の左から差し込む本物の縮尺の手と腕、壁に落ちる人影、声だけで「来ている」を表す。
// 手は 3段階の陰影＋輪郭のセル画。動きは1秒8コマ。 =====
const HELP = { state: null, t0: 0, cues: {}, lastStep: -1, job: 0 };
const HP = { inSec: 2.4, outSec: 2.2, minWorkSec: 7, jobSec: 2.4 };
function cue(name, fn) { if (HELP.cues[name]) return; HELP.cues[name] = true; fn(); }
function helperVisitHours() { return Math.max(1, (S.lastJob && S.lastJob.hrs) || 1); }
function drawHelper(time) {
  const hr = hourOf(S) + (speed ? acc : 0), hrs = helperVisitHours();
  const due = helperWorksToday(S) && hr >= 10 && hr < 10 + hrs && !(S.outage && S.weather === 'typhoon');
  if (!HELP.state && due) { HELP.state = 'in'; HELP.t0 = time; HELP.cues = {}; HELP.job = 0; cue('door', () => SFX.door(true)); }
  if (!HELP.state) return;
  const el = time - HELP.t0;
  if (HELP.state === 'in' && el > HP.inSec) { HELP.state = 'work'; HELP.t0 = time; }
  else if (HELP.state === 'work' && el > HP.minWorkSec && (!due || hr >= 10 + hrs - 0.15)) { HELP.state = 'out'; HELP.t0 = time; }
  else if (HELP.state === 'out' && el > HP.outSec) { cue('door2', () => SFX.door(false)); HELP.state = null; return; }
  if (HELP.state === 'work' && hr < 9.5) { HELP.state = null; return; }
  const FPS = 8, q = v => Math.floor(v * FPS) / FPS, st = HELP.state, e = q(time - HELP.t0), tq = q(time);
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const pxcm = TANK_RECT.w / tankWidthCm(S);                 // 1cmあたりの画素（水槽の縮尺に合わせる）
  const B = BEDS[0], bedTop = B.y - 4;
  // ---- 人影：左の壁に、人の形の影がすっと入ってくる（体は描かない）----
  const presence = st === 'in' ? ease(Math.min(1, e / 1.2)) : st === 'out' ? 1 - ease(Math.min(1, e / HP.outSec)) : 1;
  if (presence > 0) {
    const sx = -120 + presence * 150;
    ctx.save(); ctx.globalAlpha = 0.16 * presence; ctx.fillStyle = '#1a1f26';
    ctx.beginPath(); ctx.ellipse(sx, 60, 38 * pxcm / 3.6, 46 * pxcm / 3.6, 0, 0, 7); ctx.fill();          // 頭
    ctx.beginPath(); ctx.moveTo(sx - 90 * pxcm / 3.6, 440); ctx.quadraticCurveTo(sx - 95 * pxcm / 3.6, 120, sx - 20, 95); ctx.lineTo(sx + 20, 95); ctx.quadraticCurveTo(sx + 95 * pxcm / 3.6, 120, sx + 90 * pxcm / 3.6, 440); ctx.closePath(); ctx.fill(); // 肩と胴
    ctx.restore();
  }
  if (st === 'in' && e > 0.3) { if (!HELP.cues.step1) { HELP.cues.step1 = 1; SFX.step(0); setTimeout(() => SFX.step(1), 420); setTimeout(() => SFX.step(0), 840); } }
  // ---- 手の仕事を決める ----
  let hand = null; // {x, y, ang, grip, pinch, sleeveFrom}
  const wave = k => { const a = Math.sin(k * Math.PI * 4) * 0.35; return { x: 150 + 30 * Math.min(1, k * 3), y: 280, ang: Math.PI + a, grip: 0.05, open: 1 }; };
  if (st === 'in') { const k = Math.min(1, e / HP.inSec); hand = k < 0.25 ? null : wave((k - 0.25) / 0.75); if (k > 0.3) cue('hello', () => speechQueue.push({ t: '…おはようございます', until: time + 2 })); }
  if (st === 'out') { const k = Math.min(1, e / HP.outSec); hand = k < 0.7 ? wave(k / 0.7) : null; cue('bye', () => speechQueue.push({ t: 'お疲れさまでした', until: time + 1.8 })); }
  if (st === 'work') {
    // 仕事の順番：収穫できる株 → 空きに苗 → アブラムシ → 餌（頼まれていれば）→ ガラスをひと拭き、を繰り返し
    const jobs = [];
    const ripe = S.plants.findIndex((p, i) => p && i < 4 && ((PLANT[p.sp].type === 'fruit' && p.ripe > 0) || p.g >= (PLANT[p.sp].type === 'cut' ? 0.9 : 1)));
    const empty = S.plants.findIndex((p, i) => !p && i < 4);
    const pest = S.plants.findIndex((p, i) => p && i < 4 && p.pest > 0.05);
    const slotX = i => B.x + B.w * ((i % 4) + 0.5) / 4;
    if (ripe >= 0) jobs.push({ kind: 'pick', x: slotX(ripe), y: bedTop - 30 });
    if (empty >= 0) jobs.push({ kind: 'plant', x: slotX(empty), y: bedTop - 8 });
    if (pest >= 0) jobs.push({ kind: 'flick', x: slotX(pest) + 6, y: bedTop - 40 });
    jobs.push({ kind: 'check', x: B.x + B.w * 0.4, y: bedTop - 20 });
    jobs.push({ kind: 'wipe', x: TANK_RECT.x + TANK_RECT.w * 0.35, y: TANK_RECT.y + 60 });
    const J = jobs[Math.floor(e / HP.jobSec) % jobs.length], k = (e % HP.jobSec) / HP.jobSec;
    const reach = k < 0.3 ? ease(k / 0.3) : k < 0.8 ? 1 : 1 - ease((k - 0.8) / 0.2);          // 伸ばす → 作業 → 戻す
    const work = k >= 0.3 && k < 0.8 ? (k - 0.3) / 0.5 : 0;
    const homeX = 40, homeY = 300;
    let hx = homeX + 120 + (J.x - homeX - 120) * reach, hy = homeY + 60 + (J.y - homeY - 60) * reach, ang = Math.PI - 0.35, grip = 0, open = 1;
    if (J.kind === 'pick') { grip = work > 0.3 ? 1 : 0; hy -= work > 0.5 ? (work - 0.5) * 70 : 0; ang = Math.PI - 0.2 - work * 0.3; }   // つかんで持ち上げる
    if (J.kind === 'plant') { grip = 0.7; hy += Math.sin(work * Math.PI) * 10; ang = Math.PI + 0.3; }                             // 苗を挿す
    if (J.kind === 'flick') { ang = Math.PI - 0.5 + Math.sin(work * Math.PI * 6) * 0.25; open = 0.6; }                        // 指ではじく
    if (J.kind === 'check') { ang = Math.PI - 0.4 + Math.sin(work * Math.PI * 2) * 0.15; open = 1; hy += Math.sin(work * Math.PI * 2) * 6; } // 葉をめくって見る
    if (J.kind === 'wipe') { hx += Math.sin(work * Math.PI * 3) * 40; ang = Math.PI - 1.0; grip = 0.5; }                        // ガラスを拭く
    hand = { x: hx, y: hy, ang, grip, open };
  }
  drawHelperReflection(time, presence, hand);
  if (!hand) return;
  // ---- 腕と手を描く：肩は画面の左外。肘を通って手へ。袖（シャツ）→ 前腕 → 手 ----
  // 人はカメラと台の間、少し左に立っている。肩は画面の下の外。上腕30cm・前腕26cmの比で、肘を外側（左）へ張る
  const Hd = [hand.x, hand.y];
  const S0 = [hand.x - 26 * pxcm, Math.max(hand.y + 44 * pxcm, 500)];
  const mx = (S0[0] + Hd[0]) / 2, my = (S0[1] + Hd[1]) / 2, dx = Hd[0] - S0[0], dy = Hd[1] - S0[1], L = Math.hypot(dx, dy) || 1;
  const E = [mx - dy / L * 7 * pxcm, my + dx / L * 7 * pxcm]; // 肘は進行方向の左へ
  const SK = { mid: '#e6bf9d', dark: '#c4906c', lite: '#f5d9c0', line: '#4a3528' }, SL = { mid: '#92a6b8', dark: '#6f8596', lite: '#b7c6d2', line: '#3b4a56' };
  const capsule = (x0, y0, x1, y1, r0, r1) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, a = Math.atan2(dy, dx); ctx.beginPath(); ctx.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2); ctx.lineTo(x1 + nx * r1, y1 + ny * r1); ctx.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); ctx.closePath(); };
  const seg = (x0, y0, x1, y1, r0, r1, C) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, sgn = ny >= 0 ? 1 : -1; // 影は下側
    ctx.fillStyle = C.mid; capsule(x0, y0, x1, y1, r0, r1); ctx.fill();
    ctx.save(); capsule(x0, y0, x1, y1, r0, r1); ctx.clip();
    ctx.strokeStyle = C.dark; ctx.lineCap = 'round'; ctx.lineWidth = r0 * 0.8; ctx.beginPath(); ctx.moveTo(x0 + nx * sgn * r0 * 0.9, y0 + ny * sgn * r0 * 0.9); ctx.lineTo(x1 + nx * sgn * r1 * 0.9, y1 + ny * sgn * r1 * 0.9); ctx.stroke();
    ctx.strokeStyle = C.lite; ctx.lineWidth = r1 * 0.5; ctx.beginPath(); ctx.moveTo(x0 - nx * sgn * r0 * 0.6, y0 - ny * sgn * r0 * 0.6); ctx.lineTo(x1 - nx * sgn * r1 * 0.65, y1 - ny * sgn * r1 * 0.65); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = C === SK && r0 < 2.5 * pxcm ? 1 : 1.6; capsule(x0, y0, x1, y1, r0, r1); ctx.stroke();
  };
  const rU = 5.2 * pxcm, rE = 4.2 * pxcm, rW = 3.1 * pxcm;                 // 上腕・肘・手首の半径（cm→px）
  seg(S0[0], S0[1], E[0], E[1], rU, rE * 1.05, SL);                       // 袖（半袖のシャツ）
  // 袖口のライン
  { const dx = E[0] - S0[0], dy = E[1] - S0[1], L = Math.hypot(dx, dy); const cx = S0[0] + dx * 0.92, cy = S0[1] + dy * 0.92; ctx.strokeStyle = SL.line; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - dy / L * rE * 1.05, cy + dx / L * rE * 1.05); ctx.lineTo(cx + dy / L * rE * 1.05, cy - dx / L * rE * 1.05); ctx.stroke(); }
  const wrist = [Hd[0] + Math.sin(hand.ang) * 2.2 * pxcm, Hd[1] - Math.cos(hand.ang) * 2.2 * pxcm]; // 手首は手のひらの付け根側
  seg(E[0], E[1], wrist[0], wrist[1], rE, rW, SK);                        // 前腕
  // 手：手のひら＋指4本＋親指。grip で指が曲がり、open で指が開く
  ctx.save(); ctx.translate(Hd[0], Hd[1]); ctx.rotate(hand.ang);
  const pw = 4.6 * pxcm, pl = 5.6 * pxcm;
  const palm = () => { ctx.beginPath(); ctx.moveTo(-pw * 0.9, -pl * 0.1); ctx.quadraticCurveTo(-pw, pl * 0.6, -pw * 0.5, pl * 0.95); ctx.lineTo(pw * 0.55, pl * 0.98); ctx.quadraticCurveTo(pw * 1.05, pl * 0.6, pw * 0.9, -pl * 0.1); ctx.quadraticCurveTo(0, -pl * 0.35, -pw * 0.9, -pl * 0.1); ctx.closePath(); };
  ctx.fillStyle = SK.mid; palm(); ctx.fill();
  ctx.save(); palm(); ctx.clip(); ctx.fillStyle = SK.dark; ctx.fillRect(pw * 0.15, -pl, pw * 2, pl * 3); ctx.fillStyle = SK.lite; ctx.beginPath(); ctx.ellipse(-pw * 0.35, pl * 0.3, pw * 0.3, pl * 0.4, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = SK.line; ctx.lineWidth = 1.6; palm(); ctx.stroke();
  for (let i = 0; i < 4; i++) { // 指：付け根から先へ2節、grip で曲がる
    const fx = -pw * 0.72 + i * pw * 0.48, len = pl * (i === 0 ? 0.62 : i === 1 ? 0.78 : i === 2 ? 0.74 : 0.6), spread = (i - 1.5) * 0.08 * hand.open;
    const a1 = spread + hand.grip * 1.1, a2 = a1 + hand.grip * 1.2;
    const x1 = fx + Math.sin(a1) * len * 0.55, y1 = pl * 0.9 + Math.cos(a1) * len * 0.55, x2 = x1 + Math.sin(a2) * len * 0.45, y2 = y1 + Math.cos(a2) * len * 0.45;
    seg(fx, pl * 0.9, x1, y1, pw * 0.2, pw * 0.18, SK); seg(x1, y1, x2, y2, pw * 0.18, pw * 0.15, SK);
  }
  { const a1 = -1.2 + hand.grip * 0.9; const x1 = -pw * 0.95 + Math.sin(a1) * pl * 0.45, y1 = pl * 0.2 + Math.cos(a1) * pl * 0.45; seg(-pw * 0.95, pl * 0.2, x1, y1, pw * 0.22, pw * 0.17, SK); } // 親指
  ctx.restore();
}
// 画面の左外から聞こえる声（絵の中に小さく）
const speechQueue = [];
function drawHelperVoice(time) {
  for (let i = speechQueue.length - 1; i >= 0; i--) { const s = speechQueue[i]; if (time > s.until) { speechQueue.splice(i, 1); continue; } speech(140, 150, s.t); }
}

// ===== 1) 窓の外：10時の少し前、道を歩いてきて家に入る（小さな人影＋自転車） =====
const WALK = { t0: null, done: false, day: -1 };
function drawWindowWalker(time, wx, wy, ww, wh) {
  if (!S.eq.helper || S.helperOff || !helperWorksToday(S)) return;
  const hr = hourOf(S) + (speed ? acc : 0), day = Math.floor(S.t / 24);
  if (WALK.day !== day) { WALK.day = day; WALK.t0 = null; WALK.done = false; }
  if (WALK.t0 == null && hr >= 9.6 && hr < 10.05) WALK.t0 = time;
  if (WALK.t0 == null || WALK.done) return;
  const dur = 7, k = (time - WALK.t0) / dur;                        // 実時間7秒で右から左へ歩き、玄関（窓の左外）へ消える
  if (k >= 1) { WALK.done = true; return; }
  const FPS = 8, tq = Math.floor(time * FPS) / FPS;
  const roadY = wy + 232, x = wx + ww + 10 - (ww + 40) * k, h = 22, dark = '#2c3440';
  const far = 0.8; // 遠いので小さく
  ctx.save(); ctx.translate(x, roadY); ctx.scale(far, far);
  const ph = tq * 7;
  // 自転車を押して歩く学生（横向き）
  ctx.strokeStyle = dark; ctx.lineWidth = 1.2; ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(-14, -5, 5, 0, 7); ctx.moveTo(1, -5); ctx.arc(-4 + 5, -5, 5, 0, 7); ctx.stroke(); // 車輪
  ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(-7, -14); ctx.lineTo(1, -5); ctx.moveTo(-7, -14); ctx.lineTo(-3, -16); ctx.stroke(); // フレーム・ハンドル
  // 体
  ctx.beginPath(); ctx.ellipse(6, -h + 2, 3, 3.4, 0, 0, 7); ctx.fill();                       // 頭
  ctx.fillRect(4.5, -h + 5, 1.5, 1.5);
  ctx.beginPath(); ctx.moveTo(3, -h + 6); ctx.lineTo(9, -h + 6); ctx.lineTo(10, -8); ctx.lineTo(2, -8); ctx.closePath(); ctx.fill(); // 胴（リュック付き）
  ctx.beginPath(); ctx.ellipse(10, -h + 10, 2, 4, 0, 0, 7); ctx.fill();
  const l1 = Math.sin(ph) * 4, l2 = -l1;
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(5, -8); ctx.lineTo(5 + l1, 0); ctx.moveTo(7, -8); ctx.lineTo(7 + l2, 0); ctx.stroke(); // 脚
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(5, -h + 8); ctx.lineTo(-2, -14); ctx.stroke(); // ハンドルを持つ腕
  ctx.restore();
}
// ===== 2) ガラスの映り込み：作業中、水槽の前面ガラスと窓に本人が薄く映る =====
function drawHelperReflection(time, presence, hand) {
  if (presence <= 0) return;
  const T = TANK_RECT, FPS = 8, tq = Math.floor(time * FPS) / FPS;
  const sway = Math.sin(tq * 0.9) * 4, lean = hand ? Math.max(0, Math.min(1, (hand.x - T.x) / T.w)) : 0.3;
  const draw = (cx, baseY, hgt, alpha) => { // 肩から上の人影（映り込みなので輪郭だけ、顔なし）
    ctx.save(); ctx.globalAlpha = alpha * presence;
    const g = ctx.createLinearGradient(0, baseY - hgt, 0, baseY); g.addColorStop(0, 'rgba(20,26,34,.9)'); g.addColorStop(1, 'rgba(20,26,34,.2)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx - hgt * 0.42, baseY); ctx.quadraticCurveTo(cx - hgt * 0.44, baseY - hgt * 0.5, cx - hgt * 0.16, baseY - hgt * 0.56); ctx.lineTo(cx + hgt * 0.16, baseY - hgt * 0.56); ctx.quadraticCurveTo(cx + hgt * 0.44, baseY - hgt * 0.5, cx + hgt * 0.42, baseY); ctx.closePath(); ctx.fill(); // 肩
    ctx.beginPath(); ctx.ellipse(cx + sway * 0.3, baseY - hgt * 0.72, hgt * 0.13, hgt * 0.16, 0, 0, 7); ctx.fill();                                             // 頭
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.ellipse(cx - hgt * 0.05 + sway * 0.3, baseY - hgt * 0.76, hgt * 0.04, hgt * 0.07, 0.4, 0, 7); ctx.fill(); // ガラス越しの光
    ctx.restore();
  };
  // 水槽の前面ガラス：立っている位置（手の位置に寄る）に、水槽の高さの9割で
  ctx.save(); ctx.beginPath(); ctx.rect(T.x + 3, T.y + 3, T.w - 6, T.h - 6); ctx.clip();
  draw(T.x + T.w * (0.25 + 0.35 * lean) + sway, T.y + T.h - 4, T.h * 0.92, 0.22);
  ctx.restore();
  // 窓ガラス：遠いぶん小さく薄く、左寄り
  ctx.save(); ctx.beginPath(); ctx.rect(24, 24, 286, 250); ctx.clip();
  draw(150 + sway * 0.5, 274, 150, 0.1);
  ctx.restore();
}
