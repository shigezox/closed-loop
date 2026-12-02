// ===== 因果連鎖とゲームオーバー：物理が書いた分岐を、死の瞬間に言葉で読める。「別の手だったら」は同じ計算で本当に回して出す =====
const CHAIN_MAX = 360, SNAP_EVERY = 30, SNAP_KEEP = 6;
const MISSION_KEY = 'closed-loop-mars-missions';
function chainOf(S) { if (!S.chain) S.chain = []; return S.chain; }
function rec(S, kind, msg, cls) { const c = chainOf(S), sol = solOf(S), h = Math.floor(hourOf(S)); const last = c[c.length - 1]; if (last && last.msg === msg && sol - last.sol < 2) return; c.push({ sol, h, kind, msg, cls: cls || 'info' }); if (c.length > CHAIN_MAX) c.splice(20, c.length - CHAIN_MAX); }
// 1) 出来事ログの warn/bad はそのまま鎖に
{ const _log = addLog; addLog = function (S, msg, kind) { const r = _log(S, msg, kind); if (S && (kind === 'bad' || kind === 'warn')) rec(S, 'log', msg.replace(/　.*$/, '').slice(0, 80), kind); return r; }; }
// 2) 人の手：量の多い給餌・段の操作・ECLSS窒素・船外活動・魚を食卓へ
{ const _feed = feed; feed = function (S, g, auto) { const r = _feed(S, g, auto); if (!r && !auto && g >= 3) rec(S, 'act', `手で餌を${g}gやった（1回の目安を大きく超える）`, 'act'); return r; }; }
{ const _th = tierHarvest, _tp = tierPlant, _tc = tierClear; tierHarvest = function (S, b) { const n = tierReady(b).length; const r = _th(S, b); if (!r) rec(S, 'act', `ラック${'ABCD'[BEDS[b].rack]}${['下', '中', '上'][BEDS[b].tier]}段を収穫（${n}株）`, 'act'); return r; };
  tierPlant = function (S, b, sp) { const r = _tp(S, b, sp); if (!r) rec(S, 'act', `ラック${'ABCD'[BEDS[b].rack]}${['下', '中', '上'][BEDS[b].tier]}段に${PLANT[sp].short}を植えた`, 'act'); return r; };
  tierClear = function (S, b) { const r = _tc(S, b); if (!r) rec(S, 'act', `ラック${'ABCD'[BEDS[b].rack]}${['下', '中', '上'][BEDS[b].tier]}段を全部抜いた`, 'act'); return r; }; }
{ const _n = doseEclssN; doseEclssN = function (S) { const r = _n(S); if (!r) rec(S, 'act', 'ECLSSの回収窒素を入れた', 'act'); return r; }; }
{ const _c = cleanDust; cleanDust = function (S) { const r = _c(S); if (!r) rec(S, 'act', '船外活動で砂を払った', 'act'); return r; }; }
{ const _s = sellFishById; sellFishById = function (S, id) { const f = S.fish.find(x => x.id === id); const r = _s(S, id); if (!r && f) rec(S, 'act', `ティラピア${Math.round(f.w)}gを食卓へ`, 'act'); return r; }; }
// 3) しきい値をまたいだ瞬間（静かに始まる崩れ）
const THRESH = [
  ['DO<4', S => S.DO < 4, '水中の酸素が4mg/Lを切った（魚が苦しみ始める）', 'warn'], ['DO<2', S => S.DO < 2, '酸素が2mg/Lを切った（鼻上げ・死に始める）', 'bad'],
  ['NO2>1', S => C.no2(S) > 1, '亜硝酸が1mg/Lを超えた（菌が追いついていない）', 'warn'], ['NO2>5', S => C.no2(S) > 5, '亜硝酸が5mg/Lを超えた（血が酸素を運べなくなる）', 'bad'],
  ['TAN>1', S => C.tan(S) > 1, 'アンモニアが1mg/Lを超えた', 'warn'], ['pH<6.5', S => pH(S) < 6.5, 'pHが6.5を切った（菌の働きが鈍る）', 'warn'], ['pH<6', S => pH(S) < 6, 'pHが6を切った（硝化がほぼ止まる）', 'bad'],
  ['KH<1', S => C.kh(S) < 1, 'KH（緩衝力）が1を切った', 'warn'], ['NO3>300', S => C.no3(S) * N_TO_NO3 > 300, '硝酸が300mg/Lを超えた（作物が使い切れていない）', 'warn'],
  ['T<22', S => S.T < 22, '水温が22℃を切った（ティラピアの食いが落ちる）', 'warn'], ['T<16', S => S.T < 16, '水温が16℃を切った（ティラピアは食べなくなる）', 'bad'], ['T>32', S => S.T > 32, '水温が32℃を超えた', 'warn'],
  ['FEED0', S => (S.inv.feed || 0) < 50, '餌の在庫が切れかけた', 'warn'], ['FEEDER0', S => hasFeeder(S) && (S.feederStock || 0) < 1, '自動給餌器が空になった', 'warn'],
  ['K2CO3<500', S => (S.inv.k2co3 || 0) < 500, '緩衝剤（炭酸カリウム）が残り0.5kgを切った', 'warn'], ['K2CO3=0', S => (S.inv.k2co3 || 0) < 1.3, '緩衝剤が尽きた（pHを支えられない）', 'bad'],
  ['PWR<60', S => (S.kwhCap || 9) < MARS_ECON.powerKwhPerSol * 0.6, '発電が6割を切った（砂嵐か砂の堆積）', 'warn'], ['OUTAGE', S => !!S.outage, '節電モードに入った（LED・ヒーター停止）', 'bad'],
  ['PUMP', S => !S.pumpOk, 'ポンプP1が故障した', 'bad'], ['STORM', S => S.weather === 'typhoon', '砂嵐が来た', 'warn'], ['DUST>50', S => (S.dustFilm || 0) > 0.5, 'パネルとカメラの砂が5割を超えた', 'warn'],
  ['RATION<90', S => (S.rations && S.rations.ration < 0.9), '配給が9割を切った', 'warn'], ['FISH0', S => S.fish.filter(f => !f.dead).length === 0, '魚がいなくなった（タンパク質の供給が止まる）', 'bad'],
  ['NOPLANT', S => !S.plants.some(Boolean), '何も植わっていない', 'warn'],
];
{ const _tick = tick; tick = function (S) { _tick(S); if (!S.flags) S.flags = {}; for (const [k, f, msg, cls] of THRESH) { let v = false; try { v = !!f(S); } catch (e) {} if (v && !S.flags[k]) { S.flags[k] = true; if (!S.flagsAt) S.flagsAt = {}; if (!(S.flagsAt[k] >= 0) || solOf(S) - S.flagsAt[k] >= 10) { S.flagsAt[k] = solOf(S); rec(S, 'thr', msg, cls); } } else if (!v && S.flags[k]) { S.flags[k] = false; } }
  // 30ソルごとの断面（「別の手だったら」の出発点）
  if (Math.floor(hourOf(S)) === 0 && solOf(S) % SNAP_EVERY === 1 && !S.gameOver) { if (!S.snaps) S.snaps = []; const sol = solOf(S); if (!S.snaps.some(s => s.sol === sol)) { const { snaps, chain, ...rest } = S; S.snaps.push({ sol, json: JSON.stringify(rest) }); if (S.snaps.length > SNAP_KEEP) S.snaps.shift(); } }
  if (S.rations && S.rations.collapsed && !S.gameOver) gameOver(S.vitCollapse ? 'scurvy' : 'crew');
  if (S.rations && S.rations.success && !S.gameOver) gameOver('success');
}; }
// 4) 自動操縦：「毎ソル、収穫と植え直しと窒素とKHだけ」をやる手。別の結末を計算するための基準の手
function autopilot(Sx, untilT) {
  const S0 = S; S = Sx; speed = 0;
  try { let guard = 0; while (Sx.t < untilT && guard++ < 24 * 800) { tick(Sx); if (Math.floor(hourOf(Sx)) === 9) {
    if (C.no3(Sx) * N_TO_NO3 < 40) doseEclssN(Sx); Sx.feederAuto = false; Sx.feederG = Math.max(0.05, smartMeal(Sx)); // 餌の量は毎朝、魚に合わせて決め直す
    if (hasFeeder(Sx) && (Sx.feederStock || 0) < 100 && (Sx.inv.feed || 0) > 100) { const k = Math.min(Sx.inv.feed, feederCap(Sx) - (Sx.feederStock || 0)); Sx.feederStock += k; Sx.inv.feed -= k; }
    if (Sx.corpses > 0) removeCorpses(Sx);
    for (let b = 0; b < BEDS.length; b++) { if (tierReady(b).length) tierHarvest(Sx, b); tierPlant(Sx, b, BEDS[b].tier < 2 ? 'potato' : 'lettuce'); }
    const alive = Sx.fish.filter(f => !f.dead); if (alive.length > 12) { const big = alive.filter(f => f.w >= 300).sort((a, b) => b.w - a.w); if (big.length) sellFishById(Sx, big[0].id); }
  } } } finally { S = S0; }
  return Sx;
}
// 5) ゲームオーバー／任務完了の画面
function gameOver(kind) {
  S.gameOver = { kind, sol: solOf(S), at: Date.now() }; speed = 0; try { setSpeed(0); } catch (e) {}
  // 別の結末：直近の断面から自動操縦で同じソルまで回す（本当に計算する）
  const alts = []; const snaps = (S.snaps || []).slice(-3);
  for (const sn of snaps) { try { const Sx = JSON.parse(sn.json); Sx.snaps = []; Sx.chain = []; Sx.log = Sx.log.slice(0, 5); autopilot(Sx, S.t); const F = Sx.rations || {}; alts.push({ sol: sn.sol, loss: F.deficit / FOOD.fatKcalPerKg / MARS_ECON.crew, farm: (F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)), fish: Sx.fish.filter(f => !f.dead).length, collapsed: !!F.collapsed }); } catch (e) { console.warn('alt', e); } }
  S.gameOver.alts = alts;
  // 任務の記録（知識は持ち越す）
  try { const ms = JSON.parse(localStorage.getItem(MISSION_KEY) || '[]'); const F = S.rations || {}; ms.push({ n: ms.length + 1, kind, sol: solOf(S), loss: +(crewLoss(S)).toFixed(1), farm: Math.round((F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)) * 100), veg: +(S.galley.veg || 0).toFixed(1), fish: +(S.galley.fish || 0).toFixed(1), chainTail: chainOf(S).filter(c => c.cls === 'bad').slice(-5).map(c => `ソル${c.sol}: ${c.msg}`) }); localStorage.setItem(MISSION_KEY, JSON.stringify(ms.slice(-20))); } catch (e) {}
  save(); showGameOver();
}
function chainNarrative(S) { // 鎖：節目（bad）を軸に、その前の warn と人の手を拾う。多すぎる時は後ろを優先
  const c = chainOf(S); const out = []; const pick = c.filter(e => e.cls === 'bad' || e.cls === 'warn' || e.kind === 'act');
  const tail = pick.slice(-28); let lastSol = -1;
  for (const e of tail) { out.push({ ...e, newSol: e.sol !== lastSol }); lastSol = e.sol; }
  return out;
}
function showGameOver() {
  let el = document.getElementById('gameover'); if (!el) { el = document.createElement('div'); el.id = 'gameover'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = `#gameover{position:fixed;inset:0;z-index:40;background:rgba(6,8,10,.86);backdrop-filter:blur(10px);color:#e6e8ea;overflow:auto;font-family:inherit}
#gameover .in{max-width:720px;margin:0 auto;padding:28px 18px 60px}#gameover h1{font-size:22px;margin:0 0 4px;letter-spacing:.04em}#gameover h1 small{display:block;font-size:12px;color:#9aa0a6;font-weight:500;margin-top:4px}
#gameover .sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:16px 0}#gameover .sum div{background:#15181b;border:1px solid #2c3034;border-radius:8px;padding:8px 10px}#gameover .sum .k{font-size:11px;color:#9aa0a6}#gameover .sum .v{font-size:17px;font-weight:700}
#gameover h2{font-size:13px;color:#9aa0a6;margin:22px 0 8px;letter-spacing:.08em}#gameover ol{list-style:none;padding:0;margin:0;border-left:2px solid #2c3034}#gameover li{position:relative;padding:4px 0 4px 16px;font-size:13px;line-height:1.5}
#gameover li::before{content:'';position:absolute;left:-5px;top:11px;width:8px;height:8px;border-radius:50%;background:#6d7277}#gameover li.bad::before{background:#ef6b5a}#gameover li.warn::before{background:#e3a93a}#gameover li.act::before{background:#7fd7ff}
#gameover li .sol{display:inline-block;min-width:64px;color:#9aa0a6;font-family:ui-monospace,Menlo,monospace;font-size:11px}#gameover li.newsol{margin-top:6px}
#gameover .alt{background:#15181b;border:1px solid #2c3034;border-radius:8px;padding:10px 12px;margin:6px 0;font-size:13px}#gameover .alt b{color:#9fe3b1}#gameover .alt.bad b{color:#ef6b5a}
#gameover .btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}#gameover button{background:#2f6fb0;color:#fff;border:0;border-radius:8px;padding:12px 16px;font-size:14px;font-weight:700;cursor:pointer}#gameover button.sec{background:#2c3034}
#gameover p.fine{font-size:12px;color:#9aa0a6;line-height:1.6}`; document.head.appendChild(st); }
  const G = S.gameOver, F = S.rations || {}, loss = crewLoss(S), farm = Math.round((F.eatFarm || 0) / Math.max(1, (F.eatFarm || 0) + (F.eatRation || 0)) * 100);
  const ok = G.kind === 'success'; const chain = chainNarrative(S);
  const alts = (G.alts || []).map(a => `<div class="alt ${a.collapsed ? 'bad' : ''}">${L(`ソル${a.sol}から「毎ソル、収穫と植え直し・窒素・大きい魚を食卓へ」だけを続けていたら → `, `From sol ${a.sol}, doing only “harvest, replant, dose nitrogen, eat the big fish” every sol → `)}<b>${a.collapsed ? L('それでも乗員は倒れた', 'the crew still went down') : L(`体重 −${a.loss.toFixed(1)}kg で持ちこたえた`, `they held on at −${a.loss.toFixed(1)} kg`)}</b>${L(`（農場の寄与 ${Math.round(a.farm * 100)}%・魚 ${a.fish}匹）`, ` (farm ${Math.round(a.farm * 100)}% · ${a.fish} fish)`)}</div>`).join('');
  el.innerHTML = `<div class="in">
    <h1>${ok ? L('補給便が到着。26か月を回しきった。', 'The ship landed. Twenty-six months, closed.') : (G.kind === 'scurvy' ? L(`ソル${G.sol}、壊血病で乗員が動けなくなった。`, `Sol ${G.sol}. Scurvy put the crew down.`) : L(`ソル${G.sol}、乗員が倒れた。`, `Sol ${G.sol}. The crew went down.`))}<small>${ok ? 'MISSION COMPLETE' : 'MISSION FAILED'} · CLOSED LOOP: MARS</small></h1>
    <div class="sum"><div><div class="k">${L('持ちこたえたソル', 'sols held')}</div><div class="v">${G.sol}</div></div><div><div class="k">${L('農場が食卓を支えた割合', 'share of calories from the farm')}</div><div class="v">${farm}%</div></div><div><div class="k">${L('乗員の体重変化', 'crew weight change')}</div><div class="v">−${loss.toFixed(1)} kg</div></div><div><div class="k">${L('食卓へ', 'to the galley')}</div><div class="v">${L('野菜', 'veg')} ${(S.galley.veg || 0).toFixed(0)}kg · ${L('魚', 'fish')} ${(S.galley.fish || 0).toFixed(1)}kg</div></div></div>
    <h2>${ok ? L('ここまでの道のり', 'How it went') : L('なぜそうなったか（系が自分で説明する）', 'Why it happened (the system explains itself)')}</h2>
    <ol>${chain.map(e => `<li class="${e.cls === 'bad' ? 'bad' : e.cls === 'warn' ? 'warn' : e.kind === 'act' ? 'act' : ''}${e.newSol ? ' newsol' : ''}"><span class="sol">${e.newSol ? `ソル${e.sol}` : ''}</span>${e.msg}</li>`).join('') || '<li>記録がありません</li>'}</ol>
    ${ok ? '' : `<h2>${L('別の手だったら（同じ条件で本当に計算した別の結末）', 'Had you played it differently (actually recomputed from the same state)')}</h2>${alts || `<p class="fine">${L('断面がまだ無く、計算できませんでした（30ソルごとに取ります）。', 'No checkpoint yet (taken every 30 sols).')}</p>`}`}
    <p class="fine">${ok ? L('知識は次の任務に持ち越されます。マニフェストの組み方と、毎ソルの手だけが選べるものです。', 'Knowledge carries over. The manifest and your daily hands are the only choices.') : L('物資は戻りません。次の任務が始まります。持ち越せるのは知識だけです。', 'Supplies do not come back. A new mission begins. Only knowledge carries over.')}</p>
    <div class="btns"><button data-go="next">${L('次の任務へ', 'Next mission')}</button><button class="sec" data-go="look">${L('画面をもう一度見る', 'Look at the module again')}</button></div></div>`;
  el.hidden = false; el.style.display = 'block';
  el.onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (b.dataset.go === 'look') { el.style.display = 'none'; return; } S = newGame(); S.missionNo = (JSON.parse(localStorage.getItem(MISSION_KEY) || '[]').length) + 1; addLog(S, `任務 ${S.missionNo}。前の任務の記録は「記録 → 任務」に残っています。`, 'info'); save(); el.style.display = 'none'; renderAll(true); };
}
// 起動時：ゲームオーバー中のセーブなら画面を出す。記録に「任務」を足す
if (typeof S === 'object' && S && S.gameOver) setTimeout(showGameOver, 300);
{ const _rec = recPane; recPane = function () { const h = _rec(); if (typeof recView !== 'undefined' && recView === 'missions') { const ms = JSON.parse(localStorage.getItem(MISSION_KEY) || '[]'); return `<div class="fin"><p class="fine">任務の記録。物資は持ち越せないが、知識は残る。</p>${ms.slice().reverse().map(m => `<div class="alt" style="background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:6px 0;font-size:13px"><b>任務${m.n}</b> ${m.kind === 'success' ? '完了' : `ソル${m.sol}で乗員が倒れた`}・農場 ${m.farm}%・体重 −${m.loss}kg・野菜 ${m.veg}kg・魚 ${m.fish}kg${m.chainTail && m.chainTail.length ? `<div style="color:var(--mute);margin-top:4px">${m.chainTail.join('<br>')}</div>` : ''}</div>`).join('') || '<p class="fine">まだありません。</p>'}</div>`; }
  if (typeof recView !== 'undefined' && !recView) return h.replace('<button data-a="recview" data-id="tips">', `<button data-a="recview" data-id="missions"><b>任務</b><span>これまでの任務 ${JSON.parse(localStorage.getItem(MISSION_KEY) || '[]').length}回</span></button><button data-a="recview" data-id="tips">`); return h; }; }
