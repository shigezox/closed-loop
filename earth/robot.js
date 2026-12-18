// ===== ロボット（2026-12-09）— 作業はロボット、判断は人（docs/ロボット設計_20261209.md） =====
// ロボットは判断しない。分析もしない。決まった時刻に決まったことをして、決まっていないことは聞いてくる。
// 聞かれたら実時間に落ちる。「次まで」は次に聞かれるまで一番速く進む。
// いまは給餌だけ：最初に「何時に何g」を聞き、7日ごとに魚を量って「このままでいいか」を聞く。
const ROBOT = { next: false, q: [], cur: null, x: null, dir: 1, walkT: 0, cut: null, uiKey: '', edit: null, follow: 0 };
function rbOn(S) { return !!S && isMain(S); }
function rbOf(S) { if (!S.rb) S.rb = { asks: [], feedT: null, quietWeigh: false, weighT: null, weighBio: null }; return S.rb; }
function rbBio(S) { return S.fish.filter(f => !f.dead).reduce((a, f) => a + f.w, 0); }
const RB_PCTS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]; // 1日の餌＝魚の体重の何%か
// 大きさ別の餌（2026-12-13）：魚の大きさの段ごとに「体重の何%」を決めておく。ロボは毎週量るたびに、1匹ずつ自分の段の%で足して1回の量を合わせる
const FEED_BANDS = [[10, '〜10g'], [50, '〜50g'], [200, '〜200g'], [1e9, '200g〜']];
function feedBand(w) { return FEED_BANDS.findIndex(b => w <= b[0]); }
function rbTabG(S, tab, n) { let g = 0; for (const f of S.fish) { if (f.dead) continue; const w = f.wW ?? f.w; g += w * (tab[feedBand(w)] || 0) / 100; } g /= Math.max(1, n); return g <= 0 ? 0 : Math.max(0.01, Math.round(g * 100) / 100); }
function rbPctStr(p) { return (p < 1 ? p.toFixed(2).replace(/0$/, '') : String(p)) + '%'; }
function rbPctG(S, R, p, n) { const fish = S.fish.filter(f => !f.dead), bio = fish.reduce((a, f) => a + (f.wW ?? f.w), 0); const g = bio * p / 100 / Math.max(1, n); /* 1匹ずつ、量ったときの重さを足す（量ったあとに入った稚魚は今の重さ）。前は「平均×匹数」で、稚魚がたくさん生まれると大きい魚の平均で数えて、餌が何十倍にもなっていた（2026-12-11） */ return g <= 0 ? 0 : Math.max(0.01, Math.round(g * 100) / 100); } // 量ったときの1匹あたりの重さ×今の匹数（量るまで育った分は入らない）
function rbPctApply(S, R) { if (R.feedU === 'auto') { R.feedU = 'size'; R.feedTab = FEED_BANDS.map(() => R.feedPct || 3); } /* 前の「目安で」は、そのときの%を全部の段に入れた表へ */
  if (!R.feedT || !R.feedT.length) return; if (R.feedU === 'size') S.feederG = rbTabG(S, R.feedTab || [], R.feedT.length); else if (R.feedU === 'pct') S.feederG = rbPctG(S, R, R.feedPct, R.feedT.length); }
function rbFeedTxt(S, R) { return R.feedU === 'size' ? `大きさ別（${FEED_BANDS.map((b, i) => b[1] + ' ' + rbPctStr((R.feedTab || [])[i] || 0)).join('・')}／日・各${S.feederG}g）` : R.feedU === 'auto' ? `目安どおり（いま体重の${rbPctStr(R.feedPct)}／日・各${S.feederG}g）` : R.feedU === 'pct' ? `体重の${rbPctStr(R.feedPct)}／日（各${S.feederG}g）` : `各${Math.round(S.feederG)}g`; }
function rbHunger(S) { const al = S.fish.filter(f => !f.dead); if (!al.length) return ''; const v = al.reduce((a, f) => a + (f.satAvg == null ? 1 : f.satAvg), 0) / al.length;
  if ((S.wFood || 0) / Math.max(1, S.vol) > 0.002) return '底に食べ残しがたまっている' + (v < 0.7 ? '・魚の食いが鈍い' : ''); // 2026-12-13 前は底に残っていても「すぐ食べきる」と言っていた（寒くて食いが落ちたとき）
  return v < FISH_MAINT ? '魚はやせてきている・餌はすぐ食べきる' : v < 0.7 ? '餌はすぐ食べきる' : v > 1.3 ? '餌が残ることがある' : ''; } // ロボが見た事実だけ
function rbKg(g) { return g >= 1000 ? (g / 1000).toFixed(1) + 'kg' : Math.round(g) + 'g'; }
function rbAsk(S, id, data) { const R = rbOf(S); if (R.asks.some(a => a.id === id)) return; R.asks.push(Object.assign({ id, t: S.t }, data || {}));
  if (!rbAsk.soon && typeof rbRender === 'function') { rbAsk.soon = true; setTimeout(() => { rbAsk.soon = false; try { rbRender(); } catch (e) { } }, 0); } } // 聞いたらすぐ出す（前は次の描き直しまで0.2〜0.5秒待った）。中身が変わったときだけ描き直す（押しかけのボタンを消さない）
// 聞かれたら実時間に落とす（「次まで」もここで止まる）
function rbHalt() { if (typeof speed !== 'undefined' && speed > RT && !ROBOT.resume) ROBOT.resume = speed; if (typeof setSpeed === 'function') setSpeed(RT); } // 聞かれたら実時間に。答え終わったら元の速さへ戻す（rbRender）
function rbResume() { const v = ROBOT.resume; if (!v || !S || !S.rb || S.rb.asks.length) return; ROBOT.resume = null; if (typeof speed !== 'undefined' && speed === RT) { setSpeed(v); if (typeof cardsRender === 'function') cardsRender(true); } }
// ---- 毎時：決まりごとどおりに動き、決まっていないことは聞く ----
function rbTick(S) {
  if (!rbOn(S)) return; const R = rbOf(S), n0 = R.asks.length, h = hourOf(S);
  if (R.feedT == null) rbAsk(S, 'feed');
  if (S.eq.pump && !S.pumpOk) rbAsk(S, 'pumpfix');
  if (S.eq.led && R.led == null) rbAsk(S, 'led'); if (S.eq.fan && R.fan == null) rbAsk(S, 'fan'); if (S.eq.wellcool && R.cool == null) rbAsk(S, 'cool'); // 買った設備は、最初に使い方を聞く
  if (S.ich && !R.ichAsked) { R.ichAsked = true; if (S.eq.heater) { if (R.later) delete R.later.heat; R.asks = R.asks.filter(x => x.id !== 'heat'); ROBOT.de = null; rbAsk(S, 'heat'); } } else if (!S.ich) R.ichAsked = false; // 白点病：見たことだけ言って、ヒーターの温度を聞く
  if (S.eq.heater && R.heat == null) rbAsk(S, 'heat');
  else if ((R.feedT || []).includes(h) && S.feederG > 0.005) rbTask('feed');
  // 7日ごとに魚を量る（事実を報告し、餌をこのままにするか聞く）
  if (R.weighT == null) { R.weighT = S.t; R.weighBio = rbBio(S); const n0 = S.fish.filter(f => !f.dead).length; R.weighAvg = n0 ? R.weighBio / n0 : 0; for (const f of S.fish) if (!f.dead) f.wW = f.w; }
  if (h === 6) rbPctApply(S, R); // 割合で頼まれているときは、毎朝いまの匹数で量を出し直す
  if (S.t - R.weighT >= 24 * 7 && h === 9) { const bio = rbBio(S), n = S.fish.filter(f => !f.dead).length; rbTask('weigh', { dur: 4.5 });
    if (R.quietWeigh) { R.weighAvg = n ? bio / n : 0; for (const f of S.fish) if (!f.dead) f.wW = f.w; rbPctApply(S, R); addLog(S, `ロボ：魚を量りました。${n}匹・総重量 ${rbKg(bio)}（7日前 ${rbKg(R.weighBio || 0)}）。` + (R.feedU === 'pct' || R.feedU === 'auto' || R.feedU === 'size' ? `餌は各${S.feederG}g。` : '') + (rbHunger(S) ? rbHunger(S) + '。' : ''), rbHunger(S).includes('やせ') ? 'warn' : 'info'); }
    else rbAsk(S, 'weigh', { bio, prev: R.weighBio || 0, n });
    R.weighT = S.t; R.weighBio = bio; R.weighAvg = n ? bio / n : 0; for (const f of S.fish) if (!f.dead) f.wW = f.w; rbPctApply(S, R); }
  rbBeds(S, R, h); rbDrain(S, R, h); rbStrip(S, R, h); rbCorpse(S, R, h); rbFish(S, R, h); rbWc(S, R, h); rbPowder(S, R, h); rbBsf(S, R, h); rbFeedStock(S, R, h);
  if (h === 8 && S.vol < S.cap * 0.97 && (rbHave(S, R, 'dechlor', 1) || S.vol < S.cap * 0.85)) topOff(S); // カルキ抜きが無ければ、よほど減るまで足さない
  { const D = dateOf(S); if (h === 10 && D.d === 1 && [3, 6, 9, 12].includes(D.m) && S.t - R.t0 > 24 * 20) rbAsk(S, 'equip'); } // 季節の変わり目に、足す物があるか聞く // 足し水は毎朝（聞かない。減った分を戻すだけ）
  if (R.asks.length > n0) rbHalt();
}
// ベッド：育ち100％で抜いて売る（聞かない）。空いたら何を植えるか聞く（「同じものを」にしたら聞かずに植える）
function rbBedX(i) { const L = ZEN.L || zenLayout(), B = L.beds[i]; return B ? B.x + 1.2 : rbHome(L); }
function rbPlantBeds(S, beds, sp) { const ok = []; for (const i of beds) { if (S.plants[i]) continue; if (plant(S, i, sp)) break; ok.push(i); rbOf(S).lastSp[i] = sp; rbTask('plant', { sp, tx: rbBedX(i), pose: 'plant', dir: 1, dur: 3 }); } return ok; }
function rbBolted(S) { return S.plants.map((p, i) => p && p.bolted ? i : -1).filter(i => i >= 0); }
function rbPullBolted(S, beds) { let yen = 0, sold = 0, tossed = 0; const m0 = S.money;
  for (const i of beds) { const p = S.plants[i]; if (!p) continue; const sp = PLANT[p.sp].short;
    if (harvest(S, i)) { uproot(S, i); tossed++; } else { if (S.plants[i]) uproot(S, i); sold++; }
    rbTask('harvest', { sp: p.sp, tx: rbBedX(i), pose: 'plant', dir: 1, dur: 3 }); }
  yen = S.money - m0; addLog(S, `ロボ：とう立ちした株を${beds.length}株抜きました。${sold ? `売ったのは${sold}株・¥${yen}。` : ''}${tossed ? `小さすぎて売れない${tossed}株は捨てました。` : ''}`, 'info'); }
// 種から：苗床のトレイにまいて、育ったら空いたベッドへ植え替える（1株あたりの種代と、植えられるまでの日数）
const RB_SOW = { lettuce: [2, 21], tomato: [30, 40], basil: [2, 28], chard: [3, 25], cress: [2, 20], kangkong: [2, 25] };
function rbSowOf(sp) { return RB_SOW[sp] || [Math.round(PLANT[sp].seed / 30), 25]; }
function rbNurs(S) { return S.nurs || (S.nurs = []); }
function rbSowCost(S, sp) { return rbSowOf(sp)[0] * plantNOf(S, sp); }
function rbSow(S, beds, sp) { const ok = [], c = rbSowCost(S, sp), d = rbSowOf(sp)[1];
  for (const i of beds) { if (rbNurs(S).some(x => x.bed === i)) continue; if (S.money < c) break; S.money -= c; ledger(S, 'seed', -c);
    rbNurs(S).push({ sp, bed: i, n: plantNOf(S, sp), at: S.t + d * 24 }); ok.push(i); }
  if (ok.length) { addLog(S, `ロボ：ベッド${ok.map(i => i + 1).join('・')}ぶんの${PLANT[sp].short}の種を苗床にまきました（¥${(c * ok.length).toLocaleString()}）。${d}日ほどで植えられます（そこから育つまで約${PLANT[sp].days}日）。`, 'info'); rbTask('sow', { tx: rbHome(ZEN.L || zenLayout()), pose: 'crouch', dir: 1, dur: 3 }); }
  return ok; }
// もうすぐベッドが空く株：レタスは収穫まで、摘む葉物・トマトは寿命まで、まく日数を切ったら。とう立ち・弱った株も
function rbSoonOut(p) { const P = PLANT[p.sp], d = rbSowOf(p.sp)[1];
  if (P.type === 'head') return (1 - p.g) * P.days <= d;
  return p.bolted || (p.boltP || 0) >= 0.3 || p.hp < 35 || (P.life && P.life - p.age <= d); }
function rbDone(p) { const P = PLANT[p.sp]; return P.type !== 'head' && (p.bolted || p.hp < 35 || (P.life && p.age >= P.life)); } // 苗と入れ替えてよい株（レタスは収穫で空く）
function rbEmpty(S) { return S.plants.map((p, i) => !p && !rbNurs(S).some(x => x.bed === i) ? i : -1).filter(i => i >= 0); }
function rbBeds(S, R, h) {
  R.lastSp = R.lastSp || []; S.plants.forEach((p, i) => { if (p) R.lastSp[i] = p.sp; });
  if (h === 9 || h === 15) S.plants.forEach((p, i) => { if (!p) return; const P = PLANT[p.sp];
    const ready = P.type === 'fruit' ? p.ripe > 0 : p.g >= 1;
    if (ready && !harvest(S, i)) rbTask('harvest', { sp: p.sp, tx: rbBedX(i), pose: 'plant', dir: 1, dur: 3 }); });
  if (h === 9 || h === 15) { const bl = rbBolted(S).filter(i => !S.plants[i].rbBoltSeen && !(R.replant && rbNurs(S).some(x => x.bed === i))); // 苗が控えていれば抜かずに摘み続け、苗が育ったら入れ替える // とう立ち：決まりがあれば抜く、無ければ聞く
    if (bl.length) { if (R.autoBolt) rbPullBolted(S, bl); else rbAsk(S, 'bolt'); } }
  if (h === 9) { const N = rbNurs(S), moved = {}; // 苗床で育った苗を、空いたベッドへ
    for (const x of N.slice()) { if (x.at > S.t) continue; const o = S.plants[x.bed];
      if (o && R.replant && rbDone(o)) { const sp0 = PLANT[o.sp].short; if (harvest(S, x.bed) || S.plants[x.bed]) uproot(S, x.bed); addLog(S, `ロボ：ベッド${x.bed + 1}の${sp0}を抜いて、苗と入れ替えます（${o.bolted ? 'とう立ち' : o.hp < 35 ? '弱っていた' : '寿命'}）。`, 'info'); }
      if (S.plants[x.bed]) continue; S.plants[x.bed] = mkPlant(x.sp); if (x.n > 1) S.plants[x.bed].n = x.n; N.splice(N.indexOf(x), 1); (moved[x.sp] = moved[x.sp] || []).push(x.bed); rbTask('plant', { sp: x.sp, tx: rbBedX(x.bed), pose: 'plant', dir: 1, dur: 3 }); }
    for (const sp in moved) addLog(S, `ロボ：苗床で育った${PLANT[sp].short}を、ベッド${moved[sp].map(i => i + 1).join('・')}に植えました。`, 'info');
    if (R.replant) { // 決まり「同じものを・種から」：ベッドが空く少し前に苗床へまいておく（ベッドを空けない）
      const ahead = S.plants.map((p, i) => p && !N.some(x => x.bed === i) && rbSoonOut(p) ? i : -1).filter(i => i >= 0), by = {};
      ahead.forEach(i => { const sp = (R.plan && R.plan[i]) || S.plants[i].sp; (by[sp] = by[sp] || []).push(i); }); for (const sp in by) rbSow(S, by[sp], sp); } }
  const empt = rbEmpty(S); if (!empt.length) return;
  if (R.replant) { const by = {}; empt.forEach(i => { const sp = (R.plan && R.plan[i]) || R.lastSp[i]; if (sp) (by[sp] = by[sp] || []).push(i); }); for (const sp in by) rbSow(S, by[sp], sp); }
  if (rbEmpty(S).length) rbAsk(S, 'plant');
}
// 排泥：最初の2日が過ぎたら、ヘドロが何%たまったら抜くか聞く。決まったら計器がその%を超えたとき抜く（8〜18時）
function rbSludgeP(S) { return S.sep ? Math.round(S.sep.solids / sepCap(S) * 100) : 0; }
function rbDrain(S, R, h) {
  if (!S.sep) return; if (R.t0 == null) R.t0 = S.t;
  if (R.drainP == null && R.drainD != null) R.drainP = 50; // 日数で決めていたセーブは50%に
  if (R.drainP == null) { if (S.t - R.t0 >= 48) rbAsk(S, 'drain'); return; } if (R.never && R.never.drain) return;
  if (h >= 8 && h <= 18 && (rbSludgeP(S) >= R.drainP || (R.drainD2 > 0 && S.sep.lastDrain != null && S.t - S.sep.lastDrain >= R.drainD2 * 24 && (S.sep.solids >= 20 || S.sep.rot >= 0.1)))) { drainSludge(S); const L = ZEN.L || zenLayout(); rbTask('drain', { tx: L.sep + 0.75, pose: 'crouch', dir: -1, dur: 3.5 }); }
}
// 試験紙：1日たったら何日おきか聞く。決まったら9時に測って、結果だけ報告。切れたら買うか聞く
function rbTankX() { const L = ZEN.L || zenLayout(); return L.tanks[0] + 1.35; }
function rbStrip(S, R, h) {
  if (R.t0 == null) R.t0 = S.t;
  if (R.stripD == null) { if (S.t - R.t0 >= 24) rbAsk(S, 'strip'); return; }
  if (R.nh3 == null && S.t - R.t0 >= 30) rbAsk(S, 'nh3');
  if ((S.inv.starter || 0) > 0 && h === 12) rbAsk(S, 'starter');
  if (h !== 9 || (R.never && R.never.strip) || S.t - (R.stripT == null ? -1e9 : R.stripT) < R.stripD * 24 - 1) return;
  if ((S.inv.strip || 0) <= 0) { if (R.autoStrip && !buy(S, 'strip')) addLog(S, 'ロボ：試験紙を買いました（25枚 ¥2,200）。', 'info'); else { rbAsk(S, 'buystrip'); return; } }
  if (testStrip(S)) return; R.stripT = S.t; // 結果は計器の帯に出る（報告は出さない）
  { const L = S.testLog || [], k = S.test.kh, k0 = L.length > 1 ? L[L.length - 2].kh : null; // KHの知らせ（2026-12-11）：4以下で、前回より下がったら事実だけ伝える。2以下なら粉を聞き直す
    if (k <= 4 && (k0 == null || k < k0 || k <= 1)) { const pw = R.pw && R.pw.kind ? `いまの粉は${{ lime: `消石灰${limeG(S) * (R.pw.m || 1)}g`, k2co3: `炭酸カリウム${potashG(S) * (R.pw.m || 1)}g`, alt: '消石灰と炭酸カリウムを交互に' }[R.pw.kind]}、${R.pw.d}日おき` : R.pw ? 'KHの粉は入れていません' : 'KHの粉はまだ決めていません';
      if (S.t - (R.khSaidT ?? -1e9) >= 24 * 3 || k <= 1) { R.khSaidT = S.t; addLog(S, `ロボ：試験紙のKHが${k}です${k0 != null ? `（前回${k0}）` : ''}。pH ${S.test.ph}。${pw}。`, k <= 2 ? 'bad' : 'warn'); }
      if (k <= 2 && S.t - (R.khAskT ?? -1e9) >= 24 * 7 && S.t - (R.pwAnsT ?? -1e9) >= 24 * Math.max(14, 2 * ((R.pw && R.pw.d) || 0))) { R.khAskT = S.t; rbTrouble(S, 'phlo', { v: k, ph: S.test.ph }); } } } /* 2026-12-13 粉の質問ではなく、打つ手を選ぶ質問に */ /* 答えてから、粉の効き目が出るまで（14日か、間隔の2倍の長いほう）は聞き直さない（2026-12-12 毎週出てうるさかった） */
  { const L = S.testLog || [], n = S.test.no3, n0 = L.length > 1 ? L[L.length - 2].no3 : null, top = STRIP_STEPS.no3[STRIP_STEPS.no3.length - 1], tx = v => v >= top ? `${top}mg/L以上` : v + 'mg/L'; // 硝酸の知らせ（2026-12-12）：高いときは事実だけ。目盛りの上限なら「実際はもっと高いかもしれない」
    if (n >= 100 && (S.t - (R.no3SaidT ?? -1e9) >= 24 * 3 || n >= top)) { R.no3SaidT = S.t;
      addLog(S, `ロボ：試験紙の硝酸が${tx(n)}です${n0 != null ? `（前回${tx(n0)}）` : ''}。${n >= top ? `${top}は試験紙の目盛りのいちばん上なので、実際はもっと高いかもしれません。` : ''}水換えは${R.wcD ? `${R.wcD}日おき` : 'していません'}。`, n >= top ? 'bad' : 'warn'); }
    if (n >= 100 && (!R.wcD || R.wcD > 3)) rbTrouble(S, 'no3hi', { v: n }); } // 2026-12-13 水換えを決め打ちで聞かず、打つ手を選ぶ質問に（trouble.js）
  if (R.nh3 && rbHave(S, R, 'nh3test', 1)) testNH3(S); // アンモニアも（決めていれば）
  rbTroubleCheck(S); // 亜硝酸・アンモニア・pHが高いときは、打つ手を選ぶ質問（trouble.js）
  if (R.feTest && (S.inv.fetest || 0) <= 0 && S.money >= 1800 && !buy(S, 'fetest')) addLog(S, 'ロボ：鉄の試薬を買いました（約20回分 ¥1,800）。', 'info'); // 決まり「鉄も測る」：切れたら買う
  if ((S.inv.fetest || 0) > 0 && R.feTest !== false) testFe(S); // 鉄の試薬は買ってあれば一緒に（「測らない」にしたら使わない）
  rbTask('strip', { tx: rbTankX(), pose: 'crouch', dir: -1, dur: 4.5 });
}
// 死んだ魚：見つけたら回収するか聞く（「次回からすぐ」にしたら聞かずに回収）
function rbCorpse(S, R, h) {
  const n = S.fish.filter(f => f.dead).length; if (!n) return;
  if (R.autoCorpse) { removeCorpses(S); addLog(S, `ロボ：死んだ魚を${n}匹回収しました。`, 'info'); rbTask('corpse', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 4 }); return; }
  rbAsk(S, 'corpse');
}
// 魚：出荷できる大きさの魚がいたら売るか聞く。数が減ったら買い足すか聞く
function rbAlive(S) { return S.fish.filter(f => !f.dead).length; }
function rbFryId(S) { return (S.mainFish || 'tilapia') + '10'; }
function rbBuyFry(S, n) { let k = 0; for (let i = 0; i < Math.ceil(n / 10); i++) { if (buy(S, rbFryId(S))) break; k += 10; } if (k) rbTask('stock', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); return k; }
function rbFish(S, R, h) {
  if (h === 9 && bigFish(S).length >= (S.uri ? 20 : 1)) { /* 売り場があると魚はお客さんの注文ですくう。まとめて卸すか聞くのは、増えすぎたときだけ */ if (R.autoSell) { sellBigFish(S); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); } else rbAsk(S, 'sell'); }
  const n = rbAlive(S); if (R.fishN == null) R.fishN = n;
  if (R.fishTarget && n < R.fishTarget && (n < R.fishN || h === 10)) { const k = rbBuyFry(S, R.fishTarget - n); if (k) addLog(S, `ロボ：稚魚を${k}匹買って入れました。`, 'info'); } // 決めた数を下回っていれば、あとから決めても翌朝には買い足す
  else if (!R.fishTarget && (n < R.fishN || (n === 0 && h === 10))) rbAsk(S, 'restock'); // 全滅したままなら毎朝聞く
  R.fishN = rbAlive(S);
}
// 水換え：3日目に何日おきか聞く（しない、も選べる）。決まったら11時に4分の1を換える
function rbWc(S, R, h) {
  if (R.t0 == null) R.t0 = S.t;
  // 酸欠の非常時：エアもポンプも止まって酸素が尽きかけたら、予定を待たずに換える（水換えを「しない」にしていたらしない）
  if (R.wcD !== 0 && rbAlive(S) > 0 && !airRunning(S) && !pumpRunning(S) && S.DO < 1.5 && S.t - (R.wcEmT ?? -99) >= 3) {
    if (S.inv.dechlor > 0) { const d0 = S.DO, L = Math.round(S.vol * 0.25); waterChange(S); R.wcEmT = S.t; R.wcT = S.t; addLog(S, `ロボ：酸素が足りないので、予定を待たずに水を約${L}L換えました（酸素 ${d0.toFixed(1)}→${S.DO.toFixed(1)}mg/L）。`, 'warn'); rbTask('wc', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 5 }); return; }
    else if (S.t - (R.wcEmNoT ?? -99) >= 24) { R.wcEmNoT = S.t; addLog(S, 'ロボ：酸素が足りません。カルキ抜きが無いので水を換えられません。', 'bad'); }
  }
  if (R.wcD == null) { if (S.t - R.t0 >= 72) rbAsk(S, 'wc'); return; }
  if (R.wcD > 0 && h === 11 && S.t - (R.wcT == null ? R.t0 : R.wcT) >= R.wcD * 24 - 1 && !rbHave(S, R, 'dechlor', 1)) { if (S.t - (R.wcNoT ?? -99) >= 24 * 3) { R.wcNoT = S.t; addLog(S, 'ロボ：カルキ抜きが無いので、水換えを見送りました。', 'warn'); } }
  else if (R.wcD > 0 && h === 11 && S.t - (R.wcT == null ? R.t0 : R.wcT) >= R.wcD * 24 - 1) { const L = Math.round(S.vol * 0.25); waterChange(S); R.wcT = S.t; addLog(S, `ロボ：水を約${L}L換えました。`, 'info'); rbTask('wc', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 5 }); }
}
// 買い物：足りなければ買うか聞く（「次回から足りなくなったら買って」で聞かない）。買ったものはすぐ届く
const RB_BUY = { salt: 'salt', lime: 'limebig', k2co3: 'k2co3big', fe: 'fe', feed: 'feed10k', nh3test: 'nh3', dechlor: 'dechlor' };
function rbHave(S, R, inv, amt) {
  if ((S.inv[inv] || 0) >= amt) return true; const it = SHOP.find(x => x.id === RB_BUY[inv]); if (!it) return false;
  if ((R.autoBuy || {})[inv]) { if (!buy(S, it.id)) { addLog(S, `ロボ：${it.name}を買いました（¥${it.price.toLocaleString()}）。`, 'info'); return (S.inv[inv] || 0) >= amt; } }
  rbAsk(S, 'buy_' + inv); return false;
}
// KHを支える粉と鉄：何をどれだけ何日おきに入れるか（4日目・5日目に聞く）。12時に入れる
function rbPowder(S, R, h) {
  if (R.t0 == null) R.t0 = S.t;
  if (R.pw == null) { if (S.t - R.t0 >= 96) rbAsk(S, 'powder'); } else if (R.pw.kind && h === 12 && S.t - (R.pwT == null ? R.t0 : R.pwT) >= R.pw.d * 24 - 1) {
    const kind = R.pw.kind === 'alt' ? ((R.pwN = (R.pwN || 0) + 1) % 2 ? 'lime' : 'k2co3') : R.pw.kind, inv = kind, amt = (kind === 'lime' ? limeG(S) : potashG(S)) * (R.pw.m || 1);
    if (rbHave(S, R, inv, amt)) { let er = null; for (let i = 0; i < (R.pw.m || 1) && !er; i++) er = kind === 'lime' ? doseLime(S) : dosePotash(S); if (!er) { R.pwT = S.t; rbTask('dose', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3.5 }); } } }
  if (R.feD == null) { if (S.t - R.t0 >= 120) rbAsk(S, 'iron'); } else if (R.feD > 0 && h === 12 && S.t - (R.feT == null ? R.t0 : R.feT) >= R.feD * 24 - 1) {
    if (rbHave(S, R, 'fe', ironG(S)) && !doseIron(S)) { R.feT = S.t; rbTask('dose', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3.5 }); } }
}
// ミズアブ：幼虫が30gたまったら集めて魚の餌に回すか聞く。糞砂が厚くなったら、ふるって取り出す（肥料として売る）か聞く
function rbBsf(S, R, h) {
  if (h === 14 && bsfFrassReady(S)) { if (R.autoFrass) { if (bsfSift(S)) rbTask('bsf', { tx: (ZEN.L || zenLayout()).mach - 0.2, pose: 'crouch', dir: 1, dur: 4 }); } else rbAsk(S, 'frass'); }
  if (!bsfReady(S) || h !== 13) return;
  if (R.autoBsf) { if (!bsfCollect(S)) rbTask('bsf', { tx: (ZEN.L || zenLayout()).mach - 0.2, pose: 'crouch', dir: 1, dur: 3 }); } else rbAsk(S, 'bsf'); }
// 種として残す量を選ぶボタン（ミズアブの問いの中）
function rbKeepRow(S) { const k = bsfKeep(S); return `<div class="row dd dd4"><span style="align-self:center;font-size:11px;color:#9aa3a9">種に残す</span>${BSF_KEEPS.map(g => `<button data-rbbsfk="${g}" aria-pressed="${k === g}">${g}g</button>`).join('')}</div>`; }
// 餌の在庫：1週間ぶんを切ったら買うか聞く
function rbFeedStock(S, R, h) { if (h !== 7 || !R.feedT) return; const day = S.feederG * R.feedT.length, st = (S.inv.feed || 0) + (S.feederStock || 0); if (day > 0 && st < day * 7) rbHave(S, R, 'feed', day * 7 - (S.feederStock || 0)); }
// 給餌の時刻：ロボットが居れば決めた時刻（決まるまでは出さない）、居なければ従来どおり8時と17時
function rbFeedHour(S, h) { if (rbOn(S) && S.rb) return !!(S.rb.feedT && S.rb.feedT.includes(h)); return h === 8 || h === 17; }
// 1時間ごとの計算のあとにすること（ロボ・売り場・見学・ロボの電池・目詰まり…）は TICK_AFTER に入れる。読み込んだ順に動く（2026-12-13 整理：前は各層が tick を包んでいた）
const TICK_AFTER = [];
{ const _tick = tick; tick = function (S2) { _tick(S2); for (const f of TICK_AFTER) { try { f(S2); } catch (e) { console.warn(e); } } }; }
TICK_AFTER.push(S2 => { try { if (S2 === S && !S2.safe) rbTick(S2); else if (S2 === S) rbTickQuiet(S2); } catch (e) { console.warn(e); } });
function rbTickQuiet(S) { const R = rbOf(S), n0 = R.asks.length; ROBOT.q.length = 0; rbTick(S); ROBOT.q.length = 0; if (R.asks.length > n0) S._askStop = true; } // 留守中の巻き戻し：動きは見せず、聞かれたらそこで止める

// ---- 作業の動き（見た目だけ。効き目は時刻ちょうどに出ている） ----
function rbTask(kind, o) { if (typeof speed !== 'undefined' && speed > ANIM_MAX + 0.01) return; if (ROBOT.q.length < 8) ROBOT.q.push(Object.assign({ kind }, o || {})); }
function rbHome(L) { return L.reg != null ? L.reg + 0.72 : L.sep + 1.1; } // 待つ場所：レジの前（売り場の応対と同じ所。2026-12-11）。売り場が無ければ分離層とベッドの間
function rbTargetX(kind) { const L = ZEN.L || zenLayout(); if (kind === 'feed' || kind === 'weigh') return L.tanks[0] + 1.25; return rbHome(L); }
function rbStep(dt) { if (speed === 0) return; // 一時停止中はロボも止まる（2026-12-15）
  const L = ZEN.L || zenLayout(), home = rbHome(L), fast = speed === RT ? 1 : 3;
  if (ROBOT.x == null) ROBOT.x = home;
  if (speed > ANIM_MAX + 0.01) { ROBOT.q = []; if (ROBOT.cur) { ROBOT.cur = null; ROBOT.pose = 'idle'; } if (typeof S === 'object' && S && S.rbDock) ROBOT.x = home; return; } // とても速いときは動きを省いて立っているだけ（2026-12-13 ずっと屈伸しているように見えた）。充電中は充電台に立つ
  if (typeof S === 'object' && S && rbOn(S)) { if (S.rbDock) { if (!ROBOT.cur) { ROBOT.q = []; ROBOT.cur = { kind: 'dock', tx: home, dir: 1, ph: 'go', w: 0, dur: 1e9 }; } } else if (ROBOT.cur && ROBOT.cur.kind === 'dock') ROBOT.cur.ph = 'back'; } // 充電台へ行く・離れる（rbpow.js が S.rbDock を決める）
  if (!ROBOT.cur && ROBOT.q.length) ROBOT.cur = Object.assign(ROBOT.q.shift(), { ph: 'go', w: 0 });
  const c = ROBOT.cur, tx = c ? (c.ph === 'back' ? ROBOT.x : c.tx != null ? c.tx : rbTargetX(c.kind)) : ROBOT.x, /* 終わったらその場にとどまる（持ち場へは戻らない） */ d = tx - ROBOT.x, v = (c && c.kind === 'peek' && c.ph === 'go' ? 1.3 : 0.9) * fast * dt; // ふつうは急がず。タップで呼ばれたときは少しだけ早足
  if (Math.abs(d) > 0.02) { const mv = Math.min(Math.abs(d), v); ROBOT.x += Math.sign(d) * mv; ROBOT.dist = (ROBOT.dist || 0) + mv; ROBOT.dir = Math.sign(d); ROBOT.walkT += dt * fast; ROBOT.pose = 'walk'; }
  else if (c && c.ph === 'go') { c.ph = 'work'; c.w = 0; ROBOT.dir = c.dir || -1; if (speed <= FF + 1e-6 && RB_CUTS.includes(c.kind)) { const nw = performance.now() / 1000, L0 = ROBOT.cutLast || (ROBOT.cutLast = {}); if (c.kind === 'feed' || !L0[c.kind] || nw - L0[c.kind] > 40) { L0[c.kind] = nw; ROBOT.cut = { kind: c.kind, t0: nw, sp: c.sp }; } } } // 作業のアップ（同じ作業が続くときは40秒に1回）
  else if (c && c.ph === 'work' && c.kind === 'peek') { c.w += dt; ROBOT.pose = 'work'; if (c.w > 0.9 && !c.shown) { c.shown = true; ROBOT.peek = c.cam; if (c.cam === 'ibc' && typeof IBCV === 'object') IBCV.ti = c.ti || 0; if (c.cam === 'bedpx' && typeof BEDV === 'object') BEDV.bi = c.bi || 0; if (c.cam === 'scope') { S.scopeAt = 0.5; if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); } } if (typeof cardsCamTo === 'function') cardsCamTo(c.cam); } }
  else if (c && c.ph === 'work') { c.w += dt * fast; ROBOT.pose = c.kind === 'dock' ? 'dock' : 'work'; if (c.w > (c.dur || (c.kind === 'feed' ? 4.2 : 2.5))) { c.ph = ROBOT.q.length ? 'done' : 'back'; } }
  else if (c && c.ph === 'done') { ROBOT.cur = null; } // 次の仕事があれば持ち場へ戻らずそのまま向かう
  else if (c && c.ph === 'back') { ROBOT.cur = null; ROBOT.pose = 'idle'; ROBOT.dir = -1; }
  else ROBOT.pose = 'idle';
}
// 全景にロボットを描く（zen.js から呼ぶ）。背丈170cm（68ドット）の人型：白い外装の板、濃い灰の関節と手、
// 平らな顔に小さな黒い目2つ、胸に小さな表示窓。肩は角ばらせ、手足は細く（筋肉っぽい丸みは付けない）。
// 動きは人に近く滑らかに：脚と腕は角度で振り、止まる・手を伸ばすは少しずつ寄せる
const RBP = { b: ['#4a4f54', '#8d9297', '#c4c8cb', '#e2e4e5', '#f6f7f7'], j: '#2b2f33', j2: '#3d4247', red: '#c24a32', redHi: '#ef7a44', eye: '#16191c', scr: '#1e2a30' };
const RB_TORSO = [ // 肩(0)から腰(21)まで、各段の [後ろ, 前]（前向きを正）。胸は平らな板、腰は細い関節、骨盤は小さな箱
  [-4, 3], [-4, 4], [-4, 4], [-4, 4], [-4, 4], [-4, 4], [-4, 4], [-3, 4], [-3, 4], [-3, 3], [-3, 3], [-3, 3],
  [-2, 2], [-2, 2], [-2, 2], [-2, 2], [-3, 3], [-3, 3], [-3, 3], [-3, 3], [-3, 3], [-2, 2]];
function zenRobot(Rc, box, shadow, lights, m, F, t) {
  if (!rbOn(S)) return; const now = performance.now() / 1000, dt = Math.min(0.1, now - (ROBOT.lt || now)); ROBOT.lt = now; rbStep(dt);
  const ease = (k, to, sp) => { const v = ROBOT[k] == null ? to : ROBOT[k]; ROBOT[k] = v + (to - v) * Math.min(1, dt * sp); return ROBOT[k]; };
  const c0 = ROBOT.cur; if (c0 && c0.ph === 'work' && c0.kind === 'dock') c0.pose = c0.w < 0.6 ? 'crouch' : null; // 充電台に着いたら、ガチャっと一度沈んで差し込む
  if (c0 && c0.ph === 'work' && c0.kind === 'strip') c0.pose = c0.w < 1.6 ? 'crouch' : null; // 試験紙：しゃがんで浸す → 立って目の高さで読む（2026-12-13）
  const peek = !!(c0 && c0.ph === 'work' && c0.pose), job = c0 && c0.ph === 'work' ? c0.kind : null, jw = c0 ? c0.w || 0 : 0, carry = !!(c0 && c0.kind === 'shelve' && c0.ph === 'go');
  const walk = ROBOT.pose === 'walk', wa = ease('wa', walk ? 1 : 0, speed === RT ? 6 : 16) /* 早送りは短い歩きでもすぐ脚が動くように（2026-12-13 滑って見えた） */, rc = ease('rc', ROBOT.pose === 'work' && !peek ? 1 : 0, 4);
  const gk = !c0 && !walk && ROBOT.gest ? ROBOT.gest.k : null; // 待っているときの仕草（2026-12-13）
  const gS = ease('gS', gk === 'stretch' ? 1 : 0, 3), gY = ease('gY', gk === 'sky' ? 1 : 0, 3), gW = ease('gW', gk === 'wipe' ? 1 : 0, 4), gR = ease('gR', gk === 'rest' ? 1 : 0, 1.5);
  const pl = ease('pl', peek && c0.pose === 'plant' ? 1 : 0, 4), ln = ease('ln', peek ? (c0.pose === 'crouch' ? 0.35 : c0.pose === 'plant' ? 0.65 : 0.6) : gk === 'look' ? 0.32 : gk === 'rest' ? 0.1 : gk === 'stretch' ? -0.12 : 0, 3), cr = ease('cr', peek && c0.pose === 'crouch' ? 1 : 0, 3); /* 夜の休みは膝を曲げず、少しうつむいてゆっくり舟をこぐ */
  const d = ROBOT.dir || -1, P = RBP.b, x0 = Math.round(m(ROBOT.x)), RB_DC = 0.9, /* 体の位置は整数にそろえる（部位ごとに丸めがずれてガタついていた） */ ph = rbWalkPh((ROBOT.dist || 0) / RB_DC * Math.PI * 2); // 歩幅：1周（左右1歩ずつ）で1m。足の運びは進んだ距離だけで決まる（滑らない）
  // ぼんやり立っているときは、ときどき首をかしげたり、こちらを向いたりする
  const idle = !c0 && wa < 0.05 && rc < 0.05;
  // 仕草を選ぶ（2026-12-13 見直し：人間くさい伸び・汗ぬぐい・うたた寝はやめ、淡々と）：タンクをのぞく。雨の日は空を見上げて手をかざす、夜は頭を下げて待機。仕草のあとは数秒〜十数秒なにもしない
  if (!idle) ROBOT.gest = null;
  else if (!ROBOT.gest || now > ROBOT.gest.until) { if (ROBOT.gest && ROBOT.gest.k) ROBOT.gest = { k: null, until: now + 5 + Math.random() * 9 };
    else { const w = S.weather; /* 2026-12-13：のぞき込み（前かがみ）と夜の頭下げは、かったるいバイトに見えるのでやめた。ふだんは立って、ときどき首をかしげるだけ */
      if ((w === 'rain' || w === 'typhoon') && Math.random() < 0.5) ROBOT.gest = { k: 'sky', until: now + 2.5 + Math.random() * 1.5 }; else ROBOT.gest = { k: null, until: now + 6 + Math.random() * 8 }; } }
  if (!ROBOT.look || now > ROBOT.look.until || (!idle && ROBOT.look.mode === 'front')) { const r = Math.random();
    ROBOT.look = { mode: !idle ? 'side' : r < 0.45 ? 'side' : r < 0.75 ? 'head' : 'front', tilt: [-1, 0, 0, 1][Math.floor(Math.random() * 4)], until: now + 2 + Math.random() * 5 }; }
  const look = ROBOT.look; if (gk) look.mode = 'side'; // 仕草のあいだは横向き
  const hipY = F - 33 + cr * 12 + wa * 0.4 + Math.sin(t * 1.6) * 0.3 * (1 - wa); /* 2026-12-13 歩くときの腰の上下をなくした（丸めで1ドット跳ねてヒョコヒョコ見えた）。腰は同じ高さで滑るように進む */ // 1歩ごとの腰の上下はごく小さく（2026-12-13 1ドット跳ねてヒョコヒョコ見えた）
  shadow(x0 - 8, 16, 0.32);
  if (look.mode === 'front' && idle) return rbFront(Rc, x0, hipY, F, t, look);
  if (pl > 0.4) { rbBackBend(Rc, x0, F, t, pl); const bx = Math.round(x0) + 9; // 植える・採る：ベッドに向かってかがむ（こちらに背中）
    if (job === 'plant') { Rc(bx - 3, F - 4, 8, 2, '#2b2f33'); for (let i = 0; i < 3; i++) { Rc(bx - 2 + i * 3, F - 6, 1, 2, '#6aa84f'); Rc(bx - 3 + i * 3, F - 6, 1, 1, '#8fcf6a'); } } // 植える：足もとに苗のトレー
    if (job === 'harvest') { const col = { tomato: '#d0503c', lettuce: '#9fcf6a', basil: '#4f8f3a', chard: '#5f9a45', kangkong: '#6aa84f', cress: '#7ab85a' }[c0.sp] || '#6aa84f'; Rc(bx - 3, F - 6, 7, 4, '#9a7444'); Rc(bx - 3, F - 6, 7, 1, '#c49a5c'); Rc(bx - 2, F - 8, 2, 2, col); Rc(bx + 1, F - 8, 2, 2, col); } // 採る：足もとに収穫かご
    return; }
  if (job === 'shelve' && c0.pose === 'shelf') return rbBackShelf(Rc, x0, F, t, jw); // 品出し：棚の前で奥を向き、中腰で並べる
  const hb = -ln * 3 - cr * 2; // 前かがみ・しゃがみでは腰を後ろへ引いて釣り合いをとる
  const sx = fx => x0 + d * fx;
  const dot = (fx, y, w, h, c) => Rc(Math.round(d > 0 ? sx(fx) : sx(fx) - w + 1), Math.round(y), w, h, c);
  const seg = (fx0, y0, fx1, y1, w, c) => { const n = Math.max(1, Math.ceil(Math.hypot(fx1 - fx0, y1 - y0))); for (let i = 0; i <= n; i++) { const u = i / n; dot(fx0 + (fx1 - fx0) * u - w / 2, y0 + (y1 - y0) * u - w / 2, w, w, c); } };
  const limb = (fx, y, a, len) => [fx + Math.sin(a) * len, y + Math.cos(a) * len]; // a：真下から前へ回る角度
  // 脚：歩くときは角度で振る。しゃがむ・かがむときは足を床に置いたまま膝を曲げる
  const leg = (p, far) => { let kx, ky, ax, ay;
    if (cr > 0.02 || ln > 0.02) { const fx = far ? -1 : 1.5, dx = fx - hb, dy = F - 2 - hipY, D = Math.min(30.8, Math.hypot(dx, dy)), base = Math.atan2(dx, dy), al = Math.acos(Math.max(-1, Math.min(1, (256 + D * D - 225) / (32 * D))));
      [kx, ky] = limb(hb, hipY, base + al, 16); ax = fx; ay = F - 2; }
    else { // 歩く：足先の位置を先に決め、膝はそれに合わせて曲げる。踏んでいる間は足が床に止まったまま、体だけが前へ進む
      const u = ((p / (Math.PI * 2)) % 1 + 1) % 1, R6 = 0.6, half = R6 * 0.5 * 40 * RB_DC; let fxw, lf = 0; // 踏んでいる間に足が後ろへ動く量＝その間に体が進む量（ぴったり同じなので滑らない）
      if (u < R6) fxw = half - (u / R6) * half * 2; else { const s2 = (u - R6) / (1 - R6), e = s2 * s2 * (3 - 2 * s2); fxw = -half + half * 2 * e; lf = Math.sin(Math.PI * s2) * (ROBOT.walkStyle === 'robo' ? 0.7 : 1.4); } /* 足を上げる高さを控えめに（2026-12-13 2.2→1.4：膝が上がりすぎて行進に見えた） */
      const fx = (far ? -1 : 1.5) * (1 - wa) + fxw * wa, fy = F - 2 - lf * wa, dx = fx - hb, dy = fy - hipY, D = Math.min(30.8, Math.hypot(dx, dy)), base = Math.atan2(dx, dy), al = Math.acos(Math.max(-1, Math.min(1, (256 + D * D - 225) / (32 * D))));
      [kx, ky] = limb(hb, hipY, base + al, 16); ax = fx; ay = fy; }
    const lift = Math.max(0, ay - F + 2), pa = far ? P[1] : P[3], pb = far ? P[0] : P[2], jc = far ? '#202326' : RBP.j;
    seg(hb, hipY + 1, kx, ky, 3, pb); seg(hb, hipY + 2, hb + (kx - hb) * 0.8, ky - 3, 2, pa); seg(kx, ky, ax, ay - lift, 3, pb); seg(kx, ky + 2, ax, ay - lift - 3, 2, pa);
    dot(kx - 1, ky - 1, 3, 3, jc); dot(ax - 1, ay - lift - 2, 2, 2, jc); dot(ax - 2, ay - lift, 6, 2, far ? P[0] : P[1]); if (!far) dot(ax - 1, ay - lift, 4, 1, P[2]); };
  // 胴は腰を軸に前へ傾く。T(r)＝肩から r 段目の [前へのずれ, 高さ]
  const T = r => [hb + Math.sin(ln) * (21 - r), hipY - Math.cos(ln) * (21 - r)];
  const [sfx, sY] = T(0);
  const arm = (p, far) => { const sw = -0.27 * Math.sin(p) * wa, hang = ln * (cr > 0.5 ? 0.7 : 1.1);
    let ua = sw + rc * (far ? 0.7 : 1.15) + hang + Math.sin(t * 1.3) * 0.03, fa = ua + 0.2 + rc * (far ? 0.6 : 0.5) - cr * 0.5 + Math.sin(t * 3.2) * 0.08 * rc;
    if (pl > 0.01) { const ph2 = t * 5 + (far ? Math.PI : 0), pk = Math.max(0, Math.sin(ph2)); // 手で植える：肘を曲げ、手先を培地へ交互に差し込む
      ua += (-0.1 + 0.1 * pk - ua) * pl; fa += (1.95 - 0.4 * pk - fa) * pl; }
    if (gS > 0.01) { ua += (2.65 - ua) * gS; fa += (4.15 - fa) * gS; } // 伸び：肘を張って手を頭の後ろで組み、胸を少し反らす（まっすぐ上だと、けのびに見えた）
    if (!far && gY > 0.01) { ua += (2.25 - ua) * gY; fa += (3.45 - fa) * gY; } // 空を見る：手をひさしにして目の上にかざす
    if (!far && gW > 0.01) { ua += (1.75 - ua) * gW; fa += (3.45 + Math.sin(t * 9) * 0.3 - fa) * gW; } // 暑い：バイザーをぬぐう
    if (!far && job === 'feed') { // 餌やり：手を水面の上へ出し、手首を小さく振って上からパラパラ落とす（2026-12-13 放り投げ → 落とす）
      const u = (jw % 0.7) / 0.7; ua = 1.5; fa = 1.95 + Math.sin(jw * 14) * 0.07; if (ROBOT.fu != null && u < ROBOT.fu) ROBOT.throwNow = true; ROBOT.fu = u; }
    if (!far && carry) { ua = 0.12; fa = 1.3; } // かごを提げて歩く：肘を曲げて腰の前で持つ
    if (!far && job === 'shelve') { const u = (jw % 1.3) / 1.3, hi = Math.floor(jw / 1.3) % 2 === 0, sm = v => v * v * (3 - 2 * v), e = u < 0.5 ? sm(u / 0.5) : 1 - sm((u - 0.5) / 0.5); // 品出し：かごから取って、棚の上段・中段へ交互に並べる
      ua = 0.3 + e * (hi ? 1.35 : 0.95); fa = ua + 0.35 - e * 0.2; }
    if (!far && job === 'wash') { const u = (jw % 1.6) / 1.6, sm = v => v * v * (3 - 2 * v); // 培地の洗浄：スコップで粒を掘る → 持ち上げる → ゆすって水を切る
      if (u < 0.35) { const e = sm(u / 0.35); ua = 1.75 - 0.4 * e; fa = 2.3 - 1.4 * e; } else if (u < 0.6) { const e = sm((u - 0.35) / 0.25); ua = 1.35 + 0.4 * e; fa = 0.9 + 1.4 * e; } else { ua = 1.75 + Math.sin(jw * 32) * 0.07; fa = 2.3 + Math.sin(jw * 32 + 1) * 0.08; } }
    if (!far && job === 'fillet') { ua = 1.0; fa = 1.15 + 0.55 * Math.abs(Math.sin(jw * 8)); } // さばく：包丁をトントン
    if (!far && job === 'fry') { ua = 1.1; fa = 1.45 + 0.22 * Math.sin(jw * 6); } // 揚げる：フライヤーのかごをゆする
    if (!far && job === 'dose') { ua = 1.35; fa = 1.55 + Math.max(0, Math.sin(jw * 7)) * 0.35; } // 粉まき：すくいを水面の上に出して、手首を返してパラパラ
    if (!far && job === 'wc') { ua = 1.3 + Math.sin(jw * 1.3) * 0.06; fa = 1.15; } // 水換え：ホースの先を水面へ向けて持つ
    if (!far && (job === 'corpse' || job === 'net' || job === 'sell' || (job === 'weigh' && jw < 2.2))) { const sm = v => v * v * (3 - 2 * v); // 網：柄を水へ差し入れてさらう → 持ち上げる → 見せて水を切る
      if (jw < 1.5) { ua = 1.15 + Math.sin(jw * 4) * 0.08; fa = 0.95; } else { const e = sm(Math.min(1, (jw - 1.5) / 0.8)); ua = 1.15 + 0.4 * e; fa = 0.95 + 0.95 * e; } }
    if (!far && job === 'strip') { if (jw < 1.6) { ua = 0.35; fa = 0.15 + Math.sin(jw * 6) * 0.08; } else { ua = 1.45; fa = 2.55; } } // 浸す：手を水へ下ろす／読む：紙を目の前に立てて持つ
    // 2026-12-17 何をしているか分かる動きを足した：量る・種まき・汚泥抜き・幼虫集め・稚魚を放す・取り付け・案内
    if (!far && job === 'weigh' && jw >= 2.2) { const e = Math.min(1, (jw - 2.2) / 0.6); ua = 1.15 + 0.4 * e; fa = 0.95 + 1.5 * e; } // 量る：網ですくったあと、ばねばかりに吊るして目の高さで読む
    if (!far && job === 'sow') { ua = 1.2; fa = 1.55 + Math.max(0, Math.sin(jw * 7)) * 0.25; } // 種まき：苗のトレーの上で、つまんだ種を落とす
    if (!far && job === 'drain') { const o = Math.min(1, jw / 0.8); ua = 0.75; fa = 1.2 + 0.5 * o; } // 汚泥抜き：分離槽の下のバルブをひねる
    if (!far && job === 'bsf') { const u = (jw % 1.5) / 1.5, sm = v => v * v * (3 - 2 * v); // 幼虫集め：すくう → バケツの上で落とす
      if (u < 0.45) { const e = sm(u / 0.45); ua = 1.45 - 0.2 * e; fa = 2.0 - 1.0 * e; } else { const e = sm(Math.min(1, (u - 0.45) / 0.25)); ua = 1.25 - 0.75 * e; fa = 1.0 + 0.6 * e + (u > 0.7 ? Math.sin(jw * 30) * 0.06 : 0); } }
    if (!far && job === 'stock') { const e = Math.min(1, Math.max(0, (jw - 0.8) / 0.6)); ua = 1.4; fa = 2.5 - 0.9 * e; } // 稚魚を放す：袋を水面の上で傾ける
    if (!far && (job === 'equip' || job === 'pump')) { if (c0.up) { ua = 2.45; fa = 2.85 + Math.sin(jw * 3) * 0.05; } else { ua = 0.95; fa = 1.45 + Math.sin(jw * 5) * 0.3; } } // 取り付け：スパナを回す（照明は頭の上へ吊るす）
    if (!far && job === 'guide') { ua = 1.7 + Math.sin(jw * 2) * 0.05; fa = 1.85; } // 案内：指さす
    if (far && job === 'equip' && c0.up) { ua = 2.35; fa = 2.8; }
    { const kk = far ? 'aF' : 'aN', o = ROBOT[kk]; if (o) { const r = Math.min(1, dt * 12); ua = o[0] + (ua - o[0]) * r; fa = o[1] + (fa - o[1]) * r; } ROBOT[kk] = [ua, fa]; } // 腕は目標の角度へなめらかに寄せる（作業の切り替わりで腕が跳んでバタバタ見えた。2026-12-13）
    const [ex, ey] = limb(sfx + Math.sin(ln) * -3, sY + Math.cos(ln) * 3, ua, 11), [hx, hy] = limb(ex, ey, fa, 10);
    seg(sfx - Math.sin(ln) * 3, sY + 3, ex, ey, 3, far ? P[0] : P[2]); seg(ex, ey, hx, hy, 3, far ? P[1] : P[3]);
    dot(ex - 1, ey - 1, 2, 2, far ? '#202326' : RBP.j); dot(hx - 1, hy - 1, 3, 4, far ? '#202326' : RBP.j2); return [hx, hy]; };
  leg(ph + Math.PI, true); const [hxF, hyF] = arm(ph, true);
  // 胴：平らな胸板、細い腰の関節、骨盤の箱
  RB_TORSO.forEach(([bk, fr], r) => { const [ox, y] = T(r), w = fr - bk + 1, waist = r >= 12 && r <= 15;
    if (waist) { dot(ox + bk, y, w, 1, RBP.j); dot(ox + bk + 1, y, 1, 1, RBP.j2); return; }
    dot(ox + bk, y, w, 1, P[3]); dot(ox + fr, y, 1, 1, P[4]); dot(ox + bk, y, 1, 1, P[1]); dot(ox + bk + 1, y, 1, 1, P[2]);
    if (r === 0) dot(ox - 4, y, 8, 1, P[4]); if (r === 11) dot(ox - 3, y, 7, 1, P[1]); if (r === 16) dot(ox - 3, y, 6, 1, P[2]);
    if (r >= 3 && r <= 8) dot(ox - 3, y, 1, 1, RBP.red); if (RB_V2) { if (r >= 2 && r <= 5) dot(ox + 1, y, 2, 1, RB_VIS); } else { if (r === 3 || r === 4) dot(ox + 1, y, 3, 1, RBP.scr); if (r === 4) dot(ox + 2, y, 1, 1, '#4f8aa0'); } });
  // 首と頭。歩くと少し頷き、かがむと下を覗き込む
  const [nx, nY] = T(-3), nod = Math.sin(ph * 2) * 0.12 * wa + rc * 1.2 + ln * 3 + gR * 1.2, /* 夜は頭を少し下げて止まる（待機）。舟をこぐ動きはやめた：感情を見せず淡々と */ hy = nY - 9 + nod * 0.4, hx = nx + 0.3 + nod * 0.5 + look.tilt * 0.4 * (look.mode !== 'side' ? 0 : 1);
  seg(sfx, sY, nx, nY + 1, 2, RBP.j);
  if (look.mode === 'head' && idle) rbHeadFront(Rc, Math.round(sx(hx)), hy, t, look);
  else { [[-3, 2], [-4, 3], [-4, 3], [-4, 3], [-4, 3], [-4, 3], [-4, 3], [-3, 3], [-3, 2]].forEach(([bk, fr], r) => {
      dot(hx + bk, hy + r, fr - bk + 1, 1, P[3]); dot(hx + bk, hy + r, 1, 1, P[1]); if (r < 3) dot(hx + bk + 1, hy + r, fr - bk - 1, 1, P[4]); });
    if (RB_V2) { dot(hx + 1, hy + 2, 3, 5, RB_VIS); dot(hx + 3, hy + 3, 1, 3, '#2c3238'); if ((t % 5) > 0.12) dot(hx + 2, hy + 3 + (look.tilt > 0 ? 1 : 0), 1, 2, RB_EYE); } /* 黒いバイザーに白い目 */
    else { dot(hx + 3, hy + 2, 1, 6, P[2]); // 平らな顔の板
    if ((t % 5) > 0.12) dot(hx + 2, hy + 4 + (look.tilt > 0 ? 1 : 0), 1, 1, RBP.eye); } } // 横顔の目は点ひとつ
  leg(ph, false);
  const [hx2, hy2] = arm(ph + Math.PI, false);
  if (job === 'feed' && ROBOT.throwNow) { ROBOT.throwNow = false; const n0 = performance.now() / 1000; ROBOT.pel = (ROBOT.pel || []).filter(q => n0 - q.b < 2); for (let i = 0; i < 3; i++) ROBOT.pel.push({ x: sx(hx2) + d * (Math.random() * 2), y: hy2 + 2, vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 8, b: n0 }); } // 手から粒がこぼれ落ちる
  if (ROBOT.pel && ROBOT.pel.length) { const n1 = performance.now() / 1000; ROBOT.pel = ROBOT.pel.filter(q => { const a = n1 - q.b, px = q.x + q.vx * a, py = q.y + q.vy * a + 60 * a * a; if (py > F - 44 || a > 1.6) { if (a < 1.8 && py > F - 46) Rc(Math.round(px) - 1, F - 45, 3, 1, '#cfe9ef'); return a < 1.8 && py <= F - 44 + 3; } Rc(Math.round(px), Math.round(py), 1, 1, '#8a5a2a'); return true; }); } // 弧を描いて水面へ。落ちたところに小さな波紋
  if (job === 'feed') { const [fx3, fy3] = [hx2, hy2]; if (!(ROBOT.fu > 0.4 && ROBOT.fu < 0.7)) { dot(fx3, fy3 - 2, 2, 2, '#8a5a2a'); } } // 手のひらの餌
  { const sp = c0 && c0.sp, col = { tomato: '#d0503c', lettuce: '#9fcf6a', basil: '#4f8f3a', chard: '#5f9a45', kangkong: '#6aa84f', cress: '#7ab85a' }[sp] || '#6aa84f';
    const basket = (bx, by) => { Rc(bx - 3, by, 7, 4, '#9a7444'); Rc(bx - 3, by, 7, 1, '#c49a5c'); Rc(bx - 2, by - 1, 2, 1, col); Rc(bx + 1, by - 2, 2, 2, col); Rc(bx, by - 1, 1, 1, col); if (sp === 'chard') Rc(bx + 2, by - 1, 1, 2, '#b8433a'); };
    if (carry) basket(Math.round(sx(hx2)), Math.round(hy2) + 1); // 手に提げたかご
    else if (job === 'shelve') { basket(Math.round(x0 + d * 5), F - 5); const u = (jw % 1.3) / 1.3; if (u > 0.15 && u < 0.85) Rc(Math.round(sx(hx2)) - 1, Math.round(hy2) - 1, 2, 2, col); } } // 品出しのあいだは、かごを足もとに置き、手に1つずつ持って並べる
  if (job === 'wash') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), u = (jw % 1.6) / 1.6; Rc(hx - 1, hy, 4, 2, '#8d9297'); Rc(hx - 1, hy + 2, 4, 1, '#6c7378'); // スコップ
    if (u > 0.4) { Rc(hx, hy - 1, 2, 1, '#8a6a4a'); Rc(hx + 1, hy - 1, 1, 1, '#a88460'); } // すくった粒
    if (u > 0.6) for (let i = 0; i < 4; i++) { const a = ((jw * 2.2 + i * 0.27) % 1); Rc(hx + (i % 3) - 1, hy + 3 + Math.round(a * 14), 1, 1, a < 0.5 ? '#bfe3ee' : '#86b8c8'); } } // 水のしずく
  if (job === 'fillet') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2); Rc(hx + (d > 0 ? 1 : -1), hy - 2, 1, 4, '#e8eef0'); Rc(hx + (d > 0 ? 1 : -1), hy + 2, 1, 1, '#3b3f42'); } // 包丁
  if (job === 'fry') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2); Rc(hx - 1, hy + 1, 4, 3, '#c9d0d2'); Rc(hx, hy + 2, 2, 1, '#d9a441'); } // フライヤーのかご（中に揚げ物）
  if (job === 'dose') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2); Rc(hx - 1, hy, 3, 2, '#c9cfd2'); // 手のすくい
    { const bx = Math.round(sx(hxF)), by = Math.round(hyF); Rc(bx - 2, by - 2, 4, 5, '#e9e4d6'); Rc(bx - 2, by, 4, 1, '#7a9a6a'); } // もう片方の手に粉の袋
    for (let i = 0; i < 7; i++) { const a = ((t * 1.6 + i / 7) % 1), py = hy + 2 + Math.round(a * 16); if (py < F - 44) { Rc(hx + (i % 3) - 1, py, 1, 2, a < 0.5 ? '#ffffff' : '#e4e6e2'); Rc(hx + (i % 3), py + 1, 1, 1, '#9aa3a6'); } } } // 粉が落ちる（明るい粒に影を付けて見えるように）
  if (job === 'wc') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2); Rc(hx - 1, hy - 1, 3, 3, '#3d6b4a'); // ホースの口
    for (let k = 1; k <= 6; k++) Rc(Math.round(sx(hx2 - 1.5 * k)), Math.min(F - 2, hy + 2 + k * k), 2, 2, '#4a7a58'); // 背中側へ垂れるホース
    for (let i = 0; i < 8; i++) { const a = ((t * 2.4 + i / 8) % 1), py = hy + 2 + Math.round(a * 18); if (py < F - 43) Rc(hx + d, py, 1, 2, a < 0.5 ? '#cfe9ef' : '#9fd0dd'); } // 水の筋
    if ((t * 3) % 1 < 0.5) Rc(hx + d - 1, F - 44, 3, 1, '#e6f4f7'); } // 水面のしぶき
  if (job === 'corpse' || job === 'net' || job === 'sell' || (job === 'weigh' && jw < 2.2)) { const hx = sx(hx2), hy = hy2, e = jw < 1.5 ? 0 : Math.min(1, (jw - 1.5) / 0.8), sw = jw < 1.5 ? Math.sin(jw * 4) * 2 : 0;
    const tx = hx + d * (9 + 4 * e) + d * sw, ty = hy + 17 - 22 * e; // 網の先（さらうときは水の中、上げると目の高さ）
    const n = Math.ceil(Math.hypot(tx - hx, ty - hy)); for (let i = 0; i <= n; i++) { const u = i / n; Rc(Math.round(hx + (tx - hx) * u), Math.round(hy + (ty - hy) * u), 1, 1, '#7a6a52'); } // 柄
    const rx = Math.round(tx), ry = Math.round(ty); Rc(rx - 3, ry, 7, 1, '#3b4a52'); Rc(rx - 3, ry, 1, 3, '#3b4a52'); Rc(rx + 3, ry, 1, 3, '#3b4a52'); Rc(rx - 2, ry + 3, 5, 1, '#5e6e76'); Rc(rx - 2, ry + 1, 5, 2, '#9fb0b8'); // 輪と網
    if (e > 0.5) { const dead = job === 'corpse'; Rc(rx - 2, ry + 1, 4, 1, dead ? '#c9cdc8' : '#d8dee2'); Rc(rx + (d > 0 ? 1 : -2), ry + 1, 1, 1, dead ? '#5a5f5c' : '#2b3034'); // 網の中の魚（死んだ魚は白っぽい）
      for (let i = 0; i < 3; i++) { const a = ((t * 2 + i / 3) % 1); Rc(rx - 1 + i, ry + 4 + Math.round(a * 10), 1, 1, '#bfe3ee'); } } } // しずく
  if (job === 'sell') Rc(Math.round(x0 - d * 8) - 4, F - 7, 9, 5, '#3f7fb5'), Rc(Math.round(x0 - d * 8) - 4, F - 8, 9, 1, '#e8eef0'); // 売る：足もとに青いクーラーボックス
  if (job === 'weigh' && jw >= 2.2) { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), bob = Math.round(Math.sin(jw * 9) * Math.max(0, 1 - (jw - 2.2)) * 1.5);
    Rc(hx, hy + 1, 1, 2, '#3b3f42'); Rc(hx - 1, hy + 3, 3, 6, '#e0b83a'); Rc(hx, hy + 4 + Math.max(0, bob) + 1, 1, 1, '#c24a32'); Rc(hx, hy + 9, 1, 2 + bob, '#3b3f42'); // ばねばかり（黄色い筒、赤い目盛りが揺れる）
    const fy = hy + 11 + bob; Rc(hx - 1, fy, 3, 6, '#c9d0d2'); Rc(hx - 1, fy, 1, 6, '#8d969a'); Rc(hx - 2, fy + 6, 5, 1, '#8d969a'); Rc(hx, fy + 1, 1, 1, '#2b3034'); } // 尾で吊られた魚
  if (job === 'sow') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), tx = hx - 4, ty = hy + 5; Rc(tx, ty, 9, 2, '#2b2f33'); for (let i = 0; i < 4; i++) Rc(tx + 1 + i * 2, ty, 1, 1, '#6a4a2c'); // 苗のトレー
    for (let i = 0; i < 2; i++) { const a = ((jw * 2.5 + i * 0.5) % 1); if (a < 0.7) Rc(hx + i, hy + 1 + Math.round(a * 5), 1, 1, '#efe6c8'); } } // 落ちる種
  if (job === 'drain') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), o = Math.min(1, jw / 0.8), A = o * Math.PI / 2; for (let i = -2; i <= 2; i++) Rc(hx + Math.round(Math.cos(A) * i), hy - 1 + Math.round(Math.sin(A) * i), 1, 1, '#c24a32'); // 赤いバルブの取っ手が回る
    const bx = Math.round(x0 + d * 10), lv = Math.min(4, Math.max(0, (jw - 0.8) * 1.5)); Rc(bx - 3, F - 8, 7, 6, '#5b6670'); Rc(bx - 3, F - 8, 7, 1, '#8d9297'); if (lv > 0) Rc(bx - 2, F - 3 - Math.round(lv), 5, Math.round(lv), '#5a4a2a'); // 足もとのバケツに汚泥がたまる
    if (o >= 1) for (let i = 0; i < 6; i++) { const a = ((t * 2 + i / 6) % 1), px = Math.round(hx + (bx - hx) * a), py = Math.round(hy + 1 + (F - 8 - hy - 1) * a); Rc(px, py, 1, 2, a < 0.5 ? '#6b5530' : '#4a3a22'); } } // 茶色い汚泥の流れ
  if (job === 'bsf') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), u = (jw % 1.5) / 1.5, bx = Math.round(x0 + d * 6); Rc(bx - 3, F - 8, 7, 6, '#4f7a3a'); Rc(bx - 3, F - 8, 7, 1, '#6f9a52'); Rc(bx - 2, F - 7, 5, 1, '#e8dcb0'); // 足もとの緑のバケツ（中に幼虫）
    Rc(hx - 1, hy, 4, 2, '#8d9297'); if (u > 0.4 && u < 0.75) { Rc(hx, hy - 1, 2, 1, '#e8dcb0'); Rc(hx + 1, hy - 1, 1, 1, '#3b2f22'); } // スコップと幼虫
    if (u >= 0.75) for (let i = 0; i < 3; i++) { const a = ((jw * 3 + i * 0.33) % 1); Rc(hx + i - 1, hy + 2 + Math.round(a * Math.max(1, F - 9 - hy - 2)), 2, 1, '#e8dcb0'); } } // バケツへ落ちる幼虫
  if (job === 'stock') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2), e = Math.min(1, Math.max(0, (jw - 0.8) / 0.6)); Rc(hx - 2, hy - 5 + Math.round(e * 3), 5, 6, '#bfe0ea'); Rc(hx - 1, hy - 6 + Math.round(e * 3), 3, 1, '#8fb8c6'); Rc(hx - 1, hy - 3 + Math.round(e * 3), 1, 1, '#3b3f42'); Rc(hx + 1, hy - 2 + Math.round(e * 3), 1, 1, '#3b3f42'); // 水と稚魚の入った袋
    if (e >= 1) for (let i = 0; i < 6; i++) { const a = ((t * 2.2 + i / 6) % 1), py = hy + 3 + Math.round(a * 16); if (py < F - 44) Rc(hx + d * 2, py, 1, 1, i % 3 === 0 ? '#3b3f42' : '#cfe9ef'); } } // 水といっしょに稚魚が落ちる
  if (job === 'equip' || job === 'pump') { const hx = Math.round(sx(hx2)), hy = Math.round(hy2);
    if (c0.up) { const lx = Math.round(sx((hx2 + hxF) / 2)); Rc(lx - 6, Math.round(Math.min(hy, hyF)) - 2, 13, 2, '#3d4247'); Rc(lx - 5, Math.round(Math.min(hy, hyF)), 11, 1, '#d9b8ff'); } // 照明の板を頭の上へ
    else { Rc(hx - 1, hy - 3, 1, 5, '#9aa3a6'); Rc(hx - 2, hy - 4, 3, 1, '#9aa3a6'); const bx = Math.round(x0 - d * 8); Rc(bx - 3, F - 7, 7, 5, '#b58a52'); Rc(bx - 3, F - 5, 7, 1, '#d8c69a'); } } // スパナ、足もとに部品の箱
  if (job === 'strip') { if (jw < 1.6) dot(hx2, hy2, 1, 4, '#f4f2ea'); else { dot(hx2, hy2 - 7, 1, 7, '#f4f2ea'); dot(hx2, hy2 - 6, 1, 1, '#e3c94a'); dot(hx2, hy2 - 4, 1, 1, '#d77aa5'); dot(hx2, hy2 - 2, 1, 1, '#8a6fb8'); } } // 試験紙（読むときは色の付いたマス）
  // 全景はロボットを追って横に送る（指で動かしたら5秒は追わない）
  if (ZEN.wrap && Date.now() > ROBOT.follow && c0) { const c = ZEN.cv, sc = c.clientWidth / ZEN.W, want = x0 * sc - ZEN.wrap.clientWidth / 2; if (Math.abs(ZEN.wrap.scrollLeft - want) > 4) ZEN.wrap.scrollLeft += (want - ZEN.wrap.scrollLeft) * 0.15; }
}
// 正面の頭（x は画面の中心）。小さな黒い目2つ、首をかしげると片目が1段下がる
function rbHeadFront(Rc, x, hy, t, look) {
  const P = RBP.b, ox = Math.round(x + (look.tilt || 0) * 0.5);
  [5, 7, 7, 7, 7, 7, 7, 7, 5].forEach((w, r) => { const l = ox - (w >> 1); Rc(l, Math.round(hy + r), w, 1, P[3]); Rc(l, Math.round(hy + r), 1, 1, P[2]); if (r < 2) Rc(l + 1, Math.round(hy + r), w - 2, 1, P[4]); });
  if (RB_V2) { Rc(ox - 2, Math.round(hy + 2), 5, 5, RB_VIS); Rc(ox - 3, Math.round(hy + 3), 7, 3, RB_VIS); if ((t % 4) > 0.12) { Rc(ox - 2, Math.round(hy + 3 + (look.tilt < 0 ? 1 : 0)), 1, 2, RB_EYE); Rc(ox + 2, Math.round(hy + 3 + (look.tilt > 0 ? 1 : 0)), 1, 2, RB_EYE); } return; }
  Rc(ox - 2, Math.round(hy + 2), 5, 5, P[2]);
  if ((t % 4) > 0.12) { Rc(ox - 2, Math.round(hy + 4 + (look.tilt < 0 ? 1 : 0)), 1, 1, RBP.eye); Rc(ox + 2, Math.round(hy + 4 + (look.tilt > 0 ? 1 : 0)), 1, 1, RBP.eye); }
}
// 背中向きで前かがみ（ベッドに手を入れる）。胴は奥へ倒れて短く見え、頭は肩の向こうに少しだけ。肘が左右に張り、交互に動く
// 品出し（2026-12-13）：棚に向かって奥を向き、腰を少し落とす。左右の手で交互に、かごから取って上の段・下の段へ置く
// 歩き方の見比べ（2026-12-13）：''＝計算でなめらか／'step6'＝6つの形を順に（ドット絵の定番）／'robo'＝4つの形・足を低く（機械らしく）
function rbWalkPh(ph) { const W = ROBOT.walkStyle == null ? 'step6' : ROBOT.walkStyle; /* 既定は6コマ（2026-12-13 作者が見比べてB） */ if (W === 'step6') return Math.floor(ph / (Math.PI / 3)) * (Math.PI / 3) + Math.PI / 6; if (W === 'robo') return Math.floor(ph / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4; return ph; }
function rbBackShelf(Rc, x0, F, t, jw) {
  const P = RBP.b, x = Math.round(x0), hipY = Math.round(F - 26), R = (dx, dy, w, h, c) => Rc(x + dx, hipY + dy, w, h, c), shY = -21;
  for (const [lx, sd, c1, c2] of [[-4, -1, P[2], P[1]], [1, 1, P[3], P[2]]]) { R(lx, 0, 3, 4, c1); R(lx + sd, 4, 3, 3, c1); R(lx + sd * 2, 7, 3, 3, c1); R(lx + sd * 2, 9, 3, 2, RBP.j); // 腿：膝を外へ開いて中腰
    R(lx + sd * 2, 11, 3, 6, c2); R(lx + sd, 17, 3, 6, c2); R(lx + sd, 23, 3, 2, P[1]); } // すね：足もとへすぼまる
  for (let r = 0; r < 4; r++) R(-2, -6 - r + 1, 5, 1, RBP.j); R(-4, -5, 9, 6, P[3]); R(-4, 0, 9, 1, P[1]); R(-3, -5, 7, 1, P[4]); // 腰の関節・骨盤
  for (let y = shY; y < -8; y++) { R(-5, y, 11, 1, P[3]); R(-5, y, 1, 1, P[2]); R(5, y, 1, 1, P[2]); } R(0, shY + 1, 1, -9 - shY - 1, P[2]); R(-5, shY + 2, 1, 4, RBP.red); R(-6, shY, 13, 2, P[4]); // 背中・背骨・肩
  R(0, shY - 3, 1, 3, RBP.j); for (let r = 0; r < 8; r++) R(r < 2 || r > 6 ? -2 : -3, shY - 11 + r, r < 2 || r > 6 ? 5 : 7, 1, r < 3 ? P[4] : P[3]); // 首と後ろ頭
  const u = (jw % 1.3) / 1.3, hi = Math.floor(jw / 1.3) % 2 === 0, e = u < 0.5 ? u / 0.5 : 1 - (u - 0.5) / 0.5, sm = v => v * v * (3 - 2 * v);
  for (const sd of [-1, 1]) { const act = (sd > 0) === hi, k = act ? sm(e) : 0, ex = sd * 7, ey = shY + 7 - Math.round(k * 4), hx = sd * (6 - Math.round(k * 2)), hy = act ? shY + 12 - Math.round(k * (hi ? 18 : 6)) : shY + 14;
    for (let i = 0; i <= 3; i++) { const q = i / 3; R(Math.round(sd * 5 + (ex - sd * 5) * q) - (sd < 0 ? 1 : 0), Math.round(shY + 1 + (ey - shY - 1) * q), 2, 2, P[2]); } // 上腕
    R(ex - (sd < 0 ? 1 : 0), ey, 2, 2, RBP.j); for (let i = 1; i <= 3; i++) { const q = i / 3; R(Math.round(ex + (hx - ex) * q) - (sd < 0 ? 1 : 0), Math.round(ey + (hy - ey) * q), 2, 2, P[3]); } // 肘と前腕
    if (act && u > 0.15 && u < 0.85) R(hx - 1, hy - 2, 2, 2, '#7fbf5a'); } // 手に持った野菜
  R(-12, 20, 6, 4, '#8a6a3a'); R(-12, 20, 6, 1, '#a88452'); R(-11, 18, 1, 2, '#6fae4c'); R(-9, 19, 2, 1, '#8fcf62'); // 足もとのかご
}
function rbBackBend(Rc, x0, F, t, k) {
  const P = RBP.b, x = Math.round(x0), hipY = Math.round(F - 33), R = (dx, dy, w, h, c) => Rc(x + dx, hipY + dy, w, h, c);
  const sway = Math.round(Math.sin(t * 2.5) * 0.6), shY = -18 + Math.round((1 - k) * -4); /* 2026-12-13 前屈しすぎだったので、背中を長く見せて上体を起こす */
  for (const [lx, c1, c2] of [[-4, P[2], P[1]], [1, P[3], P[2]]]) { R(lx, 0, 3, 16, c1); R(lx, 16, 3, 15, c2); R(lx, 15, 3, 2, RBP.j); R(lx, 30, 3, 2, P[1]); R(lx, 29, 3, 1, RBP.j); } // 脚（後ろから）
  for (let r = 0; r < 4; r++) R(-2 + sway, -6 - r + 1, 5, 1, RBP.j); // 腰の関節
  R(-4, -5, 9, 6, P[3]); R(-4, 0, 9, 1, P[1]); R(0, -5, 1, 6, P[2]); R(-4, -5, 1, 6, P[2]); R(4, -5, 1, 6, P[2]); R(-3, -5, 7, 1, P[4]); // 骨盤（おしり）
  for (let y = shY; y < -8; y++) { const top = y - shY < 2; R(-5 + sway, y, 11, 1, top ? P[4] : P[3]); R(-5 + sway, y, 1, 1, P[2]); R(5 + sway, y, 1, 1, P[2]); } // 背中の板（上を向いて明るい）
  R(sway, shY + 1, 1, -9 - shY - 1, P[2]); R(-5 + sway, shY + 2, 1, 4, RBP.red); R(-6 + sway, shY, 13, 2, P[4]); // 背骨の線・差し色・肩
  for (const [r, w] of [[0, 3], [1, 5], [2, 5]]) R(-(w >> 1) + sway, shY - 3 + r, w, 1, r === 0 ? P[4] : P[3]); // 頭のてっぺん（肩の向こう）
  for (const sd of [-1, 1]) { const pk = Math.max(0, Math.sin(t * 5 + (sd > 0 ? Math.PI : 0))), ex = sd * (8 + Math.round(pk)), ey = shY + 4 - Math.round(pk * 2);
    for (let i = 0; i <= 4; i++) { const u = i / 4; R(Math.round(sd * 5 + (ex - sd * 5) * u) + sway - (sd < 0 ? 1 : 0), Math.round(shY + 1 + (ey - shY - 1) * u), 2, 2, P[2]); } // 上腕：肩から外へ
    R(ex + sway - (sd < 0 ? 1 : 0), ey, 2, 2, RBP.j); for (let i = 1; i <= 3; i++) R(ex - sd * i + sway - (sd < 0 ? 1 : 0), ey - i, 2, 2, P[3]); } // 肘と、ベッドへ入る前腕
}
// 正面向きの全身（ぼんやり立っているときだけ）
function rbFront(Rc, x0, hipY, F, t, look) {
  const P = RBP.b, x = Math.round(x0), y = Math.round(hipY), R = (dx, dy, w, h, c) => Rc(x + dx, y + dy, w, h, c);
  for (const [lx, c1, c2] of [[-4, P[3], P[2]], [1, P[2], P[1]]]) { R(lx, 0, 3, 16, c1); R(lx, 16, 3, 15, c2); R(lx, 15, 3, 2, RBP.j); R(lx - (lx < 0 ? 1 : 0), 30, 4, 2, P[1]); } // 脚
  R(-4, -6, 9, 6, P[3]); R(-4, -6, 1, 6, P[2]); R(4, -6, 1, 6, P[2]); R(-3, -6, 7, 1, P[2]); // 骨盤
  R(-2, -10, 5, 4, RBP.j); // 腰
  R(-5, -21, 11, 11, P[3]); R(-6, -22, 13, 2, P[4]); R(-5, -11, 11, 1, P[1]); R(-5, -21, 1, 10, P[2]); R(5, -21, 1, 10, P[2]); // 胸板
  if (RB_V2) { R(-2, -19, 4, 4, RB_VIS); R(3, -19, 1, 4, RBP.red); } /* 胸の黒い板・脇の赤い線1本（2026-12-14 下段の左の1本は作者の判断で消した） */
  else { R(-1, -18, 3, 2, RBP.scr); R(0, -17, 1, 1, '#4f8aa0'); R(-5, -19, 1, 5, RBP.red); } // 表示窓・差し色
  const sw = Math.round(Math.sin(t * 1.3) * 0.6);
  for (const ax of [-8, 7]) { R(ax, -21, 2, 10, P[2]); R(ax, -11, 2, 1, RBP.j); R(ax, -10 + sw, 2, 9, P[3]); R(ax, -1 + sw, 2, 3, RBP.j2); } // 腕
  R(-1, -25, 3, 3, RBP.j); // 首
  rbHeadFront(Rc, x0 + 0.5, hipY - 34, t, look);
}
// 質問の札に出す顔（正面）。16×16のドット絵を一度だけ作る
let RB_FACE = null;
// 見た目の版：RB_V2＝黒いバイザーに白い目・胸に黒い板（2026-12-11 試作。作者が比べてから決める）
let RB_V2 = true; /* 2026-12-14 前の顔に一度戻したが、作者の判断でバイザーのまま */ const RB_VIS = '#16191c', RB_EYE = '#eef2f2';
function rbFace() { // 質問枠の顔：全景と同じ、平らな四角い頭に黒い点の目だけ（すっとんきょうな顔）
  if (RB_FACE) return RB_FACE; const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d'), P = RBP.b;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  [[5, 6], [4, 8], [3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [3, 10], [4, 8], [5, 6]].forEach(([x, w], r) => { R(x, r + 1, w, 1, P[3]); R(x, r + 1, 1, 1, P[2]); R(x + w - 1, r + 1, 1, 1, P[1]); }); R(5, 1, 6, 1, P[4]); R(5, 11, 6, 1, P[1]); // 頭（角を丸く）
  if (RB_V2) { R(4, 3, 8, 6, RB_VIS); R(3, 4, 10, 4, RB_VIS); R(5, 5, 2, 2, RB_EYE); R(9, 5, 2, 2, RB_EYE); } /* 黒いバイザーに白い丸目 */
  else { R(5, 5, 2, 2, '#1c2024'); R(9, 5, 2, 2, '#1c2024'); } // 目
  R(6, 12, 4, 4, RBP.j); R(6, 12, 4, 1, RBP.j2); // 首
  RB_FACE = c.toDataURL(); return RB_FACE;
}

// ---- 作業のアップ：ロボットの肩越し（アナザーワールド風のべた塗りの多角形） ----
const CUT = { cv: null, g: null, off: null, og: null, W: 192, H: 108 };
function cutEnsure() {
  if (CUT.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;left:0;right:0;margin:0 auto;z-index:3;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;transition:opacity .35s'; c.style.opacity = '0';
  vis.appendChild(c); CUT.cv = c; CUT.g = c.getContext('2d'); const o = document.createElement('canvas'); o.width = CUT.W; o.height = CUT.H; CUT.off = o; CUT.og = o.getContext('2d');
}
const RB_CUTS = ['feed', 'harvest', 'plant', 'drain', 'strip', 'dose', 'wc', 'corpse', 'weigh', 'bsf', 'sow'];
// 肩越しのロボ（後ろ姿）：全景と同じ白い板の人型。腕は上腕・前腕とも同じ長さで伸びない。手が遠いときは体ごと寄る
// hands：[[x, y]] か [[x, y], [x2, y2]]（両手）。腕を先に描き、体と頭を手前にかぶせる
function cutRobot(g, poly, hands) {
  const WH = ['#8f989d', '#b9c1c5', '#d9dee0', '#f1f4f5'], JN = '#2a2f33', UA = 46, FA = 40; // 手だけ見せる（肩は画面の下の外）
  const mx = hands.reduce((a, h) => a + h[0], 0) / hands.length, bx = Math.max(26, Math.min(110, mx - 46)); // 体の中心x
  const sh = [[bx + 40, 128], [bx - 30, 128]]; // 右肩（手前の腕）・左肩：画面の下の外
  const arm = (S0, T, far) => { let dx = T[0] - S0[0], dy = T[1] - S0[1], d = Math.hypot(dx, dy); const mxd = UA + FA - 1;
    if (d > mxd) { dx *= mxd / d; dy *= mxd / d; d = mxd; } const a0 = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (UA * UA + d * d - FA * FA) / (2 * UA * d)))) * (far ? -1 : 1);
    const E = [S0[0] + Math.cos(a0 + al) * UA, S0[1] + Math.sin(a0 + al) * UA], H = [S0[0] + dx, S0[1] + dy];
    const seg = (p, q, w) => { g.lineCap = 'butt'; g.strokeStyle = far ? WH[0] : WH[2]; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      g.strokeStyle = far ? WH[1] : WH[3]; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1] - w / 2 + 0.5); g.lineTo(q[0], q[1] - w / 2 + 0.5); g.stroke(); };
    seg(S0, E, 6); seg(E, H, 5); g.fillStyle = JN; g.beginPath(); g.arc(E[0], E[1], 2.6, 0, 7); g.fill();
    g.fillStyle = JN; g.fillRect(Math.round(H[0] - 3), Math.round(H[1] - 2), 6, 5); g.fillStyle = far ? WH[1] : WH[2]; g.fillRect(Math.round(H[0] - 3), Math.round(H[1] - 3), 6, 2); };
  if (hands[1]) arm(sh[1], hands[1], true); // 左手：両手のときだけ
  arm(sh[0], hands[0], false); return;
  // 胴と肩（後ろ姿）：白い板、背中に濃い継ぎ目
  poly([bx - 24, 108, bx - 24, 70, bx - 19, 62, bx + 19, 62, bx + 24, 70, bx + 24, 108], WH[1]); poly([bx - 19, 62, bx + 19, 62, bx + 23, 68, bx - 23, 68], WH[3]);
  poly([bx + 8, 70, bx + 24, 70, bx + 24, 108, bx + 12, 108], WH[0]); g.fillStyle = JN; g.fillRect(bx - 1, 72, 2, 36); g.fillRect(bx - 12, 86, 24, 1);
  g.fillStyle = JN; g.fillRect(bx - 4, 52, 8, 11); // 首
  // 頭（後ろ）：角の丸い四角
  poly([bx - 10, 32, bx - 8, 30, bx + 8, 30, bx + 10, 32, bx + 10, 50, bx + 8, 53, bx - 8, 53, bx - 10, 50], WH[2]); poly([bx - 8, 30, bx + 8, 30, bx + 10, 32, bx - 10, 32], WH[3]);
  poly([bx + 4, 32, bx + 10, 32, bx + 10, 50, bx + 8, 53, bx + 4, 53], WH[1]);
}
// 収穫・植え付け・排泥の場面（肩越し・べた塗りの多角形）。手の位置は hand(x, y[, x2, y2]) で返す（両手のときは4つ）
// 野菜は作物ごとに描き分ける：レタス（細長い葉が立つ）・チャード（赤い茎に大きな葉）・バジル（茎に対の丸い葉）・クレソン（細かい葉の茂み）・トマト（つるに赤い実）
function cutVeg(g, poly, sp, x, y, s, dark) {
  const px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a | 0, b | 0, w, h); }, D = dark ? 0.8 : 1, C = (c) => dark ? zenMix(c, '#10161a', 0.3) : c;
  if (sp === 'chard') { for (const [dx, h, c] of [[-5, 18, '#c9473a'], [0, 22, '#e9b13a'], [5, 17, '#c9473a']]) { px(x + dx * s - 1, y - h * s, 2, h * s, C(c));
      poly([x + dx * s, y - h * s, x + dx * s - 7 * s, y - (h + 4) * s, x + dx * s - 5 * s, y - (h + 14) * s, x + dx * s + 3 * s, y - (h + 16) * s, x + dx * s + 7 * s, y - (h + 6) * s], C('#2f6634'));
      poly([x + dx * s - 1, y - (h + 2) * s, x + dx * s, y - (h + 13) * s, x + dx * s + 1, y - (h + 2) * s], C(c)); } return; }
  if (sp === 'basil') { px(x - 1, y - 24 * s, 2, 24 * s, C('#2f6634')); for (let j = 0; j < 4; j++) { const yy = y - (5 + j * 5.5) * s, w = (7 - j) * s; for (const d of [-1, 1]) poly([x, yy, x + d * w, yy - 3 * s, x + d * (w + 2 * s), yy + 1 * s, x + d * w * 0.6, yy + 3 * s], C(j % 2 ? '#56913e' : '#4f8a3f')); }
    poly([x - 3 * s, y - 24 * s, x, y - 29 * s, x + 3 * s, y - 24 * s], C('#97c45a')); return; }
  if (sp === 'kangkong') { for (const [dx, lean] of [[-4, -0.25], [0, 0.05], [4, 0.3]]) { for (let j = 0; j < 26; j++) px(x + dx * s + Math.sin(lean) * j * s, y - j * s, 2, s, C(j % 6 ? '#8fc46a' : '#5f9a44'));
      for (let j = 6; j < 26; j += 6) { const d = (j / 6) % 2 ? 1 : -1, xx = x + dx * s + Math.sin(lean) * j * s, yy = y - j * s; poly([xx, yy, xx + d * 4 * s, yy + 1 * s, xx + d * 10 * s, yy - 4 * s, xx + d * 3 * s, yy - 2 * s], C('#3f7a3a')); } } return; }
  if (sp === 'cress') { for (let i = 0; i < 14; i++) { const a = -1.2 + i / 13 * 2.4, h = (8 + scpxHash(i + 70) * 6) * s; px(x + Math.sin(a) * h, y - Math.cos(a) * h, 3, 2, C(i % 2 ? '#56913e' : '#97c45a')); px(x + Math.sin(a) * h * 0.5, y - Math.cos(a) * h * 0.5, 1, h * 0.5, C('#cfd8b0')); } return; }
  if (sp === 'tomato') { px(x - 1, y - 60, 2, 60, C('#3f6b33')); for (let j = 0; j < 6; j++) { const yy = y - 8 - j * 9, d = j % 2 ? 1 : -1; poly([x, yy, x + d * 14, yy - 5, x + d * 16, yy, x + d * 6, yy + 3], C('#336833')); }
    return; }
  // レタス（ロメイン）：細長い葉が扇に立つ
  for (const [a, h, c] of [[-0.45, 20, '#336833'], [0.45, 20, '#336833'], [-0.2, 25, '#56913e'], [0.2, 25, '#56913e'], [0, 27, '#97c45a']]) {
    const tx = x + Math.sin(a) * h * s, ty = y - Math.cos(a) * h * s; poly([x - 3 * s, y, tx - 4 * s, ty + 3 * s, tx, ty, tx + 4 * s, ty + 3 * s, x + 3 * s, y], C(c)); }
}
function cutScene(g, poly, kind, t, hand, sp) {
  const H = scpxHash, E = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u)), sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  sp = sp || 'lettuce';
  if (kind === 'harvest' || kind === 'plant') {
    // ベッドを斜め上から：黒い縁、赤茶のハイドロコーン（粒）
    poly([14, 58, 178, 54, 190, 108, 2, 108], '#22282b'); poly([20, 62, 172, 58, 184, 108, 8, 108], '#5a2c18');
    for (let i = 0; i < 260; i++) { const x = 12 + H(i + 300) * 172, y = 62 + H(i + 301) * 46; if (y < 60 + (x - 20) * -0.026 + 2) continue; px(x, y, 2, 2, ['#7a3f22', '#a85a30', '#c97a45'][i % 3]); px(x, y, 1, 1, '#e0a070'); }
    const crate = front => { if (!front) { poly([138, 74, 188, 72, 188, 92, 134, 92], '#a87c1a'); return; } poly([134, 84, 188, 82, 188, 100, 134, 100], '#d8a62a'); poly([134, 84, 188, 82, 188, 85, 134, 87], '#f0c64a'); for (let i = 0; i < 5; i++) px(140 + i * 9, 89, 4, 8, '#a87c1a'); };
    if (kind === 'harvest' && sp === 'tomato') { // 片手で実を支え、ヘタのところで摘んで、そっとかごへ
      cutVeg(g, poly, 'tomato', 70, 92, 1); cutVeg(g, poly, 'tomato', 112, 90, 1, true); crate(false);
      const pk = sm((t - 0.7) / 0.8), mv = sm((t - 1.8) / 1.2), dn = sm((t - 3.0) / 0.7), x = E(E(82, 104, pk), 160, mv), y = E(E(56, 50, pk), 70, mv) + dn * 12;
      for (const [dx, dy] of [[-4, 0], [0, 4], [3, -1]]) if (dx || pk < 0.5) { const fx = 84 + dx, fy = 56 + dy; if (!(dx === 0 && dy === 4) || pk === 0) { px(fx - 3, fy - 3, 6, 6, '#c9473a'); px(fx - 2, fy - 3, 2, 1, '#f79a72'); } }
      px(x - 3, y - 3, 7, 7, '#c9473a'); px(x - 2, y - 3, 3, 1, '#f79a72'); px(x, y - 5, 2, 2, '#3f6b33'); crate(true);
      hand(x + 1, y + 3, 72, 70); return; }
    if (kind === 'harvest') { // 両手で株元をつかんで、まっすぐ抜き、低いまま運んで、かごにそっと置く
      cutVeg(g, poly, sp, 48, 80, 1.05, true); cutVeg(g, poly, sp, 100, 76, 1.05, true); crate(false);
      const up = sm((t - 0.6) / 1.2), mv = sm((t - 2.0) / 1.0), dn = sm((t - 3.0) / 0.8), x = E(74, 160, mv), y = E(80, 62, up) + dn * 22, rel = sm((t - 3.9) / 0.4);
      if (up > 0.05) { const rl = up * 14 * (1 - dn * 0.8); g.strokeStyle = '#d9d2b8'; g.lineWidth = 1; for (let r = -3; r <= 3; r += 2) { g.beginPath(); g.moveTo(x + r, y); g.quadraticCurveTo(x + r * 1.6 + Math.sin(t * 3 + r) * 1.5, y + rl * 0.6, x + r * 0.8, y + rl); g.stroke(); }
        if (dn < 0.1) for (let i = 0; i < 4; i++) { const ph = (t * 1.5 + i / 4) % 1; px(x - 3 + i * 2, y + rl + ph * 12, 1, 2, '#58a0a2'); } } // しずく
      cutVeg(g, poly, sp, x, y, 1.15); crate(true);
      hand(x + 7 + rel * 4, y - 5 - rel * 8, x - 7 - rel * 4, y - 5 - rel * 8); return; }
    // 植え付け：片手で苗をつまんで、粒をよけた穴へ差し込み、もう片方の手で粒を寄せる
    cutVeg(g, poly, sp, 48, 80, 1.05, true); cutVeg(g, poly, sp, 150, 74, 1.05, true);
    const dn = sm((t - 0.6) / 1.4), push = sm((t - 2.2) / 0.8), out = sm((t - 3.2) / 0.8), x = 100, y = E(50, 78, dn);
    if (dn > 0.95) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, r = 9 - push * 3; px(x + Math.cos(a) * r, y + 2 + Math.sin(a) * r * 0.4, 2, 2, '#c97a45'); }
    px(x - 3, y - 2, 6, 6, '#3a2a1a'); g.strokeStyle = '#d9d2b8'; g.lineWidth = 1; for (let r = -2; r <= 2; r += 2) { g.beginPath(); g.moveTo(x + r, y + 4); g.lineTo(x + r * 1.5, y + 10); g.stroke(); }
    poly([x, y - 2, x - 7, y - 8, x - 4, y - 11, x, y - 4], '#56913e'); poly([x, y - 2, x + 7, y - 9, x + 4, y - 12, x, y - 4], '#97c45a');
    hand(x + 2 + out * 10, y - 6 - out * 14, E(x - 30, x - 10, push) - out * 10, y + 4 - out * 10);
  } else if (kind === 'drain') {
    // 分離層の底の円すいから下りる管、ボールバルブ（赤いレバー）、下のバケツへヘドロが落ちる
    poly([40, 8, 150, 8, 110, 52, 80, 52], '#65727c'); poly([40, 8, 60, 8, 88, 52, 80, 52], '#93a0a6'); poly([132, 8, 150, 8, 110, 52, 104, 52], '#3f4b57');
    px(89, 52, 12, 22, '#3f4b57'); px(89, 52, 3, 22, '#93a0a6'); px(84, 62, 22, 10, '#262f3a'); px(84, 62, 22, 2, '#65727c');
    const open = sm((t - 0.5) / 0.6) * (1 - sm((t - 3.3) / 0.5)), a = -open * Math.PI / 2;
    g.save(); g.translate(95, 64); g.rotate(a); poly([0, -2, 26, -2, 26, 2, 0, 2], '#c9473a'); poly([0, -2, 26, -2, 26, -1, 0, -1], '#f79a72'); g.restore();
    px(91, 72, 8, 6, '#3f4b57');
    poly([66, 84, 124, 84, 120, 108, 70, 108], '#1c2024'); poly([66, 84, 124, 84, 123, 87, 67, 87], '#3a4046');
    const lv = Math.min(1, Math.max(0, (t - 0.8) / 2.6)); if (lv > 0) poly([69, 104 - lv * 14, 121, 104 - lv * 14, 120, 106, 70, 106], '#3d2b1f');
    if (open > 0.3) for (let i = 0; i < 14; i++) { const ph = (t * 2.6 + i / 14) % 1, y = 78 + ph * (24 - lv * 14); px(93 + Math.sin(i * 2 + t * 6) * 1.5, y, 3, 3, i % 3 ? '#5c4330' : '#3d2b1f'); }
    hand(95 + Math.cos(a) * 22, 64 + Math.sin(a) * 22);
  } else cutScene2(g, poly, kind, t, hand, sp);
}
// 2026-12-17 作業のアップを増やした：試験紙・粉まき・水換え・死んだ魚・量る・幼虫集め・種まき
function cutScene2(g, poly, kind, t, hand, sp) {
  const H = scpxHash, cl = u => Math.max(0, Math.min(1, u)), E = (a, b, u) => a + (b - a) * cl(u), sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  const tank = () => { poly([30, 46, 172, 40, 186, 96, 18, 104], '#9fadb3'); poly([36, 50, 166, 45, 178, 92, 26, 98], '#c3cecf'); poly([42, 54, 160, 50, 170, 88, 34, 93], '#123a49'); poly([42, 54, 160, 50, 163, 60, 40, 64], '#1b5262'); };
  const bars = () => { for (let i = 0; i <= 6; i++) { const u = i / 6; poly([30 + u * 142, 46 - u * 6, 31 + u * 142, 46 - u * 6, 19 + u * 167, 104 - u * 8, 18 + u * 167, 104 - u * 8], '#65727c'); } };
  const fish = (x, y, c) => poly([x - 7, y + 2, x, y - 2, x + 7, y + 1, x, y + 4], c || '#3f4e4a');
  const ripple = (x, y, r, a) => { g.globalAlpha = a; g.strokeStyle = '#cfe9ef'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, 7); g.stroke(); g.globalAlpha = 1; };
  if (kind === 'strip') { // 試験紙：水に浸す → 引き上げる → 色が出る → 色見本と並べて読む
    tank(); for (let i = 0; i < 5; i++) fish(60 + H(i + 400) * 90 + Math.sin(t * 1.2 + i) * 6, 70 + H(i + 401) * 14); bars();
    const dip = sm((t - 0.3) / 0.6) - sm((t - 1.4) / 0.5), go = sm((t - 2.3) / 0.8), x = E(112, 82, go), y = E(30, 62, dip);
    if (dip > 0.6) ripple(x, 66, 4 + (t * 8) % 6, 0.8);
    // 色見本（もう片方の手）
    poly([22, 22, 64, 20, 66, 46, 24, 48], '#eeeae0'); const ref = [['#f2e6a0', '#e8d070', '#d8b040', '#c89030', '#b06a20'], ['#f6dce8', '#eab0cc', '#d77aa5', '#c0507c', '#9a2c58'], ['#e6e0f0', '#c0b0dc', '#8a6fb8', '#6a4e98', '#4a3478']];
    ref.forEach((row, r) => row.forEach((c, i) => px(26 + i * 7, 25 + r * 7, 5, 5, c)));
    const rd = sm((t - 1.7) / 1.2), pads = ['#d8b040', '#d77aa5', '#8a6fb8'];
    px(x - 1, y - 22, 3, 28, '#f4f2ea'); pads.forEach((c, i) => px(x - 1, y - 2 + i * 3 - 12, 3, 2, zenMix('#f4f2ea', c, rd)));
    if (dip > 0.1 && t > 1.4) for (let i = 0; i < 2; i++) { const ph = (t * 2 + i / 2) % 1; px(x, y + 6 + ph * 14, 1, 2, '#9fd0dd'); } // しずく
    hand(x + 1, y - 18, 44, 50); return; }
  if (kind === 'dose') { // 粉まき：袋からすくって、水面の上で手首を返す。白い粉が水に広がる
    tank(); for (let i = 0; i < 4; i++) fish(70 + H(i + 410) * 80 + Math.sin(t + i) * 5, 72 + H(i + 411) * 12); bars();
    const cloud = cl((t - 2.3) / 1.6); if (cloud > 0) { g.globalAlpha = 0.45 * (1 - cloud * 0.4); g.fillStyle = '#dfe8e6'; g.beginPath(); g.ellipse(106, 70, 4 + cloud * 26, 2 + cloud * 7, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    poly([34, 26, 64, 24, 66, 60, 36, 62], '#e9e4d6'); poly([36, 40, 65, 38, 65, 46, 36, 48], '#7a9a6a'); poly([38, 24, 62, 22, 62, 28, 38, 30], '#3a3a32'); // 粉の袋
    const a1 = sm(t / 0.8), a2 = sm((t - 1.1) / 0.9), x = E(E(118, 50, a1), 110, a2), y = E(E(36, 26, a1), 34, a2) + Math.sin(cl((t - 0.7) / 0.5) * Math.PI) * 8, pour = sm((t - 2.0) / 0.4) * (1 - sm((t - 3.5) / 0.3));
    g.save(); g.translate(x, y); g.rotate(pour * 0.9); poly([-8, -2, 6, -4, 8, 4, -6, 6], '#aab3b9'); if (t > 1.0 && t < 3.4) poly([-7, 0, 5, -2, 5, 1, -6, 3], '#f4f3ee'); g.restore();
    if (pour > 0.3) for (let i = 0; i < 18; i++) { const ph = (t * 2 + i / 18) % 1; px(x - 6 + Math.sin(i * 7) * 3, y + 4 + ph * (68 - y), 1, 2, ph < 0.5 ? '#ffffff' : '#d8dedc'); }
    hand(x + 3, y + 4, 50, 58); return; }
  if (kind === 'wc') { // 水換え：ホースで新しい水を入れる。水面に輪が広がり、魚は奥へよける
    tank(); for (let i = 0; i < 5; i++) fish(50 + H(i + 420) * 40 - cl(t / 2) * 6, 70 + H(i + 421) * 14); bars();
    const hx = 122 + Math.sin(t * 1.3) * 2, hy = 30 + Math.sin(t * 0.9) * 1.5;
    g.strokeStyle = '#2f5a3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(196, 112); g.quadraticCurveTo(186, 44, hx + 4, hy + 2); g.stroke(); g.strokeStyle = '#4a7a58'; g.lineWidth = 1; g.beginPath(); g.moveTo(194, 110); g.quadraticCurveTo(184, 44, hx + 4, hy); g.stroke();
    px(hx - 4, hy - 2, 8, 6, '#3d6b4a'); px(hx - 4, hy - 2, 8, 1, '#6a9a78');
    if (t > 0.4 && t < 3.8) { for (let i = 0; i < 16; i++) { const ph = (t * 2.6 + i / 16) % 1; px(hx - 2 - ph * 8 + Math.sin(i * 5) * 1.5, hy + 4 + ph * (64 - hy), 2, 2, ph < 0.5 ? '#cfe9ef' : '#9fd0dd'); }
      for (let k = 0; k < 3; k++) ripple(hx - 10, 66, ((t * 10 + k * 6) % 18) + 2, 0.8 - ((t * 10 + k * 6) % 18) / 22); for (let i = 0; i < 5; i++) px(hx - 14 + H(i + Math.floor(t * 8) * 7) * 10, 62 + H(i + 3 + Math.floor(t * 8) * 7) * 5, 1, 1, '#ffffff'); }
    hand(hx + 2, hy + 6); return; }
  if (kind === 'corpse') { // 死んだ魚：網を入れてすくい、持ち上げて水を切る。生きている魚は離れていく
    tank(); for (let i = 0; i < 5; i++) fish(54 + H(i + 430) * 30 - t * 4, 72 + H(i + 431) * 14); const caught = t > 1.7;
    if (!caught) { poly([110, 62, 118, 59, 128, 61, 118, 65], '#c9cdc8'); px(124, 61, 1, 1, '#5a5f5c'); }
    bars();
    const a1 = sm(t / 1.0), a2 = sm((t - 1.0) / 0.7), a3 = sm((t - 1.8) / 1.0), rx = E(E(150, 120, a1), 118, a2) + a3 * 10, ry = E(E(30, 60, a1), 66, a2) - a3 * 38;
    if (a2 > 0.3 && a3 < 0.2) ripple(rx, 64, 10 + (t * 9) % 6, 0.7);
    g.strokeStyle = '#7a6a52'; g.lineWidth = 2; g.beginPath(); g.moveTo(rx + 10, ry + 2); g.lineTo(rx + 40, Math.min(96, ry + 30)); g.stroke(); // 柄
    if (a3 > 0.1) { poly([rx - 12, ry, rx + 12, ry, rx + 6, ry + 14, rx - 6, ry + 14], '#9fb0b8'); for (let i = -9; i <= 9; i += 3) px(rx + i * 0.8, ry + 1, 1, 12, '#7d8e96'); }
    if (caught) { poly([rx - 8, ry + 6, rx, ry + 3, rx + 9, ry + 5, rx, ry + 9], '#c9cdc8'); px(rx + 6, ry + 5, 1, 1, '#5a5f5c'); }
    g.strokeStyle = '#3b4a52'; g.lineWidth = 2; g.beginPath(); g.ellipse(rx, ry, 12, 4, 0, 0, 7); g.stroke();
    if (a3 > 0.6) for (let i = 0; i < 4; i++) { const ph = (t * 2 + i / 4) % 1; px(rx - 4 + i * 3, ry + 14 + ph * (62 - ry - 14), 1, 2, '#bfe3ee'); }
    hand(rx + 40, Math.min(96, ry + 30)); return; }
  if (kind === 'weigh') { // 量る：ばねばかりに尾を掛けた魚が暴れ、針が揺れて落ち着く
    tank(); for (let i = 0; i < 5; i++) fish(60 + H(i + 440) * 90 + Math.sin(t + i) * 5, 72 + H(i + 441) * 12); bars();
    const lift = sm(t / 0.8), hx = 100, hy = E(70, 20, lift), dk = Math.exp(-Math.max(0, t - 0.8) * 1.1), sw = Math.sin(t * 9) * dk;
    px(hx - 5, hy, 10, 24, '#e0b83a'); px(hx - 5, hy, 10, 2, '#f2d870'); px(hx - 3, hy + 4, 6, 16, '#f6f2e2'); for (let i = 0; i < 6; i++) px(hx - 3, hy + 5 + i * 3, 2, 1, '#3b3f42');
    px(hx - 3, hy + 13 + sw * 5, 6, 1, '#c24a32'); px(hx, hy + 24, 1, 6, '#3b3f42');
    g.save(); g.translate(hx, hy + 30); g.rotate(sw * 0.35); g.scale(1.35, 1.35); poly([-1, 0, 1, 0, 5, 5, 6, 22, 3, 30, -3, 30, -6, 22, -5, 5], '#9aa8ae'); poly([-1, 0, 1, 0, 5, 5, 4, 22, 0, 30, -1, 22], '#c9d2d6'); poly([-5, 0, 5, 0, 1, 4, -1, 4], '#6c7a80'); px(-2, 25, 2, 2, '#1c2024'); g.restore();
    if (t > 1) for (let i = 0; i < 3; i++) { const ph = (t * 1.6 + i / 3) % 1; px(hx - 1 + i, hy + 72 + ph * 10, 1, 2, '#bfe3ee'); }
    px(hx, hy - 6, 22, 2, '#5b6670'); px(hx, hy - 6, 1, 6, '#5b6670'); // 吊り手の棒（手は横から持つ。腕で魚を隠さないように）
    hand(hx + 24, hy - 5); return; }
  if (kind === 'bsf') { // 幼虫集め：箱から幼虫をすくって、緑のバケツへ
    poly([10, 50, 150, 46, 158, 108, 4, 108], '#22282b'); poly([16, 54, 144, 50, 150, 108, 10, 108], '#4a3524');
    for (let i = 0; i < 70; i++) { const x = 18 + H(i + 500) * 124, y = 58 + H(i + 501) * 46, w = Math.sin(t * 4 + i) > 0 ? 1 : 0; px(x + w, y, 4, 2, '#e8dcb0'); px(x + w, y, 1, 2, '#3b2f22'); }
    poly([152, 62, 188, 60, 186, 108, 156, 108], '#4f7a3a'); poly([152, 62, 188, 60, 188, 64, 152, 66], '#6f9a52'); const fill = cl(t / 4); px(156, 66 - fill * 3, 30, 3, '#e8dcb0');
    const u = (t % 2) / 2, x = u < 0.35 ? E(70, 80, u / 0.35) : u < 0.7 ? E(80, 168, (u - 0.35) / 0.35) : 168, y = u < 0.2 ? E(48, 70, u / 0.2) : u < 0.35 ? 70 : u < 0.7 ? E(70, 46, (u - 0.35) / 0.35) : 46;
    const tip = u > 0.7 ? sm((u - 0.7) / 0.1) : 0; g.save(); g.translate(x, y); g.rotate(tip * 1.1); poly([-10, -2, 8, -4, 10, 4, -8, 6], '#8d9297'); if (u > 0.3 && u < 0.8) for (let i = 0; i < 4; i++) px(-6 + i * 3, -3, 3, 2, '#e8dcb0'); g.restore();
    if (u > 0.75) for (let i = 0; i < 4; i++) { const ph = ((u - 0.75) * 4 + i * 0.2) % 1; px(x - 4 + i * 2, y + 6 + ph * 14, 3, 2, '#e8dcb0'); }
    hand(x + 8, y + 6); return; }
  if (kind === 'sow') { // 種まき：苗のトレーの穴に、一粒ずつ落としていく
    poly([20, 44, 178, 40, 188, 106, 8, 108], '#1c2024'); const cell = i => { const c = i % 8, r = Math.floor(i / 8); return [36 + c * 17 - r * 2, 52 + r * 13]; };
    const n = Math.max(0, Math.min(32, Math.floor((t - 0.3) * 4)));
    for (let i = 0; i < 32; i++) { const [x, y] = cell(i); px(x, y, 13, 10, '#2c3236'); px(x + 1, y + 1, 11, 8, '#4a3524'); px(x + 1, y + 1, 11, 1, '#5e4430'); if (i < n) px(x + 6, y + 4, 2, 2, '#efe6c8'); }
    poly([2, 74, 26, 72, 30, 104, 6, 106], '#f2efe6'); poly([6, 80, 26, 78, 27, 92, 7, 94], '#7ab85a'); // 種の袋
    const [cx, cy] = cell(Math.min(31, n)), bob = Math.abs(Math.sin(t * Math.PI * 4)) * 3, x = cx + 7, y = cy - 10 - bob;
    if (bob < 1) px(x - 1, y + 4, 2, 2, '#efe6c8');
    hand(x + 2, y + 2, 18, 88); return; }
}
function cutDraw(now) {
  cutEnsure(); const c = CUT.cv; if (!c) return; const k = ROBOT.cut;
  if (!k || !rbOn(S) || now - k.t0 > 4.6) { if (k && now - k.t0 > 4.6) ROBOT.cut = null; c.style.opacity = '0'; return; }
  const vis = document.getElementById('cd-vis'), wrap = ZEN.wrap; if (!wrap) return;
  const ch = wrap.clientHeight, cw = Math.round(ch * CUT.W / CUT.H), dpr = Math.min(2, devicePixelRatio || 1);
  if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; }
  c.style.top = wrap.offsetTop + 'px'; c.style.opacity = now - k.t0 > 4.1 ? '0' : '1';
  const g = CUT.og, t = now - k.t0, W = CUT.W, H = CUT.H;
  const poly = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  // 奥：ハウスの屋根の骨と、暗いフィルム
  const nt = typeof ZG === 'object' ? ZG.n || 0 : 0, dk = (day, night) => zenMix(day, night, nt); // 昼は明るいフィルム、夜は暗く
  g.fillStyle = dk('#b9c8cb', '#1b2427'); g.fillRect(0, 0, W, H); poly([0, 0, W, 0, W, 30, 0, 44], dk('#d6e1e2', '#263236'));
  for (let i = 0; i < 6; i++) poly([20 + i * 34, 0, 23 + i * 34, 0, 10 + i * 40, 44, 7 + i * 40, 44], dk('#8a9a9f', '#33424a'));
  let sx = 140, sy = 30, tilt = 0; const hand = (x, y, x2, y2) => { sx = x; sy = y; CUT.hands = x2 != null ? [[x, y], [x2, y2]] : [[x, y]]; };
  if (k.kind === 'feed') {
  // IBCの上の口を斜め上から：白い縁、籠の格子、水面
  poly([30, 46, 172, 40, 186, 96, 18, 104], '#9fadb3'); poly([36, 50, 166, 45, 178, 92, 26, 98], '#c3cecf');
  poly([42, 54, 160, 50, 170, 88, 34, 93], '#123a49'); poly([42, 54, 160, 50, 163, 60, 40, 64], '#1b5262');
  for (let i = 0; i <= 6; i++) { const u = i / 6; poly([30 + u * 142, 46 - u * 6, 31 + u * 142, 46 - u * 6, 19 + u * 167, 104 - u * 8, 18 + u * 167, 104 - u * 8], '#65727c'); }
  // 餌：手（すくい）から粒の筋が落ち、水面に散る
  tilt = Math.min(1, Math.max(0, (t - 0.6) / 0.6)), pour = t > 1 && t < 3;
  sx = 140 - tilt * 6; sy = 30 + tilt * 4;
  if (pour) for (let i = 0; i < 22; i++) { const ph = ((t * 2.2 + i / 22) % 1), x = sx - 6 - ph * 22 + Math.sin(i * 3) * 4, y = sy + 6 + ph * 40; g.fillStyle = '#a8743a'; g.fillRect(x | 0, y | 0, 1, 1); }
  const nP = Math.min(40, Math.round(Math.max(0, t - 1.1) * 20)); for (let i = 0; i < nP; i++) { const x = 70 + scpxHash(i + 900) * 70, y = 62 + scpxHash(i + 901) * 20; g.fillStyle = '#c98a3a'; g.fillRect(x | 0, y | 0, 1, 1); }
  // 魚：粒に寄ってきて、水面を割って口を開ける（暗い背と、跳ねる白）
  for (let i = 0; i < 9; i++) { const ph = t - 1.3 - i * 0.18; if (ph < 0) continue; const x = 74 + scpxHash(i + 950) * 66 + Math.sin(t * 3 + i) * 3, y = 72 + scpxHash(i + 960) * 14, up = Math.max(0, Math.sin(ph * 4));
    poly([x - 7, y + 2, x, y - 2 - up * 2, x + 7, y + 1, x, y + 4], '#3f4e4a'); if (up > 0.6) { g.fillStyle = '#dfe6e3'; g.fillRect((x - 3) | 0, (y - 3) | 0, 6, 1); g.fillRect((x - 5) | 0, (y - 1) | 0, 1, 1); g.fillRect((x + 5) | 0, (y - 1) | 0, 1, 1); } }
  } else cutScene(g, poly, k.kind, t, hand, k.sp);
  if (k.kind === 'feed') { poly([sx - 8, sy - 2 + tilt * 3, sx + 6, sy - 4, sx + 8, sy + 4, sx - 6, sy + 6 + tilt * 4], '#aab3b9'); poly([sx - 7, sy + tilt * 3, sx + 5, sy - 2, sx + 5, sy + 1, sx - 6, sy + 3 + tilt * 3], '#a8743a'); }
  cutRobot(g, poly, CUT.hands && CUT.hands.length ? CUT.hands : [[sx - 3, sy + 4]]); CUT.hands = null;
  // 上下の黒い帯（映画のように）
  g.fillStyle = '#000'; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
  const G = CUT.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(CUT.off, 0, 0, c.width, c.height);
}
(function cutLoop() { requestAnimationFrame(cutLoop); if (!S || !CARDS.on) return; try { cutDraw(performance.now() / 1000); } catch (e) { console.warn(e); } })();

// ---- 聞く札（日付の下） ----
const RB_TIMES = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
function rbCss() { if (document.getElementById('rbcss')) return; const st = document.createElement('style'); st.id = 'rbcss'; st.textContent = `
body.cards .c-date .sp5 { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(6, 1fr); } body.cards .c-date .sp5 button { white-space: nowrap; padding: 5px 2px; }
body.cards .c-date .e .m { color: #e6e9ea; font-size: 13px; }
body.cards .c-ask { border-color: #4a5258; background: #161a1d; padding: 8px 10px; display: grid; grid-template-columns: 30px 1fr; gap: 0 8px; }
body.cards .c-ask[hidden] { display: none; }
body.cards .c-ask .face { width: 32px; height: 32px; image-rendering: pixelated; image-rendering: crisp-edges; grid-row: 1 / span 9; align-self: start; }
body.cards .c-ask .more { font-size: 10px; color: #8a949b; margin-left: 4px; }
body.cards .c-ask .q { font-size: 13px; line-height: 1.4; margin-bottom: 4px; } body.cards .c-ask .fact { font-size: 11px; color: #9aa3a9; } body.cards .card .rbtip { display: inline; margin: 0 0 0 6px; padding: 0; min-height: 0; height: auto; width: auto; border: 0 !important; box-shadow: none !important; background: none !important; font-weight: normal; line-height: inherit; color: #8fc9d8; font-size: 12px; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
body.cards .c-ask .hrs { display: grid; grid-template-columns: repeat(8, 1fr); gap: 3px; margin-bottom: 5px; }
body.cards .c-ask .row.dd { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); } body.cards .c-ask .row.dd.dd4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } body.cards .c-ask .row.dd.dd5 { grid-template-columns: repeat(5, minmax(0, 1fr)); } body.cards .c-ask .row.dd button { padding: 4px 0; font-size: 12px; white-space: nowrap; }
body.cards .c-ask .row.stp { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; flex-wrap: nowrap; } body.cards .c-ask .row.stp .num { white-space: normal; }
body.cards .c-ask .row { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 5px; align-items: center; font-size: 12px; }
body.cards .c-ask button { background: #23292d; border: 1px solid #3d464c; color: #e2e6e9; border-radius: 6px; padding: 4px 2px; font: 700 11px var(--f-num, ui-monospace, monospace); }
body.cards .c-ask .row button { padding: 3px 10px; font-size: 13px; }
body.cards .c-ask button[aria-pressed="true"] { background: #ffc864; color: #1a1608; border-color: #ffc864; }
body.cards .c-ask .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; } body.cards .c-ask .opts button { padding: 7px; font-size: 12px; }
body.cards .c-ask .opts button.go { background: #ffc864; color: #1a1608; border-color: #ffc864; }
body.cards .c-ask .eqs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; max-height: 46vh; overflow-y: auto; } body.cards .c-ask .eqs button { text-align: left; padding: 5px 7px; display: grid; grid-template-columns: 1fr auto; gap: 0 4px; } body.cards .c-ask .eqs b { font-size: 12px; } body.cards .c-ask .eqs i { font-style: normal; font-size: 11px; grid-row: 1; grid-column: 2; } body.cards .c-ask .eqs small { grid-column: 1 / -1; font-size: 10px; color: #9aa3a9; line-height: 1.3; } body.cards .c-ask .eqs button[aria-pressed="true"] small { color: inherit; }
body.cards .c-ask .num { font: 700 14px var(--f-num, ui-monospace, monospace); min-width: 44px; text-align: center; }
body.cards .c-ask .sps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 5px; } body.cards .c-ask .sps button { padding: 5px 2px; font-size: 12px; } body.cards .c-ask .sps small { display: block; font-size: 10px; font-weight: 400; opacity: .8; }
body.cards .c-ask .sps.bedsel { grid-template-columns: repeat(4, 1fr); } body.cards .c-ask .sps.bedsel button[aria-pressed="false"] small { opacity: .5; }
body.cards .c-ask label.q2 { display: flex; gap: 5px; align-items: center; font-size: 11px; color: #9aa3a9; margin: 0 0 5px; }
`; document.head.appendChild(st); }
function rbGuidePct(S) { const al = S.fish.filter(f => !f.dead); if (!al.length) return RB_PCTS[0]; const r = al.reduce((t, f) => t + rationOf(f), 0) / al.reduce((t, f) => t + f.w, 0) * 100; return RB_PCTS.filter(p => p <= r).pop() || RB_PCTS[0]; }
function rbEditInit(S) { const R = rbOf(S); ROBOT.edit = { times: (R.feedT || [8, 17]).slice(), g: R.feedT ? Math.max(1, Math.round(S.feederG || 1)) : 1, u: !R.feedU || R.feedU === 'auto' ? 'size' : R.feedU, p: R.feedPct || 3, tab: (R.feedTab || FEED_BANDS.map(() => R.feedPct || 3)).slice() }; /* 餌は例外：はじめから目安の量（2026-12-11 作者OK。最小のままだと飢え死にした） */ }
// 質問の枠：層ごとの質問は rbAskHtml(['id', …], S2 => html) で RB_ASK に入れる（2026-12-13 整理：前は各層が rbHtml を包んでいた）
const RB_ASK = {};
function rbAskHtml(ids, fn) { for (const id of ids) RB_ASK[id] = fn; }
function rbHtml(S) {
  const R = rbOf(S), a = R.asks[0]; if (!a) return '';
  if (RB_ASK[a.id]) return RB_ASK[a.id](S);
  const guide = () => { const al = S.fish.filter(f => !f.dead); if (!al.length) return ''; const w = al.reduce((t, f) => t + f.w, 0), r = al.reduce((t, f) => t + rationOf(f), 0); return `<br>一般に、1日に食べる量は小さい魚ほど体重に対して多く、大きい魚ほど少ない。水が冷たいと食べる量は減る。食べ残しは水を汚す`; }; /* 2026-12-13 目安の%（答え）は言わない */
  const n = S.fish.filter(f => !f.dead).length, bio = rbBio(S), more = rbTipLink(a.id) + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  const head = `<img class="face" src="${rbFace()}" alt="ロボ">`;
  const editor = () => { const E = ROBOT.edit; return `<div><div class="hrs">${RB_TIMES.map(h => `<button data-rbt="${h}" aria-pressed="${E.times.includes(h)}">${h}</button>`).join('')}<button disabled style="opacity:.5">時</button></div>
    <div class="row">量は <button data-rbu="size" aria-pressed="${E.u === 'size'}" style="width:auto;padding:0 12px;white-space:nowrap">大きさ別</button><button data-rbu="pct" aria-pressed="${E.u === 'pct'}" style="width:auto;padding:0 12px;white-space:nowrap">体重の%で</button><button data-rbu="g" aria-pressed="${E.u === 'g'}" style="width:auto;padding:0 12px;white-space:nowrap">gで</button></div>
    ${E.u === 'size' ? `${FEED_BANDS.map((b, i) => `<div class="row"><span style="min-width:5.5em">${b[1]}<small style="opacity:.7">（${S.fish.filter(f => !f.dead && feedBand(f.wW ?? f.w) === i).length}匹）</small></span> 体重の <button data-rbz="${i}:-1">−</button><span class="num">${rbPctStr(E.tab[i])}</span><button data-rbz="${i}:1">＋</button></div>`).join('')}<div class="row">いまの魚なら1回${rbTabG(S, E.tab, E.times.length)}g・1日${(v => v < 10 ? v.toFixed(1) : Math.round(v))(rbTabG(S, E.tab, 1))}g（毎週量るたびに合わせる）</div>` : E.u === 'pct' ? `<div class="row">1日 体重の <button data-rbp="-1">−</button><span class="num">${rbPctStr(E.p)}</span><button data-rbp="1">＋</button> ＝1回${rbPctG(S, rbOf(S), E.p, E.times.length)}g</div>` : `<div class="row">1回 <button data-rbg="-1">−</button><span class="num">${E.g}g</span><button data-rbg="1">＋</button> 1日${E.g * E.times.length}g</div>`}</div>`; };
  if (a.id === 'feed') { if (!ROBOT.edit) rbEditInit(S);
    return head + `<div class="q">魚の餌、何時にどれだけにしますか？${more}<div class="fact">魚${n}匹・${rbKg(bio)}／餌の在庫 ${rbKg((S.inv.feed || 0) + (S.feederStock || 0))}${guide()}</div></div>` + editor() +
      `<div class="opts"><button class="go" data-rb="feedok">これで頼む</button><button data-rb="later">今はやらない</button></div>`; }
  if (a.id === 'weigh') { const tm = (R.feedT || []).map(h => h + '時').join('・');
    if (ROBOT.edit) return head + `<div class="q">餌の時刻と量は？${more}<div class="fact">${n}匹・${rbKg(a.bio)}（7日前 ${rbKg(a.prev)}）${guide()}</div></div>` + editor() + `<div class="opts"><button class="go" data-rb="feedok">これで頼む</button><button data-rb="cancel">やめる</button></div>`;
    return head + `<div class="q">魚を量りました。餌はこのままにしますか？${more}<div class="fact">${a.n}匹・${rbKg(a.bio)}（7日前 ${rbKg(a.prev)}）／餌 ${tm || 'なし'} ${rbFeedTxt(S, R)}${rbHunger(S) ? '<br>' + rbHunger(S) : ''}${guide()}</div></div>
      <label class="q2"><input type="checkbox" id="rbquiet"> 次回から結果だけ知らせて</label>
      <div class="opts">${/やせて/.test(rbHunger(S)) ? '<button class="go" data-rb="change">変える</button><button data-rb="keep">このまま</button>' : '<button class="go" data-rb="keep">このまま</button><button data-rb="change">変える</button>'}</div>`; }
  if (a.id === 'plant') { const empt = rbEmpty(S); if (!empt.length) { R.asks.shift(); return ''; }
    // ベッドごとに作物を決める（2026-12-12：「2レタス2トマト2チャード2空心菜」が1回で決められなかった）。作物を選んでからベッドを押すと、そのベッドがその作物になる
    if (!ROBOT.pe || !ROBOT.pe.map) { const map = {}; empt.forEach(i => { const sp = (R.plan && R.plan[i]) || (R.lastSp || [])[i]; if (sp && PLANT[sp]) map[i] = sp; }); ROBOT.pe = { map, sp: null, how: 'seed' }; }
    const pe = ROBOT.pe; pe.how = 'seed'; for (const k in pe.map) if (!empt.includes(+k)) delete pe.map[k];
    const sps = Object.keys(PLANT), cost = sp => rbSowCost(S, sp), tot = Object.values(pe.map).reduce((t, sp) => t + cost(sp), 0), nSet = Object.keys(pe.map).length;
    return head + `<div class="q">ベッドが${empt.length}台空いています。何を植えますか？${more}<div class="fact">所持金 ¥${Math.round(S.money).toLocaleString()}／種：苗床にまいて、育ったら植える（その間ベッドは空く）<br>作物を選んでから、ベッドを押す</div></div>
      <div><div class="sps">${sps.map(sp => `<button data-rbsp="${sp}" aria-pressed="${pe.sp === sp}">${PLANT[sp].short}<small>${plantNOf(S, sp)}株 ¥${cost(sp).toLocaleString()}・${rbSowOf(sp)[1]}日</small></button>`).join('')}</div>
      <div class="sps bedsel">${empt.map(i => `<button data-rbbed="${i}" aria-pressed="${!!pe.map[i]}">ベッド${i + 1}<small>${pe.map[i] ? PLANT[pe.map[i]].short : '空けておく'}</small></button>`).join('')}</div>
      ${pe.sp ? `<div class="row"><button data-rbbed="all" style="width:auto;padding:0 12px">空いているベッドを全部${PLANT[pe.sp].short}に</button></div>` : ''}
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から空いたら、そのベッドに同じものを植えて</label></div>
      <div class="opts"><button class="go" data-rb="plantok"${nSet ? '' : ' disabled'}>${nSet ? `${nSet}台にまいて（¥${tot.toLocaleString()}）` : 'ベッドを選んでください'}</button><button data-rb="later">今は空けておく</button></div>`; }
  if (a.id === 'strip') { if (!ROBOT.de) ROBOT.de = { d: R.stripD || 1 };
    return head + `<div class="q">試験紙は何日おきに測りますか？${more}<div class="fact">pH・KH・亜硝酸・硝酸が分かる（アンモニアは出ない）／残り${S.inv.strip || 0}枚／測るのは9時</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '日おき')}
      <div class="opts"><button class="go" data-rb="stripok">これで頼む</button><button data-rb="later">今はやらない</button></div>`; }
  if (a.id === 'buystrip') return head + `<div class="q">試験紙がなくなりました。買いますか？${more}<div class="fact">6項目試験紙（25枚）¥2,200／所持金 ¥${Math.round(S.money).toLocaleString()}</div></div>
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から切れたら買って</label>
      <div class="opts"><button class="go" data-rb="buystripok">買って</button><button data-rb="later">今は買わない</button></div>`;
  if (a.id === 'corpse') { const n = S.fish.filter(f => f.dead).length; if (!n) { R.asks.shift(); return ''; }
    return head + `<div class="q">魚が${n}匹死んでいます。回収しますか？${more}<div class="fact">生きている魚 ${S.fish.filter(f => !f.dead).length}匹</div></div>
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から見つけたらすぐ回収して</label>
      <div class="opts"><button class="go" data-rb="corpseok">回収して</button><button data-rb="later">そのまま</button></div>`; }
  if (a.id === 'sell') { const big = bigFish(S); if (!big.length) { R.asks.shift(); return ''; } const yen = big.reduce((t, f) => t + fishSp(f).sell(f.w), 0), minW = fishSp(big[0]).sellMinW;
    return head + `<div class="q">${minW}gを超えた魚が${big.length}匹います。売りますか？${more}<div class="fact">出荷すると ¥${yen.toLocaleString()}／生きている魚 ${rbAlive(S)}匹${typeof keepFact === 'function' ? keepFact(S) : ''}</div></div>${typeof keepStep === 'function' ? keepStep(S) : ''}
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から${minW}gを超えたら売って</label>
      <div class="opts"><button class="go" data-rb="sellok">売って</button><button data-rb="later">今は売らない</button></div>`; }
  if (a.id === 'restock') { if (!ROBOT.de) ROBOT.de = { d: 10 }; const it = SHOP.find(x => x.id === rbFryId(S)) || { price: 0, name: '稚魚', what: '' };
    return head + `<div class="q">魚がいま${rbAlive(S)}匹です。稚魚を買い足しますか？${more}<div class="fact">${it.name.replace(' 10匹', '')}（${it.what}）10匹 ¥${it.price.toLocaleString()}／所持金 ¥${Math.round(S.money).toLocaleString()}</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '匹')}
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から${rbAlive(S) + ROBOT.de.d}匹を切ったら、その数まで買い足して</label>
      <div class="opts"><button class="go" data-rb="restockok">${ROBOT.de.d}匹 買って（¥${(it.price * ROBOT.de.d / 10).toLocaleString()}）</button><button data-rb="later">今は買わない</button></div>`; }
  if (a.id === 'wc') { if (!ROBOT.de) ROBOT.de = { d: R.wcD || a.sug || 30 }; /* 2026-12-15 初めは月1回（アクアポニックスは栄養が抜けるので、ふだんはほとんど換えない。前は1日おき） */ /* いまの設定から始める（勧めた数字に引っぱられないように） */
    return head + `<div class="q">${a.no3 ? `硝酸が${a.no3 >= STRIP_STEPS.no3[STRIP_STEPS.no3.length - 1] ? `${a.no3}mg/L以上（目盛りのいちばん上）` : a.no3 + 'mg/L'}です。いまの水換えは${R.wcD ? `${R.wcD}日おき` : 'なし'}。` : ''}水換えは何日おきにしますか？${more}<div class="fact">1回に4分の1（約${Math.round(S.vol * 0.25)}L）を水道水に換える／11時<br>1回にカルキ抜き1回分を使う（残り${S.inv.dechlor || 0}回）。水と一緒に、溶けているカリ・鉄・硝酸も4分の1減る</div></div>
      ${rbStepper('rbs', ROBOT.de.d ? ROBOT.de.d + '日おき' : 'しない')}
      <div class="opts"><button class="go" data-rb="wcok">これで頼む</button><button data-rb="wcno">水換えはしない</button><button data-rb="later">今は決めない</button><button data-rb="wcquiet">もう聞かない</button></div>`; }
  if (a.id === 'heat') { if (!ROBOT.de) { const F0 = S.fish.find(f => !f.dead), sp0 = F0 && fishSp(F0), top = sp0 && sp0.aT ? sp0.aT[2] : 24; ROBOT.de = { d: Math.min(R.heat != null ? R.heat : Math.min(24, Math.round(S.heaterSet)), top) }; } /* 2026-12-13 魚がよく食べる上限より上を勧めない（前のステージの25℃のままニジマスを入れて全滅した） */ /* ヒーターも例外：はじめは24℃（26℃のままだと温帯は電気代で破産した） */
    return head + `<div class="q">${S.ich ? '魚の体に白い点があります（白点病）。' : ''}ヒーターは何℃にしますか？${more}<div class="fact">いまの水温 ${S.T.toFixed(1)}℃／ハウスの中 ${Math.round(roomT(S))}℃／外 ${Math.round(outdoorT(S))}℃${(() => { const F = S.fish.find(f => !f.dead), sp = F && fishSp(F), u = S.uri && S.uri.prev; return (sp && sp.aT ? `<br>${sp.name}は${sp.aT[0]}℃を切ると食べず、${sp.aT[1]}〜${sp.aT[2]}℃でよく食べる。${sp.tOk[1]}℃を超えると弱り、${sp.tLethal[1]}℃で死ぬ` : '') + (sp && ROBOT.de && ROBOT.de.d > sp.tOk[1] ? `<br><b style="color:#e07a6a">${ROBOT.de.d}℃は${sp.name}には熱すぎる</b>` : '') + (u && u.elec != null ? `／先月の電気代 ¥${Math.round(u.elec).toLocaleString()}` : ''); })()}</div></div>
      <div class="row"><button data-rbh="-1">−</button><span class="num">${ROBOT.de.d ? ROBOT.de.d + '℃' : '切'}</span><button data-rbh="1">＋</button></div>
      <div class="opts"><button class="go" data-rb="heatok">これで頼む</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id.startsWith('buy_')) { const inv = a.id.slice(4), it = SHOP.find(x => x.id === RB_BUY[inv]); if (!it) { R.asks.shift(); return ''; }
    const left = inv === 'feed' ? `残り${rbKg((S.inv.feed || 0) + (S.feederStock || 0))}` : inv === 'nh3test' || inv === 'dechlor' ? `残り${S.inv[inv] || 0}回` : `残り${Math.round(S.inv[inv] || 0)}g`;
    return head + `<div class="q">${it.name.replace(/ [0-9.]+k?g$/, '')}が足りません。買いますか？${more}<div class="fact">${it.name} ¥${it.price.toLocaleString()}／${left}／所持金 ¥${Math.round(S.money).toLocaleString()}</div></div>
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から足りなくなったら買って</label>
      <div class="opts"><button class="go" data-rb="buyok">買って</button><button data-rb="later">今は買わない</button></div>`; }
  if (a.id === 'powder') { if (!ROBOT.pe) ROBOT.pe = R.pw && R.pw.kind ? { kind: R.pw.kind, d: R.pw.d, m: R.pw.m || 1 } : { kind: 'lime', d: 1, m: 1 }; const pe = ROBOT.pe, T = S.test;
    return head + `<div class="q">KHを支える粉は、何を何日おきに入れますか？${more}<div class="fact">${T ? `前回の試験紙 KH ${T.kh}・pH ${T.ph}` : 'まだ試験紙で測っていません'}／1すくい＝消石灰${limeG(S)}g・炭酸カリウム${potashG(S)}g（水${Math.round(S.cap)}Lで KH 約1°dH 上がる量）</div></div>
      <div class="row dd dd4">${[['', '入れない'], ['lime', '消石灰'], ['k2co3', '炭酸カリウム'], ['alt', '交互に']].map(([k, t]) => `<button data-rbk="${k}" aria-pressed="${pe.kind === k}">${t}</button>`).join('')}</div>
      ${pe.kind ? rbStepper('rbps', pe.d + '日おき') + `<div class="row dd dd4">1回に ${[1, 2, 3].map(m => { const g = k => Math.round((k === 'lime' ? limeG(S) : potashG(S)) * m), gt = pe.kind === 'alt' ? `${g('lime')}g／${g('k2co3')}g` : `${g(pe.kind)}g`; return `<button data-rbpm="${m}" aria-pressed="${(pe.m || 1) === m}">${m}すくい<small style="display:block;font-size:11px;opacity:.75">${gt}</small></button>`; }).join('')}</div>` : ''}
      <div class="opts"><button class="go" data-rb="powderok">これで頼む</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id === 'iron') { if (!ROBOT.de) ROBOT.de = { d: R.feD || 1 };
    return head + `<div class="q">鉄キレートは何日おきに入れますか？${more}<div class="fact">1回${ironG(S)}g／残り${(S.inv.fe || 0).toFixed(1)}g</div></div>
      ${rbStepper('rbs', ROBOT.de.d ? ROBOT.de.d + '日おき' : '入れない')}
      <div class="opts"><button class="go" data-rb="ironok">これで頼む</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id === 'bsf') { const ok = bsfReady(S), k = bsfKeep(S); if (!ok && !(ROBOT.de && ROBOT.de.bk)) { R.asks.shift(); return ''; }
    return head + `<div class="q">ミズアブの幼虫が${Math.round(S.bsf.larvae)}gたまりました。集めて魚の餌にしますか？${more}<div class="fact">${ok ? `${k}gは種として残す／集めるのは${Math.round(S.bsf.larvae - k)}g（乾かすと餌 約${Math.round((S.bsf.larvae - k) * 0.35)}g）` : `${k}g残すなら、あと${Math.ceil(k + 30 - S.bsf.larvae)}g育ってから集める`}／多く残すほど食べる口が多く、餌がたまりにくい</div></div>
      ${rbKeepRow(S)}
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から、${k}gを残して、それより30g増えたら集めて</label>
      <div class="opts"><button class="go" data-rb="bsfok">${ok ? '集めて' : 'これで頼む'}</button><button data-rb="later">今はそのまま</button></div>`; }
  if (a.id === 'frass') { if (!S.bsf || S.bsf.frass <= BSF_FRASS_BED + 50) { R.asks.shift(); return ''; } const kg = (S.bsf.frass - BSF_FRASS_BED) / 1000;
    return head + `<div class="q">ミズアブの箱の底に糞砂（フンと食べかす）が${(S.bsf.frass / 1000).toFixed(1)}kgたまりました。ふるって取り出しますか？${more}<div class="fact">取り出すのは${kg.toFixed(1)}kg（敷き床に${BSF_FRASS_BED}gは残す）／肥料として ¥${Math.round(kg * BSF_FRASS_YEN).toLocaleString()} で売れる／ためたままだと箱が浅くなって、あふれやすい</div></div>
      <label class="q2"><input type="checkbox" id="rbsame"> 次回から、たまったら取り出して</label>
      <div class="opts"><button class="go" data-rb="frassok">取り出して</button><button data-rb="later">今はそのまま</button></div>`; }
  if (a.id === 'fan') { if (!ROBOT.de) ROBOT.de = { d: R.fan != null ? S.fanSet : 10 };
    return head + `<div class="q">冷却ファンは水温何℃から回しますか？${more}<div class="fact">いまの水温 ${S.T.toFixed(1)}℃</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '℃から')}
      <div class="opts"><button class="go" data-rb="fanok">これで頼む</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id === 'bolt') { const bl = rbBolted(S).filter(i => !S.plants[i].rbBoltSeen); if (!bl.length) { R.asks.shift(); return ''; }
    const ps = bl.map(i => S.plants[i]), by = {}; ps.forEach(p => { const k = PLANT[p.sp].short; by[k] = (by[k] || 0) + 1; });
    const g = Math.round(ps.reduce((a, p) => a + p.g, 0) / ps.length * 100), q = Math.round(ps.reduce((a, p) => a + p.q, 0) / ps.length), small = ps.filter(p => p.g < (PLANT[p.sp].type === 'cut' ? 0.9 : 0.6)).length;
    return head + `<div class="q">ベッド${bl.map(i => i + 1).join('・')}の${Object.entries(by).map(([k, n]) => k + n + '株').join('・')}がとう立ちしています。抜きますか？${more}<div class="fact">育ち 平均${g}％・品質 平均${q}${small ? `／${small}株は小さくて売れない` : ''}／明るい時間 1日${S.eq.led && S.ledOn ? (S.eq.timer ? ((S.ledTo - S.ledFrom + 24) % 24 || 24) : 24) : Math.round(dayLength(S))}時間</div></div>
      <label class="q2"><input type="checkbox" id="rbsame"> 次からとう立ちしたらすぐ抜いて</label>
      <div class="opts"><button class="go" data-rb="boltok">抜いて</button><button data-rb="boltwait">育ちきるまで待つ</button></div>`; }
  if (a.id === 'cool') { if (!ROBOT.de) ROBOT.de = { d: R.cool != null ? S.coolSet : 5 };
    return head + `<div class="q">井戸水クーラーは水温何℃を超えたら冷やしますか？${more}<div class="fact">いまの水温 ${S.T.toFixed(1)}℃／地下水 約${Math.round(gwT(S))}℃（これより冷たくはならない）／ポンプ150W</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '℃を超えたら')}
      <div class="opts"><button class="go" data-rb="coolok">これで頼む</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id === 'led') { if (!ROBOT.de) ROBOT.de = { d: S.ledOn ? (S.ledFrom ?? 0) : 0, d2: S.ledOn ? (S.ledTo ?? 0) : 0, on: S.ledOn !== false }; /* タイマーの既定は0時〜0時＝つけっぱなし */
    const D = ROBOT.de, hrs = D.d === D.d2 ? 24 : (D.d2 - D.d + 24) % 24;
    return head + `<div class="q">ベッドのLEDは${S.eq.timer ? '何時から何時までつけますか？' : 'つけますか？（タイマーが無いので、つけたらつけっぱなし）'}${more}<div class="fact">${bedLedN(S)}台・${BED_LED_W * bedLedN(S)}W／今日の日の長さ ${dayLength(S).toFixed(1)}時間</div></div>
      ${S.eq.timer ? `<div class="row dd dd5"><span>点灯</span></div>${rbStepper('rbs', D.d + '時')}<div class="row dd dd5"><span>消灯</span></div>${rbStepper('rbs2', D.d2 + '時（' + hrs + '時間）')}` : ''}
      ${bedLedN(S) < (S.slots || 1) ? `<div class="fact">LEDが付いているのはベッド${bedLedN(S)}台だけです（全部で${S.slots}台）。</div><div class="opts"><button data-rb="ledmore">残り${S.slots - bedLedN(S)}台にも付ける（¥${(SHOP.find(x => x.bedled).price * (S.slots - bedLedN(S))).toLocaleString()}）</button></div>` : ''}
      <div class="opts"><button class="go" data-rb="ledok">${S.eq.timer ? 'これで頼む' : 'つけて'}</button><button data-rb="ledoff">つけない</button></div>`; }
  if (a.id === 'air' || a.id === 'wpump') { const air = a.id === 'air'; if (!ROBOT.de) ROBOT.de = { d: Math.round((air ? S.airPower : S.pumpPower || 1) * 100) };
    return head + `<div class="q">${air ? 'エアポンプ' : '水中ポンプ'}の強さを何%にしますか？${more}<div class="fact">${air ? `いま ${airLpm(S).toFixed(1)}L/分／${S.eq.dometer ? '水の酸素 ' + S.DO.toFixed(1) + 'mg/L' : '水温 ' + S.T.toFixed(1) + '℃'}` : `いま ${Math.round((S.pumpPower || 1) * 100)}%・${pumpRunning(S) ? '運転中' : '停止中'}`}／弱めると電気代が減る</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '%')}
      <div class="opts"><button class="go" data-rb="${a.id}ok">これで頼む</button><button data-rb="later">今は変えない</button></div>`; }
  if (a.id === 'pumpfix') { if (S.pumpOk) { R.asks.shift(); return ''; } const it = SHOP.find(x => x.id === 'pump');
    return head + `<div class="q">水中ポンプが壊れて止まっています。買い直しますか？${more}<div class="fact">${it.name} ¥${it.price.toLocaleString()}／所持金 ¥${Math.round(S.money).toLocaleString()}</div></div>
      <div class="opts"><button class="go" data-rb="pumpfixok">買い直して</button><button data-rb="later">今は買わない</button></div>`; }
  if (a.id === 'equip') { if (!ROBOT.pe || !ROBOT.pe.eq) ROBOT.pe = { eq: [] }; const L = rbEquipList(S), sel = ROBOT.pe.eq, free = (S.slots || 1) - bedLedN(S), freeC = (S.slots || 1) - bedCircN(S); if (ROBOT.pe.ledN == null) ROBOT.pe.ledN = 1; ROBOT.pe.ledN = Math.max(1, Math.min(free, ROBOT.pe.ledN)); ROBOT.pe.circN = Math.max(1, Math.min(freeC, ROBOT.pe.circN || freeC)); const qty = it => it.bedled ? ROBOT.pe.ledN : it.eq === 'circ' ? ROBOT.pe.circN : 1, tot = L.filter(it => sel.includes(it.id)).reduce((t, it) => t + it.price * qty(it), 0);
    if (!L.length) { R.asks.shift(); return ''; }
    return head + `<div class="q">設備や消耗品を足しますか？${more}<div class="fact">所持金 ¥${Math.round(S.money).toLocaleString()}／${dateOf(S).m}月</div></div>
      <div class="eqs">${L.map(it => { const n = SHOP_NM[it.id] || [it.name, it.what]; return `<button data-rbeq="${it.id}" aria-pressed="${sel.includes(it.id)}"><b>${n[0]}</b><small>${n[1]}</small><i>¥${it.price.toLocaleString()}</i></button>`; }).join('')}</div>${sel.includes('bedled') && free > 1 ? `<div class="row dd"><span>育成LEDを付けるベッド</span></div>${rbStepper('rbledn', ROBOT.pe.ledN + '台（空き' + free + '台）')}` : ''}${sel.includes('circ') && freeC > 1 ? `<div class="row dd"><span>サーキュレーターを付けるベッド</span></div>${rbStepper('rbcircn', ROBOT.pe.circN + '台（空き' + freeC + '台）')}` : ''}
      <div class="opts"><button class="go" data-rb="equipok"${sel.length ? '' : ' disabled'}>${sel.length ? `買って付けて（¥${tot.toLocaleString()}）` : '選んでください'}</button><button data-rb="later">今はいい</button></div>`; }
  if (a.id === 'nh3') { const nh = S.nh3Test;
    return head + `<div class="q">試験紙で測るとき、アンモニア試薬でも測りますか？${more}<div class="fact">残り${S.inv.nh3test || 0}回（20回 ¥1,980）${nh ? `／前回 ${nh.v}mg/L` : ''}</div></div>
      <div class="opts"><button class="go" data-rb="nh3ok">測って</button><button data-rb="nh3no">測らない</button></div>`; }
  if (a.id === 'starter') { if (!(S.inv.starter > 0)) { R.asks.shift(); return ''; }
    return head + `<div class="q">硝化菌スターターが${S.inv.starter}本あります。入れますか？${more}<div class="fact">1回に1本／いまのアンモニア ${S.nh3Test ? S.nh3Test.v + 'mg/L（' + Math.floor((S.t - S.nh3Test.t) / 24) + '日前）' : '測っていない'}</div></div>
      <div class="opts"><button class="go" data-rb="starterok">1本入れて</button><button data-rb="later">今は入れない</button></div>`; }
  if (a.id === 'drain') { if (!ROBOT.de) ROBOT.de = { d: R.drainP || 5 }; if (ROBOT.de.dd == null) ROBOT.de.dd = R.drainD2 != null ? R.drainD2 : R.drainP == null ? 7 : 0; /* 2026-12-15 初めは週1回も（魚が少ないと%に届かず、泥が腐るまで抜かれなかった） */ const P = S.sep || {};
    return head + `<div class="q">分離層のヘドロが何%たまったら抜きますか？${more}<div class="fact">いま ${rbSludgeP(S)}%（約${Math.round(P.solids || 0)}g）${P.lastDrain != null ? '・' + Math.floor((S.t - P.lastDrain) / 24) + '日前に排泥' : ''}／水が30Lほど一緒に出ます</div></div>
      ${rbStepper('rbs', ROBOT.de.d + '%')}
      <div class="fact">または、前の排泥から</div>${rbStepper('rbdd', ROBOT.de.dd ? ROBOT.de.dd + '日たったら' : '日数では抜かない')}
      <div class="opts"><button class="go" data-rb="drainok">これで頼む</button><button data-rb="later">今はやらない</button></div>`; }
  return '';
}
const rbRange = (a, b, st) => Array.from({ length: Math.floor((b - a) / st) + 1 }, (_, i) => a + i * st);
const RB_DAYS = [...rbRange(1, 14, 1), ...rbRange(16, 30, 2), ...rbRange(35, 95, 5), 99]; // 何日おき：1〜99日（2026-12-10 なるべく幅広く）
const RB_STEPS = { cool: rbRange(5, 35, 1), fan: rbRange(10, 40, 1), led: rbRange(0, 23, 1), air: rbRange(10, 100, 10), wpump: rbRange(10, 100, 10), drain: rbRange(5, 100, 5), strip: RB_DAYS, wc: RB_DAYS, iron: RB_DAYS, restock: rbRange(10, 1000, 10), powder: RB_DAYS };
const RB_DRAIN_DAYS = [0, 1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 30]; // 0＝日数では抜かない
function rbStepMove(list, cur, dir) { let i = list.indexOf(cur); if (i < 0) i = list.findIndex(x => x >= cur); if (i < 0) i = list.length - 1; return list[Math.max(0, Math.min(list.length - 1, i + dir))]; }
function rbStepper(key, txt) { return `<div class="row stp"><button data-${key}="-1">−</button><span class="num">${txt}</span><button data-${key}="1">＋</button></div>`; } // 2026-12-15 −と＋は両端に固定（文字の幅で＋が動いて空振りしていた）
// お店の残り（機材と消耗品）：ロボが季節ごとに「足しますか」と聞く。持っている物は出さない
function rbEquipList(S) { return SHOP.filter(it => shopAvail(it) && !(it.eq && S.eq[it.eq] && !(it.eq === 'circ' && isMain(S) && bedCircN(S) < (S.slots || 1))) && !(it.air && S.eq.air && AIR_MODELS[it.air].lpm <= airModel(S).lpm) && !(it.bedled && bedLedN(S) >= (S.slots || 1))); }
function rbRender() {
  if (!CARDS.on || !S) return; if (ROBOT.resume && S.rb && !S.rb.asks.length) setTimeout(rbResume, 0); rbCss(); const cd = document.getElementById('cards'); if (!cd) return;
  let el = document.getElementById('cd-ask'); if (!el) { el = document.createElement('section'); el.className = 'card c-ask'; el.id = 'cd-ask'; el.hidden = true; ROBOT.uiKey = null; const d = document.getElementById('cd-vis') || document.getElementById('cd-date'); d.after(el); }
  const html = rbOn(S) ? rbHtml(S) : ''; if (!html && rbOn(S) && S.rb && S.rb.asks.length && !rbHtml(S)) { console.warn('ask without card', S.rb.asks[0]); S.rb.asks.shift(); } // 出せない質問が残って、早送りだけ止まることがないように
  if (html !== ROBOT.uiKey || (html && el.hidden) || (html && !el.innerHTML)) { const q0 = el.querySelector('.q') && el.querySelector('.q').textContent, sc = [...el.querySelectorAll('.eqs')].map(e => e.scrollTop); ROBOT.uiKey = html; el.innerHTML = html; el.hidden = !html;
    if (q0 && el.querySelector('.q') && el.querySelector('.q').textContent.slice(0, 12) === q0.slice(0, 12)) el.querySelectorAll('.eqs').forEach((e, i) => { if (sc[i]) e.scrollTop = sc[i]; }); } // 同じ質問のまま描き直すときは、一覧のスクロール位置を保つ（下の方を押すと上へ戻されていた）
}
setInterval(() => { try { rbRender(); } catch (e) { console.warn(e); } }, 250);
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S) return; const R = rbOf(S), a = R.asks[0], E = ROBOT.edit;
  if (b.dataset.rbt && E) { const h = +b.dataset.rbt, i = E.times.indexOf(h); if (i >= 0) E.times.splice(i, 1); else { E.times.push(h); E.times.sort((x, y) => x - y); } rbRender(); return; }
  if (b.dataset.rbu && E) { E.u = b.dataset.rbu; rbRender(); return; }
  if (b.dataset.rbp && E) { E.p = rbStepMove(RB_PCTS, E.p, +b.dataset.rbp); rbRender(); return; }
  if (b.dataset.rbz && E) { const [i, d] = b.dataset.rbz.split(':').map(Number); E.tab[i] = rbStepMove(RB_PCTS, E.tab[i], d); rbRender(); return; }
  if (b.dataset.rbg && E) { const g = E.g, st = g < 20 ? 1 : g < 100 ? 5 : g < 500 ? 10 : 50; E.g = Math.max(1, Math.min(5000, g + st * +b.dataset.rbg)); /* 大きいほど刻みを粗く */ rbRender(); return; }
  if (b.dataset.rbhow && ROBOT.pe) { ROBOT.pe.how = b.dataset.rbhow; rbRender(); return; }
  if (b.dataset.rbbed && ROBOT.pe && ROBOT.pe.map) { const pe = ROBOT.pe, M = pe.map;
    if (b.dataset.rbbed === 'all') { if (pe.sp) rbEmpty(S).forEach(i => { M[i] = pe.sp; }); }
    else { const i = +b.dataset.rbbed; if (!pe.sp) { if (M[i]) delete M[i]; else toast('先に作物を選んでください'); } else if (M[i] === pe.sp) delete M[i]; else M[i] = pe.sp; }
    ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rbbed && ROBOT.pe) { const i = +b.dataset.rbbed, k = ROBOT.pe.beds.indexOf(i); if (k >= 0) ROBOT.pe.beds.splice(k, 1); else ROBOT.pe.beds.push(i); rbRender(); return; }
  if (b.dataset.rbsp && ROBOT.pe) { ROBOT.pe.sp = b.dataset.rbsp; rbRender(); return; }
  if (b.dataset.rbcircn && ROBOT.pe) { ROBOT.pe.circN = (ROBOT.pe.circN || 1) + +b.dataset.rbcircn; ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rbledn && ROBOT.pe) { ROBOT.pe.ledN = (ROBOT.pe.ledN || 1) + +b.dataset.rbledn; ROBOT.uiKey = null; rbRender(); return; }
  if (b.dataset.rbeq && ROBOT.pe && ROBOT.pe.eq) { const id = b.dataset.rbeq, k = ROBOT.pe.eq.indexOf(id); if (k >= 0) ROBOT.pe.eq.splice(k, 1); else ROBOT.pe.eq.push(id); rbRender(); return; }
  if (b.dataset.rbk != null && ROBOT.pe) { ROBOT.pe.kind = b.dataset.rbk; rbRender(); return; }
  if (b.dataset.rbpm && ROBOT.pe) { ROBOT.pe.m = +b.dataset.rbpm; rbRender(); return; }
  if (b.dataset.rbps && ROBOT.pe) { ROBOT.pe.d = rbStepMove(RB_STEPS.powder, ROBOT.pe.d, +b.dataset.rbps); rbRender(); return; }
  if (b.dataset.rbs2 && ROBOT.de && a && a.id === 'led') { ROBOT.de.d2 = rbStepMove(RB_STEPS.led, ROBOT.de.d2, +b.dataset.rbs2); rbRender(); return; }
  if (b.dataset.rbdd && ROBOT.de && a && a.id === 'drain') { ROBOT.de.dd = rbStepMove(RB_DRAIN_DAYS, ROBOT.de.dd || 0, +b.dataset.rbdd); rbRender(); return; }
  if (b.dataset.rbs && ROBOT.de && a && RB_STEPS[a.id]) { ROBOT.de.d = rbStepMove(RB_STEPS[a.id], ROBOT.de.d, +b.dataset.rbs); rbRender(); return; }
  if (b.dataset.rbh && ROBOT.de) { ROBOT.de.d = Math.max(0, Math.min(32, ROBOT.de.d + +b.dataset.rbh)); if (ROBOT.de.d > 0 && ROBOT.de.d < 5) ROBOT.de.d = +b.dataset.rbh > 0 ? 5 : 0; rbRender(); return; } // 5℃より下は「切」
  if (b.dataset.rbbsfk && S.bsf) { S.bsf.keep = +b.dataset.rbbsfk; ROBOT.de = { bk: 1 }; rbRender(); return; }
  if (b.dataset.rbd && ROBOT.de) { ROBOT.de.d = +b.dataset.rbd; rbRender(); return; }
  const v = b.dataset.rb; if (!a || !v) return;
  const done = () => { R.asks.shift(); ROBOT.edit = null; ROBOT.pe = null; ROBOT.de = null; save(); rbRender(); if (typeof cardsRender === 'function') cardsRender(true); };
  if (v === 'feedok') { if (!E.times.length) { toast('時刻を1つ以上選んでください'); return; } R.feedT = E.times.slice(); R.feedU = E.u; if (E.u === 'size') { R.feedTab = E.tab.slice(); rbPctApply(S, R); } else if (E.u === 'pct') { R.feedPct = E.p; rbPctApply(S, R); } else S.feederG = E.g; addLog(S, `ロボ：餌は ${R.feedT.map(h => h + '時').join('・')} に${rbFeedTxt(S, R)}、ですね。`, 'info'); return done(); }
  if (v === 'no') { const id = a.id; if (id === 'feed') { R.feedT = []; ROBOT.edit = null; } if (id === 'powder') R.pw = { kind: '', d: 1, m: 1 }; if (id === 'iron') R.feD = 0; /* 2026-12-15 前に決めた間隔が残って、しないと言っても入れ続けていた */ if (id === 'heat') { R.heat = 0; S.heaterSet = 0; } if (id === 'fan') S.fanSet = 99; if (id === 'cool') S.coolSet = 99; ROBOT.de = null; ROBOT.pe = null;
    (R.never = R.never || {})[id] = true; addLog(S, `ロボ：わかりました。${rbNoName(id)}はしません。もう聞きません（決まりごとから戻せます）。`, 'info'); return done(); }
  if (v === 'never') { (R.never = R.never || {})[a.id] = true; addLog(S, `ロボ：わかりました。${rbNeverName(a.id)}は買いません。もう聞きません（決まりごとから戻せます）。`, 'info'); return done(); }
  if (v === 'later') { addLog(S, 'ロボ：わかりました。' + (({ feed: '餌は出しません。', plant: '空けておきます。', drain: '排泥はしません。', strip: '試験紙は使いません。', buystrip: '買いません。', corpse: 'そのままにします。', sell: '売りません。1週間後に', restock: '買いません。', bsf: 'そのままにします。', frass: 'そのままにします。' })[a.id] || (a.id.startsWith('buy_') ? '買いません。' : '')) + 'また聞きます。', 'info'); R.asks.shift(); ROBOT.edit = null; ROBOT.pe = null; ROBOT.de = null; (R.later = R.later || {})[a.id] = S.t; save(); rbRender(); return; }
  if (v === 'plantok' && ROBOT.pe && ROBOT.pe.map) { const M = ROBOT.pe.map, by = {}; for (const k in M) if (!S.plants[+k]) (by[M[k]] = by[M[k]] || []).push(+k); if (!Object.keys(by).length) { toast('ベッドを選んでください'); return; }
    const q = document.getElementById('rbsame'); if (q && q.checked) R.replant = true; R.how = 'seed'; let n = 0; for (const sp in by) n += rbSow(S, by[sp].sort((x, y) => x - y), sp).length; ROBOT.pe = null;
    if (!n) addLog(S, 'ロボ：お金が足りず、まけませんでした。', 'warn'); return done(); }
  if (v === 'plantok') { const pe = ROBOT.pe; if (!pe.sp) { toast('植えるものを選んでください'); return; } const beds = pe.beds.filter(i => !S.plants[i]).sort((x, y) => x - y); if (!beds.length) { toast('ベッドを選んでください'); return; }
    const q = document.getElementById('rbsame'); if (q && q.checked) R.replant = true; R.how = pe.how;
    if (pe.how === 'seed') { const ok = rbSow(S, beds, pe.sp); ROBOT.pe = null; if (!ok.length) addLog(S, 'ロボ：お金が足りず、まけませんでした。', 'warn'); return done(); }
    const ok = rbPlantBeds(S, beds, pe.sp); ROBOT.pe = null;
    addLog(S, ok.length ? `ロボ：ベッド${ok.map(i => i + 1).join('・')}に${PLANT[pe.sp].short}を植えました。` : 'ロボ：お金が足りず、植えられませんでした。', ok.length ? 'info' : 'warn'); return done(); }
  if (v === 'stripok') { R.stripD = ROBOT.de.d; ROBOT.de = null; addLog(S, `ロボ：試験紙は${R.stripD}日おき、9時に測ります。`, 'info'); return done(); }
  if (v === 'buystripok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoStrip = true; const r = buy(S, 'strip'); if (r) { toast(r); return; } addLog(S, 'ロボ：試験紙を買いました（25枚 ¥2,200）。', 'info'); return done(); }
  if (v === 'corpseok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoCorpse = true; const n = S.fish.filter(f => f.dead).length; removeCorpses(S); addLog(S, `ロボ：死んだ魚を${n}匹回収しました。`, 'info'); rbTask('corpse', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 4 }); return done(); }
  if (v === 'sellok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoSell = true; sellBigFish(S); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); R.fishN = rbAlive(S); return done(); }
  if (v === 'restockok') { const q = document.getElementById('rbsame'), want = ROBOT.de.d; if (q && q.checked) R.fishTarget = rbAlive(S) + want; const k = rbBuyFry(S, want); if (!k) { toast('お金が足りません'); return; } addLog(S, `ロボ：稚魚を${k}匹買って入れました。`, 'info'); R.fishN = rbAlive(S); return done(); }
  if (v === 'wcquiet') { (R.never = R.never || {}).wc = true; addLog(S, `ロボ：わかりました。水換えのことは、もう聞きません（いまのまま：${R.wcD ? R.wcD + '日おき' : 'しない'}）。決まりごとから変えられます。`, 'info'); return done(); } // 2026-12-13 何度も聞かれるのがつらい
  if (v === 'wcno') { R.wcD = 0; R.wcT = S.t; addLog(S, 'ロボ：水換えはしません（減った分の足し水だけします）。', 'info'); return done(); }
  if (v === 'wcok') { R.wcD = ROBOT.de.d; R.wcT = S.t; addLog(S, R.wcD ? `ロボ：水換えは${R.wcD}日おき、11時にします。` : 'ロボ：水換えはしません。', 'info'); return done(); }
  if (v === 'heatok') { R.heat = ROBOT.de.d; S.heaterSet = R.heat; addLog(S, R.heat ? `ロボ：ヒーターを${R.heat}℃にしました。` : 'ロボ：ヒーターを切りました。', 'info'); return done(); }
  if (v === 'buyok') { const inv = a.id.slice(4), q = document.getElementById('rbsame'); if (q && q.checked) (R.autoBuy = R.autoBuy || {})[inv] = true; const it = SHOP.find(x => x.id === RB_BUY[inv]); const r = buy(S, it.id); if (r) { toast(r); return; } addLog(S, `ロボ：${it.name}を買いました（¥${it.price.toLocaleString()}）。`, 'info'); return done(); }
  if (v === 'powderok') { R.pw = { kind: ROBOT.pe.kind, d: ROBOT.pe.d, m: ROBOT.pe.m || 1 }; R.pwT = S.t; R.pwAnsT = S.t; return done(); }
  if (v === 'ironok') { R.feD = ROBOT.de.d; R.feT = S.t; return done(); }
  if (v === 'bsfok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoBsf = true; if (bsfReady(S)) { bsfCollect(S); rbTask('bsf', { tx: (ZEN.L || zenLayout()).mach - 0.2, pose: 'crouch', dir: 1, dur: 3 }); } else addLog(S, `ロボ：ミズアブは${bsfKeep(S)}g残して集めます。`, 'info'); return done(); }
  if (v === 'frassok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoFrass = true; if (bsfSift(S)) rbTask('bsf', { tx: (ZEN.L || zenLayout()).mach - 0.2, pose: 'crouch', dir: 1, dur: 4 }); return done(); }
  if (v === 'equipok') { const got = [], ng = []; for (const id of ROBOT.pe.eq) { const it = SHOP.find(x => x.id === id), k = it && it.bedled ? ROBOT.pe.ledN || 1 : it && it.eq === 'circ' && isMain(S) ? ROBOT.pe.circN || 1 : 1, n = (SHOP_NM[id] || [id])[0]; let ok = 0, r = null; for (let j = 0; j < k; j++) { r = buy(S, id); if (r) break; ok++; } if (ok) got.push(k > 1 ? `${n}${ok}台` : n); if (r) ng.push(`${n}（${r}）`); }
    if (got.length) { addLog(S, `ロボ：${got.join('・')}を買って付けました。`, 'info'); rbTask('equip', { tx: rbTankX(), pose: 'crouch', dir: -1, dur: 3 }); } if (ng.length) addLog(S, `ロボ：${ng.join('・')}は買えませんでした。`, 'warn');
    if (typeof renderAll === 'function') renderAll(true); return done(); }
  if (v === 'boltok') { const q = document.getElementById('rbsame'); if (q && q.checked) R.autoBolt = true; rbPullBolted(S, rbBolted(S)); return done(); }
  if (v === 'boltwait') { rbBolted(S).forEach(i => { S.plants[i].rbBoltSeen = true; }); addLog(S, 'ロボ：とう立ちした株は、育ちきったら収穫します。', 'info'); return done(); }
  if (v === 'coolok') { R.cool = S.coolSet = ROBOT.de.d; addLog(S, `ロボ：水温${R.cool}℃を超えたら井戸水で冷やします。`, 'info'); return done(); }
  if (v === 'fanok') { R.fan = S.fanSet = ROBOT.de.d; addLog(S, `ロボ：冷却ファンは水温${R.fan}℃から回します。`, 'info'); return done(); }
  if (v === 'ledok') { R.led = 1; S.ledOn = true; if (S.eq.timer) { S.ledFrom = ROBOT.de.d; S.ledTo = ROBOT.de.d2; } addLog(S, S.eq.timer ? `ロボ：LEDは${S.ledFrom}時から${S.ledTo}時までつけます。` : 'ロボ：LEDをつけました（つけっぱなし）。', 'info'); return done(); }
  if (v === 'ledmore') { const it = SHOP.find(x => x.bedled); let k = 0, r = null; while (bedLedN(S) < (S.slots || 1)) { r = buy(S, it.id); if (r) break; k++; } if (k) { addLog(S, `ロボ：育成LEDを${k}台買って、ベッドに吊るしました。`, 'info'); rbTask('equip', { tx: rbBedX(Math.max(0, bedLedN(S) - 1)), up: 1, dir: 1, dur: 3 }); } if (r) toast(r); ROBOT.uiKey = null; rbRender(); return; }
  if (v === 'ledoff') { R.led = 0; S.ledOn = false; addLog(S, 'ロボ：LEDは消しておきます。', 'info'); return done(); }
  if (v === 'airok') { S.airPower = ROBOT.de.d / 100; addLog(S, `ロボ：エアポンプを${ROBOT.de.d}%にしました。`, 'info'); return done(); }
  if (v === 'wpumpok') { S.pumpPower = ROBOT.de.d / 100; addLog(S, `ロボ：水中ポンプを${ROBOT.de.d}%にしました。`, 'info'); return done(); }
  if (v === 'pumpfixok') { const r = buy(S, 'pump'); if (r) { toast(r); return; } addLog(S, 'ロボ：水中ポンプを買い直して付け替えました。', 'info'); rbTask('pump', { tx: rbTankX(), pose: 'crouch', dir: -1, dur: 3.5 }); return done(); }
  if (v === 'nh3ok' || v === 'nh3no') { R.nh3 = v === 'nh3ok'; addLog(S, R.nh3 ? 'ロボ：試験紙のときアンモニアも測ります。' : 'ロボ：アンモニアは測りません。', 'info'); return done(); }
  if (v === 'starterok') { doseStarter(S); addLog(S, 'ロボ：硝化菌スターターを1本入れました。', 'info'); rbTask('dose', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 2.5 }); return done(); }
  if (v === 'drainok') { R.drainP = ROBOT.de.d; R.drainD2 = ROBOT.de.dd || 0; ROBOT.de = null; addLog(S, `ロボ：ヘドロが${R.drainP}%になる${R.drainD2 ? `か、前の排泥から${R.drainD2}日たつ` : ''}と抜きます。`, 'info'); return done(); }
  if (v === 'keep') { const q = document.getElementById('rbquiet'); if (q && q.checked) R.quietWeigh = true; return done(); }
  if (v === 'change') { rbEditInit(S); rbRender(); return; }
  if (v === 'cancel') { ROBOT.edit = null; rbRender(); return; }
});
// 「今はやらない」を選んだら、半日は聞かない
// ---- 「しない（もう聞かない）」をどの質問にも（2026-12-10）。もともと「しない」がある質問（水換え・LED・アンモニア・とう立ち・量る）は除く ----
const RB_NO_NAME = { feed: '餌やり', strip: '試験紙で測ること', corpse: '死んだ魚の回収', sell: '魚をまとめて卸すこと', heat: 'ヒーターを使うこと', powder: 'KHを上げる粉（消石灰・炭酸カリウム）を足すこと', iron: '鉄を足すこと', bsf: 'ミズアブの幼虫集め', frass: 'ミズアブの糞砂の取り出し', fan: '冷却ファンを使うこと', cool: '井戸水クーラーを使うこと', air: 'エアの調整', wpump: '水中ポンプの調整', pumpfix: 'ポンプの買い直し', equip: '設備の買い足し', starter: '硝化菌スターター', drain: '排泥', plant: '植え付け' };
const RB_HAS_NO = ['wc', 'led', 'nh3', 'bolt', 'weigh'];
function rbNoName(id) { return RB_NEVER(id) ? rbNeverName(id) : RB_NO_NAME[id] || id; }
{ const _h = rbHtml; rbHtml = function (S2) { const h = _h(S2), a = S2.rb && S2.rb.asks[0]; if (!h || !a || RB_ASK[a.id] || RB_NEVER(a.id) || RB_HAS_NO.includes(a.id) || !(a.id in RB_NO_NAME) || h.includes('data-rb="no"')) return h; // 表（RB_ASK）の質問は自分で「しない」を持つ
  return h.replace(/(<div class="opts">[\s\S]*?)(<\/div>)/, '$1<button data-rb="no">しない・もう聞かない</button>$2'); }; }
const RB_LATER_H = { sell: 24 * 7, restock: 72, buystrip: 72 }; /* 「今は〜しない」のあと、次に聞くまでの時間。毎朝聞く質問は12時間だと毎日聞くことになっていた（2026-12-11） */
{ const _ask = rbAsk; rbAsk = function (S2, id, data) { const R = rbOf(S2), lt = (R.later || {})[id]; if (lt != null && S2.t - lt < (RB_LATER_H[id] || (id.startsWith('buy_') ? 72 : 12))) return; return _ask(S2, id, data); }; }
// 本編は全景だけ（左右の送りは無し）。全景を指で動かしたら、しばらくロボットを追わない
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; const vis = document.getElementById('cd-vis'); if (!vis) return; const main = rbOn(S);
  { const scr = main && ZEN.wrap && !ROBOT.peek && ZEN.wrap.scrollWidth > ZEN.wrap.clientWidth + 4; vis.querySelectorAll('.nav').forEach(b => { b.hidden = main && !scr; b.style.opacity = scr ? '.75' : ''; }); } /* 本編では ‹ › で全景を横に送る（指で送れない端末のため） */ const dots = vis.querySelector('.dots'); if (dots) dots.style.display = main ? 'none' : '';
  if (getComputedStyle(vis).position === 'static') vis.style.position = 'relative';
  if (ZEN.wrap && !ZEN.wrap._rb) { ZEN.wrap._rb = 1; ZEN.wrap.style.touchAction = ZEN.cv.style.touchAction = vis.style.touchAction = 'pan-x pan-y'; ZEN.wrap.style.overscrollBehaviorX = 'contain'; // 指の横送りはブラウザに任せる（iPhone で自前の送りが効かなかった）
    ZEN.wrap.addEventListener('scroll', () => { if (Date.now() - (ROBOT.touchT || 0) < 4000) ROBOT.follow = Date.now() + 5000; }, { passive: true }); ZEN.wrap.addEventListener('touchstart', () => { ROBOT.touchT = Date.now(); }, { passive: true });
    { let t0 = null; const W = ZEN.wrap; // 指の横送りの保険：ブラウザが送らなかったときだけ自分で送る（スマホのアプリの中で横送りが効かないことがあった）
      W.addEventListener('touchstart', e => { const t = e.touches[0]; t0 = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, sl: W.scrollLeft, h: null } : null; }, { passive: true });
      W.addEventListener('touchmove', e => { if (!t0 || ROBOT.peek) return; const t = e.touches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y; if (t0.h == null && Math.abs(dx) + Math.abs(dy) > 8) t0.h = Math.abs(dx) > Math.abs(dy); if (!t0.h) return; const want = t0.sl - dx; if (Math.abs(W.scrollLeft - want) > 6) W.scrollLeft = want; ROBOT.follow = Date.now() + 5000; }, { passive: true });
      W.addEventListener('touchend', () => { t0 = null; }, { passive: true }); } ['touchstart', 'wheel', 'mousedown'].forEach(ev => ZEN.wrap.addEventListener(ev, () => { ROBOT.follow = Date.now() + 5000; }, { passive: true })); }
}; }
for (const id of ['ibc', 'sep', 'bsf', 'scope']) { const c = CARD_CAMS.find(c => c.id === id); if (c) { const h0 = c.hide; c.hide = () => isMain(S) || (h0 ? h0() : false); } }
// 聞かれている間は実時間のまま（答えるまで進まない）
{ const _ss = setSpeed; setSpeed = function (v) { if (v > RT && S && rbOn(S) && S.rb && S.rb.asks.length) { if (typeof toast === 'function') toast('ロボが聞いています。答えると進めます'); v = RT; } return _ss(v); }; }

// ---- 全景をタップすると、ロボットがそこへ歩いて覗き込み、アップに切り替わる（魚タンク・分離層・ミズアブ） ----
// アップの絵をタップすると全景へ戻り、ロボットは持ち場へ帰る
function rbPeekAt(wx, wy) {
  const L = ZEN.L || zenLayout(); let p = null;
  for (let i = 0; i < L.NT; i++) if (wx >= L.tanks[i] - 0.05 && wx <= L.tanks[i] + 1.25) p = { cam: 'ibc', tx: L.tanks[i] + 1.35, dir: -1, pose: 'lean', ti: i };
  if (wx >= L.sep - 0.1 && wx <= L.sep + 0.7) p = { cam: 'sep', tx: L.sep + 0.8, dir: -1, pose: 'lean' };
  for (const dx of L.drums || []) if (wx >= dx - 0.05 && wx <= dx + 0.63) p = { cam: 'chips', tx: dx + 0.75, dir: -1, pose: 'lean' }; // ドラム缶：フタを開けてのぞく
  if (S.bsf && wx >= L.mach && wx <= L.mach + 0.55 && wy > 112 - 30) p = { cam: 'bsf', tx: L.mach - 0.2, dir: 1, pose: 'crouch' };
  if (S.eq.scope && L.scope != null && wx >= L.scope - 0.1 && wx <= L.scope + 0.65) { // 顕微鏡：近いベッドで培地の粒を取ってから、机でのぞく
    S.scopeAt = 0.5; if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); }
    ROBOT.peek = 'scope'; if (typeof cardsCamTo === 'function') cardsCamTo('scope'); return true; } // 2026-12-13 ロボは動かず、すぐ中を見せる
  if (S.slots >= 1) for (const B of L.beds) if (wx >= B.x && wx <= B.x + 2.4) p = { cam: 'bedpx', bi: B.i, tx: Math.max(B.x + 0.3, Math.min(B.x + 2.1, wx)), dir: 1, pose: 'plant' }; // ベッド：まず株と根のアップ。培地をタップすると顕微鏡
  if (!p) return false;
  // 2026-12-13 タップしたら、ロボは向かわずに（仕事を続けたまま）すぐ中を見せる
  ROBOT.peek = p.cam; if (p.cam === 'ibc' && typeof IBCV === 'object') IBCV.ti = p.ti || 0; if (p.cam === 'bedpx' && typeof BEDV === 'object') BEDV.bi = p.bi || 0;
  if (typeof cardsCamTo === 'function') cardsCamTo(p.cam); return true;
}
function rbPeekEnd() { if (ROBOT.peek === 'scope') S.scopeAt = null; ROBOT.fromBed = false; ROBOT.peek = null; const c = ROBOT.cur; if (c && c.kind === 'peek') c.ph = 'back'; if (typeof cardsCamTo === 'function') cardsCamTo('zen'); }
{ let down = null;
  document.addEventListener('pointerdown', e => { if (!ZEN.wrap || !ZEN.wrap.contains(e.target)) return; ROBOT.follow = Date.now() + 5000; down = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('click', e => {
    if (!S || !CARDS.on || !rbOn(S)) return; const vis = document.getElementById('cd-vis'); if (!vis || !vis.contains(e.target)) return; if (e.target.closest && e.target.closest('#lb-prev,#lb-next')) return;
    if (false) { const r = BEDV.cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * BEDV.H; // 培地（株元より下）をタップ：粒を取って顕微鏡で
      if (y > 60 && y < 92) { e.stopPropagation(); e.preventDefault(); ROBOT.peek = 'scope'; ROBOT.fromBed = true; S.scopeAt = 0.5; if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); } cardsCamTo('scope'); return; } }
    if (ROBOT.peek === 'scope' && ROBOT.fromBed) { e.stopPropagation(); e.preventDefault(); ROBOT.fromBed = false; S.scopeAt = null; ROBOT.peek = 'bedpx'; cardsCamTo('bedpx'); return; } // 顕微鏡→ベッドのアップへ戻る
    if (ROBOT.peek) { e.stopPropagation(); e.preventDefault(); rbPeekEnd(); return; }
    if (!ZEN.wrap || !ZEN.wrap.contains(e.target) || !down) return;
    if (Math.abs(e.clientX - down.x) > 8) return; // 指で送っただけ
    const r = ZEN.cv.getBoundingClientRect(), wx = (e.clientX - r.left) / r.width * ZEN.W / ZEN.M, wy = (e.clientY - r.top) / r.height * ZEN.H;
    if (rbPeekAt(wx, wy)) { e.stopPropagation(); }
  }, true); }
for (const id of ['ibc', 'sep', 'bsf', 'scope', 'bedpx', 'chips']) { const c = CARD_CAMS.find(c => c.id === id); if (c) { const h0 = c.hide; c.hide = () => isMain(S) ? ROBOT.peek !== id : (h0 ? h0() : false); } }
{ const _fit = fit; fit = function () { _fit(); if (!CARDS.on || !rbOn(S)) return; const nm = document.querySelector('#cd-vis .nm'); if (nm && ROBOT.peek) nm.textContent += ROBOT.peek === 'bedpx' ? '' : ROBOT.peek === 'scope' && ROBOT.fromBed ? '　（タップでベッドへ）' : '　（タップで全景へ）'; }; }
// 全景を指・マウスで横に送る（枠が縦スクロール専用なので自前で動かす）。本編では左右スワイプの場面送りは使わない
{ let dr = null;
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || !ZEN.wrap || !ZEN.wrap.contains(e.target) || ROBOT.peek) return; dr = { x: e.clientX, sl: ZEN.wrap.scrollLeft, id: e.pointerId }; });
  document.addEventListener('pointermove', e => { if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x; if (Math.abs(dx) > 3) { ZEN.wrap.scrollLeft = dr.sl - dx; ROBOT.follow = Date.now() + 5000; } });
  const up = () => { dr = null; }; document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}
{ const _cc = cardsCam; cardsCam = function (d) { if (S && CARDS.on && rbOn(S)) { const W = ZEN.wrap; if (W && !ROBOT.peek && window.event && window.event.type === 'click' && W.scrollWidth > W.clientWidth + 4) { ROBOT.follow = Date.now() + 8000; W.scrollTo({ left: W.scrollLeft + d * W.clientWidth * 0.7, behavior: 'smooth' }); } return; } return _cc(d); }; }
// ---- 決まりごと：答えたことの一覧。「変える」でもう一度聞いてもらう、「聞いて」で自動をやめる ----
// 決まりごとの欄に行を足すときは、ここ（RULE_ROWS）に関数を入れる。返した文字（<div class="rr">…）がそのまま並ぶ（空なら出ない）。
// タブ分けと並び順は rules2.js の RR_GROUPS で決まる（2026-12-13 整理：前は各層が </details> の前に文字を差し込んでいた）
const RULE_ROWS = [];
function rbRulesHtml(S) {
  const R = rbOf(S), rows = [];
  const row = (k, label, val, btn, act) => rows.push(`<div class="rr"><span class="k">${label}</span><span class="v">${val}</span>${btn ? `<button data-rr="${act}">${btn}</button>` : ''}</div>`);
  row('feed', '餌', R.feedT ? `${R.feedT.map(h => h + '時').join('・')} ${rbFeedTxt(S, R)}` : 'まだ', '変える', 'feed');
  if (S.eq.heater) row('heat', 'ヒーター', R.heat == null ? 'まだ' : R.heat ? R.heat + '℃' : '切', R.heat != null ? '変える' : '', 'heat');
  { let pl = ''; try { pl = rbPlanSum(S, R); } catch (e) { } row('plan', '植える野菜', pl || 'まだ決めていない', '変える', 'plan'); } /* 何も植えていなくても出す */
  row('plant', '空いたベッド', R.replant ? '同じものを種から' : '毎回聞く', R.replant ? '聞いて' : '', 'replant');
  if (rbNurs(S).length) { const g = {}; rbNurs(S).forEach(x => { const st = x.at <= S.t ? 'ベッドが空いたら植える' : 'あと' + Math.ceil((x.at - S.t) / 24) + '日', k = x.sp + '|' + st; (g[k] = g[k] || { sp: x.sp, st, n: 0, b: [] }).n += x.n; g[k].b.push(x.bed + 1); });
    row('nurs', '苗床', Object.values(g).map(o => `${PLANT[o.sp].short}${o.n}株（ベッド${o.b.join('・')}用）${o.st}`).join('<br>'), '', ''); }
  row('drain', '排泥', R.drainP ? `ヘドロ${R.drainP}%で${R.drainD2 ? `か${R.drainD2}日ごと` : ''}` : 'まだ', R.drainP ? '変える' : '', 'drain');
  row('strip', '試験紙', R.stripD ? `${R.stripD}日おき 9時` : 'まだ', R.stripD ? '変える' : '', 'strip');
  row('nh3', 'アンモニア試薬', R.nh3 == null ? 'まだ' : R.nh3 ? '試験紙と一緒に測る' : '測らない', R.nh3 != null ? '変える' : '', 'nh3');
  row('fetest', '鉄の試薬', R.feTest ? '試験紙と一緒に測る（切れたら買う）' : R.feTest === false ? '測らない' : (S.inv.fetest || 0) > 0 ? `あるうちは測る（残り${S.inv.fetest}回）` : '測っていない', R.feTest ? '測らない' : '測って', 'feTest');
  row('buystrip', '試験紙切れ', R.autoStrip ? '買う' : '聞く', R.autoStrip ? '聞いて' : '', 'autoStrip');
  row('corpse', '死んだ魚', R.autoCorpse ? 'すぐ回収' : '聞く', R.autoCorpse ? '聞いて' : '', 'autoCorpse');
  row('sell', '大きくなった魚', R.autoSell ? '売る' : '聞く', R.autoSell ? '聞いて' : '', 'autoSell');
  row('restock', '魚が減ったら', R.fishTarget ? `${R.fishTarget}匹まで買い足す` : '聞く', R.fishTarget ? '聞いて' : '', 'fishTarget');
  row('powder', 'KHの粉', R.pw == null ? 'まだ' : R.pw.kind ? `${{ lime: '消石灰', k2co3: '炭酸カリウム', alt: '消石灰と炭酸カリウムを交互' }[R.pw.kind]} ${R.pw.d}日おき${(R.pw.m || 1) > 1 ? ` ${R.pw.m}すくい` : ''} 12時` : '入れない', R.pw != null ? '変える' : '', 'powder');
  row('iron', '鉄キレート', R.feD == null ? 'まだ' : R.feD ? `${R.feD}日おき 12時` : '入れない', R.feD != null ? '変える' : '', 'iron');
  row('bolt', 'とう立ち', R.autoBolt ? 'すぐ抜く' : '聞く', R.autoBolt ? '聞いて' : '', 'autoBolt');
  if (S.bsf) { const k = bsfKeep(S); row('bsf', 'ミズアブ', R.autoBsf ? `${k}g残して、30g増えたら集める` : '聞く', R.autoBsf ? '聞いて' : '', 'autoBsf'); row('bsfkeep', 'ミズアブの種', `${k}g残す`, '変える', 'bsfKeep');
    row('frass', 'ミズアブの糞砂', R.autoFrass ? `${(BSF_FRASS_SIFT / 1000).toFixed(0)}kgたまったら取り出して売る` : '聞く', R.autoFrass ? '聞いて' : '', 'autoFrass'); }
  row('buy', '足りない物', Object.keys(R.autoBuy || {}).length ? Object.keys(R.autoBuy).map(k => ({ lime: '消石灰', k2co3: '炭酸カリウム', fe: '鉄', feed: '餌', nh3test: 'アンモニア試薬', dechlor: 'カルキ抜き' })[k]).join('・') + 'は買う' : '聞く', Object.keys(R.autoBuy || {}).length ? '聞いて' : '', 'autoBuy');
  if (S.eq.air) row('air', 'エアポンプ', Math.round((S.airPower || 1) * 100) + '%', '変える', 'air');
  if (S.eq.pump) row('wpump', '水中ポンプ', S.pumpOk ? Math.round((S.pumpPower || 1) * 100) + '%' : '故障', S.pumpOk ? '変える' : '', 'wpump');
  if (S.eq.wellcool) row('cool', '井戸水クーラー', R.cool == null ? 'まだ' : `水温${S.coolSet}℃を超えたら`, R.cool != null ? '変える' : '', 'cool');
  if (S.eq.fan) row('fan', '冷却ファン', R.fan == null ? 'まだ' : `水温${S.fanSet}℃から`, R.fan != null ? '変える' : '', 'fan');
  if (S.eq.led) row('led', 'ベッドのLED', R.led == null ? 'まだ' : !S.ledOn ? 'つけない' : S.eq.timer ? `${ledWindow(S)[0]}時〜${ledWindow(S)[1]}時` : 'つけっぱなし', R.led != null ? '変える' : '', 'led');
  if (S.eq.circ) row('circ', 'サーキュレーター', S.circOff ? '止めている' : '回している', S.circOff ? '回して' : '止めて', 'circ');
  if (S.eq.uv) row('uv', 'UV殺菌灯', S.uvOff ? '消している' : 'つけている', S.uvOff ? 'つけて' : '消して', 'uv');
  row('equip', '設備・消耗品', '季節の初めに聞く', '今聞いて', 'equip');
  row('top', '足し水', '毎朝8時に減った分', '', '');
  row('wc', '水換え', R.wcD == null ? 'まだ' : R.wcD ? `${R.wcD}日おき 11時` : 'しない', R.wcD != null ? '変える' : '', 'wc');
  { const nv = Object.keys(R.never || {}); if (nv.length) row('never', 'しないこと', nv.map(rbNoName).join('・'), '聞いて', 'never'); }
  return `<details id="rbrules"${ROBOT.rulesOpen ? ' open' : ''}><summary>決まりごと</summary>${rows.join('')}${RULE_ROWS.map(f => { try { return f(S) || ''; } catch (e) { console.warn(e); return ''; } }).join('')}</details>`;
}
function rbRulesRender() {
  if (!CARDS.on || !S) return; let el = document.getElementById('cd-rules');
  if (!el) { el = document.createElement('section'); el.className = 'card c-rules'; el.id = 'cd-rules'; const a = document.getElementById('cd-ask') || document.getElementById('cd-vis'); if (!a) return; a.after(el);
    const st = document.createElement('style'); st.textContent = `body.cards .c-rules { padding: 6px 10px; } body.cards .c-rules summary { font-size: 12px; color: #9aa3a9; cursor: pointer; }
body.cards .c-rules .rr { display: grid; grid-template-columns: 7.5em 1fr auto; gap: 6px; align-items: center; font-size: 12px; padding: 3px 0; border-top: 1px solid #262c30; } body.cards .c-rules .k { color: #9aa3a9; }
body.cards .c-rules button { background: #23292d; border: 1px solid #3d464c; color: #e2e6e9; border-radius: 6px; padding: 3px 8px; font-size: 11px; }`; document.head.appendChild(st); }
  const html = rbOn(S) ? rbRulesHtml(S) : ''; if (html !== el._k) { el._k = html; el.innerHTML = html; el.hidden = !html; const d = el.querySelector('details'); if (d) d.addEventListener('toggle', () => { ROBOT.rulesOpen = d.open; }); }
}
setInterval(() => { try { rbRulesRender(); } catch (e) { console.warn(e); } }, 500);
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-rules button[data-rr]'); if (!b || !S) return; const R = rbOf(S), k = b.dataset.rr;
  if (k === 'circ' || k === 'uv') { const f = k + 'Off'; S[f] = !S[f]; addLog(S, `ロボ：${k === 'circ' ? 'サーキュレーターを' + (S[f] ? '止めました' : '回しました') : 'UV殺菌灯を' + (S[f] ? '消しました' : 'つけました')}。`, 'info'); }
  else if (k === 'never') { const nv = R.never || {}; if (nv.feed && R.feedT && !R.feedT.length) R.feedT = null; if (nv.heat && !R.heat) R.heat = null; if (nv.fan) R.fan = null; if (nv.cool) R.cool = null; R.never = {}; addLog(S, 'ロボ：わかりました。また聞きます。', 'info'); }
  else if (k === 'feTest') { R.feTest = !R.feTest; addLog(S, R.feTest ? 'ロボ：わかりました。試験紙の日に鉄も測ります。試薬が切れたら買います（約20回分 ¥1,800）。' : 'ロボ：わかりました。鉄は測りません。', 'info'); }
  else if (k === 'bsfKeep') { if (S.bsf) { const L = BSF_KEEPS, i = L.indexOf(bsfKeep(S)); S.bsf.keep = L[(i + 1) % L.length]; addLog(S, `ロボ：ミズアブは${S.bsf.keep}g残して集めます。`, 'info'); } }
  else if (['replant', 'autoStrip', 'autoCorpse', 'autoSell', 'fishTarget', 'autoBsf', 'autoFrass', 'autoBolt', 'autoBuy'].includes(k)) { R[k] = k === 'fishTarget' ? 0 : k === 'autoBuy' ? {} : false; addLog(S, 'ロボ：わかりました。次からは聞きます。', 'info'); }
  else { if (R.later) delete R.later[k]; if (R.never) delete R.never[k]; /* 自分で「変える」を押したら、もう聞かないも外す */ R.asks = R.asks.filter(a => a.id !== k); if (k === 'feed') rbEditInit(S); rbAsk(S, k); const a = R.asks.pop(); if (a) R.asks.unshift(a); if (k === 'feed' || k === 'weigh') ROBOT.edit = null; ROBOT.de = k === 'drain' ? { d: R.drainP || 5 } : k === 'strip' ? { d: R.stripD || 1 } : k === 'wc' ? { d: R.wcD || 1 } : k === 'heat' ? { d: R.heat != null ? R.heat : 24 } : k === 'iron' ? { d: R.feD || 1 } : null; if (k === 'powder') ROBOT.pe = R.pw ? { kind: R.pw.kind, d: R.pw.d || 1, m: R.pw.m || 1 } : null; /* すくう数も引き継ぐ（抜けていて、答えると1すくいに戻っていた） */ rbHalt(); }
  save(); rbRulesRender(); rbRender();
});

// ---- 本編はロボットが作業するので、画面からタップの作業を順に外す（2026-12-09） ----
const RB_GONE_SHOP = it => it.id === 'strip' || it.id === 'siphon' || it.id === 'dechlor' || it.id === 'nh3' || it.id === 'scope' || it.id === 'pump' || it.cat === '生き物' || (it.inv && ['lime', 'k2co3', 'fe', 'feed'].includes(it.inv[0])); // ロボットが買うもの
{ const _sa = shopAvail; shopAvail = function (it) { if (S && rbOn(S) && RB_GONE_SHOP(it)) return false; return _sa(it); }; }
{ const _cr = cardsRender; cardsRender = function (force) { const r = _cr.apply(this, arguments); try { const m = S && rbOn(S);
} catch (e) { console.warn(e); } return r; }; }

// ---- 困ったこと（実時間に落ちる出来事）はロボが口で言う：見たことだけ。直し方の助言や原因の見立ては言わない（記録には残る） ----
function rbSayText(msg) {
  let t = String(msg).replace(/^⚠\s*/, '');
  t = t.replace(/[。！]\s*(原因：.*)$/, '。') // 原因の見立ては記録で読む
    .split(/(?<=[。！])/).filter(x => !/しないと|ください|お店で|ショップで|すぐ足し水|治せない|保ち|やすい|減らす|強くする|上げると|待つ|使えません|買う。/.test(x)).join('').trim();
  const bolt = String(msg).match(/^(.+?がとう立ちし始めた。)明るい時間が1日(\d+)時間/); if (bolt) t = `${bolt[1]}明るい時間は1日${bolt[2]}時間です。`; // 見立て（夏と受け取った・苦くなる）は言わない
  t = t.replace(/！$/, '。');
  return t || String(msg);
}
// 質問・ひと言から豆知識へ：言葉をタップすると、その項目を開く
const RB_TIP = { frass: 'bsf', feed: 'feedbudget', weigh: 'feeding', plant: 'feedratio', strip: 'cycle', corpse: 'corpse', restock: 'stocking', wc: 'waterchange', heat: 'heater', powder: 'kh', iron: 'ironways', bsf: 'bsf', fan: 'cooling', bolt: 'bolting', cool: 'wellcool', led: 'led', air: 'aeration', wpump: 'pump', pumpfix: 'pump', nh3: 'nh3', starter: 'bacteria', drain: 'solids' };
const RB_SAY_TIP = [[/とう立ち/, 'bolting'], [/白点/, 'ich'], [/鼻上げ|水面で口/, 'gasp'], [/白く濁/, 'cloudy'], [/緑色|アオコ/, 'greenwater'], [/亜硝酸/, 'no2'], [/アンモニア/, 'nh3'], [/pH/, 'ph'], [/KH/, 'kh'], [/酸素/, 'do'], [/アブラムシ/, 'aphid'], [/黄色/, 'regreen'], [/チップバーン|葉先/, 'bolting'], [/水温/, 'temp'], [/死/, 'corpse'], [/分離層|ヘドロ/, 'solids'], [/鉄/, 'iron']];
function rbTipBtn(id) { const t = typeof TIPS !== 'undefined' && TIPS.find(x => x.id === id); return t ? `<button class="rbtip" data-a="tip" data-id="${id}">${t.t.replace(/（.*$/, '')}とは？</button>` : ''; }
function rbTipLink(askId) { return RB_TIP[askId] ? rbTipBtn(RB_TIP[askId]) : ''; }
function rbSayTip(t) { const h = RB_SAY_TIP.find(([r]) => r.test(t)); return h ? rbTipBtn(h[1]) : ''; }
{ const _hs = holdShow; holdShow = function (msg) { // 絵の上ではなく、絵の下（質問と同じ所）にロボの顔つきで出す
  if (!(S && rbOn(S) && CARDS.on)) return _hs(msg);
  const hd = document.getElementById('cd-hold'); if (hd) hd.hidden = true;
  let el = document.getElementById('cd-say'); if (!el) { el = document.createElement('section'); el.className = 'card c-ask c-say'; el.id = 'cd-say'; el.hidden = true; const v = document.getElementById('cd-vis'); if (!v) return; v.after(el); el.onclick = () => { el.hidden = true; }; }
  if (!document.getElementById('rbsay-css')) { const st = document.createElement('style'); st.id = 'rbsay-css';
    st.textContent = 'body.cards .c-say { display: flex; gap: 10px; align-items: center; padding: 8px 12px; cursor: pointer; } body.cards .c-say[hidden] { display: none; } body.cards .c-say .face { width: 32px; height: 32px; image-rendering: pixelated; flex: none; } body.cards .c-say span { font-size: 13px; line-height: 1.45; color: #dfe5e8; }';
    document.head.appendChild(st); }
  const st2 = rbSayText(msg); el.innerHTML = `<img class="face" src="${rbFace()}" alt="ロボ"><span>${st2}${rbSayTip(st2)}</span>`; el.hidden = false;
  clearTimeout(HOLDT); HOLDT = setTimeout(() => { el.hidden = true; }, 10000);
  if (typeof cardsRender === 'function') cardsRender(true);
}; }

// ---- 「買わない（もう聞かない）」：お金が無いとき、切れるたびに聞かれ続けないように（2026-12-10） ----
const RB_NEVER = id => id === 'buystrip' || id === 'restock' || id.startsWith('buy_');
function rbNeverName(id) { if (id === 'buystrip') return '試験紙'; if (id === 'restock') return '稚魚'; const it = id.startsWith('buy_') && typeof SHOP === 'object' ? SHOP.find(x => x.id === RB_BUY[id.slice(4)]) : null; return it ? it.name.replace(/（.*$/, '') : id; }
{ const _h = rbHtml; rbHtml = function (S2) { const h = _h(S2), a = S2.rb && S2.rb.asks[0]; if (!h || !a || !RB_NEVER(a.id) || h.includes('data-rb="never"')) return h; return h.replace(/(<button data-rb="later">[^<]*<\/button>)/, '$1<button data-rb="never">買わない・もう聞かない</button>'); }; }
{ const _ask = rbAsk; rbAsk = function (S2, id, data) { const R = rbOf(S2); if (R.never && R.never[id]) return; return _ask(S2, id, data); }; }
// ---- 本編はPCの広い窓でもドットの画面（カード）にする。広げると線画の画面に戻っていた（2026-12-10） ----
{ const _cw = cardsWanted; cardsWanted = function () { try { if (new URLSearchParams(location.search).get('ui') === 'pc') return false; } catch (e) {} if (typeof S === 'object' && S && isMain(S)) return true; return _cw(); }; }
{ const _sm = startMain; startMain = function (S2, o) { const r = _sm(S2, o); setTimeout(() => { if (cardsWanted() && !CARDS.on) cardsEnable(true); }, 0); return r; }; }

// −・＋は押しっぱなしで続けて動く（幅の広い選択肢のため。2026-12-10）
{ let rt = null, rb = null; const stop = () => { clearTimeout(rt); clearInterval(rt); rt = null; rb = null; };
  document.addEventListener('pointerdown', e => { const b = e.target.closest('#cd-ask button'); if (!b || !/^[−＋+\-]$/.test(b.textContent.trim())) return; stop(); const sel = Object.keys(b.dataset).map(k => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${b.dataset[k]}"]`).join('');
    rt = setTimeout(() => { rt = setInterval(() => { const x = document.querySelector('#cd-ask button' + sel); if (x) x.click(); else stop(); }, 90); }, 450); });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, stop, true); document.addEventListener('visibilitychange', stop); }
// カリ不足の跡を見つけたら知らせる（事実だけ。7日に1回まで）。カリは試験紙で測れないので、葉で気づくしかない（2026-12-11）
{ const _r = rbTick; rbTick = function (S2) { _r(S2); try { if (!rbOn(S2) || hourOf(S2) !== 12) return; const R = rbOf(S2); if (S2.t - (R.kSeenT ?? -1e9) < 24 * 7) return;
  const ps = S2.plants.filter(p => p && p.qc && (p.qc.k || 0) > 8); if (!ps.length) return; R.kSeenT = S2.t;
  addLog(S2, `ロボ：${ps.length}つのベッドで、葉のふちが茶色く焼けています（カリ不足の跡）。` + (R.pw && R.pw.kind ? `いまの粉は${{ lime: '消石灰', k2co3: '炭酸カリウム', alt: '消石灰と炭酸カリウムを交互' }[R.pw.kind]}を${R.pw.d}日おき（1回${potashG(S2)}g）。` : 'KHの粉はまだ決めていません。'), 'warn'); } catch (e) { console.warn(e); } }; }

// ---- 植える野菜の予定（2026-12-12）：聞かれるのを待たずに、決まりごとから全部のベッドの作物を決め直す ----
// 「空いたら替える」＝いまの株は育てきり、次から新しい作物。「いま植え替える」＝いまの株を採れる分だけ採って抜き、苗床にまく
function rbPlanOf(S, R, i) { const p = S.plants[i], nu = rbNurs(S).find(x => x.bed === i); return (R.plan && R.plan[i]) || (nu && nu.sp) || (p && p.sp) || (R.lastSp || [])[i] || null; }
function rbNowOf(S, i) { const p = S.plants[i], nu = rbNurs(S).find(x => x.bed === i); return nu ? nu.sp : p ? p.sp : null; }
function rbPlanSum(S, R) { const n = Math.max(1, S.slots || 1), L = []; let a = 0;
  for (let i = 1; i <= n; i++) { const sp = i < n ? rbPlanOf(S, R, i) : '#', sp0 = rbPlanOf(S, R, a); if (sp !== sp0) { if (sp0) L.push(`${a + 1}${i - 1 > a ? '〜' + i : ''} ${PLANT[sp0].short}`); a = i; } }
  return L.join('・'); }
// 植える野菜を選ぶときの比べ表（2026-12-13）：合う水温・pH・肥料の食べ方と、いまの水に合うか（○ 合う・△ 育つが本調子でない・× 合わない）
function rbPlantTable(S2, pick) {
  const T = S2.test, ph = T && T.ph, wt = cropT(S2), lv = (v, a, b) => v <= a ? '少' : v <= b ? '中' : '多';
  const fit = (v, lo, hi, lo2, hi2) => v == null ? '' : v >= lo && v <= hi ? '○' : v >= lo2 && v <= hi2 ? '△' : '×';
  const rows = Object.keys(PLANT).map(sp => { const P = PLANT[sp];
    return `<tr${sp === pick ? ' style="background:rgba(159,216,198,.16)"' : ''}><th style="text-align:left;font-weight:600">${P.short}</th><td>${P.tOpt[0]}〜${P.tOpt[1]}℃ ${fit(wt, P.tOpt[0], P.tOpt[1], P.tMin, P.tMax)}</td><td>${P.ph[1].toFixed(1)}〜${P.ph[2].toFixed(1)} ${fit(ph, P.ph[1], P.ph[2], P.ph[0], P.ph[3])}</td><td>${lv(P.nNeed, 400, 650)}</td><td>${lv(P.kNeed, 220, 350)}</td><td>${P.dli <= 12 ? '弱' : P.dli <= 16 ? '中' : '強'}</td></tr>`; }).join('');
  return `<div style="overflow-x:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse;font-size:12px;line-height:1.5;white-space:nowrap" class="rbpt">
    <caption style="text-align:left;font-size:12px;opacity:.8;padding-bottom:2px">いまの水：まわり ${wt.toFixed(0)}℃・pH ${ph != null ? ph : '未測定'}${T && T.no3 != null ? `・硝酸 ${T.no3}mg/L` : ''}</caption>
    <tr style="opacity:.7"><th></th><td>合う温度</td><td>合うpH</td><td>窒素</td><td>カリ</td><td>光</td></tr>${rows}</table><div style="font-size:11.5px;opacity:.75;margin-top:4px;white-space:normal">トマトは暗い時間がいる（日の光とLEDで1日20時間以上明るいと、葉が黄ばんで実りが落ちる）。レタス・バジルは明るい時間が長いと、とう立ちしやすい。</div></div>`;
}
rbAskHtml(['plan'], S2 => { const R = rbOf(S2), a = R.asks[0]; 
  const n = Math.max(1, S2.slots || 1), more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '', face = `<img class="face" src="${rbFace()}" alt="ロボ">`;
  if (!ROBOT.pe || !ROBOT.pe.plan) { const map = {}; for (let i = 0; i < n; i++) { const sp = rbPlanOf(S2, R, i); if (sp && PLANT[sp]) map[i] = sp; } ROBOT.pe = { plan: true, map, sp: null }; }
  const pe = ROBOT.pe, sps = Object.keys(PLANT), ch = [...Array(n).keys()].filter(i => pe.map[i] && pe.map[i] !== rbNowOf(S2, i)), tot = ch.reduce((t, i) => t + rbSowCost(S2, pe.map[i]), 0);
  return face + `<div class="q">ベッドごとに、植える野菜を決めます。${more}<div class="fact">作物を選んでから、ベッドを押す<br>空いたら替える：いまの株は寿命・収穫まで育てて、次から新しい作物を種からまく<br>いま植え替える：替わるベッドの株を採れる分だけ採って抜き、苗床にまく（育つまでベッドは空く）</div></div>
    <div><div class="sps">${sps.map(sp => `<button data-rbpsp="${sp}" aria-pressed="${pe.sp === sp}">${PLANT[sp].short}<small>${plantNOf(S2, sp)}株 ¥${rbSowCost(S2, sp).toLocaleString()}<br>苗${rbSowOf(sp)[1]}日→植えて${PLANT[sp].days}日</small></button>`).join('')}</div>
    <div class="sps bedsel">${[...Array(n).keys()].map(i => { const now = rbNowOf(S2, i), to = pe.map[i]; return `<button data-rbpbed="${i}" aria-pressed="${to && to !== now ? 'true' : 'false'}">ベッド${i + 1}<small>${to ? (now && now !== to ? `${PLANT[now].short}→${PLANT[to].short}` : PLANT[to].short) : '未定'}</small></button>`; }).join('')}</div>
    ${pe.sp ? `<div class="row"><button data-rbpbed="all" style="width:auto;padding:0 12px">全部${PLANT[pe.sp].short}に</button></div>` : ''}</div>
    ${rbPlantTable(S2, pe.sp)}
    <div class="opts"><button class="go" data-rb="planok">空いたら替える</button><button data-rb="plannow"${ch.length && S2.money >= tot ? '' : ' disabled'}>いま植え替える${ch.length ? `（${ch.length}台・¥${tot.toLocaleString()}）` : ''}</button><button data-rb="plancancel">やめる</button></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'plan') return;
  const pe = ROBOT.pe, n = Math.max(1, S.slots || 1); if (!pe || !pe.plan) return;
  if (b.dataset.rbpsp) { pe.sp = b.dataset.rbpsp; }
  else if (b.dataset.rbpbed) { if (!pe.sp) { toast('先に作物を選んでください'); e.stopImmediatePropagation(); return; } if (b.dataset.rbpbed === 'all') for (let i = 0; i < n; i++) pe.map[i] = pe.sp; else pe.map[+b.dataset.rbpbed] = pe.sp; }
  else { const v = b.dataset.rb || ''; if (v !== 'planok' && v !== 'plannow' && v !== 'plancancel') return;
    if (v !== 'plancancel') { R.plan = Object.assign({}, pe.map); R.replant = true; }
    if (v === 'planok') addLog(S, `ロボ：わかりました。ベッドが空いたら、${rbPlanSum(S, R)}を種からまきます。`, 'info');
    if (v === 'plannow') { const ch = [...Array(n).keys()].filter(i => R.plan[i] && R.plan[i] !== rbNowOf(S, i)), out = [], by = {};
      for (const i of ch) { const N = rbNurs(S); for (let k = N.length - 1; k >= 0; k--) if (N[k].bed === i) N.splice(k, 1);
        const p = S.plants[i]; if (p) { const P = PLANT[p.sp]; if (P.type === 'fruit' ? p.ripe > 0 : p.g >= (P.type === 'cut' ? 0.9 : 0.6)) harvest(S, i); if (S.plants[i]) uproot(S, i); out.push(`${i + 1}の${P.short}`); }
        (by[R.plan[i]] = by[R.plan[i]] || []).push(i); }
      if (out.length) addLog(S, `ロボ：植え替えのため、ベッド${out.join('・')}を抜きました。`, 'info');
      for (const sp in by) rbSow(S, by[sp], sp); }
    R.asks.shift(); ROBOT.pe = null; save(); }
  e.stopImmediatePropagation(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);

// 収穫したら、かごを持って売り場へ行き、棚に並べる（2026-12-13）。続けて収穫したときは1回にまとめる
{ const _t = rbTask; rbTask = function (kind, o) { const r = _t.apply(this, arguments);
  try { if (kind === 'harvest' && typeof uriOn === 'function' && S && uriOn(S) && !ROBOT.q.some(q => q.kind === 'shelve')) { const L = ZEN.L || zenLayout(); _t('shelve', { sp: o && o.sp, tx: L.shop + 1.1, dir: -1, pose: 'shelf', dur: 3.9 }); /* 棚の前まで来て奥を向いて並べる（2026-12-13 前はレジ台から腕を伸ばしていた） */ } } catch (e) { } return r; }; }
