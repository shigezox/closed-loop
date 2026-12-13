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
  return Math.min(innerWidth, innerHeight) < 700 && (innerHeight > innerWidth || cardsLand());
}
// スマホを横にしたら、ビジュアルだけを画面いっぱいに（2026-12-09）
function cardsLand() { return innerWidth > innerHeight && innerHeight < 560; }
function cardsVis() { const land = cardsLand(); document.body.classList.toggle('land', land);
  if (land) return { vw: innerWidth, maxH: innerHeight }; const vw = Math.min(innerWidth - 20, 640); return { vw, maxH: Math.round(Math.min(innerHeight * 0.4, vw * 0.9)) }; }
function cardsCss() {
  if (document.getElementById('cardscss')) return; const st = document.createElement('style'); st.id = 'cardscss'; st.textContent = `
body.cards .dock, body.cards #rotate, body.cards #feedhandle, body.cards #wchip, body.cards header.top, body.cards .moneybox, body.cards #drawer, body.cards .dghost { display: none !important; }
body.cards .scene { position: static; height: auto; background: none; }
body.cards #cards { position: fixed; inset: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; background: #0f1416; color: #e6e9ea; padding: calc(8px + env(safe-area-inset-top, 0px)) 10px calc(24px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 10px; font-size: 15px; }
body.cards .card { flex: none; background: #171d20; border: 1px solid #252d31; border-radius: 14px; padding: 12px 14px; }
body.cards .card h3 { margin: 0 0 8px; font-size: 12px; letter-spacing: .12em; color: #8a969c; font-weight: 700; }
body.cards .c-date { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px 10px; padding: 8px 12px; }
body.cards .c-date .d { font: 700 15px/1.2 var(--f-num, ui-monospace, monospace); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
body.cards .c-date .e { font: 600 12px var(--f-num, ui-monospace, monospace); color: #8a969c; text-align: right; }
body.cards .c-date .sp { display: flex; gap: 4px; } body.cards .c-date .sp button { background: #1f272b; border: 1px solid #2c363b; color: #c9d0d3; border-radius: 8px; padding: 4px 10px; font: 700 12px var(--f-num, ui-monospace, monospace); }
body.cards .c-date .sp button[aria-pressed="true"] { background: #e6e9ea; color: #111; border-color: #e6e9ea; } body.cards .c-date .sp button.hold { background: #4a2a24; border-color: #7a3a2e; color: #ffd9cf; }
body.cards .c-hold { position: sticky; top: 0; z-index: 15; flex: none; background: #3a2420; border: 1px solid #7a3a2e; color: #ffe3da; border-radius: 10px; padding: 7px 12px; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
body.cards .c-bars { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px 8px; }
body.cards .c-bars .v { display: grid; grid-template-columns: 1fr auto; align-items: baseline; gap: 0 2px; font-size: 10px; min-width: 0; }
body.cards .c-bars .v b { font-weight: 600; color: #8a969c; letter-spacing: -0.04em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } body.cards .c-bars .v span { font: 700 11px var(--f-num, ui-monospace, monospace); color: #dfe5e7; white-space: nowrap; }
body.cards .c-bars .v i { grid-column: 1 / -1; display: block; height: 3px; margin-top: 3px; background: #262f33; border-radius: 2px; overflow: hidden; } body.cards .c-bars .v u { display: block; height: 100%; background: #5f9ea0; }
body.cards .c-bars .v span small { font-size: 8.5px; font-weight: 600; margin-left: 1px; color: #8a969c; } body.cards .c-bars .v.bad span { color: #ff8a7a; } body.cards .c-bars .v.bad u { background: #ff6b5a; }
body.cards .c-date .tb { grid-column: 1 / -1; display: flex; gap: 3px; align-items: center; height: 14px; cursor: pointer; }
body.cards .c-date .tb em { font: 700 9px var(--f-num, ui-monospace, monospace); color: #6f7b80; font-style: normal; width: 2.2em; flex: none; }
body.cards .c-date .tb i { flex: 1; height: 6px; background: #232b2f; border-radius: 2px; overflow: hidden; position: relative; } body.cards .c-date .tb i u { position: absolute; left: 0; top: 0; bottom: 0; background: #9fd3c7; } body.cards .c-date .tb i.now { background: #2c363b; }
body.cards .c-date .tb.day i { height: 6px; }
body.cards .plots.beds { grid-template-columns: repeat(3, 1fr); } body.cards .plots.beds button { min-height: 50px; font-size: 12.5px; }
body.cards .plots.p6 { grid-template-columns: repeat(6, 1fr); } body.cards .plots.p6 button { min-height: 42px; font-size: 11px; padding: 3px 4px; }
body.cards .hvall { width: 100%; margin-top: 6px; background: #1d3320; border: 1px solid #2f7a36; color: #dff5df; border-radius: 10px; padding: 8px; font-size: 13px; font-weight: 700; } body.cards .hvall:disabled { opacity: .4; }
body.cards .eq .row { display: grid; grid-template-columns: auto 34px 1fr 34px; align-items: center; gap: 6px; background: #1f272b; border: 1px solid #2c363b; border-radius: 10px; padding: 3px 5px 3px 10px; font-size: 13px; }
body.cards .eq .row button { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: manipulation; min-height: 30px; padding: 0; justify-content: center; align-items: center; font-size: 17px; border-radius: 8px; background: #11171a; }
body.cards .eq .row b { white-space: nowrap; } body.cards .eq .row span { color: #9fd3c7; font: 700 11px var(--f-num, ui-monospace, monospace); text-align: center; }
body.cards .c-date .w { font-size: 13px; color: #8a969c; }
body.cards .c-date .m { font: 700 16px var(--f-num, ui-monospace, monospace); text-align: right; } body.cards .c-date .m.neg { color: #ff6b5a; }
body.cards .c-speed { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
body.cards .c-speed button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 10px; padding: 11px 0; font: 700 14px var(--f-num, ui-monospace, monospace); }
body.cards .c-speed button[aria-pressed="true"] { background: #e6e9ea; color: #111; border-color: #e6e9ea; }
body.cards.land #cards > * { display: none !important; } body.cards.land #cards > #cd-vis { display: block !important; position: fixed; inset: 0; z-index: 40; border-radius: 0; margin: 0; border: 0; height: 100vh !important; }
body.cards.land #cards > #cd-ask:not([hidden]) { display: grid !important; position: fixed; z-index: 60; left: 50%; bottom: 8px; transform: translateX(-50%); width: min(560px, 94vw); max-height: 70vh; overflow: auto; box-shadow: 0 6px 24px #000a; }
body.cards .c-vis { padding: 0; overflow: hidden; position: relative; background: #000; touch-action: pan-y; }
body.cards .c-vis #stage { position: relative !important; left: auto !important; top: auto !important; margin: 0 auto; }
body.cards .c-vis .osd { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; font: 700 11px var(--f-num, ui-monospace, monospace); color: #d8dde0; text-shadow: 0 1px 2px #000; pointer-events: none; }
body.cards .c-vis .dots span { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #5f656a; margin-left: 5px; } body.cards .c-vis .dots span.on { background: #9fd3c7; }
body.cards .c-vis .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 34px; height: 56px; border: 0; background: rgba(0,0,0,.35); color: #e6e8ea; font-size: 22px; border-radius: 8px; } body.cards .c-vis .nav.l { left: 4px; } body.cards .c-vis .nav.r { right: 4px; }
body.cards .c-vis .empty { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a969c; font-size: 14px; text-align: center; padding: 20px; }
body.cards .c-graph { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; } body.cards .c-graph svg { display: block; }
body.cards .c-graph .g { background: #11171a; border-radius: 8px; padding: 4px 6px 2px; }
body.cards .acts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
body.cards .acts button, body.cards .eq button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 10px; padding: 6px 9px; text-align: left; font-size: 13px; font-weight: 700; min-height: 40px; display: flex; flex-direction: column; justify-content: center; gap: 1px; }
body.cards .acts button small, body.cards .eq button small { font-weight: 500; font-size: 10.5px; color: #8a969c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
body.cards .acts button { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } body.cards .acts button small { display: block; }
body.cards .acts button:disabled { opacity: .4; }
body.cards .acts button.no { opacity: .55; }
body.cards .eq { display: flex; flex-direction: column; gap: 5px; } body.cards .eq > button { min-height: 36px; padding: 5px 10px; } body.cards .eq button { flex-direction: row; justify-content: space-between; align-items: center; }
body.cards .eq button b { font-weight: 700; } body.cards .eq button span { color: #9fd3c7; font: 700 12px var(--f-num, ui-monospace, monospace); white-space: nowrap; margin-left: 8px; }
body.cards .task { background: #11171a; }
body.cards .plots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
body.cards .plots button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 10px; min-height: 48px; padding: 5px 6px; text-align: left; position: relative; font-size: 12px; font-weight: 700; }
body.cards .plots button small { display: block; font-weight: 600; font-size: 10.5px; color: #8a969c; margin-top: 2px; }
body.cards .plots button.ready { border-color: #2f7a36; background: #142016; } body.cards .plots button.empty { color: #5f656a; font-size: 22px; text-align: center; }
body.cards .plots .bar { position: absolute; left: 6px; right: 6px; bottom: 5px; height: 3px; background: #262a2e; border-radius: 2px; overflow: hidden; } body.cards .plots .bar i { display: block; height: 100%; background: #7fb046; }
body.cards .two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } body.cards .two button { background: #1f272b; border: 1px solid #2c363b; color: #e6e9ea; border-radius: 12px; padding: 14px; font-size: 15px; font-weight: 700; }
body.cards .sheet { z-index: 20; max-height: 88vh; } body.cards .sheet:not(.open) { visibility: hidden; } @media (min-width: 900px) { body.cards #cards { padding-left: max(10px, calc(50vw - 520px)); padding-right: max(10px, calc(50vw - 520px)); } } /* PCの広い窓：はみ出す引き出しを隠し、真ん中に寄せる */
body.cards #smenu { left: 10px !important; right: 10px !important; width: auto !important; max-width: none !important; }
body.cards .toast { top: auto; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); } /* 上は電池バーと日付があるので、下に出す */
`; document.head.appendChild(st); }
function cardsBuild() {
  if (document.getElementById('cards')) return; cardsCss();
  const root = document.createElement('div'); root.id = 'cards';
  root.innerHTML = `
<section class="card c-date" id="cd-date"></section>
<div class="c-hold" id="cd-hold" hidden></div>
<section class="card c-vis" id="cd-vis"><div class="osd"><span class="nm"></span><span class="dots"></span></div><button class="nav l" aria-label="前">‹</button><button class="nav r" aria-label="次">›</button><div class="empty" id="cd-visempty" hidden></div></section>
<section class="card"><div class="c-bars" id="cd-graph"></div></section>
<section class="card"><div class="acts" id="cd-tools"></div></section>
<section class="card"><h3>栽培槽</h3><div id="cd-plots"></div></section>
<section class="card"><h3>設備</h3><div class="eq" id="cd-eq"></div></section>
<section class="card two" id="cd-more"><button data-cd="shop">お店</button><button data-cd="rec">記録・設定</button><button data-cd="result" style="grid-column:1/-1">まとめ（リザルト）</button><button data-cd="door" style="grid-column:1/-1" id="cd-door">本編への扉（練習を飛ばすのもここ）</button></section>`;
  document.body.appendChild(root);
  const vis = root.querySelector('#cd-vis');
  vis.querySelector('.nav.l').onclick = e => { e.stopPropagation(); cardsCam(-1); }; vis.querySelector('.nav.r').onclick = e => { e.stopPropagation(); cardsCam(1); };
  { let x0 = null, y0 = null; vis.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    vis.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) cardsCam(dx < 0 ? 1 : -1); }, { passive: true }); }
  root.addEventListener('click', e => {

    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sp) { if (S.hold) holdOff(); if (typeof ROBOT === 'object') ROBOT.resume = null; setSpeed(spOf(b)); cardsRender(true); return; }
    if (b.dataset.hold) { holdOff(); return; }
    if (b.dataset.step) { if (e.detail === 0) cardsStep(b.dataset.k, +b.dataset.step); return; } // 指・マウスは押した瞬間（pointerdown）で動かす。キーボードだけここ
    if (b.dataset.hv) { let n = 0; for (let i = 0; i < S.slots; i++) if (S.plants[i] && plantCanH(i)) { act(() => harvest(S, i)); n++; } toast(n ? `${n}株を収穫した` : '収穫どきの株はない'); cardsRender(true); return; }
    if (b.dataset.cd === 'shop') { shopTab = '消耗品'; return curSheet === 'shop' ? closeSheets() : openSheet('shop'); }
    if (b.dataset.cd === 'rec') { recView = ''; return curSheet === 'rec' ? closeSheets() : openSheet('rec'); }
    if (b.dataset.tile) { const t = cardsTile(b.dataset.tile); if (!t) return; if (!t.ok) { if (t.shop) { shopTab = '消耗品'; openSheet('shop'); toast(`${t.label}がありません。お店で買えます。`); } return; } act(() => t.run({ x: TANK_RECT.x + TANK_RECT.w / 2, y: TANK_RECT.y + 20 })); cardsRender(true); return; }
    if (b.dataset.eq) { const it = eqItems().find(x => x.k === b.dataset.eq); if (it) { it.tap(); renderAll(true); save(); cardsRender(true); } return; }
    if (b.dataset.plot != null) { const i = +b.dataset.plot; if (!S.plants[i]) return openPicker(i); if (plantCanH(i)) { const sp = S.plants[i].sp; act(() => harvest(S, i)); showTip(PLANT[sp] ? sp : 'channel'); } else pullPlant(i); cardsRender(true); return; }
    if (b.dataset.scope === 'on') { S.scopeAt = 0.5; if (!S.scopeSeen) { S.scopeSeen = true; addLog(S, '顕微鏡で培地の粒をのぞいた。ぬめり（バイオフィルム）の中で硝化菌が動いている（想像図）。', 'good'); } save(); cardsCamTo('scope'); return; }
    if (b.dataset.scope === 'off') { S.scopeAt = null; save(); cardsRender(true); return; }
    // やることの「go」ボタンは従来の data-a 経由（ui.js の委譲が拾う）
  });
}
// −／＋：押しっぱなしで繰り返し、だんだん速く（0.4秒後から、1秒に8回→最大40回）。保存は離したとき
function cardsStep(k, d) { const it = eqItems().find(x => x.k === k); if (!it || !it.step) return false; it.step(d); renderAll(true); cardsRender(true); return true; }
{ let rep = null; const stop = () => { if (!rep) return; clearTimeout(rep.t); rep = null; save(); };
  addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('#cards button[data-step]'); if (!b) return; e.preventDefault(); stop();
    const k = b.dataset.k, d = +b.dataset.step; if (!cardsStep(k, d)) return; rep = { t0: performance.now() };
    const go = () => { if (!rep) return; cardsStep(k, d); const el = (performance.now() - rep.t0) / 1000; rep.t = setTimeout(go, Math.max(25, 125 - el * 40)); };
    rep.t = setTimeout(go, 400); });
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, stop);
  addEventListener('contextmenu', e => { if (rep) e.preventDefault(); }); }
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
  const { vw, maxH } = cardsVis(), asp = R.w / R.h;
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
// 時間の流れの帯：速さボタンの下。1週間（7本、今日の分だけ時刻で伸びる）か1日（1本＝24時間）。タップで切り替え。毎フレーム伸ばす
CARDS.tbWeek = false; // 1日（1本＝24時間）だけ。1週間の7本はやめた（2026-12-09）
function cardsTbHtml() {
  if (!CARDS.tbWeek) return `<div class="tb day" id="cd-tb"><em>1日</em><i class="now"><u></u></i></div>`;
  return `<div class="tb" id="cd-tb" title="タップで1日に"><em>1週</em>${'月火水木金土日'.split('').map(() => '<i><u></u></i>').join('')}</div>`;
}
function cardsTbTick() {
  requestAnimationFrame(cardsTbTick); if (!CARDS.on || !S) return; const el = document.getElementById('cd-tb'); if (!el) return;
  const h = ((S.t + (speed > 0 && !S.hold ? acc : 0)) % 24 + 24) % 24 / 24, bars = el.querySelectorAll('u');
  if (!CARDS.tbWeek) { bars[0].style.width = (h * 100).toFixed(2) + '%'; return; }
  const wd = (realDate(S).getDay() + 6) % 7; // 月曜はじまり
  bars.forEach((u, i) => { u.style.width = i < wd ? '100%' : i > wd ? '0%' : (h * 100).toFixed(2) + '%'; u.parentNode.classList.toggle('now', i === wd); });
}
requestAnimationFrame(cardsTbTick);
// ---- 各カードの中身 ----
// 売り場の欄に行を足すときは、ここ（URI_LINES）に関数を入れる。売り場の欄は shop.js の uriCard（2026-12-13 整理：前は各層が文字を差し込んでいた）。返した文字がそのまま並ぶ（空なら出ない）
const URI_LINES = [], URI_FX = []; // URI_LINES：固定費の行の上に並ぶ行／URI_FX：固定費の行の末尾に足す文
function uriLines(L) { return L.map(f => { try { return f(S) || ''; } catch (e) { return ''; } }).join(''); }
function cardsPut(id, html) { if (CARDS.html[id] === html) return; const el = document.getElementById(id); if (!el) return; CARDS.html[id] = html; el.innerHTML = html; }
function cardsRender(force) {
  if (!CARDS.on || !S) return; if (force) CARDS.html = {};
  // 日付：1行目に暦と何日目、2行目に時刻・天気とお金。下に速さの帯（実時間／早送り）
  { const D = realDate(S), E = elapsedYMD(S), wx = { sunny: '晴れ', cloudy: 'くもり', rain: '雨', typhoon: '台風' }[S.weather] || '';
    const ymd = `${D.getFullYear()}/${D.getMonth() + 1}/${D.getDate()}`, el = `${E.y ? E.y + '年' : ''}${E.m ? E.m + 'ヶ月' : ''}${E.d}日目`;
    const sp = S.hold ? `<button data-hold="1" class="hold">⏸ 止まっています・押すと再開</button>` : (isMain(S) ? MAIN_SPEEDS.map(x => x[1]) : SPEEDS).map(v => `<button data-sp="${spKey(v)}" aria-pressed="${speed === v}">${speedLabel(v)}</button>`).join('');
    cardsPut('cd-date', isMain(S) ? `<div class="d">${ymd} ${hourOf(S)}時・${wx}</div><div class="e">${el}　<span class="m ${S.money < 0 ? 'neg' : ''}">${yen(S.money)}</span></div><div class="sp sp5">${sp}</div>${cardsTbHtml()}` : `<div class="d">${ymd} ${hourOf(S)}時・${wx}</div><div class="e">${el}</div><div class="sp">${sp}</div><div class="m ${S.money < 0 ? 'neg' : ''}">${yen(S.money)}</div>${cardsTbHtml()}`); }
  // いまの値：最後に測った値を横棒で（7日より前の測定は —）。危ないときは赤
  { const Hh = S.hist || { T: [], ph: [] }, n = Hh.T.length;
    const tl = (S.testLog || []).filter(r => S.t - r.t < 168), nl = (S.nh3Log || []).filter(r => S.t - r.t < 168);
    const fromH = k => (Hh[k] || []).map((v, i) => [n - 1 - i, v]), fromL = (log, k) => log.map(r => [S.t - r.t, r[k]]);
    const days = pts => { const a = Array.from({ length: 7 }, () => []); for (const [ago, v] of pts) { if (v == null || isNaN(v)) continue; const d = Math.floor(ago / 24); if (d >= 0 && d < 7) a[6 - d].push(+v); } return a.map(x => x.length ? x.reduce((p, q) => p + q, 0) / x.length : null); };
    const alive = S.fish.filter(f => !f.dead); S.fishPeak = Math.max(S.fishPeak || 0, alive.length);
    const need = S.nInAvg || 0, bact = Math.min(S.aob, S.nob) / Math.max(1, need); // 魚の元気＝平均の調子、硝化菌＝餌の量に対して菌が足りているか（1.1以上で十分）
    const light = isMain(S) ? Math.max(0, ...Array.from({ length: S.slots || 1 }, (_, i) => bedPPFD(S, i))) : totalPPFD(S); // 光＝ベッドに当たる明るさ（µmol）。本編はいちばん明るいベッド
    const fw = days(fromH('fw')); fw[6] = fishBiomass(S); /* 今日のぶんは今の値（売った分がすぐ減って見えるように。前は今日の平均だった） */ const fwMax = Math.max(1, ...fw.filter(v => v != null)) * 1.15;
    const rows = [
      [isMain(S) ? 'ハウス内' : '室温', [roomT(S)], [-5, 38], v => v < 5 || v > 35, v => v.toFixed(0) + '℃'], // 外気温は全景の左上に
      ['水温', days(fromH('T')), [0, 36], v => { const f = S.fish.find(x => !x.dead), o = FISH[(f && f.sp) || 'goldfish'].tOk; return v < o[0] || v > o[1]; }, v => v.toFixed(1) + '℃'],
      ...(S.eq.dometer ? [['酸素', [S.DO], [0, 12], v => v < 5, v => v.toFixed(1) + 'mg']] : []), // 溶存酸素計を買ったときだけ
      ['pH', days(hasPhMeter(S) ? fromH('ph') : fromL(tl, 'ph')), [5.5, 8.5], v => v < 6.2 || v > 8, v => v.toFixed(1)],
      ['アンモニア', days(fromL(nl, 'v')), [0, 3], v => v >= 1, v => v.toFixed(v < 1 ? 2 : 1)], // 名前が長いので単位なし（mg/L）
      ['亜硝酸', days(fromL(tl, 'no2')), [0, 5], v => v >= 1, v => v.toFixed(1) + 'mg'],
      ['硝酸', days(fromL(tl, 'no3')), [0, 250], v => v > 150, v => Math.round(v) + 'mg'],
      ['KH', days(fromL(tl, 'kh')), [0, 12], v => v < 2, v => v.toFixed(0) + '°'],
      ...((S.inv.fetest > 0 || S.feTest) ? [['鉄', days(S.feTest ? [[S.t - S.feTest.t, S.feTest.v]] : []), [0, 3], v => v < 0.15 || v > 3, v => v + 'mg']] : []), // 鉄の試薬を持っているときだけ。最後に測った値
      ['水量', [S.vol], [0, S.cap], v => v < S.cap * 0.9, v => Math.round(v).toLocaleString() + 'L'], // 水の量（蒸発で減る）。棒は満水に対して
      ['魚の数', [alive.length], [0, Math.max(1, S.fishPeak || 0)], () => false, v => v + '匹'], // 棒は今までで一番多かったときに対して（売ると減るので赤にはしない）
      ['総重量', fw, [0, fwMax], () => false, v => v >= 1000 ? (v / 1000).toFixed(1) + 'kg' : Math.round(v) + 'g'],
      ['魚の元気', [alive.length ? alive.reduce((p, f) => p + f.hp, 0) / alive.length : null], [0, 100], v => v < 60, v => Math.round(v) + ''],
      ['硝化菌', [need < 1 ? null : bact], [0, 1.5], v => v < 0.7, v => Math.round(v * 100) + '%'], // 菌が1日に処理できる量÷餌から出る量。110%以上で十分
      ...(isMain(S) && S.bsf ? [['ミズアブ', [S.bsf.larvae || 0], [0, 600], () => false, v => v >= 1000 ? (v / 1000).toFixed(1) + 'kg' : Math.round(v) + 'g']] : []), // 幼虫の重さ（100gは種として残し、130gから集められる）
      ['光', [light], [0, 800], () => false, v => Math.round(v) + 'µmol'],
    ];
    cardsPut('cd-graph', rows.map(([nm, a, [lo, hi], bad, fmt]) => { const last = [...a].reverse().find(v => v != null);
      return `<div class="v${last != null && bad(last) ? ' bad' : ''}"><b>${nm}</b><span>${last == null ? '—' : fmt(last).replace(/^([-\d.,]+)([^\d.,].*)$/, '$1<small>$2</small>')}</span><i><u style="width:${last == null ? 0 : Math.max(3, Math.min(100, (last - lo) / (hi - lo) * 100)).toFixed(0)}%"></u></i></div>`; }).join('')); }
  // 道具：餌（練習）→ 試験紙 → 足し水・水換え → 排泥 → 試薬・粉もの。品切れは後ろで薄く
  { const ORD = ['feed1', 'feed3', 'strip', 'top', 'change', 'vac', 'drain', 'bsf', 'nh3', 'fetest', 'lime', 'potash', 'iron', 'starter'];
    const all = [...drawerTiles('feed'), ...drawerTiles('test'), ...drawerTiles('add')].sort((a, b) => (!a.ok - !b.ok) || (ORD.indexOf(a.id) - ORD.indexOf(b.id)));
    let h = all.map(t => `<button data-tile="${t.id}" class="${t.ok ? '' : 'no'}">${t.label}<small>${t.n}${!t.ok && t.shop ? '・お店へ' : ''}</small></button>`).join('');
    if (S.eq.scope) h += S.scopeAt != null ? `<button data-scope="off">顕微鏡をしまう<small>培地の粒をのぞいている</small></button>` : `<button data-scope="on">顕微鏡を置く<small>培地の粒の表面をのぞく</small></button>`;
    cardsPut('cd-tools', h); }
  // 栽培槽：ひと枠のマス目。収穫どきは緑。空きは＋。本編は「収穫どきを全部採る」
  { let h = '', ready = 0; for (let i = 0; i < S.slots; i++) { const p = S.plants[i]; if (!p) { h += `<button class="empty" data-plot="${i}">＋</button>`; continue; } const P = PLANT[p.sp], can = plantCanH(i), pct = Math.min(100, Math.floor(p.g * 100)); if (can) ready++;
      h += `<button class="${can ? 'ready' : ''}" data-plot="${i}">${P.short}${p.n > 1 ? '×' + p.n : ''}<small>${p.bolted ? 'とう立ち・' : ''}${can ? (P.type === 'fruit' ? `実${p.ripe}` : `¥${salePrice(S, p)}`) : `${pct}%`}</small><div class="bar"><i style="width:${P.type === 'fruit' && p.g >= 1 ? 100 : pct}%"></i></div></button>`; }
    cardsPut('cd-plots', `<div class="plots${isMain(S) ? ' beds' : S.slots > 12 ? ' p6' : ''}">${h}</div>` + (isMain(S) ? `<button class="hvall" data-hv="1" ${ready ? '' : 'disabled'}>収穫どきを全部採る${ready ? `（${ready}株）` : ''}</button>` : '')); }
  cardsPut('cd-eq', eqItems().filter(it => !['bag', 'worm', 'robot'].includes(it.k)).map(it => { const s = it.label(); const i = s.indexOf(' '), nm = i > 0 ? s.slice(0, i) : s, v = i > 0 ? s.slice(i + 1) : '';
    if (it.step) return `<div class="row"><b>${nm}</b><button data-k="${it.k}" data-step="-1">−</button><span>${v}</span><button data-k="${it.k}" data-step="1">＋</button></div>`;
    return `<button data-eq="${it.k}"><b>${nm}</b><span>${v}</span></button>`; }).join(''));
}
// エアコンは eqItems に無い（deco.js の本体クリック）ので、設備カードから同じ順送りで
{ const _eq = eqItems; eqItems = function () { const L = _eq(); if (!isMain(S)) L.push({ k: 'ac', r: [-9999, -9999, 0, 0], label: () => `エアコン ${S.ac && S.ac.on ? S.ac.set + '℃' : '切'}`, step: d => { const a = acOf(S); if (!a.on) { if (d > 0) { a.on = true; a.set = 18; } return; } if (d < 0 && a.set <= 18) { a.on = false; return; } a.set = Math.max(18, Math.min(30, a.set + d)); }, tap: () => { const a = acOf(S); if (!a.on) { a.on = true; a.set = 18; } else if (a.set >= 30) a.on = false; else a.set = Math.max(18, a.set) + 1; } }); return L; }; }
setInterval(() => { if (CARDS.on && S) cardsRender(); }, 500);
addEventListener('resize', () => { const w = cardsWanted(); if (w !== CARDS.on) cardsEnable(w); else if (CARDS.on) fit(); });
addEventListener('load', () => { if (cardsWanted()) setTimeout(() => cardsEnable(true), 0); });
