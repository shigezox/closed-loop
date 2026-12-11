// ===== 見学・研修（2026-12-11）=====
// 評判が上がると、平日に申し込みが来る。ロボが「受けますか」と聞く（次回から受ける・しない、も選べる）。受けると2日後に来る。
//  社会科見学：小学生と先生。黄色い帽子でぞろぞろ来て、水槽とベッドをのぞいて帰る。見学料は1人300円。評判が少し動く
//  研修：就農を考えている大人5〜6人。見て回ったあと、パイプ椅子に座ってロボの説明を聞く。1人3万円。評判が大きく動く
// 来た日の様子（死んだ魚・濁り・弱った魚・空いたベッド・虫・停電）で、評判が上がるか下がるかが決まる。ロボは見たことだけ言う
LEDGER.in.tour = '見学・研修';
const TOUR_K = {
  kengaku: { name: '社会科見学', rep: 25, p: 0.035, n: [14, 26], fee: 300, h: 10, dur: 2, up: [3, 1], down: 4, kid: true },
  kenshu: { name: '研修', rep: 55, p: 0.025, n: [5, 6], fee: 30000, h: 13, dur: 3, up: [6, 2], down: 7 },
};
function tourOf(S2) { if (!S2.tour) S2.tour = { next: null, cur: null, n: { kengaku: 0, kenshu: 0 }, yen: 0 }; return S2.tour; }
function tourDay(S2) { return Math.floor(S2.t / 24); }
function tourAsk(S2) { // 9時：申し込みが来るか（平日だけ）
  const T = tourOf(S2), dow = tourDay(S2) % 7, R = rbOf(S2); if (T.next || T.cur || dow > 4) return;
  for (const k in TOUR_K) { const K = TOUR_K[k]; if (S2.rep < K.rep || Math.random() > K.p) continue;
    const n = K.n[0] + Math.floor(Math.random() * (K.n[1] - K.n[0] + 1));
    if ((R.autoTour || {})[k]) { tourBook(S2, k, n); addLog(S2, `ロボ：${K.name}（${n}人）の申し込みを受けました。あさって${K.h}時に来ます。`, 'info'); }
    else rbAsk(S2, k, { n }); return; }
}
function tourBook(S2, k, n) { const K = TOUR_K[k]; tourOf(S2).next = { k, n, t: (tourDay(S2) + 2) * 24 + K.h }; }
// 来た日の様子を見る
function tourLook(S2) {
  const alive = S2.fish.filter(f => !f.dead), dead = S2.fish.length - alive.length, hp = alive.length ? alive.reduce((a, f) => a + f.hp, 0) / alive.length : 0;
  const pl = S2.plants.filter(Boolean), fill = pl.length / Math.max(1, S2.slots), php = pl.length ? pl.reduce((a, p) => a + p.hp, 0) / pl.length : 0;
  const pest = pl.some(p => (p.pest || 0) > 0.3), yel = pl.filter(p => (p.yellow || 0) > 0.3).length;
  const good = [], bad = []; let s = 1;
  if (!alive.length) { s -= 0.6; bad.push('水槽に魚がいなかった'); } else if (hp > 85) good.push('魚がよく泳いでいた'); else if (hp < 60) { s -= 0.25; bad.push('魚がじっとしていて元気がなかった'); }
  if (dead) { s -= 0.4; bad.push(`死んだ魚が${dead}匹浮いていた`); }
  if ((S2.cloud || 0) > 0.4) { s -= 0.2; bad.push('水が濁っていて魚がよく見えなかった'); }
  if (S2.DO < 3 && alive.length) { s -= 0.2; bad.push('魚が水面で口をぱくぱくさせていた'); }
  if (fill < 0.5) { s -= 0.15; bad.push('ベッドの半分以上が空いていた'); } else if (php > 80 && !yel) good.push('野菜の葉がそろっていた');
  if (yel >= 2) { s -= 0.1; bad.push(`黄色い葉の株が${yel}つあった`); }
  if (pest) { s -= 0.15; bad.push('葉に虫が付いていた'); }
  if (S2.outage) { s -= 0.1; bad.push('停電でポンプが止まっていた'); }
  if ((S2.uri && S2.uri.qa || 0) >= 80) good.push('売り場の野菜の色がよかった');
  return { s, good, bad };
}
function tourStart(S2) { const T = tourOf(S2), c = T.next; T.next = null; c.t0 = S2.t; c.seed = Math.floor(Math.random() * 1e6); T.cur = c; const K = TOUR_K[c.k];
  addLog(S2, K.kid ? `社会科見学の小学生${c.n}人と先生2人が来た。` : `研修の${c.n}人が来た。`, 'info'); }
function tourEnd(S2) {
  const T = tourOf(S2), c = T.cur, K = TOUR_K[c.k]; T.cur = null;
  const L = tourLook(S2), yen = K.fee * c.n, dr = L.s >= 0.8 ? K.up[0] : L.s >= 0.5 ? K.up[1] : -K.down;
  S2.money += yen; S2.stats.earned += yen; ledger(S2, 'tour', yen); T.yen += yen; T.n[c.k]++;
  S2.rep = Math.max(0, Math.min(100, S2.rep + dr));
  const saw = L.good.concat(L.bad).join('。');
  addLog(S2, `${K.name}が終わった。${saw ? saw + '。' : ''}${K.kid ? '見学料' : '研修費'} ¥${yen.toLocaleString()}。評判${dr >= 0 ? '+' : ''}${dr}。`, dr >= 0 ? 'good' : 'warn');
}
{ const _t = tick; tick = function (S2) { _t(S2);
  try { if (!isMain(S2) || (S2.setup && !S2.setup.done)) return; const T = tourOf(S2), h = hourOf(S2);
    if (h === 9 && typeof rbOn === 'function' && rbOn(S2)) tourAsk(S2);
    if (T.next && S2.t >= T.next.t) tourStart(S2);
    if (T.cur && S2.t >= T.cur.t0 + TOUR_K[T.cur.k].dur) tourEnd(S2);
    if (T.cur && S2 === S) tourGuide(S2);
  } catch (e) { console.warn(e); } }; }
// ロボの案内：1時間ごとに、見ている場所へ移って説明する
function tourGuide(S2) { const c = S2.tour.cur, K = TOUR_K[c.k], f = (S2.t - c.t0) / K.dur, L = ZEN.L || zenLayout();
  const x = K.kid ? (f < 0.5 ? rbTankX() : rbBedX(0)) : (f < 0.3 ? rbTankX() : f < 0.6 ? rbBedX(0) : TOUR_CH.x0 + 2.35);
  for (let i = ROBOT.q.length - 1; i >= 0; i--) if (ROBOT.q[i].kind === 'guide') ROBOT.q.splice(i, 1); // 前の時間の案内は取り消す
  rbTask('guide', { tx: x, dir: -1, pose: 'lean', dur: 2 }); }

// ---- 聞く ----
RB_NO_NAME.kengaku = '社会科見学を受けること'; RB_NO_NAME.kenshu = '研修を受けること';
{ const _h = rbHtml; rbHtml = function (S2) {
  const R = rbOf(S2), a = R.asks[0]; if (!a || !TOUR_K[a.id]) return _h(S2); const K = TOUR_K[a.id];
  if (tourOf(S2).next || tourOf(S2).cur) { R.asks.shift(); return _h(S2); }
  const more = rbTipLink(a.id) + (R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '');
  const who = K.kid ? `近くの小学校から、社会科見学の申し込みがありました（児童${a.n}人・先生2人）。` : `就農を考えている人たち${a.n}人から、研修の申し込みがありました。`;
  return `<img class="face" src="${rbFace()}" alt="ロボ"><div class="q">${who}受けますか？${more}<div class="fact">あさって${K.h}時から${K.dur}時間／${K.kid ? '見学料' : '研修費'} 1人¥${K.fee.toLocaleString()}（計¥${(K.fee * a.n).toLocaleString()}）／今の評判 ${Math.round(S2.rep)}／ここまで ${tourOf(S2).n[a.id]}回</div></div>
    <label class="q2"><input type="checkbox" id="rbsame"> 次回から申し込みが来たら受けて</label>
    <div class="opts"><button class="go" data-rb="tourok">受ける</button><button data-rb="later">今回は断る</button><button data-rb="no">しない・もう聞かない</button></div>`;
}; }
document.addEventListener('click', e => {
  const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0];
  if (!a || !TOUR_K[a.id] || b.dataset.rb !== 'tourok') return; e.stopImmediatePropagation();
  const q = document.getElementById('rbsame'); if (q && q.checked) (R.autoTour = R.autoTour || {})[a.id] = true;
  tourBook(S, a.id, a.n); addLog(S, `ロボ：${TOUR_K[a.id].name}（${a.n}人）を受けました。あさって${TOUR_K[a.id].h}時に来ます。`, 'info');
  R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true);
}, true);

// ---- 絵：来た人の動き（時計の時刻から位置を決める。保存しない） ----
const TOUR_CH = { x0: 0.6 }; // パイプ椅子の列の左端（m）。売り場の棚の前に並べる
function tourRnd(seed, k) { const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }
function tourPeople(S2) {
  const c = S2.tour && S2.tour.cur; if (!c) return [];
  const K = TOUR_K[c.k], now = S2.t + (typeof acc === 'number' && speed ? acc : 0), f = Math.max(0, Math.min(1, (now - c.t0) / K.dur)), L = ZEN.L || zenLayout();
  const x1 = L.tanks[0] + 0.2, x2 = Math.max(x1 + 1, (L.beds[L.beds.length - 1] ? L.beds[L.beds.length - 1].x + 2.2 : x1 + 3));
  const N = K.kid ? c.n + 2 : c.n, out = [];
  for (let i = 0; i < N; i++) {
    const r = k => tourRnd(c.seed + i * 31, k), kid = K.kid && i >= 2, spot = x1 + (x2 - x1) * ((i + r(1)) / N), lag = r(2) * 0.06;
    let x, st = 'look', sit = false; const inE = 0.12 + lag, outS = 0.88 + lag * 0.5;
    if (f < inE) { const u = f / inE; x = -0.6 + (spot + 0.6) * u; st = 'in'; }
    else if (f > outS) { const u = (f - outS) / Math.max(0.01, 1 - outS); x = spot + (-1.4 - spot) * Math.min(1, u * 1.1); st = 'out'; }
    else if (!K.kid && f > 0.62) { // 研修：椅子に座って説明を聞く
      const cx = TOUR_CH.x0 + (i % 6) * 0.38, g = (f - 0.62) / 0.05; x = g < 1 ? spot + (cx - spot) * g : cx; st = g < 1 ? 'in' : 'look'; sit = g >= 1; }
    else { const w = Math.sin((f * 40 + r(3) * 6)) * (kid ? 0.35 : 0.15); x = spot + w; }
    out.push({ x, st, sit, kid, adult: !kid, seed: c.seed + i * 131, dir: st === 'out' ? -1 : st === 'in' ? 1 : (r(4) < 0.5 ? 1 : -1), ph: x * 2 + i });
  }
  return out;
}
function tourKid(Rc, x0, F, c) { // 小学生：黄色い帽子とリュック
  const r = k => tourRnd(c.seed, k), pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length], dir = c.dir;
  const skin = pick(URI_SKIN, 1), top = pick(URI_SHIRT, 3), pants = pick(URI_PANTS, 6), bag = pick(['#c0392b', '#2f5a8a', '#3a7a4a', '#e08a2a', '#6a4a8a'], 5);
  const hx = Math.round(x0), hipY = F - 16, sh = hipY - 14, walk = c.st !== 'look', sw = walk ? Math.sin(c.ph / 0.4 * Math.PI * 2) : 0;
  for (const s of [-1, 1]) { const off = Math.round(s * sw * 3); for (let y = hipY; y < F; y++) Rc(hx - 1 + Math.round(off * (y - hipY) / (F - hipY)) * dir, y, 2, 1, (y - hipY) > 6 ? skin : pants); Rc(hx - 1 + off * dir, F - 1, 3, 1, '#2a2422'); }
  Rc(hx - 3, sh, 7, hipY - sh + 1, top); Rc(dir > 0 ? hx - 6 : hx + 4, sh + 2, 3, 8, bag); // リュック
  Rc(hx + (dir > 0 ? 1 : -2), sh + 2, 2, 9, skin);
  const hy = sh - 8; Rc(hx - 3, hy, 7, 8, skin); Rc(hx - 4, hy - 2, 9, 4, '#f2d43a'); Rc(dir > 0 ? hx + 4 : hx - 6, hy + 1, 3, 1, '#f2d43a'); Rc(hx + (dir > 0 ? 2 : -2), hy + 4, 1, 1, '#1c1714'); // 黄色い通学帽
}
function tourSit(Rc, x0, F, c, oT, cl) { // 研修の人：パイプ椅子に座って腕を組む（右のロボのほうを向く）
  const r = k => tourRnd(c.seed, k), pick = (a, k) => a[Math.floor(r(k) * a.length) % a.length], hx = Math.round(x0);
  const skin = pick(URI_SKIN, 1), hair = pick(URI_HAIR, 2), top = oT < 18 ? pick(URI_COAT, 3) : pick(URI_SHIRT, 3), pants = pick(URI_PANTS, 6);
  // 椅子
  Rc(hx - 5, F - 15, 11, 2, '#6a7378'); Rc(hx - 5, F - 32, 2, 32, '#8a9398'); Rc(hx + 4, F - 13, 2, 13, '#8a9398'); Rc(hx - 5, F - 32, 2, 10, '#5a6368');
  // 脚：太ももは前へ、すねは下へ
  Rc(hx - 3, F - 18, 10, 4, pants); Rc(hx + 5, F - 15, 3, 13, pants); Rc(hx + 5, F - 2, 5, 2, '#2a2422');
  const sh = F - 38; Rc(hx - 4, sh, 8, 21, top); Rc(hx - 4, sh, 8, 1, zenMix(top, '#ffffff', 0.25));
  Rc(hx - 2, sh + 8, 8, 3, zenMix(top, '#000000', 0.15)); Rc(hx + 4, sh + 8, 2, 3, skin); // 組んだ腕
  const hy = sh - 10; Rc(hx - 3, hy, 8, 9, skin); Rc(hx - 3, hy, 8, 3, hair); Rc(hx - 3, hy + 2, 3, 4, hair); Rc(hx + 3, hy + 4, 1, 1, '#1c1714');
}
{ const _zr = zenRobot; zenRobot = function (Rc, box, shadow, lights, m, F, t) {
  const r0 = _zr(Rc, box, shadow, lights, m, F, t); // 売り場の棚・ロボのあとに描く（手前に立つ）
  if (isMain(S) && S.tour && S.tour.cur) { const oT = outdoorT(S), cl = S.climate, P = tourPeople(S);
    if (!TOUR_K[S.tour.cur.k].kid && P.some(p => p.sit)) for (let i = 0; i < Math.min(6, P.length); i++) { const cx = Math.round(m(TOUR_CH.x0 + i * 0.38)); if (!P.some(p => p.sit && Math.abs(m(p.x) - cx) < 2)) { Rc(cx - 5, F - 15, 11, 2, '#6a7378'); Rc(cx - 5, F - 32, 2, 32, '#8a9398'); Rc(cx + 4, F - 13, 2, 13, '#8a9398'); } }
    for (const p of P) { if (p.x < -1.2) continue; shadow(m(p.x) - 5, 10, 0.22); if (p.sit) tourSit(Rc, m(p.x), F, p, oT, cl); else if (p.kid) tourKid(Rc, m(p.x), F, p); else uriPerson(Rc, m(p.x), F, p, p.dir, oT, cl); } }
  return r0; }; }
// 売り場のカードに、見学・研修の回数と収入を足す
{ const _uc = uriCard; uriCard = function () { _uc(); try { const el = document.getElementById('cd-uri'), T = S && S.tour; if (!el || !T || (!T.n.kengaku && !T.n.kenshu && !T.next)) return;
  let d = el.querySelector('.tour'); if (!d) { d = document.createElement('div'); d.className = 'tour'; d.style.cssText = 'font-size:11px;color:#9aa3a9;margin-top:4px'; el.appendChild(d); }
  const nx = T.next ? `／次：${TOUR_K[T.next.k].name} ${dateLabelT(T.next.t)}` : '';
  d.textContent = `見学 ${T.n.kengaku}回・研修 ${T.n.kenshu}回・収入 ¥${T.yen.toLocaleString()}${nx}`; } catch (e) { console.warn(e); } }; }
function dateLabelT(t) { const d = Math.floor(t / 24) - Math.floor(S.t / 24); return (d <= 0 ? '今日' : d === 1 ? 'あした' : d === 2 ? 'あさって' : d + '日後') + ' ' + (t % 24) + '時'; }
// 決まりごと：「次回から受けて」にしたものを、聞くに戻せる
{ const _rr = rbRulesHtml; rbRulesHtml = function (S2) { const h = _rr(S2), R = rbOf(S2), A = R.autoTour || {}; const ks = Object.keys(TOUR_K).filter(k => A[k]); if (!ks.length) return h;
  const row = `<div class="rr"><span class="k">見学・研修</span><span class="v">${ks.map(k => TOUR_K[k].name).join('・')}は受ける</span><button data-rr="autoTour">聞いて</button></div>`;
  return h.replace('</details>', row + '</details>'); }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-rules button[data-rr="autoTour"]'); if (!b || !S) return; e.stopImmediatePropagation(); rbOf(S).autoTour = {}; addLog(S, 'ロボ：わかりました。次からは聞きます。', 'info'); save(); rbRulesRender(); }, true);
