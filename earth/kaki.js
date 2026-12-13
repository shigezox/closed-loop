// ===== 設備の相談と消耗品を分ける（2026-12-12）=====
// 季節の相談（設備・消耗品）に消耗品が混ざっていて、1回ずつ買うのが煩わしく「もう聞かない」を押して迷子になった。
// ・本編の季節の相談は設備だけ（消耗品は出さない）
// ・カキ殻は決まりごと「カキ殻」で「減ったら足す」。鉄の試薬は「鉄の試薬」、鉄は「鉄の肥料」、立ち上げの菌は始めの質問で足りる
{ const _l = rbEquipList; rbEquipList = function (S2) { const L = _l(S2); return isMain(S2) ? L.filter(it => it.cat !== '消耗品') : L; }; }
// 毎朝9時：カキ殻が目安から10kg以上減っていたら、10kg足す
{ const _t = rbTick; rbTick = function (S2) { const r = _t.apply(this, arguments); try {
  const R = S2.rb; if (!R || !R.autoShell || !isMain(S2) || hourOf(S2) !== 9) return r;
  if ((S2.shell || 0) <= shellMax(S2) * 1000 - 10000) { buy(S2, 'shellbig'); } /* 買ったことは buy が記録に出す */
} catch (e) { } return r; }; }
// 決まりごとの行（「水」にまとめる）
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!h || !isMain(S2)) return h; const R = rbOf(S2), kg = Math.round((S2.shell || 0) / 1000), mx = shellMax(S2);
  return h.replace('</details>', `<div class="rr"><span class="k">カキ殻</span><span class="v">${R.autoShell ? `減ったら足す（今${kg}kg／目安${mx}kg）` : `足さない（今${kg}kg／目安${mx}kg）`}</span><button data-rr="autoShell">${R.autoShell ? '足さない' : '減ったら足す'}</button></div></details>`); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-rules button[data-rr="autoShell"]'); if (!b || !S) return; e.stopImmediatePropagation(); const R = rbOf(S); R.autoShell = !R.autoShell;
  addLog(S, R.autoShell ? `ロボ：わかりました。カキ殻が目安より10kg以上減ったら、毎朝9時に10kg足します（1回¥${(SHOP.find(x => x.id === 'shellbig') || { price: 0 }).price.toLocaleString()}）。` : 'ロボ：わかりました。カキ殻は足しません。', 'info'); }, true);
{ const _h = rbHtml; rbHtml = function (S2) { const h = _h(S2), a = S2.rb && S2.rb.asks[0]; return h && a && a.id === 'equip' && isMain(S2) ? h.replace('設備や消耗品を足しますか？', '設備を足しますか？') : h; }; }
// ---- 始めの据え付けで、カキ殻をどうするか聞く（2026-12-12）。設備の質問のあと、売り場の前 ----
function suShellCost(S2) { const it = SHOP.find(x => x.id === 'shellbig'); return Math.ceil(shellMax(S2) / 10) * ((it && it.price) || 300); }
{ const _n = suNext; suNext = function (q) { const su = S && S.setup; if (su && q === 'shop' && !su.ans.shellQ) q = 'shell'; return _n(q); }; }
{ const _h = suHtml; suHtml = function () { const su = S.setup; if (!su || su.q !== 'shell') return _h(); const kg = shellMax(S), y = suShellCost(S);
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">カキ殻を沈めておきますか？<div class="fact">手持ち ¥${Math.round(S.money).toLocaleString()}。カキ殻は牡蠣の殻（炭酸カルシウム）。pHが7を切ると少しずつ溶けてKHとカルシウムを足し、7より上には上げません。目安は水40Lに1kgで、この水の量なら${kg}kg（¥${y.toLocaleString()}）。溶けて減っていきます。</div></div>
    <div class="opts"><button class="go" data-su="shellauto">沈める・減ったら足す（¥${y.toLocaleString()}）</button><button data-su="shellonce">沈める（今回だけ・¥${y.toLocaleString()}）</button><button data-su="shellno">入れない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button[data-su^="shell"]'); if (!b || !S || !S.setup || S.setup.done) return; e.stopImmediatePropagation(); e.stopPropagation();
  const su = S.setup, o = su.opts; o.shell = { shellauto: 'auto', shellonce: 'once', shellno: 'no' }[b.dataset.su]; su.ans.shellQ = true; suApply();
  addLog(S, o.shell === 'no' ? 'ロボ：カキ殻は入れません。' : `ロボ：カキ殻を${shellMax(S)}kg沈めました${o.shell === 'auto' ? '。減ったら足します' : ''}。`, 'info'); suNext('shop'); }, true);
{ const _a = suApply; suApply = function () { _a.apply(this, arguments); const su = S.setup, o = su && su.opts; if (!su || !su.ans.shellQ || !o.shell || o.shell === 'no') return;
  S.shell = shellMax(S) * 1000; S.money -= suShellCost(S); save(); }; }
// 据え付けが終わったら、「減ったら足す」を決まりごとに入れる
{ const _t = rbTick; rbTick = function (S2) { const r = _t.apply(this, arguments); try { const su = S2.setup; if (su && su.done && su.opts && su.opts.shell && !S2.rb.shellInit) { S2.rb.shellInit = true; if (su.opts.shell === 'auto') S2.rb.autoShell = true; } } catch (e) { } return r; }; }
