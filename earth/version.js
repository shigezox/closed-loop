// ===== 版の番号と、タイトルの「開発中・試遊版」（2026-12-14）=====
// セーブに版の番号を入れる。セーブの形が変わって前の続きが合わなくなる直しをしたら、GAME_VER を1つ上げる。
// 前の版の続きでタイトルを開いたときは、ひとこと出して「最初からはじめる」も選べるようにする。
const GAME_VER = 1;
{ const _n = newGame; newGame = function () { const s = _n.apply(this, arguments); s.gameVer = GAME_VER; return s; }; } // 新しく始めたら今の版。前の版の続きは、タイトルで選ぶまで古い番号のまま
function verOld() { return typeof S === 'object' && S && isMain(S) && S.setup && (S.gameVer || 0) < GAME_VER; }
{ const _t = titleOpen; titleOpen = function () { _t.apply(this, arguments); const el = document.getElementById('title'), go = el && el.querySelector('button[data-t="go"]'); if (!go) return;
  const note = document.createElement('p'); note.className = 'devnote'; note.textContent = '開発中の試遊版です。毎日のように中身が変わります。'; go.parentNode.insertBefore(note, go);
  if (verOld()) { const w = document.createElement('p'); w.className = 'devnote'; w.textContent = 'ゲームが新しい版になりました。前の版の続きは、うまく動かないことがあります。'; go.parentNode.insertBefore(w, go);
    go.textContent = '続きからはじめる'; const f = document.createElement('button'); f.dataset.t = 'fresh'; f.textContent = '最初からはじめる'; go.parentNode.insertBefore(f, go.nextSibling); } }; }
document.addEventListener('click', e => { const b = e.target.closest('#title button[data-t="fresh"]'); if (!b) return; e.stopPropagation(); stageNew(TITLE.pick == null ? stageGet().cur : TITLE.pick); S.gameVer = GAME_VER; save(); titleOpen(); }, true);
document.addEventListener('click', e => { const b = e.target.closest('#title button[data-t="go"]'); if (b && typeof S === 'object' && S) { S.gameVer = GAME_VER; } }, true); // 続きを選んだら、もう聞かない
{ const st = document.createElement('style'); st.textContent = '#title .devnote{font-size:12px;opacity:.7;margin:4px 0}#title button[data-t="fresh"]{margin-top:8px;background:transparent;border:1px solid rgba(200,215,220,.35);color:inherit;padding:10px;border-radius:10px;width:100%}'; document.head.appendChild(st); }
// 前の版の続きで開いたときだけ、最初にタイトルを出す（ふだん続きから開くときはタイトルを出さずにそのまま再開する）
{ let shown = false; setInterval(() => { if (shown || !verOld()) return; shown = true; titleOpen(); }, 500); }
