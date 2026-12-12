// ===== あとから増設（2026-12-11）=====
// 季節の変わり目（90日ごと）に、土地が残っていればロボが「何か増やしますか」と聞く。決まりごとの「増設を頼む」からいつでも頼める。
// 増やせるのは、魚タンク・ベッド・分離層・バイオチップ槽。上限は土地の横幅（始まりの質問と同じ数え方）。どれも0台から選ぶ
const XP_KINDS = [
  { k: 't', short: 'タンク', name: '魚タンク（1トン）', key: 'tanks', price: () => MAIN_KIT.tank, cap: 20 },
  { k: 'b', short: 'ベッド', name: 'ベッド', key: 'beds', price: S2 => MAIN_KIT.bed[S2.bedType || 'media'], cap: 30 },
  { k: 's', short: '分離層', name: '分離層（100L）', key: 'seps', price: () => MAIN_KIT.sep, cap: 20 },
  { k: 'd', short: 'チップ槽', name: 'バイオチップ槽', key: 'drums', price: () => MAIN_KIT.chips, cap: 40 },
];
function xpMan(y) { return '¥' + (y / 10000).toFixed(y % 10000 ? 1 : 0) + '万'; }
function xpNow(S2) { return { tanks: S2.tanks || 1, beds: S2.slots || 1, seps: S2.sepN || 1, drums: S2.drumN || S2.tanks || 1 }; }
function xpWith(S2, A) { const o = xpNow(S2); for (const K of XP_KINDS) o[K.key] += A[K.k] || 0; return o; }
function xpCost(S2, A) { return XP_KINDS.reduce((t, K) => t + (A[K.k] || 0) * K.price(S2), 0); }
function xpCanAdd(S2, A, K) { const B = Object.assign({}, A); B[K.k] = (B[K.k] || 0) + 1; const o = xpWith(S2, B); return o[K.key] <= K.cap && suLandLeft(o) >= 0; }
function xpRoom(S2) { return XP_KINDS.some(K => xpCanAdd(S2, {}, K)); }
// 据え付け：状態に足す（水は水道水を足す）
function xpApply(S2, A) {
  const got = [];
  for (let i = 0; i < (A.t || 0); i++) { S2.tanks = (S2.tanks || 1) + 1; S2.tankL += 1000; S2.cap += 1000; tapWater(S2, 1000); }
  for (let i = 0; i < (A.b || 0); i++) { S2.slots++; S2.plants.push(null); S2.bedL += 720; if (S2.bedLed) S2.bedLed.push(false); }
  for (let i = 0; i < (A.s || 0); i++) S2.sepN = (S2.sepN || 1) + 1;
  for (let i = 0; i < (A.d || 0); i++) { S2.drumN = (S2.drumN || S2.tanks || 1) + 1; S2.chipL = (S2.chipL || 0) + 100; }
  for (const K of XP_KINDS) if (A[K.k]) got.push(`${K.name.replace(/（.*$/, '')}${A[K.k]}台`);
  const yen = xpCost(S2, A); S2.money -= yen; ledger(S2, 'equip', -yen);
  return got;
}
// 聞く：90日ごと（季節の変わり目）の9時。土地が残っていて、いちばん安い物が買えるとき
{ const _f = rbFish; rbFish = function (S2, R, h) { _f(S2, R, h);
  if (h !== 9 || !isMain(S2)) return; const d = Math.floor((S2.t - (S2.mainT0 || 0)) / 24);
  if (d > 0 && d % 90 === 0 && R.xpDay !== d && xpRoom(S2) && S2.money > Math.min(...XP_KINDS.map(K => K.price(S2)))) { R.xpDay = d; rbAsk(S2, 'expand'); }
}; }
RB_NO_NAME.expand = '増設の相談';
{ const _h = rbHtml; rbHtml = function (S2) {
  const R = rbOf(S2), a = R.asks[0]; if (!a || a.id !== 'expand') return _h(S2);
  const A = ROBOT.xp || (ROBOT.xp = {}), o = xpWith(S2, A), yen = xpCost(S2, A), any = XP_KINDS.some(K => A[K.k]);
  const more = rbTipLink('expand') + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  const rows = XP_KINDS.map(K => { const n = A[K.k] || 0, can = xpCanAdd(S2, A, K), now = xpNow(S2)[K.key];
    return `<div class="row"><button data-rbx="${K.k}" data-v="-1"${n ? '' : ' disabled'}>−</button><span class="num">${K.short} +${n}（今${now}・${xpMan(K.price(S2))}）</span><button data-rbx="${K.k}" data-v="1"${can ? '' : ' disabled'}>＋</button></div>`; }).join('');
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">${a.manual ? '何を増やしますか？' : '季節が変わりました。設備を何か増やしますか？'}${more}<div class="fact">土地の残り ${Math.max(0, suLandLeft(o)).toFixed(1)}m（横幅${LAND_M}m）／手持ち ¥${Math.round(S2.money).toLocaleString()}</div></div>
    ${rows}
    <div class="opts"><button class="go" data-rb="xpok"${any && S2.money >= yen ? '' : ' disabled'}>${any ? `これを頼む（¥${yen.toLocaleString()}）` : '増やす物を選んでください'}</button><button data-rb="later">今は増やさない</button><button data-rb="no">しない・もう聞かない</button></div>`;
}; }
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0];
  if (!a || a.id !== 'expand') return; const A = ROBOT.xp || (ROBOT.xp = {});
  if (b.dataset.rbx) { e.stopImmediatePropagation(); const K = XP_KINDS.find(x => x.k === b.dataset.rbx), v = +b.dataset.v;
    if (v > 0 && xpCanAdd(S, A, K)) A[K.k] = (A[K.k] || 0) + 1; else if (v < 0) A[K.k] = Math.max(0, (A[K.k] || 0) - 1); ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rb === 'xpok') { e.stopImmediatePropagation(); const yen = xpCost(S, A); if (S.money < yen) { toast('お金が足りません'); return; }
    const got = xpApply(S, A); addLog(S, `ロボ：${got.join('・')}を据え付けました（¥${yen.toLocaleString()}）。`, 'info');
    rbTask('equip', { tx: rbHome(ZEN.L || zenLayout()), pose: 'lean', dir: 1, dur: 4 });
    R.asks.shift(); ROBOT.xp = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); return; }
  if (b.dataset.rb === 'later' || b.dataset.rb === 'no') ROBOT.xp = null; // 下の処理（robot.js）に任せる
}, true);
// 決まりごと：いつでも「増設を頼む」
{ const _rr = rbRulesHtml; rbRulesHtml = function (S2) { const h = _rr(S2); if (!isMain(S2)) return h; const room = xpRoom(S2); /* 置けないときも行は出す（どこにあるか探さなくていいように） */
  return h.replace('</details>', `<div class="rr"><span class="k">増設</span><span class="v">土地の残り ${Math.max(0, suLandLeft(xpNow(S2))).toFixed(1)}m${room ? '' : '（もう何も置けません）'}</span>${room ? '<button data-rr="xpask">頼む</button>' : ''}</div></details>`); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-rules button[data-rr="xpask"]'); if (!b || !S) return; e.stopImmediatePropagation();
  const R = rbOf(S); R.asks = R.asks.filter(a => a.id !== 'expand'); if (R.never) delete R.never.expand; if (R.later) delete R.later.expand; R.asks.unshift({ id: 'expand', t: S.t, manual: true }); ROBOT.xp = null; ROBOT.uiKey = null; rbRender(); }, true);
