// ===== ロボットの電池（2026-12-11）=====
// ロボは充電式。作業のたびに電池を使い、待っているあいだも少しずつ減る。
// 2026-12-13：充電は充電台（レジの右・ロボの待ち場所）に立っているときだけ。充電中は作業も質問もしない（餌は自動給餌器）。
// 充電のしかたはプレイヤーが決める：夜にまとめて（20時〜6時）／何%を切ったら何%まで。切れたら、2時間後に予備の電池で充電台へ戻る。
// 頼みごとを増やしすぎると、電池が切れてその時刻の作業（餌・収穫など）は飛ぶ。
// 充電の電気は電気代に乗る。停電中はポータブル電源から充電する（魚のポンプ・エアと電気を取り合う）。
const RBE_CAP = 1;          // 満充電のときの電気（kWh）＝100%
const RBE_IDLE = 0.4;       // 待っているあいだに減る（%/時）
const RBE_DOCK = 8;         // 充電台で1時間に充電できる（%/時）
const RBE_WAKE = 15;        // 切れたあと、ここまで充電できたら動き出す（%）
const RBE_COST = { feed: 2, weigh: 3, harvest: 4, plant: 4, sow: 3, drain: 6, wc: 12, strip: 1, dose: 2, corpse: 3, bsf: 3, sell: 3, stock: 3, equip: 3, pump: 4 }; // 作業1回で使う（%）
function rbE(S2) { if (S2.rbE == null) S2.rbE = 100; return S2.rbE; }
function rbDead(S2) { return !!S2.rbDown; }
function rbUse(S2, pct) { if (!rbOn(S2)) return; S2.rbE = Math.max(0, rbE(S2) - pct);
  if (S2.rbE <= 0 && !S2.rbDown) { S2.rbDown = true; addLog(S2, 'ロボ：電池が切れました。充電が' + RBE_WAKE + '%になるまで動けません。', 'warn'); } }
// 作業の見た目を出すところで電池を引く（早送りで見た目を省くときも引く）
{ const _t = rbTask; rbTask = function (kind, o) { if (typeof S !== 'undefined' && S && rbOn(S)) rbUse(S, RBE_COST[kind] || 2); return _t(kind, o); }; }
// 電池が切れているあいだは、決まりごとの作業も質問もしない
{ const _r = rbTick; rbTick = function (S2) { if (rbOn(S2) && (rbDead(S2) || S2.rbDock)) return; rbChgAsk(S2); return _r(S2); }; } // 充電台にいるあいだも
// 餌は自動給餌器が出すので、ロボの電池が切れていても止めない（2026-12-11：電池切れで餌が飛び、魚が飢えていた）
// 1時間ごと：待機で減る→充電する（電気代。停電中はポータブル電源から）
function rbChgOf(R) { return R.chg || { m: 'low', lo: 30, hi: 90 }; }
function rbChgTxt(C) { return C.m === 'night' ? '夜にまとめて（20時〜6時）' : `${C.lo}%を切ったら${C.hi}%まで`; }
function rbChgAsk(S2) { const R = rbOf(S2); if (R.chg == null && R.t0 != null && S2.t - R.t0 >= 48) rbAsk(S2, 'charge'); }
TICK_AFTER.push(S2 => { if (!rbOn(S2) || S2.over) return; const R = rbOf(S2), C = rbChgOf(R), h = hourOf(S2);
  rbE(S2); if (!S2.rbDock) S2.rbE = Math.max(0, S2.rbE - RBE_IDLE); if (S2.rbE <= 0 && !S2.rbDown) rbUse(S2, 0);
  // 充電台へ行く：切れたら2時間後に予備の電池で。決まりどおり（夜の20時／何%を切ったら）。ほかに、10%を切ったら必ず
  if (!S2.rbDock) { if (S2.rbDown) { S2.rbDownH = (S2.rbDownH || 0) + 1; if (S2.rbDownH >= 2) { S2.rbDock = true; S2.rbDownH = 0; addLog(S2, 'ロボ：予備の電池で、充電台まで戻りました。', 'info'); } }
    else if (C.m === 'night' ? h === 20 || S2.rbE < 10 : S2.rbE < Math.max(10, C.lo)) S2.rbDock = true; }
  let add = S2.rbDock ? Math.min(RBE_DOCK, 100 - S2.rbE) : 0; S2.rbChg = false;
  if (add > 0) { const kwh = add / 100 * RBE_CAP;
    if (!S2.outage) { const yen = kwh * ELEC_YEN_PER_KWH; S2.money -= yen; S2.stats.elec += yen; S2.stats.elecMonth += yen; ledger(S2, 'elec', -yen); S2.rbChg = true; }
    else if ((S2.batE || 0) > 0) { const k = Math.min(kwh, S2.batE); S2.batE -= k; add = k / RBE_CAP * 100; S2.rbChg = add > 0; if (S2.batE <= 0) addLog(S2, 'ポータブル電源が空になった（ロボの充電にも使っていた）。', 'bad'); }
    else add = 0;
    S2.rbE = Math.min(100, S2.rbE + add); }
  if (S2.rbDown && S2.rbE >= RBE_WAKE) { S2.rbDown = false; addLog(S2, `ロボ：充電が${Math.round(S2.rbE)}%になりました。動けます。`, 'info'); }
  // 充電台を離れる：夜まとめは6時（まだ20%なければ20%まで）。何%までは、そこまで
  if (S2.rbDock && !S2.rbDown && (C.m === 'night' ? h >= 6 && h < 20 && (S2.rbE >= 20 || S2.rbE >= 99.5) : S2.rbE >= Math.min(100, C.hi) - 0.01)) S2.rbDock = false;
});
// ---- 残量バー：日付カードのいちばん上（いつも見える場所） ----
function rbeBarHtml(S2) { if (!rbOn(S2)) return ''; const e = rbE(S2), c = rbDead(S2) ? '#d9543f' : e < 25 ? '#d9a33f' : '#5fbf8f';
  const st = rbDead(S2) ? (S2.rbDock ? '切れて充電台で充電中' : '切れて止まっている') : S2.rbDock ? (S2.rbChg ? (S2.outage ? '充電台・予備電源から充電中' : '充電台で充電中') : S2.outage ? '充電台・停電で充電できない' : '充電台') : '作業中';
  return `<div class="rbe${rbDead(S2) ? ' dead' : ''}"><span class="l">ロボ電池</span><span class="bar"><i style="width:${Math.round(e)}%;background:${c}"></i></span><span class="v">${Math.round(e)}%</span><span class="s">${st}</span></div>`; }
// ポータブル電源：持っていれば、ロボ電池の下に残量と今の状態（待機・使用中・充電中・空）を出す（2026-12-11）
function batBarHtml(S2) { const n = S2.batN || 0; if (!n || typeof batCap !== 'function') return ''; const cap = batCap(S2), e = Math.max(0, S2.batE || 0), pc = cap > 0 ? Math.min(100, e / cap * 100) : 0;
  const kw = S2.outage > 0 && typeof batLoadKW === 'function' ? batLoadKW(S2) : 0;
  const st = S2.outage > 0 ? (e > 0 ? `使用中・約${kw > 0 ? Math.floor(e / kw) : 99}時間` : '空・止まっている') : pc < 99.5 ? '充電中' : '待機';
  const c = S2.outage > 0 && e <= 0 ? '#d9543f' : S2.outage > 0 ? '#e0b04a' : '#6fa8d8';
  return `<div class="rbe${S2.outage > 0 && e <= 0 ? ' dead' : ''}"><span class="l">予備電源</span><span class="bar"><i style="width:${Math.round(pc)}%;background:${c}"></i></span><span class="v">${e.toFixed(1)}kWh</span><span class="s">${n}台・${st}</span></div>`; }
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-date' && typeof S !== 'undefined' && S) html = rbeBarHtml(S) + batBarHtml(S) + html; return _p(id, html); }; }
{ const st = document.createElement('style'); st.textContent = `body.cards .c-date .rbe { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; font: 700 12px var(--f-num, ui-monospace, monospace); color: #c9d0d3; }
body.cards .c-date .rbe .bar { flex: 1; height: 12px; background: #1a2024; border: 1px solid #3a464c; border-radius: 3px; overflow: hidden; }
body.cards .c-date .rbe .bar i { display: block; height: 100%; }
body.cards .c-date .rbe .v { min-width: 3.2em; text-align: right; font-size: 14px; } body.cards .c-date .rbe .s { color: #8a969c; font-weight: 600; font-size: 11px; white-space: nowrap; }
body.cards .c-date .rbe.dead { color: #ffb4a6; } body.cards .c-date .rbe.dead .s { color: #ffb4a6; }`; document.head.appendChild(st); }
// 決まりごとにも、何に電気を使うかを1行で
RULE_ROWS.push(S2 => {  if (!rbOn(S2)) return '';
  return (`<div class="fact" style="margin-top:6px">ロボの電池：作業1回で1〜12%・待つだけで1時間に${RBE_IDLE}%。充電は充電台で1時間に${RBE_DOCK}%（電気代）。充電中と、切れているあいだは、作業も質問もしない（餌は自動給餌器）。</div>`); });
// 魚がやせてきたら、ロボが見たことを言う（3日に1回まで。電池が切れていても目には入る）
TICK_AFTER.push(S2 => { if (!rbOn(S2) || S2.over || (S2.setup && !S2.setup.done) || hourOf(S2) !== 9) return; const h = rbHunger(S2), R = rbOf(S2);
  if (h.includes('やせ') && S2.t - (R.thinT || -1e9) >= 72) { R.thinT = S2.t; const day = (R.feedT || []).length * S2.feederG; addLog(S2, `ロボ：魚がやせてきています。餌はすぐ食べきっています（今は1日${day > 0 ? (day < 1 ? day.toFixed(2) : Math.round(day * 10) / 10) + 'g' : 'なし'}）。`, 'warn'); if (typeof rbTrouble === 'function') rbTrouble(S2, 'thin', { day: day > 0 ? (day < 1 ? day.toFixed(2) : Math.round(day * 10) / 10) + 'g' : 'なし' }); }
  if (h.includes('食べ残し') && S2.t - (R.leftT || -1e9) >= 72) { R.leftT = S2.t; const g = Math.round(S2.wFood || 0); addLog(S2, `ロボ：底に食べ残しがたまっています（約${g}g）。${h.includes('鈍い') ? '魚の食いが鈍い。' : ''}`, 'warn'); if (typeof rbTrouble === 'function') rbTrouble(S2, 'left', { g, slow: h.includes('鈍い') }); } }); // 2026-12-13 打つ手を選ぶ質問も
// 判断を聞く質問には、豆知識へのリンクを付ける（2026-12-11）
Object.assign(RB_TIP, { buy_k2co3: 'potassium', buy_fe: 'iron', buy_lime: 'kh', buy_feed: 'feedbudget', buy_nh3test: 'nh3', buy_dechlor: 'chlorine', buystrip: 'ph', sell: 'channel', crowd: 'stocking', expand: 'stocking', kengaku: 'channel', kenshu: 'channel' });
// ===== 作業のアップ：速さに関係なく出す。種類ごとに「次から出さない」を選べる（2026-12-11）=====
const CUTOFF = (() => { try { return JSON.parse(localStorage.getItem('cl_cutoff') || '{}') || {}; } catch (e) { return {}; } })();
function cutOffSave() { try { localStorage.setItem('cl_cutoff', JSON.stringify(CUTOFF)); } catch (e) { } }
const CUT_NM = { feed: '餌やり', harvest: '収穫', plant: '植え付け', drain: '排泥' };
// 早送り以上でも、作業が起きたらアップを出す（同じ作業は実時間で40秒に1回まで）
{ const _t = rbTask; rbTask = function (kind, o) {
  try { if (typeof speed !== 'undefined' && speed > FF + 1e-6 && RB_CUTS.includes(kind) && !CUTOFF[kind] && typeof S === 'object' && S && rbOn(S) && !rbDead(S)) {
    const nw = performance.now() / 1000, L0 = ROBOT.cutLast || (ROBOT.cutLast = {}); const cur = ROBOT.cut;
    if ((!cur || nw - cur.t0 > 4.6) && (!L0[kind] || nw - L0[kind] > 40)) { L0[kind] = nw; ROBOT.cut = { kind, t0: nw, sp: o && o.sp }; } } } catch (e) { }
  return _t(kind, o); }; }
// 出さないと決めた種類は、ゆっくりのときも出さない
{ const _c = cutDraw; cutDraw = function (now) { if (ROBOT.cut && CUTOFF[ROBOT.cut.kind]) ROBOT.cut = null; return _c(now); }; }
// アップの下に「次からこのアニメを出さない」
setInterval(() => { try {
  const vis = document.getElementById('cd-vis'); if (!vis) return; let el = document.getElementById('cutoff');
  if (!el) { el = document.createElement('label'); el.id = 'cutoff'; el.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:10px;z-index:4;display:flex;gap:6px;align-items:center;background:rgba(14,18,20,.78);color:#cfd6d9;border:1px solid #3a464c;border-radius:8px;padding:5px 10px;font:600 12px system-ui;white-space:nowrap';
    el.innerHTML = '<input type="checkbox"><span></span>'; el.querySelector('input').onchange = e => { const k = el.dataset.k; if (!k) return; if (e.target.checked) { CUTOFF[k] = true; ROBOT.cut = null; } else delete CUTOFF[k]; cutOffSave(); };
    if (getComputedStyle(vis).position === 'static') vis.style.position = 'relative'; vis.appendChild(el); }
  const k = ROBOT.cut, live = k && performance.now() / 1000 - k.t0 < 4.1 && typeof zenShown === 'function' && zenShown();
  el.hidden = !live; el.style.display = live ? 'flex' : 'none'; if (live && el.dataset.k !== k.kind) { el.dataset.k = k.kind; el.querySelector('span').textContent = `次から「${CUT_NM[k.kind] || k.kind}」のアニメを出さない`; el.querySelector('input').checked = !!CUTOFF[k.kind]; }
} catch (e) { } }, 150);
// 決まりごとに：出さないことにしたアニメを戻す
RULE_ROWS.push(S2 => { const off = Object.keys(CUTOFF).filter(k => CUTOFF[k]); if (!off.length) return '';
  return (`<div class="fact" style="margin-top:6px">出さないアニメ：${off.map(k => CUT_NM[k] || k).join('・')} <button class="rbtip" data-cutback="1">また出す</button></div>`); });
document.addEventListener('click', e => { const b = e.target.closest('[data-cutback]'); if (!b) return; for (const k in CUTOFF) delete CUTOFF[k]; cutOffSave(); if (typeof rbRulesRender === 'function') rbRulesRender(); }, true);

// 充電のしかたを聞く（2026-12-13）
rbAskHtml(['charge'], S2 => { const R = rbOf(S2), a = R.asks[0]; if (!ROBOT.de || ROBOT.de.chg == null) ROBOT.de = Object.assign({ chg: true }, rbChgOf(R)); const E = ROBOT.de;
  const more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '';
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">電池の充電は、いつしますか？${more}<div class="fact">充電台に立っているあいだだけ充電できる（1時間に${RBE_DOCK}%）。充電中は作業も質問もしない（餌は自動給餌器が出す）。いまの電池 ${Math.round(rbE(S2))}%。作業1回で1〜12%使う</div></div>
    <div class="row dd"><button data-rbcm="night" aria-pressed="${E.m === 'night'}">夜にまとめて</button><button data-rbcm="low" aria-pressed="${E.m === 'low'}">減ったら</button></div>
    ${E.m === 'night' ? '<div class="row">20時に充電台へ行き、翌朝6時まで充電する。昼に10%を切ったときも戻る</div>' : rbStepper('rbclo', E.lo + '%を切ったら') + rbStepper('rbchi', E.hi + '%まで')}
    <div class="opts"><button class="go" data-rb="chargeok">これで頼む</button></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'charge') return; const E = ROBOT.de; if (!E) return;
  if (b.dataset.rbcm) E.m = b.dataset.rbcm; else if (b.dataset.rbclo) E.lo = Math.max(10, Math.min(E.hi - 10, E.lo + 10 * +b.dataset.rbclo)); else if (b.dataset.rbchi) E.hi = Math.max(E.lo + 10, Math.min(100, E.hi + 10 * +b.dataset.rbchi));
  else if (b.dataset.rb === 'chargeok') { R.chg = { m: E.m, lo: E.lo, hi: E.hi }; R.asks.shift(); ROBOT.de = null; addLog(S, `ロボ：わかりました。充電は${rbChgTxt(R.chg)}にします。`, 'info'); save(); }
  else return;
  e.stopImmediatePropagation(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
RULE_ROWS.push(S2 => rbOn(S2) ? `<div class="rr"><span class="k">充電</span><span class="v">${rbChgTxt(rbChgOf(rbOf(S2)))}</span><button data-rr="charge">変える</button></div>` : '');
