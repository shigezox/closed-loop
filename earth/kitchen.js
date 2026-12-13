// ===== 仕込み場（2026-12-12）：サラダボウルと魚のフライ =====
// 売り場の奥に一度だけ置ける設備（業務用冷凍庫・調理台・フライヤー）。店ゲーにはしない：メニューも人の手配もなく、ロボが仕込むだけ。
// ・魚：出荷サイズの食用魚を、ロボが毎朝8時にさばいて切り身（体重の4割）にして冷凍する（冷凍庫は40kgまで・45日もつ）
// ・お客さんは、棚の野菜のほかに次を買っていく（その場で作る）
//   サラダボウル：棚の野菜から違う種類を2〜3つ1つずつ。値段は野菜の合計の1.6倍。種類が多いほど評判が上がりやすい
//   フライ：切り身120g。¥450（魚の名前で「ティラピアのフライ」など）
//   フライのせボウル：両方。いちばん高い
// ・野菜も魚も「その日に売れた」に数えるので、棚が空でも切り身があれば評判は下がらない
const KIT = { CAP: 40000, LIFE: 24 * 45, PORTION: 120, FRY_YEN: 450, BOWL_MUL: 1.6, YIELD: 0.4, PER_DAY: 6, SMALL_CAP: 2000, SMALL_BAG: 10, SMALL_YEN: 300 };
// 小魚の唐揚げ（2026-12-12）：熱帯魚屋さんが引き取らなかった稚魚を、コンポストの代わりに冷凍しておき、丸ごと揚げて1袋10匹で売る
function kitSmallN(S2) { return S2.kitchen && S2.kitchen.small ? S2.kitchen.small.reduce((a, l) => a + l.n, 0) : 0; }
function kitSmallAdd(S2, n) { if (!kitOn(S2)) return 0; const K = kitOf(S2); K.small = K.small || []; const k = Math.max(0, Math.min(n, KIT.SMALL_CAP - kitSmallN(S2))); if (k) K.small.push({ n: k, t: S2.t }); return k; }
function kitSmallTake(S2, n) { const K = kitOf(S2); let need = n; for (const l of K.small) { const q = Math.min(need, l.n); l.n -= q; need -= q; if (!need) break; } K.small = K.small.filter(l => l.n > 0); }
function kitOf(S2) { if (!S2.kitchen) S2.kitchen = { lots: [], bowl: 0, fry: 0, both: 0, made: 0 }; return S2.kitchen; }
function kitOn(S2) { return isMain(S2) && S2.eq && S2.eq.kitchen && uriOn(S2); }
function kitG(S2) { return S2.kitchen ? S2.kitchen.lots.reduce((a, l) => a + l.g, 0) : 0; }
function kitTake(S2, g) { const K = kitOf(S2); let need = g; K.lots.sort((a, b) => a.t - b.t); for (const l of K.lots) { const q = Math.min(need, l.g); l.g -= q; need -= q; if (need <= 0) break; } K.lots = K.lots.filter(l => l.g > 0.5); return K.lots[0] ? K.lots[0].sp : null; }
function kitFishName(S2) { const K = kitOf(S2), sp = K.lots.length ? K.lots[0].sp : S2.mainFish; return (FISH[sp] && FISH[sp].name) || '魚'; }
// 設備
SHOP.push({ id: 'kitchen', cat: '機材', name: '仕込み場（業務用冷凍庫・調理台・フライヤー）', what: '魚を切り身にして冷凍。サラダボウルとフライを売る', price: 350000, eq: 'kitchen', note: '売り場の奥に置く。ロボが出荷サイズの魚をさばいて冷凍し、来たお客さんにサラダボウル・フライ・フライのせボウルを作って出す。' });
if (typeof SHOP_NM === 'object') SHOP_NM.kitchen = ['仕込み場', '切り身・サラダボウル・フライ'];
// 毎朝8時：出荷サイズの食用魚をさばく（親として残す魚・抱卵中は除く）
{ const _t = rbTick; rbTick = function (S2) { const r = _t.apply(this, arguments); try {
  if (!kitOn(S2) || hourOf(S2) !== 8) return r; const R = rbOf(S2); if (R.kitFish === false) return r;
  const K = kitOf(S2); K.lots = K.lots.filter(l => { if (S2.t - l.t < KIT.LIFE) return true; const put = S2.bsf ? bsfAdd(S2, l.g, true) : 0; addLog(S2, `仕込み場：冷凍して${KIT.LIFE / 24}日たった切り身${(l.g / 1000).toFixed(1)}kgを${put ? 'ミズアブの箱（コンポスト）' : '外の堆肥'}へ。`, 'info'); return false; });
  if (K.small) K.small = K.small.filter(l => { if (S2.t - l.t < KIT.LIFE) return true; if (S2.bsf) bsfAdd(S2, l.n * 3, true); return false; });
  let room = KIT.CAP - kitG(S2); if (room < 300) return r;
  const P = typeof brProtect === 'function' ? brProtect(S2) : new Set(), ks = typeof keepSet === 'function' ? keepSet(S2) : null;
  const L = bigFish(S2).filter(f => isFood(f) && !P.has(f) && !(ks && ks.has && ks.has(f))).sort((a, b) => b.w - a.w);
  const took = []; let g = 0; for (const f of L) { if (took.length >= KIT.PER_DAY) break; const y = f.w * KIT.YIELD; if (y > room) break; took.push(f); room -= y; g += y; }
  if (!took.length) return r;
  const set = new Set(took); S2.fish = S2.fish.filter(f => !set.has(f)); K.lots.push({ g, t: S2.t, sp: took[0].sp }); S2.stats.fishSold = (S2.stats.fishSold || 0) + took.length;
  const waste = took.reduce((a, f) => a + f.w, 0) - g, put = S2.bsf && typeof bsfAdd === 'function' ? bsfAdd(S2, waste, true) : 0; if (!put) S2.stats.scrapOut = (S2.stats.scrapOut || 0) + waste; // 頭・骨・皮・内臓（食べない6割）はコンポストへ
  addLog(S2, `ロボ：${FISH[took[0].sp].name}${took.length}匹をさばいて、切り身${(g / 1000).toFixed(1)}kgを冷凍しました（冷凍庫 ${(kitG(S2) / 1000).toFixed(1)}kg）。頭や骨など${(waste / 1000).toFixed(1)}kgは${put ? 'ミズアブの箱（コンポスト）' : '外の堆肥'}へ。`, 'info');
  if (typeof rbUse === 'function') rbUse(S2, 2 + took.length * 0.5);
  kitCookFx(); rbTask('fillet', { tx: kitRoomX() - 0.2, pose: 'lean', dir: -1, dur: 6 }); /* まな板の前 */
} catch (e) { console.warn(e); } return r; }; }
// お客さん：仕込み場があれば、ボウル・フライを買っていく
function kitSell(S2, U) {
  const live = U.stock.filter(l => l.n > 0), by = {}; for (const l of live) if (!by[l.sp] || by[l.sp].q < l.q) by[l.sp] = l;
  const kinds = Object.values(by).sort(() => Math.random() - 0.5).slice(0, 3), fishOK = kitG(S2) >= KIT.PORTION, bowlOK = kinds.length >= 2, r = Math.random();
  if (kitSmallN(S2) >= KIT.SMALL_BAG && Math.random() < 0.15) { // 小魚の唐揚げ（ほかの物と別に、ついでに買っていく人も）
    kitSmallTake(S2, KIT.SMALL_BAG); const y = Math.round(KIT.SMALL_YEN * uriMul(S2)); S2.money += y; S2.stats.earned += y; ledger(S2, 'fish', y); S2.stats.fishSold = (S2.stats.fishSold || 0) + KIT.SMALL_BAG; S2.rep = Math.min(100, S2.rep + 0.01);
    const K0 = kitOf(S2); K0.smallSold = (K0.smallSold || 0) + 1; if (U.mon) { U.mon.kit = U.mon.kit || { bowl: 0, fry: 0, both: 0 }; U.mon.kit.small = (U.mon.kit.small || 0) + 1; }
    U.n += 1; U.yen += y; U.day.n += 1; U.day.yen += y; if (U.mon) { U.mon.n += 1; U.mon.yen += y; } if (Math.random() < 0.6) { if (typeof uriWalkIn === 'function') uriWalkIn(S2, true, true); return true; } }
  const kind = fishOK && bowlOK && r < 0.4 ? 'both' : bowlOK && r < 0.65 ? 'bowl' : fishOK && r < 0.8 ? 'fry' : null; if (!kind) return false;
  let yen = 0, vy = 0, fy = 0, g = 0;
  if (kind !== 'fry') { let s = 0, qs = 0; for (const l of kinds) { s += uriUnitYen(S2, l); qs += l.q; l.n -= 1; } U.stock = U.stock.filter(l => l.n > 0);
    vy = Math.round(s * KIT.BOWL_MUL); const q = qs / kinds.length, bonus = 1 + 0.3 * (kinds.length - 1);
    g = (q >= 85 ? 0.06 * (1 - S2.rep / 110) : q >= 65 ? (0.015 + 0.045 * (q - 65) / 20) * (1 - S2.rep / 110) : -0.3 * Math.min(1, ((65 - q) / 30) ** 2)) * kinds.length * bonus; // 種類が多いほど喜ばれる
    if (typeof uriMonVeg === 'function') uriMonVeg(S2, kinds.length); }
  if (kind !== 'bowl') { kitTake(S2, KIT.PORTION); fy = Math.round(KIT.FRY_YEN * (kind === 'both' ? 0.85 : 1) * uriMul(S2)); g += 0.02 * (1 - S2.rep / 110); }
  yen = vy + fy; S2.money += yen; S2.stats.earned += yen; if (vy) ledger(S2, 'veg', vy); if (fy) ledger(S2, 'fish', fy);
  S2.rep = Math.max(0, Math.min(100, S2.rep + g));
  const K = kitOf(S2); K[kind]++; K.made++; const M = U.mon; if (M) { M.kit = M.kit || { bowl: 0, fry: 0, both: 0 }; M.kit[kind]++; }
  U.n += 1; U.yen += yen; U.day.n += 1; U.day.yen += yen; if (U.mon) { U.mon.n += 1; U.mon.yen += yen; }
  if (typeof uriWalkIn === 'function') uriWalkIn(S2, true, kind !== 'bowl');
  if (kind !== 'bowl' && typeof rbTask === 'function' && Math.random() < 0.3) rbTask('fry', { tx: kitRoomX() + 0.25, pose: 'lean', dir: 1, dur: 4 }); /* フライヤーの前 */
  return true;
}
{ const _c = uriCustomer; uriCustomer = function (S2, U) {
  if (kitOn(S2)) { try { U.day.c++; if (U.mon) U.mon.c = (U.mon.c || 0) + 1; if (kitSell(S2, U)) return; U.day.c--; if (U.mon) U.mon.c--; } catch (e) { console.warn(e); } }
  return _c.apply(this, arguments); }; }
// 売り場のカード：仕込み場の行
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && kitOn(S)) { const K = kitOf(S), M = (uriOf(S).mon || {}).kit || { bowl: 0, fry: 0, both: 0 }, fn = kitFishName(S);
    html = html.replace('<div class="fx">', `<div class="sh">仕込み場：冷凍の切り身 <b>${(kitG(S) / 1000).toFixed(1)}kg</b>／${KIT.CAP / 1000}kg・今月 サラダボウル${M.bowl}・${fn}のフライ${M.fry}・フライのせボウル${M.both}${kitSmallN(S) || M.small ? `・小魚の唐揚げ${M.small || 0}袋（冷凍の稚魚${kitSmallN(S)}匹）` : ''}</div><div class="fx">`); }
  return _p(id, html); }; }
// 決まりごと：成魚を切り身にするか
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!h || !kitOn(S2)) return h; const R = rbOf(S2), on = R.kitFish !== false;
  return h.replace('</details>', `<div class="rr"><span class="k">仕込み場</span><span class="v">${on ? `出荷サイズの魚を切り身にして冷凍（毎朝8時・1日${KIT.PER_DAY}匹まで・冷凍庫${(kitG(S2) / 1000).toFixed(1)}kg）` : '切り身にしない（冷凍庫の分だけ使う）'}</span><button data-rr="kitFish">${on ? '切り身にしない' : '切り身にする'}</button></div></details>`); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-rules button[data-rr="kitFish"]'); if (!b || !S) return; e.stopImmediatePropagation(); const R = rbOf(S); R.kitFish = R.kitFish === false ? true : false;
  addLog(S, R.kitFish ? 'ロボ：わかりました。出荷サイズの魚を毎朝さばいて冷凍します。' : 'ロボ：わかりました。魚はさばきません。冷凍庫にある分だけ使います。', 'info'); }, true);
// ---- 見た目（2026-12-12）：仕込み場は別室（保健所の許可を取った部屋）。置くとハウスが2.4m広がり、レジの右に部屋ができる ----
const KIT_W = 2.4, KIT_X = 3.55; // 部屋の左端（m）と幅
function kitCookFx() { const K = S && S.kitchen; if (K) K.cookAt = performance.now() / 1000; }
function kitRoomX() { return KIT_X + KIT_W / 2; } // ロボが作業する所
{ const _z = zenLayout; zenLayout = function () { const L = _z(); if (!(S && isMain(S) && S.eq && S.eq.kitchen)) return L; const d = KIT_W + 0.2;
  L.tanks = L.tanks.map(x => x + d); L.seps = (L.seps || []).map(x => x + d); L.sep += d; L.drums = (L.drums || []).map(x => x + d); L.beds.forEach(b => b.x += d);
  L.bedEnd += d; L.sumps = L.sumps.map(x => x + d); L.mach += d; L.scope += d; L.len += d; L.kit = KIT_X; return L; }; }
// 部屋の絵。front=true は手前の壁と調理台だけ（ロボが中にいるとき、ロボの上に重ねて「部屋の中にいる」ように見せる）
function kitRoomDraw(Rc, shadow, m, F, front) {
  const x = Math.round(m(KIT_X)), w = Math.round(m(KIT_W)), H = 78, y = F - H, now = performance.now() / 1000, K = kitOf(S), hot = now - (K.cookAt || -99) < 8;
  const gx = x + 6, gy = y + 14, gw = w - 22, gh = 36; // ガラス窓
  const wall = (rx, ry, rw, rh) => Rc(rx, ry, rw, rh, '#d9dcd6');
  if (!front) shadow(x, w, 0.35);
  // 壁（窓の穴を空けて4枚で描く）
  wall(x, y, w, gy - 1 - y); wall(x, gy + gh + 1, w, F - (gy + gh + 1)); wall(x, gy - 1, gx - 1 - x, gh + 2); wall(gx + gw + 1, gy - 1, x + w - (gx + gw + 1), gh + 2);
  Rc(x, y, w, 2, '#eef0ea'); Rc(x, y, 2, H, '#b9bdb6'); Rc(x + w - 2, y, 2, H, '#b9bdb6');
  Rc(gx - 1, gy - 1, gw + 2, 1, '#7f898d'); Rc(gx - 1, gy + gh, gw + 2, 1, '#7f898d'); Rc(gx - 1, gy - 1, 1, gh + 2, '#7f898d'); Rc(gx + gw, gy - 1, 1, gh + 2, '#7f898d'); // 窓枠
  if (!front) { Rc(gx, gy, gw, gh, hot ? '#3b3832' : '#2b2d2c'); Rc(gx, gy, gw, 2, hot ? '#f2d9a0' : '#a7b0ab'); // 中の明かり
    Rc(gx + 2, gy + 9, 11, gh - 16, '#eceff0'); Rc(gx + 2, gy + 9, 11, 1, '#ffffff'); Rc(gx + 11, gy + 13, 1, 5, '#9aa3a6'); } // 奥の業務用冷凍庫
  // 調理台（手前。ロボの腰から下はここに隠れる）
  Rc(gx, gy + gh - 9, gw, 1, '#d5dbdd'); Rc(gx, gy + gh - 8, gw, 8, '#838c8f');
  Rc(gx + 16, gy + gh - 12, 9, 3, '#cfd6d8'); Rc(gx + 17, gy + gh - 13, 7, 1, '#9fb6c0'); // 手洗いの流し
  Rc(gx + 29, gy + gh - 12, 8, 3, '#f5f3ea'); Rc(gx + 30, gy + gh - 13, 5, 1, '#3f7a35'); // まな板と葉物
  const fx = gx + gw - 14; Rc(fx, gy + gh - 15, 12, 6, '#40484c'); Rc(fx + 1, gy + gh - 14, 10, 2, hot ? '#d9a441' : '#7a6a3e'); // フライヤー
  if (hot) for (let i = 0; i < 6; i++) { const a = (now * 1.3 + i * 0.37) % 1, sx = fx + 2 + ((i * 3) % 9) + Math.round(Math.sin(now * 2 + i)), sy = gy + gh - 16 - Math.round(a * 13); if (a < 0.75) Rc(sx, sy, 1, 1, a < 0.35 ? '#f0efe8' : '#b8b6ad'); } // 湯気
  const dx = x + w - 14; Rc(dx, y + 16, 10, H - 16, '#c4c8c1'); Rc(dx + 7, y + 46, 2, 2, '#6b7378'); Rc(dx, y + 16, 10, 1, '#e8eae4'); // 扉
  Rc(x + 6, gy + gh + 6, 14, 5, '#2f5a6a'); Rc(x + 7, gy + gh + 7, 12, 1, '#cfe9ef'); // 許可証の札
}
function kitRobotIn() { const c = typeof ROBOT === 'object' && ROBOT.cur; return !!(c && (c.kind === 'fillet' || c.kind === 'fry') && c.ph === 'work' && Math.abs(ROBOT.x - kitRoomX()) < 0.45); }
{ const _st = uriStall; uriStall = function (Rc, box, shadow, m, F, t) { _st(Rc, box, shadow, m, F, t); if (S && kitOn(S)) kitRoomDraw(Rc, shadow, m, F, false); }; }
{ const _zr = zenRobot; zenRobot = function (Rc, box, shadow, lights, m, F, t) { const r = _zr.apply(this, arguments); try { if (S && kitOn(S) && kitRobotIn()) kitRoomDraw(Rc, shadow, m, F, true); } catch (e) { } return r; }; }
// 調理したら湯気を出す
{ const _k = kitSell; kitSell = function (S2, U) { const r = _k.apply(this, arguments); if (r && S2 === S) kitCookFx(); return r; }; }
// 始まらないわけを、売り場の欄に出す
function kitWhy(S2) { const w = [], big = bigFish(S2).filter(isFood), mx = Math.max(0, ...S2.fish.filter(f => !f.dead && isFood(f)).map(f => f.w)), fsp = FISH[S2.mainFish] || {};
  if (!kitG(S2) && !big.length && rbOf(S2).kitFish !== false) w.push(`フライ：出荷サイズ（${fsp.sellMinW || 250}g以上）の魚がまだいない（いちばん大きい魚 ${Math.round(mx)}g）`);
  if (new Set(uriOf(S2).stock.filter(l => l.n > 0).map(l => l.sp)).size < 2) w.push('サラダボウル：棚に野菜が2種類以上そろっていない');
  return w; }
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && kitOn(S)) { const w = kitWhy(S); if (w.length) html = html.replace('<div class="fx">', `<div class="sh" style="opacity:.75">${w.join('<br>')}</div><div class="fx">`); }
  return _p(id, html); }; }
// 置いたとき、どうなれば動き出すかを一度だけ知らせる
{ const _t = rbTick; rbTick = function (S2) { const r = _t.apply(this, arguments); try { if (kitOn(S2)) { const K = kitOf(S2); if (!K.hello) { K.hello = true; try { if (typeof fit === 'function') setTimeout(fit, 0); } catch (e) { }
  addLog(S2, `仕込み場ができました。ロボは毎朝8時に、出荷サイズ（${(FISH[S2.mainFish] || {}).sellMinW || 250}g以上）の魚をさばいて冷凍します。サラダボウルは棚に野菜が2種類以上あると作れます。売れ残った稚魚は小魚の唐揚げ用に冷凍します。`, 'good'); } } } catch (e) { } return r; }; }
// 買った直後に全景を組み直す（ハウスが広がり、部屋が描かれる）
{ const _b = buy; buy = function (S2, id) { const r = _b.apply(this, arguments); if (!r && id === 'kitchen') { try { if (typeof fit === 'function') setTimeout(fit, 0); } catch (e) { } } return r; }; }
// ---- 棚の絵は、ロボが品出しを終えてから増やす（2026-12-13）。お金や在庫はこれまでどおり収穫の時点で棚に入る（見た目だけ） ----
{ const _t = rbTask; rbTask = function (kind, o) { const r = _t.apply(this, arguments);
  try { if (kind === 'harvest' && S && S.uri && ROBOT.q.concat(ROBOT.cur ? [ROBOT.cur] : []).some(q => q.kind === 'shelve')) for (const l of S.uri.stock) if (l.t === S.t && l.pend == null) l.pend = S.t; } catch (e) { } return r; }; }
{ const _st = uriStall; uriStall = function (Rc, box, shadow, m, F, t) {
  const U = S && S.uri; if (!U || !U.stock.some(l => l.pend != null)) return _st.apply(this, arguments);
  const busy = ROBOT.q.some(q => q.kind === 'shelve') || (ROBOT.cur && ROBOT.cur.kind === 'shelve');
  if (!busy) { U.stock.forEach(l => { delete l.pend; }); return _st.apply(this, arguments); }
  U.stock.forEach(l => { if (S.t - l.pend > 24) delete l.pend; });
  const all = U.stock; U.stock = all.filter(l => l.pend == null); try { return _st.apply(this, arguments); } finally { U.stock = all; } }; }
