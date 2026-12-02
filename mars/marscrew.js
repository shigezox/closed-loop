// ===== 乗員からの受信：自分（MS・生育担当）以外の3人から、たまに顔つきで一言。箱には入らず、受信した瞬間に出て消える =====
var CREW3 = [
  { id: 'cdr', role: 'CDR', name: 'Ruiz', skin: '#c68e6a', hair: '#2b1d16', hs: 'short' },
  { id: 'fe', role: 'FE', name: 'Lind', skin: '#f0c9a8', hair: '#d9b36b', hs: 'bun' },
  { id: 'mo', role: 'MO', name: 'Sato', skin: '#e8b592', hair: '#1a1210', hs: 'long' },
];
// 誰が何を言うか：CDR＝判断と規律、FE＝電力と機械、MO＝体と食事
var CREW_SAY = {
  open: { cdr: [['便は26か月後。訓練どおりにやる。', 'The ship is 26 months out. We do it by the book.']], fe: [['電力は1ソル9kWh。区画に回せるのはそれだけ。', 'Nine kilowatt-hours a sol. That is all the module gets.']], mo: [['配給は今日から計算どおりに絞る。文句は私に。', 'Rations are cut to the plan from today. Complaints come to me.']] },
  calm: {
    cdr: [['数字は落ち着いてる。続けてくれ。', 'Numbers look steady. Keep going.'], ['今日の報告、読んだ。問題なし。', 'Read your report. No issues.'], ['夜はちゃんと寝ろ。区画は逃げない。', 'Sleep at night. The module is not going anywhere.'], ['ラックの緑、通路から見えるのはいいな。', 'Good to see green from the corridor.']],
    fe: [['ブロワーの音、いい感じだ。', 'The blower sounds right.'], ['パネルの発電、今日は素直だ。', 'Panels are behaving today.'], ['予備のポンプ、点検しておいた。', 'Checked the spare pump.'], ['ECLSSの水、回収率97%。悪くない。', 'ECLSS water recovery at 97 percent. Not bad.']],
    mo: [['顔色はみんな悪くない。', 'Everyone looks all right.'], ['今日の体重、記録した。横ばい。', 'Logged weights today. Flat.'], ['魚の匂い、慣れてきた。', 'Getting used to the fish smell.'], ['睡眠は平均6時間半。まあまあ。', 'Six and a half hours of sleep on average. Fine.']],
  },
  tired: {
    cdr: [['少し痩せたな。全員だ。', 'We are getting thinner. All of us.'], ['配給の話はやめよう。仕事の話をしよう。', 'Let us not talk rations. Talk work.'], ['今日は早めに休め。命令だ。', 'Turn in early tonight. That is an order.']],
    fe: [['計算上は持つ。計算上は。', 'On paper we make it. On paper.'], ['腹が鳴ると、ポンプの音と聞き間違える。', 'My stomach growls and I mistake it for the pump.'], ['工具が重く感じる。気のせいだ。', 'The tools feel heavier. Probably nothing.']],
    mo: [['配給を一口ずつ数えるのはやめよう。', 'Let us stop counting bites.'], ['ベルトの穴が一つ進んだ。全員。', 'Everyone is one belt hole down.'], ['夜中に起きる人が増えた。空腹で。', 'More people wake at night. Hunger.']],
  },
  worried: {
    cdr: [['手を止めるな。止めたら終わる。', 'Do not stop. If we stop, it ends.'], ['地球には言ってない。まだ。', 'I have not told Earth. Not yet.'], ['お前の区画が、俺たちの全部だ。', 'Your module is all we have.']],
    fe: [['備蓄の箱を数えた。黙っておく。', 'I counted the ration crates. I will keep it to myself.'], ['電力を区画に回せないか、また計算してる。', 'I am running the numbers again for more power to you.'], ['今日は誰とも話したくない。', 'I do not want to talk to anyone today.']],
    mo: [['体重の落ち方が早い。農場だけが頼りだ。', 'Weight is dropping fast. The farm is all we have.'], ['みんな冗談を言わなくなった。', 'Nobody jokes anymore.'], ['寒がる人が増えた。脂肪が減ってる。', 'More people feel cold. Less body fat.']],
  },
  grim: {
    cdr: [['まだ笑える。たぶん。', 'We can still laugh. Probably.'], ['最後まで、順番は守る。', 'We keep the order to the end.']],
    fe: [['歩くのがつらい。', 'Walking hurts.'], ['手が震えて配線が見えない。', 'My hands shake. I cannot see the wiring.']],
    mo: [['話す回数が減った。それも記録しておく。', 'We talk less now. I am logging that too.'], ['私の記録が、誰かの役に立てばいい。', 'I hope my logs help someone.']],
  },
};
var CREW_EVENT = {
  firstHarvest: ['mo', '最初の収穫。生のものを噛むのは何か月ぶりだ。', 'First harvest. First fresh bite in months.'],
  potato: ['cdr', '今夜は芋がある。それだけで十分だ。', 'Potatoes tonight. That is enough.'],
  fish: ['mo', '魚の脂だ。体が覚えてる。', 'Fish fat. The body remembers.'],
  storm: ['fe', '砂嵐。パネルが死んでる。LEDは落とす。', 'Dust storm. Panels are dead. I am cutting the LEDs.'],
  outage: ['fe', '節電に入った。ブロワーとポンプだけは守る。', 'Load shedding. Blower and pump stay up, nothing else.'],
  conjStart: ['cdr', '地球が黙った。ここからは俺たちだけだ。', 'Earth has gone quiet. From here it is just us.'],
  conjEnd: ['fe', '信号が戻った。…向こう、こっちより焦ってたな。', 'Signal is back. They sounded more nervous than we were.'],
  vitLow: ['mo', '歯ぐきを見せて。…葉物を増やしてくれ。', 'Show me your gums. We need more greens.'],
  scurvy: ['mo', '壊血病だ。教科書でしか見たことがなかった。', 'Scurvy. I had only seen it in textbooks.'],
  fishDeath: ['cdr', '魚が浮いてる。原因を出してくれ。', 'Fish are floating. Give me the cause.'],
  t2open: ['fe', '02に水を回した。電力、また削るぞ。', 'Water is in 02. That is more power gone.'],
  ration90: ['mo', '配給を9割に落とした。理由は聞かないで。', 'Rations are down to ninety percent. Do not ask why.'],
  sol100: ['cdr', '100ソル。あと何回これを言うか。', 'Sol one hundred. How many more times do I say that.'],
  pumpFail: ['fe', 'P1が止まった。予備はある。急げ。', 'P1 is down. We have a spare. Move.'],
};
function crewOf(S) { if (!S.crewMsg) S.crewMsg = { last: -99, seen: {}, n: 0 }; return S.crewMsg; }
var CREW_Q = [];
function crewSay(S, who, ja, en, mood) { CREW_Q.push({ who, text: L(ja, en), mood: mood || crewMoodNow(S), sol: solOf(S), h: Math.floor(hourOf(S)) }); crewOf(S).last = S.t; }
function crewMoodNow(S) { try { return crewMood(); } catch (e) { return 'calm'; } }
function crewEvent(S, key) { if (typeof CREW2 !== 'undefined' && typeof CREW_LINES !== 'undefined' && CREW_LINES.length) return; const C3 = crewOf(S); if (C3.seen[key] && S.t - C3.seen[key] < 24 * 30) return; C3.seen[key] = S.t; const e = CREW_EVENT[key]; if (e) crewSay(S, e[0], e[1], e[2], key === 'scurvy' || key === 'fishDeath' || key === 'pumpFail' ? 'alert' : key === 'potato' || key === 'fish' || key === 'firstHarvest' || key === 'conjEnd' ? 'relief' : null); }
// 出来事から
{ const _log = addLog; addLog = function (S, msg, kind) { const r = _log(S, msg, kind); if (!S || !S.mars || S.gameOver) return r; const m = String(msg);
  if (/砂嵐で発電|Dust storm: generation/.test(m)) crewEvent(S, 'storm'); else if (/電力の割り当て|power allocation/i.test(m)) crewEvent(S, 'outage');
  else if (/ティラピアが1匹死に|tilapia died/i.test(m)) crewEvent(S, 'fishDeath'); else if (/壊血病の初期|Early scurvy/.test(m)) crewEvent(S, 'scurvy');
  else if (/ビタミンの貯えが|vitamin reserve down/i.test(m)) crewEvent(S, 'vitLow'); else if (/配給が.*絞られ|Rations are being cut|rations cut/i.test(m)) crewEvent(S, 'ration90');
  else if (/タンク02に回収水|Filling tank 02/.test(m)) crewEvent(S, 't2open'); else if (/ポンプが壊れ|pump broke/i.test(m)) crewEvent(S, 'pumpFail'); return r; }; }
{ const _h = harvest; harvest = function (S, i) { const p = S.plants[i], sp = p && p.sp; const first = !S.stats.harvested; const r = _h(S, i); if (!r) { if (first) crewEvent(S, 'firstHarvest'); else if (sp === 'potato') crewEvent(S, 'potato'); } return r; }; }
{ const _s = sellFishById; sellFishById = function (S, id) { const r = _s(S, id); if (!r) crewEvent(S, 'fish'); return r; }; }
// 時間から（たまに）
{ const _tick = tick; tick = function (S) { const wasConj = typeof inConjunction === 'function' && inConjunction(S); _tick(S); if (!S.mars || S.gameOver) return; const C3 = crewOf(S), h = Math.floor(hourOf(S));
  if (typeof inConjunction === 'function') { const c = inConjunction(S); if (c && !wasConj) crewEvent(S, 'conjStart'); if (!c && wasConj) crewEvent(S, 'conjEnd'); }
  if (solOf(S) === 100 && h === 9) crewEvent(S, 'sol100');
  if (typeof CREW2 !== 'undefined' && typeof CREW_LINES !== 'undefined' && CREW_LINES.length) return;
  if (solOf(S) <= 1 && !C3.opened && h >= 9) { C3.opened = true; const who = ['cdr', 'fe', 'mo'][Math.floor(Math.random() * 3)]; const o = CREW_SAY.open[who][0]; crewSay(S, who, o[0], o[1], 'calm'); }
  if (h >= 8 && h <= 22 && S.t - C3.last > 36 && Math.random() < 0.025) { const mood = crewMoodNow(S), pool = CREW_SAY[mood === 'relief' || mood === 'alert' || mood === 'open' ? 'calm' : mood] || CREW_SAY.calm; const who = ['cdr', 'fe', 'mo'][Math.floor(Math.random() * 3)]; const lines = pool[who]; if (!C3.used) C3.used = []; const fresh = lines.filter(l => !C3.used.includes(l[0])); const pick = fresh.length ? fresh : lines; const o = pick[Math.floor(Math.random() * pick.length)]; C3.used.push(o[0]); if (C3.used.length > 12) C3.used.shift(); crewSay(S, who, o[0], o[1], mood); }
}; }
// ===== 表示：画面左下に、ドット絵の顔と一言。数秒で消える =====
function crewFace(c2, c, mood, loss, sev) {
  const g = FACE.base.map(r => r.split('').map(Number));
  if (c.hs === 'long') { for (let r = 3; r < 11; r++) { g[r][1] = 2; g[r][10] = 2; } for (let r = 11; r < 13; r++) { g[r][2] = 2; g[r][9] = 2; } }
  if (c.hs === 'bun') { g[0][4] = 0; g[0][7] = 0; g[0][5] = 2; g[0][6] = 2; }
  const eyeR = 6, Lx = 3, Rx = 7, tired = mood === 'tired' || mood === 'grim', worry = mood === 'worried' || mood === 'alert' || mood === 'grim', smile = mood === 'relief';
  g[eyeR][Lx] = 3; g[eyeR][Lx + 1] = 6; g[eyeR][Rx] = 6; g[eyeR][Rx + 1] = 3;
  if (tired) { g[eyeR][Lx] = 1; g[eyeR][Lx + 1] = 3; g[eyeR][Rx] = 3; g[eyeR][Rx + 1] = 1; }
  if (worry) { g[eyeR - 2][Lx] = 5; g[eyeR - 2][Lx + 1] = 5; g[eyeR - 3][Lx + 2] = 5; g[eyeR - 2][Rx + 1] = 5; g[eyeR - 2][Rx] = 5; g[eyeR - 3][Rx - 1] = 5; } else { g[eyeR - 2][Lx] = 5; g[eyeR - 2][Lx + 1] = 5; g[eyeR - 2][Rx] = 5; g[eyeR - 2][Rx + 1] = 5; }
  if (smile) { g[10][4] = 4; g[11][5] = 4; g[11][6] = 4; g[10][7] = 4; } else if (mood === 'grim' || mood === 'alert') { g[11][4] = 4; g[10][5] = 4; g[10][6] = 4; g[11][7] = 4; } else { g[10][4] = 4; g[10][5] = 4; g[10][6] = 4; g[10][7] = 4; }
  const pale = Math.min(0.35, (sev || 0) * 0.4 + Math.max(0, loss - 6) * 0.02), mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255; const t = v => Math.round(v + (200 - v) * k); return `rgb(${t(r)},${t(gg)},${t(b)})`; };
  const col = { 1: mix(c.skin, pale), 2: c.hair, 3: '#15181b', 4: mood === 'grim' ? '#6b3a3a' : '#8a4b3f', 5: c.hair, 6: '#f4f4f4' };
  c2.clearRect(0, 0, 12, 14); c2.fillStyle = '#0d1012'; c2.fillRect(0, 0, 12, 14);
  for (let r = 0; r < 14; r++) for (let k = 0; k < 12; k++) { const v = g[r][k]; if (!v) continue; c2.fillStyle = col[v]; c2.fillRect(k, r, 1, 1); }
  if (loss > 5) { c2.fillStyle = `rgba(40,20,20,${Math.min(0.55, (loss - 5) / 10)})`; c2.fillRect(2, 8, 1, 2); c2.fillRect(9, 8, 1, 2); }
  c2.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 14; y += 2) c2.fillRect(0, y, 12, 1); // 走査線
}
var CREW_UI = { el: null, busy: false };
function crewEnsureUI() { if (CREW_UI.el) return CREW_UI.el; const st = document.createElement('style'); st.textContent = `#crewmsg{position:fixed;left:calc(var(--dockw,80px) + 16px);bottom:18px;z-index:30;display:flex;gap:10px;align-items:flex-start;max-width:min(440px,calc(100vw - 120px));padding:10px 12px;background:rgba(12,14,16,.86);border:1px solid #2c3034;border-left:2px solid #7fd7ff;border-radius:6px;color:#e6e8ea;backdrop-filter:blur(8px);font-family:inherit;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s;pointer-events:auto;cursor:pointer}
#crewmsg.on{opacity:1;transform:none}#crewmsg:not(.on){pointer-events:none;visibility:hidden;transition:opacity .25s,transform .25s,visibility 0s .25s}#crewmsg canvas{width:48px;height:56px;image-rendering:pixelated;flex:none;border:1px solid #2c3034;background:#0d1012}
#crewmsg .hd{font:700 10px ui-monospace,Menlo,monospace;color:#8a9096;letter-spacing:.06em;margin-bottom:4px}#crewmsg .hd b{color:#7fd7ff;font-weight:700}#crewmsg .tx{font-size:14px;line-height:1.5;min-height:21px}
#crewmsg.alert{border-left-color:#ff6b5a}#crewmsg.alert .hd b{color:#ff6b5a}
@media (max-width:900px) and (orientation:landscape){#crewmsg{left:12px;bottom:12px}}`; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'crewmsg'; el.innerHTML = '<canvas width="12" height="14"></canvas><div><div class="hd"></div><div class="tx"></div></div>'; el.onclick = () => crewHide(); document.body.appendChild(el); CREW_UI.el = el; return el; }
function crewHide() { const el = CREW_UI.el; if (!el) return; el.classList.remove('on'); clearTimeout(CREW_UI.t); CREW_UI.t2 = setTimeout(() => { CREW_UI.busy = false; }, 300); }
function crewShow(m) {
  const el = crewEnsureUI(), c = CREW3.find(x => x.id === m.who) || CREW3[0]; CREW_UI.busy = true;
  crewFace(el.querySelector('canvas').getContext('2d'), c, m.mood, typeof crewLoss === 'function' ? crewLoss(S) : 0, S.vit ? S.vit.sev : 0);
  el.classList.toggle('alert', m.mood === 'alert');
  el.querySelector('.hd').innerHTML = `${L('受信', 'INCOMING')} · <b>${c.role} ${c.name}</b> · SOL ${m.sol} ${String(m.h).padStart(2, '0')}:00`;
  const tx = el.querySelector('.tx'); tx.textContent = ''; el.classList.add('on'); try { SFX.pip && SFX.pip(); } catch (e) {}
  let i = 0; clearInterval(CREW_UI.iv); CREW_UI.iv = setInterval(() => { tx.textContent = m.text.slice(0, ++i); if (i >= m.text.length) clearInterval(CREW_UI.iv); }, 38);
  clearTimeout(CREW_UI.t); CREW_UI.t = setTimeout(crewHide, 3500 + m.text.length * 90);
}
setInterval(() => { if (!CREW_UI.busy && CREW_Q.length && !(document.getElementById('gameover') && document.getElementById('gameover').style.display === 'block') && !(document.getElementById('briefing') && document.getElementById('briefing').style.display === 'block')) { while (CREW_Q.length && CREW_Q[0].sol < solOf(S) - 1) CREW_Q.shift(); if (!CREW_Q.length) return; const m = CREW_Q.shift(); while (CREW_Q.length > 2) CREW_Q.shift(); crewShow(m); } }, 400);
// 「別の手だったら」の再計算中は乗員は喋らない。新しい任務では受信の列を空にする
var CREW_QUIET = false;
{ const _ap = autopilot; autopilot = function (Sx, untilT) { CREW_QUIET = true; try { return _ap(Sx, untilT); } finally { CREW_QUIET = false; } }; }
{ const _say = crewSay; crewSay = function (S, who, ja, en, mood) { if (CREW_QUIET || S.gameOver) return; return _say(S, who, ja, en, mood); }; }
{ const _new = newGame; newGame = function () { CREW_Q.length = 0; return _new(); }; }
