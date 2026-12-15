// 速さボタン（本編）。名前・ボタン・1日の長さは ui.js の MAIN_SPEEDS にまとめてある。実時間は RT（時計どおりに進む。聞かれたとき・困ったことが起きたときもここに落ちる）
// どれだけ速いかは、日付の行に「1日 ≈ 3分」のように出す
{ const _l = speedLabel; speedLabel = function (v) { if (!(S && isMain(S))) return _l(v); if (v === RT && S.setup && !S.setup.done) return '▶'; /* 据え付け中は時計が実時間で動く */ const m = MAIN_SPEEDS.find(x => x[1] === v); return m ? m[2] : _l(v); }; }
function speedPace(v) { if (S && S.setup && !S.setup.done) return '据え付けのあいだ、時計は実時間。速さはロボの手の速さだけ'; const m = MAIN_SPEEDS.find(x => x[1] === v); return m ? m[3] : ''; }
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !S.hold) { const t = speedPace(speed); const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i); if (t && j > 0) html = html.slice(0, j + 6) + `<div class="pace">${t}</div>` + html.slice(j + 6); }
  return _p(id, html); }; }
{ const css = document.createElement('style'); css.textContent = `body.cards #cd-date .pace { grid-column: 1 / -1; font-size: 11px; color: #8a959b; text-align: right; margin: 2px 2px 0; }
body.cards #cd-date .sp5 button { font-size: 16px; letter-spacing: -3px; }`; document.head.appendChild(css); }
