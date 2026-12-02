// ===== 地球からの通信も、乗員のメッセージと同じ枠でポップアップする。顔は地球の支援チームの CAPCOM（marsui2.js）。押すと通信の欄が開く =====
const EARTH_ICON = ['....##......', '...#..#.....', '..#....#....', '.#......#...', '#........#..', '.#......#...', '..#....#.#..', '...#..#...#.', '....##.....#', '.....#......', '.....#......', '....###.....', '...#####....', '............'];
function earthIcon(g, urgent) { g.clearRect(0, 0, 12, 14); g.fillStyle = '#0d1012'; g.fillRect(0, 0, 12, 14); const col = urgent ? '#ef6b5a' : '#7fd7ff';
  EARTH_ICON.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') { g.fillStyle = col; g.fillRect(x, y, 1, 1); } })); }
{ const _show = crewShow; crewShow = function (m) { CREW_UI.cur = m; if (m.who !== 'earth') return _show(m);
  const el = crewEnsureUI(); CREW_UI.busy = true; if (typeof FACEANIM !== 'undefined') clearInterval(FACEANIM.iv);
  const g = el.querySelector('canvas').getContext('2d'), mood = m.mood === 'alert' ? 'worried' : 'calm'; let look = 0, lookT = 0, blinkT = performance.now() + 2000;
  FACEANIM.iv = setInterval(() => { if (!el.classList.contains('on')) { clearInterval(FACEANIM.iv); return; } const now = performance.now(); if (now > lookT) { look = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]; lookT = now + 900 + Math.random() * 1500; }
    let blink = false; if (now > blinkT) { if (now - blinkT < 140) blink = true; else blinkT = now + 2400 + Math.random() * 3000; }
    capcomDraw(g, el.querySelector('.tx').textContent.length < m.text.length && Math.floor(now / 140) % 2 === 0, mood, look, blink); }, 100);
  capcomDraw(g, false, mood, 0, false); el.classList.toggle('alert', m.mood === 'alert');
  el.querySelector('.hd').innerHTML = `${L('受信', 'INCOMING')} · <b>EARTH · CAPCOM Okafor</b> · SOL ${m.sol} ${m.hm}`;
  const tx = el.querySelector('.tx'); tx.textContent = ''; el.classList.add('on'); try { SFX.pip && SFX.pip(); } catch (e) {}
  let i = 0; clearInterval(CREW_UI.iv); CREW_UI.iv = setInterval(() => { tx.textContent = m.text.slice(0, ++i); if (i >= m.text.length) clearInterval(CREW_UI.iv); }, 22);
  clearTimeout(CREW_UI.t); CREW_UI.t = setTimeout(crewHide, 4500 + m.text.length * 70); }; }
// 押したら：地球の通信なら通信の欄を開く（縦画面は画面の通信欄に並んでいるので閉じるだけ）
{ const el = crewEnsureUI(); el.onclick = () => { const m = CREW_UI.cur; crewHide(); if (m && m.who === 'earth' && !(typeof V2 !== 'undefined' && V2.on) && typeof openSheet === 'function') openSheet('todo'); }; }
// 届いた通信を列に入れる。読み込み直後に昔の通信がまとめて出ないよう、最初は今より前の分を済みにする
function earthPopTick(S) { if (!S || !S.mars || S.gameOver || CREW_QUIET || !S.briefed) return; const Cm = commsOf(S);
  if (!Cm.popInit) { Cm.popInit = true; for (const m of Cm.q) if (m.at <= S.t - 1) m.popped = true; }
  for (const m of Cm.q) { if (m.popped || m.at > S.t) continue; m.popped = true; const first = String(m.why || '').split(/。|\. /)[0];
    const text = m.t + (first && first.length < 70 ? '　' + first + (/[。.!?]$/.test(first) ? '' : (LANG === 'en' ? '' : '。')) : '');
    CREW_Q.push({ who: 'earth', text, mood: m.cls === 'urgent' ? 'alert' : 'calm', sol: solOf(S), h: Math.floor(hourOf(S)), hm: fmtT(m.at) }); } }
{ const _tick = tick; tick = function (S) { _tick(S); earthPopTick(S); }; }
