// ===== 細かい手直し（2026-12-02 作者の声から）=====
// 1) 最初からやり直す：設定の奥ではなく、左のメニューの下（PC）と「記録」の一番上に。押すと確認の窓
function missionResetAsk() { let el = document.getElementById('resetask'); if (!el) { el = document.createElement('div'); el.id = 'resetask';
    el.style.cssText = 'position:fixed;inset:0;z-index:45;background:rgba(6,8,10,.7);display:flex;align-items:center;justify-content:center;padding:16px';
    document.body.appendChild(el); }
  el.innerHTML = `<div style="max-width:380px;width:100%;background:#15181b;border:1px solid #2c3034;border-left:2px solid #ef6b5a;border-radius:8px;padding:16px;color:#e6e8ea;font-size:14px;line-height:1.7">
    <b style="font-size:15px">${L('任務を最初からやり直す', 'Restart the mission')}</b><p style="margin:8px 0 14px;color:#b9bec3">${L('今の任務はここで終わり、SOL 1 から始め直します。物資は戻らない。任務の記録は残ります。', 'This mission ends here and a new one starts at SOL 1. Supplies do not come back. Mission records are kept.')}</p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button data-r="no" style="background:#2c3034;color:#fff;border:0;border-radius:8px;padding:10px 14px;font-weight:700;cursor:pointer">${L('やめる', 'Cancel')}</button><button data-r="yes" style="background:#c23b2b;color:#fff;border:0;border-radius:8px;padding:10px 14px;font-weight:700;cursor:pointer">${L('やり直す', 'Restart')}</button></div></div>`;
  el.style.display = 'flex';
  el.onclick = e => { const b = e.target.closest('[data-r]'); if (!b && e.target !== el) return; el.style.display = 'none'; if (!b || b.dataset.r !== 'yes') return;
    S = newGame(); addLog(S, L('最初からやり直しました。', 'Restarted from the beginning.'), 'info'); save(); try { closeSheets(); } catch (e) {} renderAll(true); setSpeed(RT); if (typeof showBriefing === 'function') showBriefing(false); }; }
(function () { const st = document.createElement('style');
  st.textContent = `#dock .rst{display:none}@media (min-width:900px){#dock .rst{display:flex;position:absolute;left:6px;right:6px;bottom:12px;flex-direction:column;align-items:center;gap:3px;background:none;border:1px solid #4a2a26;border-radius:8px;color:#ef8a7c;padding:8px 2px;font-size:11px;cursor:pointer}#dock .rst:hover{background:rgba(239,107,90,.1)}body.v2 #dock .rst{display:none}}
.recreset{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px;padding:10px 12px;border:1px solid #4a2a26;border-radius:8px;background:rgba(239,107,90,.06);color:#ef8a7c;font-weight:700;font-size:14px;cursor:pointer}.recreset span{font-weight:500;font-size:12px;color:#b9bec3}`;
  document.head.appendChild(st);
  const d = document.getElementById('dock'); if (d) { const b = document.createElement('button'); b.className = 'rst'; b.type = 'button'; b.innerHTML = `<span style="font-size:18px;line-height:1">↺</span><span>${L('やり直す', 'Restart')}</span>`; b.onclick = e => { e.stopPropagation(); missionResetAsk(); }; d.appendChild(b); }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.recreset')) { e.stopPropagation(); missionResetAsk(); } }, true); })();
{ const _rec = recPane; recPane = function () { const h = _rec(); if (typeof recView !== 'undefined' && recView) return h; return `<button class="recreset" type="button">${L('任務を最初からやり直す', 'Restart the mission')}<span>${L('確認があります', 'asks first')}</span></button>` + h; }; }

// 2) SOL の意味：左上を「SOL 23 / 780」に。押すと説明
function solTotal(S) { return solOf({ t: S.nextShip }) - 1; }
{ const _r = renderAll; renderAll = function (force) { _r(force); try { const c = $('clock'); if (!c || !S || !S.mars) return; const wx = { sunny: L('晴', 'clear'), cloudy: L('薄い塵', 'light dust'), rain: L('塵', 'dust'), typhoon: L('砂嵐', 'dust storm') }[S.weather] || '';
  const t = `SOL ${solOf(S)} / ${solTotal(S)}  ${Math.floor(hourOf(S))}${L('時', 'h')}  ${wx}`; if (c.textContent !== t) c.textContent = t; c.style.cursor = 'pointer'; c.style.marginRight = '10px';
  c.title = L('ソル＝火星の1日（24時間39分）。補給便は SOL ' + solTotal(S) + ' に着く。', 'A sol is one Mars day (24 h 39 min). The resupply ship lands on SOL ' + solTotal(S) + '.'); } catch (e) {} }; }
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('#clock'); if (!c || !S || !S.mars) return; const left = Math.max(0, solTotal(S) - solOf(S));
  const r = c.getBoundingClientRect(); sceneMenu(L('ソル（SOL）', 'Sol'), [{ a: 'noop', cls: 'why', label: L(`ソルは火星の1日。地球の1日より39分長い。いまは任務の ${solOf(S)} 日目。補給便は SOL ${solTotal(S)} に着く。あと ${left} ソル。それまで4人を生かす。`, `A sol is one Mars day, 39 minutes longer than Earth's. This is day ${solOf(S)} of the mission. The resupply ship lands on SOL ${solTotal(S)}: ${left} sols to go. Keep four people alive until then.`) }], { x: 0, y: 0 });
  const m = $('smenu'); if (m) { m.style.left = Math.max(8, r.left) + 'px'; m.style.top = (r.bottom + 8) + 'px'; } });

// 3) 始まりは実時間で（最初の状況説明を閉じた時と、新しい任務）
{ const _sb = showBriefing; showBriefing = function (force) { const r = _sb(force); const el = document.getElementById('briefing'); if (el && !el.dataset.rt) { el.dataset.rt = '1'; el.addEventListener('click', e => { const b = e.target.closest('[data-go="start"]'); if (b) setSpeed(RT); }); } return r; }; }

// 4) 地球の支援チームの顔：CAPCOM オカフォー（地球の専門家。ヘッドセット、よく眠れていて顔色が良い）
var CAPCOM = { id: 'earth', role: 'CAPCOM', name: 'Okafor', skin: '#8d5a3b', hair: '#17110e', hs: 'short' };
function capcomDraw(g, talk, mood, look, blink) { faceDraw(g, CAPCOM, { mood, look, blink, sleep: false, talk, loss: 0, sev: 0, absent: false });
  g.fillStyle = '#3a3f44'; g.fillRect(2, 0, 8, 1); g.fillRect(1, 1, 1, 4); g.fillRect(10, 1, 1, 4); // ヘッドバンド
  g.fillStyle = '#5b6166'; g.fillRect(0, 5, 2, 3); g.fillRect(10, 5, 2, 3); // イヤーカップ
  g.fillStyle = '#7fd7ff'; g.fillRect(0, 6, 1, 1); g.fillStyle = '#5b6166'; g.fillRect(1, 8, 1, 2); g.fillRect(2, 10, 2, 1); g.fillStyle = '#2c3034'; g.fillRect(4, 10, 1, 1); } // マイク
// 5) 給餌の「おまかせ」は無し。量は自分で決める（古いセーブのおまかせも外す）
{ const _t = tick; tick = function (S) { if (S && S.mars && S.feederAuto) { S.feederAuto = false; S.feederG = Math.max(0.05, smartMeal(S)); } return _t(S); }; }
// 6) 壁の計器：日本語では項目名に日本語を添える（水温 TEMP）。下の小さい注記も日本語に
var BOARD_JA = { 'TEMP': '水温', 'DO': '溶存酸素', 'NH3/NH4': 'アンモニア', 'NO2': '亜硝酸', 'NO3': '硝酸', 'KH': '硬度', 'Fe': '鉄', 'BIOFILTER': 'ろ過菌', 'PO4-P': 'リン',
  'CABIN': '気圧', 'CO2': '二酸化炭素', 'PWR TODAY': '今日の電力', 'DUST': '砂塵', 'EVA O2': '船外活動', 'H2O LOOP': '水の循環', 'RATIONS': '食料', 'RATION': '配給', 'FARM 7d': '農場 7日' };
var BOARD_SUB_JA = [[/^tilapia (\d+)-(\d+)$/, '適温 $1〜$2'], [/^set /, '設定 '], [/^sat /, '飽和 '], [/^LOW · crops$/, '少ない・作物が困る'], [/^HIGH · fish$/, '多い・魚が困る'], [/^panels · camera$/, 'パネル・カメラ'],
  [/^sorties \/ CO2 cart$/, '酸素 / CO2カートリッジ'], [/^auto-stretched$/, '自動で絞る'], [/^of 10,000 kcal$/, '1日10,000kcalのうち'], [/^resupply T-(\d+)$/, '補給便まで $1'], [/^kWh · solar (\d+) %$/, 'kWh・太陽光 $1%'], [/^reserve (\d+) L$/, '予備 $1 L'], [/^O2 /, '酸素 '], [/^RH (\d+) %$/, '湿度 $1%']];
var BOARD_V_JA = { 'IDLE': '待機', 'GROWING': '育成中', 'STOP': '停止' };
{ const _tile = tile; tile = function (x, y, w, h, k, v, col, sub) { if (LANG !== 'en') { if (BOARD_JA[k]) k = BOARD_JA[k] + '  ' + k; if (BOARD_V_JA[v]) v = BOARD_V_JA[v]; if (sub) for (const [re, to] of BOARD_SUB_JA) sub = String(sub).replace(re, to); } return _tile(x, y, w, h, k, v, col, sub); }; }
// 7) 最初から植わっているレタス2株は無し。ラックは空で始まり、最初の問い（何を植えるか）で決める
{ const _n = newGame; newGame = function () { const S = _n(); if (S && S.plants) S.plants = S.plants.map(() => null); if (S.log) for (const l of S.log) if (l.msg && /^SOL 1[。.] ?(農業区画|Farm module)/.test(l.msg)) l.msg = L('SOL 1。農業区画の立ち上げ。300Lの循環タンク（RAS）にティラピアの稚魚40匹。NFTラック4台はまだ空。次の補給便は SOL 780。', 'SOL 1. Farm module startup. 40 tilapia fry in the 300 L recirculating tank (RAS). The four NFT racks are still empty. Next resupply lands on SOL 780.'); return S; }; }
// 8) 給餌器に補充すると、在庫が減ったのを「手で撒いた」と見なして、餌が水に落ちる絵が出ていた。補充の分は撒いた扱いにしない
{ const _rf = refillFeeder; refillFeeder = function (S, quiet) { const r = _rf(S, quiet); try { lastFeedInv = S.inv.feed; } catch (e) {} return r; }; }

// 初めての起動：ui.js が作った最初の状態は火星の手直し前なので、作り直す（ラックは空・最初の記録も火星の文）
if (typeof S === 'object' && S && !S.briefed && !S.gameOver && S.t < 90 * 24 + 9) S = newGame();
// メニューが画面からはみ出さないように：開いた後と中身が変わった後に、画面の内側へ寄せ直す（閉じた直後は幅0で測られて寄せが効かなかった）
function smenuClamp() { const m = $('smenu'); if (!m || m.hidden || m.style.display === 'none') return; const vw = innerWidth, vh = innerHeight;
  m.style.maxHeight = (vh - 16) + 'px'; m.style.overflowY = 'auto'; m.style.maxWidth = (vw - 16) + 'px';
  const r = m.getBoundingClientRect(); let x = r.left, y = r.top;
  if (r.right > vw - 8) x = vw - 8 - r.width; if (x < 8) x = 8; if (r.bottom > vh - 8) y = vh - 8 - r.height; if (y < 8) y = 8;
  if (x !== r.left) m.style.left = x + 'px'; if (y !== r.top) m.style.top = y + 'px'; }
{ const _sm = sceneMenu; sceneMenu = function (title, items, q) { const r = _sm(title, items, q); smenuClamp(); requestAnimationFrame(smenuClamp); return r; }; }
addEventListener('resize', smenuClamp);
setInterval(smenuClamp, 250);
