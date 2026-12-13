// ---- 完全おまかせ（2026-12-13）：ロボの動きと音楽を眺めるためのモード。右端の「おまかせ」で入れる・切る ----
// ・ロボの質問はロボの標準で黙って答える。設備は気候に合うもの（熱帯：電源／温暖地：保温カーテン・LED／寒冷地：それに加温機）と、余裕があれば仕込み場・ミミズ。ほかは断る。質問の札・普及員さん・困ったときの止まりと知らせは出さない（記録には残る）
// ・速さは 停止／1×／9× だけ（30×以上は押せない）
// ・ロボの標準：試験紙7日おき・水換え14日（硝酸が高い知らせのときはその数字）・排泥ヘドロ20%・pHの粉は交互に10日おき・鉄14日おき・LED6〜18時
// ・おまかせのあいだ、評判は79で頭打ち（クリアの80には届かない）
const AUTO = { on: false, last: null, n: 0, spd: null, paused: false, said: false };
const AUTO_PRESET = { strip: () => ({ d: 7 }), iron: () => ({ d: 14 }), drain: () => ({ d: 20, dd: 0 }), led: () => ({ d: 6, d2: 18, on: true }) };
const AUTO_NO = ['equip', 'solar', 'solarup', 'expand', 'xp'];
// 気候に合わせて入れる設備（2026-12-13）：熱帯は台風の停電に備えて電源、温暖地は保温カーテンとベッドのLED、寒冷地はそれに加温機
function autoClimateEq(S2) { return ({ tropic: ['batt'], temperate: ['curtain', 'bedled'], cold: ['curtain', 'heatpump', 'bedled'] })[S2.climate] || []; }
function autoPrep(a) {
  if (a.id === 'wc') ROBOT.de = { d: a.sug || 14 };
  else if (a.id === 'powder') ROBOT.pe = { kind: 'alt', d: 10, m: 1 };
  else if (AUTO_PRESET[a.id]) ROBOT.de = AUTO_PRESET[a.id]();
  else if (a.id === 'equip') { // 季節の設備の相談：仕込み場は、手持ちに100万円の余裕があれば建てる。メディアならミミズも入れる。ほかの設備は買わない（2026-12-13）
    const L = rbEquipList(S), want = [], has = id => L.some(it => it.id === id), price = id => (SHOP.find(it => it.id === id) || { price: 0 }).price;
    let left = S.money; for (const id of autoClimateEq(S)) { const k = id === 'bedled' ? Math.max(1, (S.slots || 1) - (typeof bedLedN === 'function' ? bedLedN(S) : 0)) : 1; if (has(id) && left >= price(id) * k + 500000) { want.push(id); left -= price(id) * k; } }
    if (has('kitchen') && left >= price('kitchen') + 1000000) want.push('kitchen'); if (has('worms') && left >= 300000) want.push('worms');
    ROBOT.pe = { eq: want, ledN: Math.max(1, (S.slots || 1) - (typeof bedLedN === 'function' ? bedLedN(S) : 0)) }; a._buy = want.length > 0; }
  else if (a.id === 'plant') { // 空いたベッド：気候に合う作物を混ぜて植え、次からは同じものを種から（2026-12-13 おまかせで種をまかなかった）
    const mix = { tropic: ['kangkong', 'basil', 'tomato', 'kangkong', 'chard', 'basil'], temperate: ['lettuce', 'chard', 'tomato', 'basil', 'lettuce', 'kangkong'], cold: ['lettuce', 'cress', 'chard', 'lettuce', 'tomato', 'cress'] }[S.climate] || ['lettuce', 'chard', 'basil', 'tomato'];
    const R = rbOf(S), map = {}; rbEmpty(S).forEach(i => { map[i] = (R.plan && R.plan[i]) || (R.lastSp || [])[i] || mix[i % mix.length]; }); ROBOT.pe = { map, sp: null, how: 'seed' }; R.replant = true; }
}
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && S && isMain(S) && !(S.setup && !S.setup.done) && !S.hold) {
    const i = html.indexOf('<div class="sp sp5">'), j = i < 0 ? -1 : html.indexOf('</div>', i);
    if (j > 0) html = html.slice(0, j) + `<button data-auto="1" aria-pressed="${AUTO.on}">おまかせ</button>` + html.slice(j);
  }
  return _p(id, html); }; }
function autoOff(why) { if (!AUTO.on) return; AUTO.on = false; AUTO.last = null; if (why && S) addLog(S, why, 'info'); if (typeof cardsRender === 'function') cardsRender(true); }
document.addEventListener('click', e => {
  const a = e.target.closest('#cd-date button[data-auto]');
  if (a) { if (AUTO.on) autoOff(); else { AUTO.on = true; AUTO.n = 0; AUTO.paused = false; if (typeof ROBOT === 'object') ROBOT.resume = null; if (speed === RT) setSpeed(FF); AUTO.spd = speed; if (S) addLog(S, 'おまかせにしました。ロボが自分の標準で決めて回します。おまかせのあいだ、評判は80に届きません。', 'info'); }
    if (typeof cardsRender === 'function') cardsRender(true); return; }
  const b = e.target.closest('#cd-date button[data-sp]');
  if (b && AUTO.on) { const v = spOf(b); AUTO.paused = v === RT; if (v !== RT) AUTO.spd = v; }
}, true);
setInterval(() => { try {
  if (!AUTO.on || !S || !isMain(S) || S.over || (S.setup && !S.setup.done)) return;
  if (typeof RULES2 === 'object' && RULES2.sheet) return; // 2026-12-13 自分で決まりごとを開いているあいだは、横から答えない（設備の相談が勝手に閉じていた）
  const R = S.rb, a = R && R.asks && R.asks[0];
  if (a) {
    const box = document.getElementById('cd-ask'); if (!box || box.hidden) return;
    if (AUTO.last === a) { if (++AUTO.n > 6) { autoOff('おまかせを止めました（ロボが答えを選べない質問が来たため）。'); return; } } else { AUTO.last = a; AUTO.n = 0; autoPrep(a); ROBOT.uiKey = null; rbRender(); return; }
    const no = AUTO_NO.includes(a.id) && !(a.id === 'equip' && a._buy) && (box.querySelector('button[data-rb="later"]') || box.querySelector('button[data-rb$="no"]'));
    const b = no || box.querySelector('button.go:not([disabled])') || box.querySelector('button[data-rb="later"]');
    if (!b) { autoOff('おまかせを止めました（ロボが答えを選べない質問が来たため）。'); return; }
    b.click(); return;
  }
  if (speed === RT && !AUTO.paused) { if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(AUTO.spd || FF); }
} catch (e) { console.warn(e); } }, 250);
// おまかせのあいだは評判79で頭打ち
{ const _t = tick; tick = function (S2) { const r = _t.apply(this, arguments); if (AUTO.on && S2 === S && S2.rep > 79) { S2.rep = 79; if (!AUTO.said) { AUTO.said = true; addLog(S2, '評判が79まで来ました。おまかせのあいだは、ここから上がりません（80でクリア）。自分でロボに指示を出すと上を目指せます。', 'info'); } } return r; }; }
{ const _sp = speedPace; speedPace = function (v) { const t = _sp(v); return typeof AUTO === 'object' && AUTO.on ? 'おまかせ中' + (t ? '・' + t : '') : t; }; }
// 完全おまかせ：速さを絞る・質問の札を隠す・普及員さんと「困ったとき」の止まりを出さない
const AUTO_SPEEDS = () => [RT, FF, FFX3];
{ const _p = cardsPut; cardsPut = function (id, html) {
  if (id === 'cd-date' && AUTO.on) html = html.replace(/<button data-sp="(ffx4|ffx5|ffx6|ffx7|next|ff3|ffx)"[^>]*>[^<]*<\/button>/g, '');
  return _p(id, html); }; }
{ const _s = setSpeed; setSpeed = function (v) { if (AUTO.on && v > FFX3) v = FFX3; return _s(v); }; }
{ const _a = rbAsk; rbAsk = function (S2, id, data) { if (AUTO.on && id === 'advisor') return; return _a.apply(this, arguments); }; }
if (typeof holdShow === 'function') { const _h = holdShow; holdShow = function (msg) { if (AUTO.on) return; return _h.apply(this, arguments); }; }
{ const css = document.createElement('style'); css.textContent = `body.omakase #cd-ask { display: none !important; } body.cards #cd-date .sp5 button[data-auto] { letter-spacing: 0; } body.cards #cd-date .sp5 button[data-auto][aria-pressed="true"] { background: #2f4a3c; color: #dff3e6; border-color: #6aa58a; }`; document.head.appendChild(css); }
setInterval(() => { const su = typeof S === 'object' && S && S.setup; document.body.classList.toggle('omakase', !!AUTO.on || !!(su && su.auto && !su.done)); }, 300); // 2026-12-13 ここ1か所で切り替える（2つのタイマーが付けたり外したりして、質問の札がチカチカしていた）
{ const _sp = speedPace; speedPace = function (v) { const t = _sp(v); return AUTO.on ? 'おまかせ中' + (t ? '・' + t : '') : t; }; }
{ const css = document.createElement('style'); css.textContent = `body.cards .c-date .sp5 { grid-template-columns: none !important; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }`; document.head.appendChild(css); }
// ---- 最初のあいさつで「おまかせで眺める」を選べる（2026-12-13）：据え付けもロボが決め（ハウス・タンク2台・ベッド6台・ティラピア80匹・メディア・ミズアブ・カキ殻）、終わったらおまかせのまま始まる ----
{ const _h = suHtml; suHtml = function () { const h = _h(); const su = S && S.setup; if (!su || su.q !== 'hello' || !h) return h;
  return h.replace('<button class="go" data-su="hello">はじめましょう</button>', '<button class="go" data-su="hello">はじめましょう</button><button data-suauto="1">おまかせで眺める</button>'); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button[data-suauto]'); if (!b || !S || !S.setup || S.setup.done) return; e.stopImmediatePropagation(); e.stopPropagation();
  const su = S.setup; su.auto = true; Object.assign(su.opts, { tanks: 2, beds: 6, n: 80, bed: 'media', fish: 'tilapia', bsf: true, scope: false, eq: autoClimateEq(S).slice(), ledN: 6, batN: 1 });
  addLog(S, 'ロボ：わかりました。据え付けも、こちらで決めて進めます。', 'info'); try { setSpeed(FFX3); } catch (er) { } ROBOT.uiKey = null; rbRender();
  setTimeout(() => { const h = document.querySelector('#cd-ask button[data-su="hello"]'); if (h) h.click(); }, 50); }, true);
setInterval(() => { try {
  const su = S && S.setup; if (!su || !su.auto) return;
  if (!su.done) { const box = document.getElementById('cd-ask'); if (!box) return; const b = su.q === 'shell' ? box.querySelector('button[data-su="shellauto"]') : box.querySelector('button.go:not([disabled])'); if (b && su.q !== 'hello') b.click(); return; }
  if (!su.autoOn) { su.autoOn = true; AUTO.on = true; AUTO.n = 0; AUTO.paused = false; if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(FF); AUTO.spd = FF; addLog(S, 'おまかせで始めました。ロボが自分の標準で決めて回します。おまかせのあいだ、評判は80に届きません。', 'info'); if (typeof cardsRender === 'function') cardsRender(true); }
} catch (e) { console.warn(e); } }, 400);
// おまかせ中は何もポップさせない（2026-12-13）：作業のアップ・ロボの一言・止まりの札・小さな通知（記録には残る）
if (typeof cutDraw === 'function') { const _c = cutDraw; cutDraw = function (now) { if (AUTO.on) ROBOT.cut = null; return _c.apply(this, arguments); }; }
if (typeof toast === 'function') { const _t = toast; toast = function (msg) { if (AUTO.on) return; return _t.apply(this, arguments); }; }
{ const css = document.createElement('style'); css.textContent = `body.omakase #cd-say, body.omakase #cd-hold, body.omakase #toast { display: none !important; }`; document.head.appendChild(css); }
// おまかせの入り切りは、そのゲームに覚えておく（2026-12-13）：別のゲームに切り替えたら持ち越さない、読み込み直しても続く
setInterval(() => { try { if (typeof S !== 'object' || !S) return;
  if (AUTO.forS !== S) { AUTO.forS = S; const want = !!S.omakase && isMain(S) && !(S.setup && !S.setup.done); if (AUTO.on !== want) { AUTO.on = want; AUTO.last = null; AUTO.paused = false; if (typeof cardsRender === 'function') cardsRender(true); } return; }
  S.omakase = !!AUTO.on;
} catch (e) { } }, 300);
