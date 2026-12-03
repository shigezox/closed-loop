// ===== 選んで進む（docs/DECISIONS.md）=====
// 問いが届く → 実時間に落ちる → 選ぶとその場で作業が済む。何も無い日は「次のメッセージまで進む」で飛ばす。
// 部屋は今まで通り直接さわれる。問いは「区画に入る」を押した後だけ届く（テストや古い保存では早い問いを飛ばす）
var ASKUI = { el: null, nx: null, ff: false, hold: false, open: null, prev: null, cq: 0 };
const ASK_FF = 24; // 次のメッセージまで：1秒で1ソル
function askOf(S) { if (!S.ask) S.ask = { done: {}, t0: S.t, last: S.t, cur: null, later: {}, restore: [], storm: null, seen: {} }; return S.ask; }
const ASK_WHO = { earth: () => ({ role: 'CAPCOM', name: 'Okafor' }), cdr: () => CREW3[0], fe: () => CREW3[1], mo: () => CREW3[2] };
function askSol(S) { return solOf(S); }
// 48株の割り振り：下段は芋、中段は芋か葉物、上段は葉物（芋は深い樋＝下段・中段だけ）
function askPlantSplit(S, nPot) { let pot = 0, err = null;
  const order = []; for (let b = 0; b < BEDS.length; b++) order.push(b); order.sort((a, b) => BEDS[a].tier - BEDS[b].tier);
  for (const b of order) { const tier = BEDS[b].tier, free = S.plants.slice(b * 4, b * 4 + 4).filter(x => !x).length; if (!free) continue;
    const sp = tier < 2 && pot + free <= nPot ? 'potato' : tier === 2 ? 'lettuce' : 'chard'; const r = tierPlant(S, b, sp); if (r && !err) err = r; if (!r && sp === 'potato') pot += free; }
  return err; }
function askLater(S, k, v, h) { const A = askOf(S); A.restore.push({ at: S.t + h, k, v: S[k] }); S[k] = v; }
const no3Of = S => C.no3(S) * N_TO_NO3;
// 問い：id / who / いつ（when）/ 問い文 / 選択肢（t＝ボタン、c＝代償、run＝作業。文字列を返したら失敗）
const ASKS = [
  { id: 'plant', who: 'cdr', when: () => true,
    q: ['48株、何を植える？ 芋は90ソルまで何も採れない。葉物は30ソルで採れ始める。', '48 holes. What goes in? Potatoes give nothing until sol 90. Greens start at sol 30.'],
    o: [{ t: ['芋を多め（芋32・葉物16）', 'Potato-heavy (32 potato · 16 greens)'], c: ['カロリーは届く。ビタミンが足りなくなりやすい', 'Calories arrive. Vitamins run short'], run: S => askPlantSplit(S, 32) },
      { t: ['半々（芋24・葉物24）', 'Half and half (24 · 24)'], c: ['どちらも少しずつ足りない', 'A little short on both'], run: S => askPlantSplit(S, 24) },
      { t: ['葉物を多め（芋16・葉物32）', 'Greens-heavy (16 potato · 32 greens)'], c: ['30ソルで採れ始めるが、カロリーが届かず体重が落ちる', 'Food from sol 30, but calories fall short and weight drops'], run: S => askPlantSplit(S, 16) }] },
  { id: 'temp', who: 'earth', when: (S, A) => A.done.plant,
    q: ['水温を何度にする？ ティラピアは26〜30℃でよく育つ。', 'What water temperature? Tilapia grow best at 26–30 °C.'],
    o: [{ t: ['22℃', '22 °C'], c: ['電力が浮く。魚も菌も育ちが遅い', 'Saves power. Fish and bacteria grow slowly'], run: S => { S.heaterSet = 22; } },
      { t: ['26℃', '26 °C'], c: ['ほどほど', 'Middle of the road'], run: S => { S.heaterSet = 26; } },
      { t: ['28℃', '28 °C'], c: ['よく育つ。ヒーターの電力が増える', 'Good growth. More heater power'], run: S => { S.heaterSet = 28; } },
      { t: ['30℃', '30 °C'], c: ['一番育つが、酸素（DO）が下がり電力を食う', 'Fastest growth, but DO drops and power climbs'], run: S => { S.heaterSet = 30; } }] },
  { id: 'feed', who: 'earth', when: (S, A) => A.done.temp,
    q: ['餌は1日どれだけ？ 給餌器が朝8時と夕方17時に出す。', 'How much feed a day? The feeder drops it at 08:00 and 17:00.'],
    o: [{ t: ['少なめ', 'Light'], c: ['水はきれい。魚は育たない', 'Clean water. Fish barely grow'], run: S => { S.feederG = Math.max(0.05, Math.round(smartMeal(S) * 0.6 * 20) / 20); } },
      { t: ['魚に合わせた量', 'Matched to the fish'], c: ['魚は育つので、量は後で見直しが要る', 'They grow, so revisit it later'], run: S => { S.feederG = Math.max(0.05, Math.round(smartMeal(S) * 20) / 20); } },
      { t: ['多め', 'Heavy'], c: ['よく育つが、アンモニアと亜硝酸が上がる', 'Faster growth, but ammonia and nitrite climb'], run: S => { S.feederG = Math.min(feederMax(S), Math.round(smartMeal(S) * 1.6 * 20) / 20); } }] },
  { id: 'light', who: 'fe', when: (S, A) => A.done.feed && S.t - A.t0 >= 20,
    q: ['照明は1日何時間にする？ 電力の割り当ては晴れて1ソル9kWh。', 'How many hours of light a day? We get 9 kWh a sol on a clear day.'],
    o: [{ t: ['12時間（1.2kWh）', '12 hours (1.2 kWh)'], c: ['作物は遅い。砂嵐に強い', 'Slower crops. Storm-proof'], run: S => { S.ledFrom = 6; S.ledTo = 18; } },
      { t: ['16時間（1.6kWh）', '16 hours (1.6 kWh)'], c: ['ほどほど', 'Middle of the road'], run: S => { S.ledFrom = 6; S.ledTo = 22; } },
      { t: ['18時間（1.8kWh）', '18 hours (1.8 kWh)'], c: ['作物は速い。砂嵐の日に電力の余裕がなくなる', 'Fast crops. No margin on storm days'], run: S => { S.ledFrom = 5; S.ledTo = 23; } }] },
  { id: 'no2', who: 'earth', when: (S, A) => A.done.feed && askSol(S) >= 3 && C.no2(S) > 0.5,
    q: ['亜硝酸が上がっている。どうする？ 魚のえらに効く毒だ。', 'Nitrite is climbing. It goes for the gills. What do you do?'],
    o: [{ t: ['餌を1日抜く', 'Skip feeding for a sol'], c: ['魚の育ちが1日止まる', 'Fish stop growing for a sol'], run: S => askLater(S, 'feederG', 0, 24) },
      { t: ['餌を半分に', 'Halve the feed'], c: ['育ちが遅くなる', 'Slower growth'], run: S => { S.feederG = Math.max(0.05, Math.round(S.feederG * 0.5 * 20) / 20); } },
      { t: ['硝化菌スターターを入れる', 'Add nitrifier starter'], c: ['在庫が1本減る', 'Uses one dose'], run: S => doseStarter(S) },
      { t: ['様子を見る', 'Wait and watch'], c: ['上がり続けると魚が弱る', 'If it keeps rising, the fish weaken'], run: S => null }] },
  { id: 'sludge', who: 'earth', when: S => askSol(S) >= 4 && (S.bedSolids || 0) > 2,
    q: ['分離器の底にフンが溜まっている。どうする？', 'Solids are piling up in the separator. What do you do?'],
    o: [{ t: ['今すぐ吸い出す', 'Drain it now'], c: ['水が1割減り、回収水から補う', 'Lose 10% of the water, topped up from recovery'], run: S => vacuumGravel(S) },
      { t: ['明日にする', 'Tomorrow'], c: ['腐るとアンモニアが上がる', 'If it rots, ammonia climbs'], later: 24, run: S => null },
      { t: ['吸い出してリアクターへ', 'Drain it into the bioreactor'], c: ['電力0.6kWh/ソル。18ソル後に液肥（リン）になる', '0.6 kWh a sol. Phosphorus fertilizer in 18 sols'], run: S => { const r = vacuumGravel(S); if (r) return r; bioLoad(S, 'sludge'); if (!bioOf(S).on) bioToggle(S); return null; } }] },
  { id: 'dust', who: 'fe', when: S => (S.dustFilm || 0) > 0.35 && S.weather !== 'typhoon',
    q: ['パネルに砂が積もった。発電が落ちてる。どうする？', 'Dust on the panels. Power is dropping. What do you do?'],
    o: [{ t: ['船外に出て清掃', 'Go outside and clean'], c: [`酸素1回分とCO2カートリッジ1本（どちらも残りわずか）`, 'One EVA oxygen and one CO2 cartridge (few left)'], run: S => cleanDust(S) },
      { t: ['待つ', 'Wait'], c: ['発電が落ち続け、節電に入りやすい', 'Power keeps dropping; load shedding gets likely'], later: 72, run: S => null }] },
  { id: 'no3', who: 'earth', when: S => askSol(S) >= 4 && no3Of(S) < 40,
    q: ['硝酸が足りない。作物の育ちが鈍る。', 'Nitrate is low. The crops are slowing.'],
    o: [{ t: ['回収窒素を足す', 'Dose recovered nitrogen'], c: ['電力0.3kWh', '0.3 kWh'], run: S => doseEclssN(S) },
      { t: ['魚の餌を増やす', 'Feed the fish more'], c: ['魚は育つが水が汚れやすい', 'Fish grow, water fouls faster'], run: S => { S.feederG = Math.min(feederMax(S), Math.round(S.feederG * 1.25 * 20) / 20 || 0.1); } },
      { t: ['このまま', 'Leave it'], c: ['作物が遅れる', 'Crops fall behind'], run: S => null }] },
  { id: 'storm', who: 'earth', when: (S, A) => askSol(S) >= 12 && A.done.light && S.weather !== 'typhoon',
    q: ['3ソル後に砂嵐。2ソル続く。発電は3割まで落ちる。', 'Dust storm in 3 sols, lasting 2. Power falls to 30%.'],
    pre: S => { askOf(S).storm = { from: Math.floor(S.t / 24) + 3, to: Math.floor(S.t / 24) + 4 }; },
    o: [{ t: ['嵐の間、照明を12時間に縮める', 'Cut the lights to 12 h during the storm'], c: ['作物が遅れる', 'Crops fall behind'], run: S => { askOf(S).storm.prep = 'led'; } },
      { t: ['嵐の間、ヒーターを3℃下げる', 'Turn the heater down 3 °C during the storm'], c: ['魚が食べなくなる', 'Fish go off their feed'], run: S => { askOf(S).storm.prep = 'heat'; } },
      { t: ['このまま', 'Leave it'], c: ['節電に入るとその日の照明とヒーターが止まる', 'If power runs out, lights and heater stop for the day'], run: S => null }] },
  { id: 'stormpow', who: 'fe', when: S => S.weather === 'typhoon' && hourOf(S) >= 7,
    q: ['電力が足りない。嵐の間、何を止める？', 'Not enough power. What do we shut off for the storm?'],
    o: [{ t: ['照明', 'Lights'], c: ['作物が止まる', 'Crops stall'], run: S => askLater(S, 'ledOn', false, 36) },
      { t: ['ヒーター', 'Heater'], c: ['水温が下がり、魚が食べなくなる', 'Water cools; fish stop eating'], run: S => askLater(S, 'heaterSet', 18, 36) },
      { t: ['散気を弱める', 'Turn the aeration down'], c: ['電力は浮くが、酸素が下がって魚が危ない', 'Saves power, but oxygen drops and the fish are at risk'], run: S => askLater(S, 'airPower', 0.5, 36) }] },
  { id: 'grow', who: 'earth', rep: 25, when: (S, A) => A.done.feed && askSol(S) >= 14 && smartMeal(S) > S.feederG * 1.4 && S.feederG > 0,
    q: ['魚が大きくなった。餌の量を見直すか？', 'The fish have grown. Revisit the feed?'],
    o: [{ t: ['魚に合わせて増やす', 'Raise it to match'], c: ['水が汚れやすい', 'Water fouls faster'], run: S => { S.feederG = Math.min(feederMax(S), Math.max(0.05, Math.round(smartMeal(S) * 20) / 20)); } },
      { t: ['このまま', 'Keep it'], c: ['餌が足りず育ちが止まる', 'Too little feed; growth stalls'], run: S => null }] },
  { id: 'kh', who: 'fe', when: S => askSol(S) >= 6 && C.kh(S) < 1.2,
    q: ['水の硬度（KH）が下がってる。pHが揺れる。', 'Carbonate hardness (KH) is low. pH will swing.'],
    o: [{ t: ['炭酸カリウムを10g足す', 'Add 10 g potassium carbonate'], c: ['在庫が減る', 'Uses stock'], run: S => { for (let i = 0; i < 10; i++) { const r = dosePotash(S); if (r) return i ? null : r; } return null; } },
      { t: ['待つ', 'Wait'], c: ['pHが下がると菌が弱る', 'If pH falls, the bacteria weaken'], run: S => null }] },
  { id: 'eat', who: 'mo', when: S => bigFish(S).length > 0,
    q: ['魚が食べられる大きさになった。1匹食べる？', 'A fish is big enough to eat. Take one?'],
    o: [{ t: ['食べる', 'Eat it'], c: ['タンパク質。みんなの顔が少し明るくなる', 'Protein. Faces brighten a little'], run: S => { const f = bigFish(S).sort((a, b) => b.w - a.w)[0]; return f ? sellFishById(S, f.id) : null; } },
      { t: ['まだ育てる', 'Let it grow'], c: ['大きいほど得だが、タンクが混む', 'Bigger is better, but the tank fills up'], later: 240, run: S => null },
      { t: ['殖やすために残す', 'Keep it to breed'], c: ['稚魚が増え、タンク02が要る', 'More fry; tank 02 will be needed'], run: S => null }] },
  { id: 'dens', who: 'earth', when: S => typeof densityOf === 'function' && t2(S).state === 'dry' && densityOf(S, 1) > T2.densLimit * 0.85,
    q: ['タンクが混んできた。1m³あたり30kgを超えそうだ。タンク02を開けるか？', 'Tank 01 is getting crowded — near 30 kg per m³. Open tank 02?'],
    o: [{ t: ['開ける', 'Open it'], c: ['回収水300Lと電力+1.2kWh/ソル。一時的に水温とpHが下がる', '300 L of recovered water and +1.2 kWh a sol. Temp and pH dip for a while'], run: S => t2Open(S) },
      { t: ['まだ', 'Not yet'], c: ['混みすぎると魚が弱る', 'Overcrowding weakens the fish'], later: 72, run: S => null }] },
];
// ---- 毎時：次の問いを探す。答えるまで次は出さない ----
function askTick(S) { if (!S || !S.mars || S.gameOver || !S.ask) return; const A = S.ask;
  for (let i = A.restore.length - 1; i >= 0; i--) { const r = A.restore[i]; if (S.t >= r.at) { S[r.k] = r.v; A.restore.splice(i, 1); } }
  const st = A.storm; if (st) { const d = Math.floor(S.t / 24);
    if (d >= st.from && d <= st.to && !st.on) { st.on = true; if (st.prep === 'led') { A.restore.push({ at: (st.to + 1) * 24 + 1, k: 'ledTo', v: S.ledTo }); S.ledTo = (S.ledFrom ?? 6) + 12; } if (st.prep === 'heat') { A.restore.push({ at: (st.to + 1) * 24 + 1, k: 'heaterSet', v: S.heaterSet }); S.heaterSet -= 3; } }
    if (d > st.to && st.on) { A.storm = null; } }
  if (A.cur || ASKUI.open) return;
  for (const q of ASKS) { const dn = A.done[q.id]; if (dn && !(q.rep && S.t - dn >= q.rep * 24)) continue; if (A.later[q.id] && S.t < A.later[q.id]) continue; if (S.t - A.last < 2 && !['plant', 'temp', 'feed'].includes(q.id)) continue;
    let ok = false; try { ok = q.when(S, A); } catch (e) {} if (!ok) continue;
    if (q.pre) q.pre(S); A.cur = { id: q.id, at: S.t, sol: solOf(S), h: Math.floor(hourOf(S)) }; askShow(); return; } }
// 実時間では1時間に1回しか tick が来ないので、画面側でも半秒ごとに見る（答えた直後の次の問いをすぐ出す）
setInterval(() => { try { if (typeof S === 'object' && S) askTick(S); } catch (e) {} }, 500);
// 予報した砂嵐を本当に起こす（日の初めに天気を上書き）
{ const _nd = newDay; newDay = function (S) { _nd(S); const st = S.ask && S.ask.storm; if (!st) return; const d = Math.floor(S.t / 24); if (d >= st.from && d <= st.to) { S.weather = 'typhoon'; if (d === st.from) addLog(S, L('予報どおり砂嵐が来た。発電は3割まで落ちる。', 'The forecast storm has arrived. Power drops to 30%.'), 'warn'); } }; }
{ const _tick = tick; tick = function (S) { if (ASKUI.hold && S.ask) return; _tick(S); askTick(S); askFFWatch(S); }; }
// ---- 答える ----
function askAnswer(k) { const A = askOf(S), cur = A.cur; if (!cur) return; const q = ASKS.find(x => x.id === cur.id); const o = q && q.o[k]; if (!o) return;
  let r = null; try { r = o.run(S); } catch (e) { r = String(e.message || e); }
  if (r) { toast(r); return; } // できなかった：問いは開いたまま、別の手を選べる
  A.cur = null; A.last = S.t; if (o.later) { A.later[q.id] = S.t + o.later; } else A.done[q.id] = S.t;
  if (q.id === 'feed' || q.id === 'plant') { const Cm = commsOf(S); Cm.plan = Cm.plan || {}; Cm.plan[q.id] = 1; }
  const qs = L(q.q[0], q.q[1]).split(/[？?。]/)[0];
  rec(S, 'act', L(`${qs} → ${o.t[0]}`, `${qs} → ${o.t[1]}`), 'act');
  addLog(S, L(`判断：${qs} → ${o.t[0]}`, `Call: ${qs} → ${o.t[1]}`), 'info');
  askHide(); try { SFX.click(); } catch (e) {} renderAll(true); save(); }
// ---- 画面 ----
function askEnsure() { if (ASKUI.el) return ASKUI.el; const st = document.createElement('style');
  st.textContent = `#askcard{position:fixed;left:calc(var(--dockw,80px) + 16px);bottom:18px;z-index:33;display:none;gap:12px;align-items:flex-start;width:min(480px,calc(100vw - var(--dockw,80px) - 32px));padding:12px 14px;background:rgba(12,14,16,.94);border:1px solid #3a4046;border-left:3px solid #e4b24a;border-radius:6px;color:#e6e8ea;backdrop-filter:blur(8px);font-family:inherit}
#askcard.on{display:flex}#askcard canvas{width:48px;height:56px;image-rendering:pixelated;flex:none;border:1px solid #2c3034;background:#0d1012}#askcard .bd{flex:1;min-width:0}
#askcard .hd{font:700 10px ui-monospace,Menlo,monospace;color:#8a9096;letter-spacing:.06em;margin-bottom:4px}#askcard .hd b{color:#e4b24a}#askcard .tx{font-size:15px;line-height:1.55;margin-bottom:8px}
#askcard .op{display:block;width:100%;text-align:left;margin:6px 0 0;padding:8px 10px;background:#1a1e22;border:1px solid #2f353a;border-radius:6px;color:#e6e8ea;font:inherit;cursor:pointer}
#askcard .op:hover{border-color:#e4b24a;background:#22272c}#askcard .op b{font-size:14px;display:block}#askcard .op b i{font-style:normal;color:#e4b24a;margin-right:8px;font-family:ui-monospace,Menlo,monospace}#askcard .op span{display:block;font-size:12px;color:#9aa0a6;margin-top:2px;line-height:1.45}
#asknext{position:fixed;right:16px;bottom:18px;z-index:32;display:none;padding:10px 14px;background:rgba(12,14,16,.86);border:1px solid #3a4046;border-radius:6px;color:#e6e8ea;font:700 13px inherit;font-family:inherit;cursor:pointer;backdrop-filter:blur(8px)}
#asknext.on{display:block}#asknext.ff{border-color:#e4b24a;color:#e4b24a}
@media (max-width:700px){#askcard{left:8px;right:8px;width:auto;bottom:8px}#askcard canvas{width:36px;height:42px}#asknext{right:8px;bottom:8px}}`;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'askcard'; el.innerHTML = '<canvas width="12" height="14"></canvas><div class="bd"><div class="hd"></div><div class="tx"></div><div class="ops"></div></div>'; document.body.appendChild(el);
  el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) askAnswer(+b.dataset.k); });
  const nx = document.createElement('button'); nx.id = 'asknext'; document.body.appendChild(nx);
  nx.addEventListener('click', () => { if (ASKUI.ff) { ASKUI.ff = false; setSpeed(RT); } else { ASKUI.ff = true; ASKUI.cq = commsOf(S).q.length; setSpeed(ASK_FF); } askNextRender(); });
  ASKUI.el = el; ASKUI.nx = nx; return el; }
function askShow() { const A = askOf(S), cur = A.cur; if (!cur) return; const q = ASKS.find(x => x.id === cur.id); if (!q) { A.cur = null; return; }
  const el = askEnsure(); ASKUI.open = cur.id; ASKUI.hold = true; requestAnimationFrame(() => { ASKUI.hold = false; });
  ASKUI.ff = false; if (speed !== RT) setSpeed(RT);
  try { crewHide(); } catch (e) {} if (typeof CREW_UI !== 'undefined') CREW_UI.busy = true;
  const who = ASK_WHO[q.who](), g = el.querySelector('canvas').getContext('2d');
  if (q.who === 'earth') capcomDraw(g, false, 'calm', 0, false); else crewFace(g, who, 'calm', typeof crewLoss === 'function' ? crewLoss(S) : 0, S.vit ? S.vit.sev : 0);
  el.querySelector('.hd').innerHTML = `${L('判断を求む', 'YOUR CALL')} · <b>${q.who === 'earth' ? 'EARTH · CAPCOM Okafor' : who.role + ' ' + who.name}</b> · SOL ${cur.sol} ${String(cur.h).padStart(2, '0')}:00`;
  el.querySelector('.tx').textContent = L(q.q[0], q.q[1]);
  el.querySelector('.ops').innerHTML = q.o.map((o, k) => `<button class="op" data-k="${k}"><b><i>${'ABCD'[k]}</i>${L(o.t[0], o.t[1])}</b><span>${L(o.c[0], o.c[1])}</span></button>`).join('');
  el.classList.add('on'); try { SFX.pip && SFX.pip(); } catch (e) {} askNextRender(); }
function askHide() { if (ASKUI.el) ASKUI.el.classList.remove('on'); ASKUI.open = null; if (typeof CREW_UI !== 'undefined') CREW_UI.busy = false; askNextRender(); }
function askNextRender() { const nx = ASKUI.nx; if (!nx) return; const show = !!(S && S.ask && !S.gameOver && !ASKUI.open);
  nx.classList.toggle('on', show); nx.classList.toggle('ff', ASKUI.ff); nx.textContent = ASKUI.ff ? L('進めています… ■ 止める', 'Skipping… ■ stop') : L('次のメッセージまで進む ▶▶', 'Skip to the next message ▶▶'); }
// 早送り中：地球の通信が届いたら止める
function askFFWatch(S) { if (!ASKUI.ff || !S.ask) return; const n = commsOf(S).q.length; if (n > ASKUI.cq) { ASKUI.ff = false; setSpeed(RT); askNextRender(); } }
{ const _ss = setSpeed; setSpeed = function (v) { _ss(v); if (v !== ASK_FF && ASKUI.ff) { ASKUI.ff = false; askNextRender(); } }; }
// 「区画に入る」で問いを始める。古い保存は早い問いを済みにして続きから
{ const _sb = showBriefing; showBriefing = function (force) { const r = _sb(force); const el = document.getElementById('briefing'); if (el && !el.dataset.ask) { el.dataset.ask = '1';
    el.addEventListener('click', e => { if (e.target.closest('[data-go="start"]') && !S.ask) { askOf(S); askEnsure(); askNextRender(); } }); } return r; }; }
{ const _new = newGame; newGame = function () { const s = _new(); ASKUI.open = null; ASKUI.ff = false; if (ASKUI.el) ASKUI.el.classList.remove('on'); setTimeout(askNextRender, 0); return s; }; }
if (typeof S === 'object' && S && S.briefed && !S.gameOver) { if (!S.ask) { const A = askOf(S); if (solOf(S) > 1) for (const id of ['plant', 'temp', 'feed', 'light']) A.done[id] = S.t; }
  setTimeout(() => { askEnsure(); if (S.ask && S.ask.cur) askShow(); askNextRender(); }, 600); }
// ---- 収穫の知らせ（問いではない）：芋と魚は倉庫、葉物とトマトはすぐ食卓 ----
{ const _h = harvest; harvest = function (S, i) { const p = S.plants[i], sp = p && p.sp; const r = _h(S, i); if (r || !sp || !S.ask) return r; const A = S.ask; A.seen = A.seen || {};
    const kind = sp === 'potato' ? 'pot' : sp === 'tomato' ? 'tom' : 'leaf';
    if (!A.seen[kind]) { A.seen[kind] = 1; crewSay(S, 'mo', ...({ pot: ['芋は倉庫へ。日持ちする。何日もかけて食べる。', 'Potatoes go to the store. They keep. We eat them over many sols.'], leaf: ['葉物は今夜の食卓へ。日持ちしない。採ったらその日のうちに。', 'Greens go on tonight\'s table. They don\'t keep. Eat them the day they\'re cut.'], tom: ['トマトは数日のうちに。熟れたら長くはもたない。', 'Tomatoes within a few sols. Ripe ones don\'t last.'] }[kind]), 'calm'); }
    return r; }; }
// 「底にフンが溜まっている」は始めからずっと出続けて意味が無い（魚がいる限り底の汚れは一定）。分離器の汚泥は問いで聞くので、やることから外す
{ const _todo = todoItems; todoItems = function () { const out = _todo(); return S && S.ask ? out.filter(x => !/^底に(フン|食べ残し)が溜まっている/.test(x.t || '')) : out; }; }
