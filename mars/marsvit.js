// ===== ビタミン：保存食のビタミン（C・B1など）は時間とともに壊れる。生鮮の作物がそれを埋める。カロリーとは別の軸 =====
// 単位は「1人1ソルぶんの必要量」。体の貯え（ソル数）は最初60、最大90。0になると壊血病が進み、1で任務終了
const VIT = { perKg: { lettuce: 3, chard: 10, basil: 6, tomato: 4.5, potato: 2.5 }, fishPerKg: 0.3, store0: 60, storeMax: 90, decay: 0.95, rationEnd: 0.6, sevUp: 1 / 50, sevDown: 1 / 25 };
// クレソンは外す（冷水を好み、27℃のティラピアの水と合わない）
delete PLANT.cress; if (typeof PLANT_EN === 'object') delete PLANT_EN.cress;
for (let i = TIPS.length - 1; i >= 0; i--) if (TIPS[i].id === 'cress') TIPS.splice(i, 1);
function vitOf(S) { if (!S.vit) S.vit = { store: VIT.store0, pantry: 0, sev: 0, lastSol: null, rationV: 1, fresh7: [], warned: 0 }; return S.vit; }
function vitFix(S) { if (!S) return; vitOf(S); S.plants.forEach((p, i) => { if (p && p.sp === 'cress') p.sp = 'chard'; }); }
if (typeof S === 'object' && S) vitFix(S);
{ const _new = newGame; newGame = function () { const S = _new(); vitFix(S); return S; }; }
{ const _h = harvest; harvest = function (S, i) { const p = S.plants[i], sp = p && p.sp, v0 = S.galley.veg; const r = _h(S, i); if (!r && sp) { const kg = S.galley.veg - v0; vitOf(S).pantry += kg * (VIT.perKg[sp] || 1); } return r; }; }
{ const _s = sellFishById, _b = sellBigFish;
  sellFishById = function (S, id) { const f0 = S.galley.fish; const r = _s(S, id); if (!r) vitOf(S).pantry += (S.galley.fish - f0) * VIT.fishPerKg; return r; };
  sellBigFish = function (S) { const f0 = S.galley.fish; const r = _b(S); if (!r) vitOf(S).pantry += (S.galley.fish - f0) * VIT.fishPerKg; return r; }; }
function rationVit(S) { return 1 - (1 - VIT.rationEnd) * Math.min(1, solOf(S) / 780); } // 保存食のビタミンの残り具合（780ソルで4割減る）
function vitSol(S) {
  const V = vitOf(S), sol = solOf(S); if (V.lastSol === sol) return; V.lastSol = sol;
  const crew = MARS_ECON.crew, F = S.rations || {}, rv = rationVit(S), fromRation = (F.ration || 1) * rv;
  V.rationV = rv; V.pantry *= VIT.decay;                                        // 生鮮は日に5%ずつ傷む
  const want = Math.max(0, 1.3 - fromRation) * crew, eat = Math.min(V.pantry, want); V.pantry -= eat;
  const intake = fromRation + eat / crew; V.fresh7.push(eat / crew); if (V.fresh7.length > 7) V.fresh7.shift();
  V.store = Math.max(0, Math.min(VIT.storeMax, V.store + intake - 1));
  if (V.store <= 0) V.sev = Math.min(1, V.sev + VIT.sevUp); else if (V.store > 15) V.sev = Math.max(0, V.sev - VIT.sevDown);
  if (V.store < 20 && V.warned < 1) { V.warned = 1; addLog(S, L(`乗員のビタミンの貯えが${Math.round(V.store)}ソル分まで減った。保存食のビタミンは日ごとに壊れている。生の葉物が要る。`, `Crew vitamin reserve down to ${Math.round(V.store)} sols. The stored food is losing its vitamins. Fresh greens are needed.`), 'warn'); }
  if (V.sev > 0.3 && V.warned < 2) { V.warned = 2; addLog(S, L('歯ぐきからの出血、傷が治らない、だるさ。壊血病の初期症状が出ている。', 'Bleeding gums, wounds that will not close, fatigue. Early scurvy.'), 'bad'); }
  if (V.sev > 0.7 && V.warned < 3) { V.warned = 3; addLog(S, L('壊血病が進んでいる。作業の手が止まり始めた。', 'Scurvy is advancing. Work is starting to stall.'), 'bad'); }
  if (V.store > 40 && V.warned > 0 && V.sev === 0) V.warned = 0;
  if (V.sev >= 1 && !F.collapsed) { F.collapsed = true; S.vitCollapse = true; addLog(S, L('壊血病で乗員が動けなくなった。農場は止まる。', 'Scurvy has put the crew down. The farm stops.'), 'bad'); }
}
{ const _tick = tick; tick = function (S) { _tick(S); if (Math.floor(hourOf(S)) === 20) vitSol(S); }; }
// 計器（ECLSSボードの最下段）と帳簿・助言
{ const _b = drawEclssBoard; drawEclssBoard = function () { _b(); const B = BOARD.eclss, V = vitOf(S); const x0 = B.x + 4, y0 = B.y + 17 + 3 * 36; ctx.fillStyle = '#121416'; ctx.fillRect(x0, y0, B.w - 8, 22); const loss = crewLoss(S), col = V.sev > 0 ? BCOL.bad : V.store < 20 ? BCOL.warn : BCOL.good;
  ctx.font = '700 7px ui-monospace, Menlo, monospace'; ctx.fillStyle = loss > 9 ? BCOL.bad : loss > 5 ? BCOL.warn : BCOL.ink; ctx.fillText(`CREW ${loss > 0.05 ? '−' : ''}${loss.toFixed(1)} kg`, x0 + 6, y0 + 14); ctx.fillStyle = col; ctx.fillText(V.sev > 0 ? `VIT 0 · SCURVY ${Math.round(V.sev * 100)}%` : `VIT ${Math.round(V.store)} sol`, x0 + 86, y0 + 14);
  ctx.fillStyle = BCOL.ink; ctx.textAlign = 'right'; ctx.fillText(`FEED ${((S.inv.feed || 0) / 1000).toFixed(1)} kg`, x0 + B.w - 14, y0 + 14); ctx.textAlign = 'left'; }; }
{ const _fin = finPane; finPane = function () { const h = _fin(), V = vitOf(S), f7 = V.fresh7.length ? V.fresh7.reduce((a, b) => a + b, 0) / V.fresh7.length : 0;
  const card = `<div><div class="k">${L('ビタミンの貯え', 'Vitamin reserve')}</div><div class="v" style="color:${V.sev > 0 ? 'var(--bad)' : V.store < 20 ? 'var(--warn)' : 'var(--good)'}">${V.sev > 0 ? L(`壊血病 ${Math.round(V.sev * 100)}%`, `scurvy ${Math.round(V.sev * 100)}%`) : L(`${Math.round(V.store)} ソル分`, `${Math.round(V.store)} sols`)}</div></div><div><div class="k">${L('保存食のビタミン残り', 'Vitamins left in stored food')}</div><div class="v">${Math.round(V.rationV * 100)} %</div></div><div><div class="k">${L('生鮮から（7ソル平均）', 'From fresh food (7-sol avg)')}</div><div class="v">${Math.round(f7 * 100)} %</div></div>`;
  return h.replace('<div class="finsum">', '<div class="finsum">' + card).replace('</div>\n    <p class="fine">', `</div>\n    <p class="fine">${L('ビタミンは保存食の中で日ごとに壊れていく（780ソルで4割減る）。生の葉物とトマトが埋める。チャードとバジルが濃く、レタスは薄い。収穫物は日に5%ずつ傷む。', 'Vitamins in the stored food break down day by day (down 40% by sol 780). Fresh greens and tomatoes fill the gap. Chard and basil are dense; lettuce is thin. Harvests lose 5% a day.')}</p>\n    <p class="fine">`); }; }
{ const _todo = todoItems; todoItems = function () { const out = _todo(), V = vitOf(S);
  if (V.sev > 0) out.unshift({ cls: 'urgent', t: L(`壊血病 ${Math.round(V.sev * 100)}%`, `Scurvy ${Math.round(V.sev * 100)}%`), why: L('ビタミンの貯えが尽きた。チャード・バジル・トマトを収穫して食卓へ。上段と中段の一部を葉物に回す。', 'The vitamin reserve is gone. Harvest chard, basil and tomatoes to the galley. Give part of the upper and middle tiers to greens.') });
  else if (V.store < 25) out.push({ cls: 'warn', t: L(`ビタミンの貯え ${Math.round(V.store)}ソル分`, `Vitamin reserve ${Math.round(V.store)} sols`), why: L('保存食のビタミンが減っている。生の葉物が足りない。', 'The stored food is losing vitamins and fresh greens are short.') });
  const greens = S.plants.filter(p => p && ['lettuce', 'chard', 'basil', 'tomato'].includes(p.sp)).length; if (greens === 0 && S.plants.some(Boolean) && solOf(S) > 20) out.push({ cls: 'info', t: L('葉物が植わっていない', 'No greens planted'), why: L('カロリーは芋で足りても、ビタミンは保存食の中で壊れていく。数か月後に効いてくる。', 'Potatoes cover calories, but the vitamins in stored food are breaking down. It shows up in a few months.') });
  return out; }; }
if (typeof THRESH !== 'undefined') THRESH.push(['VIT<20', S => vitOf(S).store < 20, L('ビタミンの貯えが20ソル分を切った', 'Vitamin reserve under 20 sols'), 'warn'], ['SCURVY', S => vitOf(S).sev > 0, L('壊血病が始まった', 'Scurvy began'), 'bad']);
