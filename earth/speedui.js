// 速さボタン（2026-12-12）：本編は 一時停止／1×／2×／次の決断まで。一時停止は RT（本編では時間を進めない。聞かれたとき・困ったことが起きたときもここに落ちる）
// どれだけ速いかは、日付の行に「1日 ≈ 3分」のように出す
{ const _l = speedLabel; speedLabel = function (v) { if (!(S && isMain(S))) return _l(v); const su = S.setup && !S.setup.done; /* 据え付け中は時計が実時間で動くので、左は「実時間」 */ return v === RT ? (su ? '▶ 実時間' : '❚❚ 停止') : v === FF ? '1×' : v === FFX ? '3×' : v === FFX3 ? '9×' : v === FFX4 ? '30×' : v === FFX5 ? '90×' : v === FFX6 ? '180×' : v === NEXT ? '次の決断まで »' : _l(v); }; }
function speedPace(v) {  if (S && S.setup && !S.setup.done) return '据え付けのあいだ、時計は実時間。速さはロボの手の速さだけ'; return v === RT ? '止まっています' : v === FF ? '1日 ≈ 3分' : v === FFX ? '1日 ≈ 1分' : v === FFX3 ? '1日 ≈ 20秒' : v === FFX4 ? '1日 ≈ 6秒' : v === FFX5 ? '1日 ≈ 2秒' : v === FFX6 ? '1日 ≈ 1秒' : v === FF2 ? '1日 ≈ 20秒' : v === FF3 ? '1日 ≈ 5秒' : v === NEXT ? '次に聞かれるまで飛ばす' : ''; }
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !S.hold) { const t = speedPace(speed); const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i); if (t && j > 0) html = html.slice(0, j + 6) + `<div class="pace">${t}</div>` + html.slice(j + 6); }
  return _p(id, html); }; }
{ const css = document.createElement('style'); css.textContent = `body.cards #cd-date .pace { grid-column: 1 / -1; font-size: 11px; color: #8a959b; text-align: right; margin: 2px 2px 0; }
body.cards #cd-date .sp5 button { font-size: 13px; }
body.cards #cd-date .sp5 button[data-sp="next"] { white-space: nowrap; letter-spacing: 0; }`; document.head.appendChild(css); }
// ---- おまかせ（2026-12-12）：右端のボタン。押すとロボが決めごとを自分の標準で答えて回し続ける、眺めるためのモード ----
// ・速さはそのまま選べる（入れたとき止まっていたら1×）。止めたいときは停止。聞かれても止まらず、困ったことが起きても進み続ける
// ・ロボの標準：試験紙7日おき・水換え14日（硝酸が高い知らせのときはその数字）・排泥ヘドロ20%・pHの粉は交互に10日おき・鉄14日おき・LED6〜18時
//   お金のかかる買い足し（設備・太陽光・増設）は断る。ほかは黄色の答え
// ・おまかせのあいだ、評判は79で頭打ち（クリアの80には届かない）。勉強したい人は自分でロボに指示を出す
const AUTO = { on: false, last: null, n: 0, spd: null, paused: false, said: false };
const AUTO_PRESET = { strip: () => ({ d: 7 }), iron: () => ({ d: 14 }), drain: () => ({ d: 20, dd: 0 }), led: () => ({ d: 6, d2: 18, on: true }) };
const AUTO_NO = ['equip', 'solar', 'solarup', 'expand', 'xp'];
function autoPrep(a) {
  if (a.id === 'wc') ROBOT.de = { d: a.sug || 14 };
  else if (a.id === 'powder') ROBOT.pe = { kind: 'alt', d: 10, m: 1 };
  else if (AUTO_PRESET[a.id]) ROBOT.de = AUTO_PRESET[a.id]();
}
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !(S.setup && !S.setup.done) && !S.hold) {
    const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i);
    if (j > 0) html = html.slice(0, j) + `<button data-auto="1" aria-pressed="${AUTO.on}">おまかせ</button>` + html.slice(j);
  }
  return _p(id, html); }; }
function autoOff(why) { if (!AUTO.on) return; AUTO.on = false; AUTO.last = null; if (why && S) addLog(S, why, 'info'); if (typeof cardsRender === 'function') cardsRender(true); }
document.addEventListener('click', e => {
  const a = e.target.closest('#cd-date button[data-auto]');
  if (a) { if (AUTO.on) autoOff(); else { AUTO.on = true; AUTO.n = 0; AUTO.paused = false; if (typeof ROBOT === 'object') ROBOT.resume = null; if (speed === RT) setSpeed(FF); AUTO.spd = speed; if (S) addLog(S, 'おまかせにしました。ロボが自分の標準で決めて回します。おまかせのあいだ、評判は80に届きません。', 'info'); }
    if (typeof cardsRender === 'function') cardsRender(true); return; }
  const b = e.target.closest('#cd-date button[data-sp]');
  if (b && AUTO.on) { const v = spOf(b); AUTO.paused = v === RT; if (v !== RT) AUTO.spd = v; }
}, true);
setInterval(() => { try {
  if (!AUTO.on || !S || !isMain(S) || S.over || (S.setup && !S.setup.done)) return;
  const R = S.rb, a = R && R.asks && R.asks[0];
  if (a) {
    const box = document.getElementById('cd-ask'); if (!box || box.hidden) return;
    if (AUTO.last === a) { if (++AUTO.n > 6) { autoOff('おまかせを止めました（ロボが答えを選べない質問が来たため）。'); return; } } else { AUTO.last = a; AUTO.n = 0; autoPrep(a); ROBOT.uiKey = null; rbRender(); return; }
    const no = AUTO_NO.includes(a.id) && (box.querySelector('button[data-rb="later"]') || box.querySelector('button[data-rb$="no"]'));
    const b = no || box.querySelector('button.go:not([disabled])') || box.querySelector('button[data-rb="later"]');
    if (!b) { autoOff('おまかせを止めました（ロボが答えを選べない質問が来たため）。'); return; }
    b.click(); return;
  }
  if (speed === RT && !AUTO.paused) { if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(AUTO.spd || FF); }
} catch (e) { console.warn(e); } }, 250);
// おまかせのあいだは評判79で頭打ち
{ const _t = tick; tick = function (S2) { const r = _t.apply(this, arguments); if (AUTO.on && S2 === S && S2.rep > 79) { S2.rep = 79; if (!AUTO.said) { AUTO.said = true; addLog(S2, '評判が79まで来ました。おまかせのあいだは、ここから上がりません（80でクリア）。自分でロボに指示を出すと上を目指せます。', 'info'); } } return r; }; }
{ const _sp = speedPace; speedPace = function (v) { const t = _sp(v); return typeof AUTO === 'object' && AUTO.on ? 'おまかせ中' + (t ? '・' + t : '') : t; }; }
