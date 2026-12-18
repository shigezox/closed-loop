// ===== アクアポニックス・シミュレーション本体（画面に依存しない） =====
// 1tick = 1時間。物質は「量(mg)」で持ち、濃度は 量÷水量 で出す（蒸発で濃くなるのを自然に表すため）。
// 窒素は N 換算で持ち、表示のときだけ NO2-/NO3- イオン換算に直す（試験紙は イオン表示）。

const ELEC_YEN_PER_KWH = 31;
const N_TO_NO2 = 3.28, N_TO_NO3 = 4.43, N_TO_NH4 = 1.29;

const FISH = {
  goldfish: { name: '金魚', maxW: 150, fcr: 1.8, tOk: [4, 31], tLethal: [0.5, 34.5],
    nh3: [0.1, 1.5], no2: [3, 30], ph: [5.5, 9.0], doMin: 3, resp: 160, aT: [8, 18, 27, 32],
    sellMinW: 40, sell: w => Math.round(80 + w * 2.5), fryPrice: 5, matureW: 25, breedT: [15, 23] },
  // ティラピア（2026-12-16 総点検）：よく育つのは27〜31℃、17℃を切ると食べず、10〜11℃が数日続くと死ぬ。高い側は42℃。酸素は3.5を切ると育ちが落ちる。pHは5〜10で生きる。成熟は150〜200g
  tilapia: { name: 'ティラピア', maxW: 3000, fcr: 1.4, tOk: [17, 34], tLethal: [10.5, 42],
    nh3: [0.1, 2.0], no2: [2.5, 26], ph: [5.0, 10], doMin: 3.0, resp: 120, /* 2026-12-16 調べ直し：亜硝酸は成魚の96時間LC50がNO2⁻で約26、長くさらして安全なのはその1/10前後。酸素は28℃で1日平均0.1〜0.2g/kg/時（前は約0.4） */ aT: [17, 27, 32, 37],
    sellMinW: 250, sell: w => Math.round(w * 1.3), fryPrice: 100, /* 稚魚は通販で1匹100円（買うと300円。箱代・送料を引いた手取り） */ matureW: 150, breedT: [22, 33], food: true },
  // 本編の魚：ニジマス（冷たい水・高く売れる・酸素を多く使う）とナマズ（幅広い水温・酸欠に強い）。どちらも水槽では殖えない扱い
  // ニジマス（2026-12-16 調べ直し）：よく育つのは13〜18℃、4℃未満と20℃超で食いが落ちる。生きられるのは0.6〜25.6℃（長く続く24℃でも弱る）。
  // 亜硝酸にとても弱い（4日のLC50がNO2⁻で0.6〜1.3）。酸素は5を切ると育ちが落ち、3未満で死ぬ。餌の効率は0.8〜1.5。酸素の使い方は安静で20℃約100、食べている魚はその1.7倍ほど
  trout: { name: 'ニジマス', maxW: 3000, fcr: 1.3, fcrW: 0.2, tOk: [3, 20], tLethal: [0.5, 25.5],
    nh3: [0.02, 0.4], no2: [0.1, 1.0], ph: [6.0, 8.5], doMin: 5.5, resp: 200, aT: [4, 13, 18, 21],
    sellMinW: 300, sell: w => Math.round(w * 2.2), fryPrice: 30, matureW: 9e9, food: true },
  // ナマズ（2026-12-16 チャネルキャットフィッシュに寄せた。名前は「ナマズ」のまま）：よく育つのは27〜30℃、10℃を切るとほぼ食べないが凍る手前まで生きる。
  // 酸素は1mg/Lで死に、2.5〜3を切ると食いが落ちる。亜硝酸にはティラピアの2倍以上弱い（96時間LC50がNO2⁻で約23）。餌の効率は1.1〜1.5で、大きくなっても大きくは悪くならない
  catfish: { name: 'ナマズ', maxW: 3000, fcr: 1.6, fcrW: 0.3, tOk: [4, 34], tLethal: [0.5, 38],
    nh3: [0.1, 2.0], no2: [3, 23], ph: [5.0, 9.5], doMin: 2.0, resp: 120, aT: [10, 22, 30, 36],
    sellMinW: 500, sell: w => Math.round(w * 1.1), fryPrice: 25, matureW: 9e9, food: true },
};
function ichSp(S) { return isMain(S) && S.mainFish && FISH[S.mainFish] ? S.mainFish : 'goldfish'; }
const ICH_COLD = { goldfish: 15, tilapia: 20, catfish: 10, trout: 6 };
function ichColdT(S) { return ICH_COLD[ichSp(S)] || 15; } // 白点病が出やすい「寒すぎ」の線。ナマズは冬に5℃前後で冬眠のように過ごすので低め、ニジマスは冷水魚
function isFood(f) { return !!FISH[f.sp || 'goldfish'].food; }
const MAX_FISH = 80; // 画面と計算が重くならないよう、これ以上は稚魚が育たない扱い
// 本編はIBC1トンが何本もある。1本あたり60匹まで（成魚500gなら1トン30kg＝ふつうの密度）
function maxFish(S) { return typeof isMain === 'function' && isMain(S) ? 1000 : MAX_FISH; } // 本編は数ではなく重さで決まる（2026-12-15）。1000匹は計算が重くならないための安全の上限
const FRY_DENS = 30; // 水1000Lあたりの魚の重さ（kg）。混み合うほど生まれた稚魚が育たず（食べられる・餌をとれない）、これで0になる
function fryRoom(S, surv, alive) { const cnt = Math.max(0, maxFish(S) - alive); if (!(typeof isMain === 'function' && isMain(S))) return Math.min(surv, cnt); const d = fishBiomass(S) / Math.max(1, S.vol); return Math.min(cnt, Math.round(surv * Math.max(0, 1 - d / FRY_DENS))); }

// nNeed: 育ちきるまでに吸う窒素(mg)。レタス1株（約300g）≒600mg など実物の含有量から
// type: head＝1回で丸ごと収穫 / cut＝摘んでもまた伸びる / fruit＝実を何度も収穫
// ph: [我慢の下, 好きの下, 好きの上, 我慢の上]  seed: 苗代  price: 1回の収穫の基本売値（直売所の値段。2026-12 見直し：
//   レタス1株170・トマト中玉1個55（スーパーの中玉が1kg約1300円の2〜3割引）・バジル1回の摘み取り≒1袋30g 120・
//   チャード1回の外葉かき≒半束 120・クレソン1回≒1束 130）
const PLANT = {
  lettuce: { name: 'ロメインレタス', short: 'レタス', type: 'head', dli: 14, days: 38, tOpt: [15, 22], tMin: 4, tMax: 30, ph: [5.5, 5.8, 6.8, 7.4],
    nNeed: 600, kNeed: 240, feNeed: 3, price: 170, seed: 80, bolt: 25, ld: 14.5,
    note: '涼しい季節向き。25℃を超えるととう立ちして苦くなる。一株丸ごと収穫。' },
  tomato: { name: '中玉トマト', short: 'トマト', type: 'fruit', dli: 20, days: 50, tOpt: [20, 28], tMin: 10, tMax: 34, ph: [5.3, 5.5, 6.8, 7.6],
    nNeed: 900, kNeed: 500, feNeed: 6, price: 55, seed: 250, life: 270,
    note: '光と栄養（特にカリウム）を大量に使う。室内では受粉が必要。半年ほど実を採り続けられる。' },
  basil: { name: 'スイートバジル', short: 'バジル', type: 'cut', dli: 16, days: 30, tOpt: [22, 30], tMin: 10, tMax: 35, ph: [5.3, 5.5, 6.5, 7.3],
    nNeed: 350, kNeed: 200, feNeed: 2, price: 120, seed: 100, life: 150, regrow: 0.45, ld: 14,
    note: '暑さに強く、寒さに弱い（10℃以下で傷む）。摘むとまた伸びる。ティラピアと水温が合う。' },
  chard: { name: 'スイスチャード', short: 'チャード', type: 'cut', dli: 14, days: 40, tOpt: [12, 26], tMin: 3, tMax: 32, ph: [5.8, 6.2, 7.2, 8.0],
    nNeed: 520, kNeed: 320, feNeed: 2.5, price: 120, seed: 90, life: 200, regrow: 0.5,
    note: '赤や黄色の茎がきれい。暑さ寒さにもpH7以上にも強い、アクアポニックス向きの葉物。外葉をかいて何度も収穫。' },
  cress: { name: 'クレソン', short: 'クレソン', type: 'cut', dli: 10, days: 28, tOpt: [12, 20], tMin: 2, tMax: 27, ph: [6.0, 6.5, 7.5, 8.2],
    nNeed: 360, kNeed: 180, feNeed: 2, price: 130, seed: 70, life: 180, regrow: 0.4,
    note: '川辺に生える植物で、pH7以上が好き。光が少なくても育つが、暑さに弱い。チョウザメやマスと水温が合う。' },
  kangkong: { name: '空芯菜（エンサイ）', short: '空芯菜', type: 'cut', dli: 14, days: 25, tOpt: [24, 30], tMin: 10, tMax: 35, ph: [5.3, 5.8, 7.0, 7.8],
    nNeed: 450, kNeed: 580, /* 2026-12-16 調べ直し：最適24〜30℃・35℃から悪影響。養分はカリが窒素の約1.3倍 */ feNeed: 3, price: 100, seed: 40, life: 180, regrow: 0.55,
    note: '熱帯アジアの水辺の葉物。茎が中空。30℃を超えてもぐんぐん伸び、摘めばすぐ脇芽が出る。寒さにとても弱い。ティラピアと水温が合う。' },
};
// 本編はベッド1台（2.4m²）を1単位で植える。1台に入る株数は作物ごとの実物の植え付け密度から（2026-12-08）
const BED_N = { lettuce: 40, cress: 70, basil: 60, chard: 20, tomato: 8, kangkong: 50 };
function plantNOf(S, sp) { return isMain(S) ? (BED_N[sp] || 1) : 1; }
function plantPhF(P, ph) { // 好みの外ほど育ちが鈍る
  const [lo, a, b, hi] = P.ph;
  if (ph >= a && ph <= b) return 1;
  if (ph < a) return ph <= lo ? Math.max(0.35, 0.7 - (lo - ph) * 0.6) : 1 - 0.3 * (a - ph) / (a - lo);
  return ph >= hi ? Math.max(0.35, 0.7 - (ph - hi) * 0.6) : 1 - 0.3 * (ph - b) / (hi - b);
}

// 季節・天気（温帯＝日本型）
const CLIMATE = {
  // 本編の扉で3つから選ぶ（2026-12-08）。平年値（気象庁）から：年平均・1月と8月の差の半分・1日の上下・夏の日差し。
  // tsuyu: 長雨の時期（年のはじめから数えた日）、typh: 台風の来やすさと時期、snow: 冬の曇りがちな度合い
  cold: { name: '寒冷地（夏も涼しく、冬は長い）', short: '寒冷地', mean: 9.2, amp: 12.7, daily: 3.8, sunPeak: 1650, tsuyu: null, typh: [0.008, 225, 270], snow: 0.25 },
  temperate: { name: '温暖地（四季あり・水は豊富）', short: '温暖地', mean: 15.8, amp: 10.8, daily: 4.2, sunPeak: 1700, tsuyu: [158, 200], typh: [0.025, 213, 280], snow: 0 },
  tropic: { name: '熱帯（一年中暑い・雨季がある）', short: '熱帯', mean: 27.2, amp: 1.2, daily: 4.0, sunPeak: 1950, tsuyu: [150, 230], typh: [0.02, 180, 300], snow: 0 }, // ステージ1（2026-12-10）。東南アジアの町の郊外くらい
  warm: { name: '亜熱帯（冬も暖かい・台風が多い）', short: '亜熱帯', mean: 23.3, amp: 6.0, daily: 3.0, sunPeak: 1850, tsuyu: [130, 172], typh: [0.05, 170, 290], snow: 0 },
};

function newGame() {
  return {
    v: 1, stage: 'prologue', t: realStartT(), t0: realStartT(), year0: new Date().getFullYear(), // 遊び始めた実際の日の朝8時から（季節も実際に合わせる）
    money: 30000, climate: 'temperate', bonus1: true,
    // 序章は90cm規格水槽（90×45×45cm・約157L）。40cmは「金魚の延長」で小さすぎ、500L以上は分離層などの世話が増える。その中間
    vol: 157, cap: 157, tank: 'tank90', airModel: 'sspp7',
    bedL: 20, slots: 8, bedExp: 1,
    eq: { pump: true, thermo: true, thermod: false, scope: false, air: true, heater: false, fan: false, led: false, feeder: false, phmeter: false, net: false, pollinator: false },
    heaterSet: 24, fanSet: 26, ledOn: true, feederG: 0.3,
    pumpOk: true, heaterOn: false,
    T: 17, DO: 8,
    tan: 0, no2: 0, no3: 4 * 157 / N_TO_NO3, kh: 2.5 * 157, fe: 0.3 * 157, k: 3 * 157, // mg（khは dKH·L）
    aob: 3, nob: 3, // 硝化菌の能力（mgN/日）
    food: 0, waste: 0, corpses: 0, // 水中の食べ残し(g)、死骸(g)
    fish: [mkFish(6), mkFish(5.5), mkFish(6.5), mkFish(5), mkFish(5.5), mkFish(6), mkFish(4.5), mkFish(5)],
    plants: [mkPlant('lettuce'), mkPlant('lettuce'), null, null, null, null, null, null],
    inv: { feed: 100, feedS: 0, strip: 10, nh3test: 5, fetest: 0, spray: 0, feedFe: 0, k2co3: 0, fe: 0, dechlor: 20, starter: 0 },
    ich: null, predator: 0, pollen: 0, outage: 0, weather: 'sunny', wDay: -1,
    tHist: [], test: null, nh3Test: null,
    rep: 10, channel: 'neighbor', channels: { neighbor: true, market: false, restaurant: false },
    stats: { earned: 0, harvested: 0, lettuce: 0, tomato: 0, fishSold: 0, deaths: 0, elec: 0, elecMonth: 0 },
    milestones: {},
    log: [], seq: 1, pickCd: 0,
  };
}
function mkFish(w, sp, sex) {
  return { w, sp: sp || 'goldfish', sex: sex || (Math.random() < 0.5 ? 'm' : 'f'), hp: 100, sat: 0.6, dead: false, brood: 0,
    id: (Math.random().toString(36) + '000000').slice(2, 8) };
}
function maxBedExp(S) { return S.cap >= 243 ? 4 : S.cap >= 157 ? 3 : S.cap >= 57 ? 2 : 1; }
// ---- 家計簿：お金の出入りを種類ごとに記録して、1日ごとに締める ----
function ledger(S, cat, yen) {
  if (!S.led) S.led = {};
  S.led[cat] = (S.led[cat] || 0) + yen;
  if (S.yr) S.yr.led[cat] = (S.yr.led[cat] || 0) + yen;
}
// ---- 年ごとのまとめ（リザルト用）：遊び始めてから1年ごとに締めて S.years に積む。12年でひと区切り ----
const GOAL_YEARS = 12;
function yearOpen(S) {
  S.yr = { y: elapsedYMD(S).y + 1, t0: S.t, stats0: Object.assign({}, S.stats), money0: Math.round(S.money), led: {}, days: 0, no2Days: 0, nh3Days: 0, hotDays: 0, coldDays: 0, deadDays: 0, maxFish: 0 };
}
function yearSummary(S) { // いまの年（締める前）のまとめ。締めた年と同じ形
  const y = S.yr, L = y.led, d = k => (S.stats[k] || 0) - (y.stats0[k] || 0);
  const sum = ks => ks.reduce((a, k) => a + (L[k] || 0), 0);
  return { y: y.y, days: y.days, money0: y.money0, money1: Math.round(S.money),
    sales: sum(['veg', 'fish']), veg: L.veg || 0, fishYen: L.fish || 0, allow: L.allow || 0,
    run: -sum(['elec', 'water', 'wage', 'rent', 'seed', 'supply']), invest: -sum(['equip', 'life', 'channel']), elec: -(L.elec || 0),
    harvested: d('harvested'), lettuce: d('lettuce'), tomato: d('tomato'), fishSold: d('fishSold'), tilapiaSold: d('tilapiaSold'), deaths: d('deaths'), born: d('born'),
    no2Days: y.no2Days, nh3Days: y.nh3Days, badDays: y.badDays || 0, drains: d('drains'), hotDays: y.hotDays, coldDays: y.coldDays, deadDays: y.deadDays, maxFish: y.maxFish, cap: S.cap, slots: S.slots };
}
function yearDay(S) { // 毎日0時に呼ぶ。水の悪かった日を数え、年が変わっていれば締める
  if (!S.yr) yearOpen(S);
  const y = S.yr; y.days++;
  const alive = S.fish.filter(f => !f.dead).length; if (!alive) y.deadDays++; if (alive > y.maxFish) y.maxFish = alive;
  if (alive) { // 魚がいる日だけ数える（水が荒れた日＝どちらか一方でも超えた日。1日は1回）
    const n2 = S.no2 / S.vol >= 0.5, n3 = nh3Free(S) >= 0.05;
    if (n2) y.no2Days++; if (n3) y.nh3Days++; if (n2 || n3) y.badDays = (y.badDays || 0) + 1;
  }
  if (S.T > 30) y.hotDays++; if (S.T < 12) y.coldDays++;
  if (elapsedYMD(S).y + 1 > y.y) {
    (S.years ||= []).push(yearSummary(S));
    const n = S.years.length;
    addLog(S, `${n}年目が終わりました。売上 ¥${Math.round(S.years[n - 1].sales).toLocaleString()}・収穫 ${S.years[n - 1].harvested}回。`, 'info');
    // 区切りはステージ（stage.js）が決める
    yearOpen(S);
  }
}
function closeDay(S) {
  if (!S.fin) S.fin = [];
  S.fin.push(Object.assign({ day: Math.floor(S.t / 24) - 1, money: Math.round(S.money) }, S.led || {}));
  if (S.fin.length > 400) S.fin.shift();
  S.led = {};
}
const ALLOWANCE = 15000; // 毎月1日の小遣い（円）
const WAGE = 1350;       // アルバイトの時給（円）。来てもらった時間ぶん払う（最低1時間）
function helperDays(S) { return Math.max(1, Math.min(5, S.helperDays || 3)); }
function helperWorksToday(S) { return S.eq.helper && !S.helperOff && (Math.floor(S.t / 24) % 7) < helperDays(S); } // 週の初めから n 日が出勤日
function coverN(S) { return S.coverN != null ? S.coverN : (S.eq && S.eq.cover ? 3 : 0); } // 流木の本数（前の保存で持っていたら3本）
function shellMax(S) { return Math.max(1, Math.round(S.cap / 40)); }
function payWage(S, hours) { const y = Math.round(WAGE * hours); S.money -= y; ledger(S, 'wage', -y); S.stats.wages = (S.stats.wages || 0) + y; S.stats.wageHours = (S.stats.wageHours || 0) + hours; return y; }
const LEDGER = {
  in: { veg: '野菜の売上', fish: '魚の売上', allow: '毎月の小遣い', fund: '開業資金', other: 'その他の収入' },
  out: { elec: '電気代', water: '水道代', wage: '人件費', rent: '地代', seed: '苗代', supply: '餌・消耗品', equip: '機材・拡張', life: '魚・生き物', channel: '販路の登録' },
};
// 餌の出し入れ：在庫のうち「鉄入り」の割合を保ちながら使う
function takeFeed(S, g) {
  const frac = S.inv.feed > 0 ? Math.min(1, (S.inv.feedFe || 0) / S.inv.feed) : 0;
  S.inv.feed -= g; S.inv.feedFe = Math.max(0, (S.inv.feedFe || 0) - g * frac);
  return frac;
}
function addFood(S, g, frac) { // 浮いている餌に混ぜる（鉄入りの割合は加重平均）
  const tot = S.food + g; S.foodFeFrac = tot > 0 ? ((S.foodFeFrac || 0) * S.food + frac * g) / tot : 0; S.food = tot;
}
function placeNails(S) {
  if ((S.nails || 0) >= 3) return 'これ以上入れても錆びるだけです。';
  S.nails = (S.nails || 0) + 1; S.nailsG = (S.nailsG || 0) + 50; return null;
}
function hasFeeder(S) { return S.eq.feeder || S.eq.pondfeeder; }
function feederMax(S) { return isMain(S) ? 1000 : S.eq.pondfeeder ? 30 : 2; }          // 1回に出せる量(g)
 // 給餌器の1回の上限で足りないとき、必要な量(g)
function feederCap(S) { return isMain(S) ? 1e9 : S.eq.pondfeeder ? 3000 : 40; }       // ためておける量(g)：ドラム式はドラム約100mL、池用は約3kg
// 餌の予算：魚が食べたい量（魚ベース）と、菌が処理できる量（ろ過ベース）と、作物が吸える量（植物ベース）。いちばん小さい所が本当の上限
function feedBudget(S) {
  const alive = S.fish.filter(f => !f.dead);
  const want = alive.reduce((a, f) => a + rationOf(f) * fishAppetite(S.T, f.sp), 0);             // 1日g
  const bact = S.aob * Math.max(0.3, S.actA || 0.5) / 32 * 1.3;                                    // 菌がアンモニアに追いつく1日g（少し超える分は菌が増える）
  const plant = S.bedL / 10 * 0.035 * 80;                                                           // 栽培面積から（UVIの目安 60〜100g/㎡・日。10Lベッド≒0.035㎡）
  const rec = Math.min(want * 1.15, Math.max(bact, 0.3));
  const limit = rec >= want * 1.15 - 1e-9 ? 'fish' : 'bact';
  return { want, bact, plant, rec, limit, over: want > 0 ? want / Math.max(bact, 0.3) : 0 };
}
function refillFeeder(S, quiet) {
  if (!hasFeeder(S)) return '自動給餌器がありません。';
  const need = Math.max(0, feederCap(S) - (S.feederStock || 0)), g = Math.min(need, S.inv.feed);
  if (need < 0.1) return quiet ? null : '給餌器はいっぱいです。';
  if (g <= 0) return '餌の在庫がありません。';
  const frac = takeFeed(S, g); S.feederFe = (S.feederFe || 0) + g * frac; S.feederStock = (S.feederStock || 0) + g; S.feederEmptyLog = false; S.refillG = (S.refillG || 0) + g;
  return null;
}
function fishLen(f) { return Math.cbrt(f.w / (isFood(f) ? 0.018 : 0.03)); } // 体重(g)から体長(cm)の目安
function fishSp(f) { return FISH[f.sp || 'goldfish']; }
// 1日に食べられる量（g）。小さい魚ほど体重に対してたくさん食べる
// 飼料要求率：小さいうちは効率がよく、大きくなるほど餌の割に太らなくなる
function fcrOf(f) { return isFood(f) ? FISH[f.sp].fcr - 0.4 + f.w / 1000 * (FISH[f.sp].fcrW ?? 1.2) : FISH[f.sp || 'goldfish'].fcr; } // ティラピアは餌の効率が良い（養殖の実績 FCR 1.0〜1.6）
const FISH_MAINT = 0.2; // 維持量：たっぷり食べる量（給餌表）の2割ほどで、痩せも太りもしない（2026-12-11）
// 水が悪いと、死ぬほどでなくても食いが落ちて育ちが遅くなる（2026-12-15）。弱り始める濃度の半分あたりから落ち始め、その濃度で約3分の2、2倍で約4割
function wqAppetite(S, sp) { const s = Math.max(nh3Free(S) / sp.nh3[0], no2Fish(S) / sp.no2[0], S.DO < sp.doMin * 1.4 ? (sp.doMin * 1.4 - S.DO) / (sp.doMin * 0.4) : 0); return 1 / (1 + Math.max(0, s - 0.5)); }
function rationOf(f) {
  if (isFood(f)) { // 養殖の給餌表に近い割合：50gで約3.5%、100gで約3%、400gで約2%、1kgで約1.5%
    const r = Math.max(0.012, Math.min(0.18, 0.1282 * Math.pow(f.w, -0.3286))); // 2026-12-16 養殖の給餌表に合わせ直し：1gで13%、10gで6%、30gで4.2%、100gで2.9%、300gで2.0%、680gで1.5%（前は10g以上で1.5倍ほど多かった）   // 50gで約4%、100gで約3.3%、400gで約2.1%、1kgで約1.6%
    return f.w * r;
  }
  const r = Math.max(0.012, Math.min(0.08, 0.065 * Math.pow(f.w / 3, -0.33)));
  return f.w * r * 0.45;
}
function qHit(p, k, v) { p.q -= v; const c = p.qc || (p.qc = {}); c[k] = (c[k] || 0) + v; } // 品質を落とし、理由を覚えておく（収穫のときに見せる）
function mkPlant(sp) { return { sp, g: 0.04, hp: 100, q: 100, age: 0, pest: 0, fruits: [], ripe: 0, rotted: 0, yellow: 0 }; }

// ---- 時間 ----
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// 実際の今日の「年の中の日」から始める（うるう日は無視）
function realStartT() { const d = new Date(), j = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5); return Math.min(364, j) * 24 + 8; }
// 実際の暦の日付（年は year0 から数える）と「○年○ヶ月○日目」
function realDate(S) { const y0 = S.year0 || new Date().getFullYear(); return new Date(y0, 0, 1 + Math.floor(S.t / 24), Math.floor(S.t % 24)); }
function elapsedYMD(S) { const days = Math.floor((S.t - (S.t0 ?? (90 * 24 + 8))) / 24) + 1; const y = Math.floor(days / 365), m = Math.floor((days % 365) / 30), d = days % 365 % 30; return { y, m, d, days }; }
function dayOfYear(S) { return Math.floor(S.t / 24) % 365; }
function hourOf(S) { return S.t % 24; }
function yearOf(S) { return Math.floor(S.t / 24 / 365) + 1; }
function dateOf(S) {
  let d = dayOfYear(S), m = 0;
  while (d >= MONTH_DAYS[m]) { d -= MONTH_DAYS[m]; m++; }
  return { y: yearOf(S), m: m + 1, d: d + 1, h: hourOf(S) };
}

// ---- 環境 ----
function gwT(S) { return (CLIMATE[S.climate] || CLIMATE.temperate).mean + 1.5; } // 地下水の温度：その土地の年平均気温より少し高く、1年じゅうほぼ一定
function rnd(S) { // 再現できる乱数（セーブ中に持つ）
  S.seq = (S.seq * 1103515245 + 12345) % 2147483648;
  return S.seq / 2147483648;
}
function outdoorT(S) {
  const C = CLIMATE[S.climate], d = dayOfYear(S), h = hourOf(S);
  const season = C.mean - C.amp * Math.cos(2 * Math.PI * (d - 22) / 365);
  const daily = C.daily * Math.sin(2 * Math.PI * (h - 9) / 24) * (S.weather === 'sunny' ? 1.1 : 0.6);
  return season + daily + (S.wNoise || 0);
}
function roomRaw(S) { // 窓辺の部屋（エアコンなし）
  const o = outdoorT(S);
  if (isMain(S)) return o + (S.house ? (2.5 + (sunPPFD(S) / 1700) * 12) * Math.max(0.25, Math.min(1, (24 - o) / 10)) + curtainGain(S, o) : (sunPPFD(S) / 1700) * 1.5); // 暖かい季節はハウスの裾を開けて換気する（外気＋数℃に収まる） // 本編：ハウスは日が当たると温室効果で上がり、夜はほぼ外気。露地は外気そのまま
  return 0.55 * o + 8 + (sunPPFD(S) / 1700) * 2;
}
// 保温カーテン：夜だけ閉じる。外が寒いほど効く（2〜6℃）。昼は開くので光は減らない
// ヒートポンプ（本編）：外の空気から熱を汲んで水を温める。外が寒いほど効率（COP）が落ちる（7℃で3、−10℃で2、20℃で3.8ほど）
function heatCOP(S) { return isMain(S) && S.eq.heatpump ? Math.max(1.6, Math.min(4, 3 + (outdoorT(S) - 7) * 0.06)) : 1; }
function curtainShut(S) { return isMain(S) && S.house && S.eq.curtain && sunPPFD(S) < 5; }
function curtainGain(S, o) { return curtainShut(S) ? Math.max(0, Math.min(6, 2 + (12 - o) * 0.25)) : 0; }
function acOn(S) { return !!(S.ac && S.ac.on && !S.outage); }
function roomT(S) { // エアコンを入れると設定温度に近づく（窓辺なので少しずれる）
  const raw = roomRaw(S); if (!acOn(S)) return raw;
  return S.ac.set + (raw - S.ac.set) * 0.12;
}
function acWatts(S) { return acOn(S) ? Math.min(900, 50 + 18 * Math.abs(roomRaw(S) - S.ac.set)) : 0; } // 6畳用。外との差が大きいほど電気を食う
function dayLength(S) { return 12 + 2.3 * Math.sin(2 * Math.PI * (dayOfYear(S) - 80) / 365); }
function sunPPFD(S) { // 屋外の光（μmol/m²/s）
  const L = dayLength(S), rise = 12 - L / 2, h = hourOf(S) + 0.5;
  if (h < rise || h > rise + L) return 0;
  const C = CLIMATE[S.climate];
  const peak = C.sunPeak * (0.75 + 0.25 * Math.sin(2 * Math.PI * (dayOfYear(S) - 80) / 365));
  const cloud = { sunny: 1, cloudy: 0.45, rain: 0.22, typhoon: 0.12 }[S.weather];
  return peak * Math.sin(Math.PI * (h - rise) / L) * cloud;
}
function windowPPFD(S) { return sunPPFD(S) * (isMain(S) ? (S.house ? 0.75 : 0.95) : 0.28); } // 練習は南向きの窓越し。本編はハウスのフィルム越し（約75%）か露地
function ledWindow(S) { return S.eq.timer ? [S.ledFrom ?? 0, S.ledTo ?? 0] : [0, 24]; } // タイマー無しは常時点灯
function ledActive(S) { const h = hourOf(S), [a, b] = ledWindow(S); return S.eq.led && S.ledOn && !S.outage && (a < b ? (h >= a && h < b) : (h >= a || h < b)); }
function ledHoursPerDay(S) { const [a, b] = ledWindow(S); return a < b ? b - a : 24 - a + b; }
function ledPPFD(S) { return ledActive(S) ? (isMain(S) ? 0 : 320) : 0; } // 本編はベッドごと（bedLedPPFD）
// 本編の補光：ベッド1台（2.4m²）に150Wの育成LED。当たるのは付けたベッドだけ（約150µmol）。2026-12-08
const BED_LED_W = 150, BED_LED_PPFD = 150;
function bedLedOn(S, i) { return isMain(S) && !!(S.bedLed && S.bedLed[i]) && ledActive(S); }
function bedLedN(S) { return (S.bedLed || []).filter(Boolean).length; }
// 1日に明るい時間（太陽の昼の長さとLEDの点灯時間を重ねたもの）。植物はこれで季節を知る（光周性）。2026-12-08
function photoH(S, i) {
  const dl = dayLength(S), sr = 12 - dl / 2, ss = 12 + dl / 2;
  const led = S.eq.led && S.ledOn && (isMain(S) ? !!(S.bedLed && S.bedLed[i]) : true), [a, b] = ledWindow(S);
  let n = 0; for (let h = 0; h < 24; h++) { const m = h + 0.5, sun = m >= sr && m < ss, on = led && (a === b || (a < b ? (h >= a && h < b) : (h >= a || h < b))); if (sun || on) n++; }
  return n;
}
function bedPPFD(S, i) { return windowPPFD(S) + (isMain(S) ? (bedLedOn(S, i) ? BED_LED_PPFD : 0) : ledPPFD(S)); }
function totalPPFD(S) { return windowPPFD(S) + ledPPFD(S); }

// ---- 水質の計算値 ----
const C = {
  tan: S => S.tan / S.vol, no2: S => S.no2 / S.vol, no3: S => S.no3 / S.vol,
  kh: S => S.kh / S.vol, fe: S => S.fe / S.vol, k: S => S.k / S.vol, ca: S => caOf(S) / S.vol, cl: S => clOf(S) / S.vol,
};
function pH(S) {
  const kh = C.kh(S);
  let p = 5.85 + 2.3 * (1 - Math.exp(-kh / 3.5)); // KHが増えるほどpHは上がり、8あたりで頭打ち
  if (S.eq.air && !S.outage) p += 0.15 * Math.min(1.3, airKla(S) / 0.6); // 二酸化炭素が抜ける
  return Math.max(4.8, Math.min(8.6, p));
}
function nh3Free(S) { // 毒性のある遊離アンモニア（mg/L）
  const pKa = 0.09018 + 2729.92 / (S.T + 273.15);
  return C.tan(S) * N_TO_NH4 / (1 + Math.pow(10, pKa - pH(S)));
}
function doSat(T) { return Math.max(4, 14.6 - 0.39 * T + 0.0068 * T * T); }
function hasPhMeter(S) { return S.eq.phmeter || S.eq.phctl; }
// 水温の読み：デジタルは0.1℃、ガラス棒は目で読むので0.5℃刻み。水温計が無ければ null
function tempRead(S) { if (S.eq.thermod) return Math.round(S.T * 10) / 10; if (S.eq.thermo) return Math.round(S.T * 2) / 2; return null; }
function no3cNow(S) { return S.no3 / S.vol * N_TO_NO3; }
// ポンプの吸い込み口は底から数cm。水面がそこまで下がったとき（容量の約15%）だけ空回りする。半分減ったくらいでは回り続ける
const PUMP_DRY = 0.15;
function pumpRunning(S) { return S.eq.pump && S.pumpOk && !S.outage && !pumpDry(S); }
// 本編（屋外タンク）ではポンプはサンプ（受け槽）に置く。魚タンクは常に満水で、蒸発ぶんはサンプの水位が下がる
// 水槽の隠れ家（流木・水草）の効き。昔は deco.js にあった（2026-12-13 移す）
function plantN(S) { if (!S.plantN) S.plantN = { vallis: 0, anubias: 0 }; return S.plantN; }
function coverEff(S) { const p = plantN(S); return Math.min(3, coverN(S) + 0.25 * (p.vallis + p.anubias)); } // 隠れ家の効き（流木1本＝1、水草1つ＝0.25、上限3）
function isMain(S) { return S.stage === 'main'; }
function sumpLevel(S) { return isMain(S) && S.sump ? S.vol - S.tankL : null; } // サンプの水（L）
function pumpDry(S) { const sl = sumpLevel(S); return sl != null ? sl < S.sump.cap * PUMP_DRY : S.vol < S.cap * PUMP_DRY; }
function airRunning(S) { return S.eq.air && !S.outage; }
function circRun(S) { return S.eq.circ && !S.outage && !S.circOff; } // サーキュレーター（本体を触って切れる）
// 本編はベッドごと（育成LEDと同じ。2026-12-18）：風が当たるのは付けたベッドだけ
function bedCircN(S) { return (S.bedCirc || []).filter(Boolean).length; }
function bedCircOn(S, i) { return circRun(S) && (!isMain(S) || !!(S.bedCirc && S.bedCirc[i])); }
function uvRun(S) { return S.eq.uv && !S.outage && !S.uvOff; }       // UV殺菌灯（同上）
// エアポンプの機種：吐出量(L/分)と消費電力(W)。数字は目安
const AIR_MODELS = { sspp3: { name: '小型エアポンプ 1.5L', lpm: 1.5, w: 3.5 }, sspp7: { name: 'エアポンプ 3.5L', lpm: 3.5, w: 6 }, lp40: { name: 'ブロワー 40L', lpm: 40, w: 32 } };
function airModel(S) { return AIR_MODELS[S.airModel || 'sspp3']; }
function airLpm(S) { return airRunning(S) ? airModel(S).lpm * (S.airPower || 1) * (isMain(S) ? (S.tanks || 1) : 1) : 0; } // 本編はIBC1台にブロワー1台
function airStones(S) { return Math.max(1, Math.min(3, S.airStones || 1)); }
function airKla(S) { return Math.min(4, 16 * airLpm(S) * (1 + 0.12 * (airStones(S) - 1)) / Math.max(10, S.vol) * (isMain(S) ? 4.5 : 1)); } /* 2026-12-16 本編：40L/分×タンク台数・深さ0.9mで、28℃のKLaが約3/時（調べると粗い泡で2、細かい泡で5）。前は2.2で約1.4 */ // 本編のIBCは深さ約0.9m（水槽の約2倍）。泡が長く水の中を通るぶん溶け込む // 石を増やすと同じ空気でも細かく散って少し効く // 空気の量÷水の量で酸素の溶け込みやすさが決まる
// タンク（本編のIBC）：水はつながっているが、魚は網や仕切りで分かれる。f.tk＝どのタンクにいるか（0から）
function tankN(S) { return isMain(S) ? Math.max(1, S.tanks || 1) : 1; }
function tankOf(S, f) { const n = tankN(S); if (f.tk == null || f.tk >= n) { let h = 0; const id = String(f.id || ''); for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; f.tk = n > 1 ? h % n : 0; } return f.tk; }
// 餌の分け方：撒いた餌は各タンクへ、そのタンクの魚の食べたい量の割合で行く。足りないときは大きい魚が先に食べ、小さい魚は残りをもらう
function fishShare(S, alive, eaten, desire) {
  const out = new Map(); if (!(desire > 0) || !(eaten > 0)) return out;
  const by = new Map(); for (const f of alive) { const t = tankOf(S, f); if (!by.has(t)) by.set(t, []); by.get(t).push(f); }
  for (const L of by.values()) {
    const want = L.reduce((a, f) => a + f.want, 0); if (!(want > 0)) continue; const F = eaten * want / desire;
    if (F >= want - 1e-9) { for (const f of L) out.set(f, f.want); continue; }
    const mx = Math.max(...L.map(f => f.w)), c = f => Math.pow(Math.max(0.01, f.w / mx), 0.25), wc = L.reduce((a, f) => a + f.want * c(f), 0);
    let left = F; for (const f of L) { const e = Math.min(f.want, F * f.want * c(f) / wc); out.set(f, e); left -= e; }
    if (left > 1e-9) { const rest = L.reduce((a, f) => a + (f.want - out.get(f)), 0); if (rest > 0) for (const f of L) out.set(f, out.get(f) + left * (f.want - out.get(f)) / rest); }
  }
  return out;
}
function fishBiomass(S) { return S.fish.filter(f => !f.dead).reduce((a, f) => a + f.w, 0); }

function addLog(S, msg, kind) {
  const D = realDate(S); // 2026-12-16 出来事の日付は暦で（前は「6年目 4/20」で、日付の窓の暦や経過日数と食い違って見えた）
  S.log.unshift({ at: `${D.getFullYear()}/${D.getMonth() + 1}/${D.getDate()} ${D.getHours()}時`, msg, kind: kind || 'info' });
  if (S.log.length > 300) S.log.length = 300;
}

// ---- 1時間すすめる ----
function tick(S) {
  const h = hourOf(S);
  if (h === 0 || S.wDay < 0) newDay(S);
  // 推移の記録（7日＝168時間）。水温は温度計で常時、pHはpH計があるときだけ常時。試験紙と試薬は測った点だけ（testLog）
  { const H = S.hist || (S.hist = { T: [], ph: [] }); H.T.push(tempRead(S)); for (const k of ['food', 'wFood', 'wPoop', 'fw', 'air']) { (H[k] ||= []).push(k === 'fw' ? Math.round(fishBiomass(S)) : k === 'air' ? Math.round(roomT(S) * 10) / 10 : Math.round((S[k] || 0) * 100) / 100); if (H[k].length > 168) H[k].shift(); } H.ph.push(hasPhMeter(S) ? Math.round(pH(S) * 100) / 100 : null); if (H.T.length > 168) { H.T.shift(); H.ph.shift(); } }

  const pump = pumpRunning(S), air = airRunning(S), vol = S.vol, pf = pump ? (S.pumpPower || 1) : 0; // ポンプの出力（20〜100%）
  const T = S.T;

  // --- 電気代 ---
  let watts = 0;
  if (!S.outage) {
    if (S.eq.pump && S.pumpOk) watts += 7 * (0.3 + 0.7 * (S.pumpPower || 1));
    if (S.eq.air) watts += airModel(S).w * (0.6 + 0.4 * (S.airPower || 1)) * (isMain(S) ? (S.tanks || 1) : 1);
    if (ledActive(S)) watts += isMain(S) ? BED_LED_W * bedLedN(S) : 100;
    if (hasFeeder(S)) watts += 0.1;
    if (S.eq.phctl) watts += 3;
    if (uvRun(S)) watts += 9;
    if (S.eq.robot && S.robotOn !== false) watts += 15; // 待機と充電（1日0.36kWhほど）
  }
  // --- 水温 ---
  const room = roomT(S);
  let dT = (room - T) * (isMain(S) ? (S.house ? (curtainShut(S) ? 0.03 : 0.045) : 0.06) : 0.06 * (40 / Math.max(vol, 10))); // 本編はIBC・ベッド・配管の表面と水面から熱が逃げる（2.6トンで半日ほどで外気に寄る）
  if (S.eq.heater && !S.outage) {
    if (T < S.heaterSet - 0.4) S.heaterOn = true;
    if (T > S.heaterSet + 0.2) S.heaterOn = false;
  } else S.heaterOn = false;
  const hpOwn = isMain(S) && S.eq.heatpump;
  if (S.heaterOn && !hpOwn) { const hw = isMain(S) ? 1000 * (S.tanks || 1) : 80; dT += hw * 3600 / (4186 * vol); watts += hw; } // 本編はIBC1台に1kW
  // ヒートポンプとの併用：ふだんはヒートポンプ（外が0℃を切ると出せる熱が減る）。設定より1.2℃下がったら電気ヒーターも補助で入る
  if (S.heaterOn && hpOwn) { const o = outdoorT(S), q = 1000 * (S.tanks || 1) * Math.max(0.6, Math.min(1, 1 + Math.min(0, o) * 0.027)); dT += q * 3600 / (4186 * vol); watts += q / heatCOP(S); }
  if (hpOwn && S.heaterOn && T < S.heaterSet - 1.2) S.backupOn = true; else if (!S.heaterOn || !hpOwn || T > S.heaterSet - 0.3) S.backupOn = false;
  if (S.backupOn) { const hw = 1000 * (S.tanks || 1); dT += hw * 3600 / (4186 * vol); watts += hw; }
  const fanOn = S.eq.fan && !isMain(S) && !S.outage && T > S.fanSet; // 小さな冷却ファンは練習の水槽用（2トンには効かない）
  // 井戸水の熱交換器（本編）：地下水（その土地の年平均＋1.5℃くらい）を熱交換コイルに通して冷やす。地下水より冷たくはならない
  S.coolOn = false;
  if (isMain(S) && S.eq.wellcool && !S.outage && T > (S.coolSet || 16)) { const gw = gwT(S); if (gw < T) dT += (gw - T) * 0.1; watts += 150 * (S.tanks || 1); S.coolOn = true; }
  if (fanOn) { dT -= 0.45; watts += 3; }
  if (circRun(S)) watts += 18 * (isMain(S) ? bedCircN(S) : 1);
  watts += acWatts(S);
  if (ledActive(S)) dT += 0.03;
  if (pump) dT += 0.01;
  S.T = Math.max(0, T + dT); // 0℃より下は氷が張るだけで、水はそれ以上冷えない
  S.fanOn = fanOn;
  const yen = watts / 1000 * ELEC_YEN_PER_KWH;
  S.money -= yen; S.stats.elec += yen; S.stats.elecMonth += yen; ledger(S, 'elec', -yen);

  // --- 蒸発 ---
  const evap = 0.006 + 0.001 * Math.max(0, S.T - 8) + (fanOn ? 0.03 : 0) + (S.eq.air ? 0.002 : 0) + (circRun(S) ? 0.006 : 0);
  S.vol = Math.max(Math.min(5, S.cap * 0.1), S.vol - evap);
  // 自動給水（フロートバルブ）：水位が下がると水道水が少しずつ入る。電気は使わない
  S.atoFlow = false;
  if (S.eq.ato && S.vol < S.cap * 0.97) {
    const add = S.cap - S.vol;
    S.vol += add; S.kh += add * 2.5; S.k += add * 1.5; S.no3 += add / N_TO_NO3; S.ca = caOf(S) + add * 12; S.cl = clOf(S) + add * 15;
    S.T += (15 - S.T) * add / S.vol * 0.6;
    S.money -= add * 0.25; ledger(S, 'water', -add * 0.25); S.stats.waterBill = (S.stats.waterBill || 0) + add * 0.25; // 上下水道 約250円/m³
    S.atoFlow = true;
  }
  if (S.eq.pump && S.pumpOk && pumpDry(S) && !S.outage) {
    S.dryHours = (S.dryHours || 0) + 1;
    if (S.dryHours === 1) addLog(S, isMain(S) ? 'サンプの水が底すれすれ。ポンプが空回りしています。すぐ足し水を！' : '水が底すれすれ。ポンプが空回りしています。すぐ足し水を！魚も危ない。', 'bad');
    if (S.dryHours > 10) { S.pumpOk = false; addLog(S, 'ポンプが空運転で壊れました。ショップで買い直してください。', 'bad'); }
  } else S.dryHours = 0;

  const ph = pH(S);
  const fTb = S.T < 4 ? 0 : (S.T > 36 ? 0.2 : Math.min(1.25, Math.pow(2, (S.T - 25) / 10)));

  // --- 魚 ---
  const alive = S.fish.filter(f => !f.dead);
  let desire = 0;
  for (const f of alive) {
    if (!f.sp) f.sp = 'goldfish';
    if (!f.sex) f.sex = rnd(S) < 0.5 ? 'm' : 'f';
    const appetite = fishAppetite(S.T, f.sp) * (f.brood > 0 ? 0.05 : 1); // 口で子育て中のメスはほぼ食べない
    f.want = f.sat < 1.2 ? rationOf(f) * (1.2 - f.sat) * appetite * Math.max(0.2, Math.min(1, f.hp / 70)) / (1 + (f.str || 0) * 3) * wqAppetite(S, fishSp(f)) : 0; // 弱った魚・水が合わず苦しい魚は食いが落ちる（食べ残しが増える）
    desire += f.want;
  }
  if (S.waste == null) S.waste = 0;
  let eaten = Math.min(S.food, desire);
  S.food -= eaten;
  { const fs = S.foodS || 0, e2 = Math.min(fs, desire - eaten); S.foodS = fs - e2; eaten += e2; } // 沈む餌も食べる（浮いた餌のあと）
  if (S.wFood == null) { S.wFood = S.waste || 0; S.wPoop = 0; }            // 旧データ：今ある分は食べ残し扱い
  const scav = Math.min(S.wFood, (desire - eaten) * 0.25); // 底に沈んだ餌（食べ残し）は少しはつつく。フンは食べない
  S.wFood -= scav; S.waste -= scav; eaten += scav;
  // 食べられなかった餌は1時間ごとに半分ずつ底へ沈み、食べ残しになる
  const sink = S.food * 0.5; S.food -= sink; S.waste += sink; S.wFood += sink;
  if (S.foodS > 0) { S.waste += S.foodS; S.wFood += S.foodS; S.foodS = 0; } // 沈む餌の食べ残しは全部そのまま底に
  let respO2 = 0;
  const share = fishShare(S, alive, eaten, desire);
  for (const f of alive) {
    const sp = fishSp(f), appetite = fishAppetite(S.T, f.sp);
    const e = share.get(f) || 0;
    const ration = rationOf(f);
    f.sat = Math.max(0, f.sat + (ration > 0 ? e / ration : 0) - appetite / 24);
    f.w += e / fcrOf(f) * (f.hp / 100) * Math.max(0, 1 - f.w / sp.maxW) * (0.4 + 0.6 * wqAppetite(S, sp)); // 水が悪いと、食べても身になりにくい（体を守るほうに使う）
    f.satAvg = (f.satAvg == null ? 1 : f.satAvg) * (1 - 1 / 72) + (ration > 0 ? e * 24 / ration : 1) / 72; f.satAvg = Math.min(2, f.satAvg); // ここ3日ほど、1日の適量の何割を食べられたか
    f.hungryH = f.sat <= 0 ? (f.hungryH || 0) + 1 : 0;                       // 空腹が丸1日以上続いたときだけ痩せる（朝夕きっちりの量なら痩せない）
    if (f.hungryH > 24 && appetite > 0.2) {
      // 餌を切らされた魚：まず体の蓄え（脂肪・筋肉）を燃やして痩せる。水温が高いほど代謝が速い。
      // 金魚は20℃で2〜3週間は平気、1か月を超えると目に見えて痩せ、2か月前後で危なくなる（実物の目安）
      const q10 = Math.pow(2, (S.T - 20) / 10);
      if (!f.wRef) f.wRef = f.w;
      f.w *= 1 - 0.0005 * q10;
      const lost = 1 - f.w / Math.max(f.wRef, 1);                                // 蓄えをどれだけ使ったか
      if (lost > 0.2) f.hp -= 0.02 * q10 * (1 + (lost - 0.2) * 8);              // 2割痩せると弱り始め、痩せるほど速く
      f.cause = f.cause || {}; f.cause.starve = (f.cause.starve || 0) * 0.97 + 0.03;
    } else if ((f.satAvg == null ? 1 : f.satAvg) < FISH_MAINT && appetite > 0.2) {
      // 少なすぎる餌が続く：生きるのに要る分（維持量）に届かない分だけ、蓄えを燃やして痩せる。届いていれば痩せない（育たないだけ）
      const q10 = Math.pow(2, (S.T - 20) / 10), short = (FISH_MAINT - f.satAvg) / FISH_MAINT;
      if (!f.wRef) f.wRef = f.w; f.w *= 1 - 0.0005 * q10 * short;
    } else if (f.sat > 0.2 && f.wRef && f.w >= f.wRef) f.wRef = null;           // 食べて戻ったら基準をリセット
    respO2 += f.w / 1000 * sp.resp * Math.pow(2, (S.T - 20) / 10);
  }
  S.gutN = (S.gutN || 0) + eaten * 20; { const g = S.gutN * 0.12; S.gutN -= g; S.tan += g; } // 食べた餌の窒素のうち、エラから出るアンモニア（mgN）。消化しながら半日ほどかけて出る（2026-12-15。前は食べたその時間に全部出て、餌のあと酸素と亜硝酸が跳ねていた）
  S.waste += eaten * 0.25; S.wPoop += eaten * 0.25; // 残りはフン（固形）として底に。腐ってからアンモニアになる
  if (pump) { const toBed = S.wPoop * 0.006 * pf; S.wPoop -= toBed; S.waste -= toBed; S.bedSolids = (S.bedSolids || 0) + toBed; } // ポンプが細かいフンをベッドへ運ぶ（1日に約1.5割。食べ残しの粒は重くて運ばれない）
  if (S.bedSolids > 0) { const m = S.bedSolids * 0.01 * Math.max(0.15, fTb); S.bedSolids -= m; S.tan += m * 48; } // ベッドの中でゆっくり分解
  sepTick(S, pump, fTb);
  S.k += eaten * 9; S.fe += eaten * (0.25 + 1.1 * (S.foodFeFrac || 0)); // 鉄入りの餌なら鉄が多く出る

  // 食べ残しと死骸が腐る
  const fRot = Math.max(0.15, fTb);
  const dFood = S.wFood * 0.035 * fRot, dPoop = S.wPoop * 0.05 * fRot, dW = dFood + dPoop, dF = S.food * 0.01 * fRot; // フンのほうが早く崩れる
  S.wFood -= dFood; S.wPoop -= dPoop; S.waste = Math.max(0, S.wFood + S.wPoop); S.food -= dF;
  const decay = dW + dF; S.tan += decay * 48;
  const cdec = S.corpses * 0.02 * Math.max(0.15, fTb);
  S.corpses -= cdec; S.tan += cdec * 28;
  let o2demand = respO2 + decay * 900 + cdec * 250 + (S.sepO2 || 0);
  // 1日あたりの窒素の流入（菌がこなすべき量）のならし値
  S.ca = caOf(S) + eaten * 3; // 餌のカルシウムは大半が骨に残り、溶けて出るのは少し
  S.nInAvg = (S.nInAvg || 0) * 0.98 + (eaten * 32 + decay * 48 + cdec * 28) * 24 * 0.02;

  // --- 硝化菌（アンモニア→亜硝酸→硝酸） ---
  const fpH = Math.max(0.05, Math.min(1, (ph - 5.5) / 1.5));
  const fDO = Math.max(0, Math.min(1, S.DO / 2.5));
  const capA = bioCap(S, true) * (pump ? 0.5 + 0.5 * pf : 0.5), capB = capA * 1.2;
  const tanC = C.tan(S), no2C = C.no2(S);
  const env = fTb * fpH * fDO;
  let r1 = Math.min(S.tan, S.aob / 24 * tanC / (tanC + 0.6) * env);
  S.tan -= r1; S.no2 += r1;
  S.aob += S.aob * 0.65 / 24 * (tanC / (tanC + 0.6)) * env * (1 - S.aob / capA) - S.aob * 0.025 / 24;
  const inhib = 1 / (1 + nh3Free(S) / 0.5);
  let r2 = Math.min(S.no2, S.nob / 24 * no2C / (no2C + 0.4) * env * inhib);
  S.no2 -= r2; S.no3 += r2;
  S.actA = env; S.actB = env * inhib; // 菌の働き具合（0〜1）。ルーペの動きに使う
  S.nob += S.nob * 0.75 / 24 * (no2C / (no2C + 0.4)) * env * inhib * (1 - S.nob / capB) - S.nob * 0.025 / 24;
  S.aob = Math.max(0.5, Math.min(capA, S.aob)); S.nob = Math.max(0.3, Math.min(capB, S.nob));
  S.kh = Math.max(0, S.kh - r1 * 0.4);
  // 脱窒（2026-12-15）：分離層の泥・目詰まりした粒・底のフンの酸素の少ない所で、別の菌が硝酸を窒素ガスにして空気へ逃がす。KHは少し戻る（硝化で減る分の半分）
  if (isMain(S)) { const sl = (S.sep ? S.sep.solids || 0 : 0) + (S.clog ? S.clog.reduce((a, c) => a + (c || 0), 0) * 3 : 0) + (S.wPoop || 0), no3C = C.no3(S);
    const dn = Math.min(S.no3, 0.4 * sl * no3C / (no3C + 5) * fTb); S.no3 -= dn; S.kh += dn * 0.2; S.denit = (S.denit || 0) * 0.96 + dn * 24 * 0.04; } // denit：1日あたり（mg）のならし
  // カキ殻：pHが7を切ると炭酸カルシウムが少しずつ溶けてKHを補う（1 dKH·L ≒ 炭酸カルシウム17.8mg）
  if (S.shell > 0) {
    const add = Math.min(S.shell * 1000 / 17.8, 2.6 * Math.max(0, 7.05 - pH(S)) * Math.sqrt(S.shell / 1000) * (S.vol / 40));
    S.kh += add; S.ca = caOf(S) + add * 17.8 * 0.4; S.shell = Math.max(0, S.shell - add * 17.8 / 1000);
    if (S.shell <= 0) addLog(S, 'カキ殻が溶けきりました。新しいカキ殻を入れましょう。', 'warn');
  }
  // pHコントローラー：設定値を切ったら、炭酸カリウムを少しずつ自動で入れる
  if (S.eq.phctl && !S.outage && pH(S) < (S.phSet || 7.0) && S.inv.k2co3 >= 0.2) { S.inv.k2co3 -= 0.2; S.kh += 8; S.k += 113; S.phDosed = (S.phDosed || 0) + 0.2; }
  o2demand += r1 * 3.43 + r2 * 1.14;

  // --- 透明度：白濁（漂う細菌の大発生）とアオコ（緑の植物プランクトン） ---
  const mature = Math.min(1, S.aob / Math.max(1, Math.min(bioCap(S) * 0.5, Math.max((S.nInAvg || 0) * 1.5, 1.5 * S.vol)))); // 菌が今の汚れの量に追いついたら「熟れた」（大きな設備で住みかが余っていても、いつまでも未熟にならないように）
  const organic = (decay + cdec + S.food * 0.02) * 40 / Math.max(40, S.vol); // その時間に腐り始めた有機物(g)を、40Lあたりの濃さに直す
  S.cloud = Math.max(0, Math.min(1, (S.cloud || 0) + organic * 0.5 * Math.max(0.04, 1 - mature) - (S.cloud || 0) * 0.02 * (0.4 + mature))); // 菌が熟れれば、ふつうの餌と糞くらいでは白く濁らない（腐った泥が溜まっていると濁り続ける）
  const tankLight = windowPPFD(S) / 450 * (S.eq.shade ? 0.15 : 1); // 窓の光がガラス越しに水槽へ（遮光シートでさえぎれる）
  const tilaBio = S.fish.filter(f => !f.dead && f.sp === 'tilapia').reduce((a, f) => a + f.w, 0) / 1000; // kg
  S.green = Math.max(0, Math.min(1, (S.green || 0) + 0.0012 * tankLight * Math.min(1, no3cNow(S) / 40) * (S.T > 15 ? 1 : 0.3) - (S.green || 0) * (0.0015 + (S.eq.shade ? 0.004 : 0) + (uvRun(S) ? 0.02 : 0) + tilaBio * 0.004)));
  if (uvRun(S)) S.cloud *= 0.985; // UVは漂う細菌も減らす
  if (S.green > 0.05) { const up = Math.min(S.no3, S.green * 0.4); S.no3 -= up; } // アオコも硝酸を吸う
  o2demand += S.cloud * 6 * Math.max(1, S.vol / 40) + (sunPPFD(S) > 0 ? -S.green * 25 : S.green * 25); // 昼は光合成で酸素を出し、夜は使う
  // --- 酸素 ---
  const kla = 0.03 + (pump ? 0.2 * pf : 0) + airKla(S);
  S.DO = Math.max(0, S.DO + (doSat(S.T) - S.DO) * (1 - Math.exp(-kla * 1.3)) - o2demand / vol); // 強いエアでも行き過ぎないように

  // --- 魚の体調 ---
  const nh3 = nh3Free(S), no2 = no2Fish(S), no3 = C.no3(S) * N_TO_NO3; // 亜硝酸は塩化物で防がれたぶんを引いた値（2026-12-16）
  // 大きなティラピアのオスは縄張りを作り、金魚を追い回す
  const bullies = alive.filter(f => f.sp === 'tilapia' && f.sex === 'm' && f.w >= 100).length;
  const crowd = Math.min(2.5, 1 + Math.max(0, fishBiomass(S) / S.vol - 3) / 3);
  S.bullies = bullies;
  for (const f of alive) {
    const sp = fishSp(f);
    const d = {
      nh3: Math.max(0, nh3 - sp.nh3[0]) / (sp.nh3[1] - sp.nh3[0]) * 1.1, // 遊離アンモニア（mg/L）。[弱り始める, 4日ほどで死ぬ（半数致死濃度）]。2026-12-15 実物の値に（前は3〜5倍弱く、5トンに稚魚80匹でも40日で全滅した）
      no2: Math.max(0, no2 - sp.no2[0]) / (sp.no2[1] - sp.no2[0]) * 1.1, // 亜硝酸（亜硝酸として mg/L）。[弱り始める, 4日ほどで死ぬ]。2026-12-15 実物の値に（ニジマスはとても弱い）
      cold: (S.T < sp.tOk[0] ? (sp.tOk[0] - S.T) * 0.3 : 0) + (S.T < sp.tLethal[0] ? 8 : 0),
      hot: (S.T > sp.tOk[1] ? (S.T - sp.tOk[1]) * 0.8 : 0) + (S.T > sp.tLethal[1] ? 8 : 0),
      do: S.DO < sp.doMin ? (sp.doMin - S.DO) * 1.6 : 0,
      ph: (ph < sp.ph[0] ? (sp.ph[0] - ph) * 1.5 : 0) + (ph > sp.ph[1] ? 0.6 : 0), // 2026-12-15 魚ごとに（ティラピア・ナマズは5、ニジマスは6を切ると傷む。前はみな6）
      no3: Math.max(0, no3 - (sp === FISH.tilapia ? 400 : 300)) / 1000 * 0.4, // 硝酸はかなり濃くなってから、じわじわ効く
      ich: S.ich && S.ich.on ? 0.18 : 0,
      thin: (f.satAvg != null && f.satAvg < FISH_MAINT && appetiteNow(S, f) > 0.2 && f.wRef && f.w < f.wRef * 0.85) ? 0.05 * (FISH_MAINT - f.satAvg) / FISH_MAINT * Math.min(1, (1 - f.w / f.wRef - 0.15) * 5) : 0, // 維持量に届かない日が続き、1割5分より痩せると弱る
      dirty: Math.min(0.4, Math.max(0, (S.wFood || 0) / vol - 0.02) * 10), // 底で腐る食べ残し：エラ・鰭が傷む（尾ぐされ）。うんとたまったときだけ（2026-12-13 前は1000Lに2gで傷み始め、気づかないまま一斉に死んだ。少しの食べ残しの害はアンモニアと酸欠で出る）
      bully: f.sp === 'goldfish' && bullies > 0 ? 0.1 * bullies * crowd * (1 - 0.4 * coverEff(S) / 3) : 0,
    };
    let dmg = 0;
    f.cause = f.cause || {};
    for (const k in d) { dmg += d[k]; f.cause[k] = (f.cause[k] || 0) * 0.97 + d[k]; }
    if (f.tg == null) f.tg = 0.75 + rnd(S) * 0.5; dmg /= f.tg; // 体の強さは1匹ずつ違う（2026-12-13）。弱い魚から先に弱るので、全部が同じ時刻に死なない
    if (f.sp === 'goldfish' && bullies > 0) {
      f.fin = Math.min(1, (f.fin || 0) + 0.004 * bullies * (1 - 0.4 * coverEff(S) / 3));
    } else if (f.fin) f.fin = Math.max(0, f.fin - 0.002);
    f.str = dmg;
    f.hp = Math.min(100, f.hp - dmg + (f.hungryH > 24 || (f.satAvg || 1) < FISH_MAINT ? 0 : 0.12)); // 飢えている間・食べ足りない日が続く間は回復しない
    if (S.safe) f.hp = Math.max(f.hp, 35);                                   // 留守のあいだは死なない（弱ったところで時計が止まる）
    if (f.hp <= 0) {
      f.dead = true; f.hp = 0; S.stats.deaths++;
      f.deathWhy = fishDeathReason(S, f, sp, nh3, no2, ph);
      if (f.w >= 2 || !f.born) addLog(S, `${sp.name}が1匹死にました（${f.w.toFixed(0)}g）。原因：${f.deathWhy}　死骸を回収しないと水が傷みます。`, 'bad');
      else S.fryDeaths = (S.fryDeaths || 0) + 1;
    }
  }
  for (const f of S.fish) if (f.dead && !f.counted) { f.counted = true; S.corpses += f.w; }
  // 鼻上げ：酸素が足りなくなると、死ぬ前に魚が水面で口をぱくぱくさせる（1日に1回まで知らせる）
  if (alive.length && !S.safe) { const lo = Math.max(...alive.map(f => fishSp(f).doMin));
    if (S.DO < lo + 0.4 && S.t - (S.doWarnT ?? -99) >= 24) { S.doWarnT = S.t; addLog(S, `魚が水面で口をぱくぱくしている（鼻上げ）。酸素が足りない（${S.DO.toFixed(1)}mg/L）。餌のあとや夜明け前に下がりやすい。餌を減らす・魚を減らす・エアを強くする。`, 'bad'); } }

  // --- 白点病 ---
  if (S.ich && S.ich.on) {
    if (ichSp(S) === 'trout') { // 冷水魚は加温で治せない。白点虫は低温で動きが鈍り、魚の免疫で2週間ほどかけて落ちる
      const sw = S.tHist.length ? Math.max(...S.tHist) - Math.min(...S.tHist) : 0;
      if (S.T >= 8 && S.T <= 16 && sw < 3) S.ich.cure += 1 / (24 * 14); else S.ich.cure = Math.max(0, S.ich.cure - 1 / 600);
    } else if (S.T >= 27.5) S.ich.cure += 1 / 72;
    else S.ich.cure = Math.max(0, S.ich.cure - 1 / 300);
    if (S.ich.cure >= 1) { S.ich = null; addLog(S, '白点病が治まりました。', 'good'); }
  }

  // --- 作物 ---
  const ppfd = totalPPFD(S), mol = ppfd * 3600 / 1e6;
  const feEff = C.fe(S) * Math.max(0.25, Math.min(1, 1 - (ph - 6.8) * 0.7));
  const fFe = Math.min(1, feEff / 0.4); // 溶けている鉄 0.4mg/L で十分、0.2mg/L を切ると黄化が始まる（アクアポニックスの実測域）
  const fN = Math.min(1, (no3 + C.tan(S) * N_TO_NO3 * 0.5) / 12);
  const fK = Math.min(1, C.k(S) / 40);
  const nTot = Math.max(1, S.plants.reduce((a, p) => a + (p ? (p.n || 1) : 0), 0)); // 株数の合計（ベッド単位なら株数ぶん）
  for (let i = 0; i < S.plants.length; i++) {
    const p = S.plants[i]; if (!p) continue;
    const P = PLANT[p.sp];
    p.age += 1 / 24;
    const qSum = () => { let a = 0; for (const k in p.qc || {}) a += p.qc[k]; return a; }, q0 = p.q, qs0 = qSum();
    const Tc = cropT(S), tf = plantTempF(P, Tc);
    const molI = isMain(S) ? bedPPFD(S, i) * 3600 / 1e6 : mol;
    const effMol = Math.min(molI, P.dli / 10 * 1.4);
    const water = pump ? Math.min(1, pf / 0.3) : 0; // 30%を切ると根に届く水が細る
    p.cause = p.cause || {}; for (const k in p.cause) p.cause[k] *= 0.98; // 枯れた原因：古い出来事ほど薄れる（前は乾きだけが薄れず、数時間の停電がずっと最大の原因に残っていた）
    // 水が止まっても、ハイドロコーンが水を抱えているので最初の6時間は傷まない。その先は1時間ごとに弱る
    p.dryH = pump ? 0 : (p.dryH || 0) + 1;
    if (!pump && p.dryH > 6) { p.hp -= 0.25; qHit(p, 'dry', 0.2); p.cause.dry = (p.cause.dry || 0) + 0.25; }
    const fFeP = p.foliar > 0 ? Math.max(fFe, 0.95) : fFe; if (p.foliar > 0) p.foliar--;
    const wind = bedCircOn(S, i) ? 1 : 0;                     // 葉に風：境界層の空気が入れ替わりCO2が届く・蒸散が進む
    let rate = effMol / (P.dli * P.days) * Math.min(tf, fN) * (0.35 + 0.65 * fFeP) * plantPhF(P, ph) * (1 - p.pest * 0.7) * (p.hp / 100) * water * (1 + 0.1 * wind);
    const pH_ = photoH(S, i); p.photo = pH_;
    if (P.type === 'fruit' && pH_ >= 20) { rate *= 0.7; p.q -= 0.02; p.yellow = Math.min(1, p.yellow + 0.004); p.cause.light24 = (p.cause.light24 || 0) + 0.02; } // トマトは暗い時間が無いと葉が黄ばみ育ちが落ちる（連続光障害）
    // 長日でとう立ち（レタス・バジル）：明るい時間が P.ld を超えた分だけ、暑いほど早く進む。チャードは冬の寒さを越えてから
    if (P.type !== 'fruit') { if (Tc < 10) p.coldH = (p.coldH || 0) + 1;
      const crit = P.ld || (p.sp === 'chard' && (p.coldH || 0) > 300 ? 13 : 0);
      if (crit && pH_ > crit && p.g > 0.25) { p.boltP = (p.boltP || 0) + (pH_ - crit) / 4 / (24 * 14) * (1 + Math.max(0, Tc - 20) / 5);
        if (p.boltP >= 1 && !p.bolted) { p.bolted = true; addLog(S, `${P.short}がとう立ちし始めた。明るい時間が1日${pH_}時間あり、夏が来たと受け取った（${P.short}は${crit}時間を超えると花を咲かせにいく）。葉が硬く苦くなる。`, 'bad'); } }
      if (p.bolted) { rate *= 0.5; p.q -= 0.15; } } // とう立ち：茎に力を取られて葉が育たず、硬く苦くなる（1日に品質が4ほど落ちる）
    if (P.type === 'fruit' && p.g >= 1) rate *= 0.4;
    if (P.type === 'cut' && p.g >= 1.3) rate *= 0.2;
    // 栄養の取り合い
    const pn = p.n || 1, needN = rate * P.nNeed * pn;
    const share = S.no3 * pn / nTot;
    if (needN > share) rate *= share / needN;
    const fromTan = Math.min(S.tan * pn / nTot, rate * P.nNeed * 0.3 * pn);
    S.tan -= fromTan;
    S.no3 = Math.max(0, S.no3 - (rate * P.nNeed * pn - fromTan));
    S.k = Math.max(0, S.k - rate * P.kNeed * pn);
    S.fe = Math.max(0, S.fe - rate * P.feNeed * pn);
    S.ca = Math.max(0, caOf(S) - rate * P.nNeed * 0.25 * pn); // カルシウムは窒素の4分の1ほど吸う
    const fCa = Math.min(1, C.ca(S) / 20); p.caLow = fCa < 0.5;
    if (fCa < 0.5 && p.g > 0.3) { qHit(p, 'ca', 0.03 * (1 - fCa * 2)); if (!S.caWarned) { S.caWarned = true; addLog(S, P.type === 'fruit' ? `カルシウムが足りず、${P.short}の実の尻が黒く腐り始めた（尻腐れ）。消石灰か牡蠣殻で補う。` : `カルシウムが足りず、${P.short}の葉先が茶色く焼けてきた（チップバーン）。消石灰か牡蠣殻で補う。`, 'warn'); } } else if (fCa > 0.8) S.caWarned = false;
    if (P.type !== 'fruit' || p.g < 1) p.g += rate;
    // 品質
    // 鉄欠乏の黄化：鉄は植物の中で動かないので、いったん強く黄化した古い葉は根から鉄を吸っても元の緑には戻りにくい。
    // 葉面散布なら葉に直接入るので数日で戻る。残った黄色い葉は、新しい葉が出て入れ替わるにつれて目立たなくなる
    // 足りない物があると品質が落ちる（2026-12-10 厳しく）。始めたばかりで魚の糞が少ないうちは窒素が足りず、薄い色の小さな株になる
    // 足りない物ごとに「ここまでしか良くならない」底がある（全く無ければ品質30ほど）。底より上なら1日に1〜3点ずつ落ちる
    if (molI > 0) { const qc = p.qc || (p.qc = {}), hit = (k, v, s) => { const fl = 100 - 70 * s; if (p.q > fl) p.q = Math.max(fl, p.q - v); qc[k] = (qc[k] || 0) + v; };
      if (fN < 0.7) { hit('n', 0.12 * (1 - fN / 0.7), 1 - fN / 0.7); p.yellow = Math.min(1, p.yellow + 0.0012 * (1 - fN / 0.7)); p.yellowPeak = Math.max(p.yellowPeak || 0, p.yellow); } // 窒素不足：全体が薄い黄緑
      if (fK < 0.6) hit('k', 0.08 * (1 - fK / 0.6), 0.7 * (1 - fK / 0.6));                     // カリウム不足：葉のふちが焼ける・実が小さい
      const phF = plantPhF(P, ph); if (phF < 0.8) hit('ph', 0.06 * (1 - phF), 0.8 * (1 - phF)); // pHが合わず根が吸えない
      if (fFeP < 0.5) hit('fe', 0.05 * (1 - fFeP), 0.6 * (1 - fFeP)); }
    p.feLow = fFeP < 0.5;
    if (fFeP < 0.5) { p.q -= 0.015 * (1 - fFeP); p.yellow = Math.min(1, p.yellow + 0.0025 * (1 - fFeP) * 2); p.yellowPeak = Math.max(p.yellowPeak || 0, p.yellow); } // 黄化は2〜3週間かけて進む
    else {
      const floor = p.foliar > 0 ? 0 : (p.yellowPeak || 0) * 0.45;              // 根からの鉄だけでは、ピークの45%ほどが古い葉に残る
      p.yellow = Math.max(Math.min(p.yellow, floor), p.yellow - (p.foliar > 0 ? 0.02 : 0.004));
      if (p.yellowPeak) p.yellowPeak = Math.max(0, p.yellowPeak - rate * 1.5 - (p.foliar > 0 ? 0.004 : 0)); // 新しい葉に入れ替わると薄れる
    }
    if (P.bolt) {
      if (Tc > P.bolt && p.g > 0.5) qHit(p, 'heat', 0.06 * (Tc - P.bolt) * (bedCircOn(S, i) ? 0.5 : 1)); // チップバーン・とう立ち（風があるとカルシウムが葉先まで届き半減）
      if (p.g > 1.25) { p.q -= 0.08; p.over = true; } // 採り遅れて育ちすぎ（硬く苦い）
    }
    { const clC = C.cl(S); if (clC > 800) qHit(p, 'salt', 0.04 * Math.min(2, (clC - 800) / 800)); } // 塩化物が多すぎる（レタスは2000mg/Lで明らかに傷む）
    if (Tc < P.tMin + 2) qHit(p, 'cold', 0.03); // 寒さ傷み
    if (Tc > P.tMax) { qHit(p, 'hot', 0.05); p.hp -= 0.03; p.cause.hot = (p.cause.hot || 0) + 0.03; }
    if (Tc < P.tMin) { p.hp -= 0.03; p.cause.cold = (p.cause.cold || 0) + 0.03; }
    if (p.pest > 0.3) { qHit(p, 'pest', 0.05); p.hp -= p.pest * 0.06; p.cause.pest = (p.cause.pest || 0) + p.pest * 0.06; }
    if (P.type === 'fruit') tomatoFruit(S, p, tf, fK, molI);
    if (P.life && p.age > P.life) { p.hp -= 0.08; p.cause.age = (p.cause.age || 0) + 0.08; }
    // 何も傷まなかった1時間：傷んだ葉は新しい葉に入れ替わって、見た目の症状が2週間ほどで半分に。長く採るトマトは、後から付く実の品質も少しずつ戻る（2026-12-13 前は戻らず、一度傷むと半年ずっと黄色かった）
    if (p.q >= q0 && qSum() <= qs0 + 1e-9) { for (const k in p.qc || {}) p.qc[k] *= 0.998; if (P.type === 'fruit' && p.g >= 0.5) p.q += 0.03; }
    p.q = Math.max(0, Math.min(100, p.q)); p.hp = Math.min(100, p.hp + (p.hp < 100 && rate > 0 ? 0.02 : 0));
    // 害虫（アブラムシ）
    pests(S, p, i);
    if (p.hp <= 0) {
      const c = p.cause, k = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
      const why = { dry: `ポンプが止まって根が乾いた（${!S.pumpOk ? 'ポンプの故障' : S.outage ? '停電' : '水位が下がってポンプが空回り'}）。`,
        pest: 'アブラムシに汁を吸われ続けた。手で取るか、天敵や防虫ネットで防ぎましょう。',
        age: `寿命（植えてから${Math.floor(p.age)}日）。株が老いて終わりました。`,
        hot: `暑すぎた（室温${roomT(S).toFixed(0)}℃・水温${S.T.toFixed(0)}℃）。${P.short}は${P.tMax}℃を超えると傷みます。`,
        cold: `寒すぎた（室温${roomT(S).toFixed(0)}℃・水温${S.T.toFixed(0)}℃）。${P.short}は${P.tMin}℃を下回ると傷みます。` }[k] || '弱っていた。';
      addLog(S, `${P.short}が枯れました。原因：${why}`, 'bad'); S.plants[i] = null;
    }
  }

  // 鉄は少しずつ沈殿して効かなくなる（pHが高いほど早い）
  S.fe *= 1 - 0.0015 * (ph > 7 ? 2 : 1);
  S.fe += S.bedL * 0.0015;                       // ハイドロコーン（焼いた粘土）からごく少しずつ鉄が溶け出す
  // ミミズコンポスト：外葉・抜いた株・台所の野菜くずを入れると、ミミズが食べて堆肥（キャスティング）になる（1日に約1割）
  if ((S.castSlow || 0) > 0) { const r = S.castSlow * 0.002; S.castSlow -= r; S.fe += r * 0.1; S.k += r * 2; }
  if (S.eq.wormbin && (S.wormFood || 0) > 0) { const k = Math.min(S.wormFood, S.wormFood * 0.004 * Math.max(0.2, Math.min(1, (roomT(S) - 8) / 14))); S.wormFood -= k; S.castings = (S.castings || 0) + k * 0.5; }
  if (S.nails > 0 && S.nailsG > 0) {
    const phF = ph < 6.5 ? 1 : ph < 7 ? 0.5 : ph < 7.5 ? 0.15 : 0.03;
    const rel = Math.min(S.nailsG * 1000, 0.7 * S.nails * phF * fTb); // mg/h
    S.nailsG -= rel / 1000; S.fe += rel * 0.35; S.rust = Math.min(1, (S.rust || 0) + rel * 0.004); // nailsG はグラム、rel はミリグラム
    if (S.nailsG <= 0) { S.nails = 0; addLog(S, '鉄釘が溶けきりました。', 'info'); }
  }
  S.rust = Math.max(0, (S.rust || 0) - 0.0006);
  if (S.predator > 0) S.predator--;
  if (S.pollen > 0) S.pollen--;
  if (S.pickCd > 0) S.pickCd--;
  if (S.outage > 0) { S.outage--; if (!S.outage) addLog(S, '停電が復旧しました。', 'good'); }

  // 自動給餌器（8時と17時）
  // 本編はロボが在庫から量って撒く（2026-12-16 前は見えない給餌器が出していて、ロボの電池が切れていても餌が出た）。電池切れのあいだは撒けない
  if (isMain(S) && typeof rbFeedHour === 'function' && rbFeedHour(S, h)) {
    if (S.feederStock > 0) { S.inv.feed += S.feederStock; S.inv.feedFe = (S.inv.feedFe || 0) + (S.feederFe || 0); S.feederStock = 0; S.feederFe = 0; } // 前の版で給餌器に入っていた分は在庫へ戻す
    const g = S.feederG || 0;
    if (g > 0.005) {
      if (typeof rbDead === 'function' && rbDead(S)) { if (!S.rbNoFeedLog) { addLog(S, 'ロボの電池が切れていて、餌を撒けなかった。', 'warn'); S.rbNoFeedLog = true; } }
      else if (S.inv.feed > 0) { const x = Math.min(g, S.inv.feed); addFood(S, x, takeFeed(S, x)); S.fedToday = (S.fedToday || 0) + x; S.feederDrop = (S.feederDrop || 0) + x; S.feederEmptyLog = false; S.rbNoFeedLog = false; }
      else if (!S.feederEmptyLog) { addLog(S, '餌の在庫が尽きた。お店で買う。', 'bad'); S.feederEmptyLog = true; }
    }
  } else if (!isMain(S) && hasFeeder(S) && (typeof rbFeedHour === 'function' ? rbFeedHour(S, h) : (h === 8 || h === 17))) {
    const g = Math.min(feederMax(S), S.feederG);
    if (g > 0.005) {
      const ffrac = S.feederStock > 0 ? Math.min(1, (S.feederFe || 0) / S.feederStock) : 0;
      if (S.feederStock >= g) { S.feederStock -= g; S.feederFe = Math.max(0, (S.feederFe || 0) - g * ffrac); addFood(S, g, ffrac); S.fedToday = (S.fedToday || 0) + g; S.feederEmptyLog = false; S.feederDrop = (S.feederDrop || 0) + g; }
      else {
        if (S.feederStock > 0) { addFood(S, S.feederStock, ffrac); S.fedToday = (S.fedToday || 0) + S.feederStock; S.feederDrop = (S.feederDrop || 0) + S.feederStock; S.feederStock = 0; S.feederFe = 0; }
        if (!S.feederEmptyLog) { addLog(S, isMain(S) ? '餌の在庫が尽きた。お店で買う。' : '自動給餌器の餌が空になりました。「給餌器に餌を補充」を。', isMain(S) ? 'bad' : 'warn'); S.feederEmptyLog = true; }
      }
    }
  }
  // アルバイトの朝夕の餌やり（頼んだとき）。量はあなたが決めた「1回の量」どおり（バイトは判断しない）
  if (helperWorksToday(S) && S.helperFeed && !(S.eq.robot && S.robotOn !== false) && (h === 8 || h === 17)) {
    const g = S.feederG;
    if (g > 0.005 && S.inv.feed >= g) { addFood(S, g, takeFeed(S, g)); S.fedToday = (S.fedToday || 0) + g; }
    payWage(S, 1); // 餌やりだけでも来てもらえば1時間ぶん
  }
  automation(S, h);

  S.tHist.push(S.T); if (S.tHist.length > 24) S.tHist.shift();
  S.t++;
  checkMilestones(S);
}

function fishDeathReason(S, f, sp, nh3, no2, ph) {
  const c = f.cause || {};
  const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  const R = {
    nh3: `アンモニアの毒（毒になる分が${nh3.toFixed(2)}mg/L）。餌が多すぎるか、バクテリアの分解が追いついていません。pHや水温が高いほど毒が強まります。`,
    no2: `亜硝酸の毒（${no2.toFixed(1)}mg/L）。血が酸素を運べなくなります。亜硝酸を食べる菌が足りていません。`,
    cold: `水温が低すぎた（${S.T.toFixed(1)}℃）。${sp.name}は${sp.tOk[0]}℃を下回ると弱ります。ヒーターを。`,
    hot: `水温が高すぎた（${S.T.toFixed(1)}℃）。${sp.name}は${sp.tOk[1]}℃を超えると弱ります。冷却ファンを。`,
    do: `酸欠（水中の酸素 ${S.DO.toFixed(1)}mg/L）。エアポンプ・食べ残しの片付け・過密の解消を。`,
    ph: `pHが${ph < 7 ? '低すぎた' : '高すぎた'}（${ph.toFixed(1)}）。${ph < 7 ? '炭酸カリウムでKHを戻しましょう。' : '炭酸カリウムの入れすぎに注意。'}`,
    no3: '硝酸が溜まりすぎた。作物を増やすか水換えを。',
    ich: '白点病。水温を28℃前後に上げると治りやすくなります。',
    bully: 'ティラピアのオスに追い回されて弱った。ウィローモスで隠れ家を作るか、分けて飼いましょう。',
    cl: 'カルキ（塩素）が入ったままの水道水で、エラが傷んだ。水を足す・換えるときはカルキ抜きを。',
    starve: '餌不足で弱った。魚の大きさに合った量をあげましょう。',
    thin: (f.satAvg || 0) < 0.05 ? '何日も餌をもらえず、痩せて弱った。' : '少なすぎる餌が何日も続き、痩せて弱った。小さい魚ほど体重のわりに多く食べる（稚魚は1日に体重の1割ほど、大きくなると2%ほど）。',
    dirty: '食べ残しが底で腐り、エラや鰭が傷んだ（尾ぐされ）。食べきれる量だけあげ、残りは取り除きましょう。',
  };
  return (c[k] > 0.5 && R[k]) || '少しずつ弱っていた（いくつかの不調が重なった）。総合診断を確認しましょう。';
}
function appetiteNow(S, f) { return fishAppetite(S.T, f.sp); }
function fishAppetite(T, spId) {
  const a = FISH[spId || 'goldfish'].aT;
  if (T < a[0]) return 0;
  if (T < a[1]) return (T - a[0]) / (a[1] - a[0]);
  if (T <= a[2]) return 1;
  if (T < a[3]) return 1 - 0.75 * (T - a[2]) / (a[3] - a[2]);
  return 0.25;
}

// ---- 繁殖（1日1回） ----
function breeding(S) {
  // 口に入る大きさの稚魚は、大きい魚に食べられる（隠れ家があると減る）
  const nT = tankN(S), vT = S.vol / nT, predT = Array(nT).fill(0); for (const f of S.fish) if (!f.dead && f.w >= 30) predT[tankOf(S, f)]++;
  const preds = predT.reduce((a, b) => a + b, 0);
  if (preds) {
    const pT = predT.map(k => Math.min(0.5, 0.05 * k * Math.min(1, 400 / Math.max(40, vT))) * (1 - 0.65 * coverEff(S) / 3)); /* タンクごと：同じタンクの大きい魚だけが稚魚を食べる（2026-12-11 サイズ分け） */ // 出会う回数は「水の量あたりの大きい魚の数」で決まる。広いタンクほど稚魚は逃げ切れる（2026-12-11：前は水量を見ておらず、本編のIBCでも10匹いれば1日に半分食べられていた）
    let n = 0;
    S.fish = S.fish.filter(f => { if (!f.dead && f.w < 2 && rnd(S) < pT[tankOf(S, f)]) { n++; return false; } return true; });
    if (n) { S.stats.eatenFry = (S.stats.eatenFry || 0) + n; addLog(S, `大きい魚に稚魚が${n}匹食べられました。`, 'warn'); }
  }
  const alive = S.fish.filter(f => !f.dead);
  const m = dateOf(S).m;
  // 金魚：春、15〜23℃。卵は親に食べられる
  const gf = FISH.goldfish;
  if (!S.eggs && m >= 3 && m <= 6 && S.T >= gf.breedT[0] && S.T <= gf.breedT[1]) {
    const fem = alive.filter(f => f.sp === 'goldfish' && f.sex === 'f' && f.w >= gf.matureW && f.hp > 70);
    const mal = alive.filter(f => f.sp === 'goldfish' && f.sex === 'm' && f.w >= gf.matureW && f.hp > 70);
    if (fem.length && mal.length && rnd(S) < 0.12) {
      S.eggs = { n: Math.round(150 + rnd(S) * 350), days: 0, sep: false };
      addLog(S, `金魚が卵を${S.eggs.n}個ほど産みました！ベッドの根や水槽のすみに付いています。このままだと親が食べてしまいます。`, 'good');
    }
  }
  if (S.eggs) {
    S.eggs.days++;
    if (!S.eggs.sep) S.eggs.n = Math.floor(S.eggs.n * (alive.some(f => f.sp === 'tilapia' && f.w >= 30) ? 0.3 : 0.45)); // 親（とティラピア）が食べる
    if (S.eggs.days >= 5) {
      const surv = S.eggs.sep ? Math.round(S.eggs.n * 0.3) : Math.round(S.eggs.n * 0.15);
      const room = Math.max(0, maxFish(S) - alive.length);
      const n = Math.min(surv, room);
      for (let i = 0; i < n; i++) S.fish.push(Object.assign(mkFish(0.3, 'goldfish'), { born: true }));
      addLog(S, n ? `金魚の稚魚が${n}匹生まれて、水槽に加わりました。` + (surv > room ? `（過密で${surv - room}匹は育ちませんでした）` : '') : '卵はすべて親に食べられてしまいました。', n ? 'good' : 'warn');
      if (n) S.stats.born = (S.stats.born || 0) + n;
      S.eggs = null;
    }
  }
  // ティラピア：24℃以上で何度でも。メスが口の中で約2週間守る
  const tl = FISH.tilapia;
  const maleT = new Set(alive.filter(f => f.sp === 'tilapia' && f.sex === 'm' && f.w >= tl.matureW).map(f => tankOf(S, f))); /* 同じタンクに大人のオスがいるときだけ */
  for (const f of alive) {
    if (f.sp !== 'tilapia' || f.sex !== 'f') continue;
    if (f.brood > 0) {
      f.brood--;
      if (f.brood === 0) {
        const surv = Math.max(10, Math.round(f.w * (0.1 + rnd(S) * 0.3))); /* 2026-12-16 メスが大きいほど多い（卵はメス1gに1〜4個。生き残って出てくる分） */
        const n = fryRoom(S, surv, S.fish.filter(x => !x.dead).length);
        for (let i = 0; i < n; i++) S.fish.push(Object.assign(mkFish(0.5, 'tilapia'), { born: true, tk: tankOf(S, f) })); /* 稚魚はお母さんのタンクに出る */
        if (n) S.stats.born = (S.stats.born || 0) + n;
        addLog(S, n ? `ティラピアのお母さんが口から稚魚を${n}匹放しました。` + (surv > n ? (fishBiomass(S) / Math.max(1, S.vol) >= 10 ? `魚が混み合っていて、残りの${surv - n}匹は育ちませんでした（水1000Lあたり${(fishBiomass(S) / Math.max(1, S.vol)).toFixed(0)}kg）。` : `残りの${surv - n}匹は育ちませんでした。`) : '') : `ティラピアのお母さんが口から稚魚を放しましたが、魚が多すぎて1匹も育ちませんでした（上限${maxFish(S)}匹）。`, n ? 'good' : 'warn');
      }
    } else if (maleT.has(tankOf(S, f)) && f.w >= tl.matureW && S.T >= tl.breedT[0] && S.T <= tl.breedT[1] && f.hp > 70 && rnd(S) < 0.05) {
      f.brood = 14;
      addLog(S, 'ティラピアのメスが卵を口にくわえて守り始めました（約2週間、ほとんど食べません）。', 'info');
    }
  }
}
// 作物が感じる温度：葉と茎は部屋の空気、根はベッドを流れる水（＝水温）に浸かっている。おおよそ 気温6：水温4 で効く
function cropT(S) { return 0.6 * roomT(S) + 0.4 * S.T; }
function plantTempF(P, T) {
  if (T <= P.tMin || T >= P.tMax + 6) return 0;
  if (T < P.tOpt[0]) return (T - P.tMin) / (P.tOpt[0] - P.tMin);
  if (T <= P.tOpt[1]) return 1;
  if (T < P.tMax) return 1 - 0.6 * (T - P.tOpt[1]) / (P.tMax - P.tOpt[1]);
  return 0.4 * (1 - (T - P.tMax) / 6);
}
const TRUSS_N = 6; // 1房の実の数（中玉・摘果のあと）
function tomatoFruit(S, p, tf, fK, mol) {
  // 2026-12-14 実物に合わせる：茎1本に葉3枚ごとに花房が1つ、暖かければ週に1房。1房に中玉が6個ほど（摘果のあと）。
  // 花から収穫まで約45日なので、株には6〜7房がぶら下がり、下の房から順に赤くなる。最初の房は植えて約1か月（育ち3割）で咲く
  if (p.g < 0.3) return;
  const pol = S.eq.pollinator || S.pollen > 0 ? 1 : 0.3;
  const light = Math.min(1, mol / (PLANT[p.sp].dli / 10));
  p.trT = (p.trT || 0) + Math.max(0, tf) / (24 * 7); // 房のできる速さは主に温度で決まる
  if (p.trT >= 1) { p.trT -= 1; const trusses = new Set(p.fruits).size;
    if (trusses < 7 && cropT(S) > 15 && cropT(S) < 32) { const k = Math.round(TRUSS_N * pol * (0.25 + 0.75 * fK) * Math.min(1, p.hp / 100)); for (let i = 0; i < k; i++) p.fruits.push(0); } } // 同じ房の実は同じ速さで育つ（値が同じ＝同じ房）
  for (let j = p.fruits.length - 1; j >= 0; j--) {
    const dev = Math.max(0, plantTempF(PLANT[p.sp], cropT(S))) / (45 * 24);
    const nNeed = 90 * dev * (p.n || 1), kNeed = 160 * dev * (p.n || 1); // 実1個（約60g）に窒素約90mg・カリウム約160mg（ベッド単位なら株数ぶん）
    const ok = S.no3 > nNeed && S.k > kNeed ? 1 : 0.3;
    S.no3 = Math.max(0, S.no3 - nNeed); S.k = Math.max(0, S.k - kNeed);
    p.fruits[j] += dev * ok;
    if (p.fruits[j] >= 1) { p.fruits.splice(j, 1); p.ripe++; p.ripeAge = p.ripeAge || 0; }
  }
  if (p.ripe > 0) {
    p.ripeAge = (p.ripeAge || 0) + 1;
    if (p.ripeAge > 24 * 8) { p.rotted += p.ripe; p.ripe = 0; p.ripeAge = 0; addLog(S, 'トマトが熟れすぎて落ちました。こまめに収穫を。', 'warn'); }
  }
}
const PESTS_ON = false; // 虫は一旦なし（2026-12-07）。戻すときは true
function pests(S, p, i) {
  if (!PESTS_ON) { p.pest = 0; return; }
  const T = S.T, d = dayOfYear(S);
  const season = (d > 90 && d < 170) || (d > 240 && d < 310) ? 1.6 : 1;
  if (p.pest <= 0) {
    // 屋内（段階①）は外から飛んで来る機会が少ない：窓を開ける春・秋に服や風に乗ってたまに入る程度。
    // 持ち込みは「買ってきた苗」が主な経路なので、植え付け直後の苗に小さな確率で最初から付いている（plant() 側）
    const indoor = !S.outdoor;
    const pr = (indoor ? 0.00004 : 0.0002) * (T > 13 && T < 30 ? 1 : 0.15) * (S.eq.net ? 0.15 : 1) * (bedCircOn(S, i) ? 0.6 : 1) * (PLANT[p.sp].type === 'fruit' ? 1.3 : 1) * season;
    if (rnd(S) < pr) { p.pest = 0.04; addLog(S, `${PLANT[p.sp].short}にアブラムシが付きました。${indoor ? '（窓や服について入ったようです）' : ''}`, 'warn'); }
    // 隣から移る
    const nb = [S.plants[i - 1], S.plants[i + 1]].filter(Boolean);
    if (nb.some(n => n.pest > 0.4) && rnd(S) < 0.01) p.pest = 0.04;
    return;
  }
  p.pest += p.pest * 0.011 * (1 - p.pest) * (T > 12 ? 1 : 0.2) * (bedCircOn(S, i) ? 0.75 : 1); // 風があると増えにくい
  if (S.predator > 0) p.pest -= 0.035;
  if (p.pest < 0.01) p.pest = 0;
  p.pest = Math.min(1, Math.max(0, p.pest));
}

function newDay(S) {
  if (S.wDay >= 0) closeDay(S);
  const d = dayOfYear(S), dt = dateOf(S);
  S.wDay = d;
  const r = rnd(S);
  const CL = CLIMATE[S.climate] || CLIMATE.temperate;
  const winter = d < 60 || d > 330;
  const rainy = (CL.tsuyu && d > CL.tsuyu[0] && d < CL.tsuyu[1]) ? 0.55 : 0.25 + (winter ? CL.snow : 0); // 長雨・寒冷地の冬の曇り
  S.weather = r < rainy * 0.5 ? 'rain' : r < rainy ? 'cloudy' : (r < rainy + 0.2 ? 'cloudy' : 'sunny');
  S.wNoise = (rnd(S) - 0.5) * 5;
  if (d > CL.typh[1] && d < CL.typh[2] && rnd(S) < CL.typh[0]) {
    S.weather = 'typhoon'; S.outage = 3 + Math.floor(rnd(S) * 6);
    addLog(S, `台風で停電！ ${S.outage}時間ほどポンプもエアも止まります。`, 'bad');
  }
  // 白点病のきっかけ：水温の上下が激しい・低水温
  if (!S.ich && S.tHist.length >= 24) {
    const swing = Math.max(...S.tHist) - Math.min(...S.tHist);
    const weak = S.fish.some(f => !f.dead && f.hp < 85);
    if ((swing > 3.5 || S.T < ichColdT(S)) && S.fish.some(f => !f.dead) && rnd(S) < (weak ? 0.12 : 0.04)) {
      S.ich = { on: true, cure: 0 };
      const nm = FISH[ichSp(S)].name;
      if (isMain(S)) addLog(S, `${nm}の体に白い点があります（白点病）。`, 'bad'); else addLog(S, ichSp(S) === 'trout' ? `${nm}の体に白い点…白点病です。ニジマスは水温を上げて治せない。水温を10〜16℃で揺らさずに保ち、魚の力で治るのを待つ（2週間ほど）。` : `${nm}の体に白い点…白点病です。水温を28℃前後に上げると治りやすくなります（塩浴は作物が傷むので使えません）。`, 'bad');
    }
  }
  const mkey = yearOf(S) * 12 + dt.m;
  if (!isMain(S) && dt.d === 1 && S.t > 2170 + 24 * 7 && S.lastAllow !== mkey) { // 本編は小遣いなし（2026-12-08）   // 始めた月（4/1開始）は払わず、翌月1日から // 毎月の小遣い（月に1回だけ）：家庭用の段階は趣味なので、本業の給料から月3万円を回す
    S.lastAllow = mkey; const al = ALLOWANCE; S.money += al; ledger(S, 'allow', al); S.stats.allowTotal = (S.stats.allowTotal || 0) + al;
    addLog(S, `${dt.m}月の小遣い ¥${al.toLocaleString()} を趣味の口座に入れました。`, 'good');
  }
  if (dt.d === 1 && S.t > 100 && S.stats.elecMonth > 0.5) {
    addLog(S, `${dt.m - 1 || 12}月の電気代は ¥${Math.round(S.stats.elecMonth).toLocaleString()} でした。`, 'info');
    S.stats.elecMonth = 0;
  }
  S.rep = Math.max(0, S.rep - 0.15);
  yearDay(S);
  bsfTick(S);
  if ((S.fedToday || 0) > 0 && !hasFeeder(S)) S.stats.feedDays = (S.stats.feedDays || 0) + 1; // 自分の手で餌の量を決めた日（扉の条件）
  S.fedYesterday = S.fedToday || 0; S.fedToday = 0;
  breeding(S);
}

// ---- 分離層（沈殿槽）：本編だけ。魚タンクの糞と食べ残しが流れ込んで溜まる。週1の排泥で捨てる ----
// 溜めたままにすると底が嫌気になって腐り、アンモニアと酸素消費が増える（硫化水素はアンモニアと酸欠にまとめて表す）
const SEP_CAP_G = 600;   // 100Lの沈殿槽に溜められる固形物（乾燥重量g）の目安。超えた分は溢れてベッドへ流れる
function sepCap(S) { return SEP_CAP_G * (S.sepN || 1); } // 分離層が何台あるか（並べてつなぐと、ためられる量が台数ぶん）
function sepTick(S, pump, fTb) {
  S.sepO2 = 0;
  if (!isMain(S) || !S.sep) return;
  const P = S.sep;
  if (pump) { // 丸型タンクの中央排水：糞は1時間に15%、食べ残しの粒は8%が分離層へ
    const k = S.pumpPower || 1, N = S.sepN || 1, cp = 1 - Math.pow(0.85, N), cf = 1 - Math.pow(0.92, N), dp = (S.wPoop || 0) * cp * k, df = (S.wFood || 0) * cf * k; /* 2台目からは1台目で沈みきらなかった分を取る */
    S.wPoop -= dp; S.wFood -= df; S.waste = Math.max(0, (S.wFood || 0) + (S.wPoop || 0));
    P.solids += dp + df;
  }
  const fRot = Math.max(0.15, fTb);
  // 溜まりすぎ・放置で嫌気が進む。排泥で戻る
  const fill = P.solids / sepCap(S), days = (S.t - P.lastDrain) / 24;
  const press = Math.max(0, fill - 0.3) * 2 + Math.max(0, days - 7) / 7 * Math.min(1, fill / 0.1); // 放置の効きはヘドロが60g以上あるとき
  P.rot = Math.max(0, Math.min(1, P.rot + (press > 0 ? 0.004 * press * fRot : -0.01)));
  // 分解：好気なら少しずつ無機化。嫌気が進むと一気にアンモニアが出て酸素も食う
  const m = P.solids * (0.003 + 0.012 * P.rot) * fRot;
  P.solids -= m; S.tan += m * 48;
  S.sepO2 = P.solids * P.rot * 0.0015 * 900;
  if (P.solids > sepCap(S)) { const over = P.solids - sepCap(S); P.solids = sepCap(S); S.bedSolids = (S.bedSolids || 0) + over; } // 溢れた分はベッドへ（目詰まりのもと）
  if (P.rot > 0.3 && !P.warned) { P.warned = true; addLog(S, '分離層の底が腐り始めた（黒いヘドロ・泡）。排泥をしないとアンモニアが出て酸素も減る。', 'bad'); }
  if (P.rot < 0.1) P.warned = false;
}
function drainSludge(S) { // 排泥：底のバルブを開けてヘドロを捨てる。水も30Lほど一緒に出る
  if (!isMain(S) || !S.sep) return '分離層がありません。';
  const P = S.sep;
  if (P.solids < 20 && P.rot < 0.1) { P.lastDrain = S.t; return '分離層はまだきれいです（バルブを開けて確かめた）。'; } // 確かめた日も「見た」に数える
  const L = Math.min(30, S.vol * 0.1), keep = S.vol - L;
  clOf(S); for (const k of ['tan', 'no2', 'no3', 'kh', 'fe', 'k', 'cl']) S[k] *= keep / S.vol;
  S.vol = keep;
  const out = P.solids * 0.95; P.solids -= out; if (S.bsf) bsfAdd(S, out * 3); // ヘドロ（湿った重さ）はミズアブの箱へ。ドロドロなので全部入る（多すぎるとあふれる）
  P.rot = 0; P.lastDrain = S.t; P.lastDrainOut = out; P.warned = false;
  S.stats.drains = (S.stats.drains || 0) + 1; S.stats.sludge = (S.stats.sludge || 0) + out;
  addLog(S, `排泥した（ヘドロ約${Math.round(out)}g・水${Math.round(L)}L）。${S.eq.ato ? 'フロートバルブが水を足している。' : '減った水は足し水で。'}`, 'info');
  return null;
}
// ---- アメリカミズアブ（BSF）：本編に最初から付く。分離層のヘドロと野菜くずを食べて幼虫になり、幼虫は魚の餌になる ----
// ゲームでは羽化しない（本物は成虫に卵を産ませる場所が要る）。外が15℃を切ると動かない
// 箱は30Lほどの樹脂コンテナ。底に糞砂（フラス＝幼虫のフンと食べ残しのかす。畑の肥料になる）、その上に入れた餌。
// 食べる量は幼虫の重さに比例：体重1gあたり1日2.5gほど（湿った重さ。若い幼虫は自分の体重の何倍も食べる）。
// 食べた分の15%が幼虫の体、30%が糞砂、残りは水と二酸化炭素になって抜ける。幼虫は暖かいと体重の2%を毎日使う（餌が無いとやせる）
// 食べきれない餌は腐ってかさが減る（1日3%）
// 中身（餌＋糞砂）が箱の縁 BSF_CAP を越えると、越えた分はあふれて外へこぼれる
const BSF_KEEP = 100; // 集めるとき、これだけは種として箱に残す（全部取ると増えなくなる）。S.bsf.keep で 300g・500g にもできる
const BSF_KEEPS = [100, 300, 500]; // 残す量の選択肢。多く残すほど食べる口が多い（餌がたまりにくい）が、1回に集められる量は減る
const BSF_EAT = 2.5, BSF_CAP = 8000, BSF_FRASS_SIFT = 2000, BSF_FRASS_BED = 400, BSF_FRASS_YEN = 100; // 食べる量 g/幼虫g/日・箱の縁(g)・糞砂を取り出す目安・敷き床として残す糞砂・肥料として売る値段（円/kg）
function bsfFix(B) { // 古いセーブ：糞砂・入る量の平均が無ければ作る
  if (B.frass == null) B.frass = Math.min(BSF_FRASS_SIFT, BSF_FRASS_BED + Math.max(0, B.food || 0) * 0.1);
  if (B.inAvg == null) B.inAvg = 0; if (B.fAfter == null) B.fAfter = B.food || 0;
  return B;
}
function bsfKeep(S) { return S.bsf && S.bsf.keep > 0 ? S.bsf.keep : BSF_KEEP; } // 種として残す量（g）
function bsfCap(S) { // 今の幼虫が1日に食べられる量（g）
  const B = S.bsf; return B ? BSF_EAT * (B.act || 0) * Math.max(10, B.larvae || 0) : 0;
}
function bsfAdd(S, g, scraps) { // 餌を入れる。野菜くずは、4日で食べきれるくらいまでにして、残りは外の堆肥へ
  const B = bsfFix(S.bsf);
  if (scraps) { const room = Math.max(0, Math.max(600, bsfCap(S) * 4 + 300) - B.food), put = Math.min(g, room); S.stats.scrapOut = (S.stats.scrapOut || 0) + (g - put); g = put; }
  B.food += g; return g;
}
function bsfTick(S) { // 毎日1回
  if (!S.bsf) return;
  const B = bsfFix(S.bsf), T = typeof outdoorT === 'function' ? outdoorT(S) : roomT(S), act = T < 15 ? 0 : Math.min(1, (T - 15) / 12);
  const inp = Math.max(0, (B.food || 0) - B.fAfter); B.inAvg = B.inAvg * 0.9 + Math.min(1500, inp) * 0.1; // この1日に入った量（10日の平均）
  B.act = act;
  const eat = Math.min(B.food * 0.6, BSF_EAT * act * Math.max(10, B.larvae || 0)); // 幼虫の口の数で決まる。山の奥までは一度に届かない
  const rot = (B.food - eat) * (act > 0 ? 0.03 : 0.01); // 食べ残しは腐ってかさが減る（寒いとゆっくり）
  const keepUp = (B.larvae || 0) * 0.02 * act; // 生きているだけで使う分（暖かいほど）。多く残すと、食べた割に育ちが鈍る
  B.food -= eat + rot; B.larvae = Math.max(Math.min(B.larvae || 0, 30), (B.larvae || 0) + eat * 0.15 - keepUp); B.frass += eat * 0.3 + rot * 0.4;
  const over = B.food + B.frass - BSF_CAP; // 箱の縁を越えた分はあふれる
  if (over > 0) { const sp = Math.min(B.food, over); B.food -= sp; B.spill = (B.spill || 0) + sp; B.spillT = S.t;
    if (!B.spillLog || S.t - B.spillLog > 24 * 5) { B.spillLog = S.t; addLog(S, `ミズアブの箱があふれた（入りきらない餌 約${Math.round(sp / 100) / 10}kg が縁からこぼれた）。幼虫が食べきれる量より多く入っている。`, 'warn'); } }
  B.fAfter = B.food;
}
function bsfFrassReady(S) { return !!S.bsf && bsfFix(S.bsf).frass >= BSF_FRASS_SIFT; } // 糞砂が箱の4分の1ほどの厚みになった
function bsfSift(S) { // 糞砂をふるって取り出し（敷き床の分は残す）、袋に詰めて肥料として売る。取り出した量(g)を返す
  const B = S.bsf && bsfFix(S.bsf); if (!B || B.frass <= BSF_FRASS_BED + 50) return 0;
  const out = B.frass - BSF_FRASS_BED, yen = Math.round(out / 1000 * BSF_FRASS_YEN);
  B.frass = BSF_FRASS_BED; B.siftT = S.t; S.stats.frass = (S.stats.frass || 0) + out;
  if (yen > 0) { S.money += yen; S.stats.earned += yen; ledger(S, 'other', yen); }
  addLog(S, `ミズアブの箱の糞砂 ${(out / 1000).toFixed(1)}kg をふるって取り出した（幼虫はふるいで箱へ戻した）。肥料として ¥${yen.toLocaleString()} で売れた。`, 'good');
  return out;
}
function bsfReady(S) { return !!S.bsf && S.bsf.larvae >= bsfKeep(S) + 30; }
function bsfCollect(S) { // 幼虫を集めて餌の在庫へ（乾燥換算で3分の1）
  if (!S.bsf) return 'ミズアブの箱がありません。';
  const B = bsfFix(S.bsf), keep = bsfKeep(S);
  if (!bsfReady(S)) return `幼虫はまだ少ない（${keep}gは種として残すので、${keep + 30}gから集められる）。`;
  const g = B.larvae - keep; B.larvae = keep; const dry = g * 0.35;
  S.inv.feed += dry; S.stats.bsfFeed = (S.stats.bsfFeed || 0) + dry;
  addLog(S, `ミズアブの幼虫 ${Math.round(g)}g を集めた（餌 ${Math.round(dry)}g ぶん。${keep}gは種として箱に残した）。`, 'good');
  return null;
}
// ---- 本編の開始：屋外1トンタンク・分離層・サンプ。12年の時計はここから ----
const MAIN_KIT = { tank: 60000, sep: 30000, sump: 45000, bed: { media: 90000, nft: 50000, dwc: 45000 }, pump: 12000, blower: 21800, heater: 16000, pipes: 30000, base: 100000, meters: 25000, feeder: 15000, bsf: 8000, backup: 10000, house: 500000, chips: 40000 }; // house：ベッド6台が入る10坪ハウス（2026-12-13 door.js から移す） // chips: 青いドラム缶200L＋バイオチップ100L（タンク1台に1本）
const MAIN_FISH = { tilapia: { n: 30, price: 300, w0: 3, heat: 26 }, trout: { n: 30, price: 250, w0: 30, heat: 4 }, catfish: { n: 30, price: 200, w0: 4, heat: 20 } };
const MAIN_FUND = 3000000; // ポケットマネー300万円（2026-12-10 ステージ制）。借り入れなし
 // はじめから IBC2台・ベッド6台（10坪ハウスなら約40万円、軒下なら約90万円が手元に残る）
// 序章→本編の扉。3つそろったら開く
const DOOR_FEED_DAYS = 14;
function doorConds(S) {
  return [
    { id: 'cycle', t: '立ち上げを越えた', why: '亜硝酸の山を越えて菌が育った', ok: !!S.milestones.cycle },
    { id: 'first', t: '収穫を1回した', why: '野菜が売れるところまで回した', ok: S.stats.harvested >= 1 },
    { id: 'feed', t: `餌の量を自分で決めた日が${DOOR_FEED_DAYS}日`, why: `手で餌をやった日 ${Math.min(DOOR_FEED_DAYS, S.stats.feedDays || 0)}/${DOOR_FEED_DAYS}`, ok: (S.stats.feedDays || 0) >= DOOR_FEED_DAYS },
  ];
}
function doorReady(S) { return !isMain(S) && doorConds(S).every(c => c.ok); }
function mainKitCost(S, o) {
  const NT = o.tanks || 1, NB = o.beds || 1;
  let c = MAIN_KIT.tank * NT + MAIN_KIT.sep * (o.seps || (NT > 1 ? 1.5 : 1)) + MAIN_KIT.sump + MAIN_KIT.bed[o.bed] * NB + MAIN_KIT.pump + MAIN_KIT.chips * (o.drums || NT) + MAIN_KIT.heater + MAIN_KIT.pipes + MAIN_KIT.base + MAIN_KIT.meters + MAIN_KIT.feeder + MAIN_KIT.bsf + MAIN_KIT.backup;
  if (S.airModel !== 'lp40') c += MAIN_KIT.blower;
  if (o.house) c += MAIN_KIT.house;
  const F = MAIN_FISH[o.fish] || MAIN_FISH.tilapia; c += (o.n || F.n) * F.price + 6000;
  c += 9800; // 顕微鏡（初めの設備に入れる）
  return c;
}
// 菌の住める数（1日に片づけられるアンモニアのmg。1Lの培地≒10）。本編はベッド＋バイオチップ槽（青いドラム缶）
// ベッド：メディアは粒が住みか（720L/台）、NFT・DWCは管や根の面だけ（1割）。チップ槽：チップ100L/本≒表面50m²≒1日20gを片づける。エアで転がらないと働きが3割に落ちる
function bioCap(S, live) {
  if (!isMain(S)) return S.bedL * 10;
  const bed = S.bedL * 10 * ((S.bedType || 'media') === 'media' ? 1 : 0.1), chips = (S.chipL ?? 100 * (S.tanks || 1)) * 200; // 古いセーブにはチップ槽が無いので、タンク1台に1本あったことにする
  return bed + chips * (live && !airRunning(S) ? 0.3 : 1);
}
function startMain(S, o) {
  o = Object.assign({ bed: 'media', fish: 'tilapia', house: false, keepFish: true, climate: 'temperate' }, o || {});
  if (isMain(S)) return 'もう本編です。';
  const t = S.t;
  S.stage = 'main'; S.mainT0 = t; S.t0 = t; S.years = []; S.yr = null; S.goalDone = false; // 12年の時計を本編から
  S.money += MAIN_FUND; ledger(S, 'fund', MAIN_FUND); S.stats.fund = (S.stats.fund || 0) + MAIN_FUND;
  const F = MAIN_FISH[o.fish] || MAIN_FISH.tilapia;
  let cost = mainKitCost(S, o) - (o.n || F.n) * F.price - 6000;
  S.money -= cost; ledger(S, 'equip', -cost);
  // 水まわり：魚タンク1トン×台数（常に満水）＋サンプ1トン1個・ポンプ1台。ベッドはそれぞれサイフォンで抜けて、1本の戻り管でサンプへ。停電でベッドの水が全部落ちてもあふれない大きさ。濃度は全体で持つ
  const oldVol = S.vol;
  const NT = o.tanks || 1, NB = o.beds || 1; S.tanks = NT; // 段階：①IBC1台・ベッド1台 ②ベッド2台 ③IBC2台・ベッド6台
  S.tankL = 1000 * NT; S.sump = { cap: 1000 }; S.cap = S.tankL + S.sump.cap; S.tank = 'out500';
  S.sep = { solids: 0, rot: 0, lastDrain: t, warned: false };
  const add = S.cap - oldVol; S.ca = caOf(S) + add * 12; S.cl = clOf(S) + add * 15; S.vol = S.cap; S.kh += add * 2.5; S.k += add * 1.5; S.no3 += add / N_TO_NO3; S.fe += add * 0.05; S.T = 15 + (S.T - 15) * oldVol / S.cap;
  S.aob *= 1.0; S.nob *= 1.0; // 菌はベッドごと持ち越す（ハイドロトンを移す）。水量が増えるぶん濃度は薄まる
  // ベッド 2m²
  S.bedLed = Array(NB).fill(false); S.eq.led = false; S.bedCirc = Array(NB).fill(false);
  S.bedType = o.bed; S.chipL = 100 * (o.drums || NT); S.drumN = o.drums || NT; S.sepN = o.seps || 1; S.bedL = 720 * NB; S.bedExp = 0; S.slots = NB; S.plants = Array(NB).fill(null); // ベッド1台（2.4m²×深さ0.3m＝培地720L）＝1単位。練習の株は持ち越さない
  // 機材
  Object.assign(S.eq, { pump: true, air: true, heater: F.heat > 0, thermo: false, thermod: true, ato: true, net: false, siphon: false, pondfeeder: false, feeder: false, /* 2026-12-16 自動給餌器はなくした。餌はロボが撒く */ wormbin: false, phctl: false, helper: false, robot: false, cover: false });
  S.airModel = 'lp40'; S.airStones = 3; S.airPower = 1; S.heaterSet = F.heat || 18; S.pumpOk = true;
  S.channel = 'market'; S.channels.market = true; S.bsf = { food: 0, larvae: 50, act: 0, frass: BSF_FRASS_BED, inAvg: 0, fAfter: 0 }; S.feederStock = 0; // 幼虫50gを入れて始める
  S.outdoor = true; S.house = !!o.house; S.ac = null; S.climate = CLIMATE[o.climate] ? o.climate : 'temperate';
  // 魚
  { const gone = S.fish.filter(f => !f.dead && (!o.keepFish || !isFood(f))).length; S.fish = o.keepFish ? S.fish.filter(f => isFood(f)) : []; if (gone) addLog(S, '金魚と小さな魚はご近所に譲った。', 'info'); }
  S.fish = S.fish.filter(f => !f.dead);
  const n = o.n || F.n, price = F.price;
  for (let i = 0; i < n; i++) S.fish.push(mkFish(F.w0 * (0.8 + 0.4 * rnd(S)), o.fish));
  S.feederG = Math.round(n * F.w0 * 0.04 / 2 * 10) / 10; // 1回の量（1日2回）。最初は体重の4%
  S.money -= n * price; ledger(S, 'life', -n * price);
  S.inv.feed += 10000; S.money -= 6000; S.mainFish = o.fish; ledger(S, 'supply', -6000); // 餌10kg袋
  S.inv.dechlor += 50;
  addLog(S, `庭にIBC1トン${NT > 1 ? '×' + NT : ''}の魚タンク・分離層・サンプ・${{ media: 'メディアベッド', nft: 'NFT', dwc: 'DWC' }[o.bed]}${NB}台（${(NB * 2.4).toFixed(1)}m²）を据えた${o.house ? '（パイプハウス10坪の中）' : '（軒下）'}。手持ち ¥${MAIN_FUND.toLocaleString()} のうち ¥${(cost + n * price + 6000).toLocaleString()} を使った。`, 'good');
  addLog(S, '分離層には糞と食べ残しが溜まる。週に1回は底のバルブを開けて排泥する。放っておくと腐る。', 'warn');
  return null;
}

// ---- プレイヤーの操作 ----
// 沈む餌：浮かずに底へ。食べ残しはその時間のうちに底の食べ残しになる（浮いた餌の合図が出ない）
function feed(S, g, auto) {
  if (S.inv.feed < g) { if (!auto) return '餌が足りません。ショップで買えます。'; return; }
  addFood(S, g, takeFeed(S, g)); S.fedToday = (S.fedToday || 0) + g;
  return null;
}
const STRIP_STEPS = { no3: [0, 5, 10, 25, 50, 100, 250, 500], no2: [0, 0.5, 1, 3, 5, 10], ph: [6.4, 6.8, 7.2, 7.6, 8.0, 8.4], kh: [0, 3, 6, 10, 15, 20] };
const NH4_STEPS = [0, 0.25, 0.5, 1, 3, 5];
function nearest(arr, v) { return arr.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a); }
function testStrip(S) {
  if (S.inv.strip <= 0) return '試験紙がありません。';
  S.inv.strip--;
  S.test = { t: S.t, no3: nearest(STRIP_STEPS.no3, C.no3(S) * N_TO_NO3), no2: nearest(STRIP_STEPS.no2, C.no2(S) * N_TO_NO2),
    ph: nearest(STRIP_STEPS.ph, pH(S)), kh: nearest(STRIP_STEPS.kh, C.kh(S)) };
  (S.testLog || (S.testLog = [])).push(Object.assign({}, S.test)); if (S.testLog.length > 80) S.testLog.shift();
  return null;
}
function testNH3(S) {
  if (S.inv.nh3test <= 0) return 'アンモニア試薬がありません。';
  S.inv.nh3test--;
  S.nh3Test = { t: S.t, v: nearest(NH4_STEPS, C.tan(S) * N_TO_NH4) };
  (S.nh3Log || (S.nh3Log = [])).push({ t: S.t, v: S.nh3Test.v }); if (S.nh3Log.length > 80) S.nh3Log.shift();
  return null;
}
const FE_STEPS = [0, 0.05, 0.1, 0.25, 0.5, 1, 1.5, 2];
function testFe(S) {
  if (!(S.inv.fetest > 0)) return '鉄テストがありません。';
  S.inv.fetest--;
  S.feTest = { t: S.t, v: nearest(FE_STEPS, C.fe(S)) };
  return null;
}
function tapWater(S, L) {
  const chlorine = S.inv.dechlor <= 0;
  if (!chlorine) S.inv.dechlor--;
  S.vol += L; S.kh += L * 2.5; S.k += L * 1.5; S.no3 += L * 1 / N_TO_NO3; S.fe += L * 0.05; S.ca = caOf(S) + L * 12; S.cl = clOf(S) + L * 15; // 水道水のカルシウム 約12mg/L // 水道水にもわずかに鉄（0.05mg/L）
  S.T += (15 - S.T) * L / S.vol * 0.6;
  if (chlorine) {
    S.aob *= 0.8; S.nob *= 0.8;
    S.fish.forEach(f => { if (!f.dead) { const d = 6 * L / S.vol * 4; f.hp -= d; f.cause = f.cause || {}; f.cause.cl = (f.cause.cl || 0) + d; } }); // 原因に残す（前は「少しずつ弱っていた」になっていた）
    return 'カルキ抜きが無いまま水道水を入れたので、魚とバクテリアが傷みました。';
  }
  return null;
}
function topOff(S) {
  const L = S.cap - S.vol;
  if (L < 0.3) return '水位は十分です。';
  return tapWater(S, L) || null;
}
function waterChange(S) {
  const L = S.vol * 0.25;
  S.ca = caOf(S); clOf(S); for (const k of ['tan', 'no2', 'no3', 'kh', 'fe', 'k', 'ca', 'cl']) S[k] *= 0.75;
  S.rust = (S.rust || 0) * 0.6;
  S.cloud = (S.cloud || 0) * 0.7; S.green = (S.green || 0) * 0.75;
  S.food *= 0.5; S.waste = (S.waste || 0) * 0.5; S.wFood = (S.wFood || 0) * 0.5; S.wPoop = (S.wPoop || 0) * 0.5; S.vol -= L;
  if (S.test) S.test.wc = S.t; if (S.nh3Test) S.nh3Test.wc = S.t; // 前の測定は「水換え前」の値になる。測り直すまで画面の数字は変わらない
  const v0 = S.vol, d0 = S.DO;
  const r = tapWater(S, S.cap - S.vol);
  if (S.vol > v0) S.DO = (d0 * v0 + doSat(S.T) * (S.vol - v0)) / S.vol; // 新しい水は酸素をたっぷり含んでいる。足した割合のぶんだけ上がる（エアが無ければまた下がる）
  return r || null;
}
function dosePotash(S) { // 炭酸カリウム 1g ≒ 40Lで KH+1、カリウム+565mg
  const g = potashG(S); if (S.inv.k2co3 < g) return '炭酸カリウムがありません。';
  S.inv.k2co3 -= g; S.kh += 40 * g; S.k += 565 * g; // 1gでKH 40°dH·L（40Lなら+1）。本編は1回30g
  return null;
}
// 塩化物（2026-12-16）：水道水に約15mg/L。えらで亜硝酸と同じ入口を取り合うので、塩化物：亜硝酸の窒素が16：1を超えると亜硝酸の害はほぼ消える（10：1でだいぶ防げる）。蒸発で濃くなり、水換えで薄まる。多すぎると野菜の根が傷む
function clOf(S) { return S.cl != null ? S.cl : (S.cl = S.vol * 15); }
function no2Fish(S) { const n = C.no2(S); if (n <= 0) return 0; return n * N_TO_NO2 * Math.max(0.05, 1 - C.cl(S) / n / 16); } // 魚に効く亜硝酸（NO2⁻ mg/L）
function doseSalt(S, g) { if ((S.inv.salt || 0) < g) return '塩がありません。'; S.inv.salt -= g; S.cl = clOf(S) + 607 * g; return null; } // 食塩1gに塩化物607mg
function caOf(S) { return S.ca != null ? S.ca : (S.ca = S.vol * 12); } // カルシウム(mg)。最初は水道水ぶん
function limeG(S) { return isMain(S) ? Math.max(15, Math.round((S.cap || 1000) / 1000 * 3) * 5) : 0.5; } // 本編は水の量に合わせる（1000Lで15g）
function doseLime(S) { // 消石灰（水酸化カルシウム）1g ≒ KH 76°dH·L、カルシウム540mg。効きが強いので少しずつ
  const g = limeG(S); if ((S.inv.lime || 0) < g) return '消石灰がありません。';
  S.inv.lime -= g; S.kh += 76 * g; S.ca = caOf(S) + 540 * g; return null;
}
function potashG(S) { return isMain(S) ? Math.max(30, Math.round((S.cap || 1000) / 1000 * 6) * 5) : 1; } // 1回の量：本編は水が多いのでひとすくい
function ironG(S) { return isMain(S) ? 5 : 0.4; }
function doseIron(S) { // 鉄キレート（Fe-DTPA 11%）0.4g ≒ 44mg Fe
  const g = ironG(S); if (S.inv.fe < g) return '鉄キレートがありません。';
  S.inv.fe -= g; S.fe += 110 * g;
  return null;
}
function doseStarter(S) {
  if (S.inv.starter <= 0) return '硝化菌スターターがありません。';
  S.inv.starter--; S.aob += 25; S.nob += 20;
  return null;
}
function pickPests(S) {
  if (S.pickCd > 0) return `まだ手が空きません（あと${S.pickCd}時間）。`;
  let n = 0;
  S.plants.forEach(p => { if (p && p.pest > 0) { p.pest *= 0.35; if (p.pest < 0.015) p.pest = 0; n++; } });
  S.pickCd = 6;
  return n ? null : 'アブラムシは見当たりません。';
}
function pollinate(S) { S.pollen = 48; return null; }
function removeCorpses(S) {
  const n = S.fish.filter(f => f.dead).length;
  if (!n) return '死骸はありません。';
  S.fish = S.fish.filter(f => !f.dead); S.corpses = 0;
  return null;
}
// 売ったときに入る金額の見込み（g を渡すと、その大きさになったときの見込み）
function harvest(S, i) {
  const p = S.plants[i]; if (!p) return;
  const P = PLANT[p.sp];
  if (S.eq.wormbin) S.wormFood = (S.wormFood || 0) + (P.type === 'fruit' ? 10 : 35); // 外葉や根はコンポストへ
  const pn = p.n || 1;
  if (S.bsf) bsfAdd(S, (P.type === 'fruit' ? 10 : 60) * (pn > 1 ? pn * 0.5 : 1), true); // 外葉や根はミズアブの箱へ（入りきらない分は外の堆肥へ）
  if (P.type === 'head' || P.type === 'cut') {
    if (p.g < (P.type === 'cut' ? 0.9 : 0.6)) return 'まだ小さすぎます。';
    const size = Math.min(1.15, p.g);
    const yen = Math.round(P.price * priceMul(S, p.sp) * size * (0.4 + 0.6 * p.q / 100)) * pn;
    sell(S, yen, p.q);
    S.stats.harvested += pn; S.stats[p.sp] = (S.stats[p.sp] || 0) + pn;
    if (P.type === 'cut') { const q0 = Math.round(p.q); p.g = P.regrow; p.q = Math.min(100, p.q + 10); addLog(S, `${P.short}を摘んで ¥${yen} で売りました（品質${q0}）。また伸びてきます。`, 'good'); p.qc = {}; p.over = false; } // 新しい葉は新しい理由で
    else { addLog(S, `${P.short}を収穫して ¥${yen} で売りました（品質${Math.round(p.q)}）。`, 'good'); S.plants[i] = null; }
  } else {
    if (p.ripe <= 0) return '熟した実がありません。';
    const yen = Math.round(p.ripe * P.price * priceMul(S, p.sp) * (0.4 + 0.6 * p.q / 100)) * pn;
    sell(S, yen, p.q);
    S.stats.harvested += p.ripe * pn; S.stats.tomato = (S.stats.tomato || 0) + p.ripe * pn;
    addLog(S, `${P.short}を${p.ripe * pn}個収穫して ¥${yen} で売りました。`, 'good');
    p.ripe = 0; p.ripeAge = 0;
  }
  return null;
}
function uproot(S, i) { const p = S.plants[i]; if (p && S.eq.wormbin) S.wormFood = (S.wormFood || 0) + 40 + 160 * Math.min(1.2, p.g); S.plants[i] = null; }
function plant(S, i, sp) {
  const P = PLANT[sp];
  const n = plantNOf(S, sp), cost = P.seed * n;
  if (S.money < cost) return 'お金が足りません。';
  S.money -= cost; ledger(S, 'seed', -cost);
  S.plants[i] = mkPlant(sp); if (n > 1) S.plants[i].n = n;
  if (rnd(S) < 0.07) { S.plants[i].pest = 0.03; S.plants[i].carried = true; addLog(S, `買ってきた${P.short}の苗にアブラムシが付いていました。植える前によく見るのが基本です。`, 'warn'); } // 持ち込み（園芸店の苗はたまに付いている）
  return null;
}
// ---- 自動化（アルバイトとロボット） ----
function autoHarvest(S, who) {
  let n = 0; S.lastJob = { h: 0, p: 0, bug: 0, yen: 0 };
  const m0 = S.money;
  for (let i = 0; i < S.plants.length; i++) {
    const p = S.plants[i];
    if (p && PLANT[p.sp].type !== 'fruit' && p.g >= (PLANT[p.sp].type === 'cut' ? 1.1 : 1)) { harvest(S, i); n++; S.lastJob.h++; }
    else if (p && p.ripe > 0) { harvest(S, i); n++; S.lastJob.h++; }
    const crop = S.autoCrop || 'lettuce';
    if (!S.plants[i] && S.money >= PLANT[crop].seed) { plant(S, i, crop); n++; S.lastJob.p++; }
  }
  S.lastJob.yen = S.money - m0;
  return n;
}
function automation(S, h) {
  const robot = S.eq.robot && S.robotOn !== false && !S.outage;
  S.robotBusy = 0;
  if (robot) {
    const alive = S.fish.filter(f => !f.dead);
    if (h === 8 || h === 17) { // 餌：あなたが決めた「1回の量」どおり（ロボットも量は判断しない）
      const g = S.feederG;
      if (g > 0.02 && !hasFeeder(S)) { feed(S, Math.round(g * 100) / 100, true); S.robotBusy = 1; }
    }
    if (h === 9) {
      if (S.fish.some(f => f.dead)) removeCorpses(S);
      if (S.plants.some(p => p && p.pest > 0)) { S.pickCd = 0; pickPests(S); }
      if (S.vol < S.cap * 0.9) topOff(S);
      if (S.inv.strip > 0 && (!S.test || S.t - S.test.t >= 72)) testStrip(S);
      if (hasFeeder(S) && (S.feederStock || 0) < feederCap(S) * 0.5) refillFeeder(S, true);
      let k = 0; while (C.kh(S) < 3 && S.inv.k2co3 >= 1 && k++ < 5) dosePotash(S);
      if (C.fe(S) < 0.6 && S.inv.fe >= 0.4) doseIron(S);
      S.robotBusy = 2;
    }
  }
  if (h === 10 && (robot || helperWorksToday(S))) {
    let n = autoHarvest(S);
    if (!robot && S.plants.some(p => p && p.pest > 0.05)) { S.pickCd = 0; pickPests(S); n++; S.lastJob.bug = 1; } // バイトも見回りでアブラムシを取る
    if (!robot) {
      const j = S.lastJob, parts = [];
      if (j.h) parts.push(`収穫${j.h}`); if (j.p) parts.push(`植え付け${j.p}`); if (j.bug) parts.push('アブラムシ取り');
      const hrs = Math.max(1, Math.ceil(((j.h || 0) * 6 + (j.p || 0) * 5 + (j.bug ? 15 : 0) + 10) / 60)); S.lastJob.hrs = hrs;
      addLog(S, `アルバイトの${S.helperName || 'さとう'}さんが来ました：${parts.length ? parts.join('・') : '見回りだけ'}（${hrs}時間・¥${(WAGE * hrs).toLocaleString()}）`, 'info');
      S.helperLast = S.t;
    }
    if (!S.eq.robot || S.robotOn === false) { if (hasFeeder(S) && (S.feederStock || 0) < feederCap(S) * 0.5) { refillFeeder(S, true); } }
    if (!robot) payWage(S, S.lastJob.hrs || 1); // 時給なので、やることが無くても来た時間ぶん払う（成功報酬ではない）
    if (n) S.robotBusy = 3;
  }
}
const CHANNELS = {
  neighbor: { name: 'ご近所・知人', mul: 1, fee: 0, desc: '気軽に売れる。安い。' },
  market: { name: '農産物直売所', mul: 1.8, fee: 0.15, cost: 3000, desc: '登録料¥3,000・手数料15%。' },
  restaurant: { name: '地元レストラン', mul: 3.2, fee: 0, cost: 0, needRep: 60, desc: '評判60以上・品質80以上だけ買ってくれる。' },
};
function priceMul(S, sp) {
  const ch = CHANNELS[S.channel];
  if (isMain(S)) return (1 - ch.fee) * (1 + S.rep / 400); // 本編：直売所の値段（レタス1株170円が基本。2026-12 相場に合わせた）から手数料15%。評判は最大で＋25%
  return ch.mul * (1 - ch.fee) * (1 + S.rep / 100);
}
function sell(S, yen, q) {
  if (S.channel === 'restaurant' && q < 80) { yen = Math.round(yen / 3.2 * 1.8 * 0.85); }
  S.money += yen; S.stats.earned += yen; ledger(S, 'veg', yen);
  S.rep = Math.min(100, S.rep + (q >= 85 ? 1.2 : q >= 65 ? 0.4 : -1.5));
}
function bigFish(S) { return S.fish.filter(f => !f.dead && f.w >= fishSp(f).sellMinW && !(f.brood > 0)); }
// 1匹の引き取り価格：出荷サイズなら正規の値段、小さい魚は安く、稚魚は稚魚の値段
function fishPrice(f) {
  const sp = fishSp(f);
  if (f.w >= sp.sellMinW) return sp.sell(f.w);
  if (f.w < 2) return sp.fryPrice;
  return isFood(f) ? Math.max(sp.fryPrice || 20, Math.round(f.w * 0.6)) : Math.max(20, Math.round(20 + f.w * 1.5));
}
function sellFishById(S, id) {
  const f = S.fish.find(x => x.id === id && !x.dead);
  if (!f) return 'その魚はいません。';
  if (f.brood > 0) return '卵をくわえているメスは売れません。';
  const yen = fishPrice(f), sp = fishSp(f);
  S.fish = S.fish.filter(x => x !== f);
  S.money += yen; S.stats.earned += yen; S.stats.fishSold++; ledger(S, 'fish', yen);
  if (isFood(f) && f.w >= sp.sellMinW) S.stats.tilapiaSold = (S.stats.tilapiaSold || 0) + 1;
  addLog(S, `${sp.name}（${f.w.toFixed(0)}g・${fishLen(f).toFixed(0)}cm）を ¥${yen.toLocaleString()} で売りました。`, 'good');
  return null;
}
function sellBigFish(S) {
  const big = bigFish(S);
  if (!big.length) return '売れる大きさの魚がいません（金魚40g・ティラピア250g以上）。';
  let yen = 0; const cnt = {};
  for (const f of big) { yen += fishSp(f).sell(f.w); cnt[fishSp(f).name] = (cnt[fishSp(f).name] || 0) + 1; }
  S.fish = S.fish.filter(f => !big.includes(f));
  S.money += yen; S.stats.earned += yen; S.stats.fishSold += big.length; ledger(S, 'fish', yen);
  if (big.some(isFood)) S.stats.tilapiaSold = (S.stats.tilapiaSold || 0) + big.filter(isFood).length;
  addLog(S, `大きくなった魚（${Object.entries(cnt).map(([k, v]) => k + v + '匹').join('・')}）を ¥${yen.toLocaleString()} で売りました。`, 'good');
  return null;
}

// ---- ショップ（価格は2026年時点の参考実勢。変動します） ----
const SHOP = [
  { id: 'air', cat: '機材', name: '小型エアポンプ 1.5L', what: 'エアポンプ（約1.5L/分・3.5W）', price: 2480, air: 'sspp3', note: '40〜60L向け（90cmには小さい）。酸素が増え、二酸化炭素が抜けてpHが少し上がる。' },
  { id: 'airstone', cat: '機材', name: 'エアストーン（分岐・チューブ付き）', what: 'エアストーンを1個追加（最大3個）', price: 480, stone: 1, note: '同じポンプの空気を分けて複数の場所から出す。泡が細かく散って酸素の効きが少し上がり、水槽の隅まで水が回る。' },
  { id: 'air7', cat: '機材', name: 'エアポンプ 3.5L', what: 'エアポンプ（約3.5L/分・6W）', price: 3980, air: 'sspp7', note: '60〜150L向け。最初から付いている。' },
  { id: 'lp40', cat: '機材', name: 'ブロワー 40L（大型エアポンプ）', what: '大型エアポンプ（約40L/分・32W）', price: 21800, air: 'lp40', note: '120cm水槽〜池・屋外タンク向け。音と電気は大きめ。買うと今のエアポンプと入れ替え。' },
  { id: 'heater', cat: '機材', name: '温度可変ヒーター 80W', what: '温度可変ヒーター（80W）', price: 3300, eq: 'heater', note: '設定温度を下回ると自動で温める。冬と白点病治療に。' },
  { id: 'circ', cat: '機材', name: '小型サーキュレーター（低騒音）', what: '葉に風を当てる扇風機（約18W・弱運転）', price: 3990, eq: 'circ', note: '植物工場では当たり前の装備。葉のまわりの空気を入れ替えて光合成と蒸散を助け、茎を丈夫にし、チップバーンや病気を減らす。アブラムシも付きにくい。蒸発は少し増える。' },
  { id: 'fan', cat: '機材', name: '水槽用冷却ファン', what: '水槽用冷却ファン（3W）', price: 2200, eq: 'fan', note: '設定温度を超えると気化熱で冷やす。蒸発が増える。' },
  { id: 'wormbin', cat: '機材', name: 'ミミズコンポスト（多段式トレー）', what: '野菜くずを堆肥に（シマミミズ付き）', price: 6980, eq: 'wormbin', note: '収穫の外葉・抜いた株・台所の野菜くずを入れると、ミミズが食べて堆肥になる。堆肥をベッドにまくとカリウム・鉄・微量要素が補えて、鉄キレートを買う量が減る。室温が低いと遅い。' },
  { id: 'siphon', cat: '機材', name: '底床掃除ホース', what: '底床掃除ホース（フン取り）', price: 1280, eq: 'siphon', note: '砂利の中のフンを水ごと吸い出す。普通の水槽の定番の手入れ。アクアポニックスでもベッドに運ばれない粗いフンは溜まるので、ときどき吸う。' },
  { id: 'timer', cat: '機材', name: '24時間ダイヤル式コンセントタイマー', what: 'コンセントタイマー', price: 1480, eq: 'timer', note: 'LEDの点灯を「何時から何時まで」にできる。無いと入／切だけで、入は24時間つけっぱなし（電気代が倍、実の成る作物は暗い時間が無いと弱る）。' },
  { id: 'led', cat: '機材', name: 'LED植物育成ライト 100W（ベッド1台用）', what: 'LED植物育成ライト（100W）', price: 12800, eq: 'led', note: 'タイマーが無ければ入／切のみ（入は24時間）。冬でもレタスが育つ。電気代は月¥1,300ほど。' },
  { id: 'shell', cat: '消耗品', name: 'カキ殻（ネット入り・1kg）', what: '入れっぱなしでpHを支える', price: 800, shell: 1000, note: 'pHが7を切ると少しずつ溶けてKHを補う。7以上には上げにくい。カルシウムも補える。数年もつ。水40Lに1袋が目安（置ける数は水槽の大きさまで）。' },
  { id: 'phctl', cat: '機材', name: 'pHコントローラー＋定量ポンプ', what: 'pHを自動で保つ', price: 34800, eq: 'phctl', note: 'pHを常に測り、設定値を切ると炭酸カリウムを自動で少しずつ入れる（在庫を使う）。pH計の代わりにもなる。3W。' },
  { id: 'phmeter', cat: '機材', name: 'ポケット型 pHチェッカー', what: 'デジタルpH計', price: 6900, eq: 'phmeter', note: 'pHをいつでも0.1刻みで表示。' },
  { id: 'dometer', cat: '機材', name: '溶存酸素計（センサー入れっぱなし）', what: '水の酸素をいつでも表示', price: 32000, eq: 'dometer', note: '夜中の酸素の落ち込みに気づける。魚には5mg/L以上が目安。' },
  { id: 'thermo', cat: '機材', name: 'ガラス棒水温計（吸盤付き）', what: 'ガラス棒の水温計', price: 380, eq: 'thermo', note: '水槽の中に付ける。赤い液柱の高さを目で読む（0.5℃刻みくらい）。' },
  { id: 'thermod', cat: '機材', name: 'デジタル水温計（センサー式）', what: 'デジタル水温計', price: 1280, eq: 'thermod', note: '外に表示器、水の中にセンサー。0.1℃まで数字で出る。電池式。' },
  { id: 'scope', cat: '機材', name: '学習用 生物顕微鏡（40〜400倍・LED付き）', what: '顕微鏡', price: 9800, eq: 'scope', note: '右の付箋に「顕微鏡」が増える。培地の粒を取ってのぞくと、ぬめり（バイオフィルム）の中の硝化菌が見える（想像図）。' },
  { id: 'feeder', cat: '機材', name: '自動給餌器（ドラム式）', what: '自動給餌器（ドラム約100mL）', price: 5980, eq: 'feeder', note: '毎日8時と17時に与える。1回2gまで。ドラムに約40g入り、空になったら補充が要る。' },
  { id: 'pondfeeder', cat: '機材', name: '池用 自動給餌器（大容量）', what: '大型の自動給餌器（約3kg）', price: 12800, eq: 'pondfeeder', note: '池や大きな水槽向け。1回30gまで、約3kg入る。価格は輸入品の参考。' },
  { id: 'ato', cat: '機材', name: '自動給水（フロートバルブ＋水道直結ホース）', what: '足し水を自動で', price: 2980, eq: 'ato', note: '水位が下がると浮き球が下がって弁が開き、水道水が入る。水道代は1Lあたり約0.25円。' },
  { id: 'shade', cat: '機材', name: '水槽用 遮光シート（黒）', what: '水槽に光を当てない', price: 600, eq: 'shade', note: '側面に貼って窓の光をさえぎる。アオコ（緑の水）を防ぐ基本の対策。' },
  { id: 'uv', cat: '機材', name: 'UV殺菌灯（水槽用・9W）', what: 'アオコと白濁を減らす', price: 8800, eq: 'uv', note: 'ポンプの水を紫外線ランプに通して、漂う植物プランクトンや細菌を減らす。電気9W。' },
  { id: 'vallis', cat: '機材', name: 'バリスネリア（1束）', what: '細長い葉の水草', price: 500, plant: 'vallis', note: '砂利に植える。飾りだが、魚の隠れ家にも少しなる。押したままずらすと好きな場所へ。' },
  { id: 'anubias', cat: '機材', name: 'アヌビアス・ナナ（1株）', what: '丸い葉の水草', price: 700, plant: 'anubias', note: '流木や石の上に置ける丈夫な水草。飾りだが、魚の隠れ家にも少しなる。' },
  { id: 'cover', cat: '機材', name: 'ウィローモス付き流木（1本）', what: '隠れ家になる流木と水草', price: 1200, cover: 1, note: '1本ずつ増やせる（3本まで）。稚魚が食べられにくくなり、追い回される金魚の逃げ場にもなる。本数が多いほど効く。' },
  { id: 'net', cat: '機材', name: '防虫ネット（目合い0.6mm）', what: '虫よけ', price: 980, eq: 'net', note: 'アブラムシが付く確率を大きく下げる。' },
  { id: 'bedled', cat: '機材', name: '植物育成LED（ベッド1台用・150W）', what: 'ベッド1台の補光', price: 25000, bedled: true, note: 'ベッドの上に吊るす。冬の弱い日差しを補う（約150µmol）。当たるのは付けたベッドだけ。1日12時間で電気代は月¥1,700ほど。タイマーで点ける時間を決める。' },
  { id: 'heatpump', cat: '機材', name: 'ヒートポンプ式の加温機（熱交換器つき）', what: '水を温める電気が3分の1ほどに', price: 480000, eq: 'heatpump', note: 'ヒーターと同じ熱を、外の空気から汲んで少ない電気で作る。外が寒いほど効率が落ちる（7℃で3倍、−10℃で2倍）。' },
  { id: 'curtain', cat: '機材', name: '保温カーテン（内張り・自動開閉）', what: '夜だけ閉じて熱を逃がさない', price: 80000, eq: 'curtain', note: '夜のハウスが2〜6℃暖かくなり、水も冷めにくい（外が寒いほど効く）。昼は開くので光は減らない。' },
  { id: 'wellcool', cat: '機材', name: '打ち抜き井戸＋熱交換コイル', what: '井戸水で水を冷やす（ポンプ150W）', price: 250000, eq: 'wellcool', note: '地下水は1年じゅうほぼ一定（その土地の年平均気温＋1〜2℃）。寒冷地なら約11℃、温暖地なら約17℃、亜熱帯なら約25℃。コイルに通して熱だけ移すので、水は混ざらない。地下水より冷たくはできない。' },
  { id: 'pollinator', cat: '機材', name: '電動受粉器（振動式）', what: 'トマトの受粉', price: 2800, eq: 'pollinator', note: '室内には虫がいないので、トマトは振動で受粉させる。' },
  { id: 'pump', cat: '機材', name: '水中ポンプ 600L/時', what: '水中ポンプ（7W）買い直し', price: 3480, repair: true, note: '壊れたときの買い直し用。' },
  { id: 'feed', cat: '消耗品', name: '浮く餌 200g', what: '餌 200g', price: 1100, inv: ['feed', 200] },
  { id: 'feedsink', cat: '消耗品', name: '沈む餌（沈下性ペレット）500g', what: '沈む餌 500g', price: 1600, inv: ['feedS', 500], note: '水面に浮かばず底へ落ちる。魚は底まで降りて食べる。食べ残しは「浮いている餌」には出ず「底の食べ残し」にだけ出るので、目で見張りにくい。' },
  { id: 'feed2', cat: '消耗品', name: '業務用 金魚の餌 2kg', what: '餌 2kg', price: 4800, inv: ['feed', 2000], note: '1gあたり半額以下。' },
  { id: 'strip', cat: '消耗品', name: '6項目試験紙（25枚）', what: '試験紙', price: 2200, inv: ['strip', 25], note: 'pH・KH・亜硝酸・硝酸が分かる。アンモニアは測れない。' },
  { id: 'nh3', cat: '消耗品', name: 'アンモニア試薬', what: 'アンモニア試薬（約20回）', price: 1980, inv: ['nh3test', 20] },
  { id: 'fetest', cat: '消耗品', name: '鉄テスト（Fe）', what: '鉄の試薬（約20回）', price: 1800, inv: ['fetest', 20], note: '作物に効く鉄が足りているか分かる。目安は0.5〜2mg/L。' },
  { id: 'salt', cat: '消耗品', name: '食塩（精製塩）1kg', what: '塩化物（亜硝酸の害を防ぐ）', price: 200, inv: ['salt', 1000], note: '塩化物が、えらに亜硝酸が入るのを防ぐ。入れすぎると野菜が傷む。' },
  { id: 'lime', cat: '消耗品', name: '消石灰 2kg', what: 'pH・KHとカルシウム', price: 600, inv: ['lime', 2000] },
  { id: 'limebig', cat: '消耗品', name: '消石灰 20kg', what: 'pH・KHとカルシウム', price: 1800, inv: ['lime', 20000] },
  { id: 'shellbig', cat: '消耗品', name: 'カキ殻 10kg', what: '入れっぱなしでpHを支える', price: 3000, shell: 10000 },
  { id: 'k2co3big', cat: '消耗品', name: '炭酸カリウム 5kg', what: 'pH・KHを上げる', price: 5000, inv: ['k2co3', 5000] },
  { id: 'k2co3', cat: '消耗品', name: '炭酸カリウム 500g', what: 'pH・KHを上げる', price: 1200, inv: ['k2co3', 500], note: '1回1gで KH+1。カリウムも入るのでトマトに効く。' },
  { id: 'fe', cat: '消耗品', name: '鉄キレート Fe-DTPA 11% 100g', what: '鉄分', price: 1650, inv: ['fe', 100], note: '葉が黄色くなったら。1回0.4g。' },
  { id: 'feedfe', cat: '消耗品', name: '鉄・ミネラル強化 配合飼料 500g', what: '鉄入りの餌 500g', price: 2200, inv: ['feed', 500], feedFe: 500, note: '魚が食べるたびに鉄が水に入る。ふつうの餌と混ざって使われる。1gあたり4.4円。' },
  { id: 'spray', cat: '消耗品', name: '鉄の葉面散布液（スプレー・約20回）', what: '葉に直接かける', price: 1200, inv: ['spray', 20], note: '黄色くなった葉の応急処置。3日ほど効き、水の鉄は増えない。' },
  { id: 'nails', cat: '消耗品', name: '鉄釘（ひと握り・約50g）', what: '水槽に沈める', price: 100, nails: true, note: '昔ながらの方法。酸性寄りの水でじわじわ溶ける。pH7以上ではほとんど効かず、水が錆色になる。3握りまで。' },
  { id: 'dechlor', cat: '消耗品', name: 'カルキ抜き', what: 'カルキ抜き（30回分）', price: 650, inv: ['dechlor', 30] },
  { id: 'starter', cat: '消耗品', name: '硝化菌スターター（ボトル）', what: 'バクテリアの素', price: 1400, inv: ['starter', 3], note: '立ち上げを早める。' },
  { id: 'predator', cat: '消耗品', name: '天敵のハチ（コレマンアブラバチ）', what: 'アブラムシの天敵', price: 5500, predator: 24 * 30, note: '30日間アブラムシを食べ続ける。農薬は魚が死ぬので使えない。' },
  { id: 'goldfish', cat: '生き物', name: '小赤（金魚）', what: '1匹・約5g', price: 40, fish: 1 },
  { id: 'goldfish5', cat: '生き物', name: '小赤（金魚）5匹', what: '5匹・約5g・オスメス混合', price: 180, fish: 5 },
  { id: 'feed10k', cat: '消耗品', name: '餌 10kg', what: '浮く餌・業務用', price: 6000, inv: ['feed', 10000] },
  { id: 'tilapia10', cat: '生き物', name: 'ティラピア稚魚 10匹', what: '約3g', price: 3000, fish: 10, sp: 'tilapia', w0: 3 },
  { id: 'trout10', cat: '生き物', name: 'ニジマス稚魚 10匹', what: '約30g', price: 2500, fish: 10, sp: 'trout', w0: 30 },
  { id: 'catfish10', cat: '生き物', name: 'ナマズ稚魚 10匹', what: '約4g', price: 2000, fish: 10, sp: 'catfish', w0: 4 },
  { id: 'tilapia5', cat: '生き物', name: 'ナイルティラピア稚魚 5匹（混合）', what: '5匹・約3g・オスメス混合', price: 1500, fish: 5, sp: 'tilapia', note: '暖かいとどんどん増える。12℃を下回ると死ぬ（ヒーター必須）。' },
  { id: 'tilapiaM', cat: '生き物', name: 'ナイルティラピア稚魚 5匹（オスのみ）', what: '5匹・約3g・オスだけ', price: 2500, fish: 5, sp: 'tilapia', sex: 'm', note: '増えない。オスのほうが大きく育つ。養殖ではこちらが普通。' },
  { id: 'bed', cat: '拡張', name: '栽培ベッド増設（ハイドロコーン10L＋トレー）', what: '苗4株分＋バクテリアの住みか', price: 3800, bed: true, note: '90cm水槽には3つまで（最初から1つ付いている）。120cmなら4つまで。' },
  { id: 'tank120', cat: '拡張', name: '120cm規格水槽セット（120×45×45cm・約240L・専用台付き）', what: '120cm水槽に引越し', price: 68000, tank: 243, note: '家庭用ではこのあたりが上限。満水で300kg近く、床の強さにも注意。ベッドを5つまで置ける。' },
  { id: 'outdoor', cat: '拡張', name: '屋外タンク（1トン級）', what: 'ここから先は屋外へ', price: 0, soon: true, note: '120cmより大きくするなら、庭やハウスの屋外タンクに。段階②で作る予定。' },
  { id: 'helper', cat: '人手', name: '収穫アルバイト（近所の学生）', what: '週に決めた回数、10時に収穫と植え付け', price: 0, eq: 'helper', note: `時給¥${WAGE.toLocaleString()}。雇うときに週何回来てもらうか決める（最大5回）。来た日は作業が無くても最低1時間ぶん払う。餌やりも頼むと朝夕1時間ずつ。空いた所にはレタスを植える（苗代は別）。休ませる日は設定で。` },
  { id: 'robot', cat: '人手', name: '汎用人型ロボット（身長1.7m・量産型）', what: '作業をほぼ全部こなす', price: 3000000, eq: 'robot', note: '価格は量産時の想定。収穫・植え付け・餌やり・虫取り・足し水・試験紙・pHと鉄の調整・死骸の回収。日当なし、電気代は1日約11円。' },
  { id: 'market', cat: '販路', name: '農産物直売所に登録', what: '売値1.8倍（手数料15%）', price: 3000, channel: 'market' },
  { id: 'restaurant', cat: '販路', name: '地元レストランと契約', what: '売値3.2倍（品質80以上）', price: 0, channel: 'restaurant', needRep: 60 },
];
function buy(S, id) {
  const it = SHOP.find(x => x.id === id);
  if (!it) return;
  if (it.eq && S.eq[it.eq] && !(it.eq === 'circ' && isMain(S))) return 'もう持っています。'; // 本編のサーキュレーターはベッドの数まで買える
  if (it.air && S.eq.air && AIR_MODELS[it.air].lpm <= airModel(S).lpm) return 'それ以上のエアポンプを使っています。';
  if (it.repair && S.pumpOk) return 'ポンプは動いています。';
  if (it.soon) return 'まだ準備中です（段階②）。';
  if (it.nails && (S.nails || 0) >= 3) return 'これ以上入れても錆びるだけです。';
  if (it.stone && !S.eq.air) return '先にエアポンプが要ります。';
  if (it.stone && airStones(S) >= 3) return 'エアストーンは3個までです（それ以上はポンプの空気が足りません）。';
  if (it.plant && plantN(S)[it.plant] >= 4) return 'これ以上は植える場所がありません（4つまで）。';
  if (it.cover && coverN(S) >= 3) return '流木はもう3本入っています。これ以上は泳ぐ場所が減ります。';
  if (it.shell && (S.shell || 0) + it.shell > shellMax(S) * 1000 + 999) return `カキ殻はもう${shellMax(S)}袋入っています（この水槽の目安）。溶けて減ったら足しましょう。`;
  if (it.bedled && bedLedN(S) >= (S.slots || 1)) return 'どのベッドにももうLEDが付いています。';
  if (it.eq === 'circ' && isMain(S) && bedCircN(S) >= (S.slots || 1)) return 'どのベッドにももうサーキュレーターが付いています。';
  if (it.bed && S.bedExp >= maxBedExp(S)) return 'これ以上ベッドを置けません。大きい水槽にすると増やせます。';
  if (it.tank && S.cap >= it.tank) return 'もう引越し済みです。';
  if (it.channel && S.channels[it.channel]) { S.channel = it.channel; return null; }
  if (it.needRep && S.rep < it.needRep) return `評判が${it.needRep}以上必要です（今${Math.floor(S.rep)}）。`;
  if (S.money < it.price) return 'お金が足りません。';
  S.money -= it.price;
  ledger(S, it.channel ? 'channel' : it.fish ? 'life' : it.cat === '消耗品' ? 'supply' : 'equip', -it.price);
  if (it.eq) S.eq[it.eq] = true;
  if (it.air) { S.eq.air = true; S.airModel = it.air; S.airPower = S.airPower || 1; }
  if (it.stone) S.airStones = airStones(S) + 1;
  if (it.eq === 'feeder' || it.eq === 'pondfeeder') { S.feederStock = S.feederStock || 0; refillFeeder(S, true); }
  if (it.repair) S.pumpOk = true;
  if (it.inv) S.inv[it.inv[0]] = (S.inv[it.inv[0]] || 0) + it.inv[1];
  if (it.predator) S.predator = it.predator;
  if (it.feedFe) S.inv.feedFe = (S.inv.feedFe || 0) + it.feedFe;
  if (it.nails) placeNails(S);
  if (it.shell) S.shell = (S.shell || 0) + it.shell;
  if (it.cover) { S.coverN = coverN(S) + 1; S.eq.cover = true; }
  if (it.plant) plantN(S)[it.plant]++;
  if (it.fish) for (let i = 0; i < it.fish; i++) S.fish.push(it.sp && it.sp !== 'goldfish' ? mkFish((it.w0 || 3) * (0.8 + 0.4 * rnd(S)), it.sp, it.sex) : mkFish(4.5 + rnd(S) * 1.5));
  if (it.bedled) { S.bedLed = S.bedLed || Array(S.slots).fill(false); const k = S.bedLed.findIndex(v => !v); S.bedLed[k < 0 ? S.bedLed.length : k] = true; S.eq.led = true; S.eq.timer = true; } // タイマーはLEDとセット
  if (it.eq === 'circ' && isMain(S)) { S.bedCirc = S.bedCirc || Array(S.slots).fill(false); const k = S.bedCirc.findIndex(v => !v); S.bedCirc[k < 0 ? S.bedCirc.length : k] = true; }
  if (it.bed) { S.bedExp++; S.bedL += 10; S.slots += 4; S.plants.push(null, null, null, null); }
  if (it.tank) { S.cap = it.tank; tapWater(S, S.cap - S.vol); S.tank = it.id; }
  if (it.channel) { S.channels[it.channel] = true; S.channel = it.channel; }
  addLog(S, `${it.name} を ¥${it.price.toLocaleString()} で買いました。`, 'info');
  return null;
}

// ---- 目標 ----
const MILESTONES = [
  { id: 'cycle', name: 'バクテリアが育った', test: S => S.aob > bioCap(S) * 0.5 && S.nob > bioCap(S) * 0.5 && C.no2(S) * N_TO_NO2 < 0.5 },
  { id: 'first', name: '初収穫', test: S => S.stats.harvested >= 1 },
  { id: 'h20', name: '20回収穫', test: S => S.stats.harvested >= 20 },
  { id: 'tomato', name: 'トマトを実らせた', test: S => S.stats.tomato >= 1 },
  { id: 'born', name: '稚魚が生まれた', test: S => (S.stats.born || 0) > 0 },
  { id: 'tilapia', name: 'ティラピアを出荷した', test: S => (S.stats.tilapiaSold || 0) > 0 },
  { id: 'winter', name: '冬を越した（1月を生き残った魚がいる）', test: S => dateOf(S).m === 2 && S.fish.some(f => !f.dead) },
  { id: 'rest', name: 'レストランと契約', test: S => S.channels.restaurant },
  { id: 'y30k', name: '売上 ¥30,000', test: S => S.stats.earned >= 30000 },
  { id: 'house', name: '段階②「ハウス」の資金 ¥50,000', test: S => S.money >= 50000 },
];
function checkMilestones(S) {
  for (const m of MILESTONES) if (!S.milestones[m.id] && m.test(S)) {
    S.milestones[m.id] = S.t; addLog(S, `達成：${m.name}`, 'good');
  }
}

if (typeof module !== 'undefined') module.exports = { bsfCollect, bsfTick, bsfKeep, bsfCap, bsfSift, bsfAdd, bsfFrassReady, isFood, doorConds, doorReady, mainKitCost, startMain, drainSludge, sepTick, isMain, yearSummary, GOAL_YEARS, elapsedYMD, realDate, fcrOf, mkPlant, fishAppetite, PLANT, plantPhF, rationOf, breeding, mkFish, newGame, tick, feed, harvest, plant, buy, C, pH, nh3Free, dateOf, N_TO_NO2, N_TO_NO3, N_TO_NH4, fishBiomass, dosePotash, doseIron, topOff, testStrip, pollinate };
