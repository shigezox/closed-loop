// ===== ステージ制（2026-12-10）：熱帯→温暖→寒冷…と評判が80を超えたら次へ。手持ち300万円、マイナスでおしまい =====
// タイトル画面・クリア画面・ゲームオーバー画面もここ。進み具合は localStorage 'aq-stage'（セーブとは別。やり直しても残る）
const STAGES = [
  { climate: 'tropic', name: '熱帯', place: '一年中暑い町の郊外。雨季がある' },
  { climate: 'temperate', name: '温暖地', place: '四季のある町の郊外。夏は暑く冬は寒い' },
  { climate: 'cold', name: '寒冷地', place: '夏も涼しく冬の長い町の郊外' },
];
const CLEAR_REP = 80, CLEAR_DAYS = 30; // 2026-12-13 クリアは「評判80超え」と「黒字（手元が元手300万円以上）」を両方そろえて30日保つ。年数の区切りはなし。お金が尽きたら終わりは今まで通り
function clearOk(S2) { return S2.rep > CLEAR_REP && S2.money >= MAIN_FUND; }
function clearHeld(S2) { return S2.clearT0 != null ? Math.floor((S2.t - S2.clearT0) / 24) : 0; }
const TITLE_JA = '', TITLE_EN = 'Closed Loop'; // 日本語の題は保留（案：魚の畑・みずのわ・うおやさい…）。空なら英語だけ出す
function stageGet() { let o = null; try { o = JSON.parse(localStorage.getItem('aq-stage')); } catch (e) {} if (!(o && o.cur >= 0)) o = { cur: 0, best: 0 }; try { if (/[?&]stages=all/.test(location.search)) o.best = STAGES.length - 1; } catch (e) {} return o; } // ?stages=all で全ステージを選べる（試し遊び用。2026-12-17）
function stageSet(o) { try { localStorage.setItem('aq-stage', JSON.stringify(o)); } catch (e) {} }
function stageIdx() { return Math.min(STAGES.length - 1, typeof S === 'object' && S && S.stageN != null ? S.stageN : stageGet().cur); }
function stageName(i) { i = i == null ? stageIdx() : i; return `ステージ${i + 1}　${STAGES[i].name}`; }
{ const _sm = startMain; startMain = function (S2, o) { // 土地はステージで決まる。手持ちは0から（開業の手持ちだけ）
  const i = stageGet().cur, st = STAGES[Math.min(i, STAGES.length - 1)]; o = Object.assign({}, o, { climate: st.climate }); S2.money = 0;
  const r = _sm(S2, o); if (!r) { S2.stageN = Math.min(i, STAGES.length - 1); S2.kit = Math.round(MAIN_FUND - S2.money); } return r; }; }

// ---- 画面（タイトル・クリア・ゲームオーバー）共通の見た目 ----
function stageCss() {
  if (document.getElementById('stage-css')) return; const st = document.createElement('style'); st.id = 'stage-css'; st.textContent = `
.stg{position:fixed;inset:0;z-index:60;overflow:auto;background:#0c1113;color:#e6e9ea;font-family:system-ui,-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;-webkit-overflow-scrolling:touch}
.stg .in{max-width:560px;margin:0 auto;padding:calc(40px + env(safe-area-inset-top,0px)) 20px calc(40px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:16px}
.stg h1{margin:0;font-size:30px;letter-spacing:.12em;font-weight:700;font-family:inherit}
.stg h1.ttl{font-size:38px;font-family:var(--f-disp,inherit);font-weight:400}
.stg .en{margin:-8px 0 0;color:#8fa0a6;letter-spacing:.18em;font-size:13px}
.stg p{margin:0;color:#b7c0c4;font-size:14.5px;line-height:1.8}
.stg .stgl{font-size:13px;color:#9fd8c6;letter-spacing:.1em}
.stg .chips{display:flex;gap:6px;flex-wrap:wrap}
.stg .chips button{background:#1f272b;border:1px solid #2c363b;color:#e6e9ea;border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;cursor:pointer}
.stg .chips button[aria-pressed="true"]{background:#e6e9ea;color:#0f1517}
.stg .chips button:disabled{opacity:.35}
.stg .lang{align-self:center;color:#8fa0a6;font-size:13px;letter-spacing:.12em;text-decoration:none;padding:6px 10px}
.stg .go{background:#9fd8c6;color:#0f1517;border:0;border-radius:12px;padding:15px;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.stg .sub{background:#1f272b;color:#e6e9ea;border:1px solid #2c363b;border-radius:12px;padding:13px;font:inherit;font-size:15px;cursor:pointer}
.stg .nums{display:grid;grid-template-columns:1fr auto;gap:6px 14px;font-variant-numeric:tabular-nums;font-size:14.5px;background:#151c1f;border:1px solid #243035;border-radius:12px;padding:12px 14px}
.stg .nums .k{color:#8fa0a6}.stg .nums .v{text-align:right}.stg .nums .big{font-size:18px;font-weight:700;color:#fff}
.stg .nums .neg{color:#ff8b7a}.stg .nums .pos{color:#9be0a8}
.stg ul{margin:0;padding-left:18px;color:#c9d1d4;font-size:14px;line-height:1.8}
.stg.over{background:radial-gradient(ellipse at 50% 38%,#1b2a2c 0,#07090a 55%)}
.stg.over h1{font-size:30px;letter-spacing:.3em;color:#d8dfe1;text-align:center}
.stg .robo{align-self:center;width:72px;height:150px;position:relative;opacity:.85}
.stg .robo i{position:absolute;background:#c9cfd2;border-radius:6px}
.stg .glow{position:absolute;left:50%;top:-30px;width:200px;height:200px;margin-left:-100px;border-radius:50%;background:radial-gradient(circle,rgba(220,120,200,.18),transparent 65%)}`;
  document.head.appendChild(st);
  const s2 = document.createElement('style'); s2.textContent = `#title .tpic{margin:0 -16px 4px;position:relative}#title .tpic img{display:block;width:100%;height:auto;-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}@media (min-width:700px){#title .tpic{margin:0 0 4px;border-radius:10px;overflow:hidden}}`; document.head.appendChild(s2);
}
function stageEl(id, cls) { stageCss(); let el = document.getElementById(id); if (!el) { el = document.createElement('div'); el.id = id; document.body.appendChild(el); } el.className = 'stg ' + (cls || ''); el.hidden = false; return el; }
const SY = n => (n < 0 ? '−' : '') + '¥' + Math.abs(Math.round(n)).toLocaleString();

// ---- タイトル：タイトル・短い説明・はじめる（遊んだステージは選べる） ----
const TITLE = { done: false, pick: null };
function titleOpen() {
  const g = stageGet(); if (TITLE.pick == null) TITLE.pick = g.cur; const el = stageEl('title');
  const chips = g.best > 0 ? `<div class="chips">${STAGES.map((st, i) => `<button data-st="${i}" aria-pressed="${i === TITLE.pick}"${i > g.best ? ' disabled' : ''}>${i + 1}　${st.name}</button>`).join('')}</div>` : '';
  const pic = typeof TITLE_IMG === 'string' ? `<div class="tpic"><img src="${TITLE_IMG}" alt="" onerror="this.parentNode.remove()"></div>` : ''; // タイトルの絵（2026-12-12 試しに）
  el.innerHTML = `<div class="in" style="min-height:100%;justify-content:center">${pic}
    <h1 class="ttl">${TITLE_JA || TITLE_EN}</h1>${TITLE_JA ? `<div class="en">${TITLE_EN}</div>` : ''}
    <p>魚を飼い、その水で野菜を育てる。魚のフンを菌が野菜の肥料に変え、野菜が水をきれいにして魚に返す。作業はロボットがして、決めることだけ聞いてくる。</p>
    <p>評判${CLEAR_REP}超えと黒字（手元が元手300万円以上）を、${CLEAR_DAYS}日続けて保てばクリア。お金が尽きたら終わり。</p>
    <div class="stgl">${stageName(TITLE.pick)}　${STAGES[TITLE.pick].place}</div>${chips}
    <button class="go" data-t="go">はじめる</button>
    <a class="lang" href="https://shigezox.github.io/closed-loop/earth/aquaponics-en.html" hreflang="en" lang="en">English</a></div>`; // 言語の切り替えは別のページへ（2026-12-18 英語版）
}
document.addEventListener('click', e => {
  const b = e.target.closest('#title button'); if (!b) return;
  if (b.dataset.st) { TITLE.pick = +b.dataset.st; titleOpen(); return; }
  if (b.dataset.t === 'go') { const g = stageGet(); g.cur = TITLE.pick; stageSet(g); TITLE.done = true; document.getElementById('title').hidden = true; if (typeof closeSheets === 'function') closeSheets(); } // はじめたら、開いていた設定・記録の枠は閉じる
});

// ---- 見張り：タイトルを出す・クリア・ゲームオーバー ----
setInterval(() => {
  if (typeof S !== 'object' || !S) return;
  if (!isMain(S)) { if (!TITLE.done) { const t = document.getElementById('title'); if (!t || t.hidden) titleOpen(); } return; }
  if (S.over || document.querySelector('#stclear:not([hidden])')) return;
  if (S.money < 0) { stageOver(); return; }
  if (!S.cleared && S.stageN != null) { if (clearOk(S)) { if (S.clearT0 == null) { S.clearT0 = S.t; addLog(S, `評判が${CLEAR_REP}を超え、黒字になりました。このまま${CLEAR_DAYS}日保てばクリア。`, 'good'); } if (clearHeld(S) >= CLEAR_DAYS) stageClear(); } else if (S.clearT0 != null) { S.clearT0 = null; addLog(S, `クリアの条件（評判${CLEAR_REP}超え・黒字）から外れました。数え直しです。`, 'warn'); } }
}, 500);

function stageTotals() { const T = resultTotals(resultYears()); T.kit = S.kit || 0; T.profit = Math.round(S.money - MAIN_FUND); return T; }
function stageNew(i) { const g = stageGet(); g.cur = i; stageSet(g); S = newGame(); save(); TITLE.done = false; TITLE.pick = i; ['stclear', 'stover'].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; }); if (typeof renderAll === 'function') renderAll(true); }

// ---- クリア：評判がCLEAR_REPを超えた ----
function stageClear() {
  S.cleared = true; setSpeed(0); const i = S.stageN, g = stageGet(); g.best = Math.max(g.best, Math.min(STAGES.length - 1, i + 1)); stageSet(g); save();
  const T = stageTotals(), last = i >= STAGES.length - 1, el = stageEl('stclear');
  el.innerHTML = `<div class="in">
    <div class="stgl">${stageName(i)}</div><h1>クリア</h1>
    <p>評判${CLEAR_REP}超えと黒字を${CLEAR_DAYS}日保ちました。始めてから${(e => (e.y ? e.y + '年' : '') + e.m + 'か月' + e.d + '日')(elapsedYMD(S))}。</p>
    <div class="nums">
      <span class="k">売上（ここまで）</span><span class="v big">${SY(T.sales)}</span>
      <span class="k">　野菜</span><span class="v">${SY(T.veg)}</span><span class="k">　魚</span><span class="v">${SY(T.fishYen)}</span>
      <span class="k">経費（電気・水道・餌・種など）</span><span class="v">${SY(-T.run)}</span>
      <span class="k">粗利（売上 − 経費）</span><span class="v ${T.net >= 0 ? 'pos' : 'neg'}">${SY(T.net)}</span>
      <span class="k">初めの設備・魚</span><span class="v">${SY(-T.kit)}</span>
      <span class="k">あとから買った設備・魚</span><span class="v">${SY(-T.invest)}</span>
      <span class="k">純利益（手元 − 元手300万円）</span><span class="v big ${T.profit >= 0 ? 'pos' : 'neg'}">${SY(T.profit)}</span>
      <span class="k">収穫 / 魚の出荷 / 死なせた魚</span><span class="v">${T.harvested}回 / ${T.fishSold}匹 / ${T.deaths}匹</span>
    </div>
    ${last ? '<p>ここまでのステージは全部クリア。続きは準備中です。</p>' : `<button class="go" data-c="next">次へ　${stageName(i + 1)}</button>`}
    <button class="sub" data-c="stay">このまま続ける</button></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#stclear button'); if (!b) return;
  if (b.dataset.c === 'next') stageNew(S.stageN + 1);
  if (b.dataset.c === 'stay') { document.getElementById('stclear').hidden = true; setSpeed(RT); if (typeof cardsRender === 'function') cardsRender(true); }
});

// ---- ゲームオーバー：お金がマイナスになった ----
function stageOver(why) {
  S.over = true; setSpeed(0); save(); const el = stageEl('stover', 'over'), e = elapsedYMD(S);
  el.innerHTML = `<div class="in" style="min-height:100%;justify-content:center">
    <div class="robo"><span class="glow"></span><i style="left:24px;top:0;width:24px;height:26px;border-radius:9px"></i><i style="left:16px;top:30px;width:40px;height:52px"></i><i style="left:8px;top:34px;width:7px;height:46px"></i><i style="left:57px;top:34px;width:7px;height:46px"></i><i style="left:20px;top:84px;width:12px;height:64px"></i><i style="left:40px;top:84px;width:12px;height:64px"></i></div>
    <h1>GAME OVER</h1>
    <p style="text-align:center">${stageName(S.stageN || 0)}　${e.y}年${e.m}か月目、お金が尽きました。</p>
    <button class="sub" data-o="why">原因を分析する</button>
    <button class="go" data-o="again">もう一度　${stageName(S.stageN || 0)}</button></div>`;
}
function stageWhy() {
  const T = stageTotals(), el = document.getElementById('stover'), bad = (S.log || []).filter(l => l.kind === 'bad').slice(0, 8);
  el.innerHTML = `<div class="in">
    <h1 style="font-size:22px;letter-spacing:.1em">原因</h1>
    <div class="nums">
      <span class="k">売上</span><span class="v">${SY(T.sales)}</span>
      <span class="k">経費（電気・水道・餌・種など）</span><span class="v">${SY(-T.run)}</span>
      <span class="k">　うち電気代</span><span class="v">${SY(-T.elec)}</span>
      <span class="k">初めの設備・魚</span><span class="v">${SY(-T.kit)}</span>
      <span class="k">あとから買った設備・魚</span><span class="v">${SY(-T.invest)}</span>
      <span class="k">収穫 / 魚の出荷</span><span class="v">${T.harvested}回 / ${T.fishSold}匹</span>
      <span class="k">死なせた魚</span><span class="v">${T.deaths}匹</span>
      <span class="k">亜硝酸が高かった日 / アンモニアが出た日</span><span class="v">${T.no2Days}日 / ${T.nh3Days}日</span>
      <span class="k">水温30℃超 / 12℃未満の日</span><span class="v">${T.hotDays}日 / ${T.coldDays}日</span>
    </div>
    ${bad.length ? `<div class="stgl">最後のころの出来事</div><ul>${bad.map(l => `<li><small style="color:#8fa0a6">${l.at}</small>　${l.msg}</li>`).join('')}</ul>` : ''}
    <button class="go" data-o="again">もう一度　${stageName(S.stageN || 0)}</button></div>`;
  el.scrollTop = 0;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#stover button'); if (!b) return;
  if (b.dataset.o === 'why') stageWhy();
  if (b.dataset.o === 'again') stageNew(S.stageN || 0);
});

// ---- 種だけ（苗は売らない）・カキ殻は漁港のもらい物で安く ----
{ const it = SHOP.find(x => x.id === 'shellbig'); if (it) { it.name = 'カキ殻 10kg（漁港のもらい物）'; it.price = 300; it.what = '入れっぱなしでpHを支える。軽トラのガソリン代だけ'; } }
document.title = TITLE_JA ? `${TITLE_JA}｜${TITLE_EN}` : TITLE_EN;
// 売り場の欄に、クリアまでの道のり（2026-12-13）
URI_LINES.unshift(S2 => { if (!isMain(S2) || S2.stageN == null) return ''; // いちばん上に：クリアの道のり／クリアしたあと続けているときは、次のステージへの入口
  if (S2.cleared) { const last = S2.stageN >= STAGES.length - 1; return `<div class="sh">${stageName(S2.stageN)}はクリア済み。<button class="stnext" data-stnext="1">${last ? 'クリアの画面を見る' : `次へ　${stageName(S2.stageN + 1)}`}</button></div>`; }
  const rep = S2.rep > CLEAR_REP, black = S2.money >= MAIN_FUND, d = clearHeld(S2);
  return `<div class="sh">クリアの条件：評判${CLEAR_REP}超え${rep ? '✓' : `（いま${Math.floor(S2.rep)}）`}・黒字${black ? '✓' : `（手元 ¥${Math.round(S2.money / 10000)}万／元手¥300万）`}${rep && black ? `・${d}／${CLEAR_DAYS}日` : `・そろえて${CLEAR_DAYS}日`}</div>`; });
document.addEventListener('click', e => { const b = e.target.closest('button[data-stnext]'); if (!b || !S || !S.cleared) return; stageClear(); });
{ const css = document.createElement('style'); css.textContent = `body.cards .c-uri .stnext { margin-left: 8px; padding: 5px 10px; border-radius: 6px; border: 1px solid #6aa58a; background: #1f3a30; color: #cdeee0; font-size: 12px; }`; document.head.appendChild(css); }
