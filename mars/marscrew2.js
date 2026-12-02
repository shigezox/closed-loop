// ===== 乗員の台詞（第2版）：状況に一番合う一言を選ぶ。台詞は mars/crew/lines_*.json（ビルドで CREW_LINES に入る）=====
// 仕様は docs/CREW_LINES_SPEC.md。条件が多く当てはまる台詞ほど優先し、無ければ一般的な台詞に落ちる。言ったことは覚えて、話をつなげる
var CREW2 = { rate: { calm: 0.2, tired: 0.17, worried: 0.12, grim: 0.06 },
  // 出来事ごとの「話す確率」と「同じ話題で次に話すまでのソル数」。日常の出来事ほど低く・長く
  pace: { farmerNight: [1, 60], greens: [0.08, 20], tomato: [0.12, 25], potato: [0.5, 25], fish: [0.35, 15], night: [0.35, 25], eva: [0.35, 15], bioReady: [0.5, 40], bioOn: [1, 60], earthAdvice: [0.5, 12], earthStale: [0.7, 15], storm: [1, 8], outage: [1, 8], fishDeath: [1, 5], nitrite: [1, 10], pLow: [1, 20], crowd: [1, 20], conjMid: [1, 2], recovery: [1, 40] }, talk: { cdr: 0.8, fe: 1.15, mo: 1 }, gapH: 5,
  urgent: new Set(['cdrSecret', 'cdrSecretReply', 'cdrSecretFe', 'firstHarvest', 'firstPotato', 'conjStart', 'conjEnd', 'elenaBirthday', 'shipLanded', 'scurvy', 'massDeath', 'left7', 'pumpFail']),
  alertKeys: new Set(['fishDeath', 'massDeath', 'pumpFail', 'storm', 'outage', 'nitrite', 'scurvy', 'crowd']), reliefKeys: new Set(['firstHarvest', 'firstPotato', 'potato', 'greens', 'tomato', 'fish', 'conjEnd', 'shipLanded', 'bioReady', 'recovery']) };
function crew2(S) { if (!S.crew2) S.crew2 = { said: {}, recent: [], prev: {}, lastT: -99, lastEvT: -99, lastAmbSol: 0 }; return S.crew2; }
function crewFacts(S) { const F = S.rations || {}, V = S.vit || { store: 60, sev: 0 }, st = S.stats || {};
  return { sol: solOf(S), left: Math.max(0, Math.ceil((S.nextShip - S.t) / 24)), loss: crewLoss(S), vit: V.store, scurvy: V.sev, ration: F.ration || 1, farm: F.farmPct || 0,
    potatoes: st.potatoH || 0, harvests: st.harvested || 0, fishEaten: st.fishEaten || 0, fishAlive: S.fish.filter(f => !f.dead).length, fishDeaths: st.deaths || 0,
    pLow: typeof Pc === 'function' && Pc(S) < 1.5, t2Open: !!(S.t2 && S.t2.state === 'open'), bioOn: !!(S.bio && S.bio.on), storm: S.weather === 'typhoon', outage: !!S.outage, dust: S.dustFilm || 0,
    conj: typeof inConjunction === 'function' && inConjunction(S), hour: Math.floor(hourOf(S)),
    conjDeaths: (st.deaths || 0) - ((S.crew2 && S.crew2.conjD0) || 0), nightWork: (S.crew2 && S.crew2.nightWork) || 0 }; }
function crewMatch(line, key, who, facts, C) {
  if (line.on !== key) return -1; if (who && line.who !== who) return -1;
  if (line.once && C.said[line.id] != null) return -1; if (C.recent.includes(line.id)) return -1;
  if (line.after && C.said[line.after] == null) return -1;
  let score = (line.w || 1);
  if (line.mood && line.mood.length) { const lv = crewLevel(CREW3.findIndex(c => c.id === line.who)); if (!line.mood.includes(lv)) return -1; score += 1; }
  if (line.need) for (const [k, v] of Object.entries(line.need)) { const f = facts[k]; if (f === undefined) return -1;
    if (Array.isArray(v)) { if ((v[0] != null && f < v[0]) || (v[1] != null && f > v[1])) return -1; } else if (!!f !== !!v) return -1; score += 2; }
  if (line.after) score += 3; if (line.once) score += 2;
  return score + Math.random() * 0.9;
}
function crewPick(S, key, who) { const C = crew2(S), facts = crewFacts(S); let best = null, bs = -1;
  for (const line of CREW_LINES) { const sc = crewMatch(line, key, who, facts, C); if (sc > bs) { bs = sc; best = line; } } return best; }
function crewUtter(S, line, key) { const C = crew2(S); C.said[line.id] = solOf(S); C.recent.push(line.id); if (C.recent.length > 90) C.recent.shift(); // 直近90本は繰り返さない C.lastT = S.t;
  const mood = CREW2.alertKeys.has(key) ? 'alert' : CREW2.reliefKeys.has(key) ? 'relief' : crewLevel(CREW3.findIndex(c => c.id === line.who));
  crewSay(S, line.who, line.ja, line.en, mood); if (line.next) (C.sched = C.sched || []).push({ t: S.t + line.next.h, key: line.next.on }); if (window.CREW_LOG) CREW_LOG.push({ sol: solOf(S), h: Math.floor(hourOf(S)), who: line.who, key, id: line.id, ja: line.ja, en: line.en, mood }); }
function crewFire(S, key) { if (!CREW_LINES.length) return; if (!S || !S.mars || S.gameOver || CREW_QUIET) return; const C = crew2(S);
  const pc = CREW2.pace[key]; if (pc) { C.keyT = C.keyT || {}; if (C.keyT[key] != null && solOf(S) - C.keyT[key] < pc[1]) return; if (Math.random() > pc[0]) return; }
  if (!CREW2.urgent.has(key) && S.t - C.lastEvT < CREW2.gapH) return; const line = crewPick(S, key); if (!line) return; C.lastEvT = S.t; if (pc) C.keyT[key] = solOf(S); crewUtter(S, line, key); }
// ===== 出来事の検出：前の状態と比べて、またいだ瞬間に1回 =====
function crewEdge(C, k, now) { const was = C.prev[k]; C.prev[k] = now; return now && !was; }
{ const _tick = tick; tick = function (S) { const conj0 = typeof inConjunction === 'function' && inConjunction(S); _tick(S); if (!CREW_LINES.length || !S.mars || S.gameOver || CREW_QUIET) return;
  const C = crew2(S), f = crewFacts(S), h = f.hour, sol = f.sol;
  // 状態の変わり目
  if (crewEdge(C, 'storm', f.storm)) crewFire(S, 'storm');
  if (crewEdge(C, 'outage', f.outage)) crewFire(S, 'outage');
  if (crewEdge(C, 'pump', !S.pumpOk)) crewFire(S, 'pumpFail');
  if (crewEdge(C, 'nitrite', C_no2(S) > 1)) crewFire(S, 'nitrite');
  if (crewEdge(C, 'pLow', f.pLow && S.plants.some(Boolean))) crewFire(S, 'pLow');
  if (crewEdge(C, 'crowd', typeof densityOf === 'function' && densityOf(S, 1) > 35)) crewFire(S, 'crowd');
  if (crewEdge(C, 'vitLow', f.vit < 20)) crewFire(S, 'vitLow');
  if (crewEdge(C, 'scurvy', f.scurvy > 0)) crewFire(S, 'scurvy');
  if (crewEdge(C, 'r90', f.ration < 0.9)) crewFire(S, 'ration90');
  if (crewEdge(C, 'r80', f.ration < 0.8)) crewFire(S, 'ration80');
  if (crewEdge(C, 'w5', f.loss >= 5)) crewFire(S, 'weightLoss5');
  if (crewEdge(C, 'w9', f.loss >= 9)) crewFire(S, 'weightLoss9');
  if (crewEdge(C, 'bioReady', !!(S.bio && S.bio.readyP >= 300))) crewFire(S, 'bioReady');
  if (crewEdge(C, 'ship', !!(S.rations && S.rations.success))) crewFire(S, 'shipLanded');
  // 会話の続き（ある台詞の後、数時間おいて別の人が答える）
  if (C.sched && C.sched.length) for (const q of C.sched.slice()) if (S.t >= q.t) { C.sched.splice(C.sched.indexOf(q), 1); const line = crewPick(S, q.key); if (line) crewUtter(S, line, q.key); }
  // ルイスの隠しごと：医務官が体重の差に気づく
  if (crewEdge(C, 'cdrSecret', f.loss >= 5 && sol >= 150)) crewFire(S, 'cdrSecret');
  if (f.conj && !conj0) C.conjD0 = (S.stats && S.stats.deaths) || 0;
  if (f.conj && !conj0) crewFire(S, 'conjStart'); if (!f.conj && conj0) crewFire(S, 'conjEnd');
  if (h === 9 && Math.abs(hourOf(S) - 9) < 1) {
    for (const n of [50, 100, 200, 300, 400, 500, 600, 700]) if (sol === n) crewFire(S, 'sol' + n);
    if (f.left === 30) crewFire(S, 'left30'); if (f.left === 7) crewFire(S, 'left7');
    if (sol === 380) crewFire(S, 'elenaBirthday');
    if (f.conj && sol % 3 === 0) crewFire(S, 'conjMid');
    if ((C.nightWork || 0) >= 3) { C.nightWork = 0; crewFire(S, 'farmerNight'); }
    // 回復：体重が4kg以上落ちた後、20ソルで減りが止まった
    if (sol % 10 === 0) { C.lossHist = (C.lossHist || []).concat([f.loss]).slice(-3); const L3 = C.lossHist; if (L3.length === 3 && L3[0] >= 4 && L3[2] <= L3[0] - 0.2) crewFire(S, 'recovery'); }
  }
  // ふとした一言：1ソルに1回まで。空気が悪いほど黙る
  if (h >= 8 && h <= 21 && C.lastAmbSol !== sol && S.t - C.lastT > 18) { const mood = crewMoodNow(S), lv = mood === 'grim' ? 'grim' : mood === 'worried' ? 'worried' : mood === 'tired' ? 'tired' : 'calm';
    if (Math.random() < CREW2.rate[lv] / 14) { C.lastAmbSol = sol; const ws = CREW3.map(c => CREW2.talk[c.id]), tot = ws.reduce((a, b) => a + b, 0); let r = Math.random() * tot, i = 0; while (r > ws[i]) { r -= ws[i]; i++; }
      const line = crewPick(S, 'ambient', CREW3[i].id) || crewPick(S, 'ambient'); if (line) crewUtter(S, line, 'ambient'); } }
  if (h === 22 && Math.abs(hourOf(S) - 22) < 1) crewFire(S, 'night');
}; }
function C_no2(S) { return C.no2(S); }
// 収穫・魚・設備・通信から
function crewNightWork(S) { if (!S || !S.mars || !S.crew2) return; const h = hourOf(S); if (h < 4.5 || h >= 23.5) S.crew2.nightWork = (S.crew2.nightWork || 0) + 1; }
for (const fn of ['tierPlant', 'tierHarvest', 'tierClear', 'feed']) if (typeof window[fn] === 'function') { const _f = window[fn]; window[fn] = function (S) { const r = _f.apply(this, arguments); if (!(fn === 'feed' && arguments[2])) crewNightWork(S); return r; }; }
{ const _h = harvest; harvest = function (S, i) { const p = S.plants[i], sp = p && p.sp, firstAny = !S.stats.harvested, firstPot = sp === 'potato' && !(S.stats.potatoH); const r = _h(S, i); if (r || !sp) return r;
  if (firstAny) crewFire(S, 'firstHarvest'); else if (firstPot) crewFire(S, 'firstPotato'); else if (sp === 'potato') crewFire(S, 'potato'); else if (sp === 'tomato') crewFire(S, 'tomato'); else crewFire(S, 'greens'); return r; }; }
{ const _s = sellFishById; sellFishById = function (S, id) { const r = _s(S, id); if (!r) { S.stats.fishEaten = (S.stats.fishEaten || 0) + 1; crewFire(S, 'fish'); } return r; }; }
{ const _log = addLog; addLog = function (S, msg, kind) { const r = _log(S, msg, kind); if (!S || !S.mars) return r; const m = String(msg);
  if (/ティラピアが1匹死に|tilapia died/i.test(m)) { const C = crew2(S); C.deadBurst = (C.deadBurstT === S.t ? (C.deadBurst || 0) : 0) + 1; C.deadBurstT = S.t; crewFire(S, C.deadBurst >= 3 ? 'massDeath' : 'fishDeath'); }
  return r; }; }
{ const _o = t2Open; t2Open = function (S) { const r = _o(S); if (!r) crewFire(S, 't2open'); return r; }; }
{ const _b = bioToggle; bioToggle = function (S) { const r = _b(S); if (!r && S.bio && S.bio.on) crewFire(S, 'bioOn'); return r; }; }
{ const _c = cleanDust; cleanDust = function (S) { const r = _c(S); if (!r) crewFire(S, 'eva'); return r; }; }
// 地球の助言：届いた瞬間に。もう状況が変わっていたら「手遅れ」
{ const _ct = commsTick; commsTick = function (S) { _ct(S); if (!S.mars || CREW_QUIET) return; const C = crew2(S), Cm = commsOf(S);
  for (const m of Cm.q) { if (m.at > S.t || m.crewSeen) continue; m.crewSeen = true; if (!m.a) continue; const stale = !todoItems().some(it => it.t === m.t); if (Math.random() < (stale ? 0.6 : 0.25)) crewFire(S, stale ? 'earthStale' : 'earthAdvice'); break; } }; }
// 新しい任務では記憶を消す
{ const _new = newGame; newGame = function () { const S = _new(); S.crew2 = null; return S; }; }
// 任務完了の画面に、3人それぞれの最後の一言（shipLanded）を載せる
{ const _sg = showGameOver; showGameOver = function () { _sg(); try { if (!S.gameOver || S.gameOver.kind !== 'success' || !CREW_LINES.length) return; const el = document.getElementById('gameover'), btns = el && el.querySelector('.btns'); if (!btns || el.querySelector('.lastwords')) return;
  if (!S.gameOver.last) { const C = crew2(S), keep = C.recent.slice(); S.gameOver.last = CREW3.map(c => { const facts = crewFacts(S); let best = null, bs = -1; for (const line of CREW_LINES) { if (line.who !== c.id || line.on !== 'shipLanded') continue; const sc = crewMatch(line, 'shipLanded', c.id, facts, { said: C.said, recent: [] }); if (sc > bs) { bs = sc; best = line; } } return best ? { who: c.id, ja: best.ja, en: best.en } : null; }).filter(Boolean); C.recent = keep; save(); }
  const name = { cdr: 'CDR Ruiz', fe: 'FE Lind', mo: 'MO Sato' }, box = document.createElement('div'); box.className = 'lastwords';
  box.innerHTML = `<h2>${L('最後の通信', 'Last words')}</h2>` + S.gameOver.last.map(l => `<div class="alt"><b style="color:#7fd7ff">${name[l.who]}</b>　${L(l.ja, l.en)}</div>`).join('');
  btns.parentNode.insertBefore(box, btns); } catch (e) { console.warn(e); } }; }
// 任務が終わった画面に「残されたもの」：3人が黙って抱えていたもの
{ const _sg = showGameOver; showGameOver = function () { _sg(); try { if (!S.gameOver || S.gameOver.kind === 'success' || !CREW_LINES.length) return; const el = document.getElementById('gameover'), btns = el && el.querySelector('.btns'); if (!btns || el.querySelector('.lastwords')) return;
  const box = document.createElement('div'); box.className = 'lastwords';
  box.innerHTML = `<h2>${L('残されたもの', 'What was left')}</h2>` + [
    L('ルイスの配給記録。自分の分の1割を、毎日ほかの3人に回していた。', "Ruiz's ration sheet. Every day he had passed a tenth of his share to the other three."),
    L('リンドの賭け帳、1ページ目。ソル1『全員生還』。賭けたもの、デザート全部。', "Lind's betting book, page one. Sol 1: 'Everyone lives.' Stake: all her desserts."),
    L('佐藤あての封筒。封は切られていなかった。', "The envelope addressed to Sato. Still sealed.")].map(t => `<div class="alt">${t}</div>`).join('');
  btns.parentNode.insertBefore(box, btns); } catch (e) { console.warn(e); } }; }
