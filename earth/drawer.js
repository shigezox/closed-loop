// 右端の付箋（PC）：よく使う道具をメニューを開かずに掴んで、水槽や培地までドラッグして使う
// 付箋＝タブ。掴む（押す）と引き出しが開き、中の道具を水槽へ落とす。落としたら閉じる
const DRAWER = { open: null, drag: null, ghost: null, closeT: 0 };
function drawerTabs() {
  const tabs = [
    { k: 'feed', label: '餌' },
    { k: 'test', label: '測る' },
    { k: 'add', label: '入れる' },
  ];
  tabs.push({ k: 'mag', label: '虫眼鏡' });
  if (S.eq.scope) tabs.push({ k: 'scope', label: '顕微鏡' });
  return tabs;
}
// 道具の定義。ok=使えるか、n=残り表示、target='water'|'bed'、run=落としたときの処理（戻り値はトースト文）
function drawerTiles(k) {
  const inv = S.inv, T = [];
  if (k === 'feed' && !isMain(S)) { // 手で撒くのは練習だけ。本編は給餌器（餌の在庫から自動）
    T.push({ id: 'feed1', ico: 'feedHand', label: 'ひとつまみ', n: `0.2g・残り${inv.feed.toFixed(0)}g`, ok: inv.feed >= 0.2, shop: 'feed', target: 'water',
      run: p => { pelletDropX = p.x; S.stats.dragFeeds = (S.stats.dragFeeds || 0) + 1; const r = feed(S, 0.2); SFX.plop(3); return r || '餌をひとつまみ（0.2g）'; } });
    T.push({ id: 'feed3', ico: 'feedPile', label: '3つまみ', n: `0.6g・残り${inv.feed.toFixed(0)}g`, ok: inv.feed >= 0.6, shop: 'feed', target: 'water',
      run: p => { pelletDropX = p.x; const r = feed(S, 0.6); SFX.plop(7); return r || '餌を3つまみ（0.6g）'; } });
  }
  if (k === 'test') {
    T.push({ id: 'strip', ico: 'strip', label: '試験紙', n: `pH・KH・亜硝酸・硝酸・残り${inv.strip}枚`, ok: inv.strip > 0, shop: 'strip', target: 'water', run: () => { SFX.pip(); return testStrip(S) || '試験紙で測りました'; } });
    T.push({ id: 'nh3', ico: 'reagent', label: 'アンモニア試薬', n: `残り${inv.nh3test}回`, ok: inv.nh3test > 0, shop: 'nh3', target: 'water', run: () => { SFX.pip(); return testNH3(S) || 'アンモニアを測りました'; } });
    if (inv.fetest > 0 || S.feTest) T.push({ id: 'fetest', ico: 'fetest', label: '鉄の試薬', n: `残り${inv.fetest || 0}回`, ok: inv.fetest > 0, shop: 'fetest', target: 'water', run: () => { SFX.pip(); return testFe(S) || `鉄 ${S.feTest.v}mg/L（目安0.5〜2）`; } });
  }
  if (k === 'add') {
    T.push({ id: 'top', ico: 'tap', label: '足し水', n: `${Math.max(0, S.cap - S.vol).toFixed(1)}L 減っている`, ok: S.cap - S.vol >= 0.3, target: 'water', run: () => { SFX.pour(); return topOff(S) || '足し水しました'; } });
    T.push({ id: 'change', ico: 'bucket', label: '水換え 1/4', n: inv.dechlor > 0 ? `カルキ抜き 残り${inv.dechlor}回` : 'カルキ抜きがない', ok: true, target: 'water', run: () => { SFX.pour(); return waterChange(S) || '水を1/4換えました'; } });
    if (S.eq.siphon) T.push({ id: 'vac', ico: 'ato', label: '掃除ホース', n: `底のフン ${(S.wPoop || 0).toFixed(2)}`, ok: (S.waste || 0) >= 0.05, target: 'water', run: () => { SFX.pour(); return vacuumGravel(S) || '底のフンを吸い出しました（水も1割入れ替え）'; } });
    if (typeof isMain === 'function' && isMain(S) && S.sep) T.push({ id: 'drain', ico: 'bucket', label: '分離層の排泥', n: `ヘドロ ${Math.round(S.sep.solids)}g・${S.sep.rot > 0.3 ? '腐りかけ' : Math.floor((S.t - S.sep.lastDrain) / 24) + '日前に排泥'}`, ok: S.sep.solids >= 20 || S.sep.rot >= 0.1, target: 'any', run: () => { SFX.pour(); return drainSludge(S) || '排泥しました'; } });
    T.push({ id: 'potash', ico: 'powder', label: `炭酸カリウム ${potashG(S)}g`, n: `KH+${(40 * potashG(S) / S.vol).toFixed(2)}・残り${(inv.k2co3 || 0).toFixed(0)}g`, ok: inv.k2co3 >= potashG(S), shop: 'k2co3', target: 'water', run: () => { SFX.pinch(); return dosePotash(S) || `炭酸カリウムを${potashG(S)}g入れました`; } });
    T.push({ id: 'lime', ico: 'powder', label: `消石灰 ${limeG(S)}g`, n: `KH+${(76 * limeG(S) / S.vol).toFixed(2)}・Ca・残り${Math.round(inv.lime || 0)}g`, ok: (inv.lime || 0) >= limeG(S), shop: isMain(S) ? 'limebig' : 'lime', target: 'water', run: () => { SFX.pinch(); return doseLime(S) || `消石灰を${limeG(S)}g入れました`; } });
    T.push({ id: 'iron', ico: 'iron', label: `鉄キレート ${ironG(S)}g`, n: `残り${(inv.fe || 0).toFixed(1)}g`, ok: inv.fe >= ironG(S), shop: 'fe', target: 'water', run: () => { SFX.pinch(); return doseIron(S) || `鉄キレートを${ironG(S)}g入れました`; } });
    if (S.bsf) T.push({ id: 'bsf', ico: 'feed', label: 'ミズアブの幼虫を集める', n: `幼虫 ${Math.round(S.bsf.larvae)}g・${S.bsf.act > 0 ? '食べている' : '冬は止まる'}`, ok: bsfReady(S), target: 'any', run: () => bsfCollect(S) || '幼虫を集めて餌にしました' });
    T.push({ id: 'starter', ico: 'starter', label: '硝化菌スターター', n: `残り${inv.starter || 0}本`, ok: inv.starter > 0, shop: 'starter', target: 'water', run: () => { SFX.pinch(); return doseStarter(S) || '硝化菌スターターを入れました'; } });
  }
  if (k === 'scope') {
    T.push({ id: 'scope', ico: 'scope', label: '顕微鏡', n: S.scopeAt != null ? '培地の粒をのぞいている' : '培地（ハイドロコーン）まで', ok: true, target: 'bed',
      run: p => { const B = BEDS[0]; S.scopeAt = Math.max(0, Math.min(1, (p.x - B.x - 30) / (B.w - 60))); let msg = '粒をひとつ取って、表面をのぞいた';
        if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); msg = 'はじめて硝化菌が見えた。ぬめりの中で動いている（想像図）'; }
        return msg; } });
  }
  if (k === 'mag') {
    T.push({ id: 'mag', ico: 'mag', label: '虫眼鏡', n: MAG.on ? 'のぞいている（クリックでしまう）' : '魚か株まで', ok: true, target: 'any',
      run: p => { const f = fishAt(p.x, p.y); if (f) { MAG.on = true; MAG.kind = 'fish'; MAG.id = f.id; return `${fishSp(f).name}をのぞいた`; }
        const i = plantAt(p.x, p.y); if (i != null && S.plants[i]) { MAG.on = true; MAG.kind = 'plant'; MAG.id = i; return `${PLANT[S.plants[i].sp].name}をのぞいた`; }
        return '魚か株の上で放してください。'; } });
  }
  return T;
}
// 虫眼鏡：魚や株を2.6倍に拡大して追いかける。背景はいまの絵をそのまま拡大し、魚は線画を描き直してくっきりさせる
const MAG = { on: false, kind: null, id: null, x: 0, y: 0, r: 64, z: 2.6 };
function magOff() { MAG.on = false; }
function drawerHtml() {
  const tabs = drawerTabs(), open = DRAWER.open;
  const tabHtml = tabs.map(t => `<button class="dtab${open === t.k ? ' on' : ''}" data-k="${t.k}">${t.label}</button>`).join('');
  let panel = '';
  if (open) {
    const tiles = drawerTiles(open);
    panel = `<div class="dpanel"><div class="dph">${tabs.find(t => t.k === open).label}<span>水槽まで引っぱる</span></div>` + tiles.map(t =>
      `<div class="dtile${t.ok ? '' : ' no'}" data-id="${t.id}" title="${t.label}">${icon(t.ico)}<div class="dtx"><b>${t.label}</b><small>${t.n}</small></div>${t.ok ? '' : `<span class="dbuy">${t.shop ? 'お店へ' : ''}</span>`}</div>`).join('') + `</div>`;
  }
  return `<div class="dtabs">${tabHtml}</div>${panel}`;
}
function drawerRender() {
  const el = document.getElementById('drawer'); if (!el) return;
  const html = drawerHtml(); if (el.dataset.html === html) return; el.dataset.html = html; el.innerHTML = html;
}
function drawerOpen(k) { DRAWER.open = k; drawerRender(); }
function drawerClose() { DRAWER.open = null; drawerRender(); }
// 落とし先の判定
function drawerHit(tile, p) {
  if (tile.target === 'water') return inWater(p);
  if (tile.target === 'bed') { const B = BEDS[0]; return p.x >= B.x - 10 && p.x <= B.x + B.w + 10 && p.y >= B.y - 70 && p.y <= B.y + 40; }
  if (tile.target === 'worm') return inRect(p, WORM_RECT.x - 16, WORM_RECT.y - 24, WORM_RECT.w + 32, WORM_RECT.h + 36);
  if (tile.target === 'any') return !!(fishAt(p.x, p.y) || plantAt(p.x, p.y) != null);
  if (tile.target === 'feeder') return typeof FEEDER_RECT !== 'undefined' && inRect(p, FEEDER_RECT.x - 20, FEEDER_RECT.y - 20, FEEDER_RECT.w + 40, FEEDER_RECT.h + 40) || inWater(p);
  return false;
}
function drawerBind() {
  if (document.getElementById('drawer')) return;
  const el = document.createElement('aside'); el.id = 'drawer'; el.className = 'drawer'; el.setAttribute('aria-label', '道具の付箋');
  document.body.appendChild(el);
  const ghost = document.createElement('div'); ghost.className = 'dghost'; ghost.hidden = true; document.body.appendChild(ghost); DRAWER.ghost = ghost;
  drawerRender();
  el.addEventListener('pointerdown', e => {
    const tab = e.target.closest('.dtab');
    if (tab) { e.preventDefault(); drawerOpen(DRAWER.open === tab.dataset.k ? null : tab.dataset.k); return; }
    const tl = e.target.closest('.dtile'); if (!tl || !DRAWER.open) return;
    const tile = drawerTiles(DRAWER.open).find(t => t.id === tl.dataset.id); if (!tile) return;
    e.preventDefault();
    if (!tile.ok) { if (tile.shop) { shopTab = 'all'; openSheet('shop'); toast(`${tile.label}がありません。お店で買えます。`); } else toast('いまは要りません。'); return; }
    DRAWER.drag = { tile, id: e.pointerId }; ghost.innerHTML = icon(tile.ico) + `<b>${tile.label}</b>`; ghost.hidden = false; ghost.classList.remove('over');
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; SFX.init();
  });
  const move = e => { const d = DRAWER.drag; if (!d) return; ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; ghost.classList.toggle('over', drawerHit(d.tile, sceneFromEvent(e))); };
  const end = e => {
    const d = DRAWER.drag; if (!d) return; DRAWER.drag = null; ghost.hidden = true;
    const p = sceneFromEvent(e);
    if (drawerHit(d.tile, p)) { act(() => d.tile.run(p)); drawerClose(); }
    else drawerRender();
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', () => { DRAWER.drag = null; ghost.hidden = true; });
  // 外をクリックしたら閉じる
  document.addEventListener('pointerdown', e => { if (DRAWER.open && !e.target.closest('#drawer')) drawerClose(); }, { capture: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && DRAWER.open) drawerClose(); });
  // 残りの数字を追いかける（開いているとき）
  setInterval(() => { if (DRAWER.open && !DRAWER.drag) drawerRender(); else if (!DRAWER.open) drawerRender(); }, 500);
}
addEventListener('load', drawerBind);

// 株：マウスを乗せると光る枠、上に引っぱると収穫（小さいうちは抜く）。黒メニューは出さない
const PHOV = { i: null, drag: null, eat: 0 };
// 光の強さ（0〜1）：乗せているとき、引っぱると強く。収穫できる株だけ
function plantHoverBind() {
  cv.addEventListener('mousemove', e => { if (PHOV.drag || (typeof DRAG === 'object' && DRAG.on)) return; const q = sceneFromEvent(e); const i = plantAt(q.x, q.y); PHOV.i = i; if (i != null) cv.style.cursor = 'grab'; });
  cv.addEventListener('mouseleave', () => { PHOV.i = null; });
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (typeof DRAG === 'object' && DRAG.on) || DRAWER.drag) return; const q = sceneFromEvent(e); const i = plantAt(q.x, q.y); if (i == null) return;
    PHOV.drag = { i, y0: e.clientY, x0: e.clientX, dy: 0, done: false }; e.stopImmediatePropagation(); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  }, true);
  cv.addEventListener('pointermove', e => { const D = PHOV.drag; if (!D) return; D.dy = e.clientY - D.y0; e.stopImmediatePropagation(); }, true);
  const up = e => {
    const D = PHOV.drag; if (!D) return; PHOV.drag = null; e.stopImmediatePropagation();
    if (-D.dy >= 60 && Math.abs(e.clientX - D.x0) < 80) { // 上へ60px以上で収穫（小さいうちは抜く＝2回で確定）
      PHOV.eat = performance.now(); const i = D.i; if (!S.plants[i]) return;
      if (plantCanH(i)) { const sp = S.plants[i].sp; act(() => harvest(S, i)); SFX.harvest && SFX.harvest(); showTip(PLANT[sp] ? sp : 'channel'); } else pullPlant(i);
    }
  };
  cv.addEventListener('pointerup', up, true); cv.addEventListener('pointercancel', () => { PHOV.drag = null; }, true);
  cv.addEventListener('click', e => { if (PHOV.eat && performance.now() - PHOV.eat < 500) { PHOV.eat = 0; e.stopImmediatePropagation(); } }, true);
}
addEventListener('load', plantHoverBind);

// 機材は本体を触って切り替える。マウスを乗せると今の状態の札、クリックで次の段階へ（時計・エアコンと同じ流儀）
const EQL = { hover: null, last: null, t: 0 };
function eqItems() {
  const T = TANK_RECT, L = [];
  if (S.eq.heater) L.push({ k: 'heater', r: [T.x + 8, T.y + 14, 24, T.h * 0.7], label: () => `${isMain(S) && S.eq.heatpump ? '加温' : 'ヒーター'} ${S.heaterSet}℃${S.heaterOn ? (isMain(S) && S.eq.heatpump ? `（ヒートポンプ・効率${heatCOP(S).toFixed(1)}倍${S.backupOn ? '＋電気ヒーター' : ''}）` : '（加熱中）') : ''}`, step: d => { S.heaterSet = Math.max(isMain(S) ? 2 : 15, Math.min(32, S.heaterSet + d)); }, tap: () => { S.heaterSet = S.heaterSet >= 30 ? 18 : S.heaterSet + 1; } });
  if (S.eq.fan) L.push({ k: 'fan', r: [T.x + T.w - 120, T.y - 6, 38, 30], label: () => `冷却ファン ${S.fanSet}℃で回る${S.fanOn ? '（運転中）' : ''}`, step: d => { S.fanSet = Math.max(18, Math.min(32, S.fanSet + d)); }, tap: () => { S.fanSet = S.fanSet >= 30 ? 22 : S.fanSet + 1; } });
  if (S.eq.wellcool && isMain(S)) L.push({ k: 'wellcool', r: [-9999, -9999, 0, 0], label: () => `井戸水クーラー ${S.coolSet || 16}℃を超えたら（地下水約${Math.round(gwT(S))}℃）${S.coolOn ? '・運転中' : ''}`, step: d => { S.coolSet = Math.max(8, Math.min(28, (S.coolSet || 16) + d)); }, tap: () => { S.coolSet = (S.coolSet || 16) >= 24 ? 12 : (S.coolSet || 16) + 2; } });
  if (S.eq.led) L.push({ k: 'led', r: [400, 36, 300, 32], label: () => { if (!S.ledOn) return 'LED 切'; const [a, b] = ledWindow(S); const nb = isMain(S) ? `・${bedLedN(S)}台${BED_LED_W * bedLedN(S)}W` : ''; return (S.eq.timer ? (a === b ? 'LED つけっぱなし（24h）' : `LED ${a}〜${b}時（${ledHoursPerDay(S)}h）`) : 'LED 点灯（タイマー無し・つけっぱなし）') + nb; },
    step: d => { S.ledOn = d > 0; if (S.ledOn && S.ledFrom == null) { S.ledFrom = 0; S.ledTo = 0; } }, // −で切、＋で入。時刻は下の「点灯」「消灯」で1時間ずつ
    tap: () => { if (!S.eq.timer) { S.ledOn = !S.ledOn; return; } const P = [[6, 18], [6, 20], [6, 22]]; if (!S.ledOn) { S.ledOn = true; S.ledFrom = 6; S.ledTo = 18; return; }
      const i = P.findIndex(([a, b]) => a === (S.ledFrom ?? 6) && b === (S.ledTo ?? 20)); if (i < 0 || i === P.length - 1) { S.ledOn = false; return; } [S.ledFrom, S.ledTo] = P[i + 1]; } });
  if (S.eq.led && S.eq.timer && S.ledOn) { const hs = d => (d % 24 + 24) % 24; // 点灯・消灯の時刻はどちらも0〜23時を自由に（日をまたいでもよい。同じ時刻ならつけっぱなし）
    L.push({ k: 'ledfrom', r: [-9999, -9999, 0, 0], label: () => `　点灯 ${ledWindow(S)[0]}時`, step: d => { S.ledFrom = hs((S.ledFrom ?? 0) + d); }, tap: () => { S.ledFrom = hs((S.ledFrom ?? 0) + 1); } });
    L.push({ k: 'ledto', r: [-9999, -9999, 0, 0], label: () => `　消灯 ${ledWindow(S)[1]}時`, step: d => { S.ledTo = hs((S.ledTo ?? 0) + d); }, tap: () => { S.ledTo = hs((S.ledTo ?? 0) + 1); } }); }
  if (hasFeeder(S)) L.push({ k: 'feeder', r: [FEEDER_RECT.x - 6, FEEDER_RECT.y - 6, FEEDER_RECT.w + 12, FEEDER_RECT.h + 12], label: () => { const day = S.feederG * 2, st = S.inv.feed + (S.feederStock || 0); return `給餌器 1日${isMain(S) ? Math.round(day) : gStr(day)}g・在庫${st >= 1000 ? (st / 1000).toFixed(1) + 'kg' : Math.round(st) + 'g'}・あと約${day > 0 ? Math.floor(st / day) : '—'}日`; },
    step: d => { if (isMain(S)) { // 本編は1日の量を1g単位で（押しっぱなしで速く回る）。半端な値はまず整数にそろえる
        const D0 = S.feederG * 2, D = d > 0 ? Math.floor(D0 + 1e-6) + 1 : Math.ceil(D0 - 1e-6) - 1;
        S.feederG = Math.max(1, Math.min(feederMax(S) * 2, D)) / 2; return; }
      const P = [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30, 40, 50, 70, 100, 150, 200, 300].filter(v => v <= feederMax(S)); let i = P.findIndex(v => v >= S.feederG - 1e-6); if (i < 0) i = P.length - 1; S.feederG = P[Math.max(0, Math.min(P.length - 1, i + d))]; },
    tap: () => { const P = [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30].filter(v => v <= feederMax(S)); const i = P.findIndex(v => v > S.feederG + 1e-6); S.feederG = i < 0 ? P[0] : P[i]; } });
  if (S.eq.circ) L.push({ k: 'circ', r: [764, 128, 38, 54], label: () => `サーキュレーター ${S.outage ? '停電中' : S.circOff ? '切' : '運転中（葉に風）'}`, tap: () => { S.circOff = !S.circOff; } });
  if (S.eq.uv) L.push({ k: 'uv', r: [T.x + T.w - 116, T.y + T.h - 46, 52, 24], label: () => `UV殺菌灯 ${S.outage ? '停電中' : S.uvOff ? '切' : '運転中'}`, tap: () => { S.uvOff = !S.uvOff; } });
  if (false && S.eq.robot) L.push({ k: 'robot', r: [270, 256, 60, 186], label: () => `ロボット ${S.robotOn === false ? '停止中' : '稼働中（8・9・10・17時に作業）'}`, tap: () => { S.robotOn = S.robotOn === false; } });
  if (S.eq.air) L.push({ k: 'air', r: [T.x + T.w / 2 - 22, T.y + T.h - 24, 44, 16], label: () => `エアポンプ ${Math.round((S.airPower || 1) * 100)}%・${airLpm(S).toFixed(1)}L/分`, step: d => { S.airPower = Math.max(0.2, Math.min(1, Math.round(((S.airPower || 1) + d * 0.1) * 10) / 10)); }, tap: () => { const p = S.airPower || 1; S.airPower = p <= 0.25 ? 1 : Math.round((p - 0.25) * 100) / 100; } });
  L.push({ k: 'pump', r: [T.x + T.w - 64, T.y + T.h - 48, 48, 40], label: () => S.pumpOk ? `水中ポンプ ${Math.round((S.pumpPower || 1) * 100)}%・${pumpRunning(S) ? '運転中' : '停止中'}` : '水中ポンプ 故障（お店で買い直す）', step: S.pumpOk ? d => { S.pumpPower = Math.max(0.2, Math.min(1, Math.round(((S.pumpPower || 1) + d * 0.1) * 10) / 10)); } : null, tap: () => { if (!S.pumpOk) { shopTab = 'all'; openSheet('shop'); } } });
  L.push({ k: 'bag', r: [BAG.x - 8, BAG.y - 12, BAG.w + 16, BAG.h + 16], label: () => `餌の袋 ${S.inv.feed.toFixed(0)}g（水槽まで引っぱる）`, tap: () => { S.touched.bag = true; } });
  if (S.eq.wormbin && drawerShown()) L.push({ k: 'worm', r: [WORM_RECT.x - 6, WORM_RECT.y - 10, WORM_RECT.w + 12, WORM_RECT.h + 14], label: () => `ミミズ 堆肥${(S.castings || 0).toFixed(0)}g・未分解${(S.wormFood || 0).toFixed(0)}g（右の付箋「入れる」）`, tap: () => { S.touched.worm = true; } });
  return L;
}
function eqAt(q) { return eqItems().find(it => inRect(q, ...it.r)) || null; }
function equipTap(q) {
  const it = eqAt(q); if (!it) return false;
  it.tap(); EQL.last = it.k; EQL.t = performance.now(); renderAll(true); save(); return true;
}
cv.addEventListener('mousemove', e => { if (DRAWER.drag || PHOV.drag) return; const it = eqAt(sceneFromEvent(e)); EQL.hover = it ? it.k : null; if (it) cv.style.cursor = 'pointer'; });
cv.addEventListener('mouseleave', () => { EQL.hover = null; });
