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
