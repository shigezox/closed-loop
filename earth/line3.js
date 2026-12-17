// ===== 栽培槽のアップ — 線画（本編、2026-12-11） =====
// 本編でロボットがベッドをのぞくアップを、ドット絵（bedpx.js）から線画に替える。水中カメラ（line.js）・分離層など（line2.js）と同じ作り：
// cd-vis の中に自分の画布を置き、fit で大きさを合わせ、自分のループで描く。ドット絵の場面（bedpx）へ行くところを lbed へ振り替える。
// 見せる状態はドット絵と同じ（同じ S の値を読み、状態のまとめは bedpxState を使う）。見た目だけで、計算には触らない。セーブもしない。
// 座標は 192×108 の升目。暗い背景に細い淡い線で描く。黄ばみ・寒さ・暑さ・枯れは線の色、しおれは垂れと線の細さ、
// 害虫・斑・焼けはまばらな点。タップはほかのアップと同じく、どこでも全景へ戻る（ロボの「全景へ戻る」がそのまま受け取る）。
//
// ---- 作物ごとの見た目の下調べ（2026-12-11。描き分けの根拠） ----
// 共通：どれも地上に子葉を持ち上げる発芽（地上子葉型）。胚軸がかぎ形に曲がって土から出て、伸びて子葉を開く。本葉が数枚育つと子葉は黄ばんで落ちる。
//  栄養の症状の出る場所：窒素不足＝古い（下・外の）葉から一様に黄色。鉄不足＝新しい葉が葉脈だけ緑を残して黄色（葉脈間黄化）。
//  カリ不足＝古い葉のふちが茶色く焼け、点々と枯れる。カルシウム不足＝新しい葉の先・ふちが焼ける（チップバーン）、トマトは実の尻が黒く腐る。
//  寒さ＝アントシアニンで紫がかる（トマトは葉裏）。暑さ＝色が褪せ、しおれる。乾き＝葉が垂れ、ふちが乾いて焼ける。
//  アブラムシ＝伸びる先端と若い葉の裏に群れ、下の葉に甘露のてかり。寄生されると金色のふくらんだマミーになる。
//  動き：茎の先は1〜3時間で円を描くように揺れながら伸びる（回旋運動）。多くの葉は昼夜で角度を変える（就眠運動）。
//   ロゼットの葉（レタス・チャード）は夜に立ち上がる。トマトも葉の角度に日周のリズムがある。バジルは夜に葉が垂れる。
// ・ロメインレタス：子葉はへら形（先が丸く元が細い）。本葉は短い茎に螺旋（約137.5°ずつ）につくロゼット。初めの本葉は丸い倒卵形、
//   育つほど細長く立ち上がり、白く太い中肋、ふちが少し波打つ。外葉が古く開き、内葉が若く立つ。とう立ちすると茎が伸び、
//   葉は細い披針形で茎を抱き、先に黄色い小さな頭花が円錐状につく。チップバーンは内側の若い葉のふち。
// ・スイートバジル：子葉は幅の広い腎形で厚い。本葉は対生で、節ごとに90°回る十字対生。卵形で照りがあり、ふちが下へ反る（舟形）。
//   茎は四角。摘むと残した節の両脇の芽が2本に伸びる。花は穂の先に白い小花が輪になって段々につく。10℃を下回ると黒い斑・黒ずみ。
//   採り遅れると下葉が落ち、茎の元が茶色く木質化する。
// ・スイスチャード：ビートの仲間。子葉は細長い帯形、胚軸は品種の色。本葉は根元から螺旋に出て、太い色つきの葉柄（赤・黄・白・橙・桃）、
//   初めはへら形、やがて縮み（サボイ）の強い心形〜卵形の大きな葉。中肋も同じ色。外葉をかいて収穫するので切り株が残る。
//   冬を越してからの長日でとう立ちし、緑の小花が穂に固まる。
// ・空芯菜：ヒルガオ科。子葉は葉柄の先でV字に深く2裂する蝶形。初めの本葉は三角〜ややほこ形、互生。のちに長い葉柄の矢じり形。
//   中空の茎は立ってから弓なりに倒れて這い、先は持ち上がる。先端の回旋が大きい（アサガオの仲間）。節が水に触れると根を出す。
//   摘むと根元の節から何本も脇芽。寒さに弱く、黒ずんで黄ばむ。
// ・クレソン（オランダガラシ）：アブラナ科。子葉は小さな腎形で先が少しくぼむ（アブラナ科の典型）。初めの本葉は丸い単葉、次に3小葉、
//   やがて丸い小葉3〜9枚の奇数羽状複葉で、先の小葉がいちばん大きい。茎は中空で這ってから立ち上がり、節から白い根をたらす。
//   暑さで黄ばみ、長日で白い十字の小花。水耕では鉄不足の黄化が出やすい。（ガーデンクレスの三裂の子葉とは別物）
// ・中玉トマト：子葉は細長い披針形で毛がある。本葉は互生（2/5螺旋）の羽状複葉。初めは小葉3〜5枚、のちに鋸歯のある小葉が5〜9枚、
//   その間に小さな小葉がはさまる。葉柄は持ち上がってから弓なりに垂れる。茎は毛深い。7〜9枚目の上に最初の花房、以後3葉ごと
//   （房は葉と反対側）。花は黄色い星形で花弁が反り返る。実は緑→橙→赤。葉の付け根から脇芽。古い下葉は黄ばんで落とされる。
// 個体差：植えた時刻・台・株の位置から決まる種（R）で、育ちの早さ・背丈・傾き・葉の向き（螺旋の始まり）・色味・チャードの茎の色を変える。
//  毎コマ同じ値になるので、ちらつかない。
const LB = { cv: null, g: null, W: 192, H: 108, last: 0, lt: 0, on0: 0, bg: null, bgk: '', wet: null, wetk: '', pl: null, plk: '', vig: null, balls: null, lite: null, tgp: 0, tg: 0, rt: 0, lbi: -1, gh: {}, amp: 1, breeze: 0 };
function lbShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'lbed'; }
function lbEnsure() {
  if (LB.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;touch-action:pan-y;border-radius:6px';
  vis.insertBefore(c, vis.querySelector('.osd')); LB.cv = c; LB.g = c.getContext('2d');
}
CARD_CAMS.push({ id: 'lbed', name: '栽培槽', px: true, hide: () => !(isMain(S) && typeof ROBOT === 'object' && ROBOT.peek === 'lbed'), r: () => ({ x: 0, y: 0, w: W, h: H }) });
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; lbEnsure(); const c = LB.cv; if (!c) return;
  const on = lbShown(), was = !c.hidden; c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * LB.H / LB.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * LB.W / LB.H); }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px'; LB.vig = null; LB.bgk = ''; LB.wetk = ''; LB.plk = '';
  if (!was) { LB.on0 = performance.now(); LB.lt = 0; }
}; }
// 隅の切り替えボタン：線画（透け）⇄ 緑で塗る。選んだ方は端末に覚えておく（2026-12-11）
try { LB.green = localStorage.getItem('lbGreen') === '1'; } catch (e) { LB.green = false; }
function lbBtnSync() { const vis = document.getElementById('cd-vis'); if (!vis) return; let b = document.getElementById('lb-mode');
  if (!b) { b = document.createElement('button'); b.id = 'lb-mode'; b.type = 'button'; b.style.cssText = 'position:absolute;top:54px;right:12px;z-index:5;font:600 11px/1 system-ui,sans-serif;padding:6px 9px;border-radius:12px;border:1px solid rgba(200,215,220,.35);background:rgba(10,16,18,.72);color:#dfe7e9;letter-spacing:.04em'; vis.style.position = vis.style.position || 'relative'; vis.appendChild(b); }
  const on = !!(LB.cv && !LB.cv.hidden); b.hidden = !on; b.textContent = LB.green ? '線画にする' : '緑で塗る'; }
window.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#lb-mode'); if (!b) return; e.stopPropagation(); e.preventDefault();
  LB.green = !LB.green; try { localStorage.setItem('lbGreen', LB.green ? '1' : '0'); } catch (e2) { } LB.plk = ''; lbBtnSync(); }, true);
setInterval(() => { try { lbBtnSync(); } catch (e) { } }, 300);
// 栽培槽のアップを左右に送って隣の槽へ（2026-12-13）。指で引くあいだは絵をずらすだけで描き直さない（軽く）。端の ‹ › でも
function lbGo(d) { const NB = Math.max(1, S.slots || 1), nb = Math.max(0, Math.min(NB - 1, lbBi() + d)); if (nb === lbBi()) return false; BEDV.bi = nb; LB.plk = ''; return true; }
function lbSlide(d, from) { const c = LB.cv, w = c.clientWidth || 300; c.style.transition = 'none'; c.style.transform = `translateX(${d * w * 0.35}px)`; c.style.opacity = '0.3'; void c.offsetWidth;
  c.style.transition = 'transform .22s ease-out, opacity .22s'; c.style.transform = ''; c.style.opacity = ''; }
// 2026-12-17 作者：アップを左右で送ってつなぐ。水槽（1台目→…）→ 栽培槽（1台目→…）→ コンポスト（ミズアブ。あれば）
function upChain() { const L = [], NT = Math.max(1, S.tanks || 1), NB = Math.max(1, S.slots || 1);
  for (let i = 0; i < NT; i++) L.push({ cam: 'ucam', ti: i }); for (let i = 0; i < NB; i++) L.push({ cam: 'lbed', bi: i }); if (S.bsf) L.push({ cam: 'lbsf' }); return L; }
function upIdx(L) { const pk = typeof ROBOT === 'object' && ROBOT.peek; return L.findIndex(v => v.cam === pk && (v.ti == null || v.ti === (IBCV.ti || 0)) && (v.bi == null || v.bi === lbBi())); }
function upGo(d) { const L = upChain(), i = upIdx(L), v = L[i + d]; if (i < 0 || !v) return false; const cur = L[i];
  if (cur.cam === 'lbed' && v.cam === 'lbed') { if (lbGo(d)) lbSlide(d); return true; } // 栽培槽どうしは今までどおり滑らせる
  if (v.ti != null) IBCV.ti = v.ti; if (v.bi != null) { BEDV.bi = v.bi; LB.plk = ''; }
  ROBOT.peek = v.cam; if (typeof cardsCamTo === 'function') cardsCamTo(v.cam); if (typeof fit === 'function') fit(); return true; }
function lbArrSync() { const vis = document.getElementById('cd-vis'); if (!vis) return; const L = (typeof S === 'object' && S && isMain(S)) ? upChain() : [], i = L.length ? upIdx(L) : -1, on = i >= 0 && CARDS.on;
  for (const [id, d, side] of [['lb-prev', -1, 'left'], ['lb-next', 1, 'right']]) { let b = document.getElementById(id);
    if (!b) { b = document.createElement('button'); b.id = id; b.type = 'button'; b.textContent = d < 0 ? '‹' : '›'; b.style.cssText = `position:absolute;top:50%;${side}:6px;transform:translateY(-50%);z-index:5;font:400 26px/1 system-ui,sans-serif;width:34px;height:52px;border-radius:10px;border:1px solid rgba(200,215,220,.22);background:rgba(10,16,18,.5);color:#dfe7e9;padding:0`; vis.appendChild(b); }
    b.hidden = !on || i + d < 0 || i + d > L.length - 1; } }
setInterval(() => { try { lbArrSync(); } catch (e) { } }, 300);
{ let dr = null, ate = 0;
  window.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#lb-prev,#lb-next'); if (b) { e.stopPropagation(); e.preventDefault(); const d = b.id === 'lb-next' ? 1 : -1; upGo(d); lbArrSync(); return; }
    if (Date.now() - ate < 400 && LB.cv && (e.target === LB.cv || (e.target.closest && e.target.closest('#cd-vis')))) { e.stopPropagation(); e.preventDefault(); } }, true); // 引いて送った後のタップは全景へ戻らない
  document.addEventListener('pointerdown', e => { if (!LB.cv || LB.cv.hidden || e.target !== LB.cv) return; dr = { x: e.clientX, id: e.pointerId, dx: 0 }; LB.cv.style.transition = 'none'; }, true);
  document.addEventListener('pointermove', e => { if (!dr || e.pointerId !== dr.id) return; dr.dx = e.clientX - dr.x; if (Math.abs(dr.dx) > 6) { const L = upChain(), ii = upIdx(L), end = (dr.dx > 0 && ii <= 0) || (dr.dx < 0 && ii >= L.length - 1);
    LB.cv.style.transform = `translateX(${end ? dr.dx * 0.25 : dr.dx}px)`; } }); // 端では少しだけ動いて戻る
  const up = e => { if (!dr || e.pointerId !== dr.id) return; const dx = dr.dx, c = LB.cv; dr = null; if (Math.abs(dx) > 8) ate = Date.now();
    const d = dx < 0 ? 1 : -1; if (Math.abs(dx) > (c.clientWidth || 300) * 0.15 && upGo(d)) { lbArrSync(); return; }
    c.style.transition = 'transform .18s ease-out'; c.style.transform = ''; };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); }
// どのベッドを見ているか（robot.js が入れる）と、ベッドの状態のまとめ。昔はドット絵の bedpx.js にあった（2026-12-13 移す）
const BEDV = { bi: 0 };
const bedpxC01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function bedpxSol() { return bedpxC01((S.bedSolids || 0) / (Math.max(1, S.slots || 1) * 400)); }
function bedpxState(p) {
  const P = PLANT[p.sp], qc = p.qc || {}, sv = k => bedpxC01(((qc[k] || 0) - 1.5) / 10), Tc = cropT(S), yel = Math.min(1, p.yellow || 0);
  const feDom = p.feLow || (qc.fe || 0) > (qc.n || 0) * 1.2; // 黄ばみの元が鉄か窒素か
  const dryH = p.dryH || 0;
  return {
    nY: Math.max(feDom ? yel * 0.25 : yel, sv('n') * 0.55),        // 窒素不足（とトマトの連続光）：古い外葉から一様に黄色く
    feY: feDom ? Math.max(yel, p.feLow ? 0.35 : 0) : 0,              // 鉄不足：新しい葉が葉脈を残して黄色く
    k: sv('k'), ph: sv('ph') * 0.8,
    tip: Math.max(sv('ca'), sv('heat'), p.caLow && p.g > 0.3 ? 0.35 : 0), // 葉先の焼け（カルシウムが届かない・暑さ）
    ber: P.type === 'fruit' ? Math.max(sv('ca'), p.caLow ? 0.5 : 0) : 0,    // トマトの尻腐れ
    cold: Math.max(sv('cold'), Tc < P.tMin + 2 ? 0.5 : 0),
    hot: Math.max(sv('hot'), Tc > P.tMax ? 0.6 : 0),
    dry: Math.max(sv('dry'), dryH > 6 ? bedpxC01((dryH - 6) / 24) : 0),
    wilt: Math.max(p.hp < 60 ? (60 - p.hp) / 60 : 0, dryH > 4 ? bedpxC01((dryH - 4) / 14) : 0, Tc > P.tMax ? 0.3 : 0),
    pest: p.pest || 0, mummy: (S.predator || 0) > 0 && (p.pest || 0) > 0.03,
    over: P.type === 'fruit' ? 0 : p.over ? Math.max(0.6, bedpxC01((p.g - 1) / 0.3)) : bedpxC01((p.g - 1.15) / 0.2),
    old: P.life ? bedpxC01((p.age / P.life - 0.8) / 0.2) : 0,
    dead: p.hp < 45 ? (45 - p.hp) / 45 : 0,
    root: Math.max(dryH > 6 ? bedpxC01((dryH - 6) / 30) : 0, sv('dry') * 0.6) // 根の傷み（乾き）
  };
}
// 見た目の症状を、原因は言わずにそのまま言葉にする（2026-12-13）。ベッドのアップの名札と、品質が下がったときの質問に使う
function bedSymptoms(p) { if (!p || !PLANT[p.sp]) return []; const st = bedpxState(p), P = PLANT[p.sp], o = [], on = v => v >= 0.25;
  if (on(st.dead)) o.push('葉が茶色く枯れてきた'); if (on(st.wilt) || on(st.dry)) o.push('葉がしおれて垂れている');
  if (on(st.nY)) o.push('下の古い葉が黄色い'); if (on(st.feY)) o.push('新しい葉が、葉脈を残して黄色い');
  if (on(st.k)) o.push('古い葉のふちが茶色く傷んでいる'); if (on(st.tip)) o.push('葉先が焼けたように茶色い'); if (on(st.ph)) o.push('葉にまだらな斑がある');
  if (on(st.ber)) o.push('実のお尻が黒い'); if (on(st.cold)) o.push('葉が紫がかっている'); if (on(st.hot)) o.push('葉の色が褪せている');
  if (st.pest > 0.05) o.push(st.mummy ? '葉の裏に虫と、金色にふくらんだ虫がいる' : '葉の裏に小さな虫がいる');
  if (on(st.over)) o.push(P.type === 'head' ? '葉が伸びすぎて、ゆるんでいる' : '茎や葉が伸びすぎている'); if (on(st.old)) o.push('株が年をとって、下葉が枯れてきた'); if (on(st.root)) o.push('根が茶色い');
  return o; }
// 本編の栽培槽は線画だけ：ドット絵のベッドへ行くところを振り替える（どのベッドかは robot.js が BEDV.bi に入れる）
{ const _c = cardsCamTo; cardsCamTo = function (id) { if (id === 'bedpx' && typeof S === 'object' && S && isMain(S) && typeof ROBOT === 'object') { ROBOT.peek = 'lbed'; id = 'lbed'; } return _c(id); }; }

// ---- 部品 ----
const lbC01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function lbBi() { const NB = Math.max(1, S.slots || 1); return Math.max(0, Math.min(NB - 1, (typeof BEDV === 'object' && BEDV.bi) || 0)); }
// 線の色：健康な緑から、黄ばみ・寒さの紫・暑さの褪せ・枯れの茶へ寄せる。育成LEDの下では赤紫がかる。hue は株ごとの色味の個体差（-1〜1）
const LBCOL = new Map();
function lbCol(y, cold, hot, dead, lit, hue) {
  const q = v => Math.round(lbC01(v) * 40), key = q(y) + ',' + q(cold) + ',' + q(hot) + ',' + q(dead) + ',' + (lit ? 1 : 0) + ',' + Math.round((hue || 0) * 4);
  let c = LBCOL.get(key); if (c) return c;
  c = zenMix('#8fc77e', '#e2d46c', lbC01(y));
  if (hue) c = zenMix(c, hue > 0 ? '#a8cf72' : '#74bb9a', Math.abs(Math.round(hue * 4) / 4) * 0.22);
  if (cold > 0.05) c = zenMix(c, '#ad8fd0', lbC01(cold) * 0.55);
  if (hot > 0.05) c = zenMix(c, '#dfe3d0', lbC01(hot) * 0.5);
  if (dead > 0.05) c = zenMix(c, '#a5794c', lbC01(dead) * 0.85);
  if (lit) c = zenMix(c, '#ff8fe6', 0.22);
  if (LBCOL.size > 4000) LBCOL.clear(); LBCOL.set(key, c); return c;
}
const LB_BROWN = '#b07c48', LB_BROWN2 = '#8a5a34';
function lbDot(g, x, y, r) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
// ---- 動き：ゲームの時刻（連続）・明るさの慣らし・育ちの補間 ----
// 葉の開閉は「明るさ」を0.9時間の時定数で慣らした値で決める（日の出・LEDの点灯で一斉に跳ねないように）。
// 回旋（茎の先が円を描いてさまよう動き）は1周1.7〜3時間。速く送りすぎて1周が一瞬になる速さでは振れ幅を絞る（ちらつき防止）。
function lbClock(time) {
  const run = typeof speed === 'number' && speed > 0 && !S.hold, tg = S.t + (run ? acc : 0), bi = lbBi(), lit = bedLedOn(S, bi);
  const tgt = lbC01((typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 450 + (lit ? 0.85 : 0));
  if (LB.lite == null || LB.lbi !== bi || !(tg >= LB.tgp) || tg - LB.tgp > 12) LB.lite = tgt;
  else LB.lite += (tgt - LB.lite) * (1 - Math.exp(-(tg - LB.tgp) / 0.9));
  LB.tgp = tg; LB.tg = tg; LB.lbi = bi; LB.rt = time / 1000;
  LB.amp = run ? lbC01((2.4 / speed - 0.5) / 2) : 1;
  LB.breeze = typeof circRun === 'function' && circRun(S) ? 1 : 0; // サーキュレーターの風：実時間でかすかに揺れる
}
// 植えた時刻（株の名札）。age と S.t は同じ刻みで進むので、植えてから変わらない
function lbPid(p) { return Math.round(S.t - (p.age || 0) * 24); }
// 育ちの補間：1時間ごとに跳ぶ g を、前の刻みの伸びの速さで刻みの間もなめらかに伸ばす（収穫で縮んだら止める）
function lbGVis(p, bi) {
  const pid = lbPid(p), h = LB.gh[bi];
  if (!h || h.pid !== pid || h.sp !== p.sp) { LB.gh[bi] = { pid, sp: p.sp, g: p.g, t: S.t, rate: 0 }; return p.g; }
  if (S.t !== h.t) { const d = S.t - h.t, r = (p.g - h.g) / d; h.rate = d > 0 && r >= 0 && r < 0.03 ? r : 0; h.g = p.g; h.t = S.t; }
  else if (p.g !== h.g) { h.g = p.g; h.rate = 0; }
  const a = typeof speed === 'number' && speed > 0 && !S.hold ? Math.min(1, acc) : 0;
  return p.g + h.rate * a;
}
const lbSm = v => { v = lbC01(v); return v * v * (3 - 2 * v); };
// 品質が落ちた株は見た目もしおしお（2026-12-12）：65を切るとしおれ・葉先の焼け・ふちの枯れ・黄ばみが出始め、0に近いほどぐったり茶色く
function lbShabby(st, p) { const q = Math.max(0, p.q == null ? 100 : p.q), b = lbC01((65 - q) / 60); if (b <= 0) return st; const s2 = Object.assign({}, st), M = (k, v) => { s2[k] = Math.max(s2[k] || 0, v); };
  M('wilt', b * 0.9); M('tip', b * 0.75); M('k', b * 0.7); M('nY', b * 0.55); M('dead', b * b * 0.7); M('dry', b * 0.5); return s2; }

// ---- 葉の形（u＝葉身の根元0〜先1 での幅の割合） ----
const LB_SH = {
  spoon: u => Math.pow(u, 0.7) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 6))) / 0.74, // へら形（レタスの子葉）
  obov: u => Math.pow(u, 0.55) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 3.2))) / 0.86, // 倒卵形（ロメインの本葉：先が広い）
  round: u => Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)),                         // 円・腎形（バジルの子葉・クレソン）
  ovate: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.9),                  // 卵形（バジル・トマトの小葉）
  strap: u => Math.pow(Math.sin(Math.PI * u), 0.45),                                 // 帯形（チャードの子葉）
  lance: u => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.92)), 0.8),         // 披針形（トマトの子葉・とう立ちの葉）
  cord: u => Math.pow(Math.sin(Math.PI * (0.2 + 0.8 * u)), 0.7),                     // 心形〜卵形（チャードの本葉：元が広い）
  arrow: u => u < 0.1 ? 0.75 + u / 0.1 * 0.25 : Math.pow(Math.max(0, 1 - (u - 0.1) / 0.9), 0.85) // 矢じり形（空芯菜）
};
// 1枚の葉。根元(x,y)から角度a（0＝真上、右が正）へ長さlen（葉柄こみ）、幅wid。
// o: shape, pet 葉柄の割合, petC/petW 葉柄の色と太さ, fold 夜の閉じ(0〜1：幅が細る), arch 先の垂れ, wilt しおれ,
//    edge 'frill'(波打つふち)|'serr'(鋸歯), crinkle, savoy 縮み(チャード), cup 照りのある反り(バジル), notch 先のくぼみ, lobes 基部の耳(空芯菜),
//    tip 葉先の焼け, k ふちの焼け, spot 斑, spotC, blot 黒い斑(バジルの低温障害), vein 葉脈の色, mid 中肋の色, seed, lw, al, simple 脈を省く
function lbLeaf(g, x, y, a, len, wid, col, o) {
  if (len < 0.35 || wid < 0.1) return;
  const wl = o.wilt || 0, sd = o.seed || 0, dx = Math.sin(a), dy = -Math.cos(a), pet = o.pet || 0, shf = LB_SH[o.shape || 'lance'];
  const arch = (o.arch || 0) + wl * 0.85, Tx = x + dx * len * (1 + wl * 0.1), Ty = y + dy * len + arch * len, Cx = x + dx * len * 0.55, Cy = y + dy * len * 0.55 - arch * len * 0.1;
  const P = u => [(1 - u) * (1 - u) * x + 2 * u * (1 - u) * Cx + u * u * Tx, (1 - u) * (1 - u) * y + 2 * u * (1 - u) * Cy + u * u * Ty];
  const D = u => { const tx = 2 * (1 - u) * (Cx - x) + 2 * u * (Tx - Cx), ty = 2 * (1 - u) * (Cy - y) + 2 * u * (Ty - Cy), l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l, tx / l, ty / l]; };
  const wh = wid / 2 * (1 - (o.fold || 0) * 0.5), serr = o.edge === 'serr', N = o.simple ? 6 : serr ? 14 : 10;
  const Wf = u => { const v = (u - pet) / (1 - pet); let w = shf(lbC01(v)); if (o.edge === 'frill') w *= 1 + 0.13 * Math.sin(v * 23 + sd); if (o.crinkle) w *= 1 + 0.1 * Math.sin(v * 17 + sd * 1.7); return Math.max(0, w) * wh; };
  const lw = (o.lw || 0.4) * (1 - wl * 0.3), al = o.al ?? 0.9, L = [], R = [];
  for (let k = 0; k <= N; k++) { const u = pet + (1 - pet) * k / N, p = P(u), n = D(u); let w = Wf(u); if (serr && k > 1 && k < N) w *= k % 2 ? 1.12 : 0.84; if (o.notch && k === N) w = wh * 0.45;
    L.push([p[0] + n[0] * w, p[1] + n[1] * w]); R.push([p[0] - n[0] * w, p[1] - n[1] * w]); }
  if (o.lobes) { const p = P(pet), n = D(pet), w = Wf(pet) * 1.05, bl = len * (1 - pet) * 0.16 * o.lobes; L.unshift([p[0] + n[0] * w - n[2] * bl, p[1] + n[1] * w - n[3] * bl]); R.unshift([p[0] - n[0] * w - n[2] * bl, p[1] - n[1] * w - n[3] * bl]); }
  const poly = L.concat(o.notch ? [P(1 - o.notch)] : [], R.reverse());
  if (pet > 0) { const q = P(pet), m = P(pet * 0.5); g.globalAlpha = al; g.strokeStyle = o.petC || col; g.lineWidth = o.petW || lw; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(m[0], m[1], q[0], q[1]); g.stroke(); }
  g.beginPath(); if (serr) poly.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); else lnShape(g, poly); g.closePath();
  if (LB.green && typeof col === 'string' && col[0] === '#') { /* 緑で塗る版：葉の色を少し深くして塗り、ふちは暗めの線。葉脈は元の明るい色で浮く */
    g.globalAlpha = al; g.fillStyle = '#0b1215'; g.fill(); g.globalAlpha = al * 0.92; g.fillStyle = zenMix(col, '#1e3b24', 0.42); g.fill();
    g.globalAlpha = al; g.strokeStyle = zenMix(col, '#0b1215', 0.5); g.lineWidth = lw; g.stroke(); }
  else { g.globalAlpha = al * 0.62; g.fillStyle = '#0b1215'; g.fill(); g.globalAlpha = al * 0.09; g.fillStyle = col; g.fill(); // 後ろの葉を隠す暗い面と、ごく薄い色
  g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
  const bl = len * (1 - pet);
  if (!o.simple || o.vein) { // 葉脈：中肋と、大きい葉は脇の脈
    g.globalAlpha = al * (o.mid ? 0.8 : 0.5); g.strokeStyle = o.vein || o.mid || col; g.lineWidth = lw * (o.mid ? 1.3 : o.vein ? 1.1 : 0.7); g.beginPath();
    const m0 = P(pet), m1 = P(pet + (1 - pet) * 0.45), m2 = P(pet + (1 - pet) * 0.88); g.moveTo(m0[0], m0[1]); g.quadraticCurveTo(m1[0], m1[1], m2[0], m2[1]); g.stroke();
    if (bl > 5 && !o.simple) { g.globalAlpha = al * 0.45; g.strokeStyle = o.vein || col; g.lineWidth = lw * 0.65; g.beginPath(); const nv = bl > 12 ? 4 : 3;
      for (let k = 1; k < nv; k++) { const u = pet + (1 - pet) * k / (nv + 0.3), p = P(u), q = P(Math.min(1, u + 0.13)), n = D(u), w = Wf(u) * 0.78; for (const s of [-1, 1]) { g.moveTo(p[0], p[1]); g.lineTo(q[0] + n[0] * w * s, q[1] + n[1] * w * s); } } g.stroke(); } }
  if (o.savoy && bl > 5) { g.globalAlpha = al * 0.4; g.strokeStyle = col; g.lineWidth = lw * 0.6; g.beginPath(); // 縮み：葉脈の間の小さなふくらみ
    for (let k = 0; k < 4; k++) { const u = pet + (1 - pet) * (0.22 + k * 0.17), p = P(u), q = P(u + 0.07), n = D(u), w = Wf(u); for (const s of [-1, 1]) { const ax = p[0] + n[0] * w * 0.3 * s, ay = p[1] + n[1] * w * 0.3 * s; g.moveTo(ax, ay); g.quadraticCurveTo(q[0] + n[0] * w * 0.55 * s, q[1] + n[1] * w * 0.55 * s, p[0] + n[0] * w * 0.75 * s, p[1] + n[1] * w * 0.75 * s); } } g.stroke(); }
  if (o.cup && bl > 2.5) { const p0 = P(pet + (1 - pet) * 0.2), p1 = P(pet + (1 - pet) * 0.55), p2 = P(pet + (1 - pet) * 0.85), n = D(pet + (1 - pet) * 0.5), w = Wf(pet + (1 - pet) * 0.5); // 反った葉の照り
    g.globalAlpha = al * 0.42; g.strokeStyle = '#e8f4e0'; g.lineWidth = lw * 0.6; g.beginPath(); g.moveTo(p0[0] + n[0] * w * 0.3, p0[1] + n[1] * w * 0.3); g.quadraticCurveTo(p1[0] + n[0] * w * 0.75, p1[1] + n[1] * w * 0.75, p2[0] + n[0] * w * 0.2, p2[1] + n[1] * w * 0.2); g.stroke(); }
  const tip = o.tip || 0;
  if (tip > 0.05) { const u0 = 1 - (1 - pet) * 0.3 * Math.min(1, tip); g.globalAlpha = 0.9; g.strokeStyle = LB_BROWN; g.lineWidth = lw * 1.4; g.beginPath(); // 葉先・ふちの焼け（チップバーン）
    for (let k = 0; k <= 4; k++) { const u = u0 + (1 - u0) * k / 4, p = P(u), n = D(u), w = Wf(u); k ? g.lineTo(p[0] + n[0] * w, p[1] + n[1] * w) : g.moveTo(p[0] + n[0] * w, p[1] + n[1] * w); }
    for (let k = 4; k >= 0; k--) { const u = u0 + (1 - u0) * k / 4, p = P(u), n = D(u), w = Wf(u); g.lineTo(p[0] - n[0] * w, p[1] - n[1] * w); } g.stroke(); }
  if ((o.k || 0) > 0.05) { g.globalAlpha = 0.9; g.fillStyle = LB_BROWN; g.beginPath(); for (let k = 1; k < N; k++) for (const s of [0, 1]) if (l2H(sd * 31 + k * 7 + s * 3) < o.k * 1.1) { const q = s ? R[N - k] : L[k + (o.lobes ? 1 : 0)]; if (q) lbDot(g, q[0], q[1], 0.34); } g.fill(); }
  if ((o.spot || 0) > 0.05 && bl > 1.5) { g.globalAlpha = 0.85; g.fillStyle = o.spotC || '#d8dcae'; g.beginPath(); for (let k = 0; k < 7; k++) if (l2H(sd * 53 + k * 11) < o.spot * 0.7) { const u = pet + (1 - pet) * (0.2 + l2H(sd + k * 13) * 0.65), p = P(u), n = D(u), w = Wf(u) * (l2H(sd * 3 + k) * 1.4 - 0.7); lbDot(g, p[0] + n[0] * w, p[1] + n[1] * w, 0.28); } g.fill(); }
  if ((o.blot || 0) > 0.1 && bl > 2) { g.globalAlpha = 0.9; g.fillStyle = '#251a1c'; g.strokeStyle = '#6e5058'; g.lineWidth = 0.18; g.beginPath(); // 低温で黒く抜ける斑（バジル）
    for (let k = 0; k < 4; k++) if (l2H(sd * 41 + k * 5) < o.blot) { const u = pet + (1 - pet) * (0.3 + l2H(sd + k * 7) * 0.5), p = P(u), n = D(u), w = Wf(u) * (l2H(sd * 5 + k) - 0.5); lbDot(g, p[0] + n[0] * w, p[1] + n[1] * w, 0.35 + o.blot * 0.35); } g.fill(); g.stroke(); }
  g.globalAlpha = 1;
}
// 小葉（クレソン・トマトの小さな葉）：軽い楕円。まとめて描くので色ごとに1本のパスに積む
function lbOv(g, x, y, rx, ry, a) { g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * rx); g.ellipse(x, y, rx, ry, a, 0, 6.2832); } /* rx は葉の幅方向、ry は葉の向き（a は真上から右回り） */
// 茎の折れ線：根元(x,y)から長さh。角度 th(u)（u＝0〜1）を積み上げる
function lbStem(x, y, h, th, n) { const pts = [[x, y, th(0)]]; let px = x, py = y; n = n || 8; for (let k = 1; k <= n; k++) { const t = th((k - 0.5) / n); px += Math.sin(t) * h / n; py -= Math.cos(t) * h / n; pts.push([px, py, t]); } return pts; }
function lbAt(pts, u) { const f = lbC01(u) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)), r = f - k, A = pts[k], B = pts[k + 1]; return [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r, B[2]]; }
// アブラムシ：新芽（tips）に群がり、若い葉の裏（unders）にも。下の葉に甘露のてかり。寄生バチがいれば金色の輪（マミー）
function lbAphids(g, tips, unders, lows, st, seed) {
  if (st.pest < 0.03 || !tips.length) return; const nA = Math.round(st.pest * 16);
  g.fillStyle = '#b4dc5c'; g.beginPath();
  for (let k = 0; k < nA; k++) { const onT = k % 3 !== 2 || !unders.length, q = onT ? tips[k % tips.length] : unders[k % unders.length]; lbDot(g, q[0] + (l2H(k + seed * 9) - 0.5) * (onT ? 2.4 : 3), q[1] + (onT ? (l2H(k * 5 + seed) - 0.2) * 2.2 : 0.5 + l2H(k * 5 + seed) * 0.7), 0.36); }
  g.fill();
  if (st.pest > 0.3 && lows.length) { g.fillStyle = 'rgba(238,246,216,.85)'; g.beginPath(); for (let k = 0; k < Math.round(st.pest * 8); k++) { const q = lows[k % lows.length]; lbDot(g, q[0] + (l2H(k * 3 + seed * 7) - 0.5) * 4, q[1] + (l2H(k * 13 + seed) - 0.5) * 1.5, 0.24); } g.fill(); }
  if (st.mummy) { g.strokeStyle = '#dcc088'; g.lineWidth = 0.3; g.beginPath(); for (let k = 0; k < 3; k++) { const q = unders.length ? unders[(k * 2) % unders.length] : tips[0]; lbDot(g, q[0] + (l2H(k * 19 + seed) - 0.5) * 3, q[1] + 0.8, 0.55); } g.stroke(); }
}
function lbLine(g, pts) { g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }

// ---- 1株 ----
// gV＝なめらかにした育ち。cut＝摘んだあとの株（子葉は無く、切り株から伸び直す）
function lbPlant(g, p, cx, by, i, bi, st, lit, gV, cut) {
  const sp = p.sp, pid = lbPid(p), R = k => l2H(pid * 0.618 + bi * 97.31 + i * 13.17 + k * 7.77);
  const v = 0.86 + R(1) * 0.28, hue = R(2) * 2 - 1, wilt = st.wilt, vary = R(8) * 0.3 - 0.15;
  let gI = gV * (0.88 + R(3) * 0.24); if (gV < 0.25) gI -= R(4) * 0.014 * (1 - gV * 4); // 芽の出る日も株ごとに少しずれる
  // 動き：回旋（先がゆっくり円を描く）・夜の閉じ・実時間の風
  const ph = R(5) * 6.283, Tn = 1.7 + R(6) * 1.3, nut = LB.amp * Math.sin(LB.tg / Tn * 6.283 + ph), nut2 = LB.amp * Math.cos(LB.tg / (Tn * 1.31) * 6.283 + ph * 1.7);
  const brz = LB.breeze ? Math.sin(LB.rt * 1.9 + ph) * 0.05 + Math.sin(LB.rt * 3.3 + ph * 2) * 0.025 : 0;
  const fold = lbC01((1 - LB.lite) * (0.8 + R(7) * 0.35)), turg = 1 - 0.05 * fold;
  // 色：古い葉（窒素不足・老化で黄ばむ）、新しい葉（鉄不足で黄ばむ）、中間、茎、枯れ
  const Cold = lbCol(Math.min(1, st.nY * (1.1 + vary) + st.old * 0.5 + st.over * 0.35), st.cold, st.hot, Math.min(1, st.dead + st.old * 0.3), lit, hue);
  const Cnew = lbCol(Math.max(st.nY * 0.75, st.feY * (0.9 + vary)), st.cold * 0.7, st.hot, st.dead * 0.7, lit, hue);
  const Cmid = lbCol(Math.max(st.nY * 0.8, st.feY * 0.5), st.cold, st.hot, st.dead, lit, hue), Cg = lbCol(0, 0, 0, st.dead * 0.5, lit, hue), Cdead = lbCol(0.7, 0, 0, 1, lit, 0);
  const Csen = lbCol(Math.min(1, 0.55 + st.nY * 0.4), st.cold, 0, Math.min(1, 0.25 + st.dead), lit, 0);
  const fev = st.feY > 0.15 ? lbCol(0, 0, 0, 0, lit, hue) : null; /* 鉄不足：葉脈だけ緑のまま */
  const spot = Math.max(st.cold * 0.8, st.ph), spotC = st.cold >= st.ph ? '#b892e0' : '#e0e4b0', al = 0.92 - st.dead * 0.35;
  const oOld = { k: Math.max(st.k, st.dry * 0.8), wilt, spot, spotC, al, fold }, oNew = { vein: fev, tip: st.tip, k: Math.max(st.k * 0.1, st.dry * 0.5), wilt: wilt * 0.7, spot: spot * 0.6, spotC, al, fold };
  const oMid = { vein: fev && st.feY > 0.3 ? fev : null, tip: st.tip * 0.4, k: Math.max(st.k * 0.35, st.dry * 0.6), wilt, spot, spotC, al, fold };
  const LF = (x, y, a, len, wid, C, o, ex) => lbLeaf(g, x, y, a, len, wid, C, Object.assign({}, o, ex));
  const tips = [], unders = [], lows = [];
  g.lineCap = 'round'; g.lineJoin = 'round';
  // 芽生え前：地面から胚軸がかぎ形に曲がって出てくる（種皮をかぶったまま）
  if (gI < 0.046 && !cut) { const e = lbC01((gI - 0.028) / 0.018); if (e <= 0) return; g.globalAlpha = al; g.strokeStyle = Cg; g.lineWidth = 0.38;
    g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx - 0.2, by - 1.6 * e, cx + 0.7 * e, by - 1.4 * e); g.stroke(); g.strokeStyle = 'rgba(190,170,130,.8)'; g.beginPath(); g.ellipse(cx + 0.8 * e, by - 1.1 * e, 0.55, 0.4, 0.6, 0, 6.283); g.stroke(); g.globalAlpha = 1; return; }
  // 子葉：胚軸の先に2枚。夜は立ち上がって閉じる。本葉が育つと黄ばんで落ちる
  const cots = (hyp, shape, len, wid, spread, y0, y1, ex) => {
    if (cut) return; const yl = lbSm((gI - y0) / 0.12), gone = lbSm((gI - y1) / 0.07); if (gone >= 1) return;
    const hx = cx + nut * 0.25 * hyp / 3 + brz, hy = by - hyp * (1 - wilt * 0.3), C = lbCol(Math.min(1, yl * 0.9 + st.nY * 0.5), st.cold, st.hot, Math.min(1, yl * 0.4 + gone * 0.5 + st.dead), lit, hue);
    g.globalAlpha = al; g.strokeStyle = (ex && ex.hypC) || Cg; g.lineWidth = 0.4; g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx + nut * 0.1, by - hyp * 0.5, hx, hy); g.stroke();
    const sprd = spread * (1 - 0.45 * fold) + yl * 0.5 + gone * 0.6 + wilt * 0.6;
    for (const d of [-1, 1]) { if (gone > 0.5 && d === (R(9) > 0.5 ? 1 : -1)) continue; // 片方が先に落ちる
      if (ex && ex.butterfly) { const ax = hx + Math.sin(d * sprd) * len * 0.45, ay = hy - Math.cos(d * sprd) * len * 0.45; g.strokeStyle = C; g.lineWidth = 0.32; g.beginPath(); g.moveTo(hx, hy); g.lineTo(ax, ay); g.stroke(); // 空芯菜：葉柄の先でV字に2裂
        for (const s of [-1, 1]) LF(ax, ay, d * sprd + s * 0.42, len * 0.85, wid * 0.62, C, oMid, { shape: 'ovate', seed: d * 7 + s, al: al * (1 - gone), simple: true, arch: gone * 0.4 }); }
      else LF(hx, hy, d * sprd, len, wid, C, oMid, Object.assign({ shape, seed: d * 5 + i, al: al * (1 - gone), simple: len < 4, arch: gone * 0.5 + yl * 0.1, tip: 0, k: 0 }, ex || {})); }
    tips.push([hx, hy - 0.5]); };

  if (sp === 'lettuce') {
    // ロメイン：子葉はへら形。本葉はロゼット（短い茎に螺旋＝137.5°ずつ）。初めの本葉は丸い倒卵形、だんだん細長く立ち上がる。
    // 外葉ほど開いて古く、内葉は立って若い。夜は内葉が少し立ち上がる。とう立ちすると茎が伸び、葉は細く茎を抱き、先に黄色い小花
    const bolt = p.bolted ? lbSm((gI - 0.45) / 0.55) : 0, hb = bolt * (20 + R(10) * 10), Lmax = 30 * v * (1 + st.over * 0.22) * turg * (1 - bolt * 0.2);
    cots(1.3 * lbSm((gI - 0.03) / 0.03), 'spoon', 1.6 + 1.4 * lbSm((gI - 0.03) / 0.08), 1.6 + 0.6 * lbSm((gI - 0.03) / 0.08), 1.05, 0.22, 0.34);
    const kMax = Math.floor((gI - 0.075) / 0.042), kb = kMax - 7, items = [];
    if (hb > 1) { const top = [cx + nut * 1.2 + brz * 4, by - hb - 4]; g.strokeStyle = Cg; g.lineWidth = 0.55; g.globalAlpha = al; g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx + nut * 0.4, by - hb * 0.6, top[0], top[1]); g.stroke(); // 花茎
      const nf = Math.round(lbSm((gI - 0.8) / 0.35) * 9); g.lineWidth = 0.3; g.beginPath(); const heads = [];
      for (let k = 0; k < nf; k++) { const yy = top[1] + k * 1.6, d = k % 2 ? 1 : -1, ln = 2 + (k % 3), hx = top[0] + d * ln, hy = yy - 1.5; g.moveTo(top[0], yy); g.lineTo(hx, hy); heads.push([hx, hy]); } g.stroke();
      g.fillStyle = '#f0dc5a'; g.beginPath(); for (const q of heads) lbDot(g, q[0], q[1], 0.5); g.fill(); tips.push(top); }
    for (let k = Math.max(0, kMax - 11); k <= kMax + 1; k++) { const gk = 0.075 + k * 0.042, e = lbSm((gI - gk) / 0.24); if (e <= 0.02) continue;
      const phi = k * 2.39996 + R(11) * 6.283; items.push({ k, e, age: gI - gk, s: Math.sin(phi), f: Math.cos(phi), rank: kMax - k }); }
    items.sort((A, B) => A.f - B.f); // 奥の葉から先に描き、手前の葉で隠す
    for (const it of items) {
      const kk = Math.min(1, it.k / 7), up = hb > 1 && it.k > kb ? lbC01((it.k - kb) / Math.max(1, kMax + 1 - kb)) : 0, sen = lbC01((it.rank - 9.5) / 1.5) * (0.4 + 0.6 * lbC01(gI - 0.6));
      const L = Lmax * (0.16 + 0.84 * kk) * it.e * (1 - up * 0.55) * (1 - sen * 0.15), wr = up > 0.1 ? 0.3 : 0.8 - 0.46 * kk;
      const open = 0.06 + lbSm(it.age / 0.45) * (0.26 + R(20 + it.k) * 0.2 + (1 - lbSm(gI / 0.7)) * 0.4) + lbC01((it.rank - 6) / 4) * 0.25 + sen * 0.6 + up * 0.5;
      const ang = open * (1 - 0.25 * fold * (it.rank < 6 ? 1 : 0.4)) + wilt * (it.rank > 3 ? 0.9 : 0.45), sd = Math.sign(it.s) || 1;
      const a = sd * ang * (0.3 + 0.7 * Math.abs(it.s)) + (nut * 0.07 + nut2 * 0.03) * (it.rank < 4 ? 1 : 0.3) + brz, lenA = L * (0.7 + 0.3 * Math.abs(it.s));
      const yb = by - hb * up, xb = cx + nut * 1.2 * up, C = sen > 0.3 ? Csen : it.rank > 6 ? Cold : it.rank <= 3 ? Cnew : Cmid, o = it.rank > 6 ? oOld : it.rank <= 3 ? oNew : oMid;
      LF(xb, yb, a, lenA, L * wr, C, o, { shape: up > 0.1 ? 'lance' : 'obov', seed: pid + it.k * 5, edge: it.k >= 3 && up < 0.1 ? 'frill' : null, mid: up < 0.1 && L > 6 ? zenMix(C, '#eef2dc', 0.5) : null, arch: sen * 0.5 + (it.rank > 6 ? 0.08 : 0), tip: it.rank <= 4 && it.k > 4 ? st.tip : 0, simple: L < 4 });
      if (it.rank <= 2) unders.push([xb + Math.sin(a) * lenA * 0.5, yb - Math.cos(a) * lenA * 0.5]); if (it.rank > 7) lows.push([xb + Math.sin(a) * lenA * 0.6, yb - Math.cos(a) * lenA * 0.4]); }
    if (kMax >= 0) tips.push([cx + nut * 0.5, by - Math.max(2, Lmax * 0.3 * Math.min(1, gI)) - hb]);
  } else if (sp === 'basil') {
    // スイートバジル：子葉は幅の広い腎形で厚い。本葉は対生で、1節ごとに90°ずつ回る（十字対生）。卵形で照りがあり、ふちが下へ反る。
    // 茎は四角く、育つと脇芽。摘むとその下の節から2本に分かれて伸び直す。夜は葉が垂れて「眠る」。とう立ちで先に白い花の輪が段々に。
    // 10℃を割ると葉に黒い斑が抜け、黒ずんで垂れる。採り遅れると下葉が落ち、茎が茶色く木のようになる
    cots(2.6 * lbSm((gI - 0.03) / 0.04), 'round', 1.6 + 1.6 * lbSm((gI - 0.03) / 0.07), 1.6 + 1.2 * lbSm((gI - 0.03) / 0.07), 1.3, 0.26, 0.42, { pet: 0.28 });
    const shoot = (x0, y0, th0, gL, depth, kS, full) => {
      const J = Math.min(9, Math.floor((gL - 0.07) / 0.12) + 1); if (J < 1) return [x0, y0]; let x = x0, y = y0, th = th0; const pts = [[x, y]], nodes = [];
      for (let j = 0; j < J; j++) { const gj = 0.07 + j * 0.12, ej = full ? 1 : lbSm((gL - gj) / 0.26), il = (j === 0 && depth === 0 ? 1.4 : 1.0 + 3.6 * Math.min(1, j / 3)) * ej * v * (depth ? 0.85 : 1) + 0.4;
        th += (nut * 0.05 + nut2 * 0.02) * (j / J) + brz * 0.4 + wilt * 0.05 * (th >= 0 ? 1 : -1); x += Math.sin(th) * il; y -= Math.cos(th) * il * (1 - wilt * 0.1); pts.push([x, y]); nodes.push([x, y, th, j, ej]); }
      const woody = st.over > 0.3 && depth === 0; g.globalAlpha = al; g.strokeStyle = woody ? zenMix(Cg, LB_BROWN, 0.6) : Cg; g.lineWidth = (woody ? 0.7 : 0.5) * (depth ? 0.8 : 1); lbLine(g, pts);
      for (const [nx, ny, nth, j, ej] of nodes) { if (st.over > 0.5 && j < J * 0.35 && depth === 0) continue; // 下葉が落ちて茎だけ
        const old = j < J / 3 && J > 3, young = j >= J - 2, C = old ? Cold : young ? Cnew : Cmid, o = old ? oOld : young ? oNew : oMid;
        const Lj = 9.5 * v * (j === 0 && depth === 0 ? 0.5 : j === 1 ? 0.78 : 1) * ej * turg * (depth ? 0.8 : 1), sd = pid + j * 4 + kS * 31, side = (j + depth) % 2 === 0;
        const droop = 1.15 + fold * 0.5 - (young ? 0.45 : 0) + wilt * 0.7, ex = { shape: 'ovate', pet: 0.2, cup: true, arch: 0.05 + fold * 0.15, blot: st.cold * (young ? 0.6 : 1), simple: Lj < 3 };
        if (side) for (const d of [-1, 1]) LF(nx, ny, nth + d * droop, Lj, Lj * 0.62, C, o, Object.assign({ seed: sd + d }, ex));
        else { const d = (j >> 1) % 2 ? 1 : -1; LF(nx, ny, nth - d * 0.3 * droop, Lj * 0.5, Lj * 0.6, C, o, Object.assign({ seed: sd + 9, al: al * 0.6 }, ex)); LF(nx, ny, nth + d * 0.45 * droop, Lj * 0.62, Lj * 0.66, C, o, Object.assign({ seed: sd + 3 }, ex)); } // 手前と奥を向いた対は短く見える
        if (young) unders.push([nx, ny + 0.4]); if (old) lows.push([nx + 2, ny + 1]); }
      const top = pts[pts.length - 1]; tips.push(top); return top; };
    let top;
    if (cut) { // 摘んだ株：残した節の上で切れ、両脇の芽が2本に伸びる
      const base = shoot(cx, by, (R(12) - 0.5) * 0.15, 0.31, 0, 0, true); g.strokeStyle = LB_BROWN; g.lineWidth = 0.5; g.beginPath(); g.moveTo(base[0] - 0.5, base[1] - 0.6); g.lineTo(base[0] + 0.5, base[1] - 0.6); g.stroke();
      const gb = 0.07 + Math.max(0, gI - 0.42) * 1.1; for (const d of [-1, 1]) top = shoot(base[0], base[1], d * (0.32 + R(13 + d) * 0.15), gb, 1, d + 2);
    } else { top = shoot(cx, by - 2.6 * lbSm((gI - 0.03) / 0.04), (R(12) - 0.5) * 0.12, gI, 0, 0);
      if (gI > 0.6 && !p.bolted) for (const d of [-1, 1]) { const ng = 0.07 + (gI - 0.6) * 0.5; if (ng > 0.1) shoot(cx + d * 0.3, by - 7 - R(14) * 3, d * 0.75, ng, 1, d + 5); } } // 脇芽
    if (p.bolted && top) { const ns = Math.round(lbSm((gI - 0.55) / 0.5) * 6); let y = top[1]; // 花穂：白い小花の輪が段々に
      g.strokeStyle = Cg; g.lineWidth = 0.4; lbLine(g, [top, [top[0] + nut * 0.6, top[1] - ns * 1.8]]);
      for (let k = 0; k < ns; k++) { y -= 1.8; const x = top[0] + nut * 0.6 * k / Math.max(1, ns); LF(x, y + 0.6, -1.2, 1.1, 0.8, Cmid, oMid, { shape: 'ovate', simple: true }); LF(x, y + 0.6, 1.2, 1.1, 0.8, Cmid, oMid, { shape: 'ovate', simple: true });
        g.fillStyle = '#f4f0e8'; g.beginPath(); for (const d of [-1.2, -0.4, 0.4, 1.2]) lbDot(g, x + d, y, 0.35); g.fill(); } }
  } else if (sp === 'chard') {
    // スイスチャード：子葉は細長い帯形、胚軸は品種の色（赤・黄・白・橙・桃）。本葉は根元から螺旋に出て、太い色つきの葉柄の先に、
    // 初めはへら形、やがて縮みの強い心形の大きな葉。中肋も茎と同じ色。外葉が古く開き、内葉は立つ。摘むと外葉の切り株が残る
    const stc0 = ['#e46a58', '#e9c454', '#ece6d8', '#f0964a', '#e878a8'][Math.floor(R(15) * 5)], stc = zenMix(lit ? zenMix(stc0, '#ff8fe6', 0.15) : stc0, LB_BROWN, st.dead * 0.6);
    cots(2.2 * lbSm((gI - 0.03) / 0.04), 'strap', 2.4 + 2.6 * lbSm((gI - 0.03) / 0.08), 0.95, 0.85, 0.3, 0.45, { hypC: zenMix(stc, '#7ab07a', 0.4) });
    if (cut) { g.strokeStyle = stc; g.lineWidth = 0.75; g.globalAlpha = al; g.beginPath(); for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.55 + (R(16 + k) - 0.5) * 0.3, l = 2 + R(18 + k) * 1.5; g.moveTo(cx, by); g.lineTo(cx + Math.sin(a) * l, by - Math.cos(a) * l); } g.stroke();
      g.fillStyle = LB_BROWN; g.beginPath(); for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.55 + (R(16 + k) - 0.5) * 0.3, l = 2 + R(18 + k) * 1.5; lbDot(g, cx + Math.sin(a) * l, by - Math.cos(a) * l, 0.4); } g.fill(); }
    const g0 = cut ? -0.3 : 0.08, kMax = Math.floor((gI - g0) / 0.065), items = [];
    if (p.bolted) { const hb = lbSm((gI - 0.5) / 0.5) * (26 + R(10) * 8), top = [cx + nut + brz * 3, by - hb]; g.strokeStyle = Cg; g.lineWidth = 0.6; g.globalAlpha = al; g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx - nut * 0.4, by - hb * 0.5, top[0], top[1]); g.stroke();
      g.fillStyle = '#c8dc78'; g.beginPath(); for (let k = 0; k < Math.round(hb / 2); k++) { const yy = top[1] + k * 1.8, d = k % 2 ? 1 : -1; lbDot(g, top[0] + d * 1.2, yy, 0.45); lbDot(g, top[0] + d * 0.4, yy - 0.6, 0.35); } g.fill(); tips.push(top); }
    for (let k = Math.max(cut ? Math.ceil(0.3 / 0.065) + 1 : 0, kMax - 9); k <= kMax + 1; k++) { const gk = g0 + k * 0.065, e = lbSm((gI - gk) / 0.3); if (e <= 0.02) continue;
      const phi = k * 2.39996 + R(11) * 6.283; items.push({ k, e, age: gI - gk, s: Math.sin(phi), f: Math.cos(phi), rank: kMax - k }); }
    items.sort((A, B) => A.f - B.f);
    for (const it of items) {
      const kk = Math.min(1, it.k / 5), sen = lbC01((it.rank - 7) / 3), Pl = (2.5 + 13 * kk) * it.e * v, Bl = (2.5 + 17 * kk) * it.e * v * turg, L = Pl + Bl;
      const open = 0.08 + lbSm(it.age / 0.5) * (0.4 + R(20 + it.k) * 0.35) + sen * 0.55, ang = open * (1 - 0.2 * fold * (it.rank < 5 ? 1 : 0.3)) + wilt * 0.8, sd = Math.sign(it.s) || 1;
      const a = sd * ang * (0.3 + 0.7 * Math.abs(it.s)) + (nut * 0.06 + nut2 * 0.03) * (it.rank < 3 ? 1 : 0.3) + brz, lenA = L * (0.72 + 0.28 * Math.abs(it.s));
      const C = sen > 0.3 ? Csen : it.rank > 5 ? Cold : it.rank <= 2 ? Cnew : Cmid, o = it.rank > 5 ? oOld : it.rank <= 2 ? oNew : oMid;
      LF(cx, by, a, lenA, Bl * (0.78 - 0.18 * kk), C, o, { shape: it.k < 2 && !cut ? 'spoon' : 'cord', pet: Pl / L, petC: stc, petW: 0.5 + 0.45 * kk * it.e, vein: fev || stc, mid: stc, savoy: it.k >= 2 || cut, crinkle: it.k >= 2, seed: pid + it.k * 7, arch: 0.04 + sen * 0.5 + 0.08 * kk, simple: Bl < 3.5 });
      if (it.rank <= 1) unders.push([cx + Math.sin(a) * lenA * 0.7, by - Math.cos(a) * lenA * 0.7]); if (it.rank > 5) lows.push([cx + Math.sin(a) * lenA * 0.7, by - Math.cos(a) * lenA * 0.5]); }
    tips.push([cx + nut * 0.4, by - 2.5]);
  } else if (sp === 'kangkong') {
    // 空芯菜（ヨウサイ）：子葉は葉柄の先でV字に深く2裂（蝶形）。本葉は互生で、初めは三角〜ほこ形、のちに長い葉柄の矢じり形。
    // 中空の茎は立ち上がってから外へ弓なりに倒れ、先は光へ持ち上がる。茎の先はよく回旋する（アサガオの仲間）。節が水に触れると根を出す。
    // 摘むと根元の節から何本も脇芽。夜は葉が茎へ寄って閉じる。寒さで葉が黒ずみ黄ばむ
    cots(2.6 * lbSm((gI - 0.03) / 0.04), 'round', 1.6 + 1.8 * lbSm((gI - 0.03) / 0.07), 1.3 + 1.1 * lbSm((gI - 0.03) / 0.07), 1.0, 0.24, 0.4, { butterfly: true });
    const nS = cut ? 2 + (R(16) > 0.5 ? 1 : 0) : gI > 0.75 ? 2 : 1, s0 = i % 2 ? 1 : -1;
    for (let s = 0; s < nS; s++) {
      const gS = cut ? Math.max(0.05, gI - 0.3 - s * 0.06) : gI - s * 0.35, Ls = (cut ? 3 : 1) + gS * 32 * v; if (gS < 0.07 || Ls < 2) continue;
      const side = s % 2 ? -s0 : s0, lean = side * (0.12 + R(17 + s) * 0.15), hy0 = cut ? 0 : 2.6;
      if (cut && s === 0) { g.strokeStyle = LB_BROWN; g.lineWidth = 0.5; g.beginPath(); g.moveTo(cx - 0.6, by - 3); g.lineTo(cx + 0.6, by - 3); g.moveTo(cx, by); g.lineTo(cx, by - 3); g.stroke(); }
      const pts = lbStem(cx + (cut ? side * 0.5 : 0), by - (cut ? 1.5 : 0), Ls, u => lean + side * 1.15 * lbSm(u / 0.75) * Math.min(1, Ls / 25) - side * 1.3 * Math.max(0, u - 0.72) + (nut * 0.6 + nut2 * 0.2) * u * u * u + brz * u + wilt * side * 0.6 * u, 14);
      for (const q of pts) if (q[1] > by - 1) q[1] = by - 1 + (q[1] - by + 1) * 0.15; // 槽の縁で這う
      g.globalAlpha = al; g.strokeStyle = Cg; g.lineWidth = 0.32; for (const off of [-0.38, 0.38]) lbLine(g, pts.map(q => [q[0] + Math.cos(q[2]) * off, q[1] + Math.sin(q[2]) * off])); // 中空の茎は2本の線で
      const nN = Math.max(1, Math.floor(Ls / 4.3));
      for (let m = 0; m < nN; m++) { const sA = (m + 0.7) * 4.3, u = sA / Ls; if (u > 0.97) break; const q = lbAt(pts, u), young = Ls - sA < 6, oldN = m === 0 && nN > 3, d = (m + i + s) % 2 ? 1 : -1;
        g.strokeStyle = Cg; g.lineWidth = 0.3; g.beginPath(); g.moveTo(q[0] - 0.5, q[1]); g.lineTo(q[0] + 0.5, q[1]); g.stroke(); // 節
        const e = lbSm((Ls - sA) / 7), Ll = (2.5 + 6.5 * Math.min(1, gS * 1.4)) * v * e * turg, C = oldN ? Cold : young ? Cnew : Cmid, o = oldN ? oOld : young ? oNew : oMid;
        LF(q[0], q[1], q[2] + d * (1.0 - 0.4 * fold) + wilt * d * 0.4, Ll, Ll * 0.42, C, o, { shape: 'arrow', lobes: gS > 0.2 ? 1 : 0.4, pet: 0.3, seed: pid + m * 5 + s * 17, arch: 0.12, simple: Ll < 3.5 });
        if (q[1] > by - 2.5 && st.root < 0.6) { g.strokeStyle = 'rgba(225,220,200,.6)'; g.lineWidth = 0.25; g.beginPath(); for (let r = -1; r <= 1; r++) { g.moveTo(q[0], q[1] + 0.3); g.lineTo(q[0] + r * 0.8, q[1] + 1.6 + Math.abs(r) * 0.3); } g.stroke(); } // 節から出る根
        if (young) unders.push([q[0], q[1] + 0.3]); if (oldN) lows.push([q[0] + d * 2, q[1]]); }
      tips.push(pts[pts.length - 1]); }
  } else if (sp === 'cress') {
    // クレソン（オランダガラシ）：アブラナ科。子葉は小さな腎形で先が少しくぼむ。初めの本葉は丸い単葉、次に3小葉、やがて
    // 丸い小葉が3〜9枚の羽状複葉（先の小葉がいちばん大きい）。中空の茎は這ってから立ち上がり、節から白い根をたらす。
    // 暑さで黄ばみ、長日で茎の先に白い十字の小花。夜は小葉が少し立つ
    cots(1.1 * lbSm((gI - 0.03) / 0.04), 'round', 1.1 + 0.6 * lbSm((gI - 0.03) / 0.06), 1.3 + 0.7 * lbSm((gI - 0.03) / 0.06), 1.0, 0.22, 0.36, { pet: 0.3, notch: 0.18 });
    const nS = gI < 0.15 ? 1 : 2 + (R(16) > 0.4 ? 1 : 0) + (cut ? 1 : 0), flower = Math.max(st.over > 0.4 ? st.over : 0, p.bolted ? 1 : 0);
    const bags = new Map(), bag = C => bags.get(C) || (bags.set(C, []), bags.get(C)); // 小葉は色ごとにまとめて1本のパスに
    for (let s = 0; s < nS; s++) {
      const gS = cut ? Math.max(0.06, gI - 0.25 + s * 0.03) : gI - s * 0.05, Ls = (cut ? 2 : 0.8) + gS * 22 * v; if (gS < 0.06) continue;
      const side = (s + i) % 2 ? 1 : -1, lean = side * (0.15 + R(17 + s) * 0.45) * Math.min(1, gS * 3);
      const pts = lbStem(cx + side * s * 0.4, by, Ls, u => lean * (1 - 0.9 * u) + (nut * 0.35 + nut2 * 0.15) * u * u + brz * u + wilt * side * 0.8 * u * u, 6);
      g.globalAlpha = al * 0.9; g.strokeStyle = Cg; g.lineWidth = 0.32; lbLine(g, pts);
      const nN = Math.max(1, Math.floor(Ls / 2.6));
      for (let m = 0; m < nN; m++) { const sA = (m + 0.6) * 2.6, u = Math.min(0.96, sA / Ls), q = lbAt(pts, u), age = (Ls - sA) / 8, e = lbSm(age * 3 + 0.6), d = (m + s) % 2 ? 1 : -1;
        const mat = Math.min(1, gS * 1.6) * lbC01(age * 1.6 + 0.1), nl = mat < 0.25 ? 0 : mat < 0.55 ? 1 : mat < 0.8 ? 2 : 3, rl = (0.9 + 3.6 * mat) * e * v, ra = q[2] + d * (0.75 - 0.3 * fold) + wilt * d * 0.5;
        const ex = q[0] + Math.sin(ra) * rl, ey = q[1] - Math.cos(ra) * rl + wilt * rl * 0.5, oldN = m === 0 && nN > 3, burnt = st.tip > 0.1 && age < 0.5 && l2H(m + s * 7 + i * 5) < st.tip * 0.8;
        const C = burnt ? LB_BROWN : oldN ? Cold : age < 0.25 ? Cnew : Cmid;
        g.strokeStyle = Cg; g.lineWidth = 0.22; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(ex, ey); g.stroke();
        const rt = (0.4 + 0.55 * mat) * e * turg; bag(C).push([ex, ey, rt * (0.92 - fold * 0.2), rt * 1.05, ra]);
        for (let k = 1; k <= nl; k++) { const f = 1 - k / (nl + 0.8), lx = q[0] + (ex - q[0]) * f, ly = q[1] + (ey - q[1]) * f; for (const sg of [-1, 1]) { const la = ra + sg * (1.25 - fold * 0.4), rr = rt * (0.62 - 0.08 * k); bag(C).push([lx + Math.sin(la) * rr * 1.1, ly - Math.cos(la) * rr * 1.1, rr * (0.75 - fold * 0.2), rr, la]); } }
        if (q[1] > by - 3 && st.root < 0.6 && m < 2) { g.strokeStyle = 'rgba(225,220,200,.55)'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] - d * 0.4, Math.min(by + 1.5, q[1] + 2)); g.stroke(); } // 節の根
        if (age < 0.3) unders.push([ex, ey + 0.4]); if (oldN) lows.push([ex, ey]); }
      const tp = pts[pts.length - 1]; tips.push(tp); for (const d of [-1, 1]) bag(Cnew).push([tp[0] + d * 0.45, tp[1] + 0.2, 0.32, 0.5, tp[2] + d * (0.5 - fold * 0.3)]); // 先の若い葉
      if (flower > 0.2) { g.fillStyle = '#f2f0ea'; g.beginPath(); for (let k = 0; k < Math.round(flower * 5); k++) { const fx = tp[0] + (l2H(k + s * 9 + i) - 0.5) * 2.4, fy = tp[1] - 0.6 - l2H(k * 3 + s) * 1.6; lbDot(g, fx - 0.3, fy, 0.22); lbDot(g, fx + 0.3, fy, 0.22); lbDot(g, fx, fy - 0.3, 0.22); lbDot(g, fx, fy + 0.3, 0.22); } g.fill(); } }
    for (const [C, a] of bags) { g.beginPath(); for (const q of a) lbOv(g, q[0], q[1], q[2], q[3], q[4]); if (LB.green && typeof C === 'string' && C[0] === '#') { /* 緑で塗る版（クレソンの小さな葉も。2026-12-16 線画のままだった） */ g.globalAlpha = al; g.fillStyle = '#0b1215'; g.fill(); g.globalAlpha = al * 0.92; g.fillStyle = zenMix(C, '#1e3b24', 0.42); g.fill(); g.globalAlpha = al; g.strokeStyle = zenMix(C, '#0b1215', 0.5); g.lineWidth = 0.3; g.stroke(); } else { g.globalAlpha = al * 0.6; g.fillStyle = '#0b1215'; g.fill(); g.globalAlpha = al; g.strokeStyle = C; g.lineWidth = 0.3; g.stroke(); } }
    g.globalAlpha = 1;
  } else if (sp === 'tomato') {
    // 中玉トマト：子葉は細長い披針形で毛がある。本葉は互生（2/5の螺旋）の羽状複葉：初めは小葉3〜5枚、のちに鋸歯のある小葉5〜9枚の間に
    // 小さな小葉がはさまる。葉は持ち上がってから弓なりに垂れ、夜は持ち上がる（葉の角度に日周のリズム）。茎は毛深く、吊り紐に誘引。
    // 7〜9枚目の上に最初の花房、以後3葉ごと。花は黄色い星形で花弁が反り返る。実は緑→橙→赤。脇芽が葉の付け根から出る。
    // 尻腐れは実の尻が黒く、カリ不足は古い葉のふちが焼け、寒さは葉裏が紫
    const ce = lbSm((gI - 0.03) / 0.04);
    cots(3.6 * ce, 'lance', 1.8 + 2.4 * lbSm((gI - 0.03) / 0.08), 0.85, 0.95, 0.36, 0.55, { hypC: zenMix(Cg, '#a07ab0', 0.25) });
    const kMax = Math.floor((gI - 0.07) / 0.055), il = 3.25 * v, hyp = 3.6 * ce;
    g.strokeStyle = 'rgba(200,190,160,.35)'; g.lineWidth = 0.25; lbLine(g, [[cx + 1, 9], [cx + 1, by]]); // 吊り紐
    if (kMax < 0) { tips.push([cx, by - hyp]); }
    else {
      const arc = [hyp]; for (let k = 0; k <= kMax + 1; k++) arc.push(arc[k] + il * (0.35 + 0.65 * Math.min(1, k / 6)) * lbSm((gI - (0.07 + k * 0.055)) / 0.2 + 0.25));
      const h = Math.min(by - 12, arc[arc.length - 1] + 1), pts = lbStem(cx, by, h, u => (nut * 0.12 + nut2 * 0.04) * u * u * u + Math.sin(u * 9 + ph) * 0.04 + brz * u, 16);
      g.globalAlpha = al; g.strokeStyle = Cg; g.lineWidth = 0.65; lbLine(g, pts); g.globalAlpha = al * 0.4; g.lineWidth = 0.18; g.beginPath(); // 茎の毛
      for (let k = 0; k < h / 1.3; k++) { const q = lbAt(pts, k * 1.3 / h), d = k % 2 ? 1 : -1; g.moveTo(q[0] + d * 0.3, q[1]); g.lineTo(q[0] + d * 0.75, q[1] - 0.35); } g.stroke(); g.globalAlpha = 1;
      const fr = (p.fruits || []).slice().sort((A, B) => B - A), ripe = p.ripe || 0, overR = (p.ripeAge || 0) > 24 * 5, fruits = [];
      const trusses = []; for (let k = 7; k <= kMax; k += 3) if (arc[k + 1] < h) trusses.push(k);
      // 房ごとに分ける：熟した実がいちばん下の房、その上に古い房から順に（同じ房の実は育ち具合が同じ）。2026-12-14 前は房に1個ずつ配っていて、赤と青が混ざった
      const grp = []; if (ripe) grp.push(Array(Math.min(ripe, TRUSS_N + 2)).fill(1.1));
      for (const f of fr) { const G = grp[grp.length - 1]; if (G && G[0] <= 1 && Math.abs(G[0] - f) < 0.02 && G.length < TRUSS_N + 2) G.push(f); else grp.push([f]); }
      if (!(gI >= 0.3 || fr.length || ripe)) grp.length = 0;
      const bagF = [];
      for (let k = Math.max(0, kMax - 12); k <= kMax + 1; k++) { const gk = 0.07 + k * 0.055, e = lbSm((gI - gk) / 0.22); if (e <= 0.02 || arc[k + 1] > h + 0.5) continue;
        const q = lbAt(pts, arc[k + 1] / h), rank = kMax - k, s = Math.sin(k * 2.513 + R(11) * 6.283), d = Math.sign(s) || 1, sen = lbC01((rank - 9) / 2.5);
        const C = sen > 0.3 ? Csen : rank > 7 ? Cold : rank <= 2 ? Cnew : Cmid, o = rank > 7 ? oOld : rank <= 2 ? oNew : oMid;
        const Rk = (3 + 11 * Math.min(1, k / 5)) * e * v * (0.6 + 0.4 * Math.abs(s)) * turg, ang = q[2] + d * (0.55 + 0.55 * lbSm((gI - gk) / 0.3) - 0.35 * fold + wilt * 0.5 + sen * 0.4);
        const ex = q[0] + Math.sin(ang) * Rk, ey = q[1] - Math.cos(ang) * Rk + (0.25 + wilt * 0.6 + sen * 0.4) * Rk * 0.6, mx = q[0] + Math.sin(ang) * Rk * 0.55, my = q[1] - Math.cos(ang) * Rk * 0.55 - Rk * 0.08;
        g.globalAlpha = al; g.strokeStyle = Cg; g.lineWidth = 0.35; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
        const np = k < 1 ? 1 : k < 3 ? 2 : 3, lf = (1.1 + 2.5 * Math.min(1, k / 4)) * e * turg, ra = Math.atan2(ex - mx, -(ey - my)), ex2 = { shape: 'ovate', pet: 0.12, edge: lf > 2 ? 'serr' : null, lw: 0.32, simple: true, vein: fev, seed: pid + k * 9 };
        for (let m = 1; m <= np; m++) { const u = m / (np + 0.7), px = (1 - u) * (1 - u) * q[0] + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * q[1] + 2 * u * (1 - u) * my + u * u * ey;
          for (const sg of [-1, 1]) LF(px, py, ra + sg * (1.2 - fold * 0.35) + wilt * d * 0.3, lf * (0.75 + 0.25 * u), lf * 0.55, C, o, Object.assign({}, ex2, { seed: ex2.seed + m * 2 + sg }));
          if (k >= 3 && m < np) { const u2 = u + 0.5 / (np + 0.7), p2x = (1 - u2) * (1 - u2) * q[0] + 2 * u2 * (1 - u2) * mx + u2 * u2 * ex, p2y = (1 - u2) * (1 - u2) * q[1] + 2 * u2 * (1 - u2) * my + u2 * u2 * ey; bagF.push([p2x + Math.cos(ra) * 0.6 * d, p2y + Math.sin(ra) * 0.6, 0.3, 0.45, ra]); } } // 間の小さな小葉
        LF(ex, ey, ra + wilt * d * 0.3, lf * 1.15, lf * 0.62, C, o, ex2); // 先の小葉
        if (rank <= 2) unders.push([mx, my + 0.5]); if (rank > 7) lows.push([ex, ey]);
        if (k >= 4 && k % 3 === 1 && rank > 2 && R(30 + k) < 0.45 && st.over < 0.5) { const sa = q[2] + d * 0.5, sl = 2.5 * lbSm((gI - gk - 0.1) / 0.3); if (sl > 0.5) { g.strokeStyle = Cg; g.lineWidth = 0.3; const sx = q[0] + Math.sin(sa) * sl, sy = q[1] - Math.cos(sa) * sl; lbLine(g, [[q[0], q[1]], [sx, sy]]); LF(sx, sy, sa - 0.5, sl * 0.7, sl * 0.4, Cnew, oNew, { shape: 'ovate', simple: true }); LF(sx, sy, sa + 0.6, sl * 0.6, sl * 0.4, Cnew, oNew, { shape: 'ovate', simple: true }); } } } // 脇芽
      if (bagF.length) { g.beginPath(); for (const b of bagF) lbOv(g, b[0], b[1], b[2], b[3], b[4]); if (LB.green && typeof Cmid === 'string' && Cmid[0] === '#') { g.globalAlpha = al * 0.92; g.fillStyle = zenMix(Cmid, '#1e3b24', 0.42); g.fill(); g.strokeStyle = zenMix(Cmid, '#0b1215', 0.5); } else g.strokeStyle = Cmid; g.lineWidth = 0.25; g.globalAlpha = al * 0.8; g.stroke(); g.globalAlpha = 1; } // 緑で塗る版は間の小葉も塗る（2026-12-16）
      // 花房：花は葉の反対側へ。下の房ほど早く、実は下の房から大きく色づく
      trusses.forEach((k, ti) => { const q = lbAt(pts, (arc[k + 1] + 1.2) / h), d = Math.sin(k * 2.513 + R(11) * 6.283) > 0 ? -1 : 1, tx = q[0] + d * 3.5, ty = q[1] + 1.2, open = lbSm((gI - (0.07 + k * 0.055) - 0.05) / 0.15);
        g.strokeStyle = Cg; g.lineWidth = 0.3; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] + d * 2, q[1] - 1, tx, ty); g.stroke();
        const mine = grp[ti] || [];
        if (!mine.length) { if (open < 0.05) return; g.strokeStyle = '#f0d24a'; g.lineWidth = 0.28; g.beginPath(); const nfl = 2 + (k % 3); // 花：黄色い星、花弁は反り返る
          for (let m = 0; m < nfl; m++) { const fx = tx + d * m * 1.4, fy = ty + 0.6 + (m % 2) * 0.8; g.moveTo(fx, fy - 0.4); g.lineTo(fx, fy); for (let r = 0; r < 5; r++) { const a = r / 5 * 6.283 + 1.57, rr = 0.75 * open; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr * 0.6 - rr * 0.35); } } g.stroke(); return; }
        mine.forEach((f, m) => { const r = f > 1 ? 1.5 : 0.5 + Math.min(1, f) * 1.0, fx = tx + d * (m * 1.8 - 0.4), fy = ty + m * 0.9 + (m % 2) * 1.8 + r; /* 房の軸に沿って垂れ下がる */
          const col = f > 1 ? (overR ? '#a8443a' : '#ec5d4c') : f > 0.8 ? '#e8a656' : '#9ccc72';
          if (LB.green) { /* 緑で塗る版：実も色で塗る（線画のままだった 2026-12-12） */ g.fillStyle = col; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.fill();
            g.strokeStyle = zenMix(col, '#000000', 0.45); g.lineWidth = 0.3; g.stroke();
            g.globalAlpha = 0.7; g.strokeStyle = '#fff6e8'; g.lineWidth = 0.3; g.beginPath(); g.arc(fx, fy, r * 0.6, -2.4, -1.6); g.stroke(); g.globalAlpha = 1; } else {
          g.globalAlpha = 0.6; g.fillStyle = '#0b1215'; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = col; g.lineWidth = f > 1 ? 0.55 : 0.42; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.stroke();
          g.globalAlpha = 0.5; g.lineWidth = 0.25; g.beginPath(); g.arc(fx, fy, r * 0.6, -2.4, -1.6); g.stroke(); g.globalAlpha = 1; } // 照り
          g.strokeStyle = Cg; g.lineWidth = 0.3; g.beginPath(); for (let r2 = 0; r2 < 5; r2++) { const a = r2 / 5 * 6.283 - 1.57; g.moveTo(fx, fy - r); g.lineTo(fx + Math.cos(a) * 0.7, fy - r + Math.sin(a) * 0.35 + 0.2); } g.stroke(); // がく
          if (st.ber > 0.1 && r >= 1 && l2H(m + k * 7) < st.ber) { g.strokeStyle = '#1e140a'; g.lineWidth = 0.7; g.beginPath(); g.arc(fx, fy, r * 0.75, 0.5, 2.6); g.stroke(); } // 尻腐れ：実の尻が黒い
          if (overR && f > 1 && (m + k) % 2 === 0) { g.strokeStyle = '#f0d49a'; g.lineWidth = 0.25; lbLine(g, [[fx - 0.2, fy - r * 0.6], [fx + 0.3, fy], [fx, fy + r * 0.5]]); } }); }); // 熟れすぎ：割れ
      tips.push(pts[pts.length - 1]); }
  }
  lbAphids(g, tips, unders, lows, st, pid + i * 7);
  g.globalAlpha = 1;
}
// ---- 静かな背景：部屋・LEDの棒・槽の線・粒（乾いた色）。大きさ・型・昼の明るさが変わったときだけ描き直す ----
function lbBallsList() {
  if (LB.balls) return LB.balls; const a = [];
  for (let r = 0; r < 9; r++) for (let k = 0; k < 53; k++) { const x = 11 + (r % 2) * 1.6 + k * 3.3 + (l2H(r * 97 + k) - 0.5) * 0.8, y = 67.4 + r * 2.85 + (l2H(r * 31 + k * 7) - 0.5) * 0.6, rr = 1.2 + l2H(r * 13 + k * 5) * 0.4;
    if (x + rr < 182 && x - rr > 10 && y + rr < 92) a.push([x, y, rr]); }
  return (LB.balls = a);
}
function lbBallsDraw(b, col, al) { b.strokeStyle = col; b.globalAlpha = al; b.lineWidth = 0.32; b.beginPath(); for (const [x, y, r] of lbBallsList()) { b.moveTo(x + r, y); b.arc(x, y, r, 0, 7); } b.stroke(); b.globalAlpha = 1; }
function lbLayer(key, prop, sc, draw) {
  const c = LB.cv; if (LB[prop + 'k'] === key && LB[prop]) return LB[prop];
  const B = LB[prop] || (LB[prop] = document.createElement('canvas')); if (B.width !== c.width || B.height !== c.height) { B.width = c.width; B.height = c.height; }
  const b = B.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, B.width, B.height); b.setTransform(sc, 0, 0, sc, 0, 0); b.lineCap = 'round'; b.lineJoin = 'round'; draw(b); LB[prop + 'k'] = key; return B;
}
function lbBg(b, type, sun, fix) {
  b.fillStyle = lnLin(b, 0, 0, 0, 100, [[0, zenMix('#0e161a', '#2a3c42', sun * 0.75)], [1, zenMix('#0a1013', '#1c282c', sun * 0.6)]]); b.fillRect(0, 0, 192, 108);
  if (sun > 0.05) { b.fillStyle = lnRad(b, 96, -20, 130, [[0, `rgba(220,235,235,${(0.08 * sun).toFixed(3)})`], [1, 'rgba(220,235,235,0)']]); b.fillRect(0, 0, 192, 100); }
  b.strokeStyle = `rgba(200,215,220,${(0.05 + sun * 0.05).toFixed(3)})`; b.lineWidth = 0.3; b.beginPath(); // ハウスの屋根の骨と、奥の棚の線
  for (const x of [20, 68, 116, 164]) { b.moveTo(x, 0); b.lineTo(x, 26); } b.moveTo(0, 26); b.lineTo(192, 26); b.stroke();
  b.fillStyle = '#121012'; b.fillRect(0, 100, 192, 8); b.strokeStyle = 'rgba(200,190,180,.16)'; b.lineWidth = 0.4; lbLine(b, [[0, 100], [192, 100]]); // 床
  b.strokeStyle = 'rgba(150,165,175,.4)'; b.lineWidth = 0.5; b.beginPath(); for (const lx of [16, 96, 176]) { b.moveTo(lx, type === 'nft' ? 80 : 94); b.lineTo(lx, 100); } b.stroke(); // 架台の脚
  if (fix) { b.strokeStyle = 'rgba(170,180,188,.45)'; b.lineWidth = 0.4; b.beginPath(); b.moveTo(40, 0); b.lineTo(40, 3.5); b.moveTo(152, 0); b.lineTo(152, 3.5); b.stroke(); b.fillStyle = '#15191c'; b.fillRect(22, 3.5, 148, 2); b.strokeStyle = 'rgba(170,180,188,.5)'; b.strokeRect(22, 3.5, 148, 2); } // 育成LEDの棒
  const wall = 'rgba(178,192,198,.62)';
  if (type === 'media') {
    b.fillStyle = '#090d0f'; b.fillRect(8, 63, 176, 31); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(8, 63, 176, 31); lbLine(b, [[6, 62.2], [186, 62.2]]); // 黒い槽と縁
    lbBallsDraw(b, '#c08a62', 0.3);
    b.strokeStyle = 'rgba(178,192,198,.55)'; b.lineWidth = 0.4; b.strokeRect(167.5, 66, 6, 26); lbLine(b, [[170.5, 92], [170.5, 100]]); // ベルサイフォン（右）
    lbLine(b, [[0, 48], [16.5, 48], [16.5, 55]]); lbLine(b, [[0, 50], [14.5, 50], [14.5, 55]]); // 注ぎ口（左）
  } else if (type === 'nft') {
    b.strokeStyle = 'rgba(178,192,198,.28)'; b.lineWidth = 0.45; b.strokeRect(6, 56, 180, 8); // 奥の管
    b.fillStyle = '#090d0f'; b.fillRect(6, 70, 180, 10); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(6, 70, 180, 10); // 手前の管の断面
    b.lineWidth = 0.4; lbLine(b, [[186, 74], [189, 74], [189, 100]]);
  } else {
    b.fillStyle = '#090d0f'; b.fillRect(8, 63, 176, 31); b.strokeStyle = wall; b.lineWidth = 0.55; b.strokeRect(8, 63, 176, 31); lbLine(b, [[6, 62.2], [186, 62.2]]);
    b.strokeStyle = 'rgba(150,165,175,.5)'; b.lineWidth = 0.4; b.beginPath(); for (let k = 0; k < 4; k++) b.rect(30 + k * 44, 91.5, 5, 1.2); b.stroke(); // エアストーン
  }
}
// ---- 株と根の層。状態が変わったときだけ描き直す ----
function lbPlantsLayer(b, p, bi, st, type, lit, sol, gV, cut) {
  const by = type === 'dwc' ? 63.4 : type === 'nft' ? 69.6 : 66;
  const n = ({ lettuce: 7, basil: 8, chard: 5, cress: 11, tomato: 3, kangkong: 6 })[p.sp] || 6, gr = Math.max(0.05, Math.min(1.3, gV)), pid = lbPid(p);
  let rc = type === 'dwc' ? '#eee8d6' : '#d8d0b4'; if (st.root > 0.05) rc = zenMix(rc, '#8a5e30', st.root); if (sol > 0.1) rc = zenMix(rc, '#7a603a', sol * 0.6);
  const ry0 = by + 1, ry1 = type === 'nft' ? 79 : type === 'dwc' ? 92 : 91;
  for (let i = 0; i < n; i++) {
    const cx = 16 + (i + 0.5) * (160 / n) + (l2H(i + bi * 17 + pid * 0.37) - 0.5) * (type === 'media' ? 3 : 1.2);
    // 根：育ちに応じて長く。白＝健康、乾くと茶色く縮む、泥をかぶると茶色。培地の中は粒の陰で途切れて見える
    if (p.sp !== 'cress') { const rl = (ry1 - ry0) * Math.min(1, 0.08 + gr * 0.92) * (1 - st.root * 0.4) * (0.85 + l2H(pid + i * 3) * 0.3);
      b.strokeStyle = rc; b.lineWidth = type === 'dwc' ? 0.3 : 0.36; b.globalAlpha = type === 'media' ? 0.8 : 0.75; if (type === 'media') b.setLineDash([2.2, 0.8]);
      const ns = Math.max(1, Math.min(type === 'dwc' ? 7 : 4, Math.round(gr * (type === 'dwc' ? 14 : 9))));
      for (let r = 0; r < ns; r++) { const off = (r - (ns - 1) / 2) * (type === 'dwc' ? 0.9 : 1.2), len = rl * (1 - Math.abs(off) * 0.08) * (0.85 + l2H(i * 7 + r) * 0.3), pts = [];
        for (let k = 0; k <= 10; k++) { const u = k / 10, y = ry0 + len * u; let x = cx + off * (1 + u * 1.5) + Math.sin(u * 6 + r * 2 + i) * 0.6; if (y > ry1 - 0.6) { pts.push([x, ry1 - 0.6]); break; } /* どの槽でも底で止める（2026-12-13 トマトの根が槽の底から出ていた） */ pts.push([x, y]); }
        lbLine(b, pts);
        if (type !== 'nft' && len > 8 && ns > 2) { const q = pts[5]; b.beginPath(); b.moveTo(q[0], q[1]); b.lineTo(q[0] + (r % 2 ? 1.6 : -1.6), q[1] + 2.4); b.stroke(); } } // ひげ根
      b.setLineDash([]);
      if (type === 'nft' && rl > ry1 - ry0 - 1) { b.lineWidth = 0.4; lbLine(b, [[cx - 4, ry1 - 0.5], [cx + 4, ry1 - 0.6]]); } // 管の底を這う根のマット
      b.globalAlpha = 1;
      if (type !== 'media') { b.strokeStyle = 'rgba(170,180,186,.55)'; b.lineWidth = 0.35; b.beginPath(); b.moveTo(cx - 2.4, by - 0.6); b.lineTo(cx + 2.4, by - 0.6); b.lineTo(cx + 1.6, by + 2); b.lineTo(cx - 1.6, by + 2); b.closePath(); b.stroke(); } } // 網カップ
    lbPlant(b, p, cx, by, i, bi, st, lit, gV, cut);
  }
  if (type === 'dwc') { b.strokeStyle = 'rgba(220,226,228,.6)'; b.lineWidth = 0.45; b.strokeRect(10, 62.4, 172, 2.6); } // いかだ
}

// ---- 1コマ ----
function lbDraw(time) {
  const c = LB.cv, G = LB.g, t = time / 1000; LB.lt = t; lbClock(time);
  const sc = c.width / LB.W, bi = lbBi(), NB = Math.max(1, S.slots || 1), p = S.plants[bi], type = S.bedType || 'media';
  const run = pumpRunning(S), air = airRunning(S), lit = bedLedOn(S, bi), fix = !!(S.bedLed && S.bedLed[bi]), sol = bedpxSol();
  const sun = Math.min(1, (typeof sunPPFD === 'function' ? sunPPFD(S) : 0) / 700);
  G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, c.width, c.height);
  G.drawImage(lbLayer([type, fix ? 1 : 0, Math.round(sun * 10), c.width].join('|'), 'bg', sc, b => lbBg(b, type, Math.round(sun * 10) / 10, fix)), 0, 0);
  G.setTransform(sc, 0, 0, sc, 0, 0); G.lineCap = 'round'; G.lineJoin = 'round';
  // 育成LED：点いていれば棒が光り、下へ淡い赤紫の光の筋
  if (fix) {
    if (lit) { G.fillStyle = lnLin(G, 0, 5.5, 0, 66, [[0, 'rgba(255,110,230,.13)'], [1, 'rgba(255,110,230,0)']]); G.beginPath(); G.moveTo(22, 5.5); G.lineTo(170, 5.5); G.lineTo(180, 66); G.lineTo(12, 66); G.closePath(); G.fill();
      G.strokeStyle = 'rgba(255,150,236,.9)'; G.lineWidth = 0.6; lbLine(G, [[23, 5.5], [169, 5.5]]);
      G.strokeStyle = 'rgba(255,140,230,.06)'; G.lineWidth = 0.5; G.beginPath(); for (let k = 0; k < 9; k++) { const x = 28 + k * 17; G.moveTo(x, 6); G.lineTo(x + (x - 96) * 0.12, 62); } G.stroke(); }
    else { G.strokeStyle = 'rgba(120,128,136,.5)'; G.lineWidth = 0.3; lbLine(G, [[23, 5.5], [169, 5.5]]); }
  }
  // ---- 槽の水 ----
  if (type === 'media') {
    // ベルサイフォン：ポンプが動くと水が満ちては一気に引く。止まると引いたまま。目詰まりすると引ききらない
    // 18秒で1回：8割の時間でゆっくり満ちる（サイフォンは流れない）→ 縁まで来たら2割の時間で一気に引く（中を水がどっと落ちる）
    const ph = (t / 18) % 1, raw = ph < 0.82 ? ph / 0.82 : Math.pow(1 - (ph - 0.82) / 0.18, 1.6), lvl = run ? Math.max(raw, sol * 0.7) : 0, wy = 91 - lvl * 22, gush = run && ph >= 0.82 && raw > sol * 0.7;
    if (wy < 91.5) {
      G.save(); G.beginPath(); G.rect(9, wy, 174, 93 - wy); G.clip(); G.fillStyle = sol > 0.05 ? `rgba(70,50,22,${(0.18 + sol * 0.3).toFixed(2)})` : 'rgba(40,90,100,.16)'; G.fillRect(9, wy, 174, 93 - wy);
      G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(lbLayer(String(c.width), 'wet', sc, b => lbBallsDraw(b, '#8cc4cc', 0.34)), 0, 0); G.restore();
      G.strokeStyle = sol > 0.3 ? 'rgba(170,140,90,.8)' : 'rgba(160,215,222,.8)'; G.lineWidth = 0.45; G.beginPath(); for (let x = 9; x <= 183; x += 3) { const y = wy + Math.sin(t * 1.6 + x * 0.3) * 0.18; x === 9 ? G.moveTo(x, y) : G.lineTo(x, y); } G.stroke(); // 水面（目詰まりすると茶色い膜）
    }
    if (sol > 0.05) { G.fillStyle = 'rgba(30,20,10,.95)'; G.beginPath(); for (let k = 0, nm = Math.round(sol * 120); k < nm; k++) lbDot(G, 10.5 + l2H(k * 5 + 3 + bi * 77) * 171, 65 + Math.pow(l2H(k * 7 + 1 + bi * 77), 0.6) * 26, 0.45 + (k % 3) * 0.12); G.fill(); // 粒のすき間の泥（明るい縁取りで見せる）
      G.strokeStyle = 'rgba(150,110,60,.55)'; G.lineWidth = 0.22; G.stroke(); }
    if (gush) { // 引くあいだだけ、サイフォンの中から下の管へ水がどっと落ちる
      G.fillStyle = 'rgba(150,215,225,.28)'; G.fillRect(168.6, 66.5, 3.8, 25.5); // 筒の中が水で満ちる
      G.strokeStyle = 'rgba(160,215,222,.8)'; G.lineWidth = 0.45; G.beginPath(); // 落ちる水：水面と同じ細い線で、ゆらぐ2本の筋
      for (const o of [-0.7, 0.7]) for (let y = 67; y <= 100; y += 1) { const x = 170.5 + o * (y > 92 ? 0.7 : 1) + Math.sin(t * 9 + y * 0.8 + o * 3) * 0.18; y === 67 ? G.moveTo(x, y) : G.lineTo(x, y); }
      G.stroke();
    }
    if (run) { G.strokeStyle = 'rgba(170,225,232,.75)'; G.lineWidth = 0.45; G.beginPath(); for (let y = 55.5; y <= 62; y += 0.5) { const x = 15.5 + Math.sin(t * 9 + y * 0.8) * 0.15; y === 55.5 ? G.moveTo(x, y) : G.lineTo(x, y); } G.stroke(); } // 注ぎ口から落ちる水
    else { G.fillStyle = 'rgba(130,150,155,.7)'; G.beginPath(); lbDot(G, 15.5, 56.3, 0.35); G.fill(); }
  } else if (type === 'nft') {
    // 管の底を薄く水が流れる。止まると底が乾いて白い跡
    if (run) { G.strokeStyle = sol > 0.3 ? 'rgba(170,140,90,.7)' : 'rgba(150,210,220,.65)'; G.lineWidth = 0.4; lbLine(G, [[7, 78.6], [185, 78.6]]);
      G.strokeStyle = 'rgba(200,240,245,.6)'; G.lineWidth = 0.35; G.beginPath(); for (let k = 0; k < 14; k++) { const x = 7 + ((t * 11 + k * 12.7) % 176); G.moveTo(x, 79.1); G.lineTo(x + 2, 79.1); } G.stroke();
      G.beginPath(); for (let k = 0; k < 3; k++) { const y = 76 + ((t * 9 + k * 8) % 22); G.moveTo(189, y); G.lineTo(189, y + 1.4); } G.stroke(); }
    else { G.strokeStyle = 'rgba(200,205,200,.45)'; G.lineWidth = 0.3; G.setLineDash([1.2, 2]); lbLine(G, [[8, 79.2], [184, 79.2]]); G.setLineDash([]); }
    if (sol > 0.05) { G.fillStyle = 'rgba(150,110,60,.8)'; G.beginPath(); for (let k = 0, nm = Math.round(sol * 50); k < nm; k++) lbDot(G, 8 + l2H(k * 3 + bi * 41) * 176, 78.8 + (k % 2) * 0.4, 0.35); G.fill(); }
  } else {
    // DWC：水がいかだの下まで。底のエアストーンから泡（止まると泡が消える）。目詰まりで濁る
    G.fillStyle = sol > 0.05 ? `rgba(70,50,22,${(0.15 + sol * 0.3).toFixed(2)})` : 'rgba(40,90,100,.16)'; G.fillRect(9, 65.2, 174, 28.3);
    G.strokeStyle = 'rgba(160,215,222,.25)'; G.lineWidth = 0.25; G.beginPath(); for (let y = 70; y < 93; y += 5) { G.moveTo(10, y); G.lineTo(182, y); } G.stroke();
    if (air) { G.strokeStyle = 'rgba(200,238,244,.6)'; G.lineWidth = 0.25; G.beginPath(); for (let k = 0; k < 26; k++) { const ph = (l2H(k + 40) + t * 0.35) % 1, y = 91 - ph * 25, x = 32 + (k % 4) * 44 + (l2H(k + 70) - 0.5) * 5 + Math.sin(t * 3 + k) * 0.5, r = 0.3 + ph * 0.35; G.moveTo(x + r, y); G.arc(x, y, r, 0, 7); } G.stroke(); }
    if (sol > 0.1) { G.fillStyle = 'rgba(150,110,60,.7)'; G.beginPath(); for (let k = 0; k < Math.round(sol * 50); k++) lbDot(G, 10 + l2H(k * 3 + bi) * 172, 67 + l2H(k * 11 + bi) * 25, 0.3); G.fill(); }
  }
  // ---- 株と根 ----
  if (p) {
    const st = lbShabby(bedpxState(p), p), q = v => Math.round(v * 20), P = PLANT[p.sp], gV = lbGVis(p, bi), cut = !!P.regrow && p.age > P.days * 0.9 && p.g < 0.95;
    // 動きの鍵：ゲームの1分ごと（実時間では1分半に1回、早送りでは毎コマ）と、明るさの慣らし、風があれば実時間0.1秒ごと
    const base = [LB.green ? 'G' : 'L', c.width, type, bi, p.sp, cut ? 1 : 0, lbPid(p), lit ? 1 : 0, q(sol), p.bolted ? 1 : 0, p.ripe || 0, (p.ripeAge || 0) > 24 * 5 ? 1 : 0, Math.round((p.fruits || []).reduce((a, v) => a + v, 0) * 2), (p.fruits || []).length,
      ...Object.keys(st).map(k => typeof st[k] === 'number' ? q(st[k]) : st[k] ? 1 : 0)].join(',');
    // 動きの鍵：ゲームの1.5分ごと（実時間なら1分半に1回）・明るさの慣らし・育ち・風（実時間0.1秒ごと）。動きだけの描き直しは0.1秒に1回まで
    let sig = base + '|' + [Math.round(LB.tg * 40), Math.round(LB.lite * 60), Math.round(LB.amp * 10), LB.breeze ? Math.floor(time / 100) : 0, Math.round(gV * 1000)].join(':');
    if (LB.plk && sig !== LB.plk && LB.plBase === base && time - LB.plT < 95 && time >= LB.plT) sig = LB.plk; else if (sig !== LB.plk) { LB.plBase = base; LB.plT = time; }
    G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(lbLayer(sig, 'pl', sc, b => lbPlantsLayer(b, p, bi, st, type, lit, sol, gV, cut)), 0, 0); G.restore();
    if (PLANT[p.sp].type === 'fruit' && (p.ripeAge || 0) > 24 * 6 && p.ripe > 0) { G.strokeStyle = '#a8443a'; G.lineWidth = 0.45; G.beginPath(); for (let k = 0; k < 3; k++) { const fx = 30 + k * 52 + l2H(k + bi) * 10, y = (type === 'nft' ? 69 : 61.4); G.moveTo(fx + 1.2, y); G.arc(fx, y, 1.2, 0, 7); } G.stroke(); } // 落ちて腐りかけた実
  }
  // 夜は暗く、停電はさらに暗い（LEDが点いていれば明るい）
  const lite = Math.min(1, sunPPFD(S) / 900 + (lit ? 0.6 : 0) + 0.12), night = Math.max(0, 0.75 - lite) / 0.75;
  if (night > 0.02) { G.fillStyle = `rgba(3,6,9,${(0.68 * night).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  if (S.outage) { G.fillStyle = 'rgba(3,5,10,.4)'; G.fillRect(0, 0, 192, 108); }
  if (!LB.vig) LB.vig = [lnLin(G, 0, 0, 0, 9, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 108, 0, 99, [[0, 'rgba(4,8,10,.5)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 0, 0, 12, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']]), lnLin(G, 192, 0, 180, 0, [[0, 'rgba(4,8,10,.42)'], [1, 'rgba(4,8,10,0)']])];
  G.fillStyle = LB.vig[0]; G.fillRect(0, 0, 192, 9); G.fillStyle = LB.vig[1]; G.fillRect(0, 99, 192, 9); G.fillStyle = LB.vig[2]; G.fillRect(0, 0, 12, 108); G.fillStyle = LB.vig[3]; G.fillRect(180, 0, 12, 108);
  // 小さな文字：台・時刻・株元の気温。右に停電かLED
  const h = hourOf(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  G.font = '500 3.4px ui-monospace,Menlo,monospace'; G.textBaseline = 'top'; G.fillStyle = 'rgba(205,220,224,.6)';
  G.fillText(`栽培槽 ${bi + 1}/${NB}  ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}  ${cropT(S).toFixed(1)}℃`, 6, 100.5);
  if (S.outage) { G.fillStyle = 'rgba(217,83,63,.85)'; G.fillText('停電', 176, 100.5); } else if (lit) { G.fillStyle = 'rgba(255,150,236,.7)'; G.fillText('LED', 175, 100.5); }
  const age = (time - LB.on0) / 1000; if (age < 0.35) { G.fillStyle = `rgba(8,12,14,${(1 - age / 0.35).toFixed(3)})`; G.fillRect(0, 0, 192, 108); }
  const nm = document.querySelector('#cd-vis .nm'); if (nm) { const P = p && PLANT[p.sp];
    nm.textContent = `栽培槽 ${bi + 1}/${NB}　${p ? `${P.short || P.name} ${p.n || 1}株 ${Math.round(Math.min(1, p.g) * 100)}%・品質${Math.round(p.q)}${p.q < URI_QOK ? (p.q < URI_QTOSS ? '（コンポストへ）' : '（加工用へ）') : ''}${p.bolted ? '・とう立ち' : ''}${p.ripe ? `・赤い実${p.ripe}` : ''}${(sy => sy.length ? '\n' + sy.join('・') : '')(bedSymptoms(p))}` : '空き'}${S.outage ? '・停電' : run ? '' : '・ポンプ停止'}${age < 6 ? (NB > 1 ? '　（左右で隣の槽・タップで全景へ）' : '　（タップで全景へ）') : ''}`; }
}
(function lbLoop(time) { requestAnimationFrame(lbLoop); if (!LB.cv || LB.cv.hidden || typeof S !== 'object' || !S || !isMain(S) || document.hidden) return; if (time - LB.last < 50) return; LB.last = time; lbDraw(time); })(0);
