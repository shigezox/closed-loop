// ===== スマホ向け：壁の計器・カメラをタップすると、手前に大きく描き直して見せる（ぼやけないよう同じ描画を拡大して再実行）=====
function withCtx(target, fn) { // 画面の ctx への描画を、一時的に別のキャンバスへ流す
  const proto = CanvasRenderingContext2D.prototype, keys = [];
  for (const k of Object.getOwnPropertyNames(proto)) { if (k === 'constructor' || k === 'canvas') continue; const d = Object.getOwnPropertyDescriptor(proto, k);
    if (typeof d.value === 'function') Object.defineProperty(ctx, k, { configurable: true, value: (...a) => target[k](...a) });
    else if (d.get) Object.defineProperty(ctx, k, { configurable: true, get: () => target[k], set: v => { target[k] = v; } });
    else continue; keys.push(k); }
  try { fn(); } finally { for (const k of keys) delete ctx[k]; }
}
var ZOOMS = {
  water: { r: () => ({ x: BOARD.water.x - 6, y: BOARD.water.y - 6, w: BOARD.water.w + 12, h: BOARD.water.h + 12 }), draw: t => drawWaterBoard(t, hourOf(S) + (speed ? acc : 0)), more: { a: 'zoomtank', label: () => L('タンクの詳しい一覧', 'Tank details') } },
  eclss: { r: () => ({ x: BOARD.eclss.x - 6, y: BOARD.eclss.y - 6, w: BOARD.eclss.w + 12, h: BOARD.eclss.h + 26 }), draw: () => drawEclssBoard(), more: { a: 'zoomfin', label: () => L('備蓄と食卓', 'Rations & galley') } },
  cam: { r: () => ({ x: TCAM.x - 6, y: TCAM.y - 6, w: TCAM.w + 12, h: TCAM.h + 22 }), draw: t => drawTankCam(t) },
  ext: { r: () => ({ x: 30, y: 26, w: 320, h: 196 }), draw: t => drawWindow(t, hourOf(S) + (speed ? acc : 0), 0), more: { a: 'zoomeva', label: () => L('船外活動で砂を払う', 'EVA: clear the dust') } },
};
var ZOOM = { key: null, raf: 0 };
function zoomEnsure() { let el = document.getElementById('zoomov'); if (el) return el;
  const st = document.createElement('style'); st.textContent = `#zoomov{position:fixed;inset:0;z-index:35;background:rgba(4,6,8,.82);backdrop-filter:blur(6px);display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:12px;box-sizing:border-box}
#zoomov canvas{max-width:100%;max-height:calc(100% - 64px);border-radius:6px;box-shadow:0 10px 40px rgba(0,0,0,.6);touch-action:pinch-zoom}
#zoomov .zb{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#zoomov button{background:#2c3034;color:#e6e8ea;border:1px solid #44494e;border-radius:8px;padding:10px 16px;font-size:15px;font-weight:600;cursor:pointer}#zoomov button.p{background:#2f6fb0;border-color:#2f6fb0}`;
  document.head.appendChild(st); el = document.createElement('div'); el.id = 'zoomov'; el.innerHTML = '<canvas></canvas><div class="zb"></div>'; document.body.appendChild(el);
  el.addEventListener('click', e => { const b = e.target.closest('button[data-z]'); if (b) { const z = b.dataset.z; zoomClose(); if (z === 'zoomtank') openSheet('tank'); else if (z === 'zoomfin') { recView = 'fin'; openSheet('rec'); } else if (z === 'zoomeva') act(() => cleanDust(S), L('船外活動で砂を払いました', 'EVA done: dust cleared')); return; } if (e.target.tagName !== 'CANVAS' || true) zoomClose(); });
  return el; }
function zoomOpen(key) { const Z = ZOOMS[key]; if (!Z) return; ZOOM.key = key; const el = zoomEnsure(); el.style.display = 'flex';
  el.querySelector('.zb').innerHTML = (Z.more ? `<button class="p" data-z="${Z.more.a}">${Z.more.label()}</button>` : '') + `<button data-z="close">${L('閉じる', 'Close')}</button>`;
  const loop = () => { if (ZOOM.key !== key) return; zoomRender(); ZOOM.raf = requestAnimationFrame(loop); }; cancelAnimationFrame(ZOOM.raf); loop(); }
function zoomClose() { ZOOM.key = null; cancelAnimationFrame(ZOOM.raf); const el = document.getElementById('zoomov'); if (el) el.style.display = 'none'; }
function zoomRender() { const Z = ZOOMS[ZOOM.key]; if (!Z || !S) return; const el = document.getElementById('zoomov'), c = el.querySelector('canvas'), R = Z.r();
  const vw = innerWidth - 24, vh = innerHeight - 88, sc = Math.min(vw / R.w, vh / R.h), dpr = Math.min(2, devicePixelRatio || 1);
  const cw = Math.round(R.w * sc), ch = Math.round(R.h * sc); if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; }
  const z = c.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.fillStyle = '#0b0d0f'; z.fillRect(0, 0, c.width, c.height); z.setTransform(sc * dpr, 0, 0, sc * dpr, -R.x * sc * dpr, -R.y * sc * dpr);
  const nb = BADGES.length; withCtx(z, () => { try { Z.draw(performance.now() / 1000); } catch (e) { console.warn(e); } }); BADGES.length = nb; }
// タップの割り当て：水質・ECLSS・タンクカメラ・外部カメラ → 拡大（外部カメラの清掃は拡大画面のボタンから）
{ const _tap = sceneTap; sceneTap = function (q) { const inR = r => q.x >= r.x && q.x <= r.x + r.w && q.y >= r.y && q.y <= r.y + r.h;
  if (BADGES.some(b => Math.hypot(q.x - b.x, q.y - b.y) < 13)) return _tap(q);
  for (const k of ['water', 'eclss', 'cam', 'ext']) if (inR(ZOOMS[k].r())) return zoomOpen(k);
  return _tap(q); }; }
addEventListener('keydown', e => { if (e.key === 'Escape') zoomClose(); });
