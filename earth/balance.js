// 使い方: node earth/balance.js '{"years":12,"fish":"catfish","tanks":2,"beds":6,"n":80}'（要 playwright）。本編を自動で回して年ごとの収支と死因を出す
// 本編の最大形（IBC2台・ベッド6台）を12年、まじめな人の手つきで回す
const { chromium } = require('playwright');
const cfg = JSON.parse(process.argv[2] || '{}');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/aquaponics.html'); await p.waitForTimeout(800);
  const out = await p.evaluate(async (cfg) => {
    holdOn = () => {}; // 自動なので止めない
    const BAD = {}; const _al = addLog; addLog = function (S2, msg, kind) { if (kind === 'bad' || kind === 'warn') { const k = msg.replace(/[0-9.]+/g, '#').slice(0, 44); BAD[k] = (BAD[k] || 0) + 1; } return _al.apply(this, arguments); };
    S.money = cfg.money0 || 500000; S.fish = []; if (cfg.pol) S.eq.pollinator = true; if (cfg.cool) { buy(S, 'wellcool'); S.coolSet = cfg.cool; } if (cfg.curtain) buy(S, 'curtain'); if (cfg.hp) buy(S, 'heatpump');
    startMain(S, Object.assign({ fish: 'tilapia', bed: 'media', house: true, tanks: 2, beds: 6, n: 80, keepFish: false }, cfg));
    if (cfg.led) { S.money += 1e6; for (let k = 0; k < cfg.led; k++) buy(S, 'bedled'); buy(S, 'timer'); S.ledFrom = cfg.lf ?? 6; S.ledTo = cfg.lt ?? 18; S.money -= 1e6; } // 育成LED（ベッド台数ぶん）と、6〜18時のタイマー
    const yrs = cfg.years || 12, rows = [];
    let no3max = 0, minDO = 99;
    for (let d = 0; d < yrs * 365; d++) {
      const n0 = S.fish.filter(f => !f.dead).length;
      for (let h = 0; h < 24; h++) { tick(S); if (S.DO != null) minDO = Math.min(minDO, S.DO);
        if (cfg.dtrace) { (S._ring = S._ring || []).push([d, h, S.fish.filter(f => !f.dead).length, (S.DO || 0).toFixed(1), S.T.toFixed(1), pH(S).toFixed(2), (S.tan / S.vol).toFixed(2), nh3Free(S).toFixed(3), (S.no2 / S.vol).toFixed(2), Math.round(S.aob), Math.round(S.nob), Math.round(S.nInAvg || 0), S.pumpOk ? 'P' : 'p', S.outage ? 'OUT' : '', pumpRunning(S) ? 'run' : 'stop', airRunning(S) ? 'air' : 'noair', S.feederG, Math.round(S.vol)]); if (S._ring.length > 120) S._ring.shift(); } }
      if (cfg.dtrace && !S._dumped && n0 - S.fish.filter(f => !f.dead).length >= 5) { S._dumped = true; for (const r of S._ring) if (r[1] % 3 === 0) rows.push(r); }
      // 毎朝：収穫と植え替え（涼しい時期はレタス、暑い時期はバジル）
      for (let i = 0; i < S.slots; i++) {
        const q = S.plants[i];
        if (q && plantCanH(i)) harvest(S, i);
        if (!S.plants[i]) plant(S, i, (cfg.mix && cfg.mix[i]) || (cropT(S) > 23 ? 'basil' : 'lettuce'));
      }
      if (cfg.tt && d % 10 === 0 && S.plants[0]) { const q = S.plants[0]; rows.push([d, Math.round(q.age), q.g.toFixed(2), q.fruits.length, q.ripe, Math.round(q.hp), cropT(S).toFixed(1), Math.round(q.q)].join(' ')); }
      // 加温：ニジマスは凍らない程度（4℃）だけ。白点病が出たら（ニジマス以外）28℃に上げて治す
      if (cfg.fish === 'trout') { S.eq.heater = true; S.heaterSet = cfg.tHeat ?? 4; }
      else if (S.ich && S.ich.on) { S.eq.heater = true; S.heaterSet = 28; }
      else if (S.eq.heater && S.heaterSet === 28) S.heaterSet = MAIN_FISH[cfg.fish || 'tilapia'].heat || 18;
      if (d % 7 === 0) drainSludge(S);
      bsfCollect(S);
      const alive = S.fish.filter(f => !f.dead);
      // 給餌：体重の1.5%（1日2回）
      const bio = alive.reduce((a, f) => a + f.w, 0); S.feederG = Math.min(feederMax(S), Math.max(1, Math.round(bio * (d < (cfg.ramp || 0) ? (cfg.rampPct || 0.005) : (cfg.feedPct || 0.015)) / 2))); // ramp: 立ち上げの日数だけ餌を控える
      if (S.inv.feed + (S.feederStock || 0) < 3000) buy(S, 'feed10k');
      // 魚：600g を超えたら売り、70匹を切ったら稚魚10匹
      // 魚：600gを超えたら売る。合計が上限（既定35kg）を超えたら大きい順に売って間引く。少なくなったら稚魚
      const cap = (cfg.bioMax || 35000); let B = bio;
      for (const f of alive.slice().sort((x, y) => y.w - x.w)) { if (f.w >= (cfg.sellW || 600) || (B > cap && f.w >= 150)) { B -= f.w; sellFishById(S, f.id); } }
      if (S.fish.filter(f => !f.dead).length < (cfg.n || 80) * 0.75 && B < cap * 0.7 && S.money > 3000) buy(S, (cfg.fish || 'tilapia') + '10');
      // 硝酸が溜まりすぎたら水換え
      if (no3cNow(S) > 150) waterChange(S);
      // KH：4を切ったら炭酸カリウムで5くらいまで。鉄は週1回
      // KHの支え方：alt＝消石灰と炭酸カリウムを交互（既定）／k＝炭酸カリウムだけ／shell＝牡蠣殻だけ
      const kmode = cfg.kh || 'alt';
      if (kmode === 'shell') { if ((S.shell || 0) < 20000) buy(S, 'shellbig'); }
      else if (S.kh / S.vol < (cfg.khLo || 2)) { if (S.inv.k2co3 < 300) buy(S, 'k2co3big'); if ((S.inv.lime || 0) < 300) buy(S, 'limebig'); let k = 0; while (S.kh / S.vol < (cfg.khHi || 3) && k++ < 20) { if (kmode === 'alt' && (S.limeTurn = !S.limeTurn)) doseLime(S); else dosePotash(S); } }
      if (d % 7 === 3) { if (S.inv.fe < 10) buy(S, 'fe'); doseIron(S); }
      no3max = Math.max(no3max, no3cNow(S));
      if (cfg.trace && d % 15 === 0 && d < 420) rows.push([d, alive.length, Math.round(bio), (S.DO||0).toFixed(1), S.T.toFixed(1), pH(S).toFixed(2), (S.tan / S.vol).toFixed(2), nh3Free(S).toFixed(3), (S.no2 / S.vol).toFixed(2), Math.round(S.aob), Math.round(S.bedL*10), Math.round(S.nInAvg||0), S.feederG, Math.round(S.inv.feed), (S.food||0).toFixed(0), (S.wFood||0).toFixed(0), S.plants.map(q=>q?q.sp[0]+Math.round(q.g*100):'-').join(',')].join(' '));
      if (d % 365 === 364) { rows.push({ y: (d + 1) / 365, tomato: S.stats.tomato || 0, chard: S.stats.chard || 0, money: Math.round(S.money), fish: S.fish.filter(f => !f.dead).length, no3: Math.round(no3cNow(S)), no3max: Math.round(no3max), minDO: +minDO.toFixed(1), kh: +(S.kh / S.vol).toFixed(1), ca: Math.round(C.ca(S)), k: Math.round(C.k(S)), ph: +pH(S).toFixed(2), bio: Math.round(S.fish.reduce((a, f) => a + (f.dead ? 0 : f.w), 0)) }); no3max = 0; minDO = 99; }
    }
    const bad = BAD;
    return { bad, rows, years: (S.years || []).map(y => ({ y: y.y, sales: y.sales, veg: y.veg, fish: y.fishYen, run: y.run, elec: y.elec, invest: y.invest, deaths: y.deaths, bad: y.badDays, harvested: y.harvested })), led: S.led };
  }, cfg);
  console.log(JSON.stringify(errs.slice(0, 3)));
  for (const r of out.rows) console.log(JSON.stringify(r));
  console.log('y  sales   veg    fish   run     elec   deaths bad harvested');
  for (const y of out.years) console.log([y.y, y.sales, y.veg, y.fish, y.run, y.elec, y.deaths, y.bad, y.harvested].map(v => String(Math.round(v)).padStart(7)).join(' '));
  console.log(JSON.stringify(out.led)); console.log(Object.entries(out.bad).sort((a, b) => b[1] - a[1]).slice(0, 12).map(x => x[1] + ' ' + x[0]).join('\n'));
  await b.close();
})();
