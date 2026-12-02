// ===== タンク02：普段は空の予備。回収水300Lで満たすとループAにつながり、水量が倍になる。電力と回収水を払う =====
// 物理：水質（アンモニア・亜硝酸・硝酸・KH）は「量」で持っているので、きれいな水を足すと濃度は約半分。KHも薄まりpHが下がる。新しい水は室温で、全体の水温も下がる
const T2 = { L: 300, fillH: 8, wExtra: 50, reserve0: 450, reserveMin: 100, reserveMax: 600, recoverPerSol: 4, densLimit: 35 };
function t2(S) { if (!S.t2) S.t2 = { state: 'dry', fill: 0 }; if (S.h2oReserve == null) S.h2oReserve = T2.reserve0; return S.t2; }
function tankOf(f) { return f.tank === 2 ? 2 : 1; }
function fishIn(S, k) { return S.fish.filter(f => !f.dead && tankOf(f) === k); }
function densityOf(S, k) { return fishIn(S, k).reduce((a, f) => a + f.w, 0) / 1000 / (T2.L / 1000); } // kg/m3（各タンク300L）
function t2Open(S) {
  const T = t2(S); if (T.state !== 'dry') return L('タンク02はもう開いています。', 'Tank 02 is already open.');
  if (S.h2oReserve - T2.L < T2.reserveMin) return L(`回収水が足りません（${Math.round(S.h2oReserve)}L・乗員の飲み水${T2.reserveMin}Lは残す）。`, `Not enough recovered water (${Math.round(S.h2oReserve)} L; ${T2.reserveMin} L is held for the crew).`);
  T.state = 'filling'; T.fill = 0; S.h2oReserve -= T2.L; rec(S, 'act', L('タンク02を開けた（回収水300L）', 'Opened tank 02 (300 L recovered water)'), 'act');
  addLog(S, L(`タンク02に回収水を入れ始めた。${T2.fillH}時間で満ちてループAにつながる。水は室温で、緩衝も無い。全体の水温とpHが一時的に下がる。`, `Filling tank 02 with recovered water. It joins loop A in ${T2.fillH} hours. The water is at room temperature with no buffer, so loop temperature and pH will dip.`), 'info'); return null;
}
function t2Drain(S) {
  const T = t2(S); if (T.state !== 'open') return L('タンク02は開いていません。', 'Tank 02 is not open.');
  if (fishIn(S, 2).length) return L('先に02の魚を01へ戻してください。', 'Move the fish in 02 back to 01 first.');
  const k = (S.vol - T2.L) / S.vol; for (const key of ['tan', 'no2', 'no3', 'kh', 'fe', 'k']) S[key] *= k;
  S.cap -= T2.L; S.vol -= T2.L; T.state = 'dry'; S.h2oReserve = Math.min(T2.reserveMax, S.h2oReserve + T2.L * 0.95); S.kwhToday = (S.kwhToday || 0) + 1.5;
  rec(S, 'act', L('タンク02を空けた（水はECLSSで処理して回収水へ）', 'Drained tank 02 (water processed back to the reserve)'), 'act'); return null;
}
function moveFish(S, f, to) { if (!f || f.dead) return; if (to === 2 && t2(S).state !== 'open') return L('タンク02が開いていません。', 'Tank 02 is not open.'); f.tank = to; delete fishAnim[f.id]; return null; }
function t2Half(S) { if (t2(S).state !== 'open') return L('タンク02が開いていません。', 'Tank 02 is not open.'); const a = fishIn(S, 1).sort((x, y) => y.w - x.w); const n = Math.floor(a.length / 2); if (!n) return L('01に移せる魚がいません。', 'No fish in 01 to move.'); for (let i = 0; i < a.length; i++) if (i % 2 === 0 && i / 2 < n) moveFish(S, a[i], 2); rec(S, 'act', L(`魚を${n}匹 02へ移した`, `Moved ${n} fish to 02`), 'act'); return null; }
function t2Back(S) { const a = fishIn(S, 2); if (!a.length) return L('02に魚はいません。', 'No fish in 02.'); a.forEach(f => moveFish(S, f, 1)); rec(S, 'act', L(`02の魚${a.length}匹を01へ戻した`, `Moved ${a.length} fish back to 01`), 'act'); return null; }
function t2Fry(S) { if (t2(S).state !== 'open') return L('タンク02が開いていません。', 'Tank 02 is not open.'); const a = fishIn(S, 1).filter(f => f.w < 20); if (!a.length) return L('01に稚魚はいません。', 'No fry in 01.'); a.forEach(f => moveFish(S, f, 2)); rec(S, 'act', L(`稚魚${a.length}匹を02へ分けた`, `Separated ${a.length} fry into 02`), 'act'); return null; }
// 毎時：注水・電力・回収水の回復・過密
{ const _tick = tick; tick = function (S) { const T = t2(S);
  if (T.state === 'filling') { const add = T2.L / T2.fillH; const T0 = S.T, v0 = S.vol; S.cap += add; S.vol += add; S.T = (T0 * v0 + roomT(S) * add) / (v0 + add); T.fill += add; if (T.fill >= T2.L - 0.01) { T.state = 'open'; addLog(S, L('タンク02が満ちた。ループAは600Lになった。', 'Tank 02 is full. Loop A is now 600 L.'), 'info'); } }
  _tick(S);
  if (T.state !== 'dry' && !S.outage) S.kwhToday = (S.kwhToday || 0) + T2.wExtra / 1000; // 02の保温と散気
  if (Math.floor(hourOf(S)) === 0) S.h2oReserve = Math.min(T2.reserveMax, S.h2oReserve + T2.recoverPerSol);
  if (T.state !== 'open') for (const f of S.fish) if (f.tank === 2) f.tank = 1;
  for (const k of [1, 2]) { const d = densityOf(S, k); if (d > T2.densLimit) { const over = (d - T2.densLimit) / 10; for (const f of fishIn(S, k)) f.hp = Math.max(0, f.hp - 0.25 * over); S.DO = Math.max(0, S.DO - 0.04 * over); if (!S['crowd' + k] ) { S['crowd' + k] = true; addLog(S, L(`タンク0${k}が過密（${d.toFixed(0)}kg/m³）。魚が弱っている。`, `Tank 0${k} is overcrowded (${d.toFixed(0)} kg/m³). The fish are weakening.`), 'warn'); } } else if (d < T2.densLimit * 0.9) S['crowd' + k] = false; }
}; }
if (typeof THRESH !== 'undefined') THRESH.push(['CROWD1', S => densityOf(S, 1) > T2.densLimit, L('タンク01が過密になった', 'Tank 01 became overcrowded'), 'warn'], ['T2OPEN', S => t2(S).state !== 'dry', L('タンク02が開いた', 'Tank 02 opened'), 'info']);
// 稚魚は母親のいるタンクで生まれる（今は01に生まれる扱い。02に移した親からの子は02へ）
{ const _tick = tick; tick = function (S) { const n0 = S.fish.length, mothers = S.fish.filter(f => f.sex === 'f' && f.brood === 1 && tankOf(f) === 2).length; _tick(S); if (mothers && S.fish.length > n0) for (let i = n0; i < S.fish.length; i++) S.fish[i].tank = 2; }; }
// ===== 絵：02の外装の上に、開いていれば水と魚 =====
{ const _draw = drawTank; drawTank = function (time) {
  // 片方のタンクを描くと、もう片方の魚の泳ぎ（fishAnim）を「いない魚」として消してしまう。描いた後で戻す（消えると毎フレーム位置が飛んで暴れて見えた）
  const keepAnim = () => { const c = Object.assign({}, fishAnim); return () => { for (const id in c) if (!(id in fishAnim) && S.fish.some(f => f.id === id && !f.dead)) fishAnim[id] = c[id]; }; };
  const all = S.fish; let back = keepAnim(); S.fish = all.filter(f => tankOf(f) === 1);
  try { _draw(time); } finally { S.fish = all; back(); }
  const T = t2(S); if (T.state === 'dry') return;
  const V2 = M2.view[1], R2 = { x: 196, y: 338, w: 144, h: 116 }, saveR = Object.assign({}, TANK_RECT);
  const sv = [pellets, puffs, poops, splashes]; pellets = []; puffs = []; poops = []; splashes = [];
  const lvl = T.state === 'filling' ? T.fill / T2.L : 1;
  ctx.save(); ctx.beginPath(); ctx.arc(V2.cx, V2.cy, V2.r, 0, 7); ctx.clip();
  if (lvl < 1) { ctx.fillStyle = '#101416'; ctx.fillRect(V2.cx - V2.r, V2.cy - V2.r, V2.r * 2, V2.r * 2); ctx.beginPath(); ctx.rect(V2.cx - V2.r, V2.cy + V2.r - 2 * V2.r * lvl, V2.r * 2, 2 * V2.r * lvl); ctx.clip(); }
  back = keepAnim(); Object.assign(TANK_RECT, R2); S.fish = all.filter(f => tankOf(f) === 2);
  try { ctx.fillStyle = '#0b1b1f'; ctx.fillRect(R2.x, R2.y, R2.w, R2.h); tankBack(R2.x, R2.y, R2.w, R2.h, R2.y + 12, time); const origFeeder = S.eq.feeder, origPond = S.eq.pondfeeder; S.eq.feeder = false; S.eq.pondfeeder = false; try { ORIG_DRAWTANK(time); } finally { S.eq.feeder = origFeeder; S.eq.pondfeeder = origPond; } }
  finally { S.fish = all; back(); Object.assign(TANK_RECT, saveR); pellets = sv[0]; puffs = sv[1]; poops = sv[2]; splashes = sv[3]; ctx.restore(); }
  viewportGlass(V2);
  // 02の銘板を上書き
  const B = M2.tank[1]; ctx.fillStyle = '#e6e8e8'; ctx.fillRect(B.x + 14, B.y + B.h - 12, 140, 10); ctx.fillStyle = '#2c3034'; ctx.font = '700 6px ui-monospace, monospace';
  ctx.fillText(T.state === 'filling' ? `FILLING ${Math.round(lvl * 100)}%  ·  LOOP A` : `ON LOOP A  ·  n=${fishIn(S, 2).length}  ·  ${densityOf(S, 2).toFixed(0)} kg/m³`, B.x + 16, B.y + B.h - 4);
  for (const k of [1, 2]) if (densityOf(S, k) > T2.densLimit) badge(M2.view[k - 1].cx, M2.view[k - 1].cy - M2.view[k - 1].r - 8, 'warn', time, '!', { title: L(`タンク0${k}：過密`, `Tank 0${k}: overcrowded`), why: L(`${densityOf(S, k).toFixed(0)}kg/m³。35を超えると魚が弱り、酸素が足りなくなる。`, `${densityOf(S, k).toFixed(0)} kg/m³. Above 35 the fish weaken and oxygen runs short.`), items: [k === 1 && t2(S).state === 'open' ? { a: 't2half', label: L('半分を02へ移す', 'Move half to 02'), cls: 'primary' } : null, { a: 'sellfish', label: L('大きい魚を食卓へ', 'Send big fish to the galley') }].filter(Boolean) });
}; }
var ORIG_DRAWTANK = window.ORIG_DRAWTANK_SET;
// タンクカメラは01の魚だけ
{ const _cam = drawTankCam; drawTankCam = function (time) { const all = S.fish; S.fish = all.filter(f => tankOf(f) === 1); try { _cam(time); } finally { S.fish = all; } }; }
// ===== 操作：02をタップ／魚のメニュー =====
function t2Menu(q) { const T = t2(S), n2 = fishIn(S, 2).length, n1 = fishIn(S, 1).length;
  const head = T.state === 'dry' ? L(`タンク02・空（回収水 ${Math.round(S.h2oReserve)}L）`, `Tank 02 · dry (recovered water ${Math.round(S.h2oReserve)} L)`) : T.state === 'filling' ? L(`タンク02・注水中 ${Math.round(T.fill / T2.L * 100)}%`, `Tank 02 · filling ${Math.round(T.fill / T2.L * 100)}%`) : L(`タンク02・${n2}匹・${densityOf(S, 2).toFixed(0)}kg/m³`, `Tank 02 · ${n2} fish · ${densityOf(S, 2).toFixed(0)} kg/m³`);
  const items = T.state === 'dry' ? [{ a: 't2open', label: L('回収水300Lで満たしてループにつなぐ', 'Fill with 300 L recovered water and join the loop'), sub: L(`電力 +1.2kWh/ソル・水温とpHが一時的に下がる・水質は約半分に薄まる`, `+1.2 kWh per sol · temp and pH dip for a while · concentrations roughly halve`), cls: 'primary', dis: S.h2oReserve - T2.L < T2.reserveMin }]
    : T.state === 'filling' ? [{ a: 'noop', label: L('満ちるまで待つ', 'Wait until full'), cls: 'why' }]
    : [{ a: 't2half', label: L('01の魚を半分こちらへ', 'Move half of 01 here'), sub: L(`01は${n1}匹・${densityOf(S, 1).toFixed(0)}kg/m³`, `01 has ${n1} fish · ${densityOf(S, 1).toFixed(0)} kg/m³`), dis: n1 < 2 }, { a: 't2fry', label: L('01の稚魚をこちらへ分ける', 'Separate the fry from 01'), sub: L('20g未満の魚', 'fish under 20 g') }, { a: 't2back', label: L('02の魚を全部01へ戻す', 'Move all fish back to 01'), dis: !n2 }, { a: 't2drain', label: L('02を空ける（水は回収水へ戻す）', 'Drain 02 (water back to the reserve)'), sub: L('魚がいないときだけ・ECLSSの処理に1.5kWh', 'only when empty · 1.5 kWh to process'), dis: n2 > 0, cls: 'danger' }];
  MENU.rebuild = () => t2Menu(q); sceneMenu(head, items, q); }
{ const _tap = sceneTap; sceneTap = function (q) { const T2r = M2.tank[1]; if (!BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13) && !fishAt(q.x, q.y) && q.x >= T2r.x && q.x <= T2r.x + T2r.w && q.y >= T2r.y - 10 && q.y <= T2r.y + T2r.h && !inRect(q, BAG.x - 8, BAG.y - 12, BAG.w + 16, BAG.h + 16)) return t2Menu(q); return _tap(q); }; }
{ const _fm = fishMenu; fishMenu = function (f, q) { const build = () => { if (!S.fish.includes(f)) return closeMenu(); if (f.dead) return _fm(f, q); const sp = fishSp(f), ask = MENU.sellId === f.id, k = tankOf(f), open = t2(S).state === 'open';
    const SEP = L('・', ' · '); sceneMenu(`${L('ティラピア', 'Tilapia')} ${f.sex === 'm' ? L('オス', 'male') : L('メス', 'female')}${SEP}${f.w < 10 ? f.w.toFixed(1) : f.w.toFixed(0)}g${SEP}${L('元気', 'health ')}${Math.round(f.hp)}${SEP}${L('タンク', 'tank ')}0${k}${f.brood > 0 ? L('・口に稚魚', ' · brooding') : ''}`, [
      { a: 'sellask', id: f.id, label: ask ? L(`本当にさばく（可食部${fishPrice(f)}g）`, `Confirm: dress this fish (${fishPrice(f)} g edible)`) : L(`この魚を食卓へ（可食部${fishPrice(f)}g）`, `Send this fish to the galley (${fishPrice(f)} g edible)`), sub: ask ? L('もう一度押すと決まる', 'press again to confirm') : f.w < sp.sellMinW ? L('小さすぎる', 'too small') : '', dis: f.brood > 0, cls: ask ? 'primary' : '' },
      open ? { a: 'fishmove', id: f.id, label: k === 1 ? L('タンク02へ移す', 'Move to tank 02') : L('タンク01へ戻す', 'Move back to tank 01') } : null,
      { a: 'tip', id: 'tilapia', label: L('この魚について', 'About this fish') }], q); };
  MENU.rebuild = build; build(); }; }
// 帳簿・通信
{ const _todo = todoItems; todoItems = function () { const out = _todo(), T = t2(S), d1 = densityOf(S, 1);
  if (d1 > T2.densLimit * 0.85) out.unshift({ cls: d1 > T2.densLimit ? 'urgent' : 'warn', t: L(`タンク01の密度 ${d1.toFixed(0)}kg/m³`, `Tank 01 density ${d1.toFixed(0)} kg/m³`), why: T.state === 'dry' ? L('35を超えると魚が弱る。大きい魚を食卓へ回すか、タンク02を回収水で開けて半分移す。', 'Above 35 the fish weaken. Send big fish to the galley, or open tank 02 with recovered water and move half.') : L('35を超えると魚が弱る。タンク02へ半分移すか、大きい魚を食卓へ。', 'Above 35 the fish weaken. Move half to tank 02 or send big fish to the galley.'), a: T.state === 'open' ? 't2half' : undefined, go: T.state === 'open' ? L('半分を02へ', 'Half to 02') : undefined });
  return out; }; }
{ const _b = drawWaterBoard; drawWaterBoard = function (time, hr) { _b(time, hr); const B = BOARD.water; ctx.fillStyle = '#121416'; ctx.fillRect(B.x + 2, B.y + 1, 120, 11); ctx.fillStyle = BCOL.mute; ctx.font = '800 6px ui-monospace, Menlo, monospace'; ctx.fillText(`LOOP A · ${t2(S).state === 'dry' ? 'TANK 01' : 'TANK 01+02'}`, B.x + 6, B.y + 9); }; }
{ const _e = drawEclssBoard; drawEclssBoard = function () { _e(); const B = BOARD.eclss, x = B.x + 4 + 2 * (((B.w - 16) / 3) + 4), y = B.y + 17 + 36; ctx.fillStyle = '#121416'; ctx.fillRect(x, y + 22, (B.w - 16) / 3 - 2, 9); ctx.fillStyle = S.h2oReserve < 200 ? BCOL.warn : '#5f656a'; ctx.font = '600 4.5px ui-monospace, Menlo, monospace'; ctx.fillText(`${L("予備", "reserve")} ${Math.round(S.h2oReserve)} L`, x + 4, y + 29); }; }
if (typeof S === 'object' && S) t2(S);
{ const _new = newGame; newGame = function () { const S = _new(); t2(S); return S; }; }
