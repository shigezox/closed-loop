// ===== 地球の支援チーム：「やること」は、カメラ映像とテレメトリを見た地球からの通信として届く。光の往復＋人の判断ぶん遅れ、太陽合では途絶える =====
const COMMS = { cycle: 780, conjStart: 372, conjLen: 14 };
function lightMin(S) { const ph = ((solOf(S) % COMMS.cycle) / COMMS.cycle) * Math.PI * 2; return 4 + 9 * (1 - Math.cos(ph)); } // 片道 4〜22分
function inConjunction(S) { const d = solOf(S) % COMMS.cycle; return d >= COMMS.conjStart && d < COMMS.conjStart + COMMS.conjLen; }
function conjEndT(S) { const d = solOf(S) % COMMS.cycle; return S.t + (COMMS.conjStart + COMMS.conjLen - d) * 24 - hourOf(S); }
function marsify(w) { return w.replace(/水を換えると薄まります/g, L('餌を減らし、硝化菌を足す。ECLSSの水処理が少しずつ抜く', 'Cut feed and reseed the biofilter. The ECLSS water loop will scrub it slowly')).replace(/水換え/g, L('ECLSSの水処理', 'the ECLSS water loop')).replace(/ショップ/g, L('マニフェスト', 'the manifest')); }
function commsOf(S) { if (!S.comms) S.comms = { q: [], known: {}, seq: 0 }; return S.comms; }
function commsDelayH(S, cls) { const human = cls === 'urgent' ? 0.5 + Math.random() : 1.5 + Math.random() * 2.5; return 2 * lightMin(S) / 60 + human; }
function commsTick(S) {
  const Cm = commsOf(S), now = S.t, items = todoItems(), seen = new Set();
  for (const it of items) { if (/カキ殻|KHが薄く|ベッドを増|水槽を大きく|売り先|ご近所|アルバイト|ロボット/.test(it.t + (it.why || ''))) continue; const key = it.t.replace(/[0-9.]+/g, '#'); seen.add(key); const k = Cm.known[key];
    if (!k) { Cm.known[key] = { since: now, last: now }; let at = now + commsDelayH(S, it.cls); if (inConjunction(S)) at = Math.max(at, conjEndT(S) + 0.5); Cm.q.push({ id: ++Cm.seq, t: it.t, why: marsify(it.why || ''), cls: it.cls, a: it.a, i: it.i, go: it.go, sent: now, at, read: false, sol: solOf(S) }); }
    else k.last = now; }
  for (const key of Object.keys(Cm.known)) if (!seen.has(key) && now - Cm.known[key].last > 48) delete Cm.known[key];
  if (Cm.q.length > 60) Cm.q.splice(0, Cm.q.length - 60);
  if (!Cm.hello) { Cm.hello = true; Cm.q.push({ id: ++Cm.seq, t: L('こちら支援チーム。映像とテレメトリ、受信している。', 'Support here. We have your video and telemetry.'), why: L('タンクのカメラと外部カメラを見ている。気づいたことは送る。返事は往復で' + Math.round(2 * lightMin(S)) + '分、こちらの判断を足して数時間かかる。', 'Watching the tank camera and the exterior feed. We will send what we see. Round trip is ' + Math.round(2 * lightMin(S)) + ' min of light time, plus our judgment, so expect hours.'), cls: 'info', sent: now, at: now + 2, read: false, sol: solOf(S) }); }
}
{ const _tick = tick; tick = function (S) { _tick(S); if (Math.floor(hourOf(S)) % 1 === 0) commsTick(S); }; }
function commsArrived(S) { const Cm = commsOf(S); return Cm.q.filter(m => m.at <= S.t).sort((a, b) => b.at - a.at); }
function commsPending(S) { const Cm = commsOf(S); return Cm.q.filter(m => m.at > S.t).sort((a, b) => a.at - b.at); }
function fmtT(t) { const h = Math.floor(t % 24), m = Math.floor((t % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
todoHtml = function () {
  const arr = commsArrived(S), pend = commsPending(S), conj = inConjunction(S), lm = Math.round(lightMin(S));
  const head = `<div class="task info" style="opacity:.85"><b>${L('EARTH · MISSION SUPPORT', 'EARTH · MISSION SUPPORT')}</b><div class="why">${conj ? L(`太陽合：火星が太陽の裏に入り、通信が途絶えている。復旧まで約${Math.ceil((conjEndT(S) - S.t) / 24)}ソル。この間は自分の判断だけ。`, `Solar conjunction: Mars is behind the Sun and the link is down for about ${Math.ceil((conjEndT(S) - S.t) / 24)} more sols. You are on your own judgment.`) : L(`片道の光の時間 ${lm}分。向こうは映像を見て、判断して、返してくる。`, `One-way light time ${lm} min. They watch the feed, decide, and reply.`)}${pend.length ? L(`　送信中 ${pend.length}件（次は ${fmtT(pend[0].at)} 着）`, ` · ${pend.length} in transit (next at ${fmtT(pend[0].at)})`) : ''}</div></div>`;
  if (!arr.length) return head + `<p class="empty">${L('まだ通信はありません。', 'No messages yet.')}</p>`;
  return head + arr.slice(0, 16).map(m => { const stale = m.a && !todoItems().some(it => it.t === m.t); return `<div class="task ${m.cls || ''}${m.read ? '' : ' unread'}"><b><span style="font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--mute);margin-right:6px">SOL ${Math.floor((m.at - (90 * 24 + 8)) / 24) + 1} ${fmtT(m.at)}</span>${m.t}</b>${m.a && !stale ? `<button class="go" data-a="${m.a}"${m.i != null ? ` data-i="${m.i}"` : ''}>${m.go || L('対応', 'Act')}</button>` : ''}<div class="why">${m.why}${stale ? L('<br><small>（届いた時には状況が変わっていた）</small>', '<br><small>(the situation had changed by the time this arrived)</small>') : ''}</div></div>`; }).join('');
};
{ const _render = renderAll; renderAll = function (force) { _render(force); const arr = commsArrived(S); const unread = arr.filter(m => !m.read).length; const nb = $('todoN'); if (nb) { nb.textContent = unread; nb.hidden = !unread; } if (curSheet === 'todo') { arr.forEach(m => m.read = true); const tl = $('todoList'); if (tl) tl.innerHTML = todoHtml(); } const sub = document.querySelector('#sheet-todo .sub'); if (sub) sub.textContent = inConjunction(S) ? L('通信途絶（太陽合）', 'LINK DOWN · conjunction') : L(`遅延 片道${Math.round(lightMin(S))}分`, `delay ${Math.round(lightMin(S))} min one-way`); }; }
// ECLSS ボードの下段に通信状態
{ const _b = drawEclssBoard; drawEclssBoard = function () { _b(); const B = BOARD.eclss; const conj = inConjunction(S); ctx.fillStyle = conj ? BCOL.bad : BCOL.good; ctx.beginPath(); ctx.arc(B.x + B.w - 60, B.y + 7, 2.2, 0, 7); ctx.fill(); ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.textAlign = 'right'; ctx.fillText(conj ? 'DSN LINK DOWN' : `DSN ${Math.round(lightMin(S))} min`, B.x + B.w - 66, B.y + 9); ctx.textAlign = 'left'; }; }
