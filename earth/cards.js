// ===== 縦持ちのカード画面（スマホ）。計算も絵も今のまま、画面だけカードを縦に並べる。操作はタップだけ =====
// 縦持ちのスマホで自動で入る。?ui=cards で強制、?ui=pc で従来の画面
var CARDS = { on: false, cam: 0, html: {}, R: null };
var CARD_CAMS = [
  { id: 'tank', name: '魚タンク', r: () => ({ x: TANK_RECT.x - 30, y: TANK_RECT.y - 36, w: TANK_RECT.w + 60, h: TANK_RECT.h + 60 }) },
  { id: 'bed', name: '栽培槽', r: () => { const B = BEDS[0]; return { x: B.x - 20, y: B.y - 150, w: B.w + 60, h: 210 }; } },
  { id: 'scope', name: '顕微鏡', r: () => { const P = lensPos(); return { x: P.x - P.r - 20, y: P.y - P.r - 16, w: P.r * 2 + 40, h: P.r * 2 + 60 }; } },
  { id: 'room', name: '部屋', r: () => ({ x: 0, y: 0, w: W, h: H }) },
];
function cardsWanted() {
  try { const q = new URLSearchParams(location.search).get('ui'); if (q === 'cards') return true; if (q === 'pc') return false; } catch (e) {}
  return innerHeight > innerWidth && Math.min(innerWidth, innerHeight) < 700;
}
function cardsCss() {
  if (document.getElementById('cardscss')) return; const st = document.createElement('style'); st.id = 'cardscss'; st.textContent = `
body.cards .dock, body.cards #rotate, body.cards #feedhandle, body.cards #wchip, body.cards header.top, body.cards .moneybox, body.cards #drawer, body.cards .dghost { display: none !important; }
body.cards .scene { position: static; height: auto; background: none; }
body.cards #cards { position: fixed; inset: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; background: #0f1416; color: #e6e9ea; padding: calc(8px + env(safe-area-inset-top, 0px)) 10px calc(24px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 10px; font-size: 15px; }
body.cards .card { flex: none; background: #171d20; border: 1px solid #252d31; border-radius: 14px; padding: 12px 14px; }
body.cards .card h3 { margin: 0 0 8px; font-size: 12px; letter-spacing: .12em; color: #8a969c; font-weight: 700; }
body.cards .c-date { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: 2px 10px; }
body.cards .c-date .d { font: 700 22px/1.2 var(--f-num, ui-monospace, monospace); }
body.cards .c-date .e { font: 600 13px var(--f-num, ui-monospace, monospace); color: #8a969c; text-align: right; }
body.cards .c-date .w { font-size: 13px; color: #8a969c; }
body.cards .c-date .m { font: 700 16px var(--f-num, ui-monospace, monospace); text-align: right; } body.cards .c-date .m.neg { color: #ff6b5a; }
body.cards .c-speed { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
body.cards .c-speed button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 10px; padding: 11px 0; font: 700 14px var(--f-num, ui-monospace, monospace); }
body.cards .c-speed button[aria-pressed="true"] { background: #e6e9ea; color: #111; border-color: #e6e9ea; }
body.cards .c-vis { padding: 0; overflow: hidden; position: relative; background: #000; touch-action: pan-y; }
body.cards .c-vis #stage { position: relative !important; left: auto !important; top: auto !important; margin: 0 auto; }
body.cards .c-vis .osd { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; font: 700 11px var(--f-num, ui-monospace, monospace); color: #d8dde0; text-shadow: 0 1px 2px #000; pointer-events: none; }
body.cards .c-vis .dots span { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #5f656a; margin-left: 5px; } body.cards .c-vis .dots span.on { background: #9fd3c7; }
body.cards .c-vis .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 34px; height: 56px; border: 0; background: rgba(0,0,0,.35); color: #e6e8ea; font-size: 22px; border-radius: 8px; } body.cards .c-vis .nav.l { left: 4px; } body.cards .c-vis .nav.r { right: 4px; }
body.cards .c-vis .empty { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a969c; font-size: 14px; text-align: center; padding: 20px; }
body.cards .c-graph { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; } body.cards .c-graph svg { display: block; }
body.cards .c-graph .g { background: #11171a; border-radius: 8px; padding: 4px 6px 2px; }
body.cards .acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
body.cards .acts button, body.cards .eq button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 12px; padding: 11px 12px; text-align: left; font-size: 14.5px; font-weight: 700; min-height: 54px; display: flex; flex-direction: column; justify-content: center; gap: 2px; }
body.cards .acts button small, body.cards .eq button small { font-weight: 500; font-size: 11.5px; color: #8a969c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
body.cards .acts button:disabled { opacity: .4; }
body.cards .acts button.no { opacity: .55; }
body.cards .eq { display: flex; flex-direction: column; gap: 6px; } body.cards .eq button { flex-direction: row; justify-content: space-between; align-items: center; }
body.cards .eq button b { font-weight: 700; } body.cards .eq button span { color: #9fd3c7; font: 700 13px var(--f-num, ui-monospace, monospace); white-space: nowrap; margin-left: 8px; }
body.cards .task { background: #11171a; }
body.cards .plots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
body.cards .plots button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 10px; min-height: 64px; padding: 6px; text-align: left; position: relative; font-size: 12px; font-weight: 700; }
body.cards .plots button small { display: block; font-weight: 600; font-size: 10.5px; color: #8a969c; margin-top: 2px; }
body.cards .plots button.ready { border-color: #2f7a36; background: #142016; } body.cards .plots button.empty { color: #5f656a; font-size: 22px; text-align: center; }
body.cards .plots .bar { position: absolute; left: 6px; right: 6px; bottom: 5px; height: 3px; background: #262a2e; border-radius: 2px; overflow: hidden; } body.cards .plots .bar i { display: block; height: 100%; background: #7fb046; }
body.cards .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } body.cards .two button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 12px; padding: 14px; font-size: 15px; font-weight: 700; }
body.cards .sheet { z-index: 20; max-height: 88vh; }
body.cards #smenu { left: 10px !important; right: 10px !important; width: auto !important; max-width: none !important; }
body.cards .toast { top: calc(10px + env(safe-area-inset-top, 0px)); bottom: auto; }
`; document.head.appendChild(st); }
function cardsBuild() {
  if (document.getElementById('cards')) return; cardsCss();
  const root = document.createElement('div'); root.id = 'cards';
  root.innerHTML = `
<section class="card c-date" id="cd-date"></section>
<section class="card c-speed" id="cd-speed"></section>
<section class="card c-vis" id="cd-vis"><div class="osd"><span class="nm"></span><span class="dots"></span></div><button class="nav l" aria-label="前">‹</button><button class="nav r" aria-label="次">›</button><div class="empty" id="cd-visempty" hidden></div></section>
<section class="card"><h3>7日の推移</h3><div class="c-graph" id="cd-graph"></div></section>
<section class="card"><h3>やること</h3><div id="cd-todo"></div></section>
<section class="card"><h3>餌</h3><div class="acts" id="cd-feed"></div></section>
<section class="card"><h3>測る</h3><div class="acts" id="cd-test"></div></section>
<section class="card"><h3>入れる</h3><div class="acts" id="cd-add"></div></section>
<section class="card"><h3>栽培槽</h3><div class="plots" id="cd-plots"></div></section>
<section class="card"><h3>設備（押すと切り替わる）</h3><div class="eq" id="cd-eq"></div></section>
<section class="card two" id="cd-more"><button data-cd="shop">お店</button><button data-cd="rec">記録・設定</button><button data-cd="result" style="grid-column:1/-1">まとめ（リザルト）</button><button data-cd="door" style="grid-column:1/-1" id="cd-door">本編への扉</button></section>`;
  document.body.appendChild(root);
  const vis = root.querySelector('#cd-vis');
  vis.querySelector('.nav.l').onclick = e => { e.stopPropagation(); cardsCam(-1); }; vis.querySelector('.nav.r').onclick = e => { e.stopPropagation(); cardsCam(1); };
  { let x0 = null, y0 = null; vis.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    vis.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) cardsCam(dx < 0 ? 1 : -1); }, { passive: true }); }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sp) { setSpeed(spOf(b)); cardsRender(true); return; }
    if (b.dataset.cd === 'shop') { shopTab = 'all'; return curSheet === 'shop' ? closeSheets() : openSheet('shop'); }
    if (b.dataset.cd === 'rec') { recView = ''; return curSheet === 'rec' ? closeSheets() : openSheet('rec'); }
    if (b.dataset.tile) { const t = cardsTile(b.dataset.tile); if (!t) return; if (!t.ok) { if (t.shop) { shopTab = 'all'; openSheet('shop'); toast(`${t.label}がありません。お店で買えます。`); } return; } act(() => t.run({ x: TANK_RECT.x + TANK_RECT.w / 2, y: TANK_RECT.y + 20 })); cardsRender(true); return; }
    if (b.dataset.eq) { const it = eqItems().find(x => x.k === b.dataset.eq); if (it) { it.tap(); renderAll(true); save(); cardsRender(true); } return; }
    if (b.dataset.plot != null) { const i = +b.dataset.plot; if (!S.plants[i]) return openPicker(i); if (plantCanH(i)) { const sp = S.plants[i].sp; act(() => harvest(S, i)); showTip(PLANT[sp] ? sp : 'channel'); } else pullPlant(i); cardsRender(true); return; }
    if (b.dataset.scope === 'on') { S.scopeAt = 0.5; if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); } save(); cardsCamTo('scope'); return; }
    if (b.dataset.scope === 'off') { S.scopeAt = null; save(); cardsRender(true); return; }
    // やることの「go」ボタンは従来の data-a 経由（ui.js の委譲が拾う）
  });
}
// 付箋の道具をタップ用に（ドラッグなし。水槽の真ん中に落としたことにする）
function cardsTile(id) { for (const k of ['feed', 'test', 'add', 'scope']) { const t = drawerTiles(k).find(t => t.id === id); if (t) return t; } return null; }
function cardsCam(d) { CARDS.cam = (CARDS.cam + d + CARD_CAMS.length) % CARD_CAMS.length; try { localStorage.setItem('aq-cam', CARDS.cam); } catch (e) {} closeMenu(); fit(); }
function cardsCamTo(id) { const i = CARD_CAMS.findIndex(c => c.id === id); if (i >= 0) { CARDS.cam = i; fit(); } }
function cardsEnable(on) {
  CARDS.on = on; document.body.classList.toggle('cards', on);
  if (on) { cardsBuild(); const vis = document.getElementById('cd-vis'), st = $('stage'); if (st.parentNode !== vis) vis.insertBefore(st, vis.querySelector('.osd')); try { const c = +localStorage.getItem('aq-cam'); if (c >= 0 && c < CARD_CAMS.length) CARDS.cam = c; } catch (e) {} }
  else { const st = $('stage'), sc = document.getElementById('scene'); if (sc && st.parentNode !== sc) sc.appendChild(st); }
  fit(); if (typeof renderAll === 'function') renderAll(true); if (on) cardsRender(true);
}
// 画面合わせ：ビジュアルのカードに、選んだ場面の範囲だけを描く（縦画面の約4割）
{ const _fit = fit; fit = function () {
  if (!CARDS.on) return _fit();
  const cam = CARD_CAMS[CARDS.cam], vis = document.getElementById('cd-vis'), emp = document.getElementById('cd-visempty');
  const noScope = cam.id === 'scope' && !(S.eq.scope && S.scopeAt != null);
  const R = noScope ? { x: 0, y: 0, w: W, h: H } : cam.r();
  const vw = Math.min(innerWidth - 20, 640), maxH = Math.round(Math.min(innerHeight * 0.4, vw * 0.9)), asp = R.w / R.h;
  let cw = vw, ch = Math.round(vw / asp); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * asp); }
  const dpr = Math.min(2, window.devicePixelRatio || 1), sc = cw / R.w;
  vis.style.height = maxH + 'px';
  VIEW.scale = sc; VIEW.mx = 0; VIEW.my = 0; VIEW.myB = 0; VIEW.left = 0; VIEW.top = 0; CARDS.R = R;
  const st = $('stage'); st.style.width = cw + 'px'; st.style.height = ch + 'px'; st.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  ctx.setTransform(sc * dpr, 0, 0, sc * dpr, -R.x * sc * dpr, -R.y * sc * dpr);
  st.style.visibility = noScope ? 'hidden' : ''; emp.hidden = !noScope; if (noScope) emp.textContent = S.eq.scope ? '顕微鏡はしまってある。「測る」の「顕微鏡を置く」でのぞける' : '顕微鏡はまだ無い。お店で買うと培地の粒の表面がのぞける';
  vis.querySelector('.nm').textContent = cam.name; vis.querySelector('.dots').innerHTML = CARD_CAMS.map((c, i) => `<span class="${i === CARDS.cam ? 'on' : ''}"></span>`).join('');
}; }
{ const _sfe = sceneFromEvent; sceneFromEvent = function (e) { if (!CARDS.on) return _sfe(e); const r = cv.getBoundingClientRect(), R = CARDS.R; return { x: R.x + (e.clientX - r.left) / r.width * R.w, y: R.y + (e.clientY - r.top) / r.height * R.h }; }; }
{ const _sts = sceneToScreen; sceneToScreen = function (p) { if (!CARDS.on) return _sts(p); const r = cv.getBoundingClientRect(), R = CARDS.R; return { x: r.left + (p.x - R.x) / R.w * r.width, y: r.top + (p.y - R.y) / R.h * r.height }; }; }
{ const _co = checkOrientation; checkOrientation = function () { if (CARDS.on) { const el = $('rotate'); if (el) el.hidden = true; return; } return _co(); }; }
// 顕微鏡は縦画面では常に画面の中央寄りに（ビジュアルの範囲はこの位置から決める）
{ const _lp = lensPos; lensPos = function () { if (!CARDS.on) return _lp(); const r = 54, B = BEDS[0], u = Math.max(0, Math.min(1, S.scopeAt == null ? 0.5 : S.scopeAt)), fx = B.x + 30 + u * (B.w - 60); return { x: Math.max(r + 6, Math.min(W - r - 6, fx)), y: B.y - r - 40, r, fx }; }; }
// ---- 各カードの中身 ----
function cardsPut(id, html) { if (CARDS.html[id] === html) return; const el = document.getElementById(id); if (!el) return; CARDS.html[id] = html; el.innerHTML = html; }
function cardsRender(force) {
  if (!CARDS.on || !S) return; if (force) CARDS.html = {};
  // 日付：実際の暦＋何日目。右にお金
  { const D = realDate(S), E = elapsedYMD(S), wx = { sunny: '晴れ', cloudy: 'くもり', rain: '雨', typhoon: '台風' }[S.weather] || '';
    const ymd = `${D.getFullYear()}年${D.getMonth() + 1}月${D.getDate()}日`, el = `${E.y ? E.y + '年' : ''}${E.m ? E.m + 'ヶ月' : ''}${E.d}日目`;
    cardsPut('cd-date', `<div class="d">${ymd}</div><div class="e">${el}</div><div class="w">${hourOf(S)}時・${wx}・${tempRead(S) != null ? '水温 ' + tempRead(S).toFixed(1) + '℃' : '水温計なし'}</div><div class="m ${S.money < 0 ? 'neg' : ''}">${yen(S.money)}</div>`); }
  cardsPut('cd-speed', SPEEDS.map(v => `<button data-sp="${v === RT ? 'rt' : v}" aria-pressed="${speed === v}">${speedLabel(v)}</button>`).join(''));
  // グラフ 4本×2段
  { const Hh = S.hist || { T: [], ph: [] }, n = Hh.T.length, agoH = i => n - 1 - i;
    const tl = (S.testLog || []).filter(r => S.t - r.t <= 168), nl = (S.nh3Log || []).filter(r => S.t - r.t <= 168), pt = (log, k) => log.map(r => [S.t - r.t, r[k]]);
    const hs = k => (Hh[k] || []).map((v, i) => [agoH(i), v]);
    const g = [
      spark('水温', hs('T'), [22, 28], [10, 34], v => v + '℃', '℃'),
      spark('pH', hasPhMeter(S) ? hs('ph') : pt(tl, 'ph'), [6.6, 7.4], [5.5, 8.5], v => v, ''),
      spark('アンモニア', pt(nl, 'v'), [0, 0.25], [0, 5], v => v + 'mg/L', ''),
      spark('亜硝酸', pt(tl, 'no2'), [0, 0.5], [0, 10], v => v + 'mg/L', ''),
      spark('硝酸', pt(tl, 'no3'), [20, 80], [0, 250], v => v + 'mg/L', ''),
      spark('KH', pt(tl, 'kh'), [3, 6], [0, 20], v => v + '°', ''),
      spark('浮いた餌', hs('food'), [0, 0.1], [0, 2], v => v + 'g', 'g'),
      spark('底の食べ残し', hs('wFood'), [0, 0.2], [0, 3], v => v + 'g', 'g'),
    ];
    cardsPut('cd-graph', g.map(x => `<div class="g">${x}</div>`).join('')); }
  cardsPut('cd-todo', todoHtml(todoItems()));
  const tiles = k => drawerTiles(k).map(t => `<button data-tile="${t.id}" class="${t.ok ? '' : 'no'}">${t.label}<small>${t.n}${!t.ok && t.shop ? '・お店へ' : ''}</small></button>`).join('');
  cardsPut('cd-feed', tiles('feed'));
  cardsPut('cd-test', tiles('test') + (S.eq.scope ? (S.scopeAt != null ? `<button data-scope="off">顕微鏡をしまう<small>培地の粒をのぞいている</small></button>` : `<button data-scope="on">顕微鏡を置く<small>培地の粒の表面をのぞく</small></button>`) : ''));
  cardsPut('cd-add', tiles('add'));
  // 栽培槽：マス目。収穫どきは緑。空きは＋
  { let h = ''; for (let i = 0; i < S.slots; i++) { const p = S.plants[i]; if (!p) { h += `<button class="empty" data-plot="${i}">＋</button>`; continue; } const P = PLANT[p.sp], can = plantCanH(i), pct = Math.min(100, Math.floor(p.g * 100));
      h += `<button class="${can ? 'ready' : ''}" data-plot="${i}">${P.short}<small>${can ? (P.type === 'fruit' ? `熟した実 ${p.ripe}個・収穫` : `収穫 約¥${salePrice(S, p)}`) : `生育${pct}%${p.pest > 0.01 ? '・虫' : ''}`}</small><div class="bar"><i style="width:${P.type === 'fruit' && p.g >= 1 ? 100 : pct}%"></i></div></button>`; }
    cardsPut('cd-plots', h); }
  cardsPut('cd-eq', eqItems().filter(it => !['bag', 'worm'].includes(it.k)).map(it => { const s = it.label(); const i = s.indexOf(' '); return `<button data-eq="${it.k}"><b>${i > 0 ? s.slice(0, i) : s}</b><span>${i > 0 ? s.slice(i + 1) : ''}</span></button>`; }).join(''));
}
// エアコンは eqItems に無い（deco.js の本体クリック）ので、設備カードから同じ順送りで
{ const _eq = eqItems; eqItems = function () { const L = _eq(); L.push({ k: 'ac', r: [-9999, -9999, 0, 0], label: () => `エアコン ${S.ac && S.ac.on ? S.ac.set + '℃' : '切'}`, tap: () => { const a = acOf(S); if (!a.on) { a.on = true; a.set = 18; } else if (a.set >= 30) a.on = false; else a.set = Math.max(18, a.set) + 1; } }); return L; }; }
setInterval(() => { if (CARDS.on && S) cardsRender(); }, 500);
addEventListener('resize', () => { const w = cardsWanted(); if (w !== CARDS.on) cardsEnable(w); else if (CARDS.on) fit(); });
addEventListener('load', () => { if (cardsWanted()) setTimeout(() => cardsEnable(true), 0); });
