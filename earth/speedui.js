// 速さボタン（2026-12-12）：本編は 一時停止／1×／2×／次の決断まで。一時停止は RT（本編では時間を進めない。聞かれたとき・困ったことが起きたときもここに落ちる）
// どれだけ速いかは、日付の行に「1日 ≈ 3分」のように出す
{ const _l = speedLabel; speedLabel = function (v) { if (!(S && isMain(S))) return _l(v); const su = S.setup && !S.setup.done; /* 据え付け中は時計が実時間で動くので、左は「実時間」 */ return v === RT ? (su ? '▶ 実時間' : '❚❚ 停止') : v === FF ? '1×' : v === FFX ? '3×' : v === FFX3 ? '9×' : v === FFX4 ? '30×' : v === FFX5 ? '90×' : v === FFX6 ? '180×' : v === FFX7 ? '360×' : v === NEXT ? '次の決断まで »' : _l(v); }; }
function speedPace(v) {  if (S && S.setup && !S.setup.done) return '据え付けのあいだ、時計は実時間。速さはロボの手の速さだけ'; return v === RT ? '止まっています' : v === FF ? '1日 ≈ 3分' : v === FFX ? '1日 ≈ 1分' : v === FFX3 ? '1日 ≈ 20秒' : v === FFX4 ? '1日 ≈ 6秒' : v === FFX5 ? '1日 ≈ 2秒' : v === FFX6 ? '1日 ≈ 1秒' : v === FFX7 ? '1日 ≈ 0.5秒' : v === FF2 ? '1日 ≈ 20秒' : v === FF3 ? '1日 ≈ 5秒' : v === NEXT ? '次に聞かれるまで飛ばす' : ''; }
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !S.hold) { const t = speedPace(speed); const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i); if (t && j > 0) html = html.slice(0, j + 6) + `<div class="pace">${t}</div>` + html.slice(j + 6); }
  return _p(id, html); }; }
{ const css = document.createElement('style'); css.textContent = `body.cards #cd-date .pace { grid-column: 1 / -1; font-size: 11px; color: #8a959b; text-align: right; margin: 2px 2px 0; }
body.cards #cd-date .sp5 button { font-size: 13px; }
body.cards #cd-date .sp5 button[data-sp="next"] { white-space: nowrap; letter-spacing: 0; }`; document.head.appendChild(css); }
