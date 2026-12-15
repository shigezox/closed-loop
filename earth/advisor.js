// ===== 普及員さんの月報（2026-12-12）=====
// 月はじめ（1日の10時）に、農業の普及員さん（農家に助言する役所の人）が先月の様子を見て、短く話していく。
// ロボは事実しか言わない約束なので、助言は人の口から。中身はゲームの中の数字だけで作る（試験紙・棚・お客さん・品質のわけ・作物と気候の相性）
function advLines(S2) {
  const U = uriOf(S2), M = U.prev || {}, R = rbOf(S2), L = [], tips = [];
  const c = M.c || 0, miss = M.miss || 0, mp = c ? Math.round(miss / c * 100) : 0;
  const r0 = R.advRep, r1 = Math.round(S2.rep);
  L.push(`先月のお客さんは${c}人${c ? `、そのうち何も買えずに帰った人が${mp}%` : ''}。評判は${r0 != null ? `${Math.round(r0)}から${r1}` : `いま${r1}`}。売上は¥${Math.round(M.yen || 0).toLocaleString()}。`);
  const ps = S2.plants.filter(Boolean), T = S2.T, t = S2.test && S2.t - S2.test.t < 24 * 30 ? S2.test : null;
  // 1. 棚が空く
  if (c >= 20 && mp >= 30) { const sp = [...new Set(ps.map(p => p.sp))]; tips.push(`棚が空いている時間が長かったね。${sp.length <= 1 && ps.length > 1 ? `ベッドが全部${PLANT[sp[0]] ? PLANT[sp[0]].short : '同じ作物'}だと、採れる日が重なりやすい。` : ''}植え替えを何日かずつずらすと、収穫が途切れにくい。トマトは毎日少しずつ熟れて日持ちもするから、棚の支えになるよ。`); }
  // 2. 気候と作物
  { const hot = [], cold = []; for (const sp of new Set(ps.map(p => p.sp))) { const P = PLANT[sp]; if (T > P.tOpt[1] + 1) hot.push(P); else if (T < P.tOpt[0] - 1) cold.push(P); }
    const alt = (f) => Object.keys(PLANT).map(k => PLANT[k]).filter(f).map(P => `${P.short}（${P.tOpt[0]}〜${P.tOpt[1]}℃）`).slice(0, 2).join('や');
    if (hot.length) { const a = alt(P => T >= P.tOpt[0] && T <= P.tOpt[1]); tips.push(`いまの水温${T.toFixed(0)}℃だと、${hot.map(P => `${P.short}（好きなのは${P.tOpt[0]}〜${P.tOpt[1]}℃）`).join('・')}には暑い。${a ? `この水温なら${a}が合うよ。` : ''}`); }
    else if (cold.length) { const a = alt(P => T >= P.tOpt[0] && T <= P.tOpt[1]); tips.push(`いまの水温${T.toFixed(0)}℃だと、${cold.map(P => `${P.short}（好きなのは${P.tOpt[0]}〜${P.tOpt[1]}℃）`).join('・')}には寒い。${a ? `この水温なら${a}が合うよ。` : ''}`); } }
  // 3. pH と作物・魚
  // 2026-12-15 pH計があれば今の値で話す（前回の試験紙と計器が食い違って見えた）。高いときは「控える」、低いときだけ「増やす」（前は7.2でも増やすと言っていた）
  { const meter = hasPhMeter(S), ph = meter ? Math.round(pH(S) * 10) / 10 : t && t.ph;
    if (ph != null) { const off = [...new Set(ps.map(p => p.sp))].map(k => PLANT[k]).filter(P => ph > P.ph[2] + 0.1 || ph < P.ph[1] - 0.1), hi = off.some(P => ph > P.ph[2] + 0.1);
      if (off.length) tips.push(`${meter ? 'pH計' : '前回の試験紙'}のpHが${ph}。${off.map(P => `${P.short}が好きなのは${P.ph[1]}〜${P.ph[2]}`).join('、')}。魚と野菜の両方なら6.8〜7.0くらいが落としどころだね。${hi ? 'KHの粉を控えて、菌が働くぶん自然に下がるのを待ってみたら。' : 'KHの粉を少し増やすか、カキ殻で下支えを。'}`); } }
  // 4. 品質を落としたわけ（いちばん多いもの）
  { const sum = {}; for (const p of ps) for (const [k, v] of Object.entries(p.qc || {})) sum[k] = (sum[k] || 0) + v; const top = Object.keys(sum).filter(k => URI_QWHY[k] && k !== 'ph' && k !== 'hot' && k !== 'cold').sort((a, b) => sum[b] - sum[a])[0];
    if (top && sum[top] / Math.max(1, ps.length) >= 5) tips.push(`野菜の品質を落としているのは、主に「${URI_QWHY[top]}」だね。${{ fe: '鉄の肥料の間隔を見直してみて。', k: 'カリウムは炭酸カリウムの粉で入る。', n: '餌が少ないと、野菜の肥料も減るよ。', ca: 'カルシウムは消石灰やカキ殻で入る。', pest: '虫は早めに手当てを。' }[top] || ''}`); }
  // 5. 水
  if (t && t.no3 >= 100) tips.push(`試験紙の硝酸が${t.no3 >= 250 ? '250以上' : t.no3}。野菜が吸いきれていない。pHが合っていれば野菜がよく吸うし、足りなければ水換えで薄めることになる。`);
  if (t && t.kh != null && t.kh <= 2) tips.push(`KHが${t.kh}。菌が出す酸を受け止める分が残っていないから、pHが急に下がりやすい。`);
  // 6. 仕込み場
  if (typeof kitOn === 'function' && kitOn(S2) && new Set(U.stock.filter(l => l.n > 0).map(l => l.sp)).size < 2 && new Set(ps.map(p => p.sp)).size < 2) tips.push('サラダボウルは、棚に2種類以上そろうと作れる。いろいろ入っているほど喜ばれるよ。');
  if (!tips.length) tips.push(c >= 20 && mp < 15 ? '棚もよく埋まっていたし、いい月だった。この調子で。' : '大きな心配はなさそうだね。');
  return L.concat(tips.slice(0, 3));
}
{ const _t = rbTick; rbTick = function (S2) { const r = _t.apply(this, arguments); try {
  if (!isMain(S2) || !uriOn(S2) || (S2.setup && !S2.setup.done)) return r; const D = dateOf(S2), R = rbOf(S2);
  if (D.d === 1 && hourOf(S2) === 10 && S2.t - (R.t0 || 0) > 24 * 25 && R.advKey !== D.y + '-' + D.m) { R.advKey = D.y + '-' + D.m; rbAsk(S2, 'advisor', { lines: advLines(S2), rep: S2.rep }); }
} catch (e) { console.warn(e); } return r; }; }
RB_NO_NAME.advisor = '普及員さんの月報';
rbAskHtml(['advisor'], S2 => { const R = rbOf(S2), a = R.asks[0]; 
  const more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '', esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  return `<div class="face" style="width:30px;height:30px;border-radius:50%;background:#34474d;color:#cfe3e6;display:grid;place-items:center;font-size:12px;font-weight:700">普</div><div class="q">普及員さんが来ました。${more}<div class="fact" style="line-height:1.7">${(a.lines || []).map((l, i) => i ? `「${esc(l)}」` : esc(l)).join('<br>')}</div></div>
    <div class="opts"><button class="go" data-rb="advok">ありがとうございます</button><button data-rb="no">もう来なくていい</button></div>`; });
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || a.id !== 'advisor' || b.dataset.rb !== 'advok') return;
  e.stopImmediatePropagation(); R.advRep = a.rep; (a.lines || []).slice(1).forEach(l => addLog(S, `普及員さん「${l}」`, 'info')); R.asks.shift(); save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
