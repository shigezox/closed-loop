// くわしい数字（2026-12-11）：計器の下に、判断の材料になる数字をまとめて並べる。見た目は計器と同じ横棒。
// 水の成分（pH・アンモニアなど）は測らないと分からないので、ここには出さない。ここに出すのは、見れば分かる・数えれば分かる・帳簿に残るもの
function dataRows(S) {
  const alive = S.fish.filter(f => !f.dead), bio = alive.reduce((a, f) => a + f.w, 0), sp = (alive[0] && alive[0].sp) || S.mainFish || 'tilapia', F = FISH[sp] || {}, mw = F.matureW || 100;
  const g = v => v >= 1000 ? (v / 1000).toFixed(1) + 'kg' : v >= 10 ? Math.round(v) + 'g' : v.toFixed(1) + 'g', n = v => Math.round(v) + '匹', pc = v => Math.round(v) + '%', yenS = v => '¥' + Math.round(v).toLocaleString();
  const fry = alive.filter(f => f.w < 10).length, juv = alive.filter(f => f.w >= 10 && f.w < mw).length, adult = alive.length - fry - juv;
  const ws = alive.map(f => f.w), st = S.stats || {}, fedY = S.fedYesterday || 0, ratio = bio > 0 ? fedY / bio * 100 : 0;
  const stock = (S.inv.feed || 0) + (S.feederStock || 0), perDay = Math.max(fedY, 1), sep = S.sep || {}, cap = typeof sepCap === 'function' ? sepCap(S) : 1;
  const plants = (S.plants || []).filter(Boolean), pn = plants.reduce((a, p) => a + (p.n || 1), 0), pq = plants.length ? plants.reduce((a, p) => a + (p.q || 0), 0) / plants.length : null;
  const R = [
    ['餌'],
    ['昨日の餌', fedY, [0, Math.max(1, bio * 0.05)], v => bio > 0 && v / bio > 0.04, g],
    ['餌/体重', ratio, [0, 5], v => v > 4, v => v.toFixed(1) + '%'], // 昨日の餌÷今の総重量。大人の魚は1〜2%、稚魚は多め
    ['今日の餌', S.fedToday || 0, [0, Math.max(1, bio * 0.05)], () => false, g],
    ['浮いた餌', S.food || 0, [0, Math.max(5, bio * 0.02)], v => v > Math.max(5, bio * 0.02), g],
    ['食べ残し', S.wFood || 0, [0, Math.max(20, bio * 0.03)], v => v > Math.max(20, bio * 0.03), g], // 腐って酸素を食べる
    ['底のフン', S.wPoop || 0, [0, Math.max(20, bio * 0.03)], () => false, g],
    ['餌の在庫', stock, [0, perDay * 30], v => v < perDay * 7, g],
    ['あと何日', fedY > 0 ? stock / fedY : null, [0, 60], v => v < 7, v => Math.floor(v) + '日'],
    ['魚'],
    ['大人', adult, [0, Math.max(1, alive.length)], () => false, n],
    ['若い魚', juv, [0, Math.max(1, alive.length)], () => false, n],
    ['稚魚', fry, [0, Math.max(1, alive.length)], () => false, n],
    ['抱卵中', alive.filter(f => f.brood > 0).length, [0, Math.max(1, adult)], () => false, n],
    ['最大', ws.length ? Math.max(...ws) : null, [0, 1500], () => false, g],
    ['最小', ws.length ? Math.min(...ws) : null, [0, 1500], () => false, g],
    ['平均', ws.length ? bio / ws.length : null, [0, 1500], () => false, g],
    ['腹ぺこ', alive.filter(f => (f.hungryH || 0) >= 12).length, [0, Math.max(1, alive.length)], v => v > alive.length * 0.3, n], // 半日以上食べられていない
    ['密度', S.vol > 0 ? bio / S.vol : 0, [0, 60], v => v > 40, v => v.toFixed(1) + 'kg/t'], // 水1トンあたりの魚の重さ
    ['生まれた', st.born || 0, [0, Math.max(1, st.born || 0)], () => false, n],
    ['食われた', st.eatenFry || 0, [0, Math.max(1, st.born || 0)], () => false, n],
    ['死んだ', st.deaths || 0, [0, Math.max(10, st.deaths || 0)], () => false, n],
    ...(tankN(S) > 1 ? [['タンク'], ...Array.from({ length: tankN(S) }, (_, i) => { const L = alive.filter(f => tankOf(S, f) === i), w = L.reduce((a, f) => a + f.w, 0);
      return [`タンク${i + 1}`, L.length, [0, Math.max(1, alive.length)], () => false, v => v ? `${v}匹 ${rbW(w / v)}` : '空き']; })] : []), // 平均の重さ
    ...((S.shell || 0) > 0 || S._shD ? [['カキ殻'],
      ['残り', S.shell || 0, [0, Math.max(10000, S.shell || 0)], v => v < 2000, g],
      ['溶けた/日', S._shD || 0, [0, Math.max(20, (S._shD || 0) * 2)], () => false, v => v.toFixed(0) + 'g'], // pHが7を切ると溶けてKHを補う
      ['もつ日数', S._shD > 0.5 ? (S.shell || 0) / S._shD : null, [0, 365], v => v < 30, v => v > 999 ? '999日+' : Math.floor(v) + '日']] : []),
    ['汚れ'],
    ['濁り', (S.cloud || 0) * 100, [0, 60], v => v > 30, pc],
    ['緑の水', (S.green || 0) * 100, [0, 60], v => v > 30, pc],
    ...(isMain(S) ? [['分離層の泥', sep.solids || 0, [0, cap], v => v > cap * 0.8, g], ['泥の腐り', (sep.rot || 0) * 100, [0, 100], v => v > 30, pc]] : []),
    ['培地の汚れ', S.bedSolids || 0, [0, 2000], v => v > 1500, g],
    ['植物'],
    ['株の数', pn, [0, Math.max(1, pn)], () => false, v => Math.round(v) + '株'],
    ['品質の平均', pq, [0, 100], v => v < 50, v => Math.round(v) + ''],
    ['収穫計', st.harvested || 0, [0, Math.max(1, st.harvested || 0)], () => false, v => Math.round(v).toLocaleString() + '株'],
    ['お金'],
    ['電気/月', st.elecMonth || 0, [0, 40000], () => false, yenS],
    ['水道計', st.waterBill || 0, [0, Math.max(1, st.waterBill || 0)], () => false, yenS],
    ['売れた魚', st.fishSold || 0, [0, Math.max(1, st.fishSold || 0)], () => false, n],
    ...(S.rbE != null ? [['ロボの電池', S.rbE, [0, 100], v => v < 25, pc]] : []),
  ];
  return R;
}
function dataHtml(S) {
  return dataRows(S).map(r => { if (r.length === 1) return `<div class="dh">${r[0]}</div>`;
    const [nm, v, [lo, hi], bad, fmt] = r, ok = v != null && !isNaN(v);
    return `<div class="v${ok && bad(v) ? ' bad' : ''}"><b>${nm}</b><span>${!ok ? '—' : fmt(v).replace(/^([-¥\d.,]+)([^\d.,].*)$/, '$1<small>$2</small>')}</span><i><u style="width:${!ok ? 0 : Math.max(3, Math.min(100, (v - lo) / Math.max(1e-9, hi - lo) * 100)).toFixed(0)}%"></u></i></div>`; }).join('');
}
{ const css = document.createElement('style'); css.textContent = `body.cards .c-data .dh { grid-column: 1 / -1; font-size: 9.5px; font-weight: 700; color: #6c787d; letter-spacing: .12em; border-bottom: 1px solid #262f33; padding: 4px 0 2px; margin-top: 2px; }`; document.head.appendChild(css); }
{ const _r = cardsRender; cardsRender = function (force) { _r(force); if (!CARDS.on || !S) return;
  let el = document.getElementById('cd-data');
  if (!el) { const g = document.getElementById('cd-graph'); if (!g) return; const sec = document.createElement('section'); sec.className = 'card'; sec.innerHTML = '<div class="c-bars c-data" id="cd-data"></div>'; g.closest('section').after(sec); el = document.getElementById('cd-data'); delete CARDS.html['cd-data']; }
  cardsPut('cd-data', dataHtml(S)); }; }
// 決まりごとを似たもの同士でまとめて並べ替える（2026-12-11）。どの層が足した行も、名前で振り分ける。知らない名前は「ほか」へ
const RR_GROUPS = [
  ['魚', ['餌', '大きくなった魚', '魚を減らす', '親として残す', '大きさで分ける', '重さの上限', '稚魚の売り場', '魚の売り場', '仕込み場', '魚が減ったら', '死んだ魚', 'ミズアブ', 'ミズアブの種', 'ミズアブの糞砂']],
  ['水', ['試験紙', 'アンモニア試薬', '鉄の試薬', '試験紙切れ', 'KHの粉', 'カキ殻', '鉄キレート', '足し水', '水換え', '排泥']],
  ['野菜', ['植える野菜', '空いたベッド', '培地の洗浄', '苗床', 'とう立ち', 'ベッドのLED']],
  ['機械', ['ヒーター', 'エアポンプ', '水中ポンプ', '井戸水クーラー', '冷却ファン', 'サーキュレーター', '太陽光発電', 'パネル掃除', 'UV殺菌灯']],
  ['買い物・ほか', ['足りない物', '設備・消耗品', '増設', '見学・研修', 'しないこと']],
];
{ const css = document.createElement('style'); css.textContent = `#rbrules .rg { font-size: 9.5px; font-weight: 700; color: #6c787d; letter-spacing: .12em; border-bottom: 1px solid #262f33; padding: 8px 0 2px; }`; document.head.appendChild(css); }
{ const _h = rbRulesHtml; rbRulesHtml = function (S2) { const h = _h(S2); if (!h || !h.includes('class="rr')) return h;
  const t = document.createElement('template'); t.innerHTML = h; const d = t.content.querySelector('details'); if (!d) return h;
  const rows = [...d.querySelectorAll(':scope > .rr')], rest = [...d.children].filter(e => e.tagName !== 'SUMMARY' && !e.classList.contains('rr'));
  const box = RR_GROUPS.map(([g]) => [g, []]); box.push(['ほか', []]);
  for (const r of rows) { const k = (r.querySelector('.k') || {}).textContent || ''; let gi = RR_GROUPS.findIndex(([, ks]) => ks.includes(k)); if (gi < 0) gi = box.length - 1; box[gi][1].push(r); }
  const sum = d.querySelector('summary'); d.innerHTML = ''; d.appendChild(sum);
  for (const [g, rs] of box) { if (!rs.length) continue; const hd = document.createElement('div'); hd.className = 'rg'; hd.textContent = g; d.appendChild(hd); rs.forEach(r => d.appendChild(r)); }
  rest.forEach(e => d.appendChild(e)); return t.innerHTML; }; }

// カキ殻の1日に溶けた量（買い足した日は数えない）
{ const _n = newDay; newDay = function (S2) { _n(S2); const v = S2.shell || 0; if (S2._shY != null && S2._shY >= v) S2._shD = S2._shY - v; S2._shY = v; }; }
