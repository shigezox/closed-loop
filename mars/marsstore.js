// ===== 倉庫：重さの枠（ペイロード）をやめ、隣の倉庫区画にある物を「数」で見せる。補給は次の便（SOL 780）まで無い =====
// 個数は、前の重さの枠（140kg）でだいたい買えた量に合わせてある（バランスを変えないため）
const MARS_STORE = { feed2: 30, k2co3: 20, starter: 3, fe: 3, feedfe: 2, spray: 2, strip: 2, nh3: 1, o2: 3, suitfilter: 3, pump: 1, airstone: 2, air7: 1 };
const STORE_UNIT = { feed2: ['袋', 'bag'], k2co3: ['袋', 'bag'], starter: ['本', 'bottle'], fe: ['袋', 'bag'], feedfe: ['袋', 'bag'], spray: ['本', 'bottle'], strip: ['箱', 'box'], nh3: ['箱', 'kit'], o2: ['本', 'tank'], suitfilter: ['箱', 'pack'], pump: ['台', 'unit'], airstone: ['個', 'unit'], air7: ['台', 'unit'] };
function storeOf(S) { if (!S.store) S.store = Object.assign({}, MARS_STORE); return S.store; }
function storeCount(S, id) { return storeOf(S)[id] || 0; }
function storeLeftText(S, id) { const n = storeCount(S, id), u = STORE_UNIT[id] || ['個', 'unit']; return L(`倉庫に ${n}${u[0]}`, `${n} ${u[1]}${n === 1 ? '' : 's'} in store`); }
{ const _buy = buy; buy = function (S, id) { if (!S.mars) return _buy(S, id); const st = storeOf(S);
    if (st[id] == null) return L('それは倉庫に積んでいません。', 'That is not in the store.');
    if (st[id] <= 0) return L('倉庫にもう残っていません。次の便（SOL 780）まで補充は無い。', 'None left in the store. Nothing more until the ship at sol 780.');
    const m0 = S.massLeft; S.massLeft = 1e9; const r = _buy(S, id); S.massLeft = m0; if (!r) st[id]--; return r; }; }
// マニフェスト＝倉庫の棚：倉庫にある物だけ、残りの数を付けて並べる
{ const _sh = shopPane; shopPane = function () { if (!S.mars) return _sh(); const st = storeOf(S), keep = SHOP.slice(), what = new Map();
    for (let i = SHOP.length - 1; i >= 0; i--) if (st[SHOP[i].id] == null) SHOP.splice(i, 1);
    for (const it of SHOP) { what.set(it, it.what); it.what = `${it.what || ''}　·　${storeLeftText(S, it.id)}`; }
    let h; try { h = _sh(); } finally { for (const it of SHOP) it.what = what.get(it); SHOP.length = 0; keep.forEach(x => SHOP.push(x)); }
    h = h.replace(/<span class="pr">[0-9.]+ ?kg<\/span>/g, '').replace(/餌は積み荷で一番重い。/g, '').replace(/Feed is the heaviest item in the payload\./g, '');
    const el = $('shopSub'); if (el) el.textContent = L('隣の倉庫区画。数に限りがある。次の便（SOL 780）まで補充は無い', 'The storeroom next door. What is here is all there is until the ship at sol 780');
    return h; }; }
// 帳簿のペイロードの行を倉庫に置き換える
{ const _fin = finPane; finPane = function () { let h = _fin(); if (!S.mars) return h; const st = storeOf(S);
    h = h.replace(/<div><div class="k">[^<]*(ペイロード|[Pp]ayload)[^<]*<\/div><div class="v"[^>]*>[^<]*<\/div><\/div>/, '').replace(/(ペイロード 残り|Payload left:?) ?[0-9.]+ ?kg[・·,]? ?/g, '');
    const row = Object.keys(MARS_STORE).filter(id => SHOP.some(x => x.id === id)).map(id => { const it = SHOP.find(x => x.id === id); return `${it.what || it.name} ${st[id] || 0}${L((STORE_UNIT[id] || ['個'])[0], '')}`; }).join(L('・', ' · '));
    return h + `<p class="fine">${L('倉庫：', 'Store: ')}${row}</p>`; }; }
// 古い保存にも倉庫を
if (typeof S === 'object' && S && S.mars) storeOf(S);
{ const _new = newGame; newGame = function () { const s = _new(); s.store = Object.assign({}, MARS_STORE); return s; }; }
// ===== 食料をひとつの数字に：地球の保存食（備蓄）＋貯蔵の芋と魚 =====
// 生の葉物・トマトは数えない（すぐ傷む）。食べる順は今まで通り：生 → 貯蔵（少しずつ）→ 足りない分を保存食から
function foodDaysLeft(S) { const F = foodState(S); return Math.floor((F.stock + (F.store || 0)) / (MARS_ECON.crew * FOOD.kcalPerDay)); }
foodSol = function (S) { // marsfood.js の foodSol と同じ計算。違いは配給率（F.ration）を保存食＋貯蔵の合計で出すことと、文言だけ
  const F = foodState(S), crew = MARS_ECON.crew, need = crew * FOOD.kcalPerDay, sol = solOf(S); if (F.lastSol === sol) return; F.lastSol = sol;
  const solsLeft = Math.max(1, Math.ceil((S.nextShip - S.t) / 24));
  const fresh = Math.min(F.pantry, need * 0.6), keep = Math.min(F.store || 0, Math.max(0, Math.min(need * 0.35, need * 0.6 - fresh, Math.max(need * 0.06, (F.store || 0) / 20)))), farmEat = fresh + keep;
  const plan = Math.min(need, (F.stock + (F.store || 0)) / solsLeft);   // 生を除いた1ソルの食べられる量（保存食＋貯蔵を便まで持たせる）
  const ration = Math.min(F.stock, Math.max(0, Math.min(Math.min(need, F.stock / solsLeft), need - farmEat))); // 保存食は便まで均等に（前と同じ）。貯蔵はその上に食べる
  const intake = farmEat + ration;
  F.stock -= ration; F.pantry = Math.max(0, (F.pantry - fresh) * FOOD.spoil); F.store = Math.max(0, (F.store || 0) - keep) * 0.999; F.deficit += Math.max(0, need - intake);
  F.ration = plan / need; F.hist.push(farmEat); if (F.hist.length > 7) F.hist.shift(); F.farmPct = F.hist.reduce((a, b) => a + b, 0) / F.hist.length / need;
  F.eatFarm = (F.eatFarm || 0) + farmEat; F.eatRation = (F.eatRation || 0) + ration;
  const loss = F.deficit / FOOD.fatKcalPerKg / crew;
  if (loss > FOOD.loseLimit && !F.collapsed) { F.collapsed = true; addLog(S, L(`乗員の体重が平均${loss.toFixed(0)}kg落ち、作業ができなくなりました。農場は止まります。`, `The crew have lost ${loss.toFixed(0)} kg on average and can no longer work. The farm stops.`), 'bad'); }
  else if (loss > FOOD.loseWarn && !F.warned) { F.warned = true; addLog(S, L(`配給を絞り続けた結果、乗員の体重が平均${loss.toFixed(1)}kg落ちています。農場からの供給が足りません。`, `Rations have been cut so long that the crew are down ${loss.toFixed(1)} kg on average. The farm isn't supplying enough.`), 'warn'); }
  if (F.ration < 0.85 && !F.rationWarned) { F.rationWarned = true; addLog(S, L(`食料を次の便まで持たせるため、配給が${Math.round(F.ration * 100)}%に絞られました。差を農場で埋めてください。`, `To make the food last to the ship, rations are cut to ${Math.round(F.ration * 100)}%. Close the gap with the farm.`), 'warn'); }
  if (S.t >= S.nextShip - 24 && !F.success) { F.success = true; addLog(S, L(`補給便が到着。26か月を回しきりました。乗員の体重変化 平均${(-loss).toFixed(1)}kg。農場が食卓を支えた割合 ${Math.round((F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)) * 100)}%。`, `The resupply ship is here. You kept it running for 26 months. Crew weight change ${(-loss).toFixed(1)} kg on average. The farm supplied ${Math.round((F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)) * 100)}% of the table.`), 'info'); }
};
{ const _r = renderAll; renderAll = function (force) { _r(force); if (!S || !S.mars) return; const F = foodState(S), need = MARS_ECON.crew * FOOD.kcalPerDay, days = foodDaysLeft(S), left = Math.max(0, Math.ceil((S.nextShip - S.t) / 24));
    const a = Math.floor(F.stock / need), b = Math.floor((F.store || 0) / need), m = $('money');
    if (m) { m.textContent = L(`食料 ${days}ソル分`, `FOOD ${days} sol`); m.title = L(`保存食 ${a}ソル分＋貯蔵（芋・魚）${b}ソル分。次の便まで${left}ソル。`, `Rations ${a} sol + stored potatoes and fish ${b} sol. Ship in ${left} sol.`); } }; }
// 芋と魚は「倉庫へ」：記録の文と、食料が何ソル分増えたか
{ const _h = harvest; harvest = function (S, i) { const sp = S.plants[i] && S.plants[i].sp, s0 = foodState(S).store || 0; const r = _h(S, i); if (r || sp !== 'potato' || !S.log[0]) return r;
    const add = ((foodState(S).store || 0) - s0) / (MARS_ECON.crew * FOOD.kcalPerDay); S.log[0].msg = L(`ジャガイモを倉庫へ（食料 +${add.toFixed(1)}ソル分）`, `Potatoes into the store (food +${add.toFixed(1)} sol)`); return r; }; }
{ const _fin = finPane; finPane = function () { const h = _fin(); if (!S.mars) return h; const F = foodState(S), need = MARS_ECON.crew * FOOD.kcalPerDay;
    return h.replace('<p class="fine">', `<p class="fine">${L(`食料 ${foodDaysLeft(S)}ソル分 ＝ 地球の保存食 ${Math.floor(F.stock / need)}ソル分 ＋ 貯蔵の芋と魚 ${((F.store || 0) / need).toFixed(1)}ソル分（生の葉物は数えない）。`, `Food ${foodDaysLeft(S)} sol = Earth rations ${Math.floor(F.stock / need)} sol + stored potatoes and fish ${((F.store || 0) / need).toFixed(1)} sol (fresh greens not counted).`)}</p><p class="fine">`); }; }
