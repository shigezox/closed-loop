// ===== ロボット（2026-12-09）— 作業はロボット、判断は人（docs/ロボット設計_20261209.md） =====
// ロボットは判断しない。分析もしない。決まった時刻に決まったことをして、決まっていないことは聞いてくる。
// 聞かれたら実時間に落ちる。「次まで」は次に聞かれるまで一番速く進む。
// いまは給餌だけ：最初に「何時に何g」を聞き、7日ごとに魚を量って「このままでいいか」を聞く。
const ROBOT = { next: false, q: [], cur: null, x: null, dir: 1, walkT: 0, cut: null, uiKey: '', edit: null, follow: 0 };
function rbOn(S) { return !!S && isMain(S); }
function rbOf(S) { if (!S.rb) S.rb = { asks: [], feedT: null, quietWeigh: false, weighT: null, weighBio: null }; return S.rb; }
function rbBio(S) { return S.fish.filter(f => !f.dead).reduce((a, f) => a + f.w, 0); }
function rbKg(g) { return g >= 1000 ? (g / 1000).toFixed(1) + 'kg' : Math.round(g) + 'g'; }
function rbAsk(S, id, data) { const R = rbOf(S); if (R.asks.some(a => a.id === id)) return; R.asks.push(Object.assign({ id, t: S.t }, data || {})); }
// 聞かれたら実時間に落とす（「次まで」もここで止まる）
function rbHalt() { ROBOT.next = false; if (typeof setSpeed === 'function') setSpeed(RT); }
// ---- 毎時：決まりごとどおりに動き、決まっていないことは聞く ----
function rbTick(S) {
  if (!rbOn(S)) return; const R = rbOf(S), n0 = R.asks.length, h = hourOf(S);
  if (R.feedT == null) rbAsk(S, 'feed');
  else if (R.feedT.includes(h) && S.feederG > 0.005) rbTask('feed');
  // 7日ごとに魚を量る（事実を報告し、餌をこのままにするか聞く）
  if (R.weighT == null) { R.weighT = S.t; R.weighBio = rbBio(S); }
  if (S.t - R.weighT >= 24 * 7 && h === 9) { const bio = rbBio(S), n = S.fish.filter(f => !f.dead).length; rbTask('weigh');
    if (R.quietWeigh) addLog(S, `ロボ：魚を量りました。${n}匹・総重量 ${rbKg(bio)}（7日前 ${rbKg(R.weighBio || 0)}）。`, 'info');
    else rbAsk(S, 'weigh', { bio, prev: R.weighBio || 0, n });
    R.weighT = S.t; R.weighBio = bio; }
  if (R.asks.length > n0) rbHalt();
}
// 給餌の時刻：ロボットが居れば決めた時刻（決まるまでは出さない）、居なければ従来どおり8時と17時
function rbFeedHour(S, h) { if (rbOn(S) && S.rb) return !!(S.rb.feedT && S.rb.feedT.includes(h)); return h === 8 || h === 17; }
{ const _tick = tick; tick = function (S2) { _tick(S2); try { if (S2 === S && !S2.safe) rbTick(S2); else if (S2 === S) rbTickQuiet(S2); } catch (e) { console.warn(e); } }; }
function rbTickQuiet(S) { const R = rbOf(S), n0 = R.asks.length; ROBOT.q.length = 0; rbTick(S); ROBOT.q.length = 0; if (R.asks.length > n0) S._askStop = true; } // 留守中の巻き戻し：動きは見せず、聞かれたらそこで止める

// ---- 作業の動き（見た目だけ。効き目は時刻ちょうどに出ている） ----
function rbTask(kind) { if (typeof speed !== 'undefined' && speed > FF3 + 0.01) return; if (ROBOT.q.length < 4) ROBOT.q.push({ kind }); }
function rbHome(L) { return L.sep + 1.1; } // 待つ場所：分離層とベッドの間
function rbTargetX(kind) { const L = ZEN.L || zenLayout(); if (kind === 'feed' || kind === 'weigh') return L.tanks[0] + 1.25; return rbHome(L); }
function rbStep(dt) {
  const L = ZEN.L || zenLayout(), home = rbHome(L), fast = speed === RT ? 1 : 4;
  if (ROBOT.x == null) ROBOT.x = home;
  if (!ROBOT.cur && ROBOT.q.length) ROBOT.cur = Object.assign(ROBOT.q.shift(), { ph: 'go', w: 0 });
  const c = ROBOT.cur, tx = c ? (c.ph === 'back' ? home : rbTargetX(c.kind)) : home, d = tx - ROBOT.x, v = 1.2 * fast * dt;
  if (Math.abs(d) > 0.02) { ROBOT.x += Math.sign(d) * Math.min(Math.abs(d), v); ROBOT.dir = Math.sign(d); ROBOT.walkT += dt * fast; ROBOT.pose = 'walk'; }
  else if (c && c.ph === 'go') { c.ph = 'work'; c.w = 0; ROBOT.dir = -1; if (speed === RT && c.kind === 'feed') ROBOT.cut = { kind: 'feed', t0: performance.now() / 1000 }; }
  else if (c && c.ph === 'work') { c.w += dt * fast; ROBOT.pose = 'work'; if (c.w > (c.kind === 'feed' ? 4.2 : 2.5)) c.ph = 'back'; }
  else if (c && c.ph === 'back') { ROBOT.cur = null; ROBOT.pose = 'idle'; ROBOT.dir = -1; }
  else ROBOT.pose = 'idle';
}
// 全景にロボットを描く（zen.js から呼ぶ）。昔ながらの缶のロボット：丸い頭に大きな目のランプ、アンテナ、樽の胴、蛇腹の腕、短い脚
const RBP = { b: ['#2c3532', '#46574f', '#67806f', '#90a896', '#c3d3c2'], rust: '#8f4a2c', eye: '#ffd76a', dark: '#141816' };
function zenRobot(Rc, box, shadow, lights, m, F, t) {
  if (!rbOn(S)) return; const now = performance.now() / 1000, dt = Math.min(0.1, now - (ROBOT.lt || now)); ROBOT.lt = now; rbStep(dt);
  const x = Math.round(m(ROBOT.x)), d = ROBOT.dir || -1, P = RBP.b, walk = ROBOT.pose === 'walk', bob = walk ? (Math.sin(ROBOT.walkT * 9) > 0 ? 1 : 0) : 0, y = F - 50 - bob;
  const X = (dx, w) => d > 0 ? x + dx : x - dx - w; // dx は前向きを正に
  const B = (dx, dy, w, h, c) => Rc(X(dx, w), y + dy, w, h, c);
  shadow(x - 8, 16, 0.35);
  // 脚：左右交互
  const s = walk ? Math.round(Math.sin(ROBOT.walkT * 9) * 2) : 0;
  B(-5 + s, 38, 4, 10 + bob, P[1]); B(1 - s, 38, 4, 10 + bob, P[2]); B(-6 + s, 47 + bob, 7, 3, RBP.dark); B(0 - s, 47 + bob, 7, 3, RBP.dark);
  // 胴：樽。上下に縁、リベット、胸に3つの灯
  B(-9, 18, 18, 21, P[2]); B(-9, 18, 3, 21, P[1]); B(6, 18, 3, 21, P[3]); B(-9, 18, 18, 1, P[4]); B(-9, 38, 18, 1, P[0]); B(-9, 28, 18, 1, P[1]);
  for (const ry of [20, 36]) for (const rx of [-7, -2, 3]) B(rx, ry, 1, 1, P[4]);
  B(-5, 22, 10, 5, P[0]); const blink = Math.floor(t * 2) % 3;
  ['#ff5a3a', '#8cf06a', '#ffb84a'].forEach((col, k) => { if (k === blink || ROBOT.pose === 'work') lights.push([X(-4 + k * 3, 2), y + 24, 2, 1, col, 1]); else B(-4 + k * 3, 24, 2, 1, P[1]); });
  B(-9, 32, 4, 2, RBP.rust); // 錆
  // 首と頭：丸い頭に大きな目
  B(-2, 15, 4, 3, P[1]); B(-7, 4, 14, 11, P[2]); B(-6, 3, 12, 1, P[3]); B(-7, 4, 2, 11, P[1]); B(5, 5, 2, 10, P[3]); B(-6, 14, 12, 1, P[0]);
  lights.push([X(1, 3), y + 7, 3, 3, RBP.eye, 2]); B(-4, 7, 3, 3, P[0]); B(-3, 8, 1, 1, '#e0c060'); // 目（前の目が光る）
  B(-3, 12, 7, 1, P[0]); for (let k = 0; k < 3; k++) B(-2 + k * 2, 12, 1, 1, P[3]); // 口の格子
  B(-1, -2, 1, 6, P[0]); if (Math.floor(t * 1.5) % 2) lights.push([X(-2, 3), y - 4, 3, 2, '#ff5a3a', 2]); else B(-2, -4, 3, 2, RBP.rust); // アンテナ
  // 腕：蛇腹。作業中は前へ伸ばして傾ける
  const work = ROBOT.pose === 'work', reach = work ? 9 + Math.round(Math.sin(t * 4)) : 0;
  if (work) { for (let k = 0; k < 4 + reach / 3; k++) B(7 + k * 2, 21 - Math.min(4, k), 2, 3, k % 2 ? P[1] : P[3]); B(15 + reach / 2, 15, 4, 4, P[0]); B(18 + reach / 2, 14, 2, 2, RBP.rust); }
  else for (let k = 0; k < 6; k++) B(8, 20 + k * 2 + (walk ? -s / 2 : 0), 3, 2, k % 2 ? P[1] : P[3]);
  B(8, 31 + (work ? -10 : 0), 3, 3, P[0]); // はさみの手
  // 全景はロボットを追って横に送る（指で動かしたら5秒は追わない）
  if (ZEN.wrap && Date.now() > ROBOT.follow && ROBOT.cur) { const c = ZEN.cv, sc = c.clientWidth / ZEN.W, want = x * sc - ZEN.wrap.clientWidth / 2; if (Math.abs(ZEN.wrap.scrollLeft - want) > 4) ZEN.wrap.scrollLeft += (want - ZEN.wrap.scrollLeft) * 0.15; }
}

// ---- 作業のアップ：ロボットの肩越し（アナザーワールド風のべた塗りの多角形）。いまは給餌だけ ----
const CUT = { cv: null, g: null, off: null, og: null, W: 192, H: 108 };
function cutEnsure() {
  if (CUT.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;left:0;right:0;margin:0 auto;z-index:3;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;transition:opacity .35s'; c.style.opacity = '0';
  vis.appendChild(c); CUT.cv = c; CUT.g = c.getContext('2d'); const o = document.createElement('canvas'); o.width = CUT.W; o.height = CUT.H; CUT.off = o; CUT.og = o.getContext('2d');
}
function cutDraw(now) {
  cutEnsure(); const c = CUT.cv; if (!c) return; const k = ROBOT.cut;
  if (!k || !rbOn(S) || now - k.t0 > 4.6) { if (k && now - k.t0 > 4.6) ROBOT.cut = null; c.style.opacity = '0'; return; }
  const vis = document.getElementById('cd-vis'), wrap = ZEN.wrap; if (!wrap) return;
  const ch = wrap.clientHeight, cw = Math.round(ch * CUT.W / CUT.H), dpr = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; }
  c.style.top = wrap.offsetTop + 'px'; c.style.opacity = now - k.t0 > 4.1 ? '0' : '1';
  const g = CUT.og, t = now - k.t0, W = CUT.W, H = CUT.H;
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  // 奥：ハウスの屋根の骨と、暗いフィルム
  g.fillStyle = '#1b2427'; g.fillRect(0, 0, W, H); poly([0, 0, W, 0, W, 30, 0, 44], '#263236');
  for (let i = 0; i < 6; i++) poly([20 + i * 34, 0, 23 + i * 34, 0, 10 + i * 40, 44, 7 + i * 40, 44], '#33424a');
  // IBCの上の口を斜め上から：白い縁、籠の格子、水面
  poly([30, 46, 172, 40, 186, 96, 18, 104], '#9fadb3'); poly([36, 50, 166, 45, 178, 92, 26, 98], '#c3cecf');
  poly([42, 54, 160, 50, 170, 88, 34, 93], '#123a49'); poly([42, 54, 160, 50, 163, 60, 40, 64], '#1b5262');
  for (let i = 0; i <= 6; i++) { const u = i / 6; poly([30 + u * 142, 46 - u * 6, 31 + u * 142, 46 - u * 6, 19 + u * 167, 104 - u * 8, 18 + u * 167, 104 - u * 8], '#65727c'); }
  // 餌：手（すくい）から粒の筋が落ち、水面に散る
  const tilt = Math.min(1, Math.max(0, (t - 0.6) / 0.6)), pour = t > 1 && t < 3;
  const sx = 140 - tilt * 6, sy = 30 + tilt * 4;
  if (pour) for (let i = 0; i < 22; i++) { const ph = ((t * 2.2 + i / 22) % 1), x = sx - 6 - ph * 22 + Math.sin(i * 3) * 4, y = sy + 6 + ph * 40; g.fillStyle = '#a8743a'; g.fillRect(x | 0, y | 0, 1, 1); }
  const nP = Math.min(40, Math.round(Math.max(0, t - 1.1) * 20)); for (let i = 0; i < nP; i++) { const x = 70 + scpxHash(i + 900) * 70, y = 62 + scpxHash(i + 901) * 20; g.fillStyle = '#c98a3a'; g.fillRect(x | 0, y | 0, 1, 1); }
  // 魚：粒に寄ってきて、水面を割って口を開ける（暗い背と、跳ねる白）
  for (let i = 0; i < 9; i++) { const ph = t - 1.3 - i * 0.18; if (ph < 0) continue; const x = 74 + scpxHash(i + 950) * 66 + Math.sin(t * 3 + i) * 3, y = 72 + scpxHash(i + 960) * 14, up = Math.max(0, Math.sin(ph * 4));
    poly([x - 7, y + 2, x, y - 2 - up * 2, x + 7, y + 1, x, y + 4], '#3f4e4a'); if (up > 0.6) { g.fillStyle = '#dfe6e3'; g.fillRect((x - 3) | 0, (y - 3) | 0, 6, 1); g.fillRect((x - 5) | 0, (y - 1) | 0, 1, 1); g.fillRect((x + 5) | 0, (y - 1) | 0, 1, 1); } }
  // 手前：ロボットの肩と頭の影（大きな丸）、伸ばした蛇腹の腕とすくい
  poly([0, 108, 0, 64, 18, 52, 44, 50, 62, 60, 70, 108], '#0d1112'); poly([8, 64, 22, 56, 40, 54, 52, 60, 30, 70], '#1d2624');
  g.fillStyle = '#0d1112'; g.beginPath(); g.arc(30, 40, 22, 0, 7); g.fill(); g.fillStyle = '#2b3633'; g.beginPath(); g.arc(36, 34, 14, 3.6, 5.6); g.fill(); // 頭の照り
  g.fillStyle = '#ffd76a'; g.fillRect(48, 38, 3, 3); // 目の灯が漏れる
  const ax = 60, ay = 66; for (let i = 0; i < 7; i++) { const u = i / 7, x = ax + (sx - ax) * u, y = ay + (sy - ay) * u; poly([x - 3, y - 2, x + 3, y - 3, x + 4, y + 2, x - 2, y + 3], i % 2 ? '#2c3532' : '#46574f'); }
  poly([sx - 8, sy - 2 + tilt * 3, sx + 6, sy - 4, sx + 8, sy + 4, sx - 6, sy + 6 + tilt * 4], '#67806f'); poly([sx - 7, sy + tilt * 3, sx + 5, sy - 2, sx + 5, sy + 1, sx - 6, sy + 3 + tilt * 3], '#a8743a');
  // 上下の黒い帯（映画のように）
  g.fillStyle = '#000'; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
  const G = CUT.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(CUT.off, 0, 0, c.width, c.height);
}
(function cutLoop() { requestAnimationFrame(cutLoop); if (!S || !CARDS.on) return; try { cutDraw(performance.now() / 1000); } catch (e) { console.warn(e); } })();

// ---- 聞く札（日付の下） ----
const RB_TIMES = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
function rbCss() { if (document.getElementById('rbcss')) return; const st = document.createElement('style'); st.id = 'rbcss'; st.textContent = `
body.cards .c-date .sp5 { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, 1fr); } body.cards .c-date .sp5 button { white-space: nowrap; padding: 5px 2px; }
body.cards .c-date .e .m { color: #e6e9ea; font-size: 13px; }
body.cards .c-ask { border-color: #6a5a2a; background: #1c1a12; position: sticky; top: 0; z-index: 16; }
body.cards .c-ask .who { font: 700 11px var(--f-num, ui-monospace, monospace); color: #e0c060; letter-spacing: .1em; margin-bottom: 4px; }
body.cards .c-ask .q { font-size: 14px; line-height: 1.5; margin-bottom: 6px; } body.cards .c-ask .fact { font-size: 12px; color: #b9b29a; margin-bottom: 8px; }
body.cards .c-ask .row { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; align-items: center; }
body.cards .c-ask .row button, body.cards .c-ask .opts button { background: #262418; border: 1px solid #4a4428; color: #e6e1cc; border-radius: 8px; padding: 6px 9px; font: 700 12px var(--f-num, ui-monospace, monospace); }
body.cards .c-ask .row button[aria-pressed="true"] { background: #e0c060; color: #1a1608; border-color: #e0c060; }
body.cards .c-ask .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; } body.cards .c-ask .opts button { padding: 10px; font-size: 13px; }
body.cards .c-ask .opts button.go { background: #e0c060; color: #1a1608; border-color: #e0c060; }
body.cards .c-ask .num { font: 700 16px var(--f-num, ui-monospace, monospace); min-width: 64px; text-align: center; }
body.cards .c-ask label.q2 { display: flex; gap: 6px; align-items: center; font-size: 12px; color: #b9b29a; margin: 2px 0 8px; }
`; document.head.appendChild(st); }
function rbEditInit(S) { const R = rbOf(S); ROBOT.edit = { times: (R.feedT || [8, 17]).slice(), g: Math.max(1, Math.round(S.feederG || 10)) }; }
function rbHtml(S) {
  const R = rbOf(S), a = R.asks[0]; if (!a) return '';
  const n = S.fish.filter(f => !f.dead).length, bio = rbBio(S), more = R.asks.length > 1 ? `（ほかに${R.asks.length - 1}件）` : '';
  const head = `<div class="who">ロボより${more}</div>`;
  const editor = () => { const E = ROBOT.edit; return `<div class="row">${RB_TIMES.map(h => `<button data-rbt="${h}" aria-pressed="${E.times.includes(h)}">${h}時</button>`).join('')}</div>
    <div class="row">1回 <button data-rbg="-1">−</button><span class="num">${E.g}g</span><button data-rbg="1">＋</button>　1日 ${E.g * E.times.length}g</div>`; };
  if (a.id === 'feed') { if (!ROBOT.edit) rbEditInit(S);
    return head + `<div class="q">魚の餌、何時に何gにしますか？</div><div class="fact">いまの魚：${n}匹・総重量 ${rbKg(bio)}／餌の在庫 ${rbKg(S.inv.feed || 0)}</div>` + editor() +
      `<div class="opts"><button class="go" data-rb="feedok">これで頼む</button><button data-rb="later">今はやらない</button></div>`; }
  if (a.id === 'weigh') { const tm = (R.feedT || []).map(h => h + '時').join('・');
    if (ROBOT.edit) return head + `<div class="q">餌の時刻と量を変えます。</div><div class="fact">${n}匹・総重量 ${rbKg(a.bio)}（7日前 ${rbKg(a.prev)}）</div>` + editor() + `<div class="opts"><button class="go" data-rb="feedok">これで頼む</button><button data-rb="cancel">やめる</button></div>`;
    return head + `<div class="q">魚を量りました。${a.n}匹・総重量 ${rbKg(a.bio)}（7日前 ${rbKg(a.prev)}）。<br>餌はいま ${tm || 'なし'} に 各${Math.round(S.feederG)}g です。このままにしますか？</div>
      <label class="q2"><input type="checkbox" id="rbquiet"> 次回から量った結果だけ知らせて（聞かない）</label>
      <div class="opts"><button class="go" data-rb="keep">このまま</button><button data-rb="change">変える</button></div>`; }
  return '';
}
function rbRender() {
  if (!CARDS.on || !S) return; rbCss(); const cd = document.getElementById('cards'); if (!cd) return;
  let el = document.getElementById('cd-ask'); if (!el) { el = document.createElement('section'); el.className = 'card c-ask'; el.id = 'cd-ask'; el.hidden = true; const d = document.getElementById('cd-date'); d.after(el); }
  const html = rbOn(S) ? rbHtml(S) : ''; if (html !== ROBOT.uiKey) { ROBOT.uiKey = html; el.innerHTML = html; el.hidden = !html; }
}
setInterval(() => { try { rbRender(); } catch (e) { console.warn(e); } }, 250);
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S) return; const R = rbOf(S), a = R.asks[0], E = ROBOT.edit;
  if (b.dataset.rbt && E) { const h = +b.dataset.rbt, i = E.times.indexOf(h); if (i >= 0) E.times.splice(i, 1); else { E.times.push(h); E.times.sort((x, y) => x - y); } rbRender(); return; }
  if (b.dataset.rbg && E) { E.g = Math.max(1, Math.min(2000, E.g + +b.dataset.rbg)); rbRender(); return; }
  const v = b.dataset.rb; if (!a || !v) return;
  const done = () => { R.asks.shift(); ROBOT.edit = null; save(); rbRender(); if (typeof cardsRender === 'function') cardsRender(true); };
  if (v === 'feedok') { if (!E.times.length) { toast('時刻を1つ以上選んでください'); return; } R.feedT = E.times.slice(); S.feederG = E.g; addLog(S, `ロボ：餌は ${R.feedT.map(h => h + '時').join('・')} に各${E.g}g、ですね。`, 'info'); return done(); }
  if (v === 'later') { addLog(S, 'ロボ：わかりました。餌は出しません。また聞きます。', 'info'); R.asks.shift(); ROBOT.edit = null; R.laterAt = S.t; save(); rbRender(); return; }
  if (v === 'keep') { const q = document.getElementById('rbquiet'); if (q && q.checked) R.quietWeigh = true; return done(); }
  if (v === 'change') { rbEditInit(S); rbRender(); return; }
  if (v === 'cancel') { ROBOT.edit = null; rbRender(); return; }
});
// 「今はやらない」を選んだら、半日は聞かない
{ const _ask = rbAsk; rbAsk = function (S2, id, data) { const R = rbOf(S2); if (id === 'feed' && R.laterAt != null && S2.t - R.laterAt < 12) return; return _ask(S2, id, data); }; }
// 本編は全景だけ（左右の送りは無し）。全景を指で動かしたら、しばらくロボットを追わない
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; const vis = document.getElementById('cd-vis'); if (!vis) return; const main = rbOn(S);
  vis.querySelectorAll('.nav').forEach(b => b.hidden = main); const dots = vis.querySelector('.dots'); if (dots) dots.style.display = main ? 'none' : '';
  if (getComputedStyle(vis).position === 'static') vis.style.position = 'relative';
  if (ZEN.wrap && !ZEN.wrap._rb) { ZEN.wrap._rb = 1; ['touchstart', 'wheel', 'mousedown'].forEach(ev => ZEN.wrap.addEventListener(ev, () => { ROBOT.follow = Date.now() + 5000; }, { passive: true })); }
}; }
for (const id of ['ibc', 'bedpx', 'sep', 'bsf', 'scope']) { const c = CARD_CAMS.find(c => c.id === id); if (c) { const h0 = c.hide; c.hide = () => isMain(S) || (h0 ? h0() : false); } }
// 聞かれている間は実時間のまま（答えるまで進まない）
{ const _ss = setSpeed; setSpeed = function (v) { if (v > RT && S && rbOn(S) && S.rb && S.rb.asks.length) { if (typeof toast === 'function') toast('ロボが聞いています。答えると進めます'); v = RT; } return _ss(v); }; }
