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

// ===== 記録と設定を分ける（2026-12-09）=====
// 下の枠：「記録」（帳簿・出来事・豆知識・まとめ）と「設定」（効果音・別の端末へ・やり直す）の2つだけ。目標と「悪い出来事で時計を止める」は無くした（止まるのはロボが聞くとき）
// 戻るは左上の ‹ に統一（まとめも）
let REC_DIRECT = false; // 設定を下から直接開いたとき（‹ は出さない）
{ const _rp = recPane; recPane = function () {
  autoPause = true;
  if (!recView) return `<div class="rec">
    <button data-a="recview" data-id="fin"><b>帳簿</b><span>${yen(S.money)}</span></button>
    <button data-a="recview" data-id="log"><b>出来事</b><span>${S.log[0] ? S.log[0].msg.slice(0, 22) : ''}</span></button>
    <button data-a="recview" data-id="tips"><b>豆知識</b><span>用語と仕組み ${TIPS.length}項目</span></button>
    <button data-a="result" data-from="rec"><b>まとめ（リザルト）</b><span>${(() => { const e = elapsedYMD(S); return `${e.y}年${e.m}ヶ月目・${GOAL_YEARS}年でひと区切り`; })()}</span></button>
  </div>`;
  if (recView === 'set') return `<div class="set"><label>効果音</label><button class="btn" data-a="snd">${SFX.on ? 'オン' : 'オフ'}</button></div>
    <div class="set"><label>音楽</label><button class="btn" data-a="mus">${typeof MUS === 'object' && MUS.on ? 'オン' : 'オフ'}</button></div>
    <div class="set" style="display:block"><label>別の端末へ</label><p class="fine">「コードをコピー」で今のデータを文字にします。別の端末でこのページを開き、下の欄に貼って「読み込む」を押すと続きから遊べます。</p>
    <div class="row2"><button class="btn" data-a="xcopy">コードをコピー</button><button class="btn" data-a="xload">読み込む</button></div>
    <textarea id="xcode" rows="3" placeholder="ここに引き継ぎコードを貼る" aria-label="引き継ぎコード" style="width:100%;margin-top:6px"></textarea></div>
    ${confirmKey === 'reset' ? `<div class="set confirm"><label>本当に最初からやり直しますか？今のデータは消えます。</label><button class="btn" data-a="reset">やり直す</button><button class="btn" data-a="cancel">やめる</button></div>` : `<div class="set"><label>最初からやり直す</label><button class="btn" data-a="reset">やり直す…</button></div>`}`;
  return _rp();
}; }
{ const _ra = renderAll; renderAll = function (f) { const r = _ra.apply(this, arguments); try { if (curSheet === 'rec') { if (recView === 'set') { $('recTitle').textContent = '設定'; $('recSub').textContent = ''; } else if (!recView) { REC_DIRECT = false; $('recSub').textContent = ''; } $('recBack').hidden = !recView || (recView === 'set' && REC_DIRECT); } } catch (e) {} return r; }; }
// 下の枠のボタン
setInterval(() => { const m = document.getElementById('cd-more'); if (!m || m.dataset.v2) return; m.dataset.v2 = 1;
  m.innerHTML = '<button data-cd="rec">記録</button><button data-cd="set">設定</button>'; }, 300);
document.addEventListener('click', e => { const b = e.target.closest('button[data-cd="set"]'); if (!b) return; e.stopPropagation(); recView = 'set'; REC_DIRECT = true; confirmKey = null; if (curSheet === 'rec') closeSheets(); else { openSheet('rec'); renderAll(true); } }, true);
// まとめ：左上の ‹ で戻る（記録から開いたら記録へ）
document.addEventListener('click', e => { const b = e.target.closest('button[data-a="result"][data-from="rec"]'); if (b) RESULT.fromRec = true; }, true);
{ const _rh = resultHtml; resultHtml = function (final) { let h = _rh(final);
  h = h.replace('<div class="in">', `<div class="in"><button class="rback" data-r="back" aria-label="戻る">‹</button>`);
  if (!final) h = h.replace(/<button data-r="close"[^>]*>戻る<\/button>/, '');
  return h; }; }
document.addEventListener('click', e => { const b = e.target.closest('#result button[data-r="back"]'); if (!b) return; e.stopPropagation(); resultClose(); if (RESULT.fromRec) { RESULT.fromRec = false; recView = ''; openSheet('rec'); renderAll(true); } }, true);
{ const st = document.createElement('style'); st.textContent = '#result .rback{position:sticky;top:8px;align-self:flex-start;margin:0 0 -6px;width:32px;height:32px;border:1px solid var(--gl-line,#333);border-radius:8px;background:rgba(20,24,28,.9);color:inherit;font-size:20px;line-height:1;cursor:pointer;z-index:2}'; document.head.appendChild(st); }
