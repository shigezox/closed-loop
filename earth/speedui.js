// 速さボタン（2026-12-12）：本編は 一時停止／1×／2×／次の決断まで。一時停止は RT（本編では時間を進めない。聞かれたとき・困ったことが起きたときもここに落ちる）
// どれだけ速いかは、日付の行に「1日 ≈ 3分」のように出す
{ const _l = speedLabel; speedLabel = function (v) { if (!(S && isMain(S))) return _l(v); const su = S.setup && !S.setup.done; /* 据え付け中は時計が実時間で動くので、左は「実時間」 */ return v === RT ? (su ? '▶ 実時間' : '❚❚ 停止') : v === FF ? '1×' : v === FFX ? '3×' : v === FFX3 ? '9×' : v === FFX4 ? '30×' : v === FFX5 ? '90×' : v === FFX6 ? '180×' : v === NEXT ? '次の決断まで »' : _l(v); }; }
function speedPace(v) { if (typeof AUTO === 'object' && AUTO.on) return '聞かれたら黄色の答えで進む・1日 ≈ 1秒'; if (S && S.setup && !S.setup.done) return '据え付けのあいだ、時計は実時間。速さはロボの手の速さだけ'; return v === RT ? '止まっています' : v === FF ? '1日 ≈ 3分' : v === FFX ? '1日 ≈ 1分' : v === FFX3 ? '1日 ≈ 20秒' : v === FFX4 ? '1日 ≈ 6秒' : v === FFX5 ? '1日 ≈ 2秒' : v === FFX6 ? '1日 ≈ 1秒' : v === FF2 ? '1日 ≈ 20秒' : v === FF3 ? '1日 ≈ 5秒' : v === NEXT ? '次に聞かれるまで飛ばす' : ''; }
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !S.hold) { const t = speedPace(speed); const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i); if (t && j > 0) html = html.slice(0, j + 6) + `<div class="pace">${t}</div>` + html.slice(j + 6); }
  return _p(id, html); }; }
{ const css = document.createElement('style'); css.textContent = `body.cards #cd-date .pace { grid-column: 1 / -1; font-size: 11px; color: #8a959b; text-align: right; margin: 2px 2px 0; }
body.cards #cd-date .sp5 button { font-size: 13px; }
body.cards #cd-date .sp5 button[data-sp="next"] { white-space: nowrap; letter-spacing: 0; }`; document.head.appendChild(css); }
// ---- おすすめ（2026-12-12 試し）：いちばん右のボタン。いちばん速く進め、ロボに聞かれたら目立つ答え（黄色のボタン）を選んで進み続ける ----
// 黄色が押せないときは「今は決めない」、それも無ければ止める。困ったことが起きても止まらずに進む。別の速さを押すと切れる
const AUTO = { on: false, last: null, n: 0 };
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !(S.setup && !S.setup.done) && !S.hold) {
    const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i);
    if (j > 0) { html = html.slice(0, j) + `<button data-auto="1" aria-pressed="${AUTO.on}">おすすめ</button>` + html.slice(j); if (AUTO.on) html = html.replace(/(<button data-sp="[a-z0-9]+") aria-pressed="true"/g, '$1 aria-pressed="false"'); }
  }
  return _p(id, html); }; }
function autoOff(why) { if (!AUTO.on) return; AUTO.on = false; AUTO.last = null; if (why && S) addLog(S, why, 'info'); if (typeof cardsRender === 'function') cardsRender(true); }
document.addEventListener('click', e => {
  const a = e.target.closest('#cd-date button[data-auto]');
  if (a) { if (AUTO.on) { autoOff(); setSpeed(RT); } else { AUTO.on = true; AUTO.n = 0; if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(FFX6); } if (typeof cardsRender === 'function') cardsRender(true); return; }
  if (e.target.closest('#cd-date button[data-sp]') && AUTO.on) { AUTO.on = false; AUTO.last = null; }
}, true);
setInterval(() => { try {
  if (!AUTO.on || !S || !isMain(S) || S.over || (S.setup && !S.setup.done)) return;
  const R = S.rb, a = R && R.asks && R.asks[0];
  if (a) {
    const box = document.getElementById('cd-ask'); if (!box || box.hidden) return;
    if (AUTO.last === a) { if (++AUTO.n > 6) { autoOff('おすすめを止めました（答えを選べない質問が来たため）。'); setSpeed(RT); } } else { AUTO.last = a; AUTO.n = 0; }
    const b = box.querySelector('button.go:not([disabled])') || box.querySelector('button[data-rb="later"]');
    if (!b) { autoOff('おすすめを止めました（答えを選べない質問が来たため）。'); setSpeed(RT); return; }
    b.click(); return;
  }
  if (speed !== FFX6) { if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(FFX6); }
} catch (e) { console.warn(e); } }, 250);
