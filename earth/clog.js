// ===== メディアベッドの目詰まりとミミズ（2026-12-13）=====
// メディア（粒）のベッドだけ。粒のすき間に、分解しきれない汚泥・菌の膜・抜いた株の根が少しずつたまる。
// ・たまる速さ：魚の量（＝餌の量）に比例＋株を抜くたびに根の残り＋分離層からあふれた汚れ。ふつうに回して1年で2〜4割
// ・20%から水の引きが悪くなり育ちが遅くなる（50%で半分ほど）。50%を超えると根腐れで品質が落ちる
// ・直し方：目詰まりが決めた%になったら、ロボが株を抜いて粒を洗う（決まりごと「培地の洗浄」）。株を抜いたときも、超えていれば洗う。菌も少し流れる
// ・ミミズ（シマミミズ）：一度入れれば住みつき、汚泥を食べて、たまる速さを半分にする
const CLOG = { FEED: 0.004, ROOT: 2, SOLID: 0.01, SLOW0: 20, ROT0: 50 };
function clogOn(S2) { return isMain(S2) && (S2.bedType || 'media') === 'media'; }
function clogOf(S2) { const n = Math.max(1, S2.slots || 1); if (!S2.clog) S2.clog = []; while (S2.clog.length < n) S2.clog.push(0); return S2.clog; }
function clogMax(S2) { const C = clogOf(S2); let m = 0, i = 0; C.forEach((v, k) => { if (v > m) { m = v; i = k; } }); return { m, i }; }
// 毎日0時：たまる
TICK_AFTER.push(S2 => {
  if (!clogOn(S2) || hourOf(S2) !== 0) return; const C = clogOf(S2), n = C.length, w = S2.eq && S2.eq.worms ? 0.5 : 1;
  const feed = (typeof fishBiomass === 'function' ? fishBiomass(S2) : 0) * 0.03 / n, sol = (S2.bedSolids || 0) / n;
  for (let i = 0; i < n; i++) { const before = C[i]; C[i] = Math.min(100, C[i] + (feed * CLOG.FEED + sol * CLOG.SOLID) * w * (0.85 + 0.3 * ((i * 37) % 10) / 10));
    if (before < 20 && C[i] >= 20) addLog(S2, `ロボ：ベッド${i + 1}の水の引きが遅くなっています（目詰まり${Math.round(C[i])}%）。粒のすき間に汚れがたまっています。`, 'warn');
    if (before < 50 && C[i] >= 50) addLog(S2, `ロボ：ベッド${i + 1}の目詰まりが${Math.round(C[i])}%です。根のまわりの水が入れ替わらず、根が傷み始めています。`, 'bad'); }
  { const th = washTh(S2.rb); if (th > 0 && rbOn(S2) && !(S2.setup && !S2.setup.done)) for (let i = 0; i < n; i++) if (C[i] >= th && (typeof rbE !== 'function' || rbE(S2) >= CLOG_E)) { const P = S2.plants[i]; if (P) { addLog(S2, `ロボ：ベッド${i + 1}の目詰まりが${Math.round(C[i])}%になったので、${(PLANT[P.sp] || {}).short || '株'}を抜いて粒を洗います。`, 'info'); uproot(S2, i); } if (C[i] > 0) clogWash(S2, i, `${th}%になったので`); } }
  if (typeof rbTrouble === 'function' && rbOn(S2) && washTh(S2.rb) === 0) { const M = C.map((v, i) => [v, i]).filter(([v, i]) => v >= 50 && S2.plants[i]).sort((a, b) => b[0] - a[0])[0]; if (M) { const P = PLANT[S2.plants[M[1]].sp]; rbTrouble(S2, 'clog', { b: M[1] + 1, c: Math.round(M[0]), nm: P.short || P.name }); } } // 50%を超えた植わっているベッド：抜いて洗うか聞く（7日に1回まで）
});
// 育ちと品質への影響（1時間ごと）
{ const _t = tick; tick = function (S2) { let g0 = null; if (clogOn(S2)) g0 = S2.plants.map(p => p ? p.g : null);
  const r = _t.apply(this, arguments); try { if (!g0) return r; const C = clogOf(S2);
    S2.plants.forEach((p, i) => { if (!p || g0[i] == null) return; const c = C[i] || 0; if (c < CLOG.SLOW0) return;
      const dg = p.g - g0[i]; if (dg > 0) p.g -= dg * Math.min(0.8, (c - CLOG.SLOW0) / 60); // 20%から遅くなり、50%で半分
      if (c > CLOG.ROT0) { const hit = 0.03 * (c - CLOG.ROT0) / 50; p.q = Math.max(0, p.q - hit); p.qc = p.qc || {}; p.qc.root = (p.qc.root || 0) + hit; } });
  } catch (e) { } return r; }; }
// 株を抜いたとき：根が残る。決まりごとどおりなら洗う
function washTh(R) { return R && R.washP != null ? R.washP : 50; } // 目詰まりが何%になったら株を抜いて洗うか（2026-12-15 作者：前は「株を抜いたときに○%を超えていたら」）。0＝洗わない
const CLOG_E = 25; // 洗うのは大仕事：粒を掘り出して洗って戻す。ロボの電池を25%使う
function clogWash(S2, i, why) { const C = clogOf(S2), c = C[i]; if (typeof rbE === 'function' && rbE(S2) < CLOG_E) { addLog(S2, `ロボ：ベッド${i + 1}の粒を洗いたいのですが、電池が${Math.round(rbE(S2))}%で足りません（洗うのに${CLOG_E}%使う）。次に抜いたときにします。`, 'warn'); return; } C[i] = 0; S2.aob *= 0.97; S2.nob *= 0.97; S2.stats.washes = (S2.stats.washes || 0) + 1;
  addLog(S2, `ロボ：ベッド${i + 1}の粒を洗いました（目詰まり${Math.round(c)}%→0%${why ? '・' + why : ''}）。粒に住む菌も少し流れました。電池を${CLOG_E}%使いました。`, 'info');
  if (typeof rbTask === 'function' && typeof rbBedX === 'function') rbTask('wash', { tx: rbBedX(i), dir: 1, dur: 12 }); if (typeof rbUse === 'function') rbUse(S2, CLOG_E); }
{ const _u = uproot; uproot = function (S2, i) { const had = !!S2.plants[i]; const r = _u.apply(this, arguments); try {
  if (had && clogOn(S2)) { const C = clogOf(S2); C[i] = Math.min(100, C[i] + CLOG.ROOT * (S2.eq && S2.eq.worms ? 0.5 : 1)); const th = washTh(S2.rb); if (th > 0 && C[i] >= th) clogWash(S2, i, `${th}%を超えていたので`); }
} catch (e) { } return r; }; }
// 品質のわけ
if (typeof URI_QWHY === 'object') URI_QWHY.root = '粒が詰まって根が傷んだ';
// ミミズ
SHOP.push({ id: 'worms', cat: '機材', name: 'シマミミズ（メディアベッド全部に放す）', what: '粒の汚泥を食べて、目詰まりを遅くする', price: 6000, eq: 'worms', note: 'メディアベッドの粒に住みつく。汚泥や枯れた根を食べ、フンは野菜の肥料になる。満ち引きで空気が入るメディアだから住める。' });
if (typeof SHOP_NM === 'object') SHOP_NM.worms = ['シマミミズ', 'メディアの目詰まりを遅くする'];
{ const _l = rbEquipList; rbEquipList = function (S2) { return _l(S2).filter(it => it.id !== 'worms' || clogOn(S2)); }; }
// 決まりごと：培地の洗浄
RULE_ROWS.push(S2 => {  if (!clogOn(S2)) return ''; const R = rbOf(S2), th = washTh(R), M = clogMax(S2);
  return (`<div class="rr"><span class="k">培地の洗浄</span><span class="v">${th ? `目詰まりが${th}%になったら、株を抜いて洗う` : '洗わない（50%を超えたら聞く）'}（いちばん詰まっているのはベッド${M.i + 1}：${Math.round(M.m)}%${S2.eq.worms ? '・ミミズあり' : ''}）</span><button data-rr="washP">変える</button></div>`); });
document.addEventListener('click', e => { const b = e.target.closest('#cd-rules button[data-rr="washP"]'); if (!b || !S) return; e.stopImmediatePropagation(); const R = rbOf(S), L = [50, 70, 30, 0], cur = washTh(R);
  R.washP = L[(L.indexOf(cur) + 1) % L.length]; addLog(S, R.washP ? `ロボ：わかりました。目詰まりが${R.washP}%になったら、株を抜いて粒を洗います。` : 'ロボ：わかりました。粒は洗いません（50%を超えたら聞きます）。', 'info'); }, true);
// ベッドの拡大：詰まっているほど粒のすき間が黒っぽい
if (typeof bedpxSol === 'function') { const _s = bedpxSol; bedpxSol = function () { const v = _s(); try { if (S && clogOn(S) && typeof BEDV === 'object') return Math.max(v, (clogOf(S)[BEDV.bi] || 0) / 100); } catch (e) { } return v; }; }
// 普及員さん
if (typeof advLines === 'function') { const _a = advLines; advLines = function (S2) { const L = _a(S2); try { if (clogOn(S2)) { const M = clogMax(S2); if (M.m >= 35 && L.length < 4) L.push(`メディアの粒が詰まり気味だね（ベッド${M.i + 1}が${Math.round(M.m)}%）。株を抜いたときに洗うか${S2.eq.worms ? '' : '、ミミズを入れておくと楽になる'}よ。`); } } catch (e) { } return L; }; }
