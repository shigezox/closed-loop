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
