// ===== 売り場（2026-12-10）：採った野菜は棚に並べ、来たお客さんが買っていく。魚は注文があればロボがすくう =====
// 値段は評判で上がる（評判100で3倍＝ブランド野菜）。評判は売った物の品質で上がり下がりし、毎日少しずつ忘れられる。
// 来る人数は評判・曜日・天気で変わる。並べて2日たった葉物（実は5日）は、八百屋さんが同じ値で引き取る（出荷したものは必ずお金になる）。毎月1日に地代。
const URI_RENT = 10000;              // 地代（月）
const URI_HOURS = [9, 17];           // 開いている時間（9時〜17時台）
const URI_HW = { 9: 0.6, 10: 1, 11: 1.3, 12: 0.9, 13: 0.8, 14: 1, 15: 1.3, 16: 1.1, 17: 0.6 }; // 時間ごとの来やすさ
const URI_LIFE = { head: 120, cut: 120, fruit: 240 }; // 棚に置ける時間（h）。2026-12-12 保冷ショーケースで葉物5日・実10日（少しフィクション。2日だと棚がすぐ空になり、評判が上がらなかった）
const URI = { cap: null, cust: [], lt: 0, seq: 0 }; // cap：収穫を棚へ回している最中 / cust：全景を歩くお客さん（保存しない）
function uriOn(S2) { return !!S2 && isMain(S2) && !(S2.setup && !S2.setup.done); }
function uriOf(S2) { if (!S2.uri) S2.uri = { stock: [], n: 0, yen: 0, qa: null, day: { c: 0, n: 0, yen: 0, miss: 0, fish: 0 }, mon: null, prev: null }; return S2.uri; }
function uriMul(S2) { return 1 + Math.max(0, S2.rep) / 50; } // 評判0で1倍、50で2倍、100で3倍
function uriDow(S2) { return Math.floor(S2.t / 24) % 7; } // 5・6が土日
function uriUnitYen(S2, lot) { return Math.max(1, Math.round(lot.base * uriMul(S2))); }

// ---- 収穫を、売る代わりに棚へ ----
{ const _s = sell; sell = function (S2, yen, q) { if (URI.cap) { URI.cap.push({ yen, q }); return; } return _s(S2, yen, q); }; }
// 品質が落ちた主なわけ（収穫のときに一言添える）
const URI_QWHY = { n: '窒素不足で色が薄い', fe: '鉄不足で葉が黄色い', k: 'カリウム不足で葉のふちが傷んだ', ph: 'pHが合わず栄養を吸えなかった', ca: 'カルシウム不足で葉先が焼けた', heat: '暑さで葉先が焼け、苦くなった', salt: '塩分が多くて根が傷んだ', cold: '寒さで傷んだ', hot: '暑すぎて傷んだ', pest: '虫に食われた', dry: '根が乾いて傷んだ' };
function uriWhy(p) { const c = p.qc || {}, ks = Object.keys(c).filter(k => c[k] >= 3).sort((a, b) => c[b] - c[a]).slice(0, 2); const w = ks.map(k => URI_QWHY[k]); if (p.bolted) w.push('とう立ちして硬い'); else if (p.over) w.push('採り遅れて硬い'); return w.join('・'); }
{ const _al = addLog; addLog = function (S2, msg, kind) { if (URI.cap && typeof msg === 'string') { msg = msg.replace(/ ?¥[\d,]+ で売りました/, '売り場に並べました'); if (URI.why) msg = msg.replace(/（品質(\d+)）/, `（品質$1。${URI.why}）`); } if (URI.capB && typeof msg === 'string') msg = msg.replace(/売ったのは(\d+)株・¥[-\d,]+。/, '売り場に回したのは$1株。'); return _al(S2, msg, kind); }; }
{ const _h = harvest; harvest = function (S2, i) {
  if (!uriOn(S2)) return _h(S2, i);
  const p = S2.plants[i]; if (!p) return _h(S2, i);
  const sp = p.sp, P = PLANT[sp], units = (P.type === 'fruit' ? p.ripe : 1) * (p.n || 1), mul = priceMul(S2, sp);
  const yel = Math.min(1, p.yellow || 0), why = uriWhy(p), qx = q => Math.max(0, Math.round(q * (1 - 0.5 * yel))); // 黄色い葉はお客さんの目にも悪い
  URI.cap = []; URI.why = why; let r; try { r = _h(S2, i); } finally { const got = URI.cap; URI.cap = null; URI.why = '';
    if (!r && got.length) { const U = uriOf(S2); for (const g of got) { if (units <= 0) continue; const q = qx(g.q);
      if (q >= URI_QOK) { U.stock.push({ sp, n: units, q, base: g.yen / mul / units, t: S2.t }); continue; }
      U.badT = S2.t; // 出来の悪い野菜が出た：しばらく評判が上がりにくい（2026-12-13）
      const L = S2.log[0], tag = P.type === 'fruit' ? `（品質${q}${why ? '。' + why : ''}）` : ''; // 品質が低い物は棚に出さない（2026-12-12）：評判を落とさないよう八百屋さんへ、ひどい物は廃棄
      let tail; if (q < URI_QTOSS) { const gr = units * (P.type === 'head' ? 300 : P.type === 'fruit' ? 80 : 30), put = S2.bsf ? bsfAdd(S2, gr, true) : 0; if (!S2.bsf) S2.stats.scrapOut = (S2.stats.scrapOut || 0) + gr; // 廃棄はコンポストへ（ミズアブの箱。入りきらない分は外の堆肥）
        tail = `売り物にならないので、${put > 0 ? 'ミズアブの箱（コンポスト）に入れました' + (put < gr ? '。入りきらない分は外の堆肥へ' : '') : '外の堆肥に積みました'}。`; }
      else { const y = Math.max(1, Math.round(g.yen * 0.5)); S2.money += y; S2.stats.earned += y; ledger(S2, 'veg', y); uriMonVeg(S2, units); if (S2.uri && S2.uri.mon) S2.uri.mon.proc = (S2.uri.mon.proc || 0) + y; /* 2026-12-15 加工用も月の締めに出す */ tail = `店頭には出さず、加工用（ソース・ジュース）に安く引き取ってもらいました（¥${y.toLocaleString()}）。`; }
      if (L && typeof L.msg === 'string' && L.msg.includes('売り場に並べました')) L.msg = L.msg.replace('売り場に並べました', '').replace(/^(.*?)(摘んで|収穫して)/, (m0, a, v) => a + (v === '摘んで' ? '摘みました' : '収穫しました')).replace(/。また伸びてきます。$/, '。') .replace(/。?$/, '') + tag + '。' + tail + (P.type === 'cut' ? 'また伸びてきます。' : '');
      if (L) L.kind = 'warn'; } } }
  return r; }; }
const URI_QOK = 65, URI_QTOSS = 30; // 65を切ったら棚に出さず加工用に安く（評判を守る）、30を切ったら売り物にならずコンポストへ（2026-12-13 10→30。八百屋さんは傷んだ物を買わない）
// 品質が落ちてきたら、収穫の前にロボが一言（気づきにくいので）。65を切ったとき・10を切ったときに1回ずつ。70に戻ったら忘れる
TICK_AFTER.push(S2 => { if (S2 !== S || !uriOn(S2) || hourOf(S2) !== 12) return;
  S2.plants.forEach((p, i) => { if (!p) return; const q = Math.max(0, Math.round(p.q * (1 - 0.5 * Math.min(1, p.yellow || 0)))), w = p.qWarn || 0;
    if (q >= 70) { p.qWarn = 0; return; }
    const lv = q < URI_QTOSS ? 2 : q < URI_QOK ? 1 : 0; if (lv <= w) return; p.qWarn = lv; const why = uriWhy(p), nm = PLANT[p.sp].short;
    addLog(S2, `${typeof rbOn === 'function' && rbOn(S2) ? 'ロボ：' : ''}ベッド${i + 1}の${nm}の品質が${q}まで下がっています${why ? `（${why}）` : ''}。${lv === 2 ? 'このままだと、採っても売り物にならずコンポストへ回します。' : `${URI_QOK}を切った物は売り場に並べず、加工用に安く引き取ってもらいます。`}`, lv === 2 ? 'bad' : 'warn'); if (typeof rbTrouble === 'function' && typeof rbOn === 'function' && rbOn(S2)) rbTrouble(S2, 'qlow', { b: i + 1, nm, q, sy: typeof bedSymptoms === 'function' ? bedSymptoms(p).join('・') : '' }); }); }); // 2026-12-13 打つ手を選ぶ質問も
{ const _pb = rbPullBolted; rbPullBolted = function (S2, beds) { URI.capB = true; try { return _pb(S2, beds); } finally { URI.capB = false; } }; }

// ---- 1時間ごと：お客さん・売れ残り・地代 ----
function uriPoisson(l) { let k = 0, p = Math.exp(-l), s = p; const u = Math.random(); while (u > s && k < 40) { k++; p *= l / k; s += p; } return k; }
function uriHour(S2) {
  const U = uriOf(S2), h = hourOf(S2), D = dateOf(S2);
  // 月の締め：先月の売上と固定費を残して、今月を始める
  const key = D.y + '-' + D.m;
  if (!U.mon || U.mon.key !== key) { if (U.mon) U.prev = Object.assign({}, U.mon, { elec: (S2.stats.elec || 0) - U.mon.e0, water: (S2.stats.waterBill || 0) - U.mon.w0 });
    U.mon = { key, yen: 0, n: 0, c: 0, fy: 0, vy: 0, vn: 0, f0: S2.stats.fishSold || 0, e0: S2.stats.elec || 0, w0: S2.stats.waterBill || 0 };
    S2.money -= URI_RENT; ledger(S2, 'rent', -URI_RENT); if (U.prev) addLog(S2, `${D.m}月になった。地代 ¥${URI_RENT.toLocaleString()} を払った。先月の売り場の売上は ¥${Math.round(U.prev.yen).toLocaleString()}（${U.prev.n}点）${U.prev.proc ? `・加工用 ¥${Math.round(U.prev.proc).toLocaleString()}` : ''}。`, 'info'); }
  if (h === 0) { U.day = { c: 0, n: 0, yen: 0, miss: 0, fish: 0 }; if (S2.rep < 20) S2.rep = Math.min(20, S2.rep + 0.3); } // 評判は20を切ると忘れられない（ご近所は覚えている）
  if (!U.opened) { if (!U.stock.length && !bigFish(S2).length) return; U.opened = true; addLog(S2, '売り場を開けた。採れた物を並べると、ご近所の人が見に来る。', 'good'); } // 並べる物ができるまでは開けない
  if (h >= URI_HOURS[0] && h <= URI_HOURS[1]) {
    const wk = uriDow(S2) >= 5 ? 1.5 : 1, wx = S2.weather === 'typhoon' ? 0.1 : S2.weather === 'rain' ? 0.6 : 1;
    const perDay = (3 + Math.max(0, S2.rep) * 0.6) * wk * wx, k = uriPoisson(perDay * URI_HW[h] / 8.6);
    for (let j = 0; j < k; j++) uriCustomer(S2, U);
  }
  if (h === 18) uriClose(S2, U);
}
function uriCustomer(S2, U) {
  U.day.c++; if (U.mon) U.mon.c = (U.mon.c || 0) + 1; const live = U.stock.filter(l => l.n > 0); let bought = 0, yen = 0, fish = false;
  // 魚：出荷サイズがいれば、ときどき「1匹ください」
  const big = bigFish(S2);
  if (big.length && Math.random() < 0.12 + Math.max(0, S2.rep) / 1000) { const f = big[Math.floor(Math.random() * big.length)], y = Math.round(fishPrice(f) * (1 + Math.max(0, S2.rep) / 100));
    S2.fish = S2.fish.filter(x => x !== f); S2.money += y; S2.stats.earned += y; S2.stats.fishSold++; ledger(S2, 'fish', y); if (isFood(f)) S2.stats.tilapiaSold = (S2.stats.tilapiaSold || 0) + 1;
    yen += y; bought++; fish = true; U.day.fish++; }
  if (live.length) { // 野菜：並んでいる物から1種類選んで、いくつか
    const tot = live.reduce((a, l) => a + l.n, 0); let r = Math.random() * tot, lot = live[0]; for (const l of live) { r -= l.n; if (r <= 0) { lot = l; break; } }
    const sp = lot.sp, P = PLANT[sp]; let want = P.type === 'fruit' ? 3 + Math.floor(Math.random() * 6) : 1 + Math.floor(Math.random() * (P.type === 'head' ? 2 : 3));
    for (const l of U.stock) { if (l.sp !== sp || l.n <= 0 || want <= 0) continue; const k = Math.min(want, l.n); want -= k; l.n -= k; const y = uriUnitYen(S2, l) * k; yen += y; bought += k;
      S2.money += y; S2.stats.earned += y; ledger(S2, 'veg', y); uriMonVeg(S2, k);
      U.qa = U.qa == null || U.qaN == null ? l.q : U.qa * 0.9 + l.q * 0.1; U.qaN = (U.qaN || 0) + 1; // 2026-12-15 売れた物の品質のならし（前は75のまま動いていなかった）
      const g = l.q >= 85 ? 0.06 * (1 - S2.rep / 110) : l.q >= 65 ? 0.015 + 0.045 * (l.q - 65) / 20 * (1 - S2.rep / 110) : -0.3 * Math.min(1, ((65 - l.q) / 30) ** 2); /* 65を切ると下がる。少し切っただけなら少し、ひどいほど大きく */ S2.rep = Math.max(0, Math.min(100, S2.rep + (g > 0 ? g * URI_REP_GAIN * uriSlump(S2) : g) * k)); U.qa += (l.q - U.qa) * Math.min(1, 0.02 * k); }
    U.stock = U.stock.filter(l => l.n > 0);
  } else if (!fish) { U.day.miss++; if (U.mon) U.mon.miss = (U.mon.miss || 0) + 1; const dr = U.day.n > 0 ? 0 : Math.min(0.01, Math.max(0, 0.15 - (U.day.missRep || 0))); /* その日に1つでも売れていれば売り切れ＝評判は下げない。一日じゅう空なら1人−0.01・1日−0.15まで */ U.day.missRep = (U.day.missRep || 0) + dr; S2.rep = Math.max(0, S2.rep - dr); } // 棚が空っぽ：がっかりして帰る
  U.n += bought; U.yen += yen; U.day.n += bought; U.day.yen += yen; if (U.mon) { U.mon.n += bought; U.mon.yen += yen; }
  uriWalkIn(S2, bought > 0, fish);
}
function uriClose(S2, U) {
  let ws = 0, wn = 0; const tossed = {};
  U.stock = U.stock.filter(l => { if (S2.t - l.t < URI_LIFE[PLANT[l.sp].type]) return true; const y = Math.round(uriUnitYen(S2, l) * l.n); /* 出荷したものは必ずお金になる（棚の売れ残りは八百屋さんが同じ値で引き取る。お店の切り盛りのゲームにはしない） */ ws += y; wn += l.n; tossed[l.sp] = (tossed[l.sp] || 0) + l.n; return false; });
  if (wn) uriMonVeg(S2, wn); if (ws) { S2.money += ws; S2.stats.earned += ws; ledger(S2, 'veg', ws); }
  const d = U.day, parts = [`今日のお客さんは${d.c}人。${d.n}点・¥${Math.round(d.yen).toLocaleString()} 売れた`];
  if (d.fish) parts.push(`（魚${d.fish}匹をすくった）`); if (d.miss) parts.push(`。棚が空で帰った人が${d.miss}人`);
  if (wn) parts.push(`。売れ残りの${Object.entries(tossed).map(([k, v]) => PLANT[k].short + v).join('・')}を八百屋さんに引き取ってもらった（¥${ws.toLocaleString()}）`);
  if (d.c || wn) addLog(S2, '売り場：' + parts.join('') + '。', 'info');
}
TICK_AFTER.push(S2 => { try { if (S2 === S && uriOn(S2)) uriHour(S2); } catch (e) { console.warn(e); } });

// ---- 全景：お客さんが歩いてきて、ロボが応対する ----
function uriWalkIn(S2, bought, fish) {
  if (typeof speed === 'undefined' || speed > FF * 9 || URI.cust.length >= 4) return;
  const L = ZEN.L || zenLayout();
  URI.cust.push({ x: -0.4 - URI.cust.length * 0.3, st: 'in', w: 0, bx: L.shop + 0.3 + Math.random() * 1.4, seed: (URI.seq++ * 7919 + Math.floor(S2.t)) % 1000, bought, fish, ph: 0 });
  if (fish) ROBOT.q.push({ kind: 'net', tx: rbTankX(), dir: -1, pose: 'lean', dur: 4 });
  if (!ROBOT.q.some(c => c.kind === 'serve') && !(ROBOT.cur && ROBOT.cur.kind === 'serve')) ROBOT.q.push({ kind: 'serve', tx: L.reg + 0.72, dir: -1, pose: 'lean', dur: 2.2 });
}
// お客さん：入口から入って棚の前で品物を見る → レジの向こう側に並ぶ → 袋を持って入口へ。ロボはレジの手前（右）で応対
function uriStepCust(dt) { if (speed === 0) return; // 一時停止中はお客さんも止まる
  const fast = speed === RT ? 1 : speed <= FF + 1e-6 ? 4 : 10, v = 0.9 * dt * fast, slow = dt * Math.min(2, fast), L = ZEN.L || zenLayout();
  const go = (c, to) => { const d = to - c.x; if (Math.abs(d) < 0.02) return true; c.x += Math.sign(d) * Math.min(Math.abs(d), v); c.ph += Math.min(Math.abs(d), v); c.dir = Math.sign(d); return false; };
  let k = 0;
  for (const c of URI.cust) {
    if (c.st === 'in') { if (go(c, c.bx)) { c.st = 'look'; c.w = 0; } }
    else if (c.st === 'look') { c.w += slow; c.dir = 1; if (c.w > 3) c.st = 'reg'; }
    else if (c.st === 'reg' || c.st === 'pay') { const slot = L.reg - 0.22 - k * 0.45; k++; if (go(c, slot)) { if (c.st === 'reg') { c.st = 'pay'; c.w = 0; } c.dir = 1; } if (c.st === 'pay') { c.w += slow; if (c.w > 4 && k === 1) c.st = 'out'; } }
    else { go(c, -1.3); c.dir = -1; } }
  URI.cust = URI.cust.filter(c => c.x > -1.25);
}
// 服：外の気温で、半袖・上着・コート。熱帯は帽子が多い
const URI_SHIRT = ['#e9e4d8', '#e8c95a', '#7fb0d6', '#d9735a', '#8fbf7a', '#c9a3d6', '#f0f0ee', '#5f7fa8'];
const URI_COAT = ['#3a3f4a', '#5a4632', '#6a2f2f', '#2f4a5a', '#4a4a3a', '#7a6a58'];
const URI_PANTS = ['#2e3a5c', '#3b3b3b', '#6b5a44', '#44557d', '#d8d0bc'];
const URI_SKIN = ['#ecc9aa', '#d9a989', '#c08b6c', '#94644f', '#6a4538'];
const URI_HAIR = ['#1c1714', '#3a2a20', '#6b4c35', '#9a9a96', '#2a2320'];
function uriPerson(Rc, x0, F, c, dir, outT, cl) {
  const r = k => (Math.sin(c.seed * 12.9898 + k * 78.233) * 43758.5453) % 1, pick = (a, k) => a[Math.floor(Math.abs(r(k)) * a.length) % a.length];
  const coat = outT < 8, jacket = !coat && outT < 18, hot = outT >= 25 || cl === 'tropic';
  const skin = pick(URI_SKIN, 1), hair = pick(URI_HAIR, 2), top = coat || jacket ? pick(URI_COAT, 3) : pick(URI_SHIRT, 3), pants = hot && Math.abs(r(4)) < 0.5 ? pick(URI_PANTS, 5) : pick(URI_PANTS, 6);
  const tall = Math.round(Math.abs(r(7)) * 6), hipY = F - 29 - Math.round(tall / 2), sh = hipY - 23 - Math.round(tall / 2), hx = Math.round(x0);
  const walk = c.st === 'in' || c.st === 'reg' || c.st === 'out', ph = c.ph / 0.55 * Math.PI * 2, sw = walk ? Math.sin(ph) : 0;
  const shorts = hot && Math.abs(r(8)) < 0.45;
  // 脚（2本。歩くと前後に開く）
  for (const s of [-1, 1]) { const off = Math.round(s * sw * 4); for (let y = hipY; y < F; y++) { const u = (y - hipY) / (F - hipY), lx = hx - 1 + Math.round(off * u) * dir;
      Rc(lx, y, 3, 1, shorts && u > 0.4 ? skin : pants); } Rc(hx - 1 + off * dir + (dir > 0 ? 0 : -1), F - 2, 4, 2, '#2a2422'); }
  // 胴（コートは長い）
  const bot = coat ? hipY + 10 : hipY + 1; Rc(hx - 4, sh, 9, bot - sh, top); Rc(hx - 4, sh, 9, 1, zenMix(top, '#ffffff', 0.25)); Rc(dir > 0 ? hx - 4 : hx + 4, sh + 1, 1, bot - sh - 1, zenMix(top, '#000000', 0.25));
  // 腕：歩くと振る。待つときは前で手を組む／買い物袋
  const ax = hx + (dir > 0 ? 1 : -1), arm = walk ? Math.round(-sw * 3) : 2; for (let y = sh + 1; y < sh + 19; y++) { const u = (y - sh) / 19; Rc(ax + Math.round(arm * u) * dir, y, 2, 1, u > 0.85 || (!coat && !jacket && u > 0.35) ? skin : top); }
  if (c.st === 'out' && c.bought) { const bx = ax + arm * dir - 2, by = sh + 18; Rc(bx, by, 6, 7, c.fish ? '#dfe6e3' : '#f2f2ee'); Rc(bx, by, 6, 1, '#c9cfcc'); if (!c.fish) { Rc(bx + 1, by - 2, 2, 2, ZR.leaf[3]); Rc(bx + 3, by - 3, 2, 3, ZR.leaf[2]); } else Rc(bx + 1, by + 3, 4, 1, '#5f7f8f'); }
  // 頭
  const hy = sh - 10; Rc(hx - 3, hy, 8, 9, skin); Rc(hx - 3, hy, 8, 3, hair); Rc(dir > 0 ? hx - 3 : hx + 2, hy + 2, 3, 4, hair); Rc(hx + (dir > 0 ? 3 : -2), hy + 4, 1, 1, '#1c1714');
  if (coat && Math.abs(r(9)) < 0.6) { Rc(hx - 4, hy - 2, 10, 4, pick(['#a83a32', '#3a5a8a', '#d9d4c8', '#4a6a3a'], 10)); } // 毛糸の帽子
  else if (hot && Math.abs(r(9)) < 0.5) { Rc(hx - 6, hy + 1, 14, 1, '#d9c27a'); Rc(hx - 3, hy - 2, 8, 3, '#e6d08a'); Rc(hx - 3, hy, 8, 1, '#a8452f'); } // 麦わら帽子
}
// 売り場：ハウスの入口を開けたところに簡単な棚（横2m・3段）とレジ台（50cm）。棚の箱は並んでいる物の色で埋まる。魚がいれば棚の下にクーラーボックス
function uriStall(Rc, box, shadow, m, F, t) {
  const L = ZEN.L || zenLayout(), U = S.uri || { stock: [] };
  // 入口：開けた戸と枠
  Rc(2, F - 82, 2, 82, ZR.steel[1]); Rc(14, F - 82, 2, 82, ZR.steel[1]); Rc(2, F - 82, 14, 2, ZR.steel[2]); Rc(4, F - 80, 2, 78, ZR.hdpe[3]); // 開けた戸（枠に寄せてある）
  const st = typeof zb === 'function' ? zb('shelf') : 2, sr = typeof zb === 'function' ? zb('reg') : 2;
  const x = Math.round(m(L.shop)), w = Math.round(m(2.0));
  if (st === 1) { shadow(x + 10, 40, 0.3); box(x + 10, F - 16, 40, 16, ZR.wood); Rc(x + 29, F - 16, 2, 16, '#c9b27a'); }
  if (st === 2) {
    shadow(x, w, 0.3); const tiers = [F - 12, F - 26, F - 40];
    for (const ux of [0, Math.round(w / 2) - 1, w - 2]) Rc(x + ux, F - 46, 2, 46, ZR.steel[2]); // 支柱
    // 並んでいる物：品目ごとに箱を割り振る（多い物ほど箱が多い）
    const by = {}; for (const l of U.stock) by[l.sp] = (by[l.sp] || 0) + l.n; const items = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const NC = 12, tot = items.reduce((a, [, n]) => a + n, 0), slots = []; for (const [sp, n] of items) { const c = Math.max(1, Math.round(n / Math.max(1, tot) * Math.min(NC, items.length * 3))); for (let j = 0; j < c && slots.length < NC; j++) slots.push([sp, Math.min(1, n / (c * 8))]); }
    const cw = Math.floor((w - 6) / 4);
    tiers.forEach((ty, ti) => { box(x - 1, ty, w + 2, 2, ZR.wood, { grad: false });
      for (let j = 0; j < 4; j++) { const cx = x + 3 + j * cw, cy = ty - 5, it = slots[ti * 4 + j]; Rc(cx, cy, cw - 3, 5, ZR.wood[2]); Rc(cx, cy, cw - 3, 1, ZR.wood[3]); Rc(cx + 1, cy + 2, cw - 5, 1, ZR.wood[1]);
        if (!it) continue; const [sp, f] = it, hgt = 1 + Math.round(f * 4), col = sp === 'tomato' ? ZR.red : sp === 'lettuce' ? ZR.leafY : ZR.leaf;
        for (let i = 1; i < cw - 4; i++) { const hh = hgt + ((i * 7 + j + ti) % 3 === 0 ? 1 : 0); for (let q = 0; q < hh; q++) Rc(cx + i, cy - q, 1, 1, col[(i + q) % 2 ? 3 : 2]); if (sp === 'chard' && i % 3 === 0) Rc(cx + i, cy, 1, 1, ZR.red[2]); }
        Rc(cx + 2, ty + 2, 4, 2, '#f5f3ea'); } }); // 値札
    if (bigFish(S).length) { const kx = x + w - 20; box(kx, F - 9, 15, 9, ZR.hdpe); Rc(kx, F - 9, 15, 2, '#4f86a8'); } // 魚：クーラーボックス
  }
  const rx = Math.round(m(L.reg)), rw = Math.round(m(0.5));
  if (sr === 1) { shadow(rx, rw, 0.3); box(rx, F - 12, rw, 12, ZR.wood); Rc(rx + Math.round(rw / 2) - 1, F - 12, 2, 12, '#c9b27a'); }
  if (sr === 2) { shadow(rx, rw, 0.3); box(rx, F - 34, rw, 34, ZR.wood); Rc(rx, F - 34, rw, 2, ZR.wood[4]); Rc(rx + 2, F - 28, rw - 4, 1, ZR.wood[1]);
    Rc(rx + 9, F - 41, 9, 7, '#2a2f33'); Rc(rx + 10, F - 40, 5, 3, '#8fd0a0'); Rc(rx + 9, F - 41, 9, 1, '#4a5258'); Rc(rx + 2, F - 36, 6, 2, '#c9cfcc'); } // レジと釣り銭トレー
}
{ const _zr = zenRobot; zenRobot = function (Rc, box, shadow, lights, m, F, t) {
  if (isMain(S)) { if (URI.forS !== S || (S.setup && !S.setup.done) || !(S.uri && S.uri.opened)) { URI.cust.length = 0; URI.forS = S; } // 前のゲームのお客さんが残っていた（2026-12-13）。店を開けるまでは誰も来ない
    const now = performance.now() / 1000, dt = Math.min(0.1, now - (URI.lt || now)); URI.lt = now; uriStepCust(dt);
    uriStall(Rc, box, shadow, m, F, t); const oT = outdoorT(S), cl = S.climate;
    for (const c of URI.cust) { shadow(m(c.x) - 5, 10, 0.25); uriPerson(Rc, m(c.x), F, c, c.dir || 1, oT, cl); } }
  return _zr(Rc, box, shadow, lights, m, F, t); }; }

// ---- カード：売上・出荷・評判・品質・棚・月の固定費 ----
// 今月・先月の収支（2026-12-13）：毎日の帳簿（S.fin）から月ごとに足す。開業資金は入れない
// 出来の悪い野菜（品質65未満）が採れたら、そこから7日は評判が上がりにくい（直後は0、7日でもとに戻る）。下げはしない（2026-12-13）
const URI_REP_GAIN = 0.75; // 評判の上がり方（2026-12-13：全体に少し上げにくく。1＝前と同じ）。下がり方は変えない
function uriSlump(S2) { const U = uriOf(S2); return U.badT == null ? 1 : Math.max(0, Math.min(1, (S2.t - U.badT) / (24 * 7))); }
function uriMonthBal(S2) {
  const key = t => { const D = dateOf(Object.assign({}, S2, { t })); return D.y * 12 + D.m; }, now = key(S2.t), B = { [now]: { inc: 0, out: 0 }, [now - 1]: { inc: 0, out: 0 } };
  const add = (k, o) => { const b = B[k]; if (!b) return; for (const c in o) { if (c === 'day' || c === 'money' || c === 'today' || c === 'fund') continue; const v = o[c]; if (typeof v !== 'number') continue; if (v > 0) b.inc += v; else b.out -= v; } };
  for (const f of S2.fin || []) add(key(f.day * 24 + 12), f); add(now, S2.led || {});
  return { now: B[now], prev: B[now - 1] };
}
function uriCss() { if (document.getElementById('uri-css')) return; const st = document.createElement('style'); st.id = 'uri-css'; st.textContent = `body.cards .c-uri .bal{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;padding:2px 0 8px;margin-bottom:6px;border-bottom:1px solid rgba(255,255,255,.08)}body.cards .c-uri .bal small{flex:0 0 100%;font-size:12px;opacity:.7}body.cards .c-uri .bal b{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.01em}body.cards .c-uri .bal span{font-size:13px;opacity:.85;font-variant-numeric:tabular-nums}body.cards .c-uri .up{color:#9fd8a6}body.cards .c-uri .down{color:#f08a7a}body.cards .c-uri .bal i{font-style:normal}
body.cards .c-uri { padding: 10px 12px; }
body.cards .c-uri .big { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 6px; margin-bottom: 8px; }
body.cards .c-uri .big span { display: flex; flex-direction: column; } body.cards .c-uri .big small { color: #8a969c; font-size: 11px; }
body.cards .c-uri .big b { font: 700 20px/1.15 var(--f-num, ui-monospace, monospace); color: #f1f3f3; } body.cards .c-uri .big b small { font-size: 11px; color: #8a969c; margin-left: 2px; }
body.cards .c-uri .big b.two { font-size: 15px; display: flex; align-items: baseline; gap: 4px; white-space: nowrap; } body.cards .c-uri .big b.two em { font-size: 11px; font-weight: 500; font-style: normal; color: #8a969c; min-width: 2.4em; font-family: sans-serif; }
body.cards .c-uri .mt { display: grid; grid-template-columns: 3em 1fr 2.4em; gap: 8px; align-items: center; margin: 3px 0; font-size: 12px; color: #c9d0d3; }
body.cards .c-uri .mt i { height: 8px; background: #1f272b; border-radius: 4px; overflow: hidden; } body.cards .c-uri .mt u { display: block; height: 100%; background: #9cc48a; }
body.cards .c-uri .mt.r u { background: #e3b75a; } body.cards .c-uri .mt span { text-align: right; font: 700 12px var(--f-num, ui-monospace, monospace); }
body.cards .c-uri .sh, body.cards .c-uri .fx { font-size: 12px; color: #9aa6ab; margin-top: 6px; line-height: 1.5; } body.cards .c-uri .sh b { color: #d9dfe1; font-weight: 600; }`; document.head.appendChild(st); }
function uriCard() {
  let el = document.getElementById('cd-uri'); const on = CARDS.on && uriOn(S);
  if (!el) { if (!on) return; const g = document.getElementById('cd-graph'); if (!g) return; uriCss(); el = document.createElement('section'); el.className = 'card c-uri'; el.id = 'cd-uri'; g.closest('section').before(el); }
  el.hidden = !on; if (!on) return;
  const U = uriOf(S), Y = n => '¥' + Math.round(n).toLocaleString(), mo = U.mon || { yen: 0, n: 0, e0: 0, w0: 0 };
  const by = {}; for (const l of U.stock) { const b = by[l.sp] || (by[l.sp] = { n: 0, y: 0 }); b.n += l.n; b.y = Math.max(b.y, uriUnitYen(S, l)); }
  const shelf = Object.entries(by).map(([sp, b]) => `<b>${PLANT[sp].short}</b> ${b.n}${PLANT[sp].type === 'fruit' ? '個' : '株'}（${Y(b.y)}）`).join('・') || '空っぽ';
  const elec = (S.stats.elec || 0) - mo.e0, water = (S.stats.waterBill || 0) - mo.w0, open = hourOf(S) >= URI_HOURS[0] && hourOf(S) <= URI_HOURS[1];
  const MB = uriMonthBal(S), net = MB.now.inc - MB.now.out, pn = MB.prev.inc - MB.prev.out, sg = v => (v >= 0 ? '+' : '−') + '¥' + Math.abs(Math.round(v)).toLocaleString();
  const bal = `<div class="bal"><small>今月の収支</small><b class="${net >= 0 ? 'up' : 'down'}">${sg(net)}</b><span>入 ${Y(MB.now.inc)}・出 ${Y(MB.now.out)}${MB.prev.inc || MB.prev.out ? `／先月 <i class="${pn >= 0 ? 'up' : 'down'}">${sg(pn)}</i>` : ''}</span></div>`;
  cardsPut('cd-uri', bal + `<div class="big"><span><small>今月の売上</small><b class="two"><em>魚</em>${Y(mo.fy || 0)}</b><b class="two"><em>野菜</em>${Y(mo.vy || 0)}</b></span><span><small>今月の出荷</small><b class="two"><em>魚</em>${Math.max(0, (S.stats.fishSold || 0) - (mo.f0 ?? (S.stats.fishSold || 0)))}<small>点</small></b><b class="two"><em>野菜</em>${mo.vn || 0}<small>点</small></b></span><span><small>今月のお客さん</small><b>${mo.c || 0}<small>人</small></b></span></div>
    <div class="mt r"><b>評判</b><i><u style="width:${Math.min(100, S.rep).toFixed(0)}%"></u></i><span>${Math.floor(S.rep)}</span></div>
    <div class="mt"><b>売れた品質</b><i><u style="width:${U.qaN ? Math.min(100, U.qa).toFixed(0) : 0}%"></u></i><span>${U.qaN ? Math.round(U.qa) : '—'}</span></div>
    ${uriSlump(S) < 1 ? `<div class="sh" style="color:#f0c070">出来の悪い野菜が出たので、あと${Math.ceil((1 - uriSlump(S)) * 7)}日は評判が上がりにくい</div>` : ''}<div class="sh">棚（${open ? '開店中' : '閉店'}・値段は評判で×${uriMul(S).toFixed(1)}）：${shelf}</div>
    ${uriLines(URI_LINES)}<div class="fx">今月の固定費 ${Y(URI_RENT + elec + water)}（地代 ${Y(URI_RENT)}・電気 ${Y(elec)}・水道 ${Y(water)}）${U.prev ? `／先月の売り場の売上 ${Y(U.prev.yen)}` : ''}${uriLines(URI_FX)}</div>`);
}
{ const _cr = cardsRender; cardsRender = function (...a) { const r = _cr.apply(this, a); try { uriCard(); } catch (e) { console.warn(e); } return r; }; }

// 今月の売上・出荷を魚と野菜に分けて数える（2026-12-12）。売上は帳簿（ledger）の魚・野菜の入金を全部（売り場・八百屋・出荷）。
// 出荷の点数：魚は売った匹数（fishSold の増え）、野菜は売り場で売れた数＋八百屋さんに引き取ってもらった数
function uriMonVeg(S2, n) { try { const U = uriOf(S2); if (U.mon) U.mon.vn = (U.mon.vn || 0) + n; } catch (e) { } }
{ const _l = ledger; ledger = function (S2, cat, yen) { _l.apply(this, arguments); try { if (yen > 0 && (cat === 'fish' || cat === 'veg') && S2.uri) { const U = uriOf(S2); if (U.mon) { const k = cat === 'fish' ? 'fy' : 'vy'; U.mon[k] = (U.mon[k] || 0) + yen; } } } catch (e) { } }; }
