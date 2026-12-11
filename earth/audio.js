// ===== 音の土台の手当て（2026-12-11）：スマホで音が消える =====
// iPhone は画面を消す・別のアプリへ行く・電話が来ると、音の回路を「止め」（suspended）や「割り込み」（interrupted）にする。
// 前は suspended のときしか起こし直していなかったので、割り込みのあとは音が戻らなかった。
// ・触ったとき（押す・離す・クリック・キー）と、画面に戻ってきたときに起こし直す
// ・起こしても動かない回路（閉じた・固まった）は作り直す
{
  const _init = SFX.init;
  SFX.init = function () {
    const c = this.ctx;
    if (c && (c.state === 'closed' || (this.stuckT && performance.now() - this.stuckT > 1500))) { // 作り直す
      try { if (c.state !== 'closed') c.close(); } catch (e) {}
      this.ctx = null; this.master = null; this.amb = null; this.stuckT = 0;
    }
    if (this.ctx) {
      if (this.ctx.state !== 'running') {
        if (!this.stuckT) this.stuckT = performance.now();
        try { const p = this.ctx.resume(); if (p && p.then) p.then(() => { if (this.ctx && this.ctx.state === 'running') this.stuckT = 0; }, () => {}); } catch (e) {}
      } else this.stuckT = 0;
      return;
    }
    _init.call(this);
    if (this.ctx) { this.ctx.onstatechange = () => { if (this.ctx && this.ctx.state === 'running') this.stuckT = 0; }; }
  };
  const wake = () => SFX.init();
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && SFX.ctx) SFX.init(); });
  window.addEventListener('pageshow', () => { if (SFX.ctx) SFX.init(); });
  window.addEventListener('focus', () => { if (SFX.ctx) SFX.init(); });
}
