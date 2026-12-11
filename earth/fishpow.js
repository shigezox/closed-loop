// ===== 魚の数と停電（2026-12-11）=====
// 魚：稚魚が生まれて数が増えたら、ロボが「何匹減らしますか」と聞く。1匹から、小さい魚からか大きい魚からかを選ぶ
// 停電：台風のほか、夏の雨の日には雷でも止まる。台風はたまに長引く。ポータブル電源（1台1kWh）があれば、
//       ポンプとエアだけはその電気で動く。使った分は電気が戻ると少しずつ充電される

// ---- 予備電源 ----
const BAT_KWH = 1, BAT_CHG = 0.2; // 1台の容量（kWh）・1時間に充電できる量（kWh）
SHOP.splice(Math.max(0, SHOP.findIndex(x => x.id === 'circ')), 0, { id: 'batt', cat: '機材', name: 'ポータブル電源（1kWh）', what: '停電のあいだポンプとエアを動かす', price: 80000, batt: true, note: '停電すると自動で切り替わり、ポンプとエアだけを動かす。台数を増やすほど長くもつ。電気が戻ると充電される。' }); // 機材の並びの先のほうに
SHOP_NM.batt = ['ポータブル電源', '停電でもポンプとエアを動かす（1台1kWh）'];
function batCap(S2) { return (S2.batN || 0) * BAT_KWH; }
function batLive(S2) { return S2.outage > 0 && (S2.batE || 0) > 0; }
function batLoadKW(S2) { // 停電中に電源が受け持つ分（ポンプとエア）
  let w = 0;
  if (S2.eq.pump && S2.pumpOk) w += 7 * (0.3 + 0.7 * (S2.pumpPower || 1));
  if (S2.eq.air) w += airModel(S2).w * (0.6 + 0.4 * (S2.airPower || 1)) * (isMain(S2) ? (S2.tanks || 1) : 1);
  return w / 1000;
}
{ const _b = buy; buy = function (S2, id) { const r = _b(S2, id); if (!r) { const it = SHOP.find(x => x.id === id); if (it && it.batt) { S2.batN = (S2.batN || 0) + 1; S2.batE = (S2.batE || 0) + BAT_KWH; } } return r; }; }
{ const _p = pumpRunning; pumpRunning = function (S2) { return _p(S2) || (batLive(S2) && S2.eq.pump && S2.pumpOk && !pumpDry(S2)); }; }
{ const _a = airRunning; airRunning = function (S2) { return _a(S2) || (batLive(S2) && !!S2.eq.air); }; }
{ const _t = tick; tick = function (S2) {
  if (S2.outage > 0 && !S2._outW) { S2._outW = true; S2._outT = S2.t; // 停電が始まった
    if ((S2.batE || 0) > 0) { const kw = batLoadKW(S2); addLog(S2, `ポータブル電源に切り替わった。ポンプとエアは動いている（残り${S2.batE.toFixed(1)}kWh・約${kw > 0 ? Math.floor(S2.batE / kw) : 99}時間分）。`, 'info'); } }
  if (S2.outage > 0 && (S2.batE || 0) > 0) { S2.batE = Math.max(0, S2.batE - batLoadKW(S2)); if (S2.batE <= 0) addLog(S2, 'ポータブル電源が空になった。ポンプとエアが止まった。', 'bad'); }
  _t(S2);
  if (!S2.outage) { S2._outW = false;
    if ((S2.batE || 0) < batCap(S2)) S2.batE = Math.min(batCap(S2), (S2.batE || 0) + BAT_CHG); }
}; }
// 雷の停電（夏の雨の日）と、長引く台風
{ const _n = newDay; newDay = function (S2) {
  const was = S2.outage; _n(S2);
  if (!isMain(S2)) return;
  const OUT_GAP = 330 * 24, recent = S2.lastOutT != null && S2.t - S2.lastOutT < OUT_GAP; /* 停電は1年に1回くらいまで（2026-12-11：台風と雷で何度も止まってきつかった） */
  if (S2.outage > was && recent) { S2.outage = was; if (S2.log[0] && S2.log[0].msg.startsWith('台風で停電')) S2.log[0].msg = '台風が来た。電気は止まらなかった。'; }
  if (S2.outage > was) S2.lastOutT = S2.t;
  if (S2.weather === 'typhoon' && S2.outage > was && rnd(S2) < 0.25) { const add = 4 + Math.floor(rnd(S2) * 16); /* 長引くのは最大20時間ほど（前は最大48時間） */ S2.outage += add; addLog(S2, `電線が倒れたらしい。復旧まで${S2.outage}時間ほどかかる見込み。`, 'bad'); }
  const d = dayOfYear(S2);
  if (!S2.outage && !recent && S2.weather === 'rain' && d > 160 && d < 260 && rnd(S2) < 0.12) { S2.lastOutT = S2.t; S2.outage = 1 + Math.floor(rnd(S2) * 3); addLog(S2, `雷で停電。${S2.outage}時間ほどポンプもエアも止まる。`, 'bad'); }
}; }

// ---- 魚の数：増えたら「何匹減らしますか」 ----
const CROWD_STEP = 10; // 前に決めたときより何匹増えたら聞くか
function crowdDens(S2) { return fishBiomass(S2) / Math.max(1, S2.vol); }
{ const _f = rbFish; rbFish = function (S2, R, h) {
  _f(S2, R, h);
  const n = rbAlive(S2); if (R.crowdAt == null) R.crowdAt = n;
  if (h === 10 && n >= 2 && (n >= R.crowdAt + CROWD_STEP || crowdDens(S2) > Math.max(25, (R.crowdD || 0) * 1.3))) rbAsk(S2, 'crowd');
}; }
RB_NO_NAME.crowd = '魚の数を減らすこと';
RB_TIP.crowd = 'stocking';
function rbW(w) { return w >= 1000 ? (w / 1000).toFixed(1) + 'kg' : w >= 10 ? Math.round(w) + 'g' : w.toFixed(1) + 'g'; }
function crowdPick(S2, k, how) { const L = S2.fish.filter(f => !f.dead && !(f.brood > 0)).sort((a, b) => how === 'big' ? b.w - a.w : a.w - b.w); return L.slice(0, k); }
{ const _h = rbHtml; rbHtml = function (S2) {
  const R = rbOf(S2), a = R.asks[0];
  if (!a || a.id !== 'crowd') return _h(S2);
  const alive = S2.fish.filter(f => !f.dead), n = alive.length; if (n < 2) { R.asks.shift(); return _h(S2); }
  if (!ROBOT.de || ROBOT.de.cw == null) { const cw = R.capCw || 'small', L = crowdPick(S2, 1e9, cw); let bio = fishBiomass(S2), d = 0; const tgt = 20 * S2.vol; for (const f of L) { if (bio <= tgt) break; bio -= f.w; d++; } ROBOT.de = { d: Math.max(1, d), cw }; } /* はじめから、水1Lあたり20gまで減らす数（前は1匹） */
  const E = ROBOT.de; E.d = Math.max(1, Math.min(n - 1, E.d));
  const fry = alive.filter(f => f.w < 2).length, big = bigFish(S2).length, pick = crowdPick(S2, E.d, E.cw), yen = pick.reduce((t, f) => t + fishPrice(f), 0);
  const more = rbTipLink('crowd') + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">魚は今${n}匹です。何匹か減らしますか？${more}<div class="fact">合計${(fishBiomass(S2) / 1000).toFixed(1)}kg・水1Lあたり${crowdDens(S2).toFixed(1)}g${fry ? `・2g未満の稚魚${fry}匹` : ''}${big ? `・出荷できる大きさ${big}匹` : ''}${R.crowdAt != null ? `／前に決めたときは${R.crowdAt}匹` : ''}</div></div>
    <div class="row"><button data-rbcw="small" aria-pressed="${E.cw === 'small'}">小さい魚から</button><button data-rbcw="big" aria-pressed="${E.cw === 'big'}">大きい魚から</button></div>
    ${rbStepper('rbcr', E.d + '匹減らす（残り' + (n - E.d) + '匹）')}
    ${pick.length ? `<div class="fact">出荷する魚：${pick.length > 1 ? `${rbW(Math.min(...pick.map(f => f.w)))}〜${rbW(Math.max(...pick.map(f => f.w)))}` : rbW(pick[0].w)}${Math.max(...pick.map(f => f.w)) < 2 ? `（稚魚として通販・1匹¥${fishSp(pick[0]).fryPrice}）` : Math.max(...pick.map(f => f.w)) < fishSp(pick[0]).sellMinW ? `（${fishSp(pick[0]).sellMinW}g未満なので安い）` : ''}${E.cw === 'big' && pick.every(f => f.w < fishSp(f).sellMinW) && bigFish(S2).length === 0 && alive.some(f => f.w >= fishSp(f).sellMinW) ? '。出荷できる大きさの魚は、みな親として残しています' : ''}</div>` : ''}
    <div class="opts"><button class="go" data-rb="crowdok">${E.d}匹 出荷する（¥${yen.toLocaleString()}）</button><button data-rb="crowdkeep">このままにする</button><button data-rb="later">今は決めない</button></div>`;
}; }
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0];
  if (!a || a.id !== 'crowd') return; const E = ROBOT.de || (ROBOT.de = { d: 1, cw: 'small' });
  const stop = () => { e.stopImmediatePropagation(); ROBOT.uiKey = null; rbRender(); };
  if (b.dataset.rbcw) { E.cw = b.dataset.rbcw; return stop(); }
  if (b.dataset.rbcr) { const n = rbAlive(S), st = E.d < 20 ? 1 : E.d < 100 ? 5 : 10; E.d = Math.max(1, Math.min(n - 1, E.d + st * +b.dataset.rbcr)); return stop(); }
  const v = b.dataset.rb;
  if (v === 'crowdok') { const L = crowdPick(S, E.d, E.cw); let yen = 0; const al = addLog; addLog = () => {}; try { for (const f of L) { const p = fishPrice(f); if (!sellFishById(S, f.id)) yen += p; } } finally { addLog = al; } // 1匹ずつの記録はまとめる
    addLog(S, `ロボ：${E.cw === 'big' ? '大きい' : '小さい'}魚から${L.length}匹すくって出荷しました（¥${yen.toLocaleString()}）。残り${rbAlive(S)}匹。`, 'info');
    rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); R.crowdAt = rbAlive(S); R.crowdD = crowdDens(S); R.fishN = rbAlive(S); }
  else if (v === 'crowdkeep') { R.crowdAt = rbAlive(S); R.crowdD = crowdDens(S); addLog(S, `ロボ：わかりました。${R.crowdAt}匹のままにします。`, 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true);
}, true);

// 決まりごとから、いつでも魚を減らせる（2026-12-11）
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || rbAlive(S2) < 2) return h;
  const row = `<div class="rr"><span class="k">魚を減らす</span><span class="v">今${rbAlive(S2)}匹・${(fishBiomass(S2) / 1000).toFixed(1)}kg</span><button data-rr="crowd">減らす</button></div>`;
  const i = h.indexOf('<span class="k">大きくなった魚</span>'); if (i < 0) return h.replace('</details>', row + '</details>');
  const j = h.indexOf('</div>', i) + 6; return h.slice(0, j) + row + h.slice(j); }; }

// ===== 親として残す：出荷しても、大人になったばかりの若いオスとメスを残す（2026-12-11） =====
// オス1に対してメス3くらい（口で子育てするので、メスが多いほど増える）。残す魚は売らない・減らさない
const KEEP_MAX = 30;
function keepSet(S2) { const R = S2.rb, n = R ? R.keepN || 0 : 0; if (!n) return null;
  const al = S2.fish.filter(f => !f.dead), mw = (fishSp(al[0] || {}) || {}).matureW || 100; // 親は「大人になったばかりの若い魚」から選ぶ。いちばん大きい魚は出荷に回す（2026-12-11）
  const by = sx => { const L = al.filter(f => f.sex === sx); return [...L.filter(f => f.w >= mw).sort((a, b) => a.w - b.w), ...L.filter(f => f.w < mw).sort((a, b) => b.w - a.w)]; };
  const M = by('m'), F = by('f'); let nm = n >= 2 ? Math.max(1, Math.round(n / 4)) : 0, nf = n - nm;
  if (F.length < nf) { nm += nf - F.length; nf = F.length; } if (M.length < nm) { nf = Math.min(F.length, nf + nm - M.length); nm = M.length; }
  return new Set([...M.slice(0, nm), ...F.slice(0, nf)]); }
function keepFact(S2) { const K = keepSet(S2); if (!K) return '／親として残す魚：なし'; let m = 0, f = 0; for (const x of K) x.sex === 'm' ? m++ : f++; return `／親として残す ${K.size}匹（オス${m}・メス${f}）`; }
function keepStep(S2) { const n = (S2.rb && S2.rb.keepN) || 0; return rbStepper('rbkeep', n ? `親として${n}匹残す` : '親は残さない'); }
{ const _b = bigFish; bigFish = function (S2) { const L = _b(S2), K = S2 && S2.rb && rbOn(S2) ? keepSet(S2) : null; return K ? L.filter(f => !K.has(f)) : L; }; }
{ const _c = crowdPick; crowdPick = function (S2, k, how) { const K = keepSet(S2); if (!K) return _c(S2, k, how); const L = S2.fish.filter(f => !f.dead && !(f.brood > 0) && !K.has(f)).sort((a, b) => how === 'big' ? b.w - a.w : a.w - b.w); return L.slice(0, k); }; }
// 魚を減らす：減らしたあとに残る数と、オス・メスの内訳
function sexCount(L) { let m = 0, f = 0; for (const x of L) x.sex === 'm' ? m++ : f++; return `オス${m}・メス${f}`; }
{ const _h = rbHtml; rbHtml = function (S2) { const h = _h(S2), R = S2.rb, a = R && R.asks[0]; if (!a || a.id !== 'crowd' || !ROBOT.de) return h;
  const E = ROBOT.de, pick = new Set(crowdPick(S2, E.d, E.cw)), rest = S2.fish.filter(f => !f.dead && !pick.has(f));
  const line = `<div class="fact">残るのは${rest.length}匹（${sexCount(rest)}）${keepFact(S2).replace('／', '・')}</div>`;
  return h.replace(/<div class="row"><button data-rbcw=/, line + '$&').replace('<div class="opts">', keepStep(S2) + '<div class="opts">'); }; }
// 決まりごと：親として残す
RB_NO_NAME.keep = '親として残す魚';
{ const _h = rbHtml; rbHtml = function (S2) { const R = S2.rb, a = R && R.asks[0]; if (!a || a.id !== 'keep') return _h(S2); const more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '';
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">出荷や間引きのとき、親として残す魚の数を決めてください。${rbTipLink('crowd')}${more}<div class="fact">大人になったばかりの若い魚（ティラピアは100g〜）から、オス1にメス3くらいで残します。いちばん大きい魚は出荷に回ります${keepFact(S2)}</div></div>${keepStep(S2)}<div class="opts"><button class="go" data-rb="keepok">これでいい</button><button data-rb="keepok" data-k0="1">残さない</button></div>`; }; }
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2)) return h; const n = (S2.rb && S2.rb.keepN) || 0;
  const row = `<div class="rr"><span class="k">親として残す</span><span class="v">${n ? n + '匹' : 'なし'}</span><button data-rr="keep">変える</button></div>`;
  const i = h.indexOf('<span class="k">魚を減らす</span>'); if (i < 0) return h.replace('</details>', row + '</details>'); const j = h.indexOf('</div>', i) + 6; return h.slice(0, j) + row + h.slice(j); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb;
  if (b.dataset.rbkeep) { R.keepN = Math.max(0, Math.min(KEEP_MAX, (R.keepN || 0) + +b.dataset.rbkeep)); e.stopImmediatePropagation(); save(); ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rb === 'keepok' && R.asks[0] && R.asks[0].id === 'keep') { e.stopImmediatePropagation(); R.asks.shift(); if (b.dataset.k0) R.keepN = 0; const n = R.keepN || 0; addLog(S, n ? `ロボ：わかりました。出荷するときも、親として${n}匹残します（${keepFact(S).replace(/^.*（|）$/g, '')}）。` : 'ロボ：わかりました。親は残さずに出荷します。', 'info'); save(); ROBOT.uiKey = null; rbRender(); if (typeof rbRulesRender === 'function') rbRulesRender(); }
}, true);
