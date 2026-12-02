// ===== 積み荷（マニフェスト）を火星の物に揃える／最初の状況説明 =====
{ // 無い物・火星では意味の無い物を外す
  for (const id of ['feed', 'strip', 'nh3', 'fetest', 'air', 'air7', 'airstone', 'siphon', 'phmeter', 'feeder']) { const i = SHOP.findIndex(s => s.id === id); if (i >= 0) SHOP.splice(i, 1); }
  const set = (id, o) => { const it = SHOP.find(s => s.id === id); if (it) Object.assign(it, o); };
  set('feed2', { name: 'Fish Feed 2 kg (extruded pellets, 3 mm)', what: '魚の餌 2kg', mass: 2.0, note: '40匹なら約50ソル分。餌は積み荷で一番重い。' });
  set('feedfe', { name: 'Fe-fortified Fish Feed 500 g', what: '鉄入りの餌 500g', mass: 0.5, note: '魚を通して鉄を回す。葉の黄化の予防に。' });
  set('k2co3', { name: 'Alkalinity Buffer K2CO3 1 kg', what: '緩衝剤（炭酸カリウム）1kg', mass: 1.0, inv: ['k2co3', 1000], note: 'pHコントローラーが使う。硝化で1ソル約10g減る。' });
  set('fe', { name: 'Fe-DTPA Chelate 50 g', what: '鉄キレート 50g', mass: 0.05, inv: ['fe', 50], note: '1回0.4g。葉が黄色くなる前に。' });
  set('spray', { name: 'Foliar Fe Spray 500 mL', what: '葉面散布の鉄 500mL', mass: 0.5 });
  set('starter', { name: 'Nitrifier Culture 250 mL (MBBR reseed)', what: '硝化菌の培養液', mass: 0.3, note: 'pHが落ちて菌が死んだ後の立て直しに。' });
  set('pump', { name: 'Circulation Pump 12 V DC (spare)', what: '予備ポンプ（P1交換用）', mass: 0.9, note: 'P1が壊れたら交換。' });
  set('heater', { name: 'Tank Heater 300 W (spare)', what: '予備ヒーター', mass: 0.8 });
  set('led', { name: 'LED Driver Module (spare)', what: 'LEDドライバの予備', mass: 1.2 });
  set('uv', { name: 'UV Clarifier 9 W', what: '紫外線殺菌灯', mass: 1.4, note: '緑水と浮遊菌を抑える。電力を少し使う。' });
  set('circ', { name: 'Rack Circulation Fan', what: 'ラックの循環ファン', mass: 1.6 });
  set('tilapia5', { name: 'Nile tilapia eggs ×5 (Lunar Hatch, hatched on arrival)', what: 'ティラピアの稚魚 5匹', mass: 0.2 });
  set('tilapiaM', { name: 'Nile tilapia eggs ×5 (all male)', what: 'ティラピアの稚魚 5匹（雄のみ）', mass: 0.2 });
  set('heater', { note: '設定水温を下回ると自動で温める。節電中は止まる。' }); set('timer', { what: 'LEDの点灯時間', note: '何時から何時まで点けるか。トマトは暗い時間が要る。' });
  set('led', { note: 'LEDバーのドライバが壊れたときの交換用。' }); set('phctl', { note: 'pHを常に測り、設定値を切ると緩衝剤を少しずつ入れる。' }); set('pondfeeder', { note: '3kgのホッパー。おまかせにすると魚の大きさと水温から量を決める。' });
  set('ato', { note: '蒸発した分をECLSSの回収水から自動で足す。' }); set('circ', { note: '葉のまわりの空気を入れ替えて蒸散を助ける。電力を少し使う。' });
  set('o2', { what: '船外活動用の酸素 2回分' }); set('suitfilter', { what: '宇宙服のCO2カートリッジ 2回分' });
}
// 出庫は「積み荷の残り（kg）」から。表示名を揃える
{ const _sh = shopPane; shopPane = function () { const el = $('shopSub'); const h = _sh(); if (el) el.textContent = `積み荷の残り ${(S.massLeft || 0).toFixed(1)} kg（出庫すると減る・補給は無い）`; return h; }; }
// 必要な設備は最初から（汚泥抜きのホースも）
{ const _fix = marsStockFix; marsStockFix = function (S) { _fix(S); S.eq.siphon = true; }; if (typeof S === 'object' && S) S.eq.siphon = true; }
// ===== 最初の状況説明（説明書ではなく、状況） =====
function showBriefing(force) {
  if (!force && S.briefed) return; S.briefed = true; save();
  let el = document.getElementById('briefing'); if (!el) { el = document.createElement('div'); el.id = 'briefing'; document.body.appendChild(el);
    const st = document.createElement('style'); st.textContent = `#briefing{position:fixed;inset:0;z-index:41;background:rgba(6,8,10,.9);backdrop-filter:blur(10px);color:#e6e8ea;overflow:auto;font-family:inherit}
#briefing .in{max-width:640px;margin:0 auto;padding:36px 20px 60px}#briefing h1{font-size:24px;margin:0;letter-spacing:.06em}#briefing h1 small{display:block;font-size:11px;color:#9aa0a6;font-weight:600;letter-spacing:.2em;margin-bottom:10px}
#briefing p{font-size:14px;line-height:1.8;margin:14px 0;color:#d6d9dc}#briefing .mono{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#9aa0a6;background:#15181b;border:1px solid #2c3034;border-radius:8px;padding:12px 14px;line-height:1.7}
#briefing .mono b{color:#e6e8ea;font-weight:700}#briefing button{margin-top:22px;background:#2f6fb0;color:#fff;border:0;border-radius:8px;padding:14px 22px;font-size:15px;font-weight:700;cursor:pointer}`; document.head.appendChild(st); }
  const F = S.rations || {}, days = typeof foodDaysLeft === 'function' ? foodDaysLeft(S) : 0, solsLeft = Math.max(0, Math.ceil((S.nextShip - S.t) / 24));
  el.innerHTML = LANG === 'en' ? briefingEN(days, solsLeft) : `<div class="in"><h1><small>CLOSED LOOP: MARS</small>農業区画 AG MODULE 2</h1>
  <p>帰還機は失われた。次の便は${Math.round(solsLeft / 30)}か月後に着く。備蓄食は満量の配給で${days}ソル分。足りない。差を、この区画で埋める。</p>
  <div class="mono"><b>SOL ${solOf(S)}</b> · 乗員 4 · 1ソル 10,000 kcal<br>備蓄 <b>${days} ソル</b> ／ 次の便まで <b>${solsLeft} ソル</b><br>RAS TANK 01 300 L · ティラピア ${S.fish.filter(f => !f.dead).length} 匹 · MBBR 立ち上げ済み<br>NFT RACK A–D · 3段 × 4株 × 4台 = 48株（下・中段は深い樋、ジャガイモ可）<br>積み荷 <b>${(S.massLeft || 0).toFixed(0)} kg</b>（餌 ${((S.inv.feed || 0) / 1000).toFixed(0)} kg・緩衝剤 ${((S.inv.k2co3 || 0) / 1000).toFixed(0)} kg・EVA酸素 ${S.inv.evaO2 || 0} 回）<br>電力 ${MARS_ECON.powerKwhPerSol} kWh/ソル（砂嵐で3割に落ちる）</div>
  <p>水は1滴も捨てられない。窒素はECLSSの回収液（乗員の尿）から取れる。設備は増やせない。選べるのは、積み荷の使い方と、毎ソルの手だけ。</p>
  <p>配給は次の便まで持つように自動で絞られる。足りない分は体重が落ちる。平均14kg落ちたら、この任務は終わる。</p>
  <button data-go="start">区画に入る</button> <button data-go="lang" style="background:#2c3034">English</button></div>`;
  el.style.display = 'block'; el.onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (b.dataset.go === 'lang') { setLang(LANG === 'en' ? 'ja' : 'en'); showBriefing(true); return; } el.style.display = 'none'; };
}
if (typeof S === 'object' && S && !S.gameOver) setTimeout(() => showBriefing(false), 400);
{ const _new = newGame; newGame = function () { const S = _new(); S.briefed = false; return S; }; }
{ const _next = showGameOver; showGameOver = function () { _next(); const el = document.getElementById('gameover'); if (el && !el.dataset.brief) { el.dataset.brief = '1'; el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && b.dataset.go === 'next') setTimeout(() => showBriefing(false), 200); }); } }; }
{ const _rec = recPane; recPane = function () { const h = _rec(); if (typeof recView !== 'undefined' && !recView) return h.replace('<button data-a="recview" data-id="missions">', `<button data-a="recview" data-id="brief"><b>状況</b><span>この任務の前提をもう一度読む</span></button><button data-a="recview" data-id="missions">`); if (recView === 'brief') { setTimeout(() => { recView = ''; showBriefing(true); renderAll(true); }, 0); return '<div class="fin"><p class="fine">開いています…</p></div>'; } return h; }; }

// 地球向けの豆知識を外す（火星ビルドだけ）
{ const drop = new Set(['chlorine', 'waterchange', 'shell', 'goldfish', 'hobbymoney', 'indoorpest', 'cover', 'koi', 'sturgeon', 'hydroton', 'mediabed', 'tower', 'robot', 'labor', 'channel', 'net', 'aphid', 'nopesticide', 'biocontrol', 'bigtank', 'compost', 'siphon', 'cooling', 'lens']);
  for (let i = TIPS.length - 1; i >= 0; i--) if (drop.has(TIPS[i].id)) TIPS.splice(i, 1); }

function briefingEN(days, solsLeft) { return `<div class="in"><h1><small>CLOSED LOOP: MARS</small>AG MODULE 2</h1>
  <p>The ascent vehicle is gone. The next ship lands in ${Math.round(solsLeft / 30)} months. Stored rations last ${days} sols at full issue. Not enough. This module closes the gap.</p>
  <div class="mono"><b>SOL ${solOf(S)}</b> · crew 4 · 10,000 kcal per sol<br>rations <b>${days} sol</b> / resupply in <b>${solsLeft} sol</b><br>RAS TANK 01 300 L · tilapia ${S.fish.filter(f => !f.dead).length} · MBBR seeded<br>NFT RACK A–D · 3 tiers × 4 × 4 racks = 48 plants (lower and middle tiers are deep troughs: potatoes)<br>stores <b>${(S.massLeft || 0).toFixed(0)} kg</b> (feed ${((S.inv.feed || 0) / 1000).toFixed(0)} kg · buffer ${((S.inv.k2co3 || 0) / 1000).toFixed(0)} kg · EVA O2 ${S.inv.evaO2 || 0})<br>power ${MARS_ECON.powerKwhPerSol} kWh per sol (drops to 30% in a dust storm)</div>
  <p>Not a drop of water is discarded. Nitrogen comes from ECLSS recovered urine. Hardware cannot be added. You choose how to spend the stores, and what you do each sol.</p>
  <p>Rations are stretched automatically to reach the ship. Whatever is missing comes off the crew. At 14 kg average loss, the mission ends.</p>
  <button data-go="start">Enter the module</button> <button data-go="lang" style="background:#2c3034">日本語</button></div>`; }
