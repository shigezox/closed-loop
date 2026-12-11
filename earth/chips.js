// ===== バイオチップ槽のアップ（2026-12-09、12-11 状態が目で読めるように描き直し） =====
// 青いドラム缶の断面。底のエアストーンから泡が上がり、真ん中で上へ・壁ぞいに下へ回る流れで白いチップが転がる。
// 器と水は 192×108 の粗いドット、チップ・菌の膜・泡・浮きかす・ヘドロ・流れの筋は 384×216 の細かいドットで重ねる。
// 絵で読める状態：
//  菌の膜の厚さ … チップの色。立ち上げ直後は真っ白、穴の中から茶色く埋まり、育つと全体が茶色でけば立つ
//  汚れすぎ     … チップが灰色がかった黒茶に、糸状のけば。水に茶色い浮きかす、底にヘドロの層
//  酸欠（嫌気） … エアが長く止まると、沈んだチップに黒い斑。ヘドロから大きめのガスの泡がぽこっと上がる
//  エア         … 止まると泡が消え、チップが沈んで底に積もる。弱めると泡が減り、回りきれないチップが底に寝る
//  水面の泡     … 菌の手に余る負荷（アンモニア・亜硝酸・有機物）で泡が立つ。若い槽は白い泡、育った槽は茶色い泡
//  水の濁り     … 白濁は乳白に、アオコは緑に。濁るほどチップが霞む
//  ポンプ       … 入りの管から流れ込む筋・出の管へ吸い込まれる筋。止まると筋が消える。汚れた水は茶色い筋
//  停電         … 部屋が暗くなる（エアもポンプも止まる）
const CHPX = { cv: null, g: null, off: null, og: null, f2: null, W: 192, H: 108, last: 0, chips: [], bub: [], flocs: [], gas: [], t0: 0, spr: new Map() };
const CH_X0 = 60, CH_X1 = 132, CH_Y0 = 22, CH_Y1 = 94; // 缶の内側（水の入る所）
function chpxShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'chips'; }
function chpxHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function chpxEnsure() {
  if (CHPX.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-y';
  vis.insertBefore(c, vis.querySelector('.osd')); CHPX.cv = c; CHPX.g = c.getContext('2d');
  const o = document.createElement('canvas'); o.width = CHPX.W; o.height = CHPX.H; CHPX.off = o; CHPX.og = o.getContext('2d');
  const f = document.createElement('canvas'); f.width = CHPX.W * 2; f.height = CHPX.H * 2; CHPX.f2 = { c: f, g: f.getContext('2d') };
  for (let k = 0; k < 620; k++) CHPX.chips.push({ x: CH_X0 + 3 + Math.random() * (CH_X1 - CH_X0 - 6), y: CH_Y0 + 6 + Math.random() * (CH_Y1 - CH_Y0 - 10), vx: 0, vy: 0, sp: Math.random() * 4 | 0, d: 0.85 + Math.random() * 0.3, vr: k % 3, lazy: Math.random() });
  for (let k = 0; k < 70; k++) CHPX.flocs.push({ x: CH_X0 + 2 + Math.random() * (CH_X1 - CH_X0 - 4), y: CH_Y0 + 3 + Math.random() * (CH_Y1 - CH_Y0 - 6), k: Math.random() });
}
// 槽の中の見えない記録（1時間ごと）：ax＝エアが止まってからの酸欠の深さ、sl＝たまった汚れ。セーブに乗せる（見た目だけに使う）
{ const _t = tick; tick = function (S2) { _t(S2); try { if (S2 === S && isMain(S2)) {
  const V = S2.chipVis || (S2.chipVis = { ax: 0, sl: 0 }), air = airRunning(S2), cap = Math.max(1, bioCap(S2));
  const warm = Math.max(0.3, Math.min(1.5, (S2.T || 20) / 20)); // 温かいほど早く酸欠になる
  V.ax = Math.max(0, Math.min(1, V.ax + (air ? -1 / 30 : warm / 14)));
  const sepFull = S2.sep ? S2.sep.solids / Math.max(1, sepCap(S2)) : 0, load = (S2.nInAvg || 0) / cap;
  const inn = (sepFull > 0.9 ? 0.03 : sepFull > 0.7 ? 0.008 : 0) + Math.max(0, load - 0.7) * 0.02 + (S2.cloud || 0) * 0.004 + (air ? 0 : 0.002);
  V.sl = Math.max(0, Math.min(1, V.sl + inn - V.sl * (air ? 0.006 : 0.001)));
} } catch (e) { console.warn(e); } }; }
CARD_CAMS.push({ id: 'chips', name: 'バイオチップ槽', px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === 'chips'), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; chpxEnsure(); const c = CHPX.cv; if (!c) return;
  const on = chpxShown(); c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * CHPX.H / CHPX.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * CHPX.W / CHPX.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px'; vis.style.height = maxH + 'px';
}; }
// チップの絵（細かいドット 7×7）を、膜・汚れ・酸欠の段ごとに作ってとっておく。4つの向き×3つの個体差
// 向き0：正面（輪に十字・4つの穴）　1と3：斜め　2：横から（外のひれ）
const CH_FACE = ['..aaa..', '.ahaha.', 'ahhahha', 'aaaaaaa', 'ahhahha', '.ahaha.', '..aaa..'];
const CH_TILT = ['.......', '.aaaaa.', 'ahahaha', 'aaaaaaa', 'ahahaha', '.ddddd.', '.......'];
const CH_SIDE = ['.......', '.......', 'd.d.d.d', 'aaaaaaa', 'aaaaaaa', 'd.d.d.d', '.......'];
function chpxSprite(film, dirt, ax) {
  const q = [Math.round(film * 10), Math.round(dirt * 6), Math.round(ax * 6)], key = q.join();
  let sp = CHPX.spr.get(key); if (sp) return sp;
  if (CHPX.spr.size > 60) CHPX.spr.clear();
  const c = document.createElement('canvas'); c.width = 4 * 9; c.height = 3 * 9; const g = c.getContext('2d');
  const fl = q[0] / 10, dr = q[1] / 6, an = q[2] / 6;
  for (let v = 0; v < 3; v++) {
    const f = Math.min(1, fl * [0.75, 1, 1.25][v]); // 個体差：膜の付き方が少し違う
    // 膜の色：白→薄い黄土→茶→こげ茶。汚れると灰色がかった黒茶へ
    let fc = f < 0.35 ? zenMix('#e9ede7', '#cdbf8e', f / 0.35) : f < 0.75 ? zenMix('#cdbf8e', '#9c7440', (f - 0.35) / 0.4) : zenMix('#9c7440', '#6f4e26', (f - 0.75) / 0.25);
    fc = zenMix(fc, '#3f3a31', dr * 0.75);
    const body = zenMix('#e9ede7', fc, Math.min(1, f * 1.3 + dr * 0.5)), dk = zenMix(body, '#2a2620', 0.35), hole = zenMix('#e9ede7', fc, 1); // 穴の中から先に埋まる
    for (let s = 0; s < 4; s++) {
      const P = s === 0 ? CH_FACE : s === 2 ? CH_SIDE : CH_TILT, ox = s * 9 + 1, oy = v * 9 + 1;
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const ch = P[s === 3 ? y : y][s === 3 ? 6 - x : x]; if (ch === '.') continue; const h = chpxHash(v * 97 + s * 31 + y * 7 + x);
        let col = ch === 'a' ? body : ch === 'd' ? dk : (h < f * 1.6 ? hole : null); // 穴：膜が薄いうちは向こうが透けて見える
        if (ch === 'h' && !col) continue;
        if (an > 0 && h < an * 0.55) col = h < an * 0.25 ? '#15130f' : '#2c2a24'; // 酸欠の黒い斑
        g.fillStyle = col; g.fillRect(ox + x, oy + y, 1, 1);
      }
      // けば立ち：膜が厚い・汚れていると外へはみ出す
      const fz = Math.max(0, f - 0.6) * 2.5 + dr * 1.5;
      if (fz > 0) for (let k = 0; k < 8; k++) { const h = chpxHash(v * 13 + s * 5 + k * 3.7); if (h > fz * 0.5) continue;
        const ang = k / 8 * 6.28, x = ox + 3 + Math.round(Math.cos(ang) * 3.6), y = oy + 3 + Math.round(Math.sin(ang) * (s === 2 ? 1.6 : 3.6));
        g.fillStyle = dr > 0.4 ? '#3b3329' : fc; g.fillRect(x, y, 1, 1); if (dr > 0.5 && h < 0.15) g.fillRect(x, y + 1, 1, 1); } // 汚れると糸を引く
    }
  }
  sp = c; CHPX.spr.set(key, sp); return sp;
}
function chpxDraw(time) {
  const g = CHPX.og, t = time * 0.001, dt = Math.min(0.1, CHPX.t0 ? t - CHPX.t0 : 0.05); CHPX.t0 = t;
  const R = (x, y, w, h, col) => { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const F = CHPX.f2, g2 = F.g; g2.clearRect(0, 0, F.c.width, F.c.height);
  const R2 = (x, y, w, h, col) => { g2.fillStyle = col; g2.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const V = S.chipVis || { ax: 0, sl: 0 };
  const air = airRunning(S), pump = pumpRunning(S), ap = air ? Math.max(0.25, Math.min(1, S.airPower || 1)) : 0, pf = pump ? (S.pumpPower || 1) : 0;
  const cap = Math.max(1, bioCap(S)), film = Math.min(1, ((S.aob || 0) + (S.nob || 0) / 1.2) / (cap * 2)), W0 = CH_X1 - CH_X0, H0 = CH_Y1 - CH_Y0;
  const cloud = Math.min(1, S.cloud || 0), green = Math.min(1, S.green || 0), load = (S.nInAvg || 0) / cap;
  const dirt = Math.min(1, V.sl + cloud * 0.35), ax = V.ax;
  const nn = Math.min(1, (C.tan(S) + C.no2(S)) / 3); // アンモニア＋亜硝酸（mg/L）が多い＝菌の手が回っていない
  const foam = air ? Math.max(0, Math.min(1, (load - 0.4) * 1.5 + cloud * 0.7 + nn * 0.8 + dirt * 0.3)) : 0;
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
  // 水：上ほど明るい。白濁は乳白へ、アオコは緑へ、汚れ・酸欠は暗い茶へ寄せる
  const wTint = c => { let w = c; if (green > 0.02) w = zenMix(w, '#3f6a2c', green * 0.7); if (cloud > 0.02) w = zenMix(w, '#7f9a98', cloud * 0.6); if (dirt > 0.05 || ax > 0.2) w = zenMix(w, '#2b261c', Math.min(0.6, dirt * 0.4 + (air ? 0 : ax * 0.3))); return w; };
  const WC = [wTint('#1d4a57'), wTint('#163f4b'), wTint('#11313b')];
  R(CH_X0, CH_Y0, W0, 20, WC[0]); R(CH_X0, CH_Y0 + 20, W0, 30, WC[1]); R(CH_X0, CH_Y0 + 50, W0, H0 - 50, WC[2]);
  const surf = wTint('#4f97a0');
  for (let x = CH_X0; x < CH_X1; x++) { const wv = Math.round(Math.sin(x * 0.4 + t * (air ? 3 + 3 * ap : 1.5)) * (air ? 0.4 + 0.6 * ap : 0.3)); R(x, CH_Y0 + wv, 1, 1, surf); }
  // エアストーンと管
  const cx = (CH_X0 + CH_X1) / 2; R(cx - 6, CH_Y1 - 3, 12, 3, '#3a4248'); R(cx - 6, CH_Y1 - 3, 12, 1, '#5c666c'); R(cx, CH_Y0 - 9, 1, H0 + 6, '#2a2f33');
  // ヘドロの層（底）：汚れがたまるほど厚い。上の縁はでこぼこ
  const slH = dirt > 0.12 ? (dirt - 0.12) * 14 + (air ? 0 : 1.5) : 0, X0 = CH_X0 * 2, X1 = CH_X1 * 2, YB = CH_Y1 * 2;
  if (slH > 0) { const sc = ax > 0.4 ? '#1d1a15' : '#3a2f22', sh = ax > 0.4 ? '#2b261d' : '#4e3f2c';
    for (let x = X0; x < X1; x += 2) { const h = Math.round(slH * 2 * (0.75 + 0.5 * chpxHash(x * 0.37))); R2(x, YB - h, 2, h, sc); R2(x, YB - h, 2, 1, sh); } }
  // 流れの筋：ポンプが回っていると、入りの管から水が入り、出の管へ抜ける。汚れた水は茶色い筋
  if (pump) { const sc = dirt > 0.3 ? '#8a7350' : '#6fb2bb';
    for (let k = 0; k < 7; k++) { const ph = (t * (0.6 + 0.6 * pf) + k / 7) % 1, x = X0 + 2 + ph * 46 * (0.6 + 0.4 * pf), y = 54 + (k % 3) * 2 + Math.sin(ph * 6 + k) * 1.5; R2(x, y, 5 - ph * 4, 1, sc); }
    for (let k = 0; k < 5; k++) { const ph = (t * (0.6 + 0.6 * pf) + k / 5) % 1, x = X1 - 34 + ph * 32, y = 62 + (k % 3) * 2 - ph * 2; R2(x, y, 1 + ph * 4, 1, sc); } }
  // 泡（真ん中を上る）：エアの強さで数と勢いが変わる。細かいドットで丸く
  if (air) { const n = Math.round(1 + 3 * ap); if (CHPX.bub.length < 40 + 110 * ap) for (let k = 0; k < n; k++) CHPX.bub.push({ x: cx - 5 + Math.random() * 10, y: CH_Y1 - 4, r: Math.random() < 0.25 ? 3 : Math.random() < 0.5 ? 2 : 1 }); }
  CHPX.bub = CHPX.bub.filter(b => { b.y -= dt * (22 + b.r * 7) * (0.6 + 0.6 * ap); b.x += Math.sin(b.y * 0.3 + b.r) * 0.3 + (b.x - cx) * dt * 0.5; return b.y > CH_Y0 + 1 + foam * 4; });
  const bc = cloud > 0.4 ? '#b9cfcf' : '#9fd0d6';
  for (const b of CHPX.bub) { const x = Math.round(b.x * 2), y = Math.round(b.y * 2);
    if (b.r === 1) R2(x, y, 1, 1, '#7fbac2'); else if (b.r === 2) { R2(x, y, 2, 2, '#6fa9b2'); R2(x, y, 1, 1, bc); } else { R2(x + 1, y, 2, 4, '#6fa9b2'); R2(x, y + 1, 4, 2, '#6fa9b2'); R2(x + 1, y + 1, 1, 1, '#d6eef0'); } }
  // 酸欠のガス：エアが止まって長いと、底から大きめの泡がたまにぽこっと上がる
  if (!air && ax > 0.4 && Math.random() < dt * ax * 1.5 && CHPX.gas.length < 6) CHPX.gas.push({ x: CH_X0 + 4 + Math.random() * (W0 - 8), y: CH_Y1 - 6 - slH / 2 });
  CHPX.gas = CHPX.gas.filter(b => { b.y -= dt * 9; b.x += Math.sin(b.y * 0.5) * 0.1; return b.y > CH_Y0 + 1; });
  for (const b of CHPX.gas) { const x = Math.round(b.x * 2), y = Math.round(b.y * 2); R2(x + 1, y, 3, 5, '#5a6a62'); R2(x, y + 1, 5, 3, '#5a6a62'); R2(x + 1, y + 1, 1, 1, '#a4b2a6'); }
  // チップ：流れ（真ん中で上へ、壁ぞいに下へ。左右2つの渦）。エアが止まると沈む。弱いと回りきれないチップが底に寝る
  for (const c of CHPX.chips) {
    const up = air && c.lazy < 0.15 + ap * 0.95; // このチップは浮いて回れるか
    if (up) {
      if (c.r == null) { c.side = c.x < cx ? -1 : 1; c.r = Math.sqrt(Math.random()) * 1.25; c.th = Math.random() * 6.28; }
      c.th += dt * (0.9 + 0.5 * c.d) * (0.45 + 0.55 * ap) / (0.4 + c.r); c.r = Math.max(0.02, Math.min(1.25, c.r + (Math.random() - 0.5) * dt * 1.2)); // 輪をときどき乗り換える（ぐしゃぐしゃに混ざる）
      const ox = W0 / 4, oy = H0 / 2, ccx = CH_X0 + (c.side < 0 ? ox : 3 * ox), wob = Math.sin(t * 2.6 + c.d * 50) * 3;
      const yr = 0.45 + 0.55 * ap; // 弱いエアでは渦が低い（上まで持ち上がらない）
      const tx = ccx - c.side * Math.cos(c.th) * (ox + 2) * c.r + wob, ty = CH_Y1 - (H0 - oy) * yr - Math.sin(c.th) * (oy - 2) * c.r * yr + Math.cos(t * 2.1 + c.d * 70) * 2;
      c.vx = (tx - c.x) * 4; c.vy = (ty - c.y) * 4; }
    else { c.vx *= 1 - dt * 2; c.vy += (14 - c.vy) * dt * 1.5; c.r = null; }
    c.x += c.vx * Math.min(dt, 0.2); c.y += c.vy * Math.min(dt, 0.2);
    if (c.x < CH_X0 + 2) { c.x = CH_X0 + 2; c.vx = Math.abs(c.vx) * 0.3; } if (c.x > CH_X1 - 4) { c.x = CH_X1 - 4; c.vx = -Math.abs(c.vx) * 0.3; }
    if (c.y < CH_Y0 + 3) { c.y = CH_Y0 + 3; c.vy = Math.abs(c.vy) * 0.3; }
    const bot = CH_Y1 - 4 - slH / 2; if (c.y > bot) { c.y = bot; c.vy = 0; }
  }
  if (!air || ap < 0.9) { // 底に積もる：重なったら上へずらす（沈んだチップだけ）
    const cols = {}, bot = CH_Y1 - 4 - slH / 2; CHPX.chips.filter(c => c.r == null).sort((a, b) => b.y - a.y).forEach(c => { if (c.y < bot - 12) return; const k = Math.round(c.x / 3), top = cols[k] ?? bot; if (c.y > top) c.y = top; cols[k] = c.y - 1.35; }); }
  const sheet = chpxSprite(film, dirt, Math.max(0, ax - 0.15));
  for (const c of CHPX.chips) { // 回転で見え方が4通り
    c.sp = (c.sp + (c.r != null ? (Math.abs(c.vx) + Math.abs(c.vy)) * dt * 0.5 : 0)) % 4; const s = c.r != null ? c.sp | 0 : (c.vr === 0 ? 0 : 2);
    g2.drawImage(sheet, s * 9, c.vr * 9, 9, 9, Math.round(c.x * 2) - 1, Math.round(c.y * 2) - 1, 9, 9);
  }
  // 浮きかす：汚れているほど多い。エアがあれば流れに乗って回り、無ければゆっくり沈む
  const nf = Math.round(dirt * 70);
  for (let i = 0; i < nf; i++) { const f = CHPX.flocs[i];
    if (air) { const side = f.x < cx ? -1 : 1, ccx = CH_X0 + (side < 0 ? W0 / 4 : 3 * W0 / 4), oy = CH_Y0 + H0 / 2, dx = f.x - ccx, dy = f.y - oy, d = Math.max(4, Math.hypot(dx, dy));
      f.x += (side * dy / d * 14 + (Math.random() - 0.5) * 6) * dt * ap; f.y += (-side * dx / d * 14 + (Math.random() - 0.5) * 6) * dt * ap; }
    else f.y += dt * (1 + f.k * 2);
    if (f.x < CH_X0 + 1 || f.x > CH_X1 - 2) f.x = CH_X0 + 2 + Math.random() * (W0 - 4); if (f.y < CH_Y0 + 2) f.y = CH_Y0 + 3; if (f.y > CH_Y1 - 2 - slH / 2) { if (air) f.y = CH_Y0 + 4 + Math.random() * (H0 - 8); else f.y = CH_Y1 - 2 - slH / 2; }
    const x = Math.round(f.x * 2), y = Math.round(f.y * 2); R2(x, y, f.k < 0.3 ? 2 : 1, 1, f.k < 0.5 ? '#5e4a30' : '#7a6243'); }
  // 濁り：チップの上から乳白・緑をうすくかける（濁るほど霞む）
  if (cloud > 0.05 || green > 0.05) { g2.fillStyle = `rgba(${Math.round(150 - green * 80)},${Math.round(175 + green * 10)},${Math.round(170 - green * 90)},${Math.min(0.55, cloud * 0.45 + green * 0.35).toFixed(2)})`; g2.fillRect(X0, CH_Y0 * 2 + 2, X1 - X0, YB - CH_Y0 * 2 - 2); }
  // 水面の泡：負荷が菌の手に余ると立つ。若い槽は白、育った槽は茶色。エアの勢いで揺れる
  if (foam > 0.03) { const fc = zenMix('#e4ece8', '#b49a6c', Math.min(1, film * 0.9 + dirt * 0.4)), fd = zenMix(fc, '#3a3226', 0.35), hgt = 2 + foam * 16;
    for (let x = X0; x < X1; x += 2) { const h = chpxHash(x * 0.71), hh = Math.round(hgt * (0.4 + 0.6 * h) * (0.8 + 0.2 * Math.sin(t * 3 * ap + x * 0.3)) * (h < foam * 1.4 ? 1 : 0.3));
      if (hh <= 0) continue; const y0 = CH_Y0 * 2 + 2 - Math.round(hh * 0.6); R2(x, y0, 2, hh, fc); R2(x, y0, 1, 1, '#f4f8f4'); if (h > 0.6) R2(x + (h > 0.8 ? 1 : 0), y0 + hh - 1, 1, 1, fd); } }
  // ふた：上の締め輪のさらに上に、のぞき込むロボの影（少しだけ）
  R(0, 0, 192, 2, '#0e1316');
  const c = CHPX.cv, G = CHPX.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(CHPX.off, 0, 0, c.width, c.height); G.drawImage(F.c, 0, 0, c.width, c.height);
  if (S.outage) { G.fillStyle = 'rgba(4,6,12,0.45)'; G.fillRect(0, 0, c.width, c.height); } // 停電：部屋の灯りが落ちる
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) { const st = [film < 0.15 ? 'チップはまだ白い' : film < 0.6 ? 'チップに菌の膜が付いてきた' : 'チップは菌の膜で茶色い'];
    st.push(S.outage ? '停電でエアが止まって沈んでいる' : !air ? 'エアが止まって沈んでいる' : ap < 0.6 ? 'エアが弱く底に寝たチップがある' : 'エアで転がっている');
    if (dirt > 0.35) st.push('汚れがたまっている'); if (ax > 0.5 && !air) st.push('底が黒ずんできた'); if (foam > 0.3) st.push('水面が泡立っている'); if (cloud > 0.3) st.push('水が白く濁っている');
    nm.textContent = `バイオチップ槽　${st.join('・')}　（タップで全景へ）`; }
}
(function chpxLoop(time) { requestAnimationFrame(chpxLoop); if (!CHPX.cv || CHPX.cv.hidden || !S) return; if (time - CHPX.last < 50) return; CHPX.last = time; chpxDraw(time); })(0);
