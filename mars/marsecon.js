// ===== 火星版の経済：お金は無い。あるのは「補給の重量枠（kg）」と「電力（kWh/ソル）」だけ =====
// ・補給便は26か月に1回。農業区画に割り当てられた重量枠の中で、何を積んでもらうかを決める（発注→次の便で届く）
// ・ただし最初の便で「予備在庫」がすでに倉庫にあり、倉庫から出す分は1ソルで届く（枠は消費する）
// ・電力はハビタットの太陽光から農業区画に割り当てられた1ソルあたりの kWh。砂嵐で落ちる。超えると区画がブラウンアウト（停電扱い）
const MARS_ECON = {
  massPerShip: 180,            // 補給1便あたり農業区画の重量枠（kg）
  shipEveryH: 26 * 30 * 24,    // 26か月
  powerKwhPerSol: 9.0,         // 晴れた日の割り当て（kWh/ソル）
  crew: 4,                     // 乗員。1人1日に葉物200g・魚肉100gが目標
};
const ITEM_MASS = { // kg（実機の公称質量に寄せた概算）
  o2: 2.4, suitfilter: 0.6,
  air: 0.6, airstone: 0.1, air7: 0.9, lp40: 6.5, heater: 0.5, circ: 1.6, fan: 0.4, wormbin: 7.5, siphon: 0.4, timer: 0.2, led: 3.6, shell: 1.0, phctl: 1.2, phmeter: 0.3,
  feeder: 0.5, pondfeeder: 4.0, ato: 1.0, shade: 0.3, uv: 1.4, cover: 0.3, net: 0.2, pollinator: 0.2, pump: 0.9,
  feed: 0.2, feed2: 2.0, strip: 0.05, nh3: 0.15, fetest: 0.15, k2co3: 0.5, fe: 0.1, feedfe: 0.2, spray: 0.5, nails: 0.1, dechlor: 0.1, starter: 0.3, predator: 0.05,
  tilapia5: 1.2, tilapiaM: 1.2, bed: 18, tank60: 24, tank90: 52, tank120: 85, outdoor: 0,
};
// 地球にしか無いもの・火星では意味が無いものは外す
const MARS_HIDE = new Set(['goldfish', 'goldfish5', 'helper', 'robot', 'market', 'restaurant', 'outdoor', 'dechlor', 'shade', 'fan', 'nails']);
// 実機の名前（NASA/ESAの公開仕様に寄せる）
const MARS_NAME = {
  led: ['APH LED Array (NASA Advanced Plant Habitat)', '赤630/青455/緑530nm＋白。~100W'],
  pump: ['Veggie/PONDS 循環ポンプ（12V DC）', '7W'],
  air: ['Linear-diaphragm Air Pump (ECLSS spare, 3.5W)', '1.5L/分'],
  air7: ['Linear-diaphragm Air Pump (6W)', '3.5L/分'],
  lp40: ['Blower (32W)', '40L/分'],
  heater: ['Tank Heater 80W (thermostat)', '80W'],
  circ: ['APH Air Circulation Fan', '0.3〜1.5m/sの気流。18W'],
  feeder: ['Auto Feeder (drum, 100mL)', '0.1W'],
  pondfeeder: ['Bulk Auto Feeder (3kg hopper)', '0.1W'],
  phctl: ['pH Controller + CO2 scrubber tie-in', '3W'],
  uv: ['UV Clarifier 9W', '9W'],
  ato: ['Auto Top-off (ECLSS water line)', '回収水から補給'],
  timer: ['Lighting Timer (hab bus)', ''],
  wormbin: ['Vermicompost Unit (ESA MELiSSA C1-type)', 'ミミズ堆肥'],
  siphon: ['Gravel Vacuum (manual siphon)', ''],
  bed: ['Grow Rack Module (APH-type, +10L media)', ''],
  tank60: ['Fish Tank 57L (insulated)', ''], tank90: ['Fish Tank 157L (insulated)', ''], tank120: ['Fish Tank 243L (insulated)', ''],
  tilapia5: ['Nile tilapia fry ×5 (Lunar Hatch eggs, mixed)', ''], tilapiaM: ['Nile tilapia fry ×5 (all male)', ''],
  feed: ['Fish Feed 200g (freeze-dried pellets)', ''], feed2: ['Fish Feed 2kg', ''], feedfe: ['Fe-fortified Fish Feed 200g', ''],
  strip: ['Water Test Strips ×25', ''], nh3: ['Ammonia Reagent ×20', ''], fetest: ['Iron Reagent ×20', ''],
  k2co3: ['Potassium Carbonate 100g', ''], fe: ['Fe-DTPA Chelate 10g', ''], spray: ['Foliar Fe Spray 500mL', ''], shell: ['Calcium Carbonate (crushed shell) 1kg', ''], starter: ['Nitrifier Culture 250mL', ''],
  cover: ['Java moss on driftwood', ''], net: ['Insect mesh', ''], pollinator: ['Vibrating pollinator', ''], predator: ['Aphidius wasps (biocontrol)', ''],
  airstone: ['Air stone + tee', ''], phmeter: ['pH probe (hab telemetry)', ''],
};
SHOP.forEach(it => { if (MARS_NAME[it.id]) { it.name = MARS_NAME[it.id][0]; if (MARS_NAME[it.id][1]) it.what = MARS_NAME[it.id][1]; } it.mass = ITEM_MASS[it.id] ?? 0.5; if (it.note) it.note = it.note.replace(/[。．]?[^。]*¥[^。]*。?/g, '').replace(/冬でも/g, '').replace(/ショップ/g, '補給'); });
for (let i = SHOP.length - 1; i >= 0; i--) if (MARS_HIDE.has(SHOP[i].id)) SHOP.splice(i, 1);
SHOP.push({ id: 'o2', cat: '消耗品', name: 'EVA Oxygen Recharge (2× 2-hr sorties)', what: '船外活動用の酸素 2回分', price: 0, inv: ['evaO2', 2], mass: 2.4, note: '清掃や点検の船外活動1回に1回分。ハビタットの生命維持から分けてもらう形で、使うぶん居住区の余裕が減る。' });
SHOP.push({ id: 'suitfilter', cat: '消耗品', name: 'Suit CO2 Scrubber Cartridge ×2', what: '宇宙服のCO2吸収カートリッジ 2回分', price: 0, inv: ['suitFilter', 2], mass: 0.6, note: '船外活動1回に1本。無いと外に出られない。' });
// --- 初期状態 ---
{ const _new = newGame;
  newGame = function () {
    const S = _new();
    S.mars = true; S.money = 0; S.massLeft = MARS_ECON.massPerShip - 40; S.inv.evaO2 = 3; S.inv.suitFilter = 3; S.nextShip = S.t + MARS_ECON.shipEveryH; S.kwhToday = 0; S.galley = { veg: 0, fish: 0 };
    S.fish = []; for (let i = 0; i < 5; i++) S.fish.push(mkFish(3, 'tilapia')); // 金魚は持って来ない。ティラピアの稚魚5匹から
    S.eq.heater = true; S.heaterSet = 27; S.T = 26; S.eq.led = true; S.eq.timer = true; S.ledFrom = 6; S.ledTo = 22; S.eq.ato = true;
    S.log = [];
    addLog(S, 'SOL 1。農業区画の立ち上げ。40Lの保温タンクにティラピアの稚魚5匹、APH型ラックにレタス苗2株。補給便は26か月後。', 'info');
    addLog(S, '水は1滴も捨てられません。蒸発分は回収水から自動で補給されます。立ち上げ中は餌を控えめに。', 'warn');
    return S;
  };
}
// 既存データの読み替え
{ const _start = start;
  start = function (data) { _start(data); };
}
// --- 購入 → 補給枠（kg）から ---
{ const _buy = buy;
  buy = function (S, id) {
    const it = SHOP.find(x => x.id === id); if (!it) return;
    const m = it.mass || 0;
    if ((S.massLeft || 0) < m) return `ペイロードが足りません（必要 ${m.toFixed(1)}kg・残り ${(S.massLeft || 0).toFixed(1)}kg）。次の便まで待つか、ほかを減らします。`;
    const save = S.money; S.money = 1e12; const r = _buy(S, id); S.money = save;
    if (!r) { S.massLeft -= m; S.stats.massUsed = (S.stats.massUsed || 0) + m; ledger(S, 'mass', -m); }
    return r;
  };
}
// --- 売上は無い：収穫は乗員の食卓へ（kg） ---
{ const _h = harvest, _sell = sellFishById, _big = sellBigFish;
  harvest = function (S, i) { const p = S.plants[i]; if (!p) return; const P = PLANT[p.sp]; const m0 = S.money; const r = _h(S, i); if (r) return r;
    const kg = P.type === 'fruit' ? 0.06 * Math.max(1, p.ripe || 1) : (P.type === 'head' ? 0.25 : 0.06) * Math.min(1.15, p.g || 1);
    S.money = m0; S.galley.veg += kg; S.stats.galleyVeg = (S.stats.galleyVeg || 0) + kg; S.log[0].msg = `${P.short}を収穫して食卓へ（約${(kg * 1000).toFixed(0)}g）`; return null; };
  sellFishById = function (S, id) { const f = S.fish.find(x => x.id === id); const m0 = S.money; const r = _sell(S, id); if (r) return r; S.money = m0; const kg = f ? f.w * 0.45 / 1000 : 0; S.galley.fish += kg; S.stats.galleyFish = (S.stats.galleyFish || 0) + kg; if (S.log[0]) S.log[0].msg = `ティラピアを1匹さばいて食卓へ（可食部 約${(kg * 1000).toFixed(0)}g）`; return null; };
  sellBigFish = function (S) { const m0 = S.money; const big = bigFish(S); const kg = big.reduce((a, f) => a + f.w * 0.45 / 1000, 0); const r = _big(S); if (r) return r; S.money = m0; S.galley.fish += kg; S.stats.galleyFish = (S.stats.galleyFish || 0) + kg; if (S.log[0]) S.log[0].msg = `ティラピア${big.length}匹を食卓へ（可食部 約${(kg * 1000).toFixed(0)}g）`; return null; };
}
// --- 電力：1ソルの割り当てを超えるとブラウンアウト。小遣いは無し。補給便の到着 ---
{ const _tick = tick;
  tick = function (S) {
    const m0 = S.money;
    _tick(S);
    S.money = m0; // 円の増減は無視
    const h = hourOf(S);
    // 直近1時間の電力（W→kWh）は ELEC の ledger から逆算せず、簡易に機器から再計算
    let w = 0; if (S.eq.pump && S.pumpOk) w += 7; if (S.eq.air) w += airModel(S).w * (0.6 + 0.4 * (S.airPower || 1)); if (ledActive(S)) w += 100; if (S.heaterOn) w += 80; if (S.eq.circ && !S.outage) w += 18; if (S.eq.phctl) w += 3; if (S.eq.uv) w += 9; w += 12; // 基本負荷（制御・センサー）
    if (h === 0) S.kwhToday = 0;
    S.kwhToday += w / 1000;
    const dust = S.weather === 'typhoon' ? 0.3 : S.weather === 'rain' ? 0.6 : S.weather === 'cloudy' ? 0.8 : 1;
    S.kwhCap = MARS_ECON.powerKwhPerSol * dust;
    if (S.kwhToday > S.kwhCap && !S.outage) { S.outage = Math.max(1, 24 - h); addLog(S, `電力の割り当て（${S.kwhCap.toFixed(1)}kWh/ソル）を超えました。農業区画はこのソルの残りをブラウンアウト。LEDとヒーターの時間を見直してください。`, 'bad'); }
    // 砂の堆積：窓・カメラ・太陽光パネルに細かい塵が積もる。砂嵐で一気に、晴れでも少しずつ。まれに旋風が吹き払う（クリーニング・イベント）
    if (h === 0) { const add = S.weather === 'typhoon' ? 0.15 : S.weather === 'rain' ? 0.04 : S.weather === 'cloudy' ? 0.015 : 0.006; S.dustFilm = Math.min(1, (S.dustFilm || 0) + add);
      if (S.weather !== 'typhoon' && Math.random() < 0.02 && (S.dustFilm || 0) > 0.3) { S.dustFilm *= 0.3; addLog(S, '夜のうちに旋風（ダストデビル）が通り、太陽光パネルと窓の砂が吹き払われました。', 'good'); } }
    S.kwhCap *= 1 - 0.4 * (S.dustFilm || 0); // パネルの汚れで発電が落ちる（最大4割）
    if (S.t >= S.nextShip) { S.nextShip += MARS_ECON.shipEveryH; S.massLeft = (S.massLeft || 0) + MARS_ECON.massPerShip; addLog(S, `補給便が到着。農業区画のペイロード +${MARS_ECON.massPerShip}kg。マニフェストから出庫できます。`, 'good'); }
  };
}
// --- 表示：円の代わりに kg と kWh ---
yen = n => `${Math.abs(n).toFixed(1)} kg`;
{ const _render = renderAll;
  renderAll = function (force) {
    _render(force);
    const m = $('money'); if (m) { m.textContent = `PAYLOAD ${(S.massLeft || 0).toFixed(1)} kg`; m.classList.toggle('neg', (S.massLeft || 0) < 5); m.title = 'ペイロード：次の補給便までに使える積み荷の質量'; }
    const d = $('mdelta'); if (d) { const cap = S.kwhCap || MARS_ECON.powerKwhPerSol, u = S.kwhToday || 0; d.textContent = `電力 ${u.toFixed(1)} / ${cap.toFixed(1)} kWh`; d.className = 'mdelta ' + (u > cap * 0.9 ? 'down' : ''); }
    const c = $('clock'); if (c) { const sol = Math.floor((S.t - (90 * 24 + 8)) / 24) + 1, wx = { sunny: '晴', cloudy: '薄い塵', rain: '塵', typhoon: '砂嵐' }[S.weather]; c.textContent = `SOL ${sol}  ${hourOf(S)}時  ${wx}`; }
  };
}
// 作物・魚の売値表示 → 食卓の量
salePrice = function (S, p, g) { const P = PLANT[p.sp]; const kg = P.type === 'fruit' ? 0.06 * Math.max(1, p.ripe || 1) : (P.type === 'head' ? 0.25 : 0.06) * Math.min(1.15, g != null ? g : (p.g || 1)); return Math.round(kg * 1000); };
fishPrice = function (f) { return Math.round(f.w * 0.45); };
fishPriceLabel = function (f) { const sp = fishSp(f); return f.w >= sp.sellMinW ? '食卓へ（可食部 g）' : '小さすぎる'; };
// 苗は在庫から（お金の判定を外す）
{ const _plant = plant; plant = function (S, i, sp) { const m0 = S.money; S.money = 1e9; const r = _plant(S, i, sp); S.money = m0; return r; }; }
// 帳簿 → 補給枠と電力と食卓
finPane = function () {
  const card = (k, v, cls) => `<div><div class="k">${k}</div><div class="v" style="color:${cls || 'var(--ink)'}">${v}</div></div>`;
  const solsLeft = Math.max(0, Math.ceil((S.nextShip - S.t) / 24));
  const need = MARS_ECON.crew * 0.2, needF = MARS_ECON.crew * 0.1, sol = Math.max(1, Math.floor((S.t - (90 * 24 + 8)) / 24) + 1);
  return `<div class="fin"><div class="finsum">
    ${card('ペイロード 残り', `${(S.massLeft || 0).toFixed(1)} kg`, (S.massLeft || 0) < 10 ? 'var(--bad)' : 'var(--ink)')}
    ${card('次の補給便まで', `${solsLeft} ソル`)}
    ${card('きょうの電力', `${(S.kwhToday || 0).toFixed(1)} / ${(S.kwhCap || MARS_ECON.powerKwhPerSol).toFixed(1)} kWh`, (S.kwhToday || 0) > (S.kwhCap || 9) * 0.9 ? 'var(--bad)' : 'var(--good)')}
    ${card('食卓へ（累計）', `葉物 ${(S.galley.veg || 0).toFixed(1)}kg・魚 ${(S.galley.fish || 0).toFixed(2)}kg`)}
  </div>
  <p class="fine">乗員${MARS_ECON.crew}人の目標は1ソルあたり葉物 ${(need * 1000).toFixed(0)}g・魚肉 ${(needF * 1000).toFixed(0)}g。これまでの平均は葉物 ${((S.galley.veg || 0) / sol * 1000).toFixed(0)}g／ソル・魚 ${((S.galley.fish || 0) / sol * 1000).toFixed(0)}g／ソル。</p>
  <p class="fine">ペイロード（補給便の積み荷）は26か月に1回、${MARS_ECON.massPerShip}kg。使った分 ${(S.stats.massUsed || 0).toFixed(1)}kg。電力は砂嵐で3割まで落ちます。</p></div>`;
};
// 起動はこのファイルより前に済んでいるので、今ある状態を火星仕様に直す（新規・旧データの両方）
if (typeof S === 'object' && S && !S.mars) {
  const fresh = newGame();
  for (const k of ['mars', 'money', 'massLeft', 'nextShip', 'kwhToday', 'galley', 'fish', 'eq', 'heaterSet', 'T', 'ledFrom', 'ledTo', 'log']) S[k] = fresh[k];
  S.plants = S.plants.map(p => p && p.sp === 'lettuce' ? p : p);
  renderAll(true); save();
}
if (typeof S === 'object' && S && !S.galley) S.galley = { veg: 0, fish: 0 };
if (typeof S === 'object' && S) { if (S.inv.evaO2 == null) S.inv.evaO2 = 3; if (S.inv.suitFilter == null) S.inv.suitFilter = 3; }

{ const _sh = shopPane; shopPane = function () { const el = $('shopSub'); if (el) el.textContent = `ペイロード 残り ${(S.massLeft || 0).toFixed(1)} kg`; return _sh(); }; }

// 窓・カメラ・パネルの清掃（船外活動）：2時間、電力は使わないが、その日は作業が減る。やらないと発電が落ち続ける
function cleanDust(S) { // 船外活動：酸素1回分とフィルター1本を使う。外に出る以上、戻ってくるたびに何かを失う
  if ((S.dustFilm || 0) < 0.1) return 'まだ掃除するほど積もっていません。';
  if (S.weather === 'typhoon') return '砂嵐の間は船外に出られません。';
  const d = Math.floor(S.t / 24); if (S.evaDay === d) return '船外活動は1ソルに1回までです。';
  if ((S.inv.evaO2 || 0) < 1) return '船外活動用の酸素がありません。マニフェストで EVA Oxygen を出庫してください。';
  if ((S.inv.suitFilter || 0) < 1) return '宇宙服のCO2カートリッジがありません。マニフェストで出庫してください。';
  S.inv.evaO2--; S.inv.suitFilter--; S.evaDay = d; S.dustFilm = 0.02; S.stats.eva = (S.stats.eva || 0) + 1; CLEAN.t0 = performance.now() / 1000;
  S.outage = Math.max(S.outage || 0, 0); S.kwhToday = (S.kwhToday || 0) + 0.4; // エアロックの減圧・再加圧の電力
  addLog(S, `船外活動（2時間）：外部カメラと太陽光パネルの砂を払いました。酸素 残り${S.inv.evaO2}回・カートリッジ 残り${S.inv.suitFilter}本。`, 'info'); return null;
}
{ const _todo = todoItems; todoItems = function () { const out = _todo(); const d = S.dustFilm || 0; if (d > 0.35) out.unshift({ cls: d > 0.6 ? 'urgent' : 'warn', t: `砂の堆積 ${Math.round(d * 100)}%`, why: `発電が ${Math.round(d * 40)}% 落ちています。清掃に出ると酸素1回分とCO2カートリッジ1本を使います（残り ${S.inv.evaO2 || 0}回・${S.inv.suitFilter || 0}本）`, a: 'cleandust', go: '船外で清掃' });
  if ((S.inv.evaO2 || 0) < 1 || (S.inv.suitFilter || 0) < 1) out.push({ cls: 'warn', t: '船外活動の消耗品が無い', why: '酸素かCO2カートリッジが切れています。砂が積もっても払いに出られません', a: 'goshop', go: 'マニフェスト' }); return out; }; }
{ const _tap = sceneTap; sceneTap = function (q) {
  if (q.x >= 40 && q.x <= 340 && q.y >= 36 && q.y <= 205) return sceneMenu(`外部カメラ CAM 3・砂の堆積 ${Math.round((S.dustFilm || 0) * 100)}%`, [{ a: 'cleandust', label: 'レンズとパネルの清掃（船外活動 2時間）', sub: `酸素 残り${S.inv.evaO2 || 0}回・カートリッジ ${S.inv.suitFilter || 0}本`, dis: (S.dustFilm || 0) < 0.1, cls: (S.dustFilm || 0) > 0.35 ? 'primary' : '' }, { a: 'tip', id: 'dust', label: '火星の砂について' }], q);
  return _tap(q); }; }
