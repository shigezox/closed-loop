// ===== リンとバイオリアクター（MELiSSA の C-I 区画にあたる）=====
// 餌のリンは、溶けて水に出るのが15%、フンと一緒に固形物（汚泥）に行くのが60%、残りは魚の体。
// 水の中のリンだけでは作物が足りず、育ちが鈍る。汚泥・野菜の残渣・乗員の排泄物を嫌気性の高温菌で分解すると、リンとカリウムと窒素が液肥として戻る。電力を食い、18ソルかけて溶ける
const BIO = { feedP: 10, dissolved: 0.12, toSludge: 0.63, P0: 1500, Pmin: 0.25, Phalf: 5, cap: 20, solsToDigest: 18, kwhPerSol: 0.6, yieldP: 0.6, fecesKg: 0.15, fecesP: 150, residueFrac: 0.35, Pmax: 10 };
function bioOf(S) { if (!S.bio) S.bio = { on: false, kg: 0, P: 0, readyP: 0, readyK: 0, readyN: 0, sludgeKg: 0, sludgeP: 0, resKg: 0, resP: 0, fecKg: 0, fecP: 0 }; if (S.P == null) S.P = BIO.P0; return S.bio; }
function Pc(S) { return (S.P || 0) / S.vol; } // mg/L（PO4-P）
function plantP(sp) { return ((PLANT[sp] && PLANT[sp].nNeed) || 500) / 6; } // 1株が育ちきるまでに吸うリン(mg)。窒素の約1/6
{ const _tick = tick; tick = function (S) {
  const B = bioOf(S), feed0 = (S.inv.feed || 0) + (S.feederStock || 0), g0 = S.plants.map(p => p ? p.g : 0);
  _tick(S);
  // 餌から：溶けた分は水へ、固形分は分離器の汚泥へ
  const fed = Math.max(0, feed0 - ((S.inv.feed || 0) + (S.feederStock || 0)));
  if (fed > 0 && fed < 500) { S.P += fed * BIO.feedP * BIO.dissolved; B.sludgeP += fed * BIO.feedP * BIO.toSludge; B.sludgeKg += fed * 0.004; }
  // 作物：育った分だけリンを吸う。足りなければ育ちが鈍る
  const f = Math.max(BIO.Pmin, Math.min(1, Pc(S) / BIO.Phalf));
  S.plants.forEach((p, i) => { if (!p) return; const dg = p.g - g0[i]; if (dg <= 0) return; const real = dg * f; p.g = g0[i] + real; const need = real * plantP(p.sp); S.P = Math.max(0, S.P - need); p.pLow = f < 0.7; });
  S.pFactor = f;
  // pHが7前後ではリン酸はカルシウムと結びついて沈む。10mg/Lを超えた分は少しずつ汚泥へ
  { const pc = Pc(S); if (pc > BIO.Pmax) { const out = (pc - BIO.Pmax) * S.vol * 0.02; S.P -= out; B.sludgeP += out; } }
  // 乗員の排泄物（毎ソル、収集器へ）。30ソルぶんを超えると古い物は乾燥して保管庫へ（栄養は失われる）
  if (Math.floor(hourOf(S)) === 7) { B.fecKg = Math.min(BIO.fecesKg * 4 * 30, B.fecKg + BIO.fecesKg * 4); B.fecP = Math.min(BIO.fecesP * 4 * 30, B.fecP + BIO.fecesP * 4); }
  // リアクター：1ソルに中身の1/18が溶けて液肥になる。高温（55℃）を保つのに電力を使い、節電中は止まる
  if (B.on && Math.floor(hourOf(S)) === 12 && B.kg > 0.01) { if (S.outage) { B.stalled = true; } else { B.stalled = false; const k = 1 / BIO.solsToDigest, dP = B.P * k, dKg = B.kg * k; B.P -= dP; B.kg -= dKg; B.readyP += dP * BIO.yieldP; B.readyK += dP * 1.4; B.readyN += dP * 1.2; S.kwhToday = (S.kwhToday || 0) + BIO.kwhPerSol; } }
  // 「WASTE COLLECTOR · IN USE」：朝に短く点く
  { const h = hourOf(S); S.wcUse = h >= 6 && h < 9 && ((solOf(S) * 7 + Math.floor(h)) % 5 === 0); }
}; }
// 汚泥を抜く（火星版）：水は捨てない。分離器の円錐から濃い汚泥だけを袋に取る
vacuumGravel = function (S) { const B = bioOf(S); if ((S.waste || 0) < 0.05 && (S.bedSolids || 0) < 0.05 && B.sludgeKg < 0.05) return L('汚泥はほとんど溜まっていません。', 'Hardly any sludge yet.');
  S.wFood = (S.wFood || 0) * 0.3; S.wPoop = (S.wPoop || 0) * 0.3; S.waste = Math.max(0, S.wFood + S.wPoop); S.food *= 0.7; S.bedSolids = (S.bedSolids || 0) * 0.2; S.cloud = (S.cloud || 0) * 0.85;
  B.bagKg = (B.bagKg || 0) + B.sludgeKg; B.bagP = (B.bagP || 0) + B.sludgeP; B.sludgeKg = 0; B.sludgeP = 0; S.stats.vacs = (S.stats.vacs || 0) + 1;
  addLog(S, L(`分離器の汚泥を抜いた。袋に ${(B.bagKg || 0).toFixed(1)}kg（リン ${((B.bagP || 0) / 1000).toFixed(2)}g）。リアクターに入れれば戻る。`, `Drained the separator. ${(B.bagKg || 0).toFixed(1)} kg in the bag (${((B.bagP || 0) / 1000).toFixed(2)} g P). The bioreactor can return it.`), 'info'); return null; };
// 収穫の残渣（芋の茎葉・外葉など）
{ const _h = harvest; harvest = function (S, i) { const p = S.plants[i], sp = p && p.sp, g = p ? Math.min(1, p.g) : 0; const r = _h(S, i); if (!r && sp) { const B = bioOf(S); B.resKg += (sp === 'potato' ? 0.6 : 0.08) * g; B.resP += plantP(sp) * g * BIO.residueFrac; } return r; }; }
{ const _u = uproot; uproot = function (S, i) { const p = S.plants[i], sp = p && p.sp, g = p ? Math.min(1, p.g) : 0; const r = _u(S, i); if (sp) { const B = bioOf(S); B.resKg += (sp === 'potato' ? 0.6 : 0.1) * g; B.resP += plantP(sp) * g; } return r; }; }
// 操作
function bioLoad(S, what) { const B = bioOf(S), room = BIO.cap - B.kg; if (room < 0.05) return L('リアクターがいっぱいです。', 'The reactor is full.');
  const src = { sludge: ['bagKg', 'bagP'], residue: ['resKg', 'resP'], feces: ['fecKg', 'fecP'] }[what]; const kg = B[src[0]] || 0; if (kg < 0.01) return L('入れる物がありません。', 'Nothing to load.');
  const k = Math.min(1, room / kg); B.kg += kg * k; B.P += (B[src[1]] || 0) * k; B[src[0]] -= kg * k; B[src[1]] = (B[src[1]] || 0) * (1 - k);
  rec(S, 'act', { sludge: L('汚泥をリアクターへ', 'Sludge into the reactor'), residue: L('残渣をリアクターへ', 'Residue into the reactor'), feces: L('排泄物をリアクターへ', 'Crew waste into the reactor') }[what], 'act'); return null; }
function bioToggle(S) { const B = bioOf(S); B.on = !B.on; rec(S, 'act', B.on ? L('リアクターを起動（55℃・0.6kWh/ソル）', 'Reactor on (55 °C · 0.6 kWh per sol)') : L('リアクターを止めた', 'Reactor off'), 'act'); return null; }
function bioReturn(S) { const B = bioOf(S); if (B.readyP < 1) return L('液肥はまだできていません。', 'No digestate yet.');
  // リンとカリウムは全部戻す。窒素は硝酸が250mg/Lを超えない分だけ戻し、残りはECLSSの処理系へ（魚を硝酸から守る）
  const no3now = C.no3(S) * N_TO_NO3, room = Math.max(0, (250 - no3now) / N_TO_NO3 * S.vol), n = Math.min(B.readyN, room), part = n < B.readyN;
  S.P += B.readyP; S.k += B.readyK; S.no3 += n; const g = B.readyP / 1000; B.readyP = B.readyK = B.readyN = 0;
  rec(S, 'act', L(`液肥を戻した（リン ${g.toFixed(2)}g${part ? '・窒素の一部はECLSSへ' : ''}）`, `Returned digestate (${g.toFixed(2)} g P${part ? '; part of the nitrogen sent to ECLSS' : ''})`), 'act'); return null; }
// ===== 絵：ラックDの右、床置きの保温タンク。のぞき窓に茶色いスラリー、ガス管がECLSSへ =====
const BIOR = { x: 1132, y: 330, w: 58, h: 136 };
function drawBioreactor(time) {
  const B = bioOf(S), R = BIOR, run = B.on && !S.outage && B.kg > 0.01, lvl = Math.min(1, B.kg / BIO.cap);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(R.x + R.w / 2, R.y + R.h + 4, R.w * 0.6, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#15181b'; ctx.fillRect(R.x + 6, R.y + R.h - 8, R.w - 12, 12);
  const g = ctx.createLinearGradient(R.x, 0, R.x + R.w, 0); g.addColorStop(0, '#8f959a'); g.addColorStop(0.35, '#d7dadc'); g.addColorStop(1, '#6d7277');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(R.x, R.y + 14, R.w, R.h - 20, 8); ctx.fill(); ctx.beginPath(); ctx.ellipse(R.x + R.w / 2, R.y + 16, R.w / 2, 12, 0, Math.PI, 0); ctx.fill();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(R.x + 1, R.y + 34 + i * 24, R.w - 2, 2); } // 保温ジャケットの帯
  // のぞき窓（縦長）：中身の高さと色
  const wx = R.x + 10, wy = R.y + 36, ww = 14, wh = 70; ctx.fillStyle = '#1c1f22'; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4); ctx.fillStyle = '#0d0f10'; ctx.fillRect(wx, wy, ww, wh);
  if (lvl > 0) { const sh = wh * lvl; ctx.fillStyle = '#5a3f22'; ctx.fillRect(wx, wy + wh - sh, ww, sh); if (run) { ctx.fillStyle = 'rgba(220,190,140,.5)'; for (let i = 0; i < 4; i++) { const ph = (time * 0.4 + i * 0.27) % 1; ctx.beginPath(); ctx.arc(wx + 3 + (i * 3.1) % (ww - 6), wy + wh - ph * sh, 0.9, 0, 7); ctx.fill(); } } }
  // 温度表示と状態ランプ
  ctx.fillStyle = '#121416'; ctx.fillRect(R.x + 28, R.y + 40, 24, 14); ctx.fillStyle = run ? '#ffb04a' : '#5f656a'; ctx.font = '700 7px ui-monospace, Menlo, monospace'; ctx.fillText(run ? '55°C' : B.on && S.outage ? 'HOLD' : 'OFF', R.x + 30, R.y + 50);
  ctx.fillStyle = B.readyP >= 1 ? '#9fe3b1' : '#2c3034'; ctx.beginPath(); ctx.arc(R.x + 40, R.y + 64, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = '#8a9096'; ctx.font = '700 4.5px ui-monospace, Menlo, monospace'; ctx.fillText('READY', R.x + 30, R.y + 74);
  // ガス管（ECLSSへ）
  ctx.strokeStyle = '#6d7277'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(R.x + R.w / 2, R.y + 6); ctx.lineTo(R.x + R.w / 2, R.y - 30); ctx.lineTo(R.x + R.w - 4, R.y - 30); ctx.lineTo(R.x + R.w - 4, 300); ctx.stroke();
  ctx.fillStyle = '#1c1f22'; ctx.fillRect(R.x + 2, R.y + R.h - 30, R.w - 4, 11); ctx.fillStyle = '#e6e8ea'; ctx.font = '800 5.5px ui-monospace, Menlo, monospace'; ctx.textAlign = 'center'; ctx.fillText('C-I BIOREACTOR', R.x + R.w / 2, R.y + R.h - 22); ctx.textAlign = 'left';
  if (B.readyP >= 300) badge(R.x + R.w / 2, R.y - 4, 'good', time, '✓', { title: L('液肥ができている', 'Digestate ready'), why: L(`リン ${(B.readyP / 1000).toFixed(2)}g・カリウム・窒素。ループに戻すと作物が吸える。`, `${(B.readyP / 1000).toFixed(2)} g P plus K and N. Return it to the loop for the crops.`), items: [{ a: 'bioret', label: L('液肥をループに戻す', 'Return digestate to the loop'), cls: 'primary' }] });
}
{ const _bf = drawFilters; drawFilters = function (time) { _bf(time); drawBioreactor(time); }; }
function bioMenu(q) { const B = bioOf(S); const left = B.kg > 0.01 ? Math.ceil(Math.log(0.1) / Math.log(1 - 1 / BIO.solsToDigest)) : 0;
  const head = L(`バイオリアクター・中身 ${B.kg.toFixed(1)}/${BIO.cap}kg・${B.on ? (S.outage ? '節電で停止中' : '55℃で稼働') : '停止'}`, `Bioreactor · ${B.kg.toFixed(1)}/${BIO.cap} kg · ${B.on ? (S.outage ? 'held (load shed)' : 'running at 55 °C') : 'off'}`);
  sceneMenu(head, [
    { a: 'biotoggle', label: B.on ? L('止める', 'Turn off') : L('起動する（電力 0.6kWh/ソル）', 'Turn on (0.6 kWh per sol)'), cls: !B.on && B.kg > 0.5 ? 'primary' : '' },
    { a: 'bioret', label: L('液肥をループに戻す', 'Return digestate to the loop'), sub: L(`リン ${(B.readyP / 1000).toFixed(2)}g`, `${(B.readyP / 1000).toFixed(2)} g P`), dis: B.readyP < 1, cls: B.readyP >= 300 ? 'primary' : '' },
    { a: 'bioload', id: 'sludge', label: L('汚泥の袋を入れる', 'Load the sludge bag'), sub: L(`${(B.bagKg || 0).toFixed(1)}kg・リン ${((B.bagP || 0) / 1000).toFixed(2)}g`, `${(B.bagKg || 0).toFixed(1)} kg · ${((B.bagP || 0) / 1000).toFixed(2)} g P`), dis: (B.bagKg || 0) < 0.01 },
    { a: 'bioload', id: 'residue', label: L('収穫の残渣を入れる', 'Load harvest residue'), sub: L(`${B.resKg.toFixed(1)}kg・リン ${(B.resP / 1000).toFixed(2)}g`, `${B.resKg.toFixed(1)} kg · ${(B.resP / 1000).toFixed(2)} g P`), dis: B.resKg < 0.01 },
    { a: 'bioload', id: 'feces', label: L('乗員の排泄物を入れる', 'Load crew waste'), sub: L(`収集器 ${B.fecKg.toFixed(1)}kg・リン ${(B.fecP / 1000).toFixed(2)}g`, `collector ${B.fecKg.toFixed(1)} kg · ${(B.fecP / 1000).toFixed(2)} g P`), dis: B.fecKg < 0.01 },
    { a: 'tip', id: 'biofilter', label: L('リアクターについて', 'About the reactor') }], q);
  MENU.rebuild = () => bioMenu(q); }
{ const _tap = sceneTap; sceneTap = function (q) { if (!BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13) && q.x >= BIOR.x - 4 && q.x <= BIOR.x + BIOR.w + 4 && q.y >= BIOR.y - 30 && q.y <= BIOR.y + BIOR.h) return bioMenu(q); return _tap(q); }; }
// ===== 計器：水質ボードの Fe をリンと鉄に。ECLSSボードの下に WASTE COLLECTOR =====
{ const _w = drawWaterBoard; drawWaterBoard = function (time, hr) { _w(time, hr); const B = BOARD.water, tw = (B.w - 16) / 3, x = B.x + 4 + (tw + 4), y = B.y + 17 + 2 * 36, p = Pc(S), fe = C.fe(S);
  ctx.fillStyle = '#121416'; ctx.fillRect(x, y, tw, 32); const col = p < 1.5 ? BCOL.bad : p < 3 ? BCOL.warn : BCOL.good; if (col === BCOL.bad) { ctx.fillStyle = BCOL.bad; ctx.fillRect(x, y, 2, 32); }
  ctx.fillStyle = BCOL.mute; ctx.font = '700 5px ui-monospace, Menlo, monospace'; ctx.fillText(L('リン  PO4-P', 'PO4-P'), x + 4, y + 8); ctx.fillStyle = col; ctx.font = '700 10px ui-monospace, Menlo, monospace'; ctx.fillText(p.toFixed(1), x + 4, y + 19);
  ctx.fillStyle = '#5f656a'; ctx.font = '600 4.5px ui-monospace, Menlo, monospace'; ctx.fillText(`mg/L · Fe ${fe.toFixed(2)}`, x + 4, y + 29); }; }
{ const _e = drawEclssBoard; drawEclssBoard = function () { _e(); if (!S.wcUse) return; const B = BOARD.eclss; ctx.fillStyle = '#121416'; ctx.fillRect(B.x + 4, B.y + B.h + 8, 96, 10); ctx.fillStyle = '#ffb04a'; ctx.font = '700 6px ui-monospace, Menlo, monospace'; ctx.fillText('WASTE COLLECTOR · IN USE', B.x + 7, B.y + B.h + 15); }; }
// 帳簿・通信
{ const _todo = todoItems; todoItems = function () { const out = _todo(), B = bioOf(S), p = Pc(S);
  if (p < 1.5 && S.plants.some(Boolean)) out.unshift({ cls: 'warn', t: L(`リンが足りない（${p.toFixed(1)}mg/L）`, `Phosphorus low (${p.toFixed(1)} mg/L)`), why: L('葉の裏が紫がかり、育ちが鈍っている。餌のリンの大半は汚泥に行く。汚泥をバイオリアクターで分解して液肥を戻す。', 'Leaf undersides turn purple and growth slows. Most feed phosphorus ends up in the sludge. Digest it in the bioreactor and return the liquid.') });
  if (B.readyP >= 300) out.push({ cls: 'good', t: L('液肥ができている', 'Digestate ready'), why: L(`リン ${(B.readyP / 1000).toFixed(2)}g。バイオリアクターをタップして戻す。`, `${(B.readyP / 1000).toFixed(2)} g P. Tap the bioreactor to return it.`) });
  if ((B.bagKg || 0) > 1.5) out.push({ cls: 'info', t: L(`汚泥の袋 ${(B.bagKg || 0).toFixed(1)}kg`, `Sludge bag ${(B.bagKg || 0).toFixed(1)} kg`), why: L('リアクターに入れればリンが戻る。', 'Load it into the reactor to get the phosphorus back.') });
  return out; }; }
if (typeof THRESH !== 'undefined') THRESH.push(['P<1.5', S => Pc(S) < 1.5, L('リンが1.5mg/Lを切った（作物の育ちが鈍る）', 'Phosphorus under 1.5 mg/L (crops slow down)'), 'warn']);
if (typeof S === 'object' && S) bioOf(S);
{ const _new = newGame; newGame = function () { const S = _new(); bioOf(S); return S; }; }
