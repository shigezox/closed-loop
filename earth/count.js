// ===== 遊ばれ方を数える（GoatCounter・2026-12-14）=====
// GitHub Pages（*.github.io）で開いたときだけ。Claude の中で遊ぶ版や手元のファイルでは何も送らない。
// 送るのは「来た」と節目（据え付け完了・1日・1か月・1年・クリア・ゲームオーバー）と「遊んでいる10分ごと」だけ。名前・セーブの中身・Cookie は送らない。
// やめるときは、このファイルを build_earth.py から外す。
const GC_ON = /\.github\.io$/.test(location.hostname);
if (GC_ON) { const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = 'https://closedloop.goatcounter.com/count'; document.head.appendChild(s); }
function gcEvent(name, title) { if (!GC_ON) return; try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: title, event: true }); } catch (e) { } }
// 節目：1回のプレイ（S.runId）につき1回だけ。セーブに印を残す
setInterval(() => { if (!GC_ON || typeof S !== 'object' || !S || !isMain(S)) return; const first = !S.gcSent, g = S.gcSent || (S.gcSent = {}), d = S.t / 24;
  const hit = (k, title, ok) => { if (ok && !g[k]) { g[k] = 1; if (!first) gcEvent(k, title); } }; // 2026-12-15 数え始める前から続いているセーブは、もう過ぎた節目を送らずに「済み」にする（前は開いた瞬間に1年・1か月をまとめて送っていた）
  hit('setup-done', '据え付け完了', S.setup && S.setup.done); hit('day-1', '1日たった', S.setup && S.setup.done && d >= 1);
  hit('month-1', '1か月たった', d >= 30); hit('year-1', '1年たった', d >= 365); hit('clear', 'クリア', !!S.cleared); hit('over', 'ゲームオーバー', !!S.over); }, 5000);
// 遊んでいる時間：画面が見えているあいだ1分ずつ数え、10分ごとに1回送る
{ let min = 0; setInterval(() => { if (!GC_ON || document.hidden) return; if (++min % 10 === 0) gcEvent('play-10min', '遊んだ10分'); }, 60000); }
