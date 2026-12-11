// 大きさで分ける（2026-12-11）：タンクが2つ以上あるとき、ロボが魚を大きさ順にタンクへ振り分ける。
// 水はつながったまま。分けるのは魚だけ。稚魚が大きい魚に食べられない・餌を横取りされない、が効き目。
// 分け方：30g未満（稚魚・小さい魚）と30g以上（食べる側）を同じタンクに入れない。タンクは数の比で按分し、その中は重さ順に同じ数ずつ
const GRADE_CUT = 30;
function gradePlan(S2) {
  const n = tankN(S2), L = S2.fish.filter(f => !f.dead).sort((a, b) => b.w - a.w), A = L.filter(f => f.w >= GRADE_CUT), B = L.filter(f => f.w < GRADE_CUT), plan = new Map();
  if (n < 2 || !L.length) return plan;
  let kA = !A.length ? 0 : !B.length ? n : Math.max(1, Math.min(n - 1, Math.round(n * A.length / L.length))); const kB = n - kA;
  const put = (G, k, t0) => G.forEach((f, i) => plan.set(f, t0 + Math.min(k - 1, Math.floor(i * k / G.length))));
  if (kA) put(A, kA, 0); if (kB) put(B, kB, kA);
  return plan;
}
function gradeDesc(S2) { const n = tankN(S2), plan = gradePlan(S2), T = Array.from({ length: n }, () => []); for (const [f, t] of plan) T[t].push(f.w);
  return T.map((ws, i) => `${i + 1}：${ws.length ? `${rbW(Math.min(...ws))}〜${rbW(Math.max(...ws))}・${ws.length}匹` : '空き'}`).join('<br>'); }
// 毎朝9時：決めたとおりに分けるなら、はみ出した魚を移す（電池を使う）
function gradeRun(S2, quiet, full) { /* full＝重さ順に全部並べ直す（7日に1回）。ふだんは、食べる側と食べられる側が混ざった魚だけ移す */
  const plan = gradePlan(S2), side = new Map(); let mv = 0, fry = 0;
  for (const [f, t] of plan) { const k = f.w >= GRADE_CUT; if (!side.has(t)) side.set(t, k); }
  for (const [f, t] of plan) { const cur = tankOf(S2, f), ok = side.has(cur) && side.get(cur) === (f.w >= GRADE_CUT); if (cur !== t && (full || !ok)) { f.tk = t; mv++; if (f.w < 2) fry++; } }
  if (mv) { if (typeof rbUse === 'function') rbUse(S2, Math.min(8, 2 + mv * 0.1)); if (!quiet) addLog(S2, `ロボ：魚を大きさで分け直しました（${mv}匹移した${fry ? `・うち生まれたばかりの稚魚${fry}匹` : ''}）。`, 'info'); }
  return mv;
}
{ const _f = rbFish; rbFish = function (S2, R, h) { _f(S2, R, h); if (!isMain(S2) || tankN(S2) < 2) return;
  if (R.grade && h === 9 && rbAlive(S2) > 0 && (typeof rbE !== 'function' || rbE(S2) > 0)) { const full = Math.floor(S2.t / 24) % 7 === 0; gradeRun(S2, !full && !S2.fish.some(f => !f.dead && f.w < 2 && f.tk != null && gradePlan(S2).get(f) !== f.tk), full); }
  if (R.grade == null && h === 10) { const al = S2.fish.filter(f => !f.dead), tk = new Set(al.filter(f => f.w >= GRADE_CUT).map(f => tankOf(S2, f)));
    if (al.some(f => f.w < 10 && tk.has(tankOf(S2, f)))) rbAsk(S2, 'grade'); } }; }
RB_NO_NAME.grade = '魚を大きさで分けること';
RB_TIP.grade = 'stocking';
{ const _h = rbHtml; rbHtml = function (S2) { const R = rbOf(S2), a = R.asks[0]; if (!a || a.id !== 'grade') return _h(S2);
  if (tankN(S2) < 2) { R.asks.shift(); return _h(S2); }
  const n = tankN(S2), al = S2.fish.filter(f => !f.dead), small = al.filter(f => f.w < 10).length, more = rbTipLink('grade') + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">タンクが${n}つあります。魚を大きさで分けますか？${more}<div class="fact">今は大きい魚と小さい魚が同じタンクにいます${small ? `（10g未満${small}匹）` : ''}。分けると、稚魚が食べられず、餌も横取りされません。水はつながったままです。</div>
    <div class="fact">分けるとこうなります<br>${gradeDesc(S2)}<br>毎朝9時に、大きくなった魚を次のタンクへ移します（電池を少し使う）。</div>
    <div class="opts"><button class="go" data-rb="gradeok">大きさで分ける</button><button data-rb="gradeno">混ぜたまま</button><button data-rb="later">今は決めない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'grade') return;
  const v = b.dataset.rb;
  if (v === 'gradeok') { R.grade = true; const mv = gradeRun(S, true, true); addLog(S, `ロボ：わかりました。魚を大きさで${tankN(S)}つのタンクに分けました（${mv}匹移した）。これから毎朝9時に見直します。`, 'info'); rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); }
  else if (v === 'gradeno') { R.grade = false; addLog(S, 'ロボ：わかりました。魚は混ぜたままにします。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
// 決まりごとの行（タンクが2つ以上のときだけ）
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || tankN(S2) < 2 || !h.includes('</details>')) return h; const R = rbOf(S2);
  const row = `<div class="rr"><span class="k">大きさで分ける</span><span class="v">${R.grade == null ? 'まだ' : R.grade ? `タンク${tankN(S2)}つに大きさ順（毎朝9時）` : '混ぜたまま'}</span><button data-rr="grade">変える</button></div>`;
  const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }

// 重さの上限（2026-12-11）：総重量がN kgを超えたら、超えた分をロボが毎朝9時に出荷する（小さい魚から／大きい魚から）。
// 「魚を減らしますか」の質問で決める。上限があるあいだは、その質問は出さない
function capRun(S2, R) {
  const cap = R.capKg * 1000; if (fishBiomass(S2) <= cap) return;
  // 先に売り場の水槽へ（稚魚・成魚）。出荷で先取りしてしまわないように
  if (R.fryShop && typeof fryMove === 'function') { const n = fryMove(S2); if (n) addLog(S2, `ロボ：稚魚${n}匹を売り場の水槽に移しました（水槽に${fryN(S2)}匹）。`, 'info'); }
  if (R.bigShop && typeof bigMove === 'function') { const n = bigMove(S2); if (n) addLog(S2, `ロボ：売れる大きさの魚${n}匹を売り場の水槽に並べました（水槽に${bigN(S2)}匹）。`, 'info'); }
  let bio = fishBiomass(S2); if (bio <= cap) return;
  let L = crowdPick(S2, 1e9, R.capCw || 'small');
  if (bio - L.reduce((a, f) => a + f.w, 0) > cap) return; // 親と卵持ちだけで上限を超えている：毎朝ぜんぶ売ってしまわない
  if (R.bigShop) { const nearly = f => f.w >= fishSp(f).sellMinW * 0.75 && f.w < fishSp(f).sellMinW; L = L.filter(f => !nearly(f)).concat(L.filter(nearly)); } // もうすぐ売り場に並ぶ大きさの魚は最後に回す
  const sel = []; for (const f of L) { if (bio <= cap) break; sel.push(f); bio -= f.w; }
  if (!sel.length) return; let yen = 0; const al = addLog; addLog = () => {}; try { for (const f of sel) { const p = fishPrice(f); if (!sellFishById(S2, f.id)) yen += p; } } finally { addLog = al; }
  addLog(S2, `ロボ：総重量が${R.capKg}kgを超えたので、${R.capCw === 'big' ? '大きい' : '小さい'}魚から${sel.length}匹出荷しました（¥${yen.toLocaleString()}・残り${(fishBiomass(S2) / 1000).toFixed(1)}kg）。`, 'info');
  if (fishBiomass(S2) > cap) addLog(S2, `ロボ：残りは親として残す魚と卵を抱えたメスなので、これ以上は減らせません。`, 'info');
  rbTask('sell', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3 }); R.crowdAt = rbAlive(S2); R.crowdD = crowdDens(S2); R.fishN = rbAlive(S2);
}
{ const _f = rbFish; rbFish = function (S2, R, h) { const had = R.asks.some(a => a.id === 'crowd'); _f(S2, R, h); if (!R.capKg) return; if (!had) R.asks = R.asks.filter(a => a.id !== 'crowd'); /* 上限があれば自分からは聞かない（決まりごとの「変える」からは出る） */
  if (h === 9 && (typeof rbE !== 'function' || rbE(S2) > 0)) capRun(S2, R); }; }
{ const _h = rbHtml; rbHtml = function (S2) { const h = _h(S2), R = S2.rb, a = R && R.asks[0]; if (!a || a.id !== 'crowd' || !ROBOT.de) return h; const E = ROBOT.de;
  if (E.kg == null) E.kg = R.capKg || Math.max(1, Math.round(fishBiomass(S2) / 1000)); if (E.cap == null) E.cap = !!R.capKg;
  const blk = rbStepper('rbkg', `上限 ${E.kg}kg`) + `<label class="q2"><input type="checkbox" id="rbcap"${E.cap ? ' checked' : ''}> 次から総重量が${E.kg}kgを超えたら、超えた分を${E.cw === 'big' ? '大きい' : '小さい'}魚から出荷して</label>`;
  return h.replace('<div class="opts">', blk + '<div class="opts">'); }; }
document.addEventListener('change', e => { if (e.target && e.target.id === 'rbcap' && ROBOT.de) ROBOT.de.cap = e.target.checked; }, true);
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button[data-rbkg]'); if (!b || !S || !ROBOT.de) return; const E = ROBOT.de;
  E.kg = Math.max(1, (E.kg || 1) + (E.kg >= 20 ? 2 : 1) * +b.dataset.rbkg); e.stopImmediatePropagation(); ROBOT.uiKey = null; rbRender(); }, true);
document.addEventListener('pointerdown', e => { const b = e.target.closest('#cd-ask button[data-rb="crowdok"],#cd-ask button[data-rb="crowdkeep"]'); if (!b || !S || !S.rb || !ROBOT.de) return; const R = S.rb, E = ROBOT.de;
  if (E.cap) { const ch = R.capKg !== E.kg || R.capCw !== E.cw; R.capKg = E.kg; R.capCw = E.cw; if (ch) addLog(S, `ロボ：わかりました。総重量が${E.kg}kgを超えたら、超えた分を${E.cw === 'big' ? '大きい' : '小さい'}魚から毎朝9時に出荷します。`, 'info'); }
  else if (R.capKg) { delete R.capKg; delete R.capCw; addLog(S, 'ロボ：重さの上限はやめます。増えたらまた聞きます。', 'info'); } }, true);
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !h.includes('</details>')) return h; const R = rbOf(S2); if (!R.capKg) return h;
  const row = `<div class="rr"><span class="k">重さの上限</span><span class="v">${R.capKg}kgを超えたら${R.capCw === 'big' ? '大きい' : '小さい'}魚から出荷</span><button data-rr="crowd">変える</button></div>`;
  const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }
