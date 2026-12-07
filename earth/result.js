// ---- まとめ（リザルト）：遊び始めてから12年でひと区切り。途中でも「ここまでのまとめ」として見られる ----
// 見せるのは「何がどれだけ採れて、いくら掛かって、いくら戻ったか」と「何が効いたか」。年ごとの表で振り返る。
const RESULT = { open: false, el: null };
function resultCss() {
  if (document.getElementById('result-css')) return;
  const st = document.createElement('style'); st.id = 'result-css'; st.textContent = `
#result{position:fixed;inset:0;z-index:40;overflow:auto;background:#0f1517;color:#e6e9ea;font-family:var(--f-ui,system-ui,sans-serif);-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#result .in{max-width:680px;margin:0 auto;padding:18px 16px calc(40px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px}
#result h1{margin:0;font-weight:700;font-size:22px;letter-spacing:.06em}
#result .per{color:#8a969c;font-size:13px;font-family:var(--f-num,inherit)}
#result .rank{display:flex;align-items:center;gap:14px;background:#161e21;border:1px solid #243035;border-radius:14px;padding:14px 16px}
#result .rank b{font-family:var(--f-disp,inherit);font-size:44px;font-weight:400;line-height:1;color:#9fd8c6;min-width:48px;text-align:center}
#result .rank div{font-size:14px;line-height:1.5}
#result .rank small{display:block;color:#8a969c;font-size:12px;margin-top:2px}
#result .tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media(min-width:560px){#result .tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
#result .tiles>div{background:#161e21;border:1px solid #243035;border-radius:12px;padding:10px 12px;min-width:0}
#result .tiles .k{font-size:11.5px;color:#8a969c}
#result .tiles .v{font-family:var(--f-num,inherit);font-weight:600;font-size:19px;white-space:nowrap;margin-top:2px}
#result .tiles .s{font-size:11px;color:#8a969c;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#result h2{margin:6px 0 0;font-size:12.5px;letter-spacing:.14em;color:#8a969c;font-weight:600;font-family:system-ui,-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif}
#result .box{background:#161e21;border:1px solid #243035;border-radius:12px;padding:10px 12px}
#result table{width:100%;border-collapse:collapse;font-family:var(--f-num,inherit);font-size:12.5px}
#result th{font-weight:500;color:#8a969c;text-align:right;padding:4px 4px;border-bottom:1px solid #243035;white-space:nowrap}
#result td{text-align:right;padding:5px 4px;border-bottom:1px solid #1d272b;white-space:nowrap}
#result th:first-child,#result td:first-child{text-align:left}
#result td.bar{width:34%;padding-left:8px}
#result td.bar i{display:block;height:9px;border-radius:3px;background:#3f8f3a}
#result td.bar i.neg{background:#c25a4a;margin-left:auto}
#result tr.cur td{color:#9fd8c6}
#result .good{color:#9fd8c6}#result .bad{color:#f0a090}
#result ul{margin:0;padding-left:18px;font-size:14px;line-height:1.65}
#result ul li+li{margin-top:4px}
#result .btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}
#result .btns button{background:#1f272b;border:1px solid #2c363b;color:#e6e9ea;border-radius:12px;padding:14px 12px;font-size:15px;font-weight:700;font-family:inherit;cursor:pointer}
#result .btns button.pri{background:#e6e9ea;color:#0f1517;border-color:#e6e9ea}
#result .btns button.wide{grid-column:1/-1}
#result .fine{font-size:12px;color:#8a969c;line-height:1.6}
#result pre{white-space:pre-wrap;font:12.5px/1.6 var(--f-num,monospace);background:#0b1012;border:1px solid #243035;border-radius:10px;padding:10px;margin:0;color:#c9d1d4}`;
  document.head.appendChild(st);
}
const RY = n => (n < 0 ? '−¥' : '¥') + Math.abs(Math.round(n)).toLocaleString();
const RM = n => Math.abs(n) >= 10000 ? (n / 10000).toFixed(Math.abs(n) >= 100000 ? 0 : 1) + '万' : String(Math.round(n));
function resultYears() { const ys = (S.years || []).slice(); const cur = S.yr ? yearSummary(S) : null; if (cur && cur.days > 0) { cur.cur = true; ys.push(cur); } return ys; }
function resultTotals(ys) {
  const T = { sales: 0, veg: 0, fishYen: 0, allow: 0, run: 0, invest: 0, elec: 0, harvested: 0, lettuce: 0, tomato: 0, fishSold: 0, tilapiaSold: 0, deaths: 0, born: 0, no2Days: 0, nh3Days: 0, badDays: 0, hotDays: 0, coldDays: 0, deadDays: 0, days: 0 };
  for (const y of ys) for (const k in T) T[k] += y[k] || 0;
  T.net = T.sales - T.run;                     // ふだんの収支（売上 − 電気・水道・人件費・苗・餌）
  T.recov = T.invest > 0 ? T.net / T.invest : (T.net > 0 ? Infinity : 0); // 投資をどれだけ取り戻したか
  T.years = T.days / 365;
  return T;
}
function resultRank(T) {
  const yrs = Math.max(0.25, T.years), dpy = T.deaths / yrs, badDays = T.badDays / yrs;
  if (T.net <= 0) return ['C', '趣味の段階', '売上より毎日の掛かりが大きい。まず魚を死なせず、野菜を売るところから。'];
  if (T.recov >= 1 && dpy <= 1 && badDays <= 10) return ['S', '元を取って、水も荒れなかった', '投資を全部回収し、魚もほとんど死なせていない。次の規模に進める手つき。'];
  if (T.recov >= 1) return ['A', '元は取った', `投資は回収できた。魚は年に${dpy.toFixed(1)}匹、水が荒れた日は年に${Math.round(badDays)}日。ここを減らすと S。`];
  if (T.recov >= 0.5) return ['B', '半分は取り戻した', 'ふだんの収支は黒字。機材代の回収まではもう少し。'];
  return ['B−', '黒字だが回収は遠い', 'ふだんの収支は黒字。大きな買い物に対して売上が小さい。'];
}
function resultLessons(T, ys) {
  const L = [], yrs = Math.max(0.25, T.years);
  // 魚
  if (T.fishSold) L.push(`魚は <b>${T.fishSold}匹</b> 出荷（うちティラピア ${T.tilapiaSold}匹）、売上 ${RY(T.fishYen)}。${T.tilapiaSold ? 'ティラピアは1匹の値が大きいが、冬の加温代と相談。' : '金魚は安い。食べる魚（ティラピア）に替えると魚の売上が変わる。'}`);
  else L.push('魚はまだ1匹も売っていない。金魚なら40g、ティラピアなら250gから売れる。');
  if (T.deaths) L.push(`死なせた魚 <b>${T.deaths}匹</b>（年に${(T.deaths / yrs).toFixed(1)}匹）。亜硝酸が0.5mg/L以上だった日が ${T.no2Days}日、アンモニアの毒が出た日が ${T.nh3Days}日。${T.badDays > 20 * yrs ? '餌を減らすか、菌が育つまで魚を増やさないのが近道。' : '水はよく保てている。'}`);
  else L.push('魚を1匹も死なせていない。餌の量と菌の育ちが合っている証拠。');
  // 野菜
  L.push(`野菜は <b>レタス ${T.lettuce}株・トマト ${T.tomato}個</b>（収穫 ${T.harvested}回）、売上 ${RY(T.veg)}。${T.tomato > T.lettuce ? 'トマトは単価が高いが、受粉と鉄・カリウムの手間が要る。' : 'レタスは回転が速い。単価を上げるならトマトと販路。'}`);
  // 水温と電気
  L.push(`水温が30℃を超えた日 ${T.hotDays}日・12℃を切った日 ${T.coldDays}日。電気代は合計 ${RY(T.elec)}（年に${RY(T.elec / yrs)}）。${T.elec > T.sales * 0.5 ? '売上の半分以上が電気代に消えている。加温・冷却の設定を見直す余地。' : ''}`);
  // 規模
  const last = ys[ys.length - 1] || {};
  L.push(`いまの規模は 水槽 ${last.cap || S.cap}L・栽培 ${last.slots || S.slots}株。気候は「${(typeof CLIMATE === 'object' && CLIMATE[S.climate] || {}).name || S.climate}」。${T.recov >= 1 ? 'ここまでの手つきなら、次は1トン水槽と10坪の温室を考えてもいい。' : 'この規模で元が取れてから次へ。'}`);
  if (S.sep && (S.stats.drains || 0) >= 0) L.push(`分離層の排泥 <b>${S.stats.drains || 0}回</b>（捨てたヘドロ 約${((S.stats.sludge || 0) / 1000).toFixed(1)}kg）。${(S.stats.drains || 0) < T.years * 40 ? '週1回のペースに届いていない。腐らせた分がアンモニアになって魚に回った。' : '週1回のペースを守れている。'}`);
  // 小遣い
  if (T.allow) L.push(`小遣いからの持ち出しは合計 ${RY(T.allow)}。${T.net > 0 ? '黒字なので、本当は持ち出さなくても回っていた。' : '持ち出しが無ければ続かなかった。'}`);
  return L;
}
function resultShareText(T, ys, final) {
  const e = elapsedYMD(S), [rk] = resultRank(T);
  const per = final ? `${GOAL_YEARS}年のまとめ` : `${e.y}年${e.m}ヶ月のまとめ`;
  return [`アクアポニックス ${per}　判定 ${rk}`,
    `収穫 ${T.harvested}回（レタス${T.lettuce}・トマト${T.tomato}）／魚の出荷 ${T.fishSold}匹／死なせた魚 ${T.deaths}匹`,
    `売上 ${RY(T.sales)}／ふだんの収支 ${RY(T.net)}／投資 ${RY(T.invest)}（回収 ${!T.invest ? '—' : T.net <= 0 ? '0%' : Math.round(T.recov * 100) + '%'}）`,
    `水槽 ${S.cap}L・${S.slots}株 #ClosedLoop`].join('\n');
}
function resultHtml(final) {
  const ys = resultYears(), T = resultTotals(ys), e = elapsedYMD(S), [rk, rt, rs] = resultRank(T);
  const d0 = realDate({ t: S.t0 ?? S.t, year0: S.year0 }), d1 = realDate(S);
  const fmt = d => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  const tile = (k, v, s, cls) => `<div><div class="k">${k}</div><div class="v ${cls || ''}">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  const mx = Math.max(1, ...ys.map(y => Math.abs(y.sales - y.run)));
  const rows = ys.map(y => { const net = y.sales - y.run, w = Math.round(Math.abs(net) / mx * 100); return `<tr class="${y.cur ? 'cur' : ''}"><td>${y.y}年目${y.cur ? `<small>（${y.days}日）</small>` : ''}</td><td>${RM(y.sales)}</td><td>${RM(y.run)}</td><td class="${net >= 0 ? 'good' : 'bad'}">${net >= 0 ? '+' : '−'}${RM(Math.abs(net))}</td><td>${y.harvested}</td><td>${y.fishSold}</td><td>${y.deaths}</td><td class="bar"><i class="${net < 0 ? 'neg' : ''}" style="width:${w}%"></i></td></tr>`; }).join('');
  return `<div class="in">
    <div><h1>${final ? `${GOAL_YEARS}年のまとめ` : 'ここまでのまとめ'}</h1><div class="per">${fmt(d0)} 〜 ${fmt(d1)}　${e.y}年${e.m}ヶ月${e.d}日目${final ? '' : `（${GOAL_YEARS}年でひと区切り）`}</div></div>
    <div class="rank"><b>${rk}</b><div>${rt}<small>${rs}</small></div></div>
    <div class="tiles">
      ${tile('売上の合計', RY(T.sales), `野菜 ${RM(T.veg)}・魚 ${RM(T.fishYen)}`)}
      ${tile('ふだんの収支', RY(T.net), '売上 − 電気・水道・苗・餌・人件費', T.net >= 0 ? 'good' : 'bad')}
      ${tile('投資', RY(T.invest), '機材・拡張・生き物・販路')}
      ${tile('投資の回収', !T.invest ? '—' : T.net <= 0 ? '0%' : Math.round(T.recov * 100) + '%', !T.invest ? '投資なし' : T.net <= 0 ? 'ふだんの収支が赤字のうちは戻らない' : T.years >= 1 ? `年${Math.round(T.net / T.years / T.invest * 100)}%のペース` : '', T.recov >= 1 ? 'good' : '')}
      ${tile('収穫', `${T.harvested}回`, `レタス ${T.lettuce}株・トマト ${T.tomato}個`)}
      ${tile('魚の出荷', `${T.fishSold}匹`, `ティラピア ${T.tilapiaSold}匹・生まれた ${T.born}匹`)}
      ${tile('死なせた魚', `${T.deaths}匹`, `水が荒れた日 ${T.badDays}日`, T.deaths ? 'bad' : 'good')}
      ${tile('いまの所持金', RY(S.money), `小遣いの持ち出し ${RM(T.allow)}`)}
    </div>
    <h2>年ごと</h2>
    <div class="box">${ys.length ? `<table><thead><tr><th>年</th><th>売上</th><th>掛かり</th><th>収支</th><th>収穫</th><th>出荷</th><th>死</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="fine">まだ1日目。</div>'}
    <div class="fine" style="margin-top:6px">「掛かり」は電気・水道・苗・餌・人件費。機材などの一度きりの買い物は「投資」に分けてある。</div></div>
    <h2>何が効いたか</h2>
    <div class="box"><ul>${resultLessons(T, ys).map(x => `<li>${x}</li>`).join('')}</ul></div>
    <h2>共有</h2>
    <div class="box"><pre id="resultShare">${resultShareText(T, ys, final).replace(/</g, '&lt;')}</pre></div>
    <div class="btns">
      <button data-r="share">この文を共有</button>
      <button data-r="close" class="${final ? '' : 'pri'}">${final ? 'このまま続ける' : '戻る'}</button>
      ${final ? '<button data-r="new" class="pri wide">新しく始める（この記録は消える）</button>' : ''}
    </div>
    ${final ? '<div class="fine">続けても構わない。13年目からの記録も年ごとの表に足されていく。</div>' : ''}
  </div>`;
}
function resultOpen(final) {
  resultCss();
  if (typeof closeMenu === 'function') closeMenu(); if (typeof closeSheets === 'function') closeSheets();
  let el = RESULT.el; if (!el) { el = document.createElement('div'); el.id = 'result'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'まとめ'); document.body.appendChild(el); RESULT.el = el;
    el.addEventListener('click', e => { const b = e.target.closest('button[data-r]'); if (!b) return; const r = b.dataset.r;
      if (r === 'close') resultClose();
      else if (r === 'share') resultShare();
      else if (r === 'new') { if (confirm('本当に新しく始めますか？今の記録は消えます。')) { S = newGame(); addLog(S, '新しく始めました。', 'info'); save(); resultClose(); if (typeof setSpeed === 'function') setSpeed(RT); renderAll(true); } }
    }); }
  RESULT.final = !!final; el.innerHTML = resultHtml(final); el.hidden = false; el.scrollTop = 0; RESULT.open = true;
  if (final && typeof setSpeed === 'function' && typeof RT !== 'undefined') setSpeed(RT);
}
function resultClose() { if (RESULT.el) RESULT.el.hidden = true; RESULT.open = false; }
function resultShare() {
  const txt = (document.getElementById('resultShare') || {}).textContent || '';
  const copy = () => { try { navigator.clipboard.writeText(txt).then(() => toast('まとめの文をコピーしました'), () => toast('コピーできませんでした。長押しで選んでください')); } catch (e) { toast('コピーできませんでした。長押しで選んでください'); } };
  if (navigator.share) navigator.share({ text: txt }).catch(() => copy()); else copy();
}
// 入口：記録シート／カード画面の「まとめ」ボタン。12年目を締めた瞬間は自動で開く
if (typeof EXTRA_A !== 'object') var EXTRA_A = {};
EXTRA_A.result = () => resultOpen(!!S.goalDone);
document.addEventListener('click', e => { const b = e.target.closest('button[data-cd="result"]'); if (b) resultOpen(!!S.goalDone); });
setInterval(() => { if (typeof S === 'object' && S && S.resultShow && !RESULT.open) { S.resultShow = false; save(); resultOpen(true); } }, 800);
