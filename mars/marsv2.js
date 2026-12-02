// ===== 縦画面の試作（v2）：監視モニター1枚＋大きな数字4つ＋流れる文字＋大きなボタン。計算と絵は今のまま使う =====
// 縦持ちのスマホで自動的に入る。?ui=v2 で強制、?ui=v1 で今の画面
var V2 = { on: false, cam: 0, lastFeed: '', tiles: '' };
var V2_CAMS = [
  { id: 'tank', ja: 'タンク内カメラ', en: 'In-tank camera', r: () => ({ x: TCAM.x, y: TCAM.y + 11, w: TCAM.w, h: TCAM.h - 11 }) },
  { id: 'racksAB', ja: 'ラック A・B', en: 'Racks A–B', r: () => ({ x: 458, y: 226, w: 340, h: 252 }) },
  { id: 'racksCD', ja: 'ラック C・D・リアクター', en: 'Racks C–D · reactor', r: () => ({ x: 786, y: 226, w: 412, h: 252 }) },
  { id: 'tanks', ja: 'タンクとろ過列', en: 'Tanks and filtration', r: () => ({ x: 6, y: 284, w: 468, h: 194 }) },
  { id: 'ext', ja: '外部カメラ', en: 'Exterior camera', r: () => ({ x: 40, y: 36, w: 300, h: 169 }) },
  { id: 'wide', ja: '区画の全景', en: 'Whole module', r: () => ({ x: 0, y: 0, w: 1200, h: 480 }) },
];
function v2Wanted() { try { const q = new URLSearchParams(location.search).get('ui'); if (q === 'v2') return true; if (q === 'v1') return false; } catch (e) {} return innerHeight > innerWidth && innerWidth < 820; }
function v2Css() { if (document.getElementById('v2css')) return; const st = document.createElement('style'); st.id = 'v2css'; st.textContent = `
body.v2 .moneybox, body.v2 .dock, body.v2 #rotate, body.v2 #feedhandle, body.v2 #wchip { display: none !important; }
body.v2 #v2 { position: fixed; left: 0; right: 0; top: var(--hdr, 48px); bottom: calc(64px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; background: #0b0d0f; z-index: 1; }
body.v2 #v2mon { position: relative; flex: none; display: flex; align-items: center; justify-content: center; background: #000; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
body.v2 #v2mon #stage { position: relative !important; left: auto !important; top: auto !important; }
body.v2 #v2mon .osd { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; font: 700 11px ui-monospace, Menlo, monospace; color: #dfe3e6; background: linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,0)); pointer-events: none; z-index: 2; letter-spacing: .04em; }
body.v2 #v2mon .dots span { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #5f656a; margin-left: 5px; }
body.v2 #v2mon .dots span.on { background: #7fd7ff; }
body.v2 #v2mon .nav { position: absolute; top: 50%; transform: translateY(-50%); width: 34px; height: 56px; border: 0; background: rgba(0,0,0,.35); color: #e6e8ea; font-size: 22px; z-index: 2; border-radius: 6px; }
body.v2 #v2mon .nav.l { left: 4px; } body.v2 #v2mon .nav.r { right: 4px; }
body.v2 #v2g { flex: none; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 8px; background: #111416; border-bottom: 1px solid #22262a; }
body.v2 #v2g button { background: #15181b; border: 1px solid #262a2e; border-radius: 8px; padding: 6px 6px 5px; text-align: left; color: #e6e8ea; min-height: 56px; }
body.v2 #v2g .k { font: 700 10px ui-monospace, Menlo, monospace; color: #8a9096; letter-spacing: .04em; }
body.v2 #v2g .v { font: 700 19px ui-monospace, Menlo, monospace; margin-top: 2px; white-space: nowrap; }
body.v2 #v2g .s { font: 600 10px ui-monospace, Menlo, monospace; color: #6d7277; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
body.v2 #v2g button.warn { border-color: #6b5420; } body.v2 #v2g button.bad { border-color: #7a2c26; background: #1d1414; }
body.v2 #v2feed { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 4px 0 12px; }
body.v2 #v2feed .it { padding: 10px 14px; border-bottom: 1px solid #1a1d20; }
body.v2 #v2feed .hd { font: 700 10.5px ui-monospace, Menlo, monospace; color: #6d7277; letter-spacing: .04em; margin-bottom: 3px; }
body.v2 #v2feed .hd b { font-weight: 700; margin-right: 6px; }
body.v2 #v2feed .tx { font-size: 15px; line-height: 1.55; color: #d6d9dc; }
body.v2 #v2feed .why { font-size: 13px; line-height: 1.55; color: #8a9096; margin-top: 3px; }
body.v2 #v2feed .go { margin-top: 8px; background: #2f6fb0; color: #fff; border: 0; border-radius: 8px; padding: 9px 14px; font-size: 14px; font-weight: 700; }
body.v2 #v2feed .src-earth b { color: #7fd7ff; } body.v2 #v2feed .src-bad b { color: #ff6b5a; } body.v2 #v2feed .src-warn b { color: #ffb04a; } body.v2 #v2feed .src-good b { color: #9fe3b1; } body.v2 #v2feed .src-sys b { color: #8a9096; }
body.v2 #v2bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 9; display: grid; grid-template-columns: repeat(5, 1fr); background: #0f1113; border-top: 1px solid #262a2e; padding-bottom: env(safe-area-inset-bottom, 0px); }
body.v2 #v2bar button { background: none; border: 0; color: #c9ccce; height: 64px; font-size: 12px; font-weight: 600; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
body.v2 #v2bar button i { font-style: normal; font-size: 20px; line-height: 1; }
body.v2 #v2bar button .n { position: absolute; margin: -26px 0 0 26px; background: #c23b2b; color: #fff; font-size: 10px; border-radius: 9px; padding: 1px 5px; }
body.v2 #smenu { left: 8px !important; right: 8px !important; top: auto !important; bottom: calc(72px + env(safe-area-inset-bottom, 0px)) !important; width: auto !important; max-width: none !important; max-height: 55vh; overflow-y: auto; z-index: 12; }
body.v2 #smenu .btn { min-height: 44px; font-size: 15px; }
body.v2 .sheet { z-index: 10; }
body.v2 #crewmsg { left: 8px !important; right: 8px; bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important; max-width: none; }
body.v2 .picker { top: calc(var(--hdr, 48px) + 8px) !important; bottom: calc(64px + env(safe-area-inset-bottom, 0px)) !important; left: 0 !important; right: 0 !important; max-height: none !important; width: auto !important; transform: none !important; border-radius: 12px 12px 0 0 !important; z-index: 12 !important; overscroll-behavior: contain; padding-top: 0 !important; }
body.v2 .picker .pk-head { position: sticky; top: 0; z-index: 3; background: #0f1214 !important; color: #e6e8ea !important; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; padding: 12px 14px !important; margin: 0 0 8px !important; border-bottom: 1px solid #22262a; }
body.v2 .picker .pk-head b { color: #e6e8ea !important; font-size: 16px; }
body.v2 .picker .pk-head span { color: #8a9096 !important; font-size: 12px; flex: 1 1 100%; order: 3; }
body.v2 .picker .pk-head button { margin-left: auto; min-height: 40px; padding: 8px 14px; background: #2c3034 !important; color: #e6e8ea !important; border: 0 !important; border-radius: 8px; font-size: 14px; }
#v2sheet { position: fixed; left: 0; right: 0; bottom: calc(64px + env(safe-area-inset-bottom, 0px)); top: calc(var(--hdr, 48px) + 8px); z-index: 11; background: #0f1214; border-top: 1px solid #2c3034; border-radius: 12px 12px 0 0; display: none; flex-direction: column; color: #e6e8ea; box-shadow: 0 -10px 30px rgba(0,0,0,.5); }
#v2sheet.open { display: flex; }
#v2sheet .sh { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid #22262a; font-weight: 700; font-size: 16px; }
#v2sheet .sh button { background: #2c3034; border: 0; color: #e6e8ea; border-radius: 8px; padding: 8px 12px; font-size: 14px; }
#v2sheet .sb { flex: 1; overflow-y: auto; padding: 10px 12px 20px; }
#v2sheet .row { display: block; width: 100%; text-align: left; background: #15181b; border: 1px solid #262a2e; color: #e6e8ea; border-radius: 10px; padding: 14px; margin-bottom: 8px; font-size: 16px; font-weight: 600; }
#v2sheet .row small { display: block; font-weight: 500; color: #8a9096; font-size: 13px; margin-top: 3px; }
#v2sheet .rk { margin: 14px 2px 6px; font: 700 12px ui-monospace, Menlo, monospace; color: #8a9096; letter-spacing: .06em; }
#v2sheet .tier { display: grid; grid-template-columns: 44px repeat(4, 1fr); gap: 6px; margin-bottom: 6px; }
#v2sheet .tier .tl { background: #1c1f22; border: 1px solid #2c3034; color: #c9ccce; border-radius: 8px; font: 700 12px ui-monospace, Menlo, monospace; }
#v2sheet .cell { background: #15181b; border: 1px solid #262a2e; border-radius: 8px; min-height: 58px; padding: 6px; color: #e6e8ea; text-align: left; position: relative; }
#v2sheet .cell .nm { font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } #v2sheet .cell .pc { font: 600 11px ui-monospace, Menlo, monospace; color: #8a9096; }
#v2sheet .cell .bar { position: absolute; left: 6px; right: 6px; bottom: 6px; height: 4px; background: #262a2e; border-radius: 2px; overflow: hidden; } #v2sheet .cell .bar i { display: block; height: 100%; background: #5cc27e; }
#v2sheet .cell.empty { color: #5f656a; font-size: 22px; text-align: center; } #v2sheet .cell.ready { border-color: #2f7a36; background: #142016; } #v2sheet .cell.trouble { border-color: #6b5420; } #v2sheet .cell.dead { border-color: #7a2c26; }
#v2sheet .top2 { display: flex; gap: 8px; margin-bottom: 6px; } #v2sheet .top2 button { flex: 1; background: #2f7a36; border: 0; color: #fff; border-radius: 10px; padding: 12px; font-size: 15px; font-weight: 700; } #v2sheet .top2 button:disabled { background: #22262a; color: #5f656a; }
`; document.head.appendChild(st); }
function v2Build() {
  if (document.getElementById('v2')) return; v2Css();
  const root = document.createElement('div'); root.id = 'v2';
  root.innerHTML = `<div id="v2mon"><div class="osd"><span class="nm"></span><span class="dots"></span></div><button class="nav l" aria-label="prev">‹</button><button class="nav r" aria-label="next">›</button></div><div id="v2g"></div><div id="v2feed"></div>`;
  document.body.appendChild(root);
  const bar = document.createElement('nav'); bar.id = 'v2bar';
  bar.innerHTML = [['plant', '🌱', L('植える', 'Plant')], ['fish', '🐟', L('餌・魚', 'Feed · fish')], ['equip', '⚙', L('設備', 'Equipment')], ['shop', '▣', L('積み荷', 'Stores')], ['rec', '≡', L('記録', 'Log')]].map(([k, i, t]) => `<button data-v2="${k}"><i>${i}</i>${t}</button>`).join('');
  document.body.appendChild(bar);
  const sh = document.createElement('div'); sh.id = 'v2sheet'; sh.innerHTML = '<div class="sh"><span class="tt"></span><button data-v2close>' + L('閉じる', 'Close') + '</button></div><div class="sb"></div>'; document.body.appendChild(sh);
  const mon = root.querySelector('#v2mon');
  mon.querySelector('.nav.l').onclick = e => { e.stopPropagation(); v2Cam(-1); }; mon.querySelector('.nav.r').onclick = e => { e.stopPropagation(); v2Cam(1); };
  { let x0 = null, y0 = null; mon.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); mon.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) v2Cam(dx < 0 ? 1 : -1); x0 = null; }, { passive: true }); }
  bar.addEventListener('click', e => { const b = e.target.closest('[data-v2]'); if (!b) return; v2Action(b.dataset.v2); });
  sh.addEventListener('click', e => { if (e.target.closest('[data-v2close]')) v2SheetClose(); });
  root.querySelector('#v2g').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return; if (b.dataset.t === 'eclss') { recView = 'fin'; openSheet('rec'); } else openSheet('tank'); });
}
function v2Cam(d) { V2.cam = (V2.cam + d + V2_CAMS.length) % V2_CAMS.length; try { localStorage.setItem('clm-v2cam', V2.cam); } catch (e) {} closeMenu(); fit(); }
function v2Enable(on) {
  V2.on = on; document.body.classList.toggle('v2', on);
  if (on) { v2Build(); const mon = document.getElementById('v2mon'), st = $('stage'); if (st.parentNode !== mon) mon.insertBefore(st, mon.querySelector('.nav.l')); try { const c = +localStorage.getItem('clm-v2cam'); if (c >= 0 && c < V2_CAMS.length) V2.cam = c; } catch (e) {} }
  else { const st = $('stage'), sc = document.getElementById('scene'); if (sc && st.parentNode !== sc) sc.appendChild(st); }
  fit(); if (typeof renderAll === 'function') renderAll(true);
}
// 画面合わせ：モニターに選んだカメラの範囲だけを、くっきり描く
{ const _fit = fit; fit = function () {
  if (!V2.on) return _fit();
  const cam = V2_CAMS[V2.cam], R = cam.r(), mon = document.getElementById('v2mon');
  const vw = Math.min(innerWidth, 640), maxH = Math.round(Math.min(innerHeight * 0.38, vw * 0.75)), asp = R.w / R.h;
  let cw = vw, ch = Math.round(vw / asp); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * asp); }
  const dpr = Math.min(2, window.devicePixelRatio || 1), sc = cw / R.w;
  mon.style.height = maxH + 'px';
  VIEW.scale = sc; VIEW.mx = 0; VIEW.my = 0; VIEW.myB = 0; VIEW.left = 0; VIEW.top = 0; V2.R = R;
  const st = $('stage'); st.style.width = cw + 'px'; st.style.height = ch + 'px';
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  ctx.setTransform(sc * dpr, 0, 0, sc * dpr, -R.x * sc * dpr, -R.y * sc * dpr);
  const hd = $('top'); if (hd) document.documentElement.style.setProperty('--hdr', hd.offsetHeight + 'px');
  mon.querySelector('.nm').textContent = L(cam.ja, cam.en); mon.querySelector('.dots').innerHTML = V2_CAMS.map((c, i) => `<span class="${i === V2.cam ? 'on' : ''}"></span>`).join('');
}; }
{ const _sfe = sceneFromEvent; sceneFromEvent = function (e) { if (!V2.on) return _sfe(e); const r = cv.getBoundingClientRect(), R = V2.R; return { x: R.x + (e.clientX - r.left) / r.width * R.w, y: R.y + (e.clientY - r.top) / r.height * R.h }; }; }
{ const _sts = sceneToScreen; sceneToScreen = function (p) { if (!V2.on) return _sts(p); const r = cv.getBoundingClientRect(), R = V2.R; return { x: r.left + (p.x - R.x) / R.w * r.width, y: r.top + (p.y - R.y) / R.h * r.height }; }; }
checkOrientation = function () { const el = $('rotate'); if (el) el.hidden = true; }; // 縦画面で遊べるので、横向きをすすめる表示は出さない
// ===== 大きな数字4つ：普段は水温・酸素・亜硝酸・備蓄。危ない物が出たら入れ替わる =====
function v2Tiles() {
  const p = typeof Pc === 'function' ? Pc(S) : 5, V = S.vit || { store: 60, sev: 0 }, days = foodDaysLeft(S), left = Math.max(0, Math.ceil((S.nextShip - S.t) / 24)), loss = crewLoss(S), cap = S.kwhCap || 9, u = S.kwhToday || 0;
  const lv = (v, g, w) => gaugeCls(v, g, w);
  const all = [
    { id: 'T', k: L('水温', 'WATER'), v: S.T.toFixed(1) + '°', s: L('適温 26〜30', 'ok 26–30'), c: lv(S.T, [24, 30], [18, 32]) },
    { id: 'DO', k: L('酸素', 'OXYGEN'), v: S.DO.toFixed(1), s: 'mg/L', c: lv(S.DO, [5, 12], [3.5, 12]) },
    { id: 'NO2', k: L('亜硝酸', 'NITRITE'), v: C.no2(S).toFixed(2), s: 'mg/L', c: lv(C.no2(S), [0, 0.5], [0, 1]) },
    { id: 'NH3', k: L('アンモニア', 'AMMONIA'), v: C.tan(S).toFixed(2), s: 'mg/L', c: lv(C.tan(S), [0, 0.5], [0, 1]) },
    { id: 'pH', k: 'pH', v: pH(S).toFixed(2), s: L('目標 7.0', 'target 7.0'), c: lv(pH(S), [6.6, 7.4], [6.2, 7.8]) },
    { id: 'P', k: L('リン', 'PHOSPH.'), v: p.toFixed(1), s: 'mg/L', c: p < 1.5 ? 'bad' : p < 3 ? 'warn' : 'good' },
    { id: 'R', k: L('備蓄', 'RATIONS'), v: days + '', s: L(`便まで ${left}`, `ship in ${left}`), c: days < left * 0.9 ? 'bad' : 'good', t: 'eclss' },
    { id: 'VIT', k: L('ビタミン', 'VITAMINS'), v: V.sev > 0 ? Math.round(V.sev * 100) + '%' : Math.round(V.store) + '', s: V.sev > 0 ? L('壊血病', 'scurvy') : L('ソル分', 'sols'), c: V.sev > 0 ? 'bad' : V.store < 20 ? 'warn' : 'good', t: 'eclss' },
    { id: 'PWR', k: L('電力', 'POWER'), v: u.toFixed(1), s: `/ ${cap.toFixed(0)} kWh`, c: u > cap * 0.9 ? 'bad' : u > cap * 0.7 ? 'warn' : 'good', t: 'eclss' },
    { id: 'W', k: L('体重', 'CREW'), v: (loss > 0.05 ? '−' : '') + loss.toFixed(1), s: 'kg', c: loss > 9 ? 'bad' : loss > 5 ? 'warn' : 'good', t: 'eclss' },
  ];
  const by = id => all.find(a => a.id === id), base = ['T', 'DO', 'NO2', 'R'].map(by), rank = { bad: 2, warn: 1, good: 0 };
  const alarm = all.filter(a => a.c !== 'good' && !base.includes(a)).sort((a, b) => rank[b.c] - rank[a.c]);
  const out = base.slice(); for (const a of alarm) { const i = out.findIndex(o => o.c === 'good' && o.id !== 'R'); if (i < 0) break; out[i] = a; }
  return out;
}
function v2RenderTiles() { const el = document.getElementById('v2g'); if (!el) return; const col = { good: '#9fe3b1', warn: '#ffb04a', bad: '#ff6b5a' };
  const h = v2Tiles().map(t => `<button data-t="${t.t || 'tank'}" class="${t.c}"><div class="k">${t.k}</div><div class="v" style="color:${col[t.c] || '#e6e8ea'}">${t.v}</div><div class="s">${t.s}</div></button>`).join('');
  if (h !== V2.tiles) { el.innerHTML = h; V2.tiles = h; } }
// ===== 流れる文字：出来事・地球からの通信・系の記録を1本に。新しい物が上 =====
{ const _log = addLog; addLog = function (S, msg, kind) { const r = _log(S, msg, kind); if (S && S.log && S.log[0]) S.log[0].tt = S.t; return r; }; }
function v2Feed() {
  const items = [];
  (S.log || []).slice(0, 60).forEach((l, i) => { if (/^達成：|Achieved:/.test(l.msg) && false) return; items.push({ t: l.tt != null ? l.tt : S.t - 0.001 * (i + 1) - 9999, src: l.kind === 'bad' ? 'bad' : l.kind === 'warn' ? 'warn' : l.kind === 'good' ? 'good' : 'sys', tag: l.kind === 'bad' ? L('警報', 'ALERT') : l.kind === 'warn' ? L('注意', 'CAUTION') : l.kind === 'good' ? L('記録', 'LOG') : L('記録', 'LOG'), at: l.at, tx: l.msg }); });
  if (typeof commsArrived === 'function') commsArrived(S).slice(0, 25).forEach(m => { const stale = m.a && !todoItems().some(it => it.t === m.t); items.push({ t: m.at, src: 'earth', tag: L('地球', 'EARTH'), at: `SOL ${Math.floor((m.at - (90 * 24 + 8)) / 24) + 1} ${fmtT(m.at)}`, tx: m.t, why: m.why, a: !stale && m.a, i: m.i, go: m.go }); m.read = true; });
  items.sort((a, b) => b.t - a.t);
  return items.slice(0, 50).map(it => `<div class="it src-${it.src}"><div class="hd"><b>${it.tag}</b>${it.at || ''}</div><div class="tx">${it.tx}</div>${it.why ? `<div class="why">${it.why}</div>` : ''}${it.a ? `<button class="go" data-a="${it.a}"${it.i != null ? ` data-i="${it.i}"` : ''}>${it.go || L('対応', 'Act')}</button>` : ''}</div>`).join('') || `<div class="it"><div class="tx">${L('まだ何も起きていない。', 'Nothing yet.')}</div></div>`;
}
function v2RenderFeed() { const el = document.getElementById('v2feed'); if (!el) return; const h = v2Feed(); if (h !== V2.lastFeed) { el.innerHTML = h; V2.lastFeed = h; } }
// ===== 下のボタン =====
function v2Sheet(title, html) { const sh = document.getElementById('v2sheet'); sh.querySelector('.tt').textContent = title; sh.querySelector('.sb').innerHTML = html; sh.classList.add('open'); V2.sheet = title; }
function v2SheetClose() { const sh = document.getElementById('v2sheet'); if (sh) sh.classList.remove('open'); V2.sheet = null; V2.sheetKind = null; }
function v2Rows(list) { return list.map((r, i) => `<button class="row" data-v2row="${i}">${r.label}${r.sub ? `<small>${r.sub}</small>` : ''}</button>`).join(''); }
function v2Menu(title, list) { closeSheets(); closeMenu(); v2Sheet(title, v2Rows(list)); V2.sheetKind = 'menu'; const sb = document.querySelector('#v2sheet .sb'); sb.onclick = e => { const b = e.target.closest('[data-v2row]'); if (!b) return; const r = list[+b.dataset.v2row]; v2SheetClose(); r.fn(); }; }
const V2Q = { x: 600, y: 300 };
function v2Action(k) {
  closeMenu(); { const pk = $('picker'); if (pk) pk.hidden = true; }
  if (k === 'shop') { v2SheetClose(); return curSheet === 'shop' ? closeSheets() : openSheet('shop'); }
  if (k === 'rec') { v2SheetClose(); return curSheet === 'rec' ? closeSheets() : (recView = '', openSheet('rec')); }
  closeSheets();
  if (k === 'plant') { if (V2.sheetKind === 'plant') return v2SheetClose(); return v2PlantGrid(); }
  if (k === 'fish') { const alive = S.fish.filter(f => !f.dead).length, d = typeof densityOf === 'function' ? densityOf(S, 1) : 0;
    return v2Menu(L(`餌・魚（${alive}匹）`, `Feed · fish (${alive})`), [
      { label: L('給餌器の設定と補充', 'Feeder settings and refill'), sub: L(`残り ${Math.round(S.feederStock || 0)}g`, `${Math.round(S.feederStock || 0)} g left`), fn: () => sceneTap({ x: FEEDER_RECT.x + 10, y: FEEDER_RECT.y + 10 }) },
      { label: L('手で餌をひとつまみ', 'Feed a pinch by hand'), sub: L('0.2g', '0.2 g'), fn: () => act(() => feed(S, 0.2), L('餌をひとつまみ', 'Fed a pinch')) },
      { label: L('魚を食卓へ', 'Fish to the galley'), sub: L('250g以上を選ぶ', 'pick fish of 250 g and up'), fn: () => openFishPicker() },
      { label: L('タンク02（予備）', 'Tank 02 (spare)'), sub: L(`01の密度 ${d.toFixed(0)}kg/m³`, `tank 01 density ${d.toFixed(0)} kg/m³`), fn: () => t2Menu(V2Q) },
      { label: L('タンクの水の作業', 'Tank water work'), sub: L('汚泥を抜く・死骸の回収など', 'drain sludge, remove carcasses'), fn: () => waterMenu(V2Q) },
      { label: L('タンクの詳しい一覧', 'Tank details'), fn: () => openSheet('tank') },
    ]); }
  if (k === 'equip') { const B = S.bio || {};
    return v2Menu(L('設備', 'Equipment'), [
      { label: L('ろ過列（窒素・汚泥・硝化菌）', 'Filtration (nitrogen · sludge · bacteria)'), sub: L('ECLSSの回収窒素はここから', 'ECLSS recovered nitrogen is dosed here'), fn: () => filterMenu(V2Q) },
      { label: L('バイオリアクター', 'Bioreactor'), sub: L(`${B.on ? '稼働中' : '停止'}・液肥 リン ${((B.readyP || 0) / 1000).toFixed(2)}g`, `${B.on ? 'running' : 'off'} · digestate ${((B.readyP || 0) / 1000).toFixed(2)} g P`), fn: () => bioMenu(V2Q) },
      { label: L('船外活動で砂を払う', 'EVA: clear the dust'), sub: L(`砂 ${Math.round((S.dustFilm || 0) * 100)}%・酸素 ${S.inv.evaO2 || 0}回`, `dust ${Math.round((S.dustFilm || 0) * 100)}% · O2 ${S.inv.evaO2 || 0}`), fn: () => act(() => cleanDust(S), L('船外活動で砂を払いました', 'EVA done: dust cleared')) },
      { label: L('照明とヒーターの設定', 'Lights and heater'), sub: L('LEDの時間など', 'LED hours and more'), fn: () => { openSheet('tank'); setTimeout(() => { const e = document.getElementById('equipSec'); if (e) e.scrollIntoView(); }, 200); } },
    ]); }
}
function v2PlantGrid() {
  V2.sheetKind = 'plant';
  const render = () => { if (V2.sheetKind !== 'plant') return; const rdy = []; for (let b = 0; b < BEDS.length; b++) rdy.push(...tierReady(b));
    let h = `<div class="top2"><button data-v2h ${rdy.length ? '' : 'disabled'}>${L(`収穫できる株をまとめて収穫（${rdy.length}）`, `Harvest everything ready (${rdy.length})`)}</button></div>`;
    for (let r = 0; r < 4; r++) { h += `<div class="rk">NFT RACK ${'ABCD'[r]}</div>`;
      for (const t of [2, 1, 0]) { const b = r * 3 + t; h += `<div class="tier"><button class="tl" data-v2tier="${b}">T${t + 1}</button>`;
        for (let k = 0; k < 4; k++) { const i = b * 4 + k, p = S.plants[i];
          if (!p) { h += `<button class="cell empty" data-v2cell="${i}">＋</button>`; continue; }
          const P = PLANT[p.sp], ready = tierReady(b).includes(i), trouble = p.pest > 0.1 || p.yellow > 0.3 || p.pLow || p.q < 60;
          h += `<button class="cell ${ready ? 'ready' : trouble ? 'trouble' : ''}" data-v2cell="${i}"><div class="nm">${P.short}</div><div class="pc">${ready ? L('収穫どき', 'ready') : Math.min(100, Math.floor(p.g * 100)) + '%'}${p.pLow ? L(' ・リン不足', ' · low P') : ''}</div><div class="bar"><i style="width:${Math.min(100, p.g * 100)}%"></i></div></button>`; }
        h += '</div>'; } }
    const sb = document.querySelector('#v2sheet .sb'), y = sb.scrollTop; if (sb.dataset.h !== h) { sb.innerHTML = h; sb.dataset.h = h; sb.scrollTop = y; } };
  v2Sheet(L('植える・収穫（48株）', 'Plant · harvest (48)'), ''); V2.sheetKind = 'plant'; document.querySelector('#v2sheet .sb').dataset.h = ''; render(); V2.plantRender = render;
  document.querySelector('#v2sheet .sb').onclick = e => { const c = e.target.closest('[data-v2cell]'), tl = e.target.closest('[data-v2tier]'), hv = e.target.closest('[data-v2h]');
    if (hv) { act(() => { let n = 0; for (let b = 0; b < BEDS.length; b++) if (tierReady(b).length) { tierHarvest(S, b); n++; } return n ? null : L('収穫できる株はありません。', 'Nothing is ready.'); }, L('まとめて収穫しました', 'Harvested')); render(); return; }
    if (tl) return tierMenu(+tl.dataset.v2tier, V2Q);
    if (c) { const i = +c.dataset.v2cell; if (S.plants[i]) plantMenu(i, V2Q); else openPicker(i); } };
}
// 画面の更新（1秒に数回で十分）
setInterval(() => { if (!V2.on || !S) return; v2RenderTiles(); v2RenderFeed(); if (V2.sheetKind === 'plant' && V2.plantRender) V2.plantRender(); const n = commsArrived(S).filter(m => !m.read).length; }, 400);
// 縦横の切り替えに追従
addEventListener('resize', () => { const w = v2Wanted(); if (w !== V2.on) v2Enable(w); else if (V2.on) fit(); });
if (v2Wanted()) setTimeout(() => v2Enable(true), 0);

// 言語の切り替え：記録 → 設定 の一番上。プレイの途中でも切り替えられる（進行は保存してから読み直す）
{ const _rp = recPane; recPane = function () { const h = _rp(); if (typeof recView !== 'undefined' && recView === 'set') return `<div class="set"><label>${L('言語', 'Language')}</label><button class="btn" onclick="setLang('ja')" ${LANG === 'ja' ? 'disabled' : ''}>日本語</button><button class="btn" onclick="setLang('en')" ${LANG === 'en' ? 'disabled' : ''}>English</button></div>` + h; if (typeof recView !== 'undefined' && !recView) return h.replace(/(data-id="set"><b>[^<]*<\/b><span>)/, `$1${LANG === 'en' ? 'English' : '日本語'} · `); return h; }; }
