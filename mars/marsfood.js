const NO_VIEWPORT = true; // 外窓は無い。外の様子は外部カメラのモニターだけ
// ===== 備蓄食の時計：このゲームの本当の時計。帰還機が失われ、備蓄は24か月分、次の便は26か月後。差を農場で埋める =====
const FOOD = { kcalPerDay: 2500, stockMonths: 24.5, kcal: { lettuce: 150, basil: 230, chard: 190, cress: 320, tomato: 180, potato: 770, fish: 960 }, kgPer: { lettuce: 0.25, basil: 0.06, chard: 0.06, cress: 0.06, tomato: 0.06, potato: 1.5 }, spoil: 0.93, fatKcalPerKg: 7700, loseWarn: 6, loseLimit: 14 };
// --- ジャガイモ：カロリーの主力。下段の深い樋だけ（本物はエアロポニックだが、霧の変数は持ち込まない） ---
PLANT.potato = { name: 'ジャガイモ', short: 'ジャガイモ', type: 'head', dli: 18, days: 80, tOpt: [16, 26], tMin: 5, tMax: 30, ph: [5.0, 5.3, 6.3, 7.0],
  nNeed: 900, kNeed: 800, feNeed: 3, price: 0, seed: 0, bolt: 29,
  note: 'カロリーの主力。90ソルで株あたり約1.5kg（高光量の水耕の実績値）。涼しい方が芋が太り、28℃を超えると止まる。カリウムを大量に使う。下段・中段の深い樋に植えられる。' };
function kgOfPlant(P, p, g) { return P.type === 'fruit' ? 0.06 * Math.max(1, p.ripe || 1) : (FOOD.kgPer[p.sp] || 0.06) * Math.min(1.15, g != null ? g : (p.g || 1)); }
salePrice = function (S, p, g) { return Math.round(kgOfPlant(PLANT[p.sp], p, g) * 1000); };
{ const _plant = plant; plant = function (S, i, sp) { const B = BEDS[Math.floor(i / 4)]; if (sp === 'potato' && B && B.tier === 2) return 'ジャガイモは下段・中段（深い樋）にだけ植えられます。上段は浅いチャンネルです。'; return _plant(S, i, sp); }; }
function foodState(S) { if (!S.rations) S.rations = { stock: MARS_ECON.crew * FOOD.kcalPerDay * FOOD.stockMonths * 30, pantry: 0, deficit: 0, hist: [], lastSol: null, ration: 1, farmPct: 0 }; return S.rations; }
function pantryAdd(S, kcal, keep) { const F = foodState(S); if (keep) F.store = (F.store || 0) + kcal; else F.pantry += kcal; F.in = (F.in || 0) + kcal; }
{ const _h = harvest;
  harvest = function (S, i) { const p = S.plants[i]; if (!p) return; const P = PLANT[p.sp]; const v0 = S.galley.veg; const r = _h(S, i); if (r) return r;
    const kg = kgOfPlant(P, p); S.galley.veg += kg - (S.galley.veg - v0); pantryAdd(S, kg * (FOOD.kcal[p.sp] || 200), p.sp === 'potato'); S.log[0].msg = `${P.short}を収穫して食卓へ（約${(kg * 1000).toFixed(0)}g・${Math.round(kg * (FOOD.kcal[p.sp] || 200))}kcal）`; return null; }; }
{ const _s = sellFishById, _b = sellBigFish;
  sellFishById = function (S, id) { const f0 = S.galley.fish; const r = _s(S, id); if (r) return r; pantryAdd(S, (S.galley.fish - f0) * FOOD.kcal.fish, true); return null; };
  sellBigFish = function (S) { const f0 = S.galley.fish; const r = _b(S); if (r) return r; pantryAdd(S, (S.galley.fish - f0) * FOOD.kcal.fish, true); return null; }; }
function solOf(S) { return Math.floor((S.t - (90 * 24 + 8)) / 24) + 1; }
function foodSol(S) { // 1ソルに1回：食卓の精算
  const F = foodState(S), crew = MARS_ECON.crew, need = crew * FOOD.kcalPerDay, sol = solOf(S); if (F.lastSol === sol) return; F.lastSol = sol;
  const solsLeft = Math.max(1, Math.ceil((S.nextShip - S.t) / 24));
  const fresh = Math.min(F.pantry, need * 0.6), keep = Math.min(F.store || 0, Math.max(0, Math.min(need * 0.35, need * 0.6 - fresh, Math.max(need * 0.06, (F.store || 0) / 20)))), farmEat = fresh + keep; // 生の物を先に、芋と魚（冷凍）は貯蔵から（1日の6割まで）
  const plan = Math.min(need, F.stock / solsLeft);                               // 次の便まで持つように配給を自動で絞る
  const ration = Math.min(F.stock, Math.max(0, Math.min(plan, need - farmEat)));
  const intake = farmEat + ration;
  F.stock -= ration; F.pantry = Math.max(0, (F.pantry - fresh) * FOOD.spoil); F.store = Math.max(0, (F.store || 0) - keep) * 0.999; F.deficit += Math.max(0, need - intake);
  F.ration = plan / need; F.hist.push(farmEat); if (F.hist.length > 7) F.hist.shift(); F.farmPct = F.hist.reduce((a, b) => a + b, 0) / F.hist.length / need;
  F.eatFarm = (F.eatFarm || 0) + farmEat; F.eatRation = (F.eatRation || 0) + ration;
  const loss = F.deficit / FOOD.fatKcalPerKg / crew;
  if (loss > FOOD.loseLimit && !F.collapsed) { F.collapsed = true; addLog(S, `乗員の体重が平均${loss.toFixed(0)}kg落ち、作業ができなくなりました。農場は止まります。`, 'bad'); }
  else if (loss > FOOD.loseWarn && !F.warned) { F.warned = true; addLog(S, `配給を絞り続けた結果、乗員の体重が平均${loss.toFixed(1)}kg落ちています。農場からの供給が足りません。`, 'warn'); }
  if (F.ration < 0.85 && !F.rationWarned) { F.rationWarned = true; addLog(S, `備蓄を次の便まで持たせるため、配給が${Math.round(F.ration * 100)}%に絞られました。差を農場で埋めてください。`, 'warn'); }
  if (S.t >= S.nextShip - 24 && !F.success) { F.success = true; addLog(S, `補給便が到着。26か月を回しきりました。乗員の体重変化 平均${(-loss).toFixed(1)}kg。農場が食卓を支えた割合 ${Math.round((F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)) * 100)}%。`, 'info'); }
}
{ const _tick = tick; tick = function (S) { _tick(S); if (Math.floor(hourOf(S)) === 20) foodSol(S); }; }
{ const _log = addLog; addLog = function (S, msg, kind) { if (/小遣い|電気代|趣味の口座|allowance|electricity bill|hobby account/i.test(msg)) return; const r = _log(S, msg, kind); if (S && S.log && S.log[0] && typeof solOf === 'function') S.log[0].at = `SOL ${solOf(S)} ${String(Math.floor(hourOf(S))).padStart(2, '0')}:00`; return r; }; }
function foodDaysLeft(S) { const F = foodState(S); return Math.floor(F.stock / (MARS_ECON.crew * FOOD.kcalPerDay)); }
function crewLoss(S) { return foodState(S).deficit / FOOD.fatKcalPerKg / MARS_ECON.crew; }
// --- 表示：上のバーは備蓄の残り。帳簿は備蓄・配給・農場の寄与・乗員の体重 ---
{ const _render = renderAll;
  renderAll = function (force) { _render(force); const F = foodState(S); const solsLeft = Math.max(0, Math.ceil((S.nextShip - S.t) / 24)); const days = foodDaysLeft(S);
    const m = $('money'); if (m) { m.textContent = L(`備蓄 ${days}ソル分`, `RATIONS ${days} sol`); m.classList.toggle('neg', days < solsLeft * 0.9); m.title = `備蓄食は満量の配給で${days}ソル分。次の便まで${solsLeft}ソル。足りない分は配給を絞り、農場で埋めます。`; } }; }
{ const _fin = finPane;
  finPane = function () { const F = foodState(S), crew = MARS_ECON.crew, need = crew * FOOD.kcalPerDay, solsLeft = Math.max(0, Math.ceil((S.nextShip - S.t) / 24)), days = foodDaysLeft(S), loss = crewLoss(S);
    const card = (k, v, cls) => `<div><div class="k">${k}</div><div class="v" style="color:${cls || 'var(--ink)'}">${v}</div></div>`;
    const farmNow = F.hist.length ? F.hist[F.hist.length - 1] : 0;
    return `<div class="fin"><div class="finsum">
      ${card('備蓄食 残り', `${days} ソル分`, days < solsLeft * 0.9 ? 'var(--bad)' : 'var(--ink)')}
      ${card('次の補給便まで', `${solsLeft} ソル`)}
      ${card('配給率（備蓄を持たせる自動調整）', `${Math.round(F.ration * 100)} %`, F.ration < 0.85 ? 'var(--bad)' : F.ration < 0.95 ? 'var(--warn)' : 'var(--good)')}
      ${card('農場の寄与（7ソル平均）', `${(F.farmPct * 100).toFixed(1)} %`, F.farmPct > 0.08 ? 'var(--good)' : 'var(--ink)')}
      ${card('乗員の体重変化（平均）', `${loss > 0.05 ? '−' : ''}${loss.toFixed(1)} kg`, loss > FOOD.loseWarn ? 'var(--bad)' : loss > 2 ? 'var(--warn)' : 'var(--good)')}
      ${card('食品庫', `生 ${Math.round(F.pantry)}・貯蔵 ${Math.round(F.store || 0)} kcal`)}
    </div>
    <p class="fine">乗員${crew}人で1ソル ${need.toLocaleString()}kcal。備蓄は${FOOD.stockMonths}か月分しか無く、便は26か月後。配給は次の便まで持つように自動で絞られ、足りない分だけ体重が落ちます。農場の物は1ソルの6割まで食べます。葉物は数日で傷みますが、芋と魚（冷凍）は貯蔵できます。きょうの農場 ${Math.round(farmNow)}kcal。</p>
    <p class="fine">カロリーの主力はジャガイモ（下段）。葉物はビタミンと士気、魚はタンパク質。累計 葉物 ${(S.galley.veg || 0).toFixed(1)}kg・魚 ${(S.galley.fish || 0).toFixed(2)}kg。</p>
    <p class="fine">ペイロード 残り ${(S.massLeft || 0).toFixed(1)}kg・きょうの電力 ${(S.kwhToday || 0).toFixed(1)} / ${(S.kwhCap || MARS_ECON.powerKwhPerSol).toFixed(1)}kWh。</p></div>`; }; }
{ const _todo = todoItems; todoItems = function () { const out = _todo(); const F = foodState(S), loss = crewLoss(S);
  if (F.collapsed) out.unshift({ cls: 'urgent', t: '乗員が倒れた', why: '体重が落ちすぎて作業ができません。この任務はここまでです。' });
  else if (loss > FOOD.loseWarn) out.unshift({ cls: 'urgent', t: `乗員の体重 −${loss.toFixed(1)}kg`, why: '配給が足りていません。農場からの供給を増やすしかありません。' });
  if (F.ration < 0.9 && !F.collapsed) out.push({ cls: 'warn', t: `配給 ${Math.round(F.ration * 100)}%`, why: `備蓄を次の便まで持たせるため配給が絞られています。農場の寄与は7ソル平均 ${(F.farmPct * 100).toFixed(1)}%。` });
  const pot = S.plants.filter(p => p && p.sp === 'potato').length; if (pot === 0 && S.plants.filter(Boolean).length < 40) out.push({ cls: 'info', t: 'ジャガイモが植わっていない', why: 'カロリーの主力はジャガイモです。各ラックの下段・中段（深い樋）に植えられます。90ソルかかるので早めに。' });
  return out; }; }
// 開始時の状況説明
if (typeof S === 'object' && S) { foodState(S); if (!S.rations.intro) { S.rations.intro = true; addLog(S, '帰還機が失われた。備蓄食は24か月半、次の補給便は26か月後。差の1か月半を、この区画で埋める。', 'warn'); } }
{ const _new = newGame; newGame = function () { const S = _new(); foodState(S); S.rations.intro = true; addLog(S, '帰還機が失われた。備蓄食は24か月半、次の補給便は26か月後。差の1か月半を、この区画で埋める。', 'warn'); return S; }; }
// --- ジャガイモの絵：丸い小葉の茂み、育つと白い花 ---
function drawPotato(cx, base, p, time) {
  const g = Math.min(1.3, p.g), n = 5 + Math.floor(g * 6), r = PV.r || (() => 0.5);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.28 + Math.sin(time * 0.6 + i) * 0.02, L = (22 + 46 * g) * (0.7 + 0.3 * r(i)), sway = (PV.sway ? PV.sway(i) : 0);
    const ex = cx + Math.cos(a) * L + sway, ey = base + Math.sin(a) * L * 0.9;
    ctx.strokeStyle = '#3f7d3a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + (ex - cx) * 0.5, base + (ey - base) * 0.5 - 6, ex, ey); ctx.stroke();
    for (let k = 1; k <= 3; k++) { const u = k / 3, lx = cx + (ex - cx) * u, ly = base + (ey - base) * u - 6 * Math.sin(u * Math.PI); const lr = (5 + 7 * g) * (0.6 + 0.4 * u); ctx.fillStyle = k === 3 ? (p.yellow > 0.3 ? '#9aa84a' : '#4e9a46') : (p.yellow > 0.3 ? '#8c9a44' : '#3d8438'); ctx.beginPath(); ctx.ellipse(lx - 4, ly, lr, lr * 0.7, a * 0.3, 0, 7); ctx.ellipse(lx + 4, ly, lr, lr * 0.7, -a * 0.3, 0, 7); ctx.fill(); }
  }
  if (g > 0.75) for (let i = 0; i < 3; i++) { const fx = cx + (i - 1) * 10, fy = base - (24 + 44 * g); ctx.fillStyle = '#f4f1ff'; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, 2.2, 1.4, a, 0, 7); ctx.fill(); } ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(fx, fy, 1.2, 0, 7); ctx.fill(); }
}
// ===== 窒素の源：ECLSSの回収窒素（乗員の尿由来の硝酸塩）。MELiSSAと同じ発想。ペイロードは要らないが1ソル1回まで =====
function doseEclssN(S) {
  const d = Math.floor(S.t / 24); if (S.eclssNDay === d) return 'ECLSSの回収窒素は1ソルに1回までです（乗員4人分の尿から取れる量）。';
  if (S.outage) return '節電中はECLSSの処理が止まっています。';
  S.eclssNDay = d; S.no3 += 3000; S.k += 800; S.kh += 60; S.stats.eclssN = (S.stats.eclssN || 0) + 1; S.kwhToday = (S.kwhToday || 0) + 0.3;
  addLog(S, 'ECLSSの回収窒素液を入れました（硝酸態窒素 3g・カリウム 0.8g）。乗員の尿が作物の肥料になります。', 'info'); return null;
}
function filterMenu(q) {
  const d = Math.floor(S.t / 24), used = S.eclssNDay === d, sl = Math.min(1, (S.bedSolids || 0) / 3);
  sceneMenu(L(`ろ過列・硝酸 ${(C.no3(S) * N_TO_NO3).toFixed(0)}mg/L・汚泥 ${Math.round(sl * 100)}%`, `Filtration · NO3 ${(C.no3(S) * N_TO_NO3).toFixed(0)} mg/L · sludge ${Math.round(sl * 100)}%`), [
    { a: 'eclssn', label: L('ECLSSの回収窒素を入れる', 'Dose ECLSS recovered nitrogen'), sub: used ? L('きょうは入れた（1ソル1回）', 'done today (1 per sol)') : L('硝酸態窒素 3g・カリウム 0.8g', '3 g nitrate-N · 0.8 g K'), dis: used, cls: C.no3(S) * N_TO_NO3 < 20 ? 'primary' : '' },
    { a: 'vac', label: L('分離器の汚泥を抜く', 'Drain separator sludge'), sub: sl > 0.6 ? L('溜まっている', 'full') : L('まだ少ない', 'still low'), cls: sl > 0.6 ? 'primary' : '' },
    { a: 'starter', label: L('MBBRに硝化菌を足す', 'Reseed MBBR with nitrifier culture'), sub: L(`スターター 残り${S.inv.starter || 0}`, `${S.inv.starter || 0} doses left`), dis: !(S.inv.starter > 0) },
    { a: 'tip', id: 'cycle', label: L('菌の立ち上がりについて', 'About the biofilter') }], q);
}
{ const _tap = sceneTap; sceneTap = function (q) { if (q.x >= M2.sep.x - 6 && q.x <= M2.pump[0].x + M2.pump[0].w + 6 && q.y >= M2.mbbr.y - 12 && q.y <= 470) return filterMenu(q); return _tap(q); }; }
// 出発時の設備に合わせる：ティラピアの稚魚40匹（600g）、MBBRは地球で立ち上げ済み、給餌器は最初から
AIR_MODELS.blower = Object.assign({}, AIR_MODELS.sspp7 || {}, { lpm: 60, w: 40, name: 'RAS Air Blower 60 L/min' });
function marsStockFix(S) { const R = foodState(S); if (R.v6) return; R.v6 = true;
  if (S.fish.length <= 6) { S.fish = []; for (let i = 0; i < 40; i++) S.fish.push(mkFish(12 + Math.random() * 6, 'tilapia')); }
  S.aob = Math.max(S.aob || 0, 3000); S.nob = Math.max(S.nob || 0, 2800); S.eq.pondfeeder = true; S.inv.starter = Math.max(S.inv.starter || 0, 4);
  S.eq.feeder = true; S.feederStock = Math.max(S.feederStock || 0, 1500); S.feederAuto = false; S.feederG = Math.max(0.5, Math.round(smartMeal(S) * 2) / 2); S.inv.feed = Math.max(S.inv.feed || 0, 10000);
  S.eq.air = true; S.airModel = 'blower'; S.airStones = 3; S.kh = Math.max(S.kh || 0, 4 * S.cap); S.inv.k2co3 = Math.max(S.inv.k2co3 || 0, 10000); S.eq.phctl = true; S.phSet = 7.0; S.eq.phmeter = true; // RASのブロワー・散気3本・KH4（pH7前後）・炭酸カリウム2kg S.feederAuto = true; S.inv.feed = Math.max(S.inv.feed || 0, 10000);
  S.no3 = Math.max(S.no3 || 0, 1500); S.k = Math.max(S.k || 0, 600);
}
if (typeof S === 'object' && S) marsStockFix(S);
{ const _new = newGame; newGame = function () { const S = _new(); marsStockFix(S); return S; }; }
{ const _todo = todoItems; todoItems = function () { const out = _todo(); const n = C.no3(S) * N_TO_NO3, d = Math.floor(S.t / 24); if (n < 15 && S.eclssNDay !== d && S.plants.some(Boolean)) out.unshift({ cls: 'warn', t: `硝酸が少ない（${n.toFixed(0)}mg/L）`, why: '作物の肥料が足りません。ろ過列をタップして「ECLSSの回収窒素」を入れてください（1ソル1回）。魚が増えれば自然に増えます。' }); return out; }; }
// 節電（ブラウンアウト）のときも、生命維持に直結するブロワーとポンプは落とさない（重要負荷バス）。落ちるのはLED・ヒーター・循環ファン
airRunning = function (S) { return !!S.eq.air; };
pumpRunning = function (S) { return S.eq.pump && S.pumpOk && S.vol > S.cap * 0.72; };
// pHコントローラーの定量ポンプは水量に合わせる（40L向けの0.2g/時では300Lに足りない）。ECLSSの水処理ループは硝酸が溜まりすぎると少しずつ抜く（電力を使う）
{ const _tick = tick; tick = function (S) { _tick(S);
  if (S.eq.phctl && !S.outage && pH(S) < (S.phSet || 7.0) && S.inv.k2co3 >= 1.3) { S.inv.k2co3 -= 1.3; S.kh += 52; S.k += 735; S.phDosed = (S.phDosed || 0) + 1.3; }
  const no3 = C.no3(S) * N_TO_NO3; S.no3Scrub = false;
  if (no3 > 150 && !S.outage) { const ex = (no3 - 150) / N_TO_NO3 * S.vol; S.no3 -= ex * 0.01; S.kwhToday = (S.kwhToday || 0) + 0.03; S.no3Scrub = true; S.stats.no3Scrub = (S.stats.no3Scrub || 0) + ex * 0.004; } // 1時間に超過分の0.4%（1ソルで約1割）
}; }
{ const _todo = todoItems; todoItems = function () { const out = _todo(); const no3 = C.no3(S) * N_TO_NO3; if (no3 > 300) out.unshift({ cls: no3 > 600 ? 'urgent' : 'warn', t: `硝酸が高い（${no3.toFixed(0)}mg/L）`, why: '魚が出す窒素を作物が使い切れていません。ECLSSが少しずつ抜いていますが電力を食います。空きに苗を植えるか、大きい魚を食卓へ回して負荷を減らしてください。' }); if ((S.inv.k2co3 || 0) < 1000) out.push({ cls: (S.inv.k2co3 || 0) < 200 ? 'urgent' : 'warn', t: `緩衝剤（炭酸カリウム）残り ${((S.inv.k2co3 || 0) / 1000).toFixed(1)}kg`, why: '硝化菌が働くとKHが減ってpHが落ちます。緩衝剤が切れるとpHが6を切り、菌が止まってアンモニアが溜まります。マニフェストで補充を。' }); return out; }; }
// センサー類は常時計測（試験紙は要らない）：画面の「測る」系は常に最新値を持つ
{ const _tick = tick; tick = function (S) { _tick(S); S.test = { ph: +pH(S).toFixed(2), kh: +C.kh(S).toFixed(1), no2: +C.no2(S).toFixed(2), no3: Math.round(C.no3(S) * N_TO_NO3), t: S.t }; S.nh3Test = { v: +C.tan(S).toFixed(2), t: S.t }; S.feTest = { v: +C.fe(S).toFixed(2), t: S.t }; }; }
