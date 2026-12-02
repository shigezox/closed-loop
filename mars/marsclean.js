// ===== 地球の名残の掃除（データ側）：機材の銘柄、目標、魚の説明 =====
AIR_MODELS.sspp3.name = L('小型エアポンプ 1.5 L/分', 'Small air pump 1.5 L/min'); AIR_MODELS.sspp7.name = L('小型エアポンプ 3.5 L/分', 'Small air pump 3.5 L/min'); AIR_MODELS.lp40.name = L('ブロワー 40 L/分', 'Blower 40 L/min'); AIR_MODELS.blower.name = L('RASブロワー 60 L/分', 'RAS blower 60 L/min');
FISH_INFO.tilapia.note = L('暑さとアンモニアに強い。12℃を切ると死ぬので、RASの水温は27℃前後に保つ。過密になると酸欠で一度に死ぬ。大きいものから食卓へ。', 'Tolerates heat and ammonia. Dies below 12 °C, so the RAS is held near 27 °C. Overcrowding kills them all at once through low oxygen. Send the largest to the galley first.');
FISH_INFO.tilapia.sell = L('250g以上で食卓へ・可食部は体重の45%', '250 g and up to the galley · 45% edible');
{ const set = (id, o) => { const it = SHOP.find(s => s.id === id); if (it) Object.assign(it, o); };
  set('tilapia5', { note: L('卵で持ってきて到着後に孵した。オスメス混合なので、水温が合えば増える。', 'Shipped as eggs and hatched on arrival. Mixed sex, so they breed when the water is warm.') });
  set('tilapiaM', { note: L('オスのみ。増えないが大きく育つ。', 'Males only. No breeding, but they grow larger.') }); }
{ for (let i = TIPS.length - 1; i >= 0; i--) if (['breeding'].includes(TIPS[i].id)) TIPS.splice(i, 1); }
// 「お店へ」→ マニフェスト
{ const _t = todoItems; todoItems = function () { return _t().map(it => it.go === 'お店へ' || it.go === 'To shop' || it.go === 'Go to shop' || it.go === 'To the shop' ? Object.assign(it, { go: L('マニフェストへ', 'To manifest') }) : it); }; }
// 目標：火星の任務の到達点
{ const potatoH = S => (S.stats && S.stats.potatoH) || 0;
  const _h = harvest; harvest = function (S, i) { const p = S.plants[i]; const sp = p && p.sp; const r = _h(S, i); if (!r && sp === 'potato') S.stats.potatoH = (S.stats.potatoH || 0) + 1; return r; };
  MILESTONES.length = 0;
  MILESTONES.push(
    { id: 'cycle', name: L('バイオフィルターが安定した', 'Biofilter stable'), test: S => S.aob > S.bedL * 5 && S.nob > S.bedL * 5 && C.no2(S) * N_TO_NO2 < 0.5 },
    { id: 'first', name: L('最初の収穫', 'First harvest'), test: S => S.stats.harvested >= 1 },
    { id: 'potato', name: L('最初のジャガイモ', 'First potatoes'), test: S => potatoH(S) >= 1 },
    { id: 'fish', name: L('魚を初めて食卓へ', 'First fish to the galley'), test: S => (S.galley && S.galley.fish) > 0 },
    { id: 'farm10', name: L('農場の寄与が7ソル平均で10%を超えた', 'Farm above 10% of calories (7-sol average)'), test: S => S.rations && S.rations.farmPct >= 0.1 },
    { id: 'sol100', name: L('100ソルを越えた', 'Past sol 100'), test: S => solOf(S) > 100 },
    { id: 'conj', name: L('太陽合を越えた（通信途絶を自力で）', 'Through solar conjunction on your own'), test: S => solOf(S) > 386 },
    { id: 'sol500', name: L('500ソルを越えた', 'Past sol 500'), test: S => solOf(S) > 500 },
    { id: 'lean', name: L('体重の減りを5kg以内に保って400ソル', 'Sol 400 with crew loss under 5 kg'), test: S => solOf(S) > 400 && crewLoss(S) < 5 },
    { id: 'ship', name: L('補給便が到着した', 'Resupply ship landed'), test: S => S.rations && S.rations.success },
  );
  for (const k of Object.keys((typeof S === 'object' && S && S.milestones) || {})) if (!MILESTONES.some(m => m.id === k)) delete S.milestones[k];
}
goals = function () {
  const ms = MILESTONES.map(m => `<div class="${S.milestones[m.id] ? 'done' : ''}">${S.milestones[m.id] ? L('達成', 'Done') : L('未達成', '—')}　${m.name}</div>`).join('');
  return `<div class="ms">${ms}</div><p class="fine">${L('到達点は任務ごとに数え直す。前の任務の結末は「任務」に残る。', 'Milestones reset each mission. Past endings are kept under Missions.')}</p>`;
};
// 苗の選択パネル：「売値」→「収穫量」（火星では売らない）
{ const _op = openPicker; openPicker = function (i) { const r = _op(i); const c = $('picker'); if (c) c.innerHTML = c.innerHTML.replace(/<dt>売値<\/dt>/g, '<dt>収穫量</dt>'); return r; }; }
// 豆知識：お金・売り買いの話を外す（火星では売らない・買わない）。お金の話だけの項目は丸ごと外し、混じっている文は文ごと消す
{ for (let i = TIPS.length - 1; i >= 0; i--) if (['elec', 'hobbymoney', 'channel', 'robot', 'labor', 'goldfish', 'cover'].includes(TIPS[i].id)) TIPS.splice(i, 1);
  const JA = /円|¥|売|買|電気代|水道代|直売|ご近所|引き取|小遣い|評判/, EN = /\byen\b|¥|\bsell|\bsold\b|\bbuy|\bbought\b|\bprice|electricity bill|water bill|power bill|neighbo|allowance|reputation|\bshop\b/i;
  const scrub = s => { if (typeof s !== 'string') return s; if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(s)) return (s.match(/[^。]*。|[^。]+$/g) || []).filter(x => !JA.test(x)).join(''); return (s.match(/[^.!?]*[.!?]+(\s+|$)|[^.!?]+$/g) || []).filter(x => !EN.test(x)).join('').trim(); }; // 古いSafariは後読みの正規表現を読めないので使わない
  for (const t of TIPS) for (const k of Object.keys(t)) if (k !== 'id' && k !== 'cat') t[k] = scrub(t[k]); }

// 魚の説明カードの見出し「売れる」→「食べ頃」、豆知識の分類「お金…」→「資源と食料」
for (const t of TIPS) if (t.cat && /お金|Money|money/.test(t.cat)) t.cat = L('資源と食料', 'Resources and food');
TIP_CATS.length = 0; TIP_CATS.push(...new Set(TIPS.map(t => t.cat))); // 分類の一覧を作り直す（空の「お金」を消す）
{ const _fc = fishCard; fishCard = function (sp) { return String(_fc(sp)).replace('<dt>売れる</dt>', '<dt>食べ頃</dt>').replace('<dt>Sells</dt>', '<dt>Eating size</dt>'); }; }
