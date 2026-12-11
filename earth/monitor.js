// ===== 一緒にデバッグ（2026-12-11）=====
// 公開ページで開いたときだけ、いまの状態・出来事・エラーをページの保存場所（db）に書く。手元のファイルでは何もしない。
// play/now …… いまの状態（約10秒ごとに上書き）
// runs/<回>-w<週> …… その週の毎日のまとめと出来事（ゲーム内1日ごとに足す）
const MON = { db: null, last: 0, busy: false, errs: [], seen: null, day: [] };
window.addEventListener('error', e => { MON.errs.unshift(String(e.message || e.error || e).slice(0, 200) + (e.lineno ? ' @' + e.lineno : '')); MON.errs.length = Math.min(MON.errs.length, 10); });
window.addEventListener('unhandledrejection', e => { MON.errs.unshift('promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 200)); MON.errs.length = Math.min(MON.errs.length, 10); });
{ const _w = console.warn; console.warn = function (...a) { try { MON.errs.unshift('warn: ' + a.map(x => x && x.stack ? x.stack.split('\n').slice(0, 2).join(' ') : String(x)).join(' ').slice(0, 200)); MON.errs.length = Math.min(MON.errs.length, 10); } catch (e) { } return _w.apply(console, a); }; }
function monR(x, n) { return x == null || !isFinite(x) ? null : Math.round(x * (n || 1)) / (n || 1); }
function monState(S2) {
  const alive = S2.fish.filter(f => !f.dead), R = S2.rb || {}, E = elapsedYMD(S2), D = realDate(S2);
  const pl = S2.plants || [], filled = pl.filter(Boolean);
  const sp = {}; filled.forEach(p => { sp[p.sp] = (sp[p.sp] || 0) + 1; });
  return {
    run: S2.runId, at: Date.now(), date: `${D.getFullYear()}/${D.getMonth() + 1}/${D.getDate()} ${hourOf(S2)}時`, day: `${E.y}年${E.m}ヶ月${E.d}日目`, t: monR(S2.t, 10),
    speed: typeof speed !== 'undefined' ? ({ [RT]: '実時間', [FF]: '早送り', [FF2]: '最速', [FF3]: '超速', [NEXT]: '次まで' })[speed] || speed : null, hold: !!S2.hold, over: !!S2.over,
    setup: S2.setup ? (S2.setup.done ? 'done' : S2.setup.q + (typeof suRest === 'function' ? ' あと' + suRest() : '')) : null,
    money: Math.round(S2.money), rep: monR(S2.rep, 10), weather: S2.weather, outage: S2.outage || 0,
    fish: { n: alive.length, dead: S2.fish.length - alive.length, bio: Math.round(alive.reduce((a, f) => a + f.w, 0)), avgW: alive.length ? monR(alive.reduce((a, f) => a + f.w, 0) / alive.length) : 0, hpMin: alive.length ? Math.round(Math.min(...alive.map(f => f.hp))) : null, hpAvg: alive.length ? Math.round(alive.reduce((a, f) => a + f.hp, 0) / alive.length) : null, satAvg: alive.length ? monR(alive.reduce((a, f) => a + (f.satAvg == null ? 1 : f.satAvg), 0) / alive.length, 100) : null },
    water: { T: monR(S2.T, 10), pH: monR(pH(S2), 100), tan: monR(S2.tan / S2.vol, 100), nh3: monR(nh3Free(S2), 1000), no2: monR(S2.no2 / S2.vol, 100), no3: monR(S2.no3 / S2.vol * N_TO_NO3), DO: monR(S2.DO, 10), vol: Math.round(S2.vol), food: monR(S2.food, 10), wFood: monR(S2.wFood, 10) },
    plants: { slots: S2.slots || pl.length, filled: filled.length, sp, qAvg: filled.length ? Math.round(filled.reduce((a, p) => a + (p.q == null ? 100 : p.q), 0) / filled.length) : null },
    robot: { batt: monR(S2.rbE, 10), down: !!S2.rbDown, chg: !!S2.rbChg, feedT: R.feedT || null, feedU: R.feedU || 'g', feedPct: R.feedPct || null, feederG: S2.feederG, asks: (R.asks || []).map(a => a.id), never: Object.keys(R.never || {}) },
    inv: { feed: Math.round((S2.inv && S2.inv.feed) || 0), feeder: Math.round(S2.feederStock || 0) }, batE: monR(S2.batE, 100), batN: S2.batN || 0,
    log: S2.log.slice(0, 25).map(l => `${l.at} [${l.kind}] ${l.msg}`.slice(0, 220)),
    errs: MON.errs.slice(), ua: navigator.userAgent.slice(0, 120), w: innerWidth, h: innerHeight
  };
}
function monWeek(S2) { return Math.floor(Math.max(0, S2.t - (S2.mainT0 || 0)) / 168); }
async function monFlush(force) {
  if (!MON.db || MON.busy || typeof S !== 'object' || !S) return; const now = Date.now(); if (!force && now - MON.last < 10000) return;
  MON.busy = true; MON.last = now;
  try { if (!S.runId) S.runId = Date.now().toString(36);
    await MON.db.doc('play/now').set(monState(S));
    if (MON.day.length) { const rows = MON.day.splice(0); S.monWeek = S.monWeek && S.monWeek.k === monWeek(S) ? S.monWeek : { k: monWeek(S), rows: [] }; S.monWeek.rows.push(...rows); if (S.monWeek.rows.length > 400) S.monWeek.rows.splice(0, S.monWeek.rows.length - 400);
      await MON.db.doc(`runs/${S.runId}-w${S.monWeek.k}`).set({ run: S.runId, week: S.monWeek.k, at: now, rows: S.monWeek.rows }); }
  } catch (e) { MON.errs.unshift('monitor: ' + (e && (e.code || e.message) || e)); MON.errs.length = Math.min(MON.errs.length, 10); }
  MON.busy = false;
}
// 新しい出来事を拾って、その日の行に足す
setInterval(() => { try {
  if (!MON.db || typeof S !== 'object' || !S || !S.log) return;
  const top = S.log[0]; if (MON.seen === null) MON.seen = top || 0;
  const fresh = []; for (const l of S.log) { if (l === MON.seen) break; fresh.push(l); if (fresh.length > 40) break; }
  if (fresh.length) { MON.seen = top; fresh.reverse().forEach(l => MON.day.push({ ev: `${l.at} [${l.kind}] ${l.msg}`.slice(0, 220) })); }
  monFlush(false);
} catch (e) { } }, 1000);
// ゲーム内の1日ごとに、まとめの行
{ const _n = newDay; newDay = function (S2) { const r = _n.apply(this, arguments); try { if (S2 === S && MON.db) { const s = monState(S2); MON.day.push({ sum: { date: s.date, money: s.money, rep: s.rep, fish: s.fish, water: s.water, plants: s.plants, robot: { batt: s.robot.batt, down: s.robot.down, feederG: s.robot.feederG } } }); } } catch (e) { } return r; }; }
// 公開ページのときだけつなぐ
{ let tries = 0; const hook = () => { if (window.claude && typeof window.claude.use === 'function') { window.claude.use('db').then(db => { if (!db) return; MON.db = db; monFlush(true); }).catch(() => { }); return; } if (++tries < 60) setTimeout(hook, 1000); }; hook(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) monFlush(true); });
