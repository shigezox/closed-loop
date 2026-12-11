// ===== ロボットの電池（2026-12-11）=====
// ロボは充電式。作業のたびに電池を使い、待っているあいだも少しずつ減る。充電は1時間に少しだけ。
// 頼みごとを増やしすぎると、電池が切れてその時刻の作業（餌・収穫など）は飛ぶ。
// 充電の電気は電気代に乗る。停電中はポータブル電源から充電する（魚のポンプ・エアと電気を取り合う）。
const RBE_CAP = 1;          // 満充電のときの電気（kWh）＝100%
const RBE_IDLE = 0.4;       // 待っているあいだに減る（%/時）
const RBE_CHG = 1.5;        // 1時間に充電できる（%/時）
const RBE_WAKE = 15;        // 切れたあと、ここまで充電できたら動き出す（%）
const RBE_COST = { feed: 2, weigh: 3, harvest: 4, plant: 4, sow: 3, drain: 6, wc: 12, strip: 1, dose: 2, corpse: 3, bsf: 3, sell: 3, stock: 3, equip: 3, pump: 4 }; // 作業1回で使う（%）
function rbE(S2) { if (S2.rbE == null) S2.rbE = 100; return S2.rbE; }
function rbDead(S2) { return !!S2.rbDown; }
function rbUse(S2, pct) { if (!rbOn(S2)) return; S2.rbE = Math.max(0, rbE(S2) - pct);
  if (S2.rbE <= 0 && !S2.rbDown) { S2.rbDown = true; addLog(S2, 'ロボ：電池が切れました。充電が' + RBE_WAKE + '%になるまで動けません。', 'warn'); } }
// 作業の見た目を出すところで電池を引く（早送りで見た目を省くときも引く）
{ const _t = rbTask; rbTask = function (kind, o) { if (typeof S !== 'undefined' && S && rbOn(S)) rbUse(S, RBE_COST[kind] || 2); return _t(kind, o); }; }
// 電池が切れているあいだは、決まりごとの作業も質問もしない
{ const _r = rbTick; rbTick = function (S2) { if (rbOn(S2) && rbDead(S2)) return; return _r(S2); }; }
{ const _f = rbFeedHour; rbFeedHour = function (S2, h) { if (rbOn(S2) && rbDead(S2)) return false; return _f(S2, h); }; }
// 1時間ごと：待機で減る→充電する（電気代。停電中はポータブル電源から）
{ const _t = tick; tick = function (S2) { _t(S2); if (!rbOn(S2) || S2.over) return;
  rbE(S2); S2.rbE = Math.max(0, S2.rbE - RBE_IDLE); if (S2.rbE <= 0 && !S2.rbDown) rbUse(S2, 0);
  let add = Math.min(RBE_CHG, 100 - S2.rbE); S2.rbChg = false;
  if (add > 0) { const kwh = add / 100 * RBE_CAP;
    if (!S2.outage) { const yen = kwh * ELEC_YEN_PER_KWH; S2.money -= yen; S2.stats.elec += yen; S2.stats.elecMonth += yen; ledger(S2, 'elec', -yen); S2.rbChg = true; }
    else if ((S2.batE || 0) > 0) { const k = Math.min(kwh, S2.batE); S2.batE -= k; add = k / RBE_CAP * 100; S2.rbChg = add > 0; if (S2.batE <= 0) addLog(S2, 'ポータブル電源が空になった（ロボの充電にも使っていた）。', 'bad'); }
    else add = 0;
    S2.rbE = Math.min(100, S2.rbE + add); }
  if (S2.rbDown && S2.rbE >= RBE_WAKE) { S2.rbDown = false; addLog(S2, `ロボ：充電が${Math.round(S2.rbE)}%になりました。動けます。`, 'info'); }
}; }
// ---- 残量バー：日付カードのいちばん上（いつも見える場所） ----
function rbeBarHtml(S2) { if (!rbOn(S2)) return ''; const e = rbE(S2), c = rbDead(S2) ? '#d9543f' : e < 25 ? '#d9a33f' : '#5fbf8f';
  const st = rbDead(S2) ? '切れて止まっている' : S2.rbE >= 99.5 && !S2.outage ? '満充電' : S2.rbChg ? (S2.outage ? '充電中（予備電源から）' : '充電中') : S2.outage ? '停電・充電できない' : '満充電';
  return `<div class="rbe${rbDead(S2) ? ' dead' : ''}"><span class="l">ロボ電池</span><span class="bar"><i style="width:${Math.round(e)}%;background:${c}"></i></span><span class="v">${Math.round(e)}%</span><span class="s">${st}</span></div>`; }
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-date' && typeof S !== 'undefined' && S) html = rbeBarHtml(S) + html; return _p(id, html); }; }
{ const st = document.createElement('style'); st.textContent = `body.cards .c-date .rbe { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; font: 700 12px var(--f-num, ui-monospace, monospace); color: #c9d0d3; }
body.cards .c-date .rbe .bar { flex: 1; height: 12px; background: #1a2024; border: 1px solid #3a464c; border-radius: 3px; overflow: hidden; }
body.cards .c-date .rbe .bar i { display: block; height: 100%; }
body.cards .c-date .rbe .v { min-width: 3.2em; text-align: right; font-size: 14px; } body.cards .c-date .rbe .s { color: #8a969c; font-weight: 600; font-size: 11px; white-space: nowrap; }
body.cards .c-date .rbe.dead { color: #ffb4a6; } body.cards .c-date .rbe.dead .s { color: #ffb4a6; }`; document.head.appendChild(st); }
// 決まりごとにも、何に電気を使うかを1行で
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !h.includes('</details>')) return h;
  return h.replace('</details>', `<div class="fact" style="margin-top:6px">ロボの電池：作業1回で1〜12%・待つだけで1時間に${RBE_IDLE}%。充電は1時間に${RBE_CHG}%まで（電気代）。切れるとその間の作業は飛ぶ。</div></details>`); }; }
// 魚がやせてきたら、ロボが見たことを言う（3日に1回まで。電池が切れていても目には入る）
{ const _t = tick; tick = function (S2) { _t(S2); if (!rbOn(S2) || S2.over || (S2.setup && !S2.setup.done) || hourOf(S2) !== 9) return; const h = rbHunger(S2), R = rbOf(S2);
  if (h.includes('やせ') && S2.t - (R.thinT || -1e9) >= 72) { R.thinT = S2.t; const day = (R.feedT || []).length * S2.feederG; addLog(S2, `ロボ：魚がやせてきています。餌はすぐ食べきっています（今は1日${day > 0 ? (day < 1 ? day.toFixed(2) : Math.round(day * 10) / 10) + 'g' : 'なし'}）。`, 'warn'); } }; }
// 判断を聞く質問には、豆知識へのリンクを付ける（2026-12-11）
Object.assign(RB_TIP, { buy_k2co3: 'potassium', buy_fe: 'iron', buy_lime: 'kh', buy_feed: 'feedbudget', buy_nh3test: 'nh3', buy_dechlor: 'chlorine', buystrip: 'ph', sell: 'channel', crowd: 'stocking', expand: 'stocking', kengaku: 'channel', kenshu: 'channel' });
