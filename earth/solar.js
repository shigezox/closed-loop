// ===== 太陽光発電（2026-12-11）：お金に余裕が出てきたころの、とどめの大きな買い物 =====
// ハウスの外の地面に架台を立ててパネルを並べる（全景ではフィルム越しの景色の中に見える）。
// 昼の発電は、まず自分の電気（ポンプ・エア・ヒーター…）に使い、そのぶん電気代が浮く。余りは安く売る（1kWh ¥16）。
// 蓄電池つきなら、停電でも夜まで回せる。蓄電池が無くても、昼に日が出ていれば自立運転のコンセントでポンプとエアは動く。
// パネルは砂ぼこりや花粉・鳥のふんで少しずつ汚れて発電が落ちる（放っておくと2〜3割）。雨で少し流れる。ロボが拭く。
// 値段は日本の家庭・小さな事業所の相場（工事込みで1kWあたり約28万円、蓄電池は1kWhあたり約17万円）。
const SOL_PKG = [
  { k: 'a', kw: 5, bat: 0, yen: 1400000, n: 12 },
  { k: 'b', kw: 10, bat: 0, yen: 2800000, n: 24 },
  { k: 'c', kw: 10, bat: 10, yen: 4500000, n: 24 },
];
// あとから足す（2026-12-12）：5kW→10kWの増設（12枚足す）と、蓄電池10kWhの後付け。上限は10kW＋蓄電池10kWh
function solUps(S2) { const P = S2.solar; if (!P) return []; const L = [], kw = P.kw < 10, bt = !P.bat;
  if (kw) L.push({ k: 'kw', kw: 5, bat: 0, n: 12, yen: 1400000, t: 'パネルを12枚足して10kWに' });
  if (bt) L.push({ k: 'bat', kw: 0, bat: 10, n: 0, yen: 1700000, t: '蓄電池10kWhを付ける' });
  if (kw && bt) L.push({ k: 'both', kw: 5, bat: 10, n: 12, yen: 3100000, t: '両方' });
  return L; }
const SOL_SELL = 16;     // 余った電気の買い取り（円/kWh）
const SOL_CLEAN = 0.1;   // この汚れ（発電1割減）を超えたらロボが拭く
function solOn(S2) { return !!(S2 && S2.solar); }
function solGen(S2) { const P = S2.solar; if (!P) return 0; return P.kw * sunPPFD(S2) / 2000 * 0.85 * (1 - (P.dirt || 0)); } // この1時間の発電（kWh）
function solYear(S2, kw) { return Math.round(kw * 365 * 3.3 * CLIMATE[S2.climate].sunPeak / 1700); }
function solMan(y) { return '¥' + (y / 10000).toLocaleString() + '万'; }

// ---- 1時間ごと：発電を、使った電気に充て、余りを売る。停電中は蓄電池へ ----
{ const _cap = batCap; batCap = function (S2) { return _cap(S2) + (S2.solar ? S2.solar.bat || 0 : 0); }; }
{ const _p = pumpRunning; pumpRunning = function (S2) { return _p(S2) || (S2.outage > 0 && solOn(S2) && solGen(S2) >= batLoadKW(S2) && S2.eq.pump && S2.pumpOk && !pumpDry(S2)); }; }
{ const _a = airRunning; airRunning = function (S2) { return _a(S2) || (S2.outage > 0 && solOn(S2) && solGen(S2) >= batLoadKW(S2) && !!S2.eq.air); }; }
{ const _t = tick; tick = function (S2) {
  const P = S2.solar; if (!P) return _t(S2);
  const gen = solGen(S2), out = S2.outage > 0, e0 = S2.stats.elec;
  if (out && gen > 0 && batCap(S2) > 0) S2.batE = Math.min(batCap(S2), (S2.batE || 0) + gen); // 停電中：昼の発電で蓄電池を満たす
  _t(S2);
  const D = dateOf(S2), key = D.y + '-' + D.m; if (!P.mon || P.mon.key !== key) { if (P.mon) P.prev = P.mon; P.mon = { key, kwh: 0, self: 0, sell: 0 }; }
  P.kwh += gen; P.mon.kwh += gen; if (out || gen <= 0) return;
  const used = Math.max(0, (S2.stats.elec - e0) / ELEC_YEN_PER_KWH), self = Math.min(gen, used), back = self * ELEC_YEN_PER_KWH, rest = gen - self;
  if (back > 0) { S2.money += back; S2.stats.elec -= back; S2.stats.elecMonth -= back; ledger(S2, 'elec', back); P.self += back; P.mon.self += back; }
  let sell = 0; if (rest > 0 && P.bat && (S2.batE || 0) < batCap(S2)) { const c = Math.min(rest, batCap(S2) - (S2.batE || 0)); S2.batE = (S2.batE || 0) + c; } // 余りはまず蓄電池へ
  else sell = rest * SOL_SELL;
  if (sell > 0) { S2.money += sell; S2.stats.earned += sell; ledger(S2, 'solar', sell); P.sell += sell; P.mon.sell += sell; }
}; }
// ---- 1日ごと：汚れがたまる・雨で少し流れる ----
{ const _n = newDay; newDay = function (S2) { _n(S2); const P = S2.solar; if (!P) return;
  const cl = S2.climate, k = cl === 'tropic' ? 0.016 : cl === 'cold' ? 0.008 : 0.012; P.dirt = (P.dirt || 0) + (0.3 - (P.dirt || 0)) * k; // 何もしないと2〜3割まで
  if (S2.weather === 'rain') P.dirt *= 0.75; else if (S2.weather === 'typhoon') P.dirt *= 0.6; }; }

// ---- ロボ：買うか聞く（お金に余裕が出たら）・汚れたら拭くか聞く・拭く ----
RB_LATER_H.solar = 24 * 30; RB_LATER_H.solarup = 24 * 30; RB_NO_NAME.solarup = '太陽光を増やすこと'; RB_LATER_H.solarclean = 24 * 7;
RB_NO_NAME.solar = '太陽光発電を付けること'; RB_NO_NAME.solarclean = 'パネルを拭くこと';
{ const _f = rbFish; rbFish = function (S2, R, h) { _f(S2, R, h); if (!isMain(S2)) return; const P = S2.solar;
  if (!P && R.solar == null && h === 10 && S2.money >= SOL_PKG[0].yen * 1.5) rbAsk(S2, 'solar');
  if (!P) return;
  { const U = solUps(S2); if (U.length && R.solarUp == null && h === 10 && S2.t - P.t0 >= 24 * 60 && S2.money >= Math.min(...U.map(u => u.yen)) * 1.5) rbAsk(S2, 'solarup'); }
  if (R.solarClean == null && h === 10 && P.dirt >= SOL_CLEAN * 0.8) rbAsk(S2, 'solarclean');
  if (R.solarClean && h === 9 && P.dirt >= SOL_CLEAN && S2.weather !== 'rain' && S2.weather !== 'typhoon' && rbAlive(S2) > 0 && (typeof rbE !== 'function' || rbE(S2) > 0)) {
    const d = P.dirt; P.dirt = 0.01; P.cleanT = S2.t; P.cleans = (P.cleans || 0) + 1; if (typeof rbUse === 'function') rbUse(S2, Math.min(12, 2 + P.n * 0.3));
    addLog(S2, `ロボ：外の太陽光パネル${P.n}枚を拭きました（発電が${Math.round(d * 100)}%戻った）。`, 'info'); } }; }
{ const _h = rbHtml; rbHtml = function (S2) { const R = rbOf(S2), a = R.asks[0]; if (!a || (a.id !== 'solar' && a.id !== 'solarclean' && a.id !== 'solarup')) return _h(S2);
  const more = R.asks.length > 1 ? `<span class="more">ほか${R.asks.length - 1}件</span>` : '', face = `<img class="face" src="${rbFace()}" alt="ロボ">`;
  if (a.id === 'solarclean') { const P = S2.solar; if (!P) { R.asks.shift(); return _h(S2); }
    return face + `<div class="q">外の太陽光パネルが汚れて、発電が${Math.round(P.dirt * 100)}%落ちています。拭きますか？${more}<div class="fact">砂ぼこり・花粉・鳥のふんがたまります。雨で少しは流れますが、放っておくと2〜3割落ちます。<br>汚れが1割を超えたら、晴れた朝9時に拭きます（電池を使う）。</div>
      <div class="opts"><button class="go" data-rb="solcok">汚れたら拭く</button><button data-rb="solcno">しない</button><button data-rb="later">今は決めない</button></div>`; }
  if (a.id === 'solarup') { const P = S2.solar, U = solUps(S2); if (!P || !U.length) { R.asks.shift(); return _h(S2); }
    const b = u => `<button${u.k === U[0].k ? ' class="go"' : ''} data-rb="solu_${u.k}"${S2.money < u.yen ? ' disabled' : ''}>${u.t}　${solMan(u.yen)}</button>`;
    return face + `<div class="q">太陽光を増やしますか？いまは${P.kw}kW${P.bat ? `＋蓄電池${P.bat}kWh` : '（蓄電池なし）'}です。${more}<div class="fact">これまで${Math.round(P.kwh).toLocaleString()}kWh発電（浮いた電気代 ¥${Math.round(P.self).toLocaleString()}・売電 ¥${Math.round(P.sell).toLocaleString()}）。${P.prev ? `<br>先月は${Math.round(P.prev.kwh)}kWh（電気代 −¥${Math.round(P.prev.self).toLocaleString()}・売電 ¥${Math.round(P.prev.sell).toLocaleString()}）。` : ''}${P.kw < 10 ? `<br>パネルを足すと、発電は倍。昼に使いきれない分は1kWh ¥${SOL_SELL}で売ることになります（買う電気は¥${ELEC_YEN_PER_KWH}）。` : ''}${!P.bat ? `<br>蓄電池は、昼の余りをためて夜に使います（売れば1kWh ¥${SOL_SELL}、夜に使えば¥${ELEC_YEN_PER_KWH}ぶん浮く）。停電の夜もポンプとエアが動きます。` : ''}<br>置けるのは10kW＋蓄電池10kWhまでです。</div>
      <div class="opts">${U.map(b).join('')}<button data-rb="soluno">しない</button><button data-rb="later">今は決めない</button></div>`; }
  if (S2.solar) { R.asks.shift(); return _h(S2); }
  const el = Math.round(S2.stats.elecMonth || 0), btn = p => `<button${p.k === 'a' ? ' class="go"' : ''} data-rb="sol_${p.k}"${S2.money < p.yen ? ' disabled' : ''}>${p.kw}kW${p.bat ? `＋蓄電池${p.bat}kWh` : ''}　${solMan(p.yen)}</button>`;
  return face + `<div class="q">お金に余裕ができました。ハウスの外に太陽光パネルを並べますか？${more}<div class="fact">昼に発電した電気をポンプ・エア・ヒーターに使い、そのぶん電気代が浮きます。余りは1kWh ¥${SOL_SELL}で売れます。<br>5kWで年におよそ${solYear(S2, 5).toLocaleString()}kWh（全部自分で使えば ¥${(solYear(S2, 5) * ELEC_YEN_PER_KWH).toLocaleString()} ぶん）。今月の電気代は今のところ ¥${el.toLocaleString()}。<br>停電の日も、昼に日が出ていればポンプとエアが動きます。蓄電池つきなら夜も。<br>パネルは汚れると発電が落ちるので、ときどき拭きます。</div>
    <div class="opts">${SOL_PKG.map(btn).join('')}<button data-rb="solno">しない</button><button data-rb="later">今は決めない</button></div>`; }; }
document.addEventListener('click', e => { const b = e.target.closest('#cd-ask button'); if (!b || !S || !S.rb) return; const R = S.rb, a = R.asks[0]; if (!a || (a.id !== 'solar' && a.id !== 'solarclean' && a.id !== 'solarup')) return;
  const v = b.dataset.rb || '';
  if (v.startsWith('solu_')) { const P = S.solar, u = solUps(S).find(x => 'solu_' + x.k === v); if (!P || !u || S.money < u.yen) return;
    S.money -= u.yen; ledger(S, 'equip', -u.yen); P.kw += u.kw; P.n += u.n; if (u.bat) { P.bat = (P.bat || 0) + u.bat; S.batE = (S.batE || 0) + u.bat * 0.5; } R.solarUp = null;
    addLog(S, `業者さんが来て、${u.n ? `パネルを${u.n}枚足しました` : ''}${u.n && u.bat ? '。' : ''}${u.bat ? `蓄電池${u.bat}kWhを付けました` : ''}（${solMan(u.yen)}）。いまは${P.kw}kW${P.bat ? `＋蓄電池${P.bat}kWh` : ''}。`, 'good'); }
  else if (v === 'soluno') { R.solarUp = false; addLog(S, 'ロボ：わかりました。太陽光は今のままにします。', 'info'); }
  else if (v.startsWith('sol_')) { const p = SOL_PKG.find(x => 'sol_' + x.k === v); if (!p || S.money < p.yen) return;
    S.money -= p.yen; ledger(S, 'equip', -p.yen); S.solar = { kw: p.kw, bat: p.bat, n: p.n, t0: S.t, kwh: 0, self: 0, sell: 0, dirt: 0, cleans: 0 }; R.solar = true; if (p.bat) S.batE = (S.batE || 0) + p.bat * 0.5;
    addLog(S, `業者さんが来て、ハウスの外に太陽光パネルを${p.n}枚並べました（${p.kw}kW${p.bat ? `・蓄電池${p.bat}kWh` : ''}、${solMan(p.yen)}）。`, 'good'); }
  else if (v === 'solno') { R.solar = false; addLog(S, 'ロボ：わかりました。電気は今のまま買います。', 'info'); }
  else if (v === 'solcok') { R.solarClean = true; addLog(S, 'ロボ：わかりました。汚れが1割を超えたら、晴れた朝にパネルを拭きます。', 'info'); }
  else if (v === 'solcno') { R.solarClean = false; addLog(S, 'ロボ：わかりました。パネルは拭きません（雨まかせ）。', 'info'); }
  else return;
  e.stopImmediatePropagation(); R.asks.shift(); ROBOT.de = null; save(); ROBOT.uiKey = null; rbRender(); if (typeof cardsRender === 'function') cardsRender(true); }, true);
// 決まりごとの行
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!rbOn(S2) || !isMain(S2) || !h.includes('</details>')) return h; const R = rbOf(S2), P = S2.solar; let row = '';
  if (P) { row = `<div class="rr"><span class="k">太陽光発電</span><span class="v">${P.kw}kW${P.bat ? `＋蓄電池${P.bat}kWh` : ''}・これまで${Math.round(P.kwh).toLocaleString()}kWh（浮いた電気代 ¥${Math.round(P.self).toLocaleString()}・売電 ¥${Math.round(P.sell).toLocaleString()}）</span>${solUps(S2).length ? '<button data-rr="solarup">増やす</button>' : ''}</div>`;
    if (R.solarClean != null) row += `<div class="rr"><span class="k">パネル掃除</span><span class="v">${R.solarClean ? `汚れが1割を超えたら拭く（今の汚れ${Math.round(P.dirt * 100)}%・${P.cleans || 0}回拭いた）` : `しない（今の汚れ${Math.round(P.dirt * 100)}%）`}</span><button data-rr="solarclean">変える</button></div>`; }
  else if (R.solar === false) row = `<div class="rr"><span class="k">太陽光発電</span><span class="v">付けない</span><button data-rr="solar">変える</button></div>`;
  if (!row) return h; const i = h.indexOf('<div class="fact"'); return i > 0 ? h.slice(0, i) + row + h.slice(i) : h.replace('</details>', row + '</details>'); }; }
// 売り場のカード：固定費の行に「太陽光で浮いた分」
{ const _p = cardsPut; cardsPut = function (id, html) { if (id === 'cd-uri' && S && S.solar && S.solar.mon) { const m = S.solar.mon;
    html = html.replace(/(<div class="fx">[^]*?)(<\/div>)/, `$1・太陽光 ${Math.round(m.kwh)}kWh（電気代 −¥${Math.round(m.self).toLocaleString()}・売電 ¥${Math.round(m.sell).toLocaleString()}）$2`); }
  return _p(id, html); }; }

// ---- 全景：フィルム越しの外の地面に、架台つきのパネルが並ぶ。汚れは粒で見える。拭いている日はロボが外にいる ----
{ const _zb = zenBg; zenBg = function (Wd, F) { const c = _zb.apply(this, arguments); const P = S && S.solar; if (!P) return c;
  const sig = ZBG.key + '|' + P.n + '|' + Math.round((P.dirt || 0) * 20) + '|' + (P.cleanT != null && S.t - P.cleanT < 3 ? 1 : 0);
  if (c._sol === sig) return c; c._sol = sig; solDraw(c.getContext('2d'), Wd, P); return c; }; }
function solDraw(g, Wd, P) {
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const L = ZEN.L || zenLayout(), M = ZEN.M, hz = 86, n = ZG.n || 0, dk = col => zenMix(col, '#0a0f1a', n * 0.7);
  const pw = 38, gap = 4, top = 52, fh = 30, base = 104, x0 = Math.max(0, Math.min(Wd - P.n * (pw + gap), Math.round(((L.beds[0] && L.beds[0].x) || 6) * M))); // ハウスのすぐ外。1枚≒1m、高さ2mほどの架台
  for (let i = 0; i < P.n; i++) { const x = x0 + i * (pw + gap); if (x > Wd) break;
    R(x + 5, top + fh, 2, base - top - fh, dk('#6f7a80')); R(x + pw - 6, top + 8, 2, base - top - 8, dk('#6f7a80')); R(x + 5, base - 1, pw - 9, 1, dk('#5a6468')); // 架台（前が低く、奥が高い）
    for (let j = 0; j < fh; j++) { const sx = x + Math.round((fh - j) * 0.25); R(sx, top + j, pw - 6, 1, dk(j === 0 ? '#d9e0e2' : j % 5 === 0 ? '#3a5a8a' : '#1f3258')); } // 傾いた面（上が奥へ逃げる）
    for (let q = 1; q < 6; q++) for (let j = 1; j < fh; j++) R(x + Math.round((fh - j) * 0.25) + q * 5 + 1, top + j, 1, 1, dk('#2c4a7a')); // セルの縦の区切り
    R(x + Math.round(fh * 0.25), top, pw - 6, 1, dk('#e8eef0')); R(x, top + fh, pw - 6, 1, dk('#9aa4a8')); // 枠
    if (n < 0.5) for (let j = 2; j < 12; j++) R(x + Math.round((fh - j) * 0.25) + 3 + j, top + j, 2, 1, '#7fa6d0'); // 空の照り返し（斜めの光の筋）
    const dd = Math.round((P.dirt || 0) * 120); for (let q = 0; q < dd; q++) { const h1 = zenHash(i * 31 + q * 7), j = Math.floor(zenHash(q * 13 + i) * (fh - 2)) + 1; R(x + Math.round((fh - j) * 0.25) + 1 + h1 * (pw - 9), top + j, 1, 1, dk(q % 2 ? '#a08c6a' : '#8a7a5c')); } }
  if (P.cleanT != null && S.t - P.cleanT < 3) { const x = x0 + 3 * (pw + gap) + 14, y = base; R(x, y - 10, 4, 4, dk('#d9dcdc')); R(x + 1, y - 8, 1, 1, '#1c1714'); R(x + 3, y - 8, 1, 1, '#1c1714'); R(x, y - 6, 4, 6, dk('#b8bcbc')); R(x + 4, y - 7, 5, 1, dk('#b8bcbc')); R(x + 9, y - 9, 1, 3, dk('#6fb0d0')); } // 拭いているロボ
}
