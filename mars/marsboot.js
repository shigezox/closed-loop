// ===== 起動時の失敗を画面に出す（真っ暗・白いままにしない）。文面をそのまま作者へ送れば原因が分かる
(function () { var shown = 0; function show(msg) { if (shown++ > 2) return; try {
  var d = document.getElementById('bootErr'); if (!d) { d = document.createElement('div'); d.id = 'bootErr';
    d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#2a1212;color:#ffd9d2;border:1px solid #ef6b5a;border-radius:8px;padding:10px 12px;font:12px/1.5 ui-monospace,Menlo,monospace;white-space:pre-wrap;max-height:40vh;overflow:auto';
    d.innerHTML = '<b>うまく起動できませんでした / Failed to start</b><div class="m"></div><button style="margin-top:8px;padding:6px 10px;border-radius:6px;border:0;background:#ef6b5a;color:#fff;font-weight:700">セーブを消してやり直す / Reset save</button>';
    d.querySelector('button').onclick = function () { try { localStorage.removeItem('closed-loop-mars-v1'); } catch (e) {} location.reload(); };
    (document.body || document.documentElement).appendChild(d); }
  d.querySelector('.m').textContent += '\n' + msg + '\n' + navigator.userAgent; } catch (e) {} }
  window.addEventListener('error', function (e) { show((e.message || 'error') + (e.lineno ? ' @' + e.lineno + ':' + e.colno : '')); });
  window.addEventListener('unhandledrejection', function (e) { show('promise: ' + (e.reason && e.reason.message || e.reason)); }); })();
