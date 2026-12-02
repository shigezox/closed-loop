// ===== 乗員の顔（話す時だけ出る）。DOOMの顔の考え方で、受信メッセージの顔を動かす =====
// 体重が落ちると頬がこけ、壊血病で顔色が抜け、歯ぐきに血。話している間は口が動き、まばたきし、目が動く。顔は常には出さない（作者の判断 2026-12-02）
var CREW_BIO = {
  cdr: [L('指揮官。元は試験飛行士。地球に娘がいる。判断は早く、言葉は短い。', 'Commander. Former test pilot. Has a daughter on Earth. Decides fast, says little.')],
  fe: [L('機関士。電力と機械の担当。何でも数える癖がある。乾いた冗談を言う。', 'Flight engineer. Power and machines. Counts everything. Dry jokes.')],
  mo: [L('医務官。乗員の体と食事を見る。毎晩、日誌をつける。', 'Medical officer. Watches bodies and meals. Writes a log every night.')],
};
var FACEX = { look: [0, 0, 0], lookT: [0, 0, 0], blinkT: [0, 0, 0], alertUntil: 0, smileUntil: 0, talk: null, talkUntil: 0 };
var LEVEL = ['calm', 'tired', 'worried', 'grim'];
function crewLevel(i) { // 時期より人の差（Mars-500）：指揮官は一段落ち着いて見せ、機関士は早く表に出し、医務官はビタミンに敏感
  const base = crewMoodNow(S), V = S.vit || { store: 60, sev: 0 }; let k = Math.max(0, LEVEL.indexOf(base));
  if (base === 'open' || base === 'relief' || base === 'alert') k = 0;
  if (i === 0 && k > 0 && k < 3) k -= 1; if (i === 1 && k === 0 && crewLoss(S) > 2) k = 1; if (i === 2 && V.store < 20) k = Math.max(k, 2);
  return LEVEL[k];
}
function faceDraw(c2, cm, st) { // st: { mood, look, blink, sleep, talk, loss, sev, absent }
  c2.clearRect(0, 0, 12, 14); c2.fillStyle = '#0d1012'; c2.fillRect(0, 0, 12, 14);
  if (st.absent) { c2.fillStyle = '#2c3034'; c2.fillRect(2, 2, 8, 9); c2.fillStyle = '#9be0ff'; c2.fillRect(3, 5, 6, 3); c2.fillStyle = '#44494e'; c2.fillRect(1, 11, 10, 3); return; } // ヘルメット＝船外活動
  const g = FACE.base.map(r => r.split('').map(Number));
  if (cm.hs === 'long') { for (let r = 3; r < 11; r++) { g[r][1] = 2; g[r][10] = 2; } for (let r = 11; r < 13; r++) { g[r][2] = 2; g[r][9] = 2; } }
  if (cm.hs === 'bun') { g[0][4] = 0; g[0][7] = 0; g[0][5] = 2; g[0][6] = 2; }
  const m = st.mood, E = 6, Lx = 3, Rx = 7, worry = m === 'worried' || m === 'grim' || m === 'alert', tired = m === 'tired' || m === 'grim';
  const closed = st.sleep || st.blink || m === 'down';
  if (closed) { g[E][Lx] = 3; g[E][Lx + 1] = 3; g[E][Rx] = 3; g[E][Rx + 1] = 3; g[E - 1][Lx] = 1; g[E - 1][Rx + 1] = 1; }
  else if (m === 'alert') { g[E][Lx] = 6; g[E][Lx + 1] = 3; g[E][Rx] = 3; g[E][Rx + 1] = 6; g[E - 1][Lx] = 6; g[E - 1][Lx + 1] = 6; g[E - 1][Rx] = 6; g[E - 1][Rx + 1] = 6; } // 見開く
  else { const p = st.look < 0 ? [3, 6] : st.look > 0 ? [6, 3] : null; if (p) { g[E][Lx] = p[0]; g[E][Lx + 1] = p[1]; g[E][Rx] = p[0]; g[E][Rx + 1] = p[1]; } else { g[E][Lx] = 6; g[E][Lx + 1] = 3; g[E][Rx] = 3; g[E][Rx + 1] = 6; }
    if (tired) { g[E - 1][Lx] = 1; g[E - 1][Lx + 1] = 1; g[E - 1][Rx] = 1; g[E - 1][Rx + 1] = 1; g[E + 1][Lx] = 7; g[E + 1][Lx + 1] = 7; g[E + 1][Rx] = 7; g[E + 1][Rx + 1] = 7; } } // 目の下のくま
  if (worry) { g[E - 2][Lx] = 5; g[E - 2][Lx + 1] = 5; g[E - 3][Lx + 2] = 5; g[E - 2][Rx + 1] = 5; g[E - 2][Rx] = 5; g[E - 3][Rx - 1] = 5; } else { g[E - 2][Lx] = 5; g[E - 2][Lx + 1] = 5; g[E - 2][Rx] = 5; g[E - 2][Rx + 1] = 5; }
  const smile = m === 'relief';
  if (st.talk) { g[10][5] = 4; g[10][6] = 4; g[11][5] = 8; g[11][6] = 8; g[11][4] = 4; g[11][7] = 4; } // 口が開く
  else if (smile) { g[10][4] = 4; g[11][5] = 4; g[11][6] = 4; g[10][7] = 4; }
  else if (m === 'grim' || m === 'alert') { g[11][4] = 4; g[10][5] = 4; g[10][6] = 4; g[11][7] = 4; }
  else { g[10][4] = 4; g[10][5] = 4; g[10][6] = 4; g[10][7] = 4; }
  const pale = Math.min(0.45, (st.sev || 0) * 0.5 + Math.max(0, st.loss - 6) * 0.025);
  const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255; const t = v => Math.round(v + (205 - v) * k); return `rgb(${t(r)},${t(gg)},${t(b)})`; };
  const skin = mix(cm.skin, pale), col = { 1: skin, 2: cm.hair, 3: '#15181b', 4: m === 'grim' ? '#6b3a3a' : '#8a4b3f', 5: cm.hair, 6: '#f4f4f4', 7: 'rgba(60,40,60,.45)', 8: '#3a1818' };
  for (let r = 0; r < 14; r++) for (let k = 0; k < 12; k++) { const v = g[r][k]; if (!v) continue; c2.fillStyle = col[v]; c2.fillRect(k, r, 1, 1); }
  if (st.loss > 4) { c2.fillStyle = `rgba(40,20,20,${Math.min(0.6, (st.loss - 4) / 10)})`; c2.fillRect(2, 8, 1, 2); c2.fillRect(9, 8, 1, 2); if (st.loss > 9) { c2.fillRect(3, 9, 1, 1); c2.fillRect(8, 9, 1, 1); } } // 頬がこける
  if (st.sev > 0.3) { c2.fillStyle = 'rgba(180,40,40,.7)'; c2.fillRect(5, 11, 2, 1); } // 歯ぐきの出血
  c2.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 14; y += 2) c2.fillRect(0, y, 12, 1);
}
function crewInfo(i) { const c = CREW3[i], H = (S.crewMsg && S.crewMsg.hist && S.crewMsg.hist[c.id]) || [];
  const items = [{ a: 'noop', label: CREW_BIO[c.id][0], cls: 'why' }].concat(H.slice(-3).reverse().map(h => ({ a: 'noop', label: `SOL ${h.sol}　${h.text}`, cls: 'why' })));
  MENU.rebuild = null; sceneMenu(`${c.role} ${c.name}`, items, { x: 600, y: 200 }); }
{ const _say = crewSay; crewSay = function (S, who, ja, en, mood) { const r = _say(S, who, ja, en, mood); if (S && S.crewMsg && !CREW_QUIET && !S.gameOver) { const H = S.crewMsg.hist || (S.crewMsg.hist = {}); (H[who] || (H[who] = [])).push({ sol: solOf(S), text: L(ja, en) }); if (H[who].length > 12) H[who].shift(); } return r; }; }
// 話している人：口が動き、枠が光る
{ const _show = crewShow; crewShow = function (m) { FACEX.talk = m.who; FACEX.talkUntil = performance.now() + 1200 + m.text.length * 45; if (m.mood === 'alert') FACEX.alertUntil = performance.now() + 2500; if (m.mood === 'relief') FACEX.smileUntil = performance.now() + 4000; return _show(m); }; }
// 出来事への反応：事故で目を見開き、収穫で笑う
{ const _log = addLog; addLog = function (S, msg, kind) { const r = _log(S, msg, kind); if (S && S.mars && !CREW_QUIET && typeof performance !== 'undefined') { if (kind === 'bad') FACEX.alertUntil = performance.now() + 2500; } return r; }; }
{ const _h = harvest; harvest = function (S, i) { const r = _h(S, i); if (!r && !CREW_QUIET) FACEX.smileUntil = performance.now() + 2500; return r; }; }
// 船外活動：機関士が外に出ている間は空席
{ const _c = cleanDust; cleanDust = function (S) { const r = _c(S); if (!r) S.evaUntil = S.t + 2; return r; }; }
// 受信メッセージの顔：表示している間、10コマ/秒で描き直す
var FACEANIM = { iv: 0 };
{ const _show2 = crewShow; crewShow = function (m) { const r = _show2(m); const el = document.getElementById('crewmsg'), cv2 = el && el.querySelector('canvas'); if (!cv2) return r;
  const i = Math.max(0, CREW3.findIndex(c => c.id === m.who)), c = CREW3[i], c2 = cv2.getContext('2d'), mood0 = m.mood === 'open' ? 'calm' : m.mood;
  clearInterval(FACEANIM.iv); FACEANIM.iv = setInterval(() => { if (!el.classList.contains('on')) { clearInterval(FACEANIM.iv); return; } const now = performance.now();
    if (now > FACEX.lookT[i]) { FACEX.look[i] = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]; FACEX.lookT[i] = now + 700 + Math.random() * 1300; }
    let blink = false; if (now > FACEX.blinkT[i]) { if (now - FACEX.blinkT[i] < 140) blink = true; else FACEX.blinkT[i] = now + 2200 + Math.random() * 3000; }
    const typing = el.querySelector('.tx').textContent.length < m.text.length, mood = mood0 === 'alert' || mood0 === 'relief' ? mood0 : crewLevel(i);
    faceDraw(c2, c, { mood, look: FACEX.look[i], blink, sleep: false, talk: typing && Math.floor(now / 140) % 2 === 0, loss: crewLoss(S) * (i === 0 && crewLoss(S) > 2 ? 1.25 : 1), sev: (S.vit && S.vit.sev) || 0, absent: false });
  }, 100); return r; }; }
