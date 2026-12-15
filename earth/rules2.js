// ===== 決まりごと 作り直し（2026-12-12）=====
// 見づらい・やりづらい・わかりづらい、を直す。今までの層が作った行はそのまま使い、見せ方だけ変える。
// ・分類はタブ（魚／水／野菜／機械／買い物・ほか）。1度に見るのは1分類だけ
// ・行のどこを押しても下から「その決まりの紙」が出る。名前・ひとこと説明・いまの設定（全文）・選ぶところ
//   ロボに聞き直す種類の決まりは、ロボの質問をその紙の中に出す（上のロボの欄まで探しに行かなくていい）
// ・押せる印は右端の「›」にそろえる。行に出す文は「（」の前まで。細かい数字は紙の中で
// ・試験紙の結果から、見直したほうがいい決まりに「!」（事実だけ。いくつだったか）
// 決まりごとの分類（2026-12-13 data.js から移した）。タブの中の並びも、この順（前の見た目の順に合わせてある）
const RR_GROUPS = [
  ['魚', ['餌', '魚の決まり', '死んだ魚', '大きくなった魚', '魚が減ったら', 'ミズアブ', 'ミズアブの種', 'ミズアブの糞砂', '大きさで分ける', '稚魚の売り場', '魚の売り場', '仕込み場']],
  ['水', ['排泥', '試験紙', 'アンモニア試薬', '鉄の試薬', '試験紙切れ', 'KHの粉', '鉄キレート', '足し水', '水換え', 'カキ殻']],
  ['野菜', ['植える野菜', '空いたベッド', '苗床', 'とう立ち', 'ベッドのLED', '培地の洗浄']],
  ['機械', ['ヒーター', 'エアポンプ', '水中ポンプ', '井戸水クーラー', '冷却ファン', 'サーキュレーター', '太陽光発電', 'パネル掃除', 'UV殺菌灯']],
  ['買い物・ほか', ['足りない物', '設備・消耗品', '増設', '見学・研修', 'しないこと']],
];
const RULES2 = { tab: null, sheet: null };
const RR_NAME = { '排泥': '底の泥抜き', 'KHの粉': 'pHの粉（KH）', '試験紙': '水の検査', '試験紙切れ': '試験紙が切れたら', '鉄キレート': '鉄の肥料', 'ミズアブの糞砂': 'ミズアブの糞', '重さの上限': '魚の量の上限', '設備・消耗品': '設備の相談' };
const RR_HELP = {
  '餌': '1日に何回、どれだけ餌をやるか。多すぎるとアンモニアと亜硝酸が増え、少ないと魚が育たず野菜の肥料も減る。',
  '死んだ魚': '死んだ魚を見つけたときにどうするか。放っておくと水が傷む。',
  '大きくなった魚': '出荷できる大きさになった魚をどうするか。',
  '魚の決まり': '何gで出荷するか・水1000Lあたり何kgまで飼うか・親として何匹残すか。',
  '親として残す': '売らずに残して、卵を産ませる魚。',
  '魚が減ったら': '魚が減ったときに買い足すか。',
  'ミズアブ': '餌になるミズアブの幼虫を、どれだけたまったら集めるか。',
  'ミズアブの種': '集めるときに、増やすために残しておく量。',
  'ミズアブの糞砂': '幼虫の糞（肥料として売れる）を取り出すかどうか。',
  '大きさで分ける': '魚を大きさごとにタンクを分けるか。大きい魚が小さい魚の餌を取らなくなる。',
  '重さの上限': 'タンクの魚が重くなりすぎたら、出荷して減らす目安。',
  '稚魚の売り場': '生まれた稚魚を売り場の水槽で売るか。',
  '魚の売り場': '大きい魚を売り場の水槽に並べるか。',
  '排泥': 'タンクの底にたまったフン（ヘドロ）を、どれくらいで抜くか。',
  '試験紙': '水を試験紙で測る間隔。測らないと、水の中で何が起きているか分からない。',
  'アンモニア試薬': '試験紙では測れないアンモニアを、試薬で測るか。',
  '鉄の試薬': '水の中の鉄を測るか。鉄が切れると葉が黄色くなる。',
  '試験紙切れ': '試験紙がなくなったときに買うか。',
  'KHの粉': 'pHを支える粉を入れる間隔。菌が働くと水が酸っぱくなる（pHが下がる）ので補う。入れすぎるとpHが上がりすぎる。',
  '鉄キレート': '野菜が使う鉄の肥料を入れる間隔。',
  '足し水': '蒸発して減った水を足す。毎朝自動。',
  '水換え': '水の一部を入れ替える間隔。たまった硝酸を薄める。',
  '植える野菜': 'ベッドごとに、次に植える野菜。',
  '空いたベッド': '収穫などでベッドが空いたら、何を植えるか。',
  '苗床': '種から育てている苗。決まった日数で植えられる。',
  'とう立ち': '花芽が伸びて味が落ちた野菜をどうするか。',
  'ベッドのLED': '野菜に当てるLEDの時間。長いほど育つが、電気代がかかる。',
  'ヒーター': '水温を何度に保つか。',
  'エアポンプ': '水に空気を送る強さ。弱いと魚と菌が息苦しくなる。',
  '水中ポンプ': '水を回す強さ。',
  '井戸水クーラー': '水温が上がりすぎたときに冷やす温度。',
  '冷却ファン': '水温が上がりすぎたときに回す温度。',
  'サーキュレーター': '部屋の空気を回す扇風機。',
  'UV殺菌灯': '水の中の病気のもとを減らす灯り。',
  '太陽光発電': '屋根の太陽光パネル。',
  'パネル掃除': 'パネルが汚れたら拭くか。',
  '足りない物': '消耗品が切れたときに、聞かずに買う物。',
  '設備・消耗品': '停電用の電源・加温機・カーテンなどの設備を足すか、ロボが季節ごとに相談してくる。消耗品はここでは聞かない（それぞれの決まりごとで買う）。',
  '培地の洗浄': '大仕事でロボの電池を25%使う（足りなければ次に回す）。メディアの粒のすき間に汚泥や根がたまると、水の引きが悪くなり（20%から育ちが遅く、50%を超えると根が傷む）。決めた%になったら、ロボが株を抜いて粒を洗う（0%に戻る）。粒の菌も少し流れる。ミミズを入れると、たまるのが半分になる。',
  '仕込み場': '出荷サイズの魚を、ロボがさばいて切り身にして冷凍しておく。お客さんにフライやフライのせボウルを出すのに使う。',
  'カキ殻': '牡蠣の殻（炭酸カルシウム）。沈めておくと、pHが7を切ったときに少しずつ溶けてKHとカルシウムを補う。7より上には上げない。上げすぎの心配がない保険。',
  'しないこと': '「もう聞かないで」と答えたこと。',
  '見学・研修': '見学や研修の申し込みを受けるか。',
  '増設': 'タンクやベッドを増やす。土地の残りの幅まで。',
};
// その場で切り替わる行（ロボに聞き直さない）。押したら何が起きるかを言葉で出す
const RR_TOGGLE = ['circ', 'uv', 'never', 'feTest', 'bsfKeep', 'replant', 'autoStrip', 'autoCorpse', 'autoSell', 'fishTarget', 'autoBsf', 'autoFrass', 'autoBolt', 'autoBuy', 'autoTour', 'autoShell', 'kitFish', 'washP'];
function rr2BtnLabel(k, t) {
  if (k === 'never' || k === 'autoTour') return 'また聞くようにする';
  if (k === 'bsfKeep') return '残す量を変える（押すたびに次の量）';
  if (k === 'washP') return '洗う目安を変える（押すたびに 50%→70%→30%→洗わない）';
  if (t === '聞いて') return '自分で決めるのをやめて、毎回聞くようにする';
  if (t === '今聞いて') return '今すぐ相談する';
  return t;
}
// 試験紙の結果で「!」を付ける（いくつだったかの事実だけ）
function rr2Warn(S2) {
  const W = {}, t = S2.test; if (!t || S2.t - t.t > 24 * 30) return W;
  const top = STRIP_STEPS.no3[STRIP_STEPS.no3.length - 1];
  if (t.no3 >= 100) W['水換え'] = `試験紙の硝酸 ${t.no3 >= top ? top + 'mg/L以上' : t.no3 + 'mg/L'}`;
  if (t.ph >= 8) W['KHの粉'] = `試験紙のpH ${t.ph}`; else if (t.ph <= 6.4) W['KHの粉'] = `試験紙のpH ${t.ph}`;
  if (t.no2 >= 1) W['餌'] = `試験紙の亜硝酸 ${t.no2}mg/L`;
  return W;
}
function rr2Esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
{
  const _h = rbRulesHtml; rbRulesHtml = function (S2) {
    const h = _h(S2); if (!h || !h.includes('class="rr')) return h;
    const t = document.createElement('template'); t.innerHTML = h; const d = t.content.querySelector('details'); if (!d) return h;
    // どの層が足した行も、ここで名前で分類に振り分ける（ほかの層より後に読み込むので、行の足し忘れがない）。知らない名前は「ほか」へ
    const groups = RR_GROUPS.map(([g]) => ({ g, rows: [] })).concat([{ g: 'ほか', rows: [] }]), rest = [];
    for (const e of [...d.children]) {
      if (e.tagName === 'SUMMARY') continue;
      if (e.classList.contains('rr')) { const k = (e.querySelector('.k') || {}).textContent || ''; let gi = RR_GROUPS.findIndex(([, ks]) => ks.includes(k)); if (gi < 0) gi = groups.length - 1; groups[gi].rows.push(e); continue; }
      rest.push(e);
    }
    // 分類の中の並びは RR_GROUPS に書いた順（どの層が先に足したかに左右されない）
    groups.forEach((G, gi) => { const ks = (RR_GROUPS[gi] || [, []])[1], at = e => { const i = ks.indexOf((e.querySelector('.k') || {}).textContent); return i < 0 ? 999 : i; }; G.rows.sort((a, b) => at(a) - at(b)); });
    for (let k = groups.length - 1; k >= 0; k--) if (!groups[k].rows.length) groups.splice(k, 1);
    if (!groups.length) return h;
    const W = rr2Warn(S2);
    if (!RULES2.tab || !groups.some(g => g.g === RULES2.tab)) RULES2.tab = groups[0].g;
    const tabs = groups.map(g => { const w = g.rows.some(r => W[(r.querySelector('.k') || {}).textContent]); return `<button class="rr2t" data-rr2t="${rr2Esc(g.g)}" aria-pressed="${g.g === RULES2.tab}">${rr2Esc(g.g)}${w ? '<i>!</i>' : ''}</button>`; }).join('');
    const g = groups.find(x => x.g === RULES2.tab);
    const rows = g.rows.map((r, i) => {
      const k = (r.querySelector('.k') || {}).textContent || '', v = r.querySelector('.v'), b = r.querySelector('button[data-rr]');
      const full = v ? v.innerHTML : '', txt = v ? v.textContent : '', short = txt.split('（')[0].replace(/[・、]$/, '');
      const w = W[k];
      return `<div class="rr2" data-rr2="${rr2Esc(k)}"><span class="k">${rr2Esc(RR_NAME[k] || k)}${w ? '<i>!</i>' : ''}</span><span class="v">${rr2Esc(short)}</span><span class="go">›</span>
        <template class="full">${full}</template>${b ? `<button hidden data-rr="${b.dataset.rr}">${rr2Esc(b.textContent)}</button>` : ''}</div>`;
    }).join('');
    return `<details id="rbrules"${ROBOT.rulesOpen ? ' open' : ''}><summary>決まりごと</summary><div class="rr2tabs">${tabs}</div>${rows}${rest.map(e => e.outerHTML).join('')}</details>`;
  };
}
{
  const css = document.createElement('style'); css.textContent = `
body.cards .c-rules .rr2tabs { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0 4px; }
body.cards .c-rules .rr2t { flex: 1 1 auto; padding: 7px 8px; font-size: 12px; border-radius: 6px; background: #1d2326; border: 1px solid #333c41; color: #9aa3a9; }
body.cards .c-rules .rr2t[aria-pressed="true"] { background: #2c363b; color: #eef1f3; border-color: #5c6a71; font-weight: 700; }
body.cards .c-rules i { font-style: normal; display: inline-block; margin-left: 4px; min-width: 15px; height: 15px; line-height: 15px; text-align: center; border-radius: 8px; background: #b5602e; color: #fff; font-size: 10px; font-weight: 700; }
body.cards .c-rules .rr2 { display: grid; grid-template-columns: 8.5em 1fr 14px; gap: 8px; align-items: center; font-size: 13px; padding: 10px 2px; border-top: 1px solid #262c30; cursor: pointer; }
body.cards .c-rules .rr2:active { background: #20272b; }
body.cards .c-rules .rr2 .k { color: #9aa3a9; } body.cards .c-rules .rr2 .v { color: #e2e6e9; }
body.cards .c-rules .rr2 .go { color: #6c787d; font-size: 18px; line-height: 1; }
#rr2bg { position: fixed; inset: 0; background: rgba(0,0,0,.45); z-index: 70; }
#rr2sheet { position: fixed; z-index: 71; left: 50%; bottom: 0; transform: translateX(-50%); width: min(560px, 100vw); max-height: 82vh; overflow: auto; background: #161b1e; border: 1px solid #3a444a; border-bottom: none; border-radius: 12px 12px 0 0; padding: 12px 14px 18px; color: #e2e6e9; font-size: 13px; box-sizing: border-box; }
#rr2sheet .hd { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
#rr2sheet .hd b { font-size: 15px; flex: 1; } #rr2sheet .x { background: none; border: 1px solid #3d464c; color: #cfd5d9; border-radius: 6px; padding: 5px 10px; font-size: 12px; }
#rr2sheet .help { color: #9aa3a9; font-size: 12px; line-height: 1.6; margin-bottom: 8px; }
#rr2sheet .now { background: #1f262a; border-radius: 6px; padding: 8px 10px; line-height: 1.6; margin-bottom: 8px; }
#rr2sheet .now small { display: block; color: #7f8a90; font-size: 10.5px; letter-spacing: .1em; }
#rr2sheet .warn { color: #e0a070; font-size: 12px; margin-bottom: 8px; }
#rr2sheet .acts { display: flex; flex-direction: column; gap: 6px; }
#rr2sheet .acts button { background: #23292d; border: 1px solid #4a555b; color: #eef1f3; border-radius: 8px; padding: 10px; font-size: 13px; text-align: left; }
#rr2sheet .note { color: #7f8a90; font-size: 11.5px; }
#rr2sheet #cd-ask { display: grid !important; position: static !important; transform: none !important; width: auto !important; max-height: none !important; margin: 0; border: none; padding: 0; background: none; box-shadow: none; }
`; document.head.appendChild(css);
}
function rr2Close(keepAsk) {
  const sh = RULES2.sheet; if (!sh) return; RULES2.sheet = null;
  const ask = document.getElementById('cd-ask');
  if (ask && sh.home && sh.home.parent && document.getElementById('rr2sheet') && document.getElementById('rr2sheet').contains(ask)) {
    if (sh.home.next && sh.home.next.parentNode === sh.home.parent) sh.home.parent.insertBefore(ask, sh.home.next); else sh.home.parent.appendChild(ask);
  }
  if (!keepAsk && sh.ask && S && S.rb) { const R = S.rb; if (R.asks[0] === sh.ask) { R.asks.shift(); ROBOT.pe = null; ROBOT.de = null; ROBOT.edit = null; } }
  ['rr2bg', 'rr2sheet'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
  ROBOT.uiKey = null; try { rbRender(); } catch (e) { }
}
function rr2Open(row) {
  if (!S) return; rr2Close(true);
  const k = row.dataset.rr2, b = row.querySelector('button[data-rr]'), key = b && b.dataset.rr, full = (row.querySelector('template.full') || {}).innerHTML || '';
  const W = rr2Warn(S)[k];
  const bg = document.createElement('div'); bg.id = 'rr2bg'; document.body.appendChild(bg);
  const sh = document.createElement('div'); sh.id = 'rr2sheet'; document.body.appendChild(sh);
  const head = `<div class="hd"><b>${rr2Esc(RR_NAME[k] || k)}</b><button class="x" data-rr2x="1">閉じる</button></div>${RR_HELP[k] ? `<div class="help">${rr2Esc(RR_HELP[k])}</div>` : ''}${W ? `<div class="warn">! ${rr2Esc(W)}</div>` : ''}<div class="now"><small>いまの決まり</small>${full}</div>`;
  RULES2.sheet = { k, key, ask: null, home: null };
  if (!key) { sh.innerHTML = head + `<div class="note">${k === '増設' ? 'もう置ける場所がありません。' : 'ここはロボが自分でやるか、そのときに聞いてきます。'}</div>`; return; }
  if (key === 'never') { const R0 = rbOf(S), ids = Object.keys(R0.never || {}); sh.innerHTML = head + `<div class="acts">${ids.map(id => `<button data-rr2nv="${id}">${rr2Esc(rbNoName(id))}を、また聞くようにする</button>`).join('')}</div>`; return; }
  if (RR_TOGGLE.includes(key)) { sh.innerHTML = head + `<div class="acts"><button data-rr2do="1">${rr2Esc(rr2BtnLabel(key, b.textContent))}</button></div>`; return; }
  // ロボに聞き直す決まり：今までのボタンを押して質問を作り、その質問を紙の中に出す
  const R = rbOf(S), before = R.asks[0]; b.click(); const a = R.asks[0];
  if (!a || a === before) { const nv = R.never && R.never[key]; sh.innerHTML = head + (nv ? `<div class="note">「しないこと」に入っているので、ロボは聞いてきません。</div><div class="acts"><button data-rr2nv="${key}" data-rr2re="1">${rr2Esc(rbNoName(key))}を、また聞くようにする</button></div>` : `<div class="note">いまは聞くことがありません。</div>`); return; }
  RULES2.sheet.ask = a; ROBOT.uiKey = null; try { rbRender(); } catch (e) { }
  const ask = document.getElementById('cd-ask'); sh.innerHTML = head;
  if (ask) { RULES2.sheet.home = { parent: ask.parentNode, next: ask.nextSibling }; sh.appendChild(ask); }
}
document.addEventListener('click', e => {
  const t = e.target.closest('#cd-rules .rr2t'); if (t) { RULES2.tab = t.dataset.rr2t; const el = document.getElementById('cd-rules'); if (el) el._k = null; rbRulesRender(); return; }
  if (e.target.closest('#cd-rules button[data-rr]')) return; /* 中に隠した元のボタン（こちらから押す） */
  const r = e.target.closest('#cd-rules .rr2'); if (r) { rr2Open(r); return; }
  if (e.target.closest('#rr2sheet [data-rr2x]') || e.target.id === 'rr2bg') { rr2Close(false); return; }
  const nvb = e.target.closest('#rr2sheet [data-rr2nv]');
  if (nvb && S && RULES2.sheet) { const R = rbOf(S), id = nvb.dataset.rr2nv, k0 = RULES2.sheet.k; if (R.never) delete R.never[id];
    if (id === 'feed' && R.feedT && !R.feedT.length) R.feedT = null; if (id === 'heat' && !R.heat) R.heat = null; if (id === 'fan') R.fan = null; if (id === 'cool') R.cool = null;
    addLog(S, `ロボ：わかりました。${rbNoName(id)}は、また聞きます。`, 'info');
    const el = document.getElementById('cd-rules'); if (el) el._k = null; try { rbRulesRender(); } catch (er) { }
    const row = [...document.querySelectorAll('#cd-rules .rr2')].find(x => x.dataset.rr2 === k0); if (row) rr2Open(row); else rr2Close(true); return; }
  const d = e.target.closest('#rr2sheet [data-rr2do]');
  if (d && RULES2.sheet) { const row = [...document.querySelectorAll('#cd-rules .rr2')].find(x => x.dataset.rr2 === RULES2.sheet.k), b = row && row.querySelector('button[data-rr]'); if (b) b.click();
    const el = document.getElementById('cd-rules'); if (el) el._k = null; try { rbRulesRender(); } catch (er) { }
    const row2 = [...document.querySelectorAll('#cd-rules .rr2')].find(x => x.dataset.rr2 === RULES2.sheet.k); if (row2) rr2Open(row2); else rr2Close(true); }
});
// 質問に答えたら（または別の質問が先頭に来たら）紙を閉じる
setInterval(() => { const sh = RULES2.sheet; if (!sh || !sh.ask || !S || !S.rb) return; if (S.rb.asks[0] !== sh.ask) rr2Close(true); }, 200);
