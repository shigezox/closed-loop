// ===== 始まり方（2026-12-10）：がらんどうの土地にロボが1体。挨拶して、何をいくつ置くか聞き、注文→箱が届く→据え付け =====
// 答えるたびに、本編の状態を答えどおりに組み立て直す（S を作り直す。日時は引き継ぐ）。時計は最初から実時間で動いている。据えていない物は全景に描かない（zen.js の zb）
// 質問は据え付けを待たずに先へ進む。全部据え終わったら「世話を始めて」でロボの毎日の仕事が始まる
// 顕微鏡は初めの設備に入れる（お店には出さない）。昔は door.js にあった
{ const _sm = startMain; startMain = function (S, o) { const r = _sm(S, o); if (!r) S.eq.scope = true; return r; }; }
const LAND_M = 50;            // 土地の横幅（m）。2026-12-16 作者：35→50m（ベッドがあと6台ほど置ける）
const LAND_FIXED = 3.85 + 3.1; // 通路・機械・顕微鏡の机・売り場のぶん
const SU_PER_TANK = 60;       // 1トンタンク1台に入れられる魚の数の上限
const SU_KINDS = ['tank', 'drum', 'sep', 'sump', 'mach', 'pipe', 'bed', 'fish', 'bsf', 'scope', 'shelf', 'reg', 'equip'];
const SU_SHOP = { shelf: 20000, reg: 15000 }; // 売り場：棚（横2m・3段）とレジ台 // 据え付ける順
const SU_NAME = { tank: '魚のタンク', drum: 'バイオチップ槽', sep: '分離層', sump: 'サンプ', mach: 'ポンプと計器', pipe: '配管', bed: '栽培ベッド', fish: '魚', bsf: 'ミズアブのコンポスト', scope: '顕微鏡', shelf: '売り場の棚', reg: 'レジ台', equip: '機材' };
function suUsed(o) { return (o.tanks || 0) * 1.4 + (o.drums || (o.tanks ? 1 : 0)) * 0.7 + Math.max(0, (o.seps || 1) - 1) * 0.75 + (o.beds || 0) * 2.55; } // 土地の使い方（m）：タンク1.4・チップ槽0.7・分離層2台目から0.75・ベッド2.55
function suLandLeft(o) { return LAND_M - LAND_FIXED - suUsed(o); }
function suMax(o, k, cap) { let n = Math.max(1, o[k] || 1); const t = Object.assign({}, o); while (n < cap) { t[k] = n + 1; if (LAND_M - LAND_FIXED - suUsed(Object.assign(t, { beds: Math.max(1, t.beds || 1), tanks: Math.max(1, t.tanks || 1) })) < 0) break; n++; } return n; }
function suMaxTanks(o) { return suMax(o, 'tanks', 20); }
function suMaxBeds(o) { return suMax(o, 'beds', 30); }

// 答えどおりに組み立て直す
// タンクの質問で、一緒に頼む物も込みの合計を見せる（2026-12-16 テスター：¥60,000と出ていたのに¥334,800減った）。計算は suApply と同じ
function suTankCost(o) { try { const S2 = newGame(); S2.money = 0; startMain(S2, { tanks: o.tanks || 1, seps: o.seps || 1, drums: o.drums || 1, beds: o.beds || 1, bed: o.bed || 'media', fish: o.fish || 'tilapia', n: o.n || 1, house: !!o.house, keepFish: false });
  const F = MAIN_FISH[o.fish || 'tilapia'], full = MAIN_FUND - S2.money; return full - MAIN_KIT.sep * (o.seps || 1) - MAIN_KIT.chips * (o.drums || 1) - (o.house ? MAIN_KIT.house : 0) - MAIN_KIT.bed[o.bed || 'media'] * (o.beds || 1) - ((o.n || 1) * F.price + 6000) - MAIN_KIT.bsf - 9800; } catch (e) { return MAIN_KIT.tank * (o.tanks || 1); } }
function suApply() {
  const su = S.setup, o = su.opts, keep = { setup: su, stageN: S.stageN }; su.ans = su.ans || {};
  const S2 = newGame(); S2.money = 0; if (typeof S === 'object' && S && S.setup) S2.t = S.t; // 日時は止めずに引き継ぐ
  startMain(S2, { tanks: o.tanks || 1, seps: o.seps || 1, drums: o.drums || 1, beds: o.beds || 1, bed: o.bed || 'media', fish: o.fish || 'tilapia', n: o.n || 1, house: !!o.house, keepFish: false });
  S2.bsf = o.bsf ? S2.bsf : null; S2.eq.scope = !!o.scope;
  // お金は答えたぶんだけ引く（まだ聞いていない物は払わない）
  const A = su.ans, full = MAIN_FUND - S2.money, F = MAIN_FISH[o.fish || 'tilapia'];
  const part = { shop: SU_SHOP.shelf + SU_SHOP.reg, sep: MAIN_KIT.sep * (o.seps || 1), drum: MAIN_KIT.chips * (o.drums || 1), house: o.house ? MAIN_KIT.house : 0, bed: MAIN_KIT.bed[o.bed || 'media'] * (o.beds || 1), fish: (o.n || 1) * F.price + 6000, bsf: MAIN_KIT.bsf, scope: 9800 };
  part.tank = full - part.sep - part.drum - part.house - part.bed - part.fish - part.bsf - part.scope;
  S2.money = MAIN_FUND - (A.house ? part.house : 0) - (A.tank ? part.tank : 0) - (A.shop ? part.shop : 0) - (A.sep ? part.sep : 0) - (A.drum ? part.drum : 0) - (A.bed ? part.bed : 0) - (A.fish ? part.fish : 0) - (A.extra ? (o.bsf ? part.bsf : 0) + (o.scope ? part.scope : 0) : 0);
  S2.fishAll = S2.fish; if (!(su.set.fish > 0)) S2.fish = [];
  if (A.equip) for (const id of o.eq || []) { const it = SHOP.find(x => x.id === id); const k = it && it.bedled ? Math.min(o.ledN || 1, S2.slots || 1) : it && it.eq === 'circ' ? Math.min(o.circN || S2.slots || 1, S2.slots || 1) : it && it.batt ? o.batN || 1 : 1; for (let j = 0; j < k; j++) if (buy(S2, id)) break; } // 選んだ機材・消耗品（店で買うのと同じ）
  Object.assign(S2, keep); S2.rb = S2.rb || {}; S = S2; S.rb.asks = []; save();
}
// 答えたら注文する（ロボが端末をいじる→箱が届く）
function suOrder(list) { S.setup.orders.push(list); }
function suNext(q) { S.setup.q = q; save(); ROBOT.uiKey = null; rbRender(); }

// ---- 質問 ----
function suHtml() {
  const su = S.setup, o = su.opts, head = `<img class="face" src="${rbFace()}" alt="ロボ">`, Y = n => '¥' + Math.round(n).toLocaleString();
  const left = `<div class="fact">手持ち ${Y(S.money)}／土地の残り ${Math.max(0, suLandLeft(o)).toFixed(1)}m（横幅${LAND_M}m）</div>`;
  const step = (k, txt) => `<div class="row"><button data-su${k}="-1">−</button><span class="num">${txt}</span><button data-su${k}="1">＋</button></div>`;
  const tog = (k, txt) => `<button data-sup="${k}" data-v="${!o[k]}" aria-pressed="${!!o[k]}">${txt}</button>`; // 付ける物：押すと色が変わる（選んだ状態）
  const pick = (k, v, txt) => `<button data-sup="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${txt}</button>`;
  if (su.q === 'hello') return head + `<div class="q">こんにちは。今日からここで作業をするロボットです。<div class="fact">魚を飼って、その水で野菜を育てます。魚のフンを菌が肥料に変え、野菜が水をきれいにして魚に返します。何をいくつ置くか決めてもらえれば、注文して据え付けます。手持ちは${Y(MAIN_FUND)}です。まずパイプハウス（10坪・${Y(MAIN_KIT.house)}）を建てます。</div></div>
    <div class="opts"><button class="go" data-su="hello">はじめましょう</button></div>`;
  if (su.q === 'tank') { if (!o.tanks) o.tanks = 1; o.tanks = Math.min(o.tanks, suMaxTanks(o));
    return head + `<div class="q">魚のタンク（1トン）は何台にしますか？${left}</div>${step('t', o.tanks + '台')}
    <div class="fact">1台 ${Y(MAIN_KIT.tank)}。ヒーター・ブロワー・サンプ（1トン）・ポンプ・計器・配管も一緒に頼みます。<br><b>${o.tanks}台で合計 ${Y(suTankCost(o))}</b>（タンクと一緒に頼む物も込み）</div>
    <div class="opts"><button class="go" data-su="tank">これで頼む</button></div>`; }
  if (su.q === 'equip') { const Ls = rbEquipList(S), sel = o.eq || (o.eq = []), free = S.slots || 1; o.ledN = Math.max(1, Math.min(free, o.ledN || 1)); o.circN = Math.max(1, Math.min(free, o.circN || free)); o.batN = Math.max(1, Math.min(10, o.batN || 1));
    const qty = it => it.bedled ? o.ledN : it.eq === 'circ' ? o.circN : it.batt ? o.batN : 1, tot = Ls.filter(it => sel.includes(it.id)).reduce((t, it) => t + it.price * qty(it), 0);
    return head + `<div class="q">ほかに、最初から買っておく機材や消耗品はありますか？${left}</div>
    <div class="eqs">${Ls.map(it => { const n = SHOP_NM[it.id] || [it.name, it.what]; return `<button data-sueq="${it.id}" aria-pressed="${sel.includes(it.id)}"><b>${n[0]}</b><small>${n[1]}</small><i>¥${it.price.toLocaleString()}</i></button>`; }).join('')}</div>
    ${sel.includes('bedled') && free > 1 ? `${step('l', '育成LED ' + o.ledN + '台（ベッド' + free + '台）')}` : ''}
    ${sel.includes('circ') && free > 1 ? `${step('c', 'サーキュレーター ' + o.circN + '台（ベッド' + free + '台）')}` : ''}
    ${sel.includes('batt') ? `${step('bt', 'ポータブル電源 ' + o.batN + '台（' + o.batN + 'kWh）')}` : ''}
    <div class="opts"><button class="go" data-su="equip">${sel.length ? `これを頼む（¥${tot.toLocaleString()}）` : '今はいらない'}</button></div>`; }
  if (su.q === 'shop') return head + `<div class="q">ハウスの入口の脇に、売り場を作ります。${left}</div>
    <div class="fact">棚（横2m・3段）${Y(SU_SHOP.shelf)}とレジ台（50cm）${Y(SU_SHOP.reg)}。採れた野菜を棚に並べ、来たお客さんにレジで渡します。</div>
    <div class="opts"><button class="go" data-su="shop">作って</button></div>`;
  if (su.q === 'sep') { if (!o.seps) o.seps = 1; o.seps = Math.min(o.seps, suMax(o, 'seps', 20));
    return head + `<div class="q">分離層（100L）は何台にしますか？${left}</div>${step('s', o.seps + '台')}
    <div class="fact">1台 ${Y(MAIN_KIT.sep)}。魚の糞と食べ残しを沈めてためる。つなぐ台数が多いほど多く取れ、底がいっぱいになるまでの日数も延びる。</div>
    <div class="opts"><button class="go" data-su="sep">これで頼む</button></div>`; }
  if (su.q === 'drum') { if (!o.drums) o.drums = 1; o.drums = Math.min(o.drums, suMax(o, 'drums', 40));
    return head + `<div class="q">バイオチップ槽（200Lのドラム缶）は何台にしますか？${left}</div>${step('d', o.drums + '台')}
    <div class="fact">1台 ${Y(MAIN_KIT.chips)}。中のプラスチックの粒に硝化菌が住み、アンモニアを亜硝酸・硝酸に変える。台数が多いほど菌の住める場所が増える。</div>
    <div class="opts"><button class="go" data-su="drum">これで頼む</button></div>`; }
  if (su.q === 'bed') { if (!o.beds) o.beds = 1; o.beds = Math.min(o.beds, suMaxBeds(o));
    return head + `<div class="q">野菜を育てるベッドの方式と台数は？${left}</div>
    <div class="row">${pick('bed', 'media', 'メディア')}${pick('bed', 'nft', 'NFT')}${pick('bed', 'dwc', 'DWC')}</div>${step('b', o.beds + '台')}
    <div class="fact">${{ media: 'メディアベッド：焼いた粘土の粒を敷く。粒が菌の住みかにもなる。', nft: 'NFT：塩ビの管に水を薄く流す。安くて軽い。停電で根がすぐ乾く。', dwc: 'DWC：発泡の板に浮かべる。葉物が速い。エアが止まると根腐れ。' }[o.bed || 'media']}1台 ${Y(MAIN_KIT.bed[o.bed || 'media'])}（2.4m²）。</div>
    <div class="opts"><button class="go" data-su="bed">これで頼む</button></div>`; }
  if (su.q === 'fish') { const F = MAIN_FISH[o.fish || 'tilapia'], mx = SU_PER_TANK * (o.tanks || 1); if (!o.n) o.n = 10; o.n = Math.min(o.n, mx);
    return head + `<div class="q">魚は何を何匹にしますか？${left}</div>
    <div class="row">${pick('fish', 'tilapia', 'ティラピア')}${pick('fish', 'catfish', 'ナマズ')}${pick('fish', 'trout', 'ニジマス')}</div>${step('n', o.n + '匹')}
    <div class="fact">${{ tilapia: 'ティラピア：暖かい水が好き。育つのが速い。', catfish: 'ナマズ：丈夫で酸欠にやや強い。寒いと食べずに休むが、凍る手前まで生きる。亜硝酸には弱い。', trout: 'ニジマス：冷たい水が好き。暑いと弱る。' }[o.fish || 'tilapia']}1匹 ${Y(F.price)}・合計 ${Y(F.price * o.n)}。タンク1台に${SU_PER_TANK}匹まで。</div>
    <div class="opts"><button class="go" data-su="fish">これで頼む</button></div>`; }
  if (su.q === 'extra') return head + `<div class="q">ほかに付けますか？${left}</div>
    <div class="row">${tog('bsf', 'ミズアブのコンポスト ' + Y(MAIN_KIT.bsf))}</div>
    <div class="row">${tog('scope', '顕微鏡 ' + Y(9800))}</div>
    <div class="fact">ミズアブ：野菜くずとヘドロを食べ、幼虫が魚の餌になります。顕微鏡：培地の粒の菌をのぞけます。</div>
    <div class="opts"><button class="go" data-su="extra">これで頼む</button></div>`;
  if (su.q === 'wait' || su.q === 'go') { const rest = suRest();
    return head + `<div class="q">${rest ? `据え付けています。あと${rest}つ。` : '据え付けが終わりました。'}<div class="fact">手持ち ${Y(S.money)}。餌の時刻や植える物は、そのつど聞きます。</div></div>
    <div class="opts"><button class="go" data-su="start"${rest ? ' disabled' : ''}>世話を始めて</button></div>`; }
  return '';
}
function suRest() { const su = S.setup; let n = su.orders.reduce((a, l) => a + l.reduce((b, x) => b + x.n, 0), 0); for (const k of SU_KINDS) n += Math.max(0, (su.box[k] || 0) - (su.set[k] || 0)); return n; }

document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.setup || S.setup.done) return; e.stopPropagation();
  const su = S.setup, o = su.opts, d = b.dataset;
  if (d.sup) { const k = d.sup, v = d.v; o[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'house' || k === 'bed') { suApply(); } ROBOT.uiKey = null; rbRender(); return; }
  if (d.sut) { o.tanks = Math.max(1, Math.min(suMaxTanks(o), (o.tanks || 1) + +d.sut)); ROBOT.uiKey = null; rbRender(); return; }
  if (d.sueq) { const sel = o.eq || (o.eq = []), k = sel.indexOf(d.sueq); if (k >= 0) sel.splice(k, 1); else sel.push(d.sueq); ROBOT.uiKey = null; rbRender(); return; }
  if (d.subt) { o.batN = Math.max(1, Math.min(10, (o.batN || 1) + +d.subt)); ROBOT.uiKey = null; rbRender(); return; }
  if (d.suc) { o.circN = (o.circN || 1) + +d.suc; ROBOT.uiKey = null; rbRender(); return; }
  if (d.sul) { o.ledN = (o.ledN || 1) + +d.sul; ROBOT.uiKey = null; rbRender(); return; }
  if (d.sus) { o.seps = Math.max(1, Math.min(suMax(o, 'seps', 20), (o.seps || 1) + +d.sus)); ROBOT.uiKey = null; rbRender(); return; }
  if (d.sud) { o.drums = Math.max(1, Math.min(suMax(o, 'drums', 40), (o.drums || 1) + +d.sud)); ROBOT.uiKey = null; rbRender(); return; }
  if (d.sub) { o.beds = Math.max(1, Math.min(suMaxBeds(o), (o.beds || 1) + +d.sub)); ROBOT.uiKey = null; rbRender(); return; }
  if (d.sun) { o.n = Math.max(10, Math.min(SU_PER_TANK * (o.tanks || 1), (o.n || 10) + 10 * +d.sun)); ROBOT.uiKey = null; rbRender(); return; }
  const v = d.su; if (!v) return;
  if (v === 'hello') { su.ans.house = true; o.house = true; suApply(); addLog(S, 'ロボ：パイプハウス（10坪）を建てました。', 'info'); return suNext('tank'); } // ハウスは建てるだけ（露地は無し。2026-12-10）
  if (v === 'tank') { su.ans.tank = true; suApply(); suOrder([{ k: 'tank', n: o.tanks }, { k: 'sump', n: 1 }, { k: 'mach', n: 1 }, { k: 'pipe', n: 1 }]); return suNext('sep'); }
  if (v === 'sep') { su.ans.sep = true; suApply(); suOrder([{ k: 'sep', n: o.seps }]); return suNext('drum'); }
  if (v === 'drum') { su.ans.drum = true; suApply(); suOrder([{ k: 'drum', n: o.drums }]); return suNext('bed'); }
  if (v === 'bed') { su.ans.bed = true; suApply(); suOrder([{ k: 'bed', n: o.beds }]); return suNext('fish'); }
  if (v === 'fish') { su.ans.fish = true; suApply(); suOrder([{ k: 'fish', n: 1 }]); return suNext('extra'); }
  if (v === 'extra') { su.ans.extra = true; suApply(); const l = []; if (o.bsf) l.push({ k: 'bsf', n: 1 }); if (o.scope) l.push({ k: 'scope', n: 1 }); if (l.length) suOrder(l); return suNext('equip'); }
  if (v === 'equip') { su.ans.equip = true; suApply(); const n = (o.eq || []).length; if (n) { suOrder([{ k: 'equip', n: 1 }]); addLog(S, `ロボ：${(o.eq || []).map(id => (SHOP_NM[id] || [id])[0]).join('・')}を頼みました。`, 'info'); } return suNext('shop'); }
  if (v === 'shop') { su.ans.shop = true; suApply(); suOrder([{ k: 'shelf', n: 1 }, { k: 'reg', n: 1 }]); return suNext('wait'); }
  if (v === 'start') { if (suRest()) return; suFinish(); }
}, true);

function suFinish() {
  const su = S.setup; su.done = true; if (S.fishAll) { S.fish = S.fishAll; } delete S.fishAll;
  S.kit = Math.round(MAIN_FUND - S.money); // 初めの設備・魚（クリア画面で使う）
  addLog(S, `ロボ：据え付けが終わりました。手持ち ¥${Math.round(S.money).toLocaleString()} で始めます。`, 'good');
  save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true);
}

// ---- ロボの動き：注文（端末をいじる）→箱が届く→1つずつ据える ----
function suTx(k, i) { const L = zenLayout(); return { tank: L.tanks[i] + 0.6, drum: L.drums[i] + 0.3, sep: (L.seps ? L.seps[i] || L.sep : L.sep) + 0.3, sump: L.sumps[0] + 0.75, mach: L.mach + 0.6, pipe: (L.tanks[0] + L.sumps[0]) / 2 + 0.6, bed: (L.beds[i] || L.beds[0]).x + 1.2, fish: L.tanks[0] + 1.25, bsf: L.mach + 0.25, shelf: L.shop + 1.0, reg: L.reg + 0.7, equip: L.tanks[0] + 1.35, scope: L.scope - 0.25 }[k]; }
{ const _st = rbStep; rbStep = function (dt) { const c = ROBOT.cur; _st(dt);
  if (c && c.su && !c.ok && (ROBOT.cur !== c || c.ph === 'done' || c.ph === 'back') && S.setup) { c.ok = 1; const su = S.setup;
    if (c.kind === 'order') { for (const x of c.list) su.box[x.k] = (su.box[x.k] || 0) + x.n; addLog(S, 'ロボ：' + c.list.map(x => SU_NAME[x.k] + (x.n > 1 ? x.n : '')).join('・') + ' が届きました。', 'info'); }
    else { su.set[c.k] = (su.set[c.k] || 0) + 1; if (c.k === 'fish' && S.fishAll) S.fish = S.fishAll; }
    save(); ROBOT.uiKey = null; rbRender(); } }; }
setInterval(() => {
  if (typeof S !== 'object' || !S || !S.setup || S.setup.done || !isMain(S)) return;
  const su = S.setup;
  if (typeof speed === 'number' && speed > ANIM_MAX + 0.01) { // とても速いとき（1日1秒など）はロボの動きを描かないので、届く・据えるをその場で済ませる（2026-12-14 前は止まって進まなかった）
    ROBOT.q = ROBOT.q.filter(c => !c.su); if (ROBOT.cur && ROBOT.cur.su) ROBOT.cur = null;
    if (su.orders.length) { const list = su.orders.shift(); for (const x of list) su.box[x.k] = (su.box[x.k] || 0) + x.n; addLog(S, 'ロボ：' + list.map(x => SU_NAME[x.k] + (x.n > 1 ? x.n : '')).join('・') + ' が届きました。', 'info'); save(); ROBOT.uiKey = null; rbRender(); return; }
    for (const k of SU_KINDS) if ((su.box[k] || 0) > (su.set[k] || 0)) { su.set[k] = (su.set[k] || 0) + 1; if (k === 'fish' && S.fishAll) S.fish = S.fishAll; save(); ROBOT.uiKey = null; rbRender(); return; }
  } else if (ROBOT.cur || ROBOT.q.length) return;
  if (su.orders.length) { const list = su.orders.shift(); ROBOT.q.push({ kind: 'order', su: 1, list, tx: ROBOT.x, dir: 1, pose: 'lean', dur: 5 }); save(); return; }
  for (const k of SU_KINDS) if ((su.box[k] || 0) > (su.set[k] || 0)) { const i = su.set[k] || 0; ROBOT.q.push({ kind: 'install', su: 1, k, tx: suTx(k, i), dir: k === 'tank' || k === 'fish' ? -1 : 1, pose: k === 'fish' ? 'lean' : 'crouch', dur: k === 'pipe' ? 4 : 3 }); return; }
  if (su.q === 'wait' && !suRest()) { su.q = 'go'; ROBOT.uiKey = null; rbRender(); }
}, 300);

// 質問の枠は、据え付け中は setup の質問を出す
{ const _h = rbHtml; rbHtml = function (S2) { if (S2.setup && !S2.setup.done) return suHtml(); return _h(S2); }; }
// 時計は据え付け中も実時間で動く（止めない・メタな案内はしない）
{ const _rt = rbTick; rbTick = function (S2) { if (S2 && S2.setup && !S2.setup.done) return; return _rt(S2); }; } // 据え付けのあいだは、ロボの毎日の仕事（餌・測る…）はまだ

// タイトルの「はじめる」→ 設備選びの画面ではなく、がらんどうの土地へ
function suBegin() {
  S = newGame(); S.money = 0; S.setup = { q: 'hello', opts: { house: true, bed: 'media', fish: 'tilapia', bsf: false, scope: false }, set: {}, box: {}, orders: [], done: false };
  S.stageN = stageGet().cur; suApply(); ROBOT.x = 2; ROBOT.q = []; ROBOT.cur = null;
  if (typeof cardsWanted === 'function' && cardsWanted() && !CARDS.on) cardsEnable(true); if (typeof cardsCamTo === 'function') cardsCamTo('zen');
  setSpeed(RT); renderAll(true); ROBOT.uiKey = null; rbRender();
}
document.addEventListener('click', e => { const b = e.target.closest('#title button[data-t="go"]'); if (!b) return; setTimeout(suBegin, 0); });
// 設定の「最初からやり直す」→ 古い設備選びの画面ではなく、ロボの挨拶から
document.addEventListener('click', e => { const b = e.target.closest('button[data-a="reset"]'); if (!b || typeof confirmKey === 'undefined' || confirmKey !== 'reset') return; setTimeout(() => { if (!isMain(S) && typeof TITLE === 'object') { TITLE.done = false; if (TITLE.pick == null) TITLE.pick = stageGet().cur || 0; if (typeof setSpeed === 'function') setSpeed(0); } if (typeof closeSheets === 'function') closeSheets(); }, 0); /* やり直すはタイトルへ（2026-12-11）。開いていた設定は閉じる（2026-12-15） */ }, true);
// 押せないボタンは薄く（据え付けが終わるまでの「世話を始めて」など）
{ const st = document.createElement('style'); st.textContent = 'body.cards .c-ask button:disabled { opacity: .35; }'; document.head.appendChild(st); }
// 据え付けのあいだは、ほかの層（見学・魚の数・増設など）もロボに質問させない。早送りも止めない（2026-12-11：「ロボが聞いています」で早送りできず、据え付けが進まなかった）
{ const _a = rbAsk; rbAsk = function (S2, id, data) { if (S2 && S2.setup && !S2.setup.done) return; return _a(S2, id, data); }; }
{ const _ss = setSpeed; setSpeed = function (v) { if (typeof S === 'object' && S && S.setup && !S.setup.done && S.rb && S.rb.asks.length) S.rb.asks.length = 0; return _ss(v); }; }
// 据え付けのあいだは、速さボタンはロボの手の速さにだけ効く。時計は実時間のまま（最速で据え付けると1か月たっていた）
{ let last = 0; const _t = tick; tick = function (S2) { if (S2 && S2.setup && !S2.setup.done && S2 === S) { const now = performance.now(); if (now - last < 3600 * 1000 * 0.98) return; last = now; } return _t(S2); }; }
{ const _st = rbStep; rbStep = function (dt) { const k = (typeof S === 'object' && S && S.setup && !S.setup.done && speed > RT) ? (speed >= FF * 180 ? 8 : speed >= FF * 30 ? 6 : speed >= FF * 9 ? 4 : 2) : 1; return _st(dt * k); }; }
