// ===== 困りごと → 打つ手を選ぶ（2026-12-13）：水の困りごと・魚がやせる・野菜の品質 =====
// 試験紙で困りごとを見つけたら、ロボは打つ手を並べて聞く。答え（どれが正解か）は言わない。それぞれの効き方と代償だけ。
// 選んだ手は、いままでの質問（水換え・植える野菜・餌・粉・鉄・エア）を開くか、決まりごとを切り替える。
// 「このまま」は1週間たったらまた聞く。「もう聞かない」は決まりごとの「しないこと」から戻せる。
const TROUBLE = {
  no3hi: { name: '硝酸が高いとき', q: a => `硝酸が${a.v}mg/Lです。`,
    fact: '硝酸は魚にはあまり害がない。多すぎると葉物が伸びすぎて味が落ちる。野菜が吸う量より、餌から出る量が多いとたまっていく。',
    acts: [['wc', '水換えの間隔を決める', 'すぐ減る。水道代とカルキ抜きを使い、カリ・鉄も一緒に減る'],
      ['plan', '植える野菜を見直す', '窒素をよく吸う野菜（トマトなど）は硝酸を減らす。植え替えのあいだベッドが空く'],
      ['feed', '餌の表を見直す', '出る窒素が減る。魚の育ちは遅くなる'],
      ['crowd', '魚の数を見直す', '魚が少ないほど、出る窒素が減る。売る魚・育てる魚が減る', S2 => rbAlive(S2) >= 2]] },
  no2hi: { name: '亜硝酸が高いとき', q: a => `亜硝酸が${a.v}mg/Lです。`,
    fact: '亜硝酸は魚のえらに悪い。亜硝酸を食べる菌が足りないと残る。餌が多いほど増え、水が冷たいと菌は鈍る。',
    acts: [['feed', '餌の表を見直す', '亜硝酸のもとが減る。魚の育ちは遅くなる'],
      ['wc', '水換えの間隔を決める', 'すぐ薄まる。水道代とカルキ抜きを使う'],
      ['air', 'エアポンプの強さを変える', '菌は酸素を使って働く。強くすると電気代が増える'],
      ['salt', '塩を入れる', '塩化物が、えらに亜硝酸が入るのを防ぐ。亜硝酸そのものは減らない。入れすぎると野菜が傷む'],
      ['crowd', '魚の数を見直す', '魚が少ないほど、亜硝酸のもとが減る。売る魚・育てる魚が減る', S2 => rbAlive(S2) >= 2]] },
  nh3hi: { name: 'アンモニアが高いとき', q: a => `アンモニアが${a.v}mg/Lです。`,
    fact: 'アンモニアは魚にいちばん害がある。アンモニアを食べる菌が足りないか、餌や死んだ魚が多いと増える。pHと水温が高いほど毒が強い。',
    acts: [['feed', '餌の表を見直す', 'アンモニアのもとが減る。魚の育ちは遅くなる'],
      ['wc', '水換えの間隔を決める', 'すぐ薄まる。水道代とカルキ抜きを使う'],
      ['air', 'エアポンプの強さを変える', '菌は酸素を使って働く。強くすると電気代が増える'],
      ['crowd', '魚の数を見直す', '魚が少ないほど、アンモニアのもとが減る。売る魚・育てる魚が減る', S2 => rbAlive(S2) >= 2]] },
  phlo: { name: 'KHが下がったとき', q: a => `KHが${a.v}、pHが${a.ph}です。`,
    fact: 'KHは酸を受け止める力。菌が働くと水は酸っぱくなる。KHを使い切ると、pHが急に下がって菌も魚も弱る。',
    acts: [['powder', 'KHの粉を決める', '消石灰はカルシウム、炭酸カリウムはカリも足す。入れすぎるとpHが上がる'],
      ['shell', 'カキ殻を減ったら足す', 'pHが下がるほどよく溶ける。効きはゆっくり'],
      ['wc', '水換えの間隔を決める', '水道水のKHで少し戻る。水道代とカルキ抜きを使う']] },
  phhi: { name: 'pHが高いとき', q: a => `pHが${a.v}です。`,
    fact: 'pHが7.5を超えると、野菜が鉄を吸いにくくなり、新しい葉が黄色くなりやすい。アンモニアの毒も強くなる。',
    acts: [['powder', 'KHの粉を見直す', '粉を減らす・止めると、pHはゆっくり下がっていく'],
      ['iron', '鉄キレートを決める', '吸いにくくなった鉄を、吸いやすい形で足す']] },
  // 水のほかの困りごと（2026-12-13）
  thin: { name: '魚がやせてきたとき', q: a => `魚がやせてきています（1日の餌 ${a.day}）。`,
    fact: '魚は餌が足りないか、狭くて弱い魚が食べられないとやせる。水が冷たいと食べる量が減る。',
    acts: [['feed', '餌の表を見直す', '食べる量が増える。食べ残しは水を汚す'],
      ['crowd', '魚の数を見直す', '1匹あたりの餌と場所が増える。売る魚・育てる魚が減る', S2 => rbAlive(S2) >= 2],
      ['heat', 'ヒーターの温度を見直す', '水が温かいとよく食べる。電気代が増える', S2 => !!S2.eq.heater]] },
  left: { name: '底に食べ残しがたまったとき', q: a => `底に食べ残しがたまっています（約${a.g}g${a.slow ? '・魚の食いが鈍い' : ''}）。`, // 2026-12-13 これが続くと、気づかないうちに魚が一斉に弱って死んでいた
    fact: '食べ残しは底で腐り、エラや鰭を傷める。弱りは目に見えないまま少しずつ進む。水が冷たいと魚は食べる量が減る（ティラピアは24℃を切ると食いが落ちる）。',
    acts: [['feed', '餌の表を見直す', '残らない量にすると水が汚れない。減らしすぎるとやせる'],
      ['heat', 'ヒーターの温度を見直す', '水が温かいとよく食べる。電気代が増える', S2 => !!S2.eq.heater]] },
  clog: { name: '培地が詰まったとき', q: a => `ベッド${a.b}の粒が${a.c}%詰まっています（${a.nm}が植わっている）。`, // 2026-12-13 長く採るトマトは抜かないので、洗う機会が来なかった
    fact: '決まりごとで「洗わない」にしているので、ロボは自分からは洗わない。50%を超えると根のまわりの水が入れ替わらず、根が傷んで品質が下がる。シマミミズがいると、たまり方が半分になる。',
    acts: [['wash', '株を抜いて洗う', 'いまの株は失う。粒はきれいになる。電池を25%使う']] },
  qlow: { name: '野菜の品質が下がったとき', q: a => `ベッド${a.b}の${a.nm}の品質が${a.q}まで下がっています${a.sy ? `（${a.sy}）` : ''}。`, // 見た目の症状だけ。原因は言わない
    fact: `品質が${URI_QOK}を切ると棚に出せず加工用に安く、${URI_QTOSS}を切ると売り物にならずコンポストへ。暑さ・寒さ・光・肥料（窒素・カリ・鉄）・pHで品質は下がる。`,
    acts: [['plan', '植える野菜を見直す', '季節や水温に合う野菜に替える。植え替えのあいだベッドが空く'],
      ['led', 'ベッドのLEDを見直す', '光が足りないと育ちと品質が落ちる。電気代が増える', S2 => !!S2.eq.led],
      ['iron', '鉄キレートを決める', '新しい葉が黄色いときは鉄が足りないことが多い'],
      ['powder', 'KHの粉を決める', '炭酸カリウムはカリも足す。葉のふちが焼けるときはカリ不足が多い']] },
};
for (const id in TROUBLE) { RB_NO_NAME[id] = TROUBLE[id].name + 'に聞くこと'; RB_LATER_H[id] = 24 * 7; }
// 困りごとを聞く（同じ困りごとは7日に1回まで）
function rbTrouble(S2, id, data) { const R = rbOf(S2), T = (R.trT = R.trT || {}); if (S2.t - (T[id] ?? -1e9) < 24 * 7) return; T[id] = S2.t; rbAsk(S2, id, data); }
// 試験紙を測ったあとに見る（rbStrip から呼ぶ）。KHと硝酸は rbStrip の中で前から見ている
function rbTroubleCheck(S2) { const T = S2.test; if (!T) return;
  if (T.no2 >= 1) rbTrouble(S2, 'no2hi', { v: T.no2 });
  if (T.ph >= 7.8) rbTrouble(S2, 'phhi', { v: T.ph });
  const N = S2.nh3Test; if (N && N.t === S2.t && N.v >= 1) rbTrouble(S2, 'nh3hi', { v: N.v }); }
rbAskHtml(Object.keys(TROUBLE), S2 => { const R = rbOf(S2), a = R.asks[0], X = TROUBLE[a.id];
  const more = rbTipLink(a.id) + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">${X.q(a)}どうしますか？${more}<div class="fact">${X.fact}<br>「このまま」なら1週間後にまた聞きます。</div></div>
    <div class="trb">${X.acts.map(([k, t, w, ok], i) => ok && !ok(S2) ? '' : `<button data-rbx="${i}"><b>${t}</b><small>${w}</small></button>`).join('')}</div>
    <div class="opts"><button data-rbx="keep">このまま</button><button data-rbx="quiet">もう聞かない</button></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button[data-rbx]'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || !TROUBLE[a.id]) return;
  e.stopImmediatePropagation(); const X = TROUBLE[a.id], v = b.dataset.rbx; R.asks.shift();
  if (v === 'keep') { (R.later = R.later || {})[a.id] = S.t; addLog(S, 'ロボ：わかりました。このままにします。', 'info'); }
  else if (v === 'quiet') { (R.never = R.never || {})[a.id] = true; addLog(S, `ロボ：わかりました。${X.name}は、もう聞きません（決まりごとから戻せます）。`, 'info'); }
  else { const k = X.acts[+v][0];
    if (k === 'salt') { const g = Math.round(50 * S.vol / 607); if (rbHave(S, R, 'salt', g)) { const c0 = C.cl(S); doseSalt(S, g); addLog(S, `ロボ：塩を${g}g溶かしました（塩化物 ${Math.round(c0)}→${Math.round(C.cl(S))}mg/L）。`, 'info'); rbTask('dose', { tx: rbTankX(), pose: 'lean', dir: -1, dur: 3.5 }); } else (R.later = R.later || {})[a.id] = S.t - 24 * 6; }
    else if (k === 'shell') { R.autoShell = true; addLog(S, 'ロボ：わかりました。カキ殻は、減ったら足します。', 'info'); }
    else if (k === 'wash') { const i = a.b - 1; if (typeof rbE === 'function' && rbE(S) < CLOG_E) { (R.later = R.later || {})[a.id] = S.t; addLog(S, `ロボ：電池が${Math.round(rbE(S))}%で、洗うのに足りません（${CLOG_E}%使う）。株はそのままにして、また聞きます。`, 'warn'); }
      else { if (S.plants[i]) uproot(S, i); if (clogOf(S)[i] > 0) clogWash(S, i, '聞いて決めた'); } }
    else { if (R.later) delete R.later[k]; if (R.never) delete R.never[k]; R.asks = R.asks.filter(q => q.id !== k); ROBOT.de = null; ROBOT.pe = null; if (k === 'feed') rbEditInit(S);
      rbAsk(S, k, k === 'wc' && a.id === 'no3hi' ? { no3: a.v } : null); const q = R.asks.pop(); if (q) R.asks.unshift(q); } }
  save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
// 見た目：打つ手は1行ずつ、名前と代償
{ const st = document.createElement('style'); st.textContent = `#cd-ask .trb{display:grid;gap:6px;margin:8px 0}#cd-ask .trb button{display:block;text-align:left;padding:9px 12px;line-height:1.45}#cd-ask .trb button b{display:block;font-size:14px}#cd-ask .trb button small{display:block;font-size:12px;opacity:.75;font-weight:400}`; document.head.appendChild(st); }
