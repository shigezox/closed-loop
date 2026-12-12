// 速さボタンの表示（2026-12-12）：実時間／早送り／最速／超速／次まで → ▶ の数と「次の決断まで »」。
// どれだけ速いかは、日付の行に「1日 ≈ 3分」のように出す
{ const _l = speedLabel; speedLabel = function (v) { return v === RT ? '▶' : v === FF ? '▶▶' : v === FF2 ? '▶▶▶' : v === FF3 ? '▶▶▶▶' : v === NEXT ? '次の決断まで »' : _l(v); }; }
function speedPace(v) { return v === RT ? '時間は実際と同じ' : v === FF ? '1日 ≈ 3分' : v === FF2 ? '1日 ≈ 20秒' : v === FF3 ? '1日 ≈ 5秒' : v === NEXT ? '次に聞かれるまで飛ばす' : ''; }
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !S.hold) { const t = speedPace(speed); const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i); if (t && j > 0) html = html.slice(0, j + 6) + `<div class="pace">${t}</div>` + html.slice(j + 6); }
  return _p(id, html); }; }
{ const css = document.createElement('style'); css.textContent = `body.cards #cd-date .pace { font-size: 11px; color: #8a959b; text-align: right; margin: 2px 2px 0; }
body.cards #cd-date .sp5 button { font-size: 13px; }
body.cards #cd-date .sp5 button[data-sp="next"] { white-space: nowrap; letter-spacing: 0; }`; document.head.appendChild(css); }
