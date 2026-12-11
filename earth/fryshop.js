// ===== 稚魚の売り場（2026-12-11）：生まれた稚魚は、ロボが毎朝9時に売り場の棚の上の小さな水槽へ移す。来たお客さんが買っていく =====
// 稚魚は1匹ずつの魚ではなく「水槽に何匹」の数だけで持つ（セーブが軽い）。3日売れ残った分は熱帯魚屋さんが引き取る（出荷したものは必ずお金になる）。
const FRY_CAP = 60;      // 売り場の水槽（45cm）に入れておける数
const FRY_YEN = 200;     // 売り場の値段（1匹）
const FRY_WHOLE = 100;   // 熱帯魚屋さんの引き取り値（通販の手取りと同じ）
const FRY_LIFE = 72;     // 売り場に置いておく時間（h）
const FRY_W = 5;         // これより小さい生まれた魚を「稚魚」として移す
function fryOf(S2) { const U = uriOf(S2); if (!U.fry) U.fry = { lots: [], sold: 0, yen: 0, day: 0, dayYen: 0, whole: 0 }; return U.fry; }
function fryN(S2) { return S2.uri && S2.uri.fry ? S2.uri.fry.lots.reduce((a, l) => a + l.n, 0) : 0; }
function fryPick(S2) { return S2.fish.filter(f => !f.dead && f.born && f.w < FRY_W); }
function fryMove(S2) {
  const F = fryOf(S2), room = FRY_CAP - fryN(S2); if (room <= 0) return 0;
  const L = fryPick(S2).slice(0, room); if (!L.length) return 0;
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
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">稚魚が${n}匹います。売り場の水槽に移して売りますか？${more}<div class="fact">売り場の棚の上に小さな水槽（${FRY_CAP}匹まで）を置きます。毎朝9時に、${FRY_W}gより小さい稚魚を移します。<br>お客さんが買っていきます（1匹¥${FRY_YEN}）。${FRY_LIFE / 24}日売れ残った分は、熱帯魚屋さんが1匹¥${FRY_WHOLE}で引き取ります。<br>タンクの魚が減るので、餌と酸素の取り合いも減ります。</div>
    <div class="opts"><button class="go" data-rb="fryok">売り場で売る</button><button data-rb="fryno">しない</button><button data-rb="later">今は決めない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'fryshop') return;
  const v = b.dataset.rb;
  if (v === 'fryok') { R.fryShop = true; const n = fryMove(S); addLog(S, `ロボ：わかりました。売り場に稚魚の水槽を置きました${n ? `（${n}匹移した）` : ''}。これから毎朝9時に移します。`, 'info'); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); }
  else if (v === 'fryno') { R.fryShop = false; addLog(S, 'ロボ：わかりました。稚魚はタンクに置いたままにします。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
// 決まりごとの行
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !isMain(S2) || !h.includes('</details>')) return h; const R = rbOf(S2); if (R.fryShop == null) return h;
  const row = `<div class="rr"><span class="k">稚魚の売り場</span><span class="v">${R.fryShop ? `売り場の水槽で売る（毎朝9時に移す・今${fryN(S2)}匹）` : 'しない'}</span><button data-rr="fryshop">変える</button></div>`;
  const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }

// ---- お客さん：水槽に稚魚がいれば、ときどき「何匹かください」 ----
{ const _c = uriCustomer; uriCustomer = function (S2, U) {
  const miss0 = U.day.miss, rep0 = S2.rep; _c(S2, U);
  const F = U.fry, n = fryN(S2); if (!F || !n || Math.random() >= 0.15 + Math.max(0, S2.rep) / 600) return;
  let want = Math.min(n, 3 + Math.floor(Math.random() * 10)); const k0 = want;
  for (const l of F.lots) { const q = Math.min(want, l.n); l.n -= q; want -= q; if (!want) break; }
  F.lots = F.lots.filter(l => l.n > 0); const yen = k0 * FRY_YEN; frySell(S2, k0, yen);
  F.sold += k0; F.yen += yen; F.day += k0; F.dayYen += yen;
  U.n += k0; U.yen += yen; U.day.n += k0; U.day.yen += yen; if (U.mon) { U.mon.n += k0; U.mon.yen += yen; }
  if (U.day.miss > miss0) { U.day.miss = miss0; S2.rep = rep0; } // 稚魚を買えたので、がっかりはしていない
}; }
// ---- 閉店：売れ残りを熱帯魚屋さんへ・今日の稚魚の売上 ----
{ const _cl = uriClose; uriClose = function (S2, U) { _cl(S2, U); const F = U.fry; if (!F) return;
  let wn = 0; F.lots = F.lots.filter(l => { if (S2.t - l.t < FRY_LIFE) return true; wn += l.n; return false; });
  const wy = wn * FRY_WHOLE; if (wn) { frySell(S2, wn, wy); F.whole += wn; }
  if (F.day || wn) addLog(S2, `売り場の稚魚：${F.day ? `今日${F.day}匹売れた（¥${F.dayYen.toLocaleString()}）` : '今日は売れなかった'}${wn ? `。${FRY_LIFE / 24}日売れ残った${wn}匹を熱帯魚屋さんに引き取ってもらった（¥${wy.toLocaleString()}）` : ''}。`, 'info');
  F.day = 0; F.dayYen = 0; }; }
// ---- カード：棚の行の下に稚魚の水槽 ----
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && S.rb && S.rb.fryShop) { const F = fryOf(S);
    html = html.replace('<div class="fx">', `<div class="sh">稚魚の水槽：<b>${fryN(S)}匹</b>／${FRY_CAP}（1匹¥${FRY_YEN}）・これまで${F.sold}匹売れた${F.whole ? `・熱帯魚屋さんへ${F.whole}匹` : ''}</div><div class="fx">`); }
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
