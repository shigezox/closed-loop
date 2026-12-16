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
// 2026-12-14 作り直し：魚の決まりを1つの画面に。①出荷する大きさ ②量の上限（1000Lあたりkg・どの魚から） ③親として残す（メス・オス）
function shipOpts(S2) { const sp = FISH[S2.mainFish] || FISH.tilapia, m = sp.sellMinW || 250; return [m, Math.round(m * 2 / 50) * 50, Math.round(m * 3 / 50) * 50]; }
function shipW(S2) { const R = S2.rb || {}, sp = FISH[S2.mainFish] || FISH.tilapia; return Math.max(sp.sellMinW || 0, R.shipW || 0); }
{ const _b = bigFish; bigFish = function (S2) { const L = _b(S2); if (!S2 || !S2.rb || !S2.rb.shipW) return L; const w = shipW(S2); return L.filter(f => f.w >= w); }; } // 出荷する大きさに届いた魚だけを「大きい魚」にする（売り場・仕込み場・卸すのも同じ）
function perT(S2) { return fishBiomass(S2) / Math.max(1, S2.vol) ; } // kg/1000L（＝g/L）
function canBreed(S2) { const sp = FISH[S2.mainFish] || FISH.tilapia; return (sp.matureW || 9e9) < 1e6; }
function crowdInit(S2) { const R = rbOf(S2), vol = Math.max(1, S2.vol);
  return { ship: R.shipW || shipOpts(S2)[0], cap: !!R.capKg, perT: R.capKg ? Math.max(1, Math.round(R.capKg * 1000 / vol)) : Math.max(10, Math.min(60, Math.round(perT(S2) / 5) * 5 || 20)), cw: R.capCw || 'small',
    kf: R.keepF != null ? R.keepF : Math.round((R.keepN || 0) * 3 / 4), km: R.keepM != null ? R.keepM : (R.keepN || 0) - Math.round((R.keepN || 0) * 3 / 4) }; }
function crowdApply(S2, E) { const R = rbOf(S2);
  R.shipW = E.ship; if (E.cap) { R.capKg = Math.round(E.perT * S2.vol / 1000 * 10) / 10; R.capCw = E.cw; } else { delete R.capKg; delete R.capCw; }
  if (canBreed(S2)) { R.keepF = E.kf; R.keepM = E.km; R.keepN = E.kf + E.km; }
  R.crowdAt = rbAlive(S2); R.crowdD = crowdDens(S2); }
function crowdTxt(S2) { const R = rbOf(S2), vol = Math.max(1, S2.vol), o = [`${shipW(S2)}gで出荷`];
  o.push(R.capKg ? `1000Lあたり${Math.round(R.capKg * 1000 / vol)}kgまで（${R.capCw === 'big' ? '大きい' : '小さい'}魚から）` : '上限なし');
  if (canBreed(S2)) o.push(R.keepN ? `親 メス${R.keepF != null ? R.keepF : '-'}・オス${R.keepM != null ? R.keepM : '-'}` : '親は残さない'); return o.join('・'); }
rbAskHtml(['crowd'], S2 => {
  const R = rbOf(S2), alive = S2.fish.filter(f => !f.dead), n = alive.length; if (!n) { R.asks.shift(); return rbHtml(S2); }
  if (!ROBOT.de || ROBOT.de.ship == null || ROBOT.de.ask !== R.asks[0]) ROBOT.de = Object.assign(crowdInit(S2), { ask: R.asks[0] }); const E = ROBOT.de; // 2026-12-15 前に開いたときの選びかけを使い回さない（質問ごとに今の決まりから始める）
  const more = rbTipLink('crowd') + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : ''), op = shipOpts(S2), reach = alive.filter(f => f.w >= E.ship && !(f.brood > 0)).length;
  const sec = (t, body) => `<div class="fact" style="margin-top:8px"><b>${t}</b></div>${body}`;
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">魚の決まりを決めてください。${more}<div class="fact">今${n}匹・合計${(fishBiomass(S2) / 1000).toFixed(1)}kg・水1000Lあたり${perT(S2).toFixed(1)}kg</div></div>
    <div class="crw" style="grid-column:2/-1;min-width:0;display:flex;flex-direction:column;gap:6px">${sec('① 出荷する大きさ', `<div class="row dd">${op.map(w => `<button data-crship="${w}" aria-pressed="${E.ship === w}">${w}g</button>`).join('')}</div><div class="fact">この大きさになった魚から、売り場・仕込み場・卸しに回す。大きく育てるほど1匹の値段は上がるが、それまで餌がかかる。いま届いている魚 ${reach}匹</div>`)}
    ${sec('② 量の上限', `<div class="row dd"><button data-crcap="0" aria-pressed="${!E.cap}">上限なし</button><button data-crcap="1" aria-pressed="${E.cap}">上限を決める</button></div>${E.cap ? rbStepper('crpt', `水1000Lあたり ${E.perT}kgまで`) + `<div class="row dd"><button data-crcw="small" aria-pressed="${E.cw === 'small'}">小さい魚から減らす</button><button data-crcw="big" aria-pressed="${E.cw === 'big'}">大きい魚から減らす</button></div>` : ''}<div class="fact">超えた分を毎朝9時に出荷する。魚が多いほど餌とフンが増え、酸素が足りなくなりやすい。いまは1000Lあたり${perT(S2).toFixed(1)}kg</div>`)}
    ${canBreed(S2) ? sec('③ 親として残す', rbStepper('crkf', `メス ${E.kf}匹`) + rbStepper('crkm', `オス ${E.km}匹`) + `<div class="fact">大人になったばかりの若い魚から残し、出荷しない。メスが口で卵を育てるので、メスが多いほど増える</div>`) : ''}
    <div class="opts" style="margin-top:8px"><button class="go" data-rb="crowdok" style="flex:1">これで決める</button></div>
    <div class="row dd"><button data-rb="crowdnow">決めて、いま出荷する</button><button data-rb="later">今は決めない</button><button data-rb="crowdquiet">しない・もう聞かない</button></div></div>`;
});
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0];
  if (!a || a.id !== 'crowd') return; const E = ROBOT.de && ROBOT.de.ask === a ? ROBOT.de : (ROBOT.de = Object.assign(crowdInit(S), { ask: a })), d = b.dataset;
  const stop = () => { e.stopImmediatePropagation(); ROBOT.uiKey = null; rbRender(); };
  if (d.crship) { E.ship = +d.crship; return stop(); }
  if (d.crcap) { E.cap = d.crcap === '1'; return stop(); }
  if (d.crcw) { E.cw = d.crcw; return stop(); }
  if (d.crpt) { const k = +d.crpt, st = (k < 0 ? E.perT <= 10 : E.perT < 10) ? 1 : 5; E.perT = Math.max(1, Math.min(100, E.perT + st * k)); return stop(); } // 10kgより下は1kg刻み（2026-12-15）
  if (d.crkf) { E.kf = Math.max(0, Math.min(KEEP_MAX, E.kf + +d.crkf)); return stop(); }
  if (d.crkm) { E.km = Math.max(0, Math.min(KEEP_MAX, E.km + +d.crkm)); return stop(); }
  const v = d.rb;
  if (v === 'crowdok' || v === 'crowdnow') { crowdApply(S, E); addLog(S, `ロボ：わかりました。魚は${crowdTxt(S)}にします。`, 'info');
    if (v === 'crowdnow') { const big = bigFish(S); let yen = 0, k = 0; if (big.length) { const al = addLog; addLog = () => {}; try { for (const f of big) { const p = fishPrice(f); if (!sellFishById(S, f.id)) { yen += p; k++; } } } finally { addLog = al; } }
      if (k) addLog(S, `ロボ：${shipW(S)}g以上の魚を${k}匹出荷しました（¥${yen.toLocaleString()}）。`, 'info');
      if (R.capKg) capRun(S, R); if (k) rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); R.crowdAt = rbAlive(S); R.crowdD = crowdDens(S); R.fishN = rbAlive(S); } }
  else if (v === 'crowdquiet') { (R.never = R.never || {}).crowd = true; addLog(S, 'ロボ：わかりました。魚の決まりは、もう聞きません（決まりごとから変えられます）。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); if (typeof rbRulesRender === 'function') rbRulesRender();
}, true);
{ const st = document.createElement('style'); st.textContent = '#cd-ask .crw .row.dd{display:flex;flex-wrap:wrap;gap:6px}#cd-ask .crw .row.dd button{flex:1 1 auto;white-space:nowrap;min-width:0;padding:8px 10px}#cd-ask .crw .fact{margin:0}'; document.head.appendChild(st); }
RULE_ROWS.push(S2 => { if (!rbOn(S2)) return ''; return `<div class="rr"><span class="k">魚の決まり</span><span class="v">${crowdTxt(S2)}</span><button data-rr="crowd">変える</button></div>`; });

// ===== 親として残す：出荷しても、大人になったばかりの若いオスとメスを残す（2026-12-11） =====
// オス1に対してメス3くらい（口で子育てするので、メスが多いほど増える）。残す魚は売らない・減らさない
const KEEP_MAX = 30;
function keepSet(S2) { const R = S2.rb, n = R ? R.keepN || 0 : 0; if (!n) return null;
  const al = S2.fish.filter(f => !f.dead), mw = (fishSp(al[0] || {}) || {}).matureW || 100; // 親は「大人になったばかりの若い魚」から選ぶ。いちばん大きい魚は出荷に回す（2026-12-11）
  const by = sx => { const L = al.filter(f => f.sex === sx); return [...L.filter(f => f.w >= mw).sort((a, b) => a.w - b.w), ...L.filter(f => f.w < mw).sort((a, b) => b.w - a.w)]; };
  const M = by('m'), F = by('f'); let nm = R.keepM != null ? R.keepM : n >= 2 ? Math.max(1, Math.round(n / 4)) : 0, nf = R.keepF != null ? R.keepF : n - nm; // 2026-12-14 メス・オスを別に決められる
  if (F.length < nf) { nm += nf - F.length; nf = F.length; } if (M.length < nm) { nf = Math.min(F.length, nf + nm - M.length); nm = M.length; }
  return new Set([...M.slice(0, nm), ...F.slice(0, nf)]); }
function keepFact(S2) { const K = keepSet(S2); if (!K) return '／親として残す魚：なし'; let m = 0, f = 0; for (const x of K) x.sex === 'm' ? m++ : f++; return `／親として残す ${K.size}匹（オス${m}・メス${f}）`; }
function keepStep(S2) { const n = (S2.rb && S2.rb.keepN) || 0; return rbStepper('rbkeep', n ? `親として${n}匹残す` : '親は残さない'); }
{ const _b = bigFish; bigFish = function (S2) { const L = _b(S2), K = S2 && S2.rb && rbOn(S2) ? keepSet(S2) : null; return K ? L.filter(f => !K.has(f)) : L; }; }
{ const _c = crowdPick; crowdPick = function (S2, k, how) { const K = keepSet(S2); if (!K) return _c(S2, k, how); const L = S2.fish.filter(f => !f.dead && !(f.brood > 0) && !K.has(f)).sort((a, b) => how === 'big' ? b.w - a.w : a.w - b.w); return L.slice(0, k); }; }
// 決まりごと：親として残す
RB_NO_NAME.keep = '親として残す魚';
rbAskHtml(['keep'], S2 => { const R = S2.rb, a = R && R.asks[0];  const more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '';
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">出荷や間引きのとき、親として残す魚の数を決めてください。${rbTipLink('crowd')}${more}<div class="fact">大人になったばかりの若い魚（ティラピアは150g〜）から、オス1にメス3くらいで残します。いちばん大きい魚は出荷に回ります${keepFact(S2)}</div></div>${keepStep(S2)}<div class="opts"><button class="go" data-rb="keepok">これでいい</button><button data-rb="keepok" data-k0="1">残さない</button></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb;
  if (b.dataset.rbkeep) { R.keepN = Math.max(0, Math.min(KEEP_MAX, (R.keepN || 0) + +b.dataset.rbkeep)); e.stopImmediatePropagation(); save(); ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rb === 'keepok' && R.asks[0] && R.asks[0].id === 'keep') { e.stopImmediatePropagation(); R.asks.shift(); if (b.dataset.k0) R.keepN = 0; const n = R.keepN || 0; addLog(S, n ? `ロボ：わかりました。出荷するときも、親として${n}匹残します（${keepFact(S).replace(/^.*（|）$/g, '')}）。` : 'ロボ：わかりました。親は残さずに出荷します。', 'info'); save(); ROBOT.uiKey = null; rbRender(); if (typeof rbRulesRender === 'function') rbRulesRender(); }
}, true);
