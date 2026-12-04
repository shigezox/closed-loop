// ===== 後付けの手直し（火星版で直したものの持ち込みなど） =====
// 場面メニュー：右上の × と Esc で閉じる。閉じたら、次に自分で画面を押すまで開き直さない。画面からはみ出さない
{ const _sm = sceneMenu; sceneMenu = function (title, items, q) {
    const m = $('smenu'); if (MENU.hard && performance.now() - MENU.hard < 3000) return;
    const r = _sm(title, items, q); if (m && !m.hidden) m.style.display = '';
    const h = m && m.querySelector('.smh');
    if (h && !h.querySelector('.smx')) { const x = document.createElement('button'); x.className = 'smx'; x.type = 'button'; x.setAttribute('aria-label', '閉じる'); x.textContent = '×';
      x.style.cssText = 'float:right;margin:-4px -4px 0 8px;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:inherit;font-size:20px;line-height:1;cursor:pointer;opacity:.75';
      x.onclick = e => { e.stopPropagation(); hardCloseMenu(); }; h.prepend(x); }
    smenuClamp(); requestAnimationFrame(smenuClamp); return r; }; }
{ const _cm = closeMenu; closeMenu = function () { _cm(); try { clearTimeout(LP.timer); } catch (e) {} const m = $('smenu'); if (m) m.style.display = 'none'; }; }
function hardCloseMenu() { closeMenu(); MENU.hard = performance.now(); }
document.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('.smx'))) MENU.hard = 0; }, { capture: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = $('smenu'); if (m && !m.hidden) hardCloseMenu(); } });
function smenuClamp() { const m = $('smenu'); if (!m || m.hidden || m.style.display === 'none') return; const vw = innerWidth, vh = innerHeight;
  m.style.maxHeight = (vh - 16) + 'px'; m.style.overflowY = 'auto'; m.style.maxWidth = (vw - 16) + 'px';
  const r = m.getBoundingClientRect(); let x = r.left, y = r.top;
  if (r.right > vw - 8) x = vw - 8 - r.width; if (x < 8) x = 8; if (r.bottom > vh - 8) y = vh - 8 - r.height; if (y < 8) y = 8;
  if (x !== r.left) m.style.left = x + 'px'; if (y !== r.top) m.style.top = y + 'px'; }
addEventListener('resize', smenuClamp);
setInterval(smenuClamp, 250);
