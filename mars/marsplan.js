// ===== 最初の週の作業計画：地球の支援チームが、最初の数ソルにやることを順に送ってくる（説明の画面は出さない。通信として届く）=====
// 済んでいる項目は送らない。届いたら「通信」に未読が付き、最初の1通だけ通信の欄を開く（横画面）
const PLAN = [
  { h: 3, id: 'plant', skip: S => S.plants.filter(Boolean).length >= 24,
    t: ['作業計画 1：ラックに植える', 'Plan 1: plant the racks'],
    why: ['下段と中段にジャガイモ、上段に葉物。空いたポットを押すと段ごとに植えられる。芋は90ソル前後でカロリーに、葉物は30ソルほどでビタミンになる。', 'Potatoes on the lower and middle tiers, greens on top. Tap an empty pot to plant the whole tier. Potatoes give calories around sol 90; greens give vitamins in about 30 sols.'] },
  { h: 9, id: 'feed', t: ['作業計画 2：魚の餌は給餌器が出す', 'Plan 2: the feeder feeds the fish'],
    why: ['壁の計器 FEEDER の残りだけ見ておけ。少なくなったらタンクの上の給餌器に足す。餌の袋は積み荷（マニフェスト）から出す。', 'Just watch FEEDER on the wall board. When it runs low, top up the feeder above the tank. Feed bags come out of the manifest.'] },
  { h: 30, id: 'n', t: ['作業計画 3：窒素', 'Plan 3: nitrogen'],
    why: ['作物の肥料は、魚のフンと乗員の尿から回収した窒素。NO3 が40を切ったら、タンク横のろ過列（MBBR）を押して回収窒素を足す。', "Crop fertilizer is fish waste plus nitrogen recovered from crew urine. If NO3 drops below 40, tap the filtration train (MBBR) next to the tank and dose recovered N."] },
  { h: 54, id: 'board', t: ['作業計画 4：毎朝、壁の計器を見る', 'Plan 4: read the wall boards every morning'],
    why: ['DO（酸素）・NH3・NO2 が白か緑なら良し。黄色や赤が出たら、こちらからも連絡する。数字を押すと大きく見られる。', 'DO, NH3 and NO2 white or green means fine. Amber or red, and we will call too. Tap a board to enlarge it.'] },
  { h: 100, id: 'clock', t: ['作業計画 5：備蓄の時計', 'Plan 5: the ration clock'],
    why: ['右上の「備蓄 ○ソル分」は、便が来るまで（780ソル）より短い。差を農場で埋める。最初の芋が採れるまでは配給が自動で少し絞られる。体重の落ちは乗員の顔と ECLSS の CREW に出る。', "Top right, 'stores: N sols' is shorter than the 780 sols to resupply. The farm covers the gap. Until the first potatoes, rations are trimmed automatically. Weight loss shows on the crew's faces and CREW on the ECLSS board."] },
  { h: 190, id: 'harvest', skip: S => (S.stats && S.stats.harvested) > 0, t: ['作業計画 6：採ったら植え直す', 'Plan 6: harvest and replant'],
    why: ['葉物が育ったら、段の札（T1〜T3）を押してまとめて収穫し、空いた所に植え直す。株は48。どこに何を植えるかが、この任務の判断になる。', 'When the greens are ready, tap the tier tag (T1–T3) to harvest the tier and replant. 48 plants. What goes where is the call that decides this mission.'] },
];
function planTick(S) { if (!S || !S.mars || S.gameOver || !S.briefed) return; const Cm = commsOf(S); Cm.plan = Cm.plan || {}; const t0 = Cm.planT0 != null ? Cm.planT0 : (Cm.planT0 = S.t);
  for (const p of PLAN) { if (Cm.plan[p.id] || S.t - t0 < p.h) continue; Cm.plan[p.id] = 1; if (p.skip && p.skip(S)) continue;
    const at = S.t + 2 * lightMin(S) / 60 + 0.3; Cm.q.push({ id: ++Cm.seq, t: L(p.t[0], p.t[1]), why: L(p.why[0], p.why[1]), cls: 'info', sent: S.t, at, read: false, sol: solOf(S), plan: p.id }); } }
{ const _tick = tick; tick = function (S) { _tick(S); planTick(S); }; }
// 最初の作業計画が届いたら、1回だけ通信の欄を開く（縦画面は自分の欄に出るので開かない）
{ const _render = renderAll; renderAll = function (force) { _render(force); try { if (!S || !S.mars || !S.comms || S.comms.planOpened) return; const m = S.comms.q.find(x => x.plan === 'plant' && x.at <= S.t); if (!m) return; S.comms.planOpened = true;
  if (!(typeof V2 !== 'undefined' && V2.on) && typeof openSheet === 'function' && curSheet !== 'todo') openSheet('todo'); } catch (e) {} }; }
