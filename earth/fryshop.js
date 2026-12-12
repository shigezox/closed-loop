// ===== 稚魚の売り場（2026-12-11）：生まれた稚魚は、ロボが毎朝9時に売り場の棚の上の小さな水槽へ移す。来たお客さんが買っていく =====
// 稚魚は1匹ずつの魚ではなく「水槽に何匹」の数だけで持つ（セーブが軽い）。3日売れ残った分は熱帯魚屋さんが引き取る（出荷したものは必ずお金になる）。
const FRY_CAP = 60;      // 売り場の水槽（45cm）に入れておける数
const FRY_YEN = 200;     // 売り場の値段（1匹）
const FRY_WHOLE = 50;    // 熱帯魚屋さんの引き取り値（2026-12-12 100→50。ティラピアの稚魚を欲しがる店は少ない）
const FRY_WHOLE_MON = 20; // 熱帯魚屋さんが引き取るのは月にこれだけ。残りはミズアブの箱（コンポスト）へ
const FRY_LIFE = 72;     // 売り場に置いておく時間（h）
const FRY_W = 5;         // これより小さい生まれた魚を「稚魚」として移す
function fryOf(S2) { const U = uriOf(S2); if (!U.fry) U.fry = { lots: [], sold: 0, yen: 0, day: 0, dayYen: 0, whole: 0 }; return U.fry; }
function fryN(S2) { return S2.uri && S2.uri.fry ? S2.uri.fry.lots.reduce((a, l) => a + l.n, 0) : 0; }
function fryPick(S2) { return S2.fish.filter(f => !f.dead && f.born && f.w < FRY_W); }
// 育てる分（2026-12-11 修正）：稚魚を全部売ると次の世代が育たず、いずれ魚がゼロになる。タンク1つに40匹（5g以上）に届くまでは、大きい稚魚から残して育てる
const FRY_RAISE = 40;
function fryKeepN(S2) { const n = S2.fish.filter(f => !f.dead && f.w >= FRY_W).length; return Math.max(0, FRY_RAISE * tankN(S2) - n); }
function frySellable(S2) { const L = fryPick(S2).sort((a, b) => b.w - a.w); return L.slice(fryKeepN(S2)); }
// 親を残す：大人のうち小さめのオス2匹・メス4匹は、売り場にも出荷にも回さない（「親として残す」を決めていないとき）
function brProtect(S2) { const P = new Set(); let m = 0, w = 0;
  for (const f of S2.fish.filter(f => !f.dead && f.sp === 'tilapia' && f.w >= FISH.tilapia.matureW).sort((a, b) => a.w - b.w)) { if (f.sex === 'm' ? m < 2 : w < 4) { P.add(f); f.sex === 'm' ? m++ : w++; } }
  return P; }
{ const _c = crowdPick; crowdPick = function (S2, k, how) { if (typeof keepSet === 'function' && keepSet(S2)) return _c(S2, k, how); const P = brProtect(S2); if (!P.size) return _c(S2, k, how); return _c(S2, 1e9, how).filter(f => !P.has(f)).slice(0, k); }; }
function fryMove(S2) {
  const F = fryOf(S2), room = FRY_CAP - fryN(S2); if (room <= 0) return 0;
  const L = frySellable(S2).slice(0, room); if (!L.length) return 0;
  const set = new Set(L); S2.fish = S2.fish.filter(f => !set.has(f)); F.lots.push({ n: L.length, t: S2.t });
  if (typeof rbUse === 'function') rbUse(S2, Math.min(4, 1 + L.length * 0.05));
  return L.length;
}
function frySell(S2, k, yen) { S2.money += yen; S2.stats.earned += yen; ledger(S2, 'fish', yen); S2.stats.fishSold = (S2.stats.fishSold || 0) + k; }
// 毎朝9時に移す。まだ決めていなければ、稚魚が生まれて売り場が開いていたら10時に聞く
{ const _f = rbFish; rbFish = function (S2, R, h) { _f(S2, R, h); if (!isMain(S2) || !uriOn(S2)) return;
  if (R.fryShop && h === 9 && rbAlive(S2) > 0 && (typeof rbE !== 'function' || rbE(S2) > 0)) { const n = fryMove(S2); if (n) addLog(S2, `ロボ：稚魚${n}匹を売り場の水槽に移しました（水槽に${fryN(S2)}匹）。`, 'info'); }
  if (R.fryShop == null && h === 10 && fryPick(S2).length >= 5) rbAsk(S2, 'fryshop'); }; }
RB_NO_NAME.fryshop = '稚魚を売り場で売ること';
{ const _h = rbHtml; rbHtml = function (S2) { const R = rbOf(S2), a = R.asks[0]; if (!a || a.id !== 'fryshop') return _h(S2);
  const n = fryPick(S2).length, more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '';
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">稚魚が${n}匹います。売り場の水槽に移して売りますか？${more}<div class="fact">売り場の棚の上に小さな水槽（${FRY_CAP}匹まで）を置きます。毎朝9時に、${FRY_W}gより小さい稚魚を移します。タンクの魚が少ないあいだは、次の世代として残して育てます（タンク1つに${FRY_RAISE}匹まで）。<br>お客さんが買っていきます（1匹¥${FRY_YEN}）。${FRY_LIFE / 24}日売れ残った分は、熱帯魚屋さんが1匹¥${FRY_WHOLE}で引き取ります。<br>タンクの魚が減るので、餌と酸素の取り合いも減ります。</div>
    <div class="opts"><button class="go" data-rb="fryok">売り場で売る</button><button data-rb="fryno">しない</button><button data-rb="later">今は決めない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'fryshop') return;
  const v = b.dataset.rb;
  if (v === 'fryok') { R.fryShop = true; const n = fryMove(S); addLog(S, `ロボ：わかりました。売り場に稚魚の水槽を置きました${n ? `（${n}匹移した）` : ''}。これから毎朝9時に移します。`, 'info'); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); }
  else if (v === 'fryno') { R.fryShop = false; addLog(S, 'ロボ：わかりました。稚魚はタンクに置いたままにします。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
// 決まりごとの行
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !isMain(S2) || !h.includes('</details>')) return h; const R = rbOf(S2); if (R.fryShop == null) return h;
  const row = `<div class="rr"><span class="k">稚魚の売り場</span><span class="v">${R.fryShop ? `売り場の水槽で売る（毎朝9時に移す・育てる分は残す・今${fryN(S2)}匹）` : 'しない'}</span><button data-rr="fryshop">変える</button></div>`;
  const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }

// ---- お客さん：水槽に稚魚がいれば、ときどき「何匹かください」 ----
{ const _c = uriCustomer; uriCustomer = function (S2, U) {
  const miss0 = U.day.miss, rep0 = S2.rep; _c(S2, U);
  const F = U.fry, n = fryN(S2); if (!F || !n || Math.random() >= 0.03 + Math.max(0, S2.rep) / 4000) return; // 稚魚を買うのは、アクアポニックス好きや熱帯魚好きのごく一部（2026-12-12 0.15→0.03）
  let want = Math.min(n, 1 + Math.floor(Math.random() * 3)); const k0 = want;
  for (const l of F.lots) { const q = Math.min(want, l.n); l.n -= q; want -= q; if (!want) break; }
  F.lots = F.lots.filter(l => l.n > 0); const yen = k0 * FRY_YEN; frySell(S2, k0, yen);
  F.sold += k0; F.yen += yen; F.day += k0; F.dayYen += yen;
  U.n += k0; U.yen += yen; U.day.n += k0; U.day.yen += yen; if (U.mon) { U.mon.n += k0; U.mon.yen += yen; }
  if (U.day.miss > miss0) { U.day.miss = miss0; S2.rep = rep0; } // 稚魚を買えたので、がっかりはしていない
}; }
// ---- 閉店：売れ残りを熱帯魚屋さんへ・今日の稚魚の売上 ----
{ const _cl = uriClose; uriClose = function (S2, U) { _cl(S2, U); const F = U.fry; if (!F) return;
  let wn = 0; F.lots = F.lots.filter(l => { if (S2.t - l.t < FRY_LIFE) return true; wn += l.n; return false; });
  const mk = dateOf(S2).y + '-' + dateOf(S2).m; if (F.wKey !== mk) { F.wKey = mk; F.wMon = 0; }
  // 行き先の順（2026-12-12）：評判が34を超えて仕込み場があれば、唐揚げ（10匹¥300×評判）のほうが熱帯魚屋さん（1匹¥50）より高いので先に冷凍。そうでなければ熱帯魚屋さんが先。残りはコンポスト
  const kitFirst = typeof kitSmallAdd === 'function' && typeof kitOn === 'function' && kitOn(S2) && S2.rep > 34;
  let rest = wn, kk = 0; if (kitFirst) { kk = kitSmallAdd(S2, rest); rest -= kk; }
  const wk = Math.min(rest, Math.max(0, FRY_WHOLE_MON - (F.wMon || 0))), wy = wk * FRY_WHOLE; rest -= wk; if (wk) { frySell(S2, wk, wy); F.whole += wk; F.wMon = (F.wMon || 0) + wk; }
  if (!kitFirst && rest && typeof kitSmallAdd === 'function') { kk = kitSmallAdd(S2, rest); rest -= kk; }
  let cp = kk ? `。${kk}匹は仕込み場で小魚の唐揚げ用に冷凍した` : ''; if (rest > 0) { const gr = rest * 3, put = S2.bsf && typeof bsfAdd === 'function' ? bsfAdd(S2, gr, true) : 0; if (!put) S2.stats.scrapOut = (S2.stats.scrapOut || 0) + gr; F.comp = (F.comp || 0) + rest; cp += `。引き取り手のない${rest}匹は${put ? 'ミズアブの箱（コンポスト）' : '外の堆肥'}に入れた`; }
  if (F.day || wn) addLog(S2, `売り場の稚魚：${F.day ? `今日${F.day}匹売れた（¥${F.dayYen.toLocaleString()}）` : '今日は売れなかった'}${wk ? `。${FRY_LIFE / 24}日売れ残った${wk}匹を熱帯魚屋さんに引き取ってもらった（¥${wy.toLocaleString()}。今月${F.wMon}／${FRY_WHOLE_MON}匹）` : ''}${cp}。`, 'info');
  F.day = 0; F.dayYen = 0; }; }
// ---- カード：棚の行の下に稚魚の水槽 ----
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && S.rb && S.rb.fryShop) { const F = fryOf(S);
    html = html.replace('<div class="fx">', `<div class="sh">稚魚の水槽：<b>${fryN(S)}匹</b>／${FRY_CAP}（1匹¥${FRY_YEN}）・これまで${F.sold}匹売れた${F.whole ? `・熱帯魚屋さんへ${F.whole}匹` : ''}${F.comp ? `・コンポストへ${F.comp}匹` : ''}</div><div class="fx">`); }
  return _p(id, html); }; }

// ---- 全景：棚の上に小さな水槽。稚魚が泳いでいる ----
{ const _st = uriStall; uriStall = function (Rc, box, shadow, m, F, t) { _st(Rc, box, shadow, m, F, t);
  if (!S || !S.rb || !S.rb.fryShop || (typeof zb === 'function' && zb('shelf') !== 2)) return;
  const L = ZEN.L || zenLayout(), x = Math.round(m(L.shop)) + 6, w = 24, h = 13, y = F - 46 - h, n = fryN(S), now = performance.now() / 1000;
  Rc(x - 1, y - 2, w + 2, 2, '#2a3034'); // ふたとライト
  Rc(x + 3, y, w - 6, 1, '#cfe9ef');
  Rc(x, y + 2, w, h - 2, '#1d4a58'); Rc(x, y + 2, w, 1, '#3f8a9a'); // 水
  for (let i = 0; i < w; i += 3) Rc(x + i, y + h - 2, 2, 1, i % 2 ? '#8a7a5c' : '#a8987a'); // 底の砂
  Rc(x - 1, y, 1, h, '#9fb3b8'); Rc(x + w, y, 1, h, '#9fb3b8'); Rc(x - 1, y + h, w + 2, 1, '#4a5258'); // ガラスの枠
  const vis = Math.min(24, n);
  for (let q = 0; q < vis; q++) { const a = now * (0.4 + (q % 5) * 0.12) + q * 1.7, fx = x + 2 + Math.round((Math.sin(a) * 0.5 + 0.5) * (w - 5)), fy = y + 4 + ((q * 5) % (h - 7)) + Math.round(Math.sin(a * 1.3 + q));
    Rc(fx, fy, 2, 1, q % 3 ? '#c9d3cf' : '#9aa8a2'); }
  if (Math.floor(now * 2) % 3 === 0) Rc(x + w - 4, y + 3 + Math.floor(now * 4) % (h - 5), 1, 1, '#cfe9ef'); // エアの泡
  Rc(x + w + 3, F - 46 - 6, 8, 5, '#f5f3ea'); Rc(x + w + 4, F - 46 - 4, 6, 1, '#c9473a'); // 値札
}; }

// ===== 成魚の水槽（2026-12-11）：出荷できる大きさの魚も、ロボが毎朝9時に売り場の90cm水槽へ並べる。お客さんが選んで買う =====
// 1匹ずつ重さだけ持つ。3日売れ残った魚は、いつもの卸先が卸値で引き取る。並べているあいだは、タンクからすくって売ることはしない
const BIG_CAP = 8, BIG_LIFE = 72;
function bigOf(S2) { const U = uriOf(S2); if (!U.big) U.big = { lots: [], sold: 0, yen: 0, day: 0, dayYen: 0, whole: 0 }; return U.big; }
function bigN(S2) { return S2.uri && S2.uri.big ? S2.uri.big.lots.length : 0; }
function bigPick(S2) { return crowdPick(S2, 1e9, 'big').filter(f => f.w >= fishSp(f).sellMinW); }
function bigMove(S2) {
  const B = bigOf(S2), room = BIG_CAP - B.lots.length; if (room <= 0) return 0;
  const L = bigPick(S2).slice(0, room); if (!L.length) return 0;
  const set = new Set(L); S2.fish = S2.fish.filter(f => !set.has(f)); for (const f of L) B.lots.push({ sp: f.sp, w: f.w, t: S2.t });
  if (typeof rbUse === 'function') rbUse(S2, Math.min(4, 1 + L.length * 0.3));
  return L.length;
}
function bigYen(l) { return FISH[l.sp].sell(l.w); }
function bigSell(S2, l, yen) { S2.money += yen; S2.stats.earned += yen; ledger(S2, 'fish', yen); S2.stats.fishSold = (S2.stats.fishSold || 0) + 1; if (FISH[l.sp].food) S2.stats.tilapiaSold = (S2.stats.tilapiaSold || 0) + 1; }
{ const _f = rbFish; rbFish = function (S2, R, h) { _f(S2, R, h); if (!isMain(S2) || !uriOn(S2)) return;
  if (R.bigShop && h === 9 && rbAlive(S2) > 0 && (typeof rbE !== 'function' || rbE(S2) > 0)) { const n = bigMove(S2); if (n) addLog(S2, `ロボ：売れる大きさの魚${n}匹を売り場の水槽に並べました（水槽に${bigN(S2)}匹）。`, 'info'); }
  if (R.bigShop == null && h === 10 && bigPick(S2).length) rbAsk(S2, 'bigshop'); }; }
RB_NO_NAME.bigshop = '魚を売り場の水槽に並べること';
{ const _h = rbHtml; rbHtml = function (S2) { const R = rbOf(S2), a = R.asks[0]; if (!a || a.id !== 'bigshop') return _h(S2);
  const L = bigPick(S2), more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '';
  if (!L.length) { R.asks.shift(); return _h(S2); }
  const sp = fishSp(L[0]);
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">売れる大きさ（${sp.sellMinW}g以上）の魚が${L.length}匹います。売り場の水槽に並べて売りますか？${more}<div class="fact">売り場の棚の上に90cmの水槽（${BIG_CAP}匹まで）を置きます。毎朝9時に、大きい魚から移します（親になる魚は残します）。<br>お客さんが選んで買います（評判が高いほど高く売れる）。${BIG_LIFE / 24}日売れ残った魚は、卸値で引き取ってもらいます。</div>
    <div class="opts"><button class="go" data-rb="bigok">水槽に並べる</button><button data-rb="bigno">しない</button><button data-rb="later">今は決めない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'bigshop') return;
  const v = b.dataset.rb;
  if (v === 'bigok') { R.bigShop = true; const n = bigMove(S); addLog(S, `ロボ：わかりました。売り場に魚の水槽を置きました${n ? `（${n}匹並べた）` : ''}。これから毎朝9時に並べます。`, 'info'); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); }
  else if (v === 'bigno') { R.bigShop = false; addLog(S, 'ロボ：わかりました。魚はお客さんに頼まれたらタンクからすくいます。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !isMain(S2) || !h.includes('</details>')) return h; const R = rbOf(S2); if (R.bigShop == null) return h;
  const row = `<div class="rr"><span class="k">魚の売り場</span><span class="v">${R.bigShop ? `売り場の水槽に並べる（毎朝9時・今${bigN(S2)}匹）` : 'しない（頼まれたらすくう）'}</span><button data-rr="bigshop">変える</button></div>`;
  const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }
// お客さん：並べているあいだはタンクからすくわない。水槽に魚がいれば、ときどき1匹（たまに2匹）
const BIGQ = { off: false };
{ const _b = bigFish; bigFish = function (S2) { return BIGQ.off ? [] : _b(S2); }; }
{ const _c = uriCustomer; uriCustomer = function (S2, U) {
  const on = S2.rb && S2.rb.bigShop, miss0 = U.day.miss, rep0 = S2.rep;
  BIGQ.off = !!on; try { _c(S2, U); } finally { BIGQ.off = false; }
  const B = U.big; if (!on || !B || !B.lots.length || Math.random() >= 0.18 + Math.max(0, S2.rep) / 700) return;
  const k = Math.min(B.lots.length, Math.random() < 0.25 ? 2 : 1); let yen = 0;
  for (let j = 0; j < k; j++) { const i = Math.floor(Math.random() * B.lots.length), l = B.lots.splice(i, 1)[0], y = Math.round(bigYen(l) * (1 + Math.max(0, S2.rep) / 100)); bigSell(S2, l, y); yen += y; }
  B.sold += k; B.yen += yen; B.day += k; B.dayYen += yen; U.day.fish += k;
  U.n += k; U.yen += yen; U.day.n += k; U.day.yen += yen; if (U.mon) { U.mon.n += k; U.mon.yen += yen; }
  if (U.day.miss > miss0) { U.day.miss = miss0; S2.rep = rep0; }
}; }
{ const _cl = uriClose; uriClose = function (S2, U) { const B = U.big; if (B) B.day = 0; _cl(S2, U); if (!B) return;
  let wn = 0, wy = 0; B.lots = B.lots.filter(l => { if (S2.t - l.t < BIG_LIFE) return true; const y = bigYen(l); bigSell(S2, l, y); wn++; wy += y; return false; });
  if (wn) { B.whole += wn; addLog(S2, `売り場の魚：${BIG_LIFE / 24}日売れ残った${wn}匹を卸値で引き取ってもらった（¥${wy.toLocaleString()}）。`, 'info'); }
  B.dayYen = 0; }; }
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && S.rb && S.rb.bigShop) { const B = bigOf(S), ys = B.lots.map(l => Math.round(bigYen(l) * (1 + Math.max(0, S.rep) / 100)));
    html = html.replace('<div class="fx">', `<div class="sh">魚の水槽：<b>${B.lots.length}匹</b>／${BIG_CAP}${ys.length ? `（¥${Math.min(...ys).toLocaleString()}〜${Math.max(...ys).toLocaleString()}）` : ''}・これまで${B.sold}匹売れた${B.whole ? `・卸へ${B.whole}匹` : ''}</div><div class="fx">`); }
  return _p(id, html); }; }
// 全景：稚魚の水槽の右に90cm水槽。大きい魚がゆっくり行き来する
{ const _st = uriStall; uriStall = function (Rc, box, shadow, m, F, t) { _st(Rc, box, shadow, m, F, t);
  if (!S || !S.rb || !S.rb.bigShop || (typeof zb === 'function' && zb('shelf') !== 2)) return;
  const L = ZEN.L || zenLayout(), w = 34, h = 17, x = Math.round(m(L.shop)) + Math.round(m(2.0)) - w - 4, y = F - 46 - h, B = S.uri && S.uri.big, now = performance.now() / 1000;
  Rc(x - 1, y - 2, w + 2, 2, '#2a3034'); Rc(x + 3, y, w - 6, 1, '#cfe9ef');
  Rc(x, y + 2, w, h - 2, '#1d4a58'); Rc(x, y + 2, w, 1, '#3f8a9a');
  for (let i = 0; i < w; i += 3) Rc(x + i, y + h - 2, 2, 1, i % 2 ? '#8a7a5c' : '#a8987a');
  Rc(x - 1, y, 1, h, '#9fb3b8'); Rc(x + w, y, 1, h, '#9fb3b8'); Rc(x - 1, y + h, w + 2, 1, '#4a5258');
  const n = B ? B.lots.length : 0;
  for (let q = 0; q < n; q++) { const sp = 0.12 + (q % 3) * 0.05, a = now * sp + q * 2.3, u = Math.sin(a) * 0.5 + 0.5, dir = Math.cos(a) > 0 ? 1 : -1, fx = x + 2 + Math.round(u * (w - 11)), fy = y + 4 + ((q * 3) % (h - 9));
    const c1 = '#7d8a86', c2 = '#5a6662'; Rc(fx + 1, fy, 6, 3, c1); Rc(fx + 2, fy + 2, 4, 1, c2); Rc(dir > 0 ? fx - 1 : fx + 7, fy, 2, 3, c2); Rc(dir > 0 ? fx + 5 : fx + 2, fy + 1, 1, 1, '#1c1714'); }
  if (Math.floor(now * 2) % 3 === 1) Rc(x + 3, y + 3 + Math.floor(now * 4) % (h - 5), 1, 1, '#cfe9ef');
  if (!S.rb.fryShop) { Rc(x - 9, F - 46 - 6, 8, 5, '#f5f3ea'); Rc(x - 8, F - 46 - 4, 6, 1, '#c9473a'); } /* 値札（稚魚の水槽があれば、その値札と兼ねる） */
}; }

// ===== 看板（2026-12-11）：棚の上に吊るした板。左に魚と葉っぱのロゴ（ぐるっと回る輪の中）、屋号「closed loop」 =====
const SIGN_FONT = { c: ['###', '#..', '#..', '#..', '###'], l: ['#..', '#..', '#..', '#..', '###'], o: ['###', '#.#', '#.#', '#.#', '###'], s: ['###', '#..', '###', '..#', '###'],
  e: ['###', '#..', '##.', '#..', '###'], d: ['##.', '#.#', '#.#', '#.#', '##.'], p: ['###', '#.#', '###', '#..', '#..'], ' ': ['..', '..', '..', '..', '..'] };
function signText(Rc, x, y, str, k, col) { for (const ch of str.toLowerCase()) { const g = SIGN_FONT[ch]; if (!g) continue; for (let r = 0; r < 5; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c] === '#') Rc(x + c * k, y + r * k, k, k, col); x += (g[0].length + 1) * k; } return x; }
function signLogo(Rc, cx, cy) { // 線画のロゴに寄せた（2026-12-12）：右上が切れて矢印になった輪、中に葉っぱと魚
  const ink = '#24363a', P = (x, y, c) => Rc(cx + x, cy + y, 1, 1, c || ink);
  for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2 - Math.PI; const dg = t * 180 / Math.PI; if (dg > -62 && dg < -26) continue; P(Math.round(Math.cos(t) * 7), Math.round(Math.sin(t) * 7)); }
  P(4, -7); P(5, -6); P(4, -5); // 矢印の先
  const leaf = ['..#..', '.#.#.', '#...#', '#.#.#', '.#.#.', '..#..'], fish = ['..####...#', '.#....#.##', '#.#....##.', '.#....#.##', '..####...#'];
  leaf.forEach((r, y) => [...r].forEach((c, x) => c === '#' && P(x - 2, y - 6, '#3f7a35')));
  fish.forEach((r, y) => [...r].forEach((c, x) => c === '#' && P(x - 5, y + 1, '#3a6a8a')));
}
{ const _st = uriStall; uriStall = function (Rc, box, shadow, m, F, t) { _st(Rc, box, shadow, m, F, t);
  if (typeof zb === 'function' && zb('shelf') !== 2) return;
  const L = ZEN.L || zenLayout(), sx = Math.round(m(L.shop)), sw = Math.round(m(2.0)), w = 108, h = 18, x = sx - 2, y = F - 90;
  Rc(x + 10, 0, 1, y, '#6f7a80'); Rc(x + w - 11, 0, 1, y, '#6f7a80'); // 吊り下げのワイヤー
  Rc(x - 1, y - 1, w + 2, h + 2, '#5a3e26'); Rc(x, y, w, h, '#efe8d6'); Rc(x, y + h - 2, w, 2, '#d9cfb8'); Rc(x, y, w, 1, '#fbf7ec');
  signLogo(Rc, x + 10, y + 8);
  signText(Rc, x + 21, y + 4, 'CLOSED LOOP', 2, '#24363a');
}; }
