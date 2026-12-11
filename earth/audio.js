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

// ===== 音楽と外の音（2026-12-11）：アンビエント。音声ファイルは使わず、その場で合成する =====
// 音楽：ゆっくり重なる和音（パッド）＋ときどき鳴る鈴のような単音。残響つき。
//   季節で調と色が変わる（春は明るい長調、夏はさらに明るく、秋は少し影、冬は短調で音数が少ない）
//   時刻で音域と明るさが変わる（夜は低く暗く、まばら。朝は高い鈴が増える）。停電・台風のときは和音だけで暗く
//   早送りでは鈴の音数が少し増える（テンポは変えない）
// 外の音：雨・風（台風は強く）・夏の昼のセミ・秋の夜の虫・春夏の明け方の鳥
const MUS = {
  on: true, VOL: 1.8, ctx: null, bus: null, wet: null, lp: null, nextChord: 0, ci: 0, nextBell: 0, voices: [],
  // 季節ごとの和音進行（MIDIの音番号）と、鈴に使う音階
  KEYS: {
    spring: { ch: [[50, 57, 64, 66, 69], [43, 50, 59, 62, 66], [47, 54, 61, 62, 66], [45, 52, 59, 61, 64]], sc: [62, 64, 66, 69, 71, 74, 76, 78, 81] },
    summer: { ch: [[52, 59, 66, 68, 71], [45, 52, 59, 63, 68], [49, 56, 63, 64, 68], [47, 54, 61, 63, 66]], sc: [64, 66, 68, 70, 71, 75, 76, 78, 80, 83] },
    autumn: { ch: [[45, 52, 59, 60, 64], [50, 57, 62, 66, 69], [41, 48, 57, 60, 64], [43, 50, 57, 59, 62]], sc: [57, 59, 60, 62, 64, 66, 69, 71, 72, 76] },
    winter: { ch: [[48, 55, 62, 63, 67], [44, 51, 60, 63, 67], [39, 46, 55, 58, 62], [46, 53, 58, 62, 65]], sc: [60, 62, 63, 67, 70, 72, 74, 75, 79] },
  },
  hz(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  build() {
    const c = SFX.ctx; this.ctx = c; this.voices = [];
    this.bus = c.createGain(); this.bus.gain.value = this.on ? MUS.VOL : 0; this.bus.connect(SFX.master);
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 1800; this.lp.Q.value = 0.3; this.lp.connect(this.bus);
    // 残響：減衰するノイズを畳み込む（2.8秒）
    const len = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = c.createConvolver(); cv.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = 0.55; this.wet.connect(cv); cv.connect(this.lp);
    this.dry = c.createGain(); this.dry.gain.value = 0.45; this.dry.connect(this.lp);
    // 鈴のこだま（付点8分くらいの遅れ）
    const dl = c.createDelay(2), fb = c.createGain(), dlf = c.createBiquadFilter(); dl.delayTime.value = 0.62; fb.gain.value = 0.32; dlf.type = 'lowpass'; dlf.frequency.value = 2400;
    dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(this.wet); this.echo = dl;
    // 外の音の土台
    const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = SFX.noise; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(SFX.master); s.start(0, Math.random() * 1.5); return { g, fl }; };
    this.rain = mk('bandpass', 2400, 0.5); this.rain2 = mk('lowpass', 500, 0.3); this.wind = mk('lowpass', 380, 0.8);
    this.cic = mk('bandpass', 5200, 9); { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = 34; og.gain.value = 0; o.connect(og); og.connect(this.cic.g.gain); o.start(); this.cicMod = og; }
    this.nextChord = 0; this.nextBell = c.currentTime + 2; this.nextBug = 0; this.nextBird = 0; this.nextGust = 0;
  },
  mood() { // いまの季節・時刻・天気
    const D = dateOf(S), h = hourOf(S), T = typeof outdoorT === 'function' ? outdoorT(S) : 20, w = S.weather || 'sunny';
    const tropic = S.climate === 'tropic';
    const season = tropic ? (D.m >= 5 && D.m <= 10 ? 'summer' : 'spring') : D.m >= 3 && D.m <= 5 ? 'spring' : D.m >= 6 && D.m <= 8 ? 'summer' : D.m >= 9 && D.m <= 11 ? 'autumn' : 'winter';
    const night = h < 5 || h >= 19, dawn = h >= 5 && h < 8, dusk = h >= 16 && h < 19;
    return { D, h, T, w, season, night, dawn, dusk, dark: !!S.outage || w === 'typhoon' };
  },
  voice(n, t0, dur, vol, at) { // パッドの1音：わずかにずらした2本の三角波。ゆっくり立ち上がり、ゆっくり消える
    const c = this.ctx, g = c.createGain(), f = this.hz(n); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + at); g.gain.setValueAtTime(vol, t0 + dur - 5); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    for (const det of [-6, 7]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det + (Math.random() - 0.5) * 4; o.connect(g); o.start(t0); o.stop(t0 + dur + 0.1); }
    g.connect(this.dry); g.connect(this.wet);
  },
  bell(n, t0, vol) { // 鈴：澄んだ正弦波に、少し金属っぽい倍音
    const c = this.ctx, f = this.hz(n), g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
    const o = c.createOscillator(); o.frequency.value = f; o.connect(g);
    const g2 = c.createGain(); g2.gain.setValueAtTime(vol * 0.25, t0); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7); const o2 = c.createOscillator(); o2.frequency.value = f * 2.76; o2.connect(g2); g2.connect(g);
    o.start(t0); o2.start(t0); o.stop(t0 + 3.3); o2.stop(t0 + 0.8); g.connect(this.dry); g.connect(this.wet); g.connect(this.echo);
  },
  tick(spd) {
    if (!SFX.ctx || !S || SFX.ctx.state !== 'running') return;
    if (this.ctx !== SFX.ctx) this.build();
    const c = this.ctx, now = c.currentTime, M = this.mood(), K = this.KEYS[M.season];
    // 明るさ：夜は低く絞る、昼は開く、停電・台風はさらに暗く
    const cut = M.dark ? 700 : M.night ? 900 : M.dawn ? 2600 : M.dusk ? 1500 : 2200;
    this.lp.frequency.setTargetAtTime(cut, now, 4);
    if (this.on && now >= this.nextChord - 0.5) { // 和音：18秒ごとに次へ（前の和音と重なって移る）
      const ch = K.ch[this.ci++ % K.ch.length], t0 = Math.max(now, this.nextChord), dur = 26, low = M.night ? -12 : 0;
      ch.forEach((n, k) => { if (M.season === 'winter' && k === 3 && Math.random() < 0.5) return; this.voice(n + (k < 2 ? low : 0), t0, dur, (k === 0 ? 0.022 : 0.014) * (M.night ? 0.8 : 1), 5 + k * 0.6); });
      this.chord = ch; this.nextChord = t0 + 18;
    }
    if (this.on && !M.dark && now >= this.nextBell) { // 鈴：まばらに。朝は多め・夜と冬は少なめ・早送りで少し増える
      const sc = K.sc, n = sc[Math.floor(Math.random() * sc.length)] + (M.night ? -12 : 0) + (M.dawn && Math.random() < 0.4 ? 12 : 0);
      this.bell(n, now + 0.05, M.night ? 0.03 : 0.04);
      if (Math.random() < 0.3) this.bell(sc[Math.floor(Math.random() * sc.length)] + (M.night ? -12 : 0), now + 0.05 + 0.31 * (1 + Math.floor(Math.random() * 3)), 0.025);
      const base = M.dawn ? 3.5 : M.night ? 9 : M.season === 'winter' ? 8 : 5.5, fast = spd > 0.2 ? 0.6 : spd > 0.05 ? 0.8 : 1;
      this.nextBell = now + base * fast * (0.6 + Math.random() * 0.9);
    }
    // ---- 外の音 ----
    const so = SFX.on, rain = so ? (M.w === 'typhoon' ? 0.05 : M.w === 'rain' ? 0.028 : 0) : 0;
    this.rain.g.gain.setTargetAtTime(rain, now, 2); this.rain2.g.gain.setTargetAtTime(rain * 0.9, now, 2);
    if (now > this.nextGust) { const base = M.w === 'typhoon' ? 0.07 : M.w === 'rain' ? 0.012 : M.w === 'cloudy' ? 0.008 : 0.004; this.wind.g.gain.setTargetAtTime(so ? base * (0.3 + Math.random() * 1.2) : 0, now, M.w === 'typhoon' ? 0.8 : 2.5); this.wind.fl.frequency.setTargetAtTime(250 + Math.random() * (M.w === 'typhoon' ? 700 : 250), now, 1.5); this.nextGust = now + 1.5 + Math.random() * 3; }
    const cicada = so && M.T >= 24 && M.h >= 8 && M.h < 17 && (M.w === 'sunny' || M.w === 'cloudy') && (M.season === 'summer');
    const cv = cicada ? 0.006 * (0.5 + 0.5 * Math.sin(now * 0.35) * Math.sin(now * 0.13 + 1)) + 0.002 : 0;
    this.cic.g.gain.setTargetAtTime(cv * 0.5, now, 1.2); this.cicMod.gain.setTargetAtTime(cv * 0.5, now, 1.2);
    const bugs = so && M.night && M.T >= 13 && M.T <= 28 && M.w !== 'rain' && M.w !== 'typhoon' && (M.season === 'autumn' || (M.season === 'summer' && M.D.m >= 8));
    if (bugs && now > this.nextBug) { // 秋の夜の虫：リ、リ、リ
      const f = 4100 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) SFX.tone(f, 0.05, { vol: 0.012, at: i * 0.11, attack: 0.008 });
      this.nextBug = now + 0.5 + Math.random() * 1.6;
    }
    const birds = so && M.dawn && M.w !== 'rain' && M.w !== 'typhoon' && (M.season === 'spring' || M.season === 'summer');
    if (birds && now > this.nextBird) { // 明け方の小鳥：ピチュ
      const f = 2600 + Math.random() * 1400; SFX.tone(f, 0.08, { slide: f * 1.5, vol: 0.02 }); SFX.tone(f * 1.2, 0.1, { slide: f * 0.9, vol: 0.016, at: 0.11 });
      this.nextBird = now + 2 + Math.random() * 6;
    }
  },
  setOn(v) { this.on = v; if (this.bus) this.bus.gain.setTargetAtTime(v ? MUS.VOL : 0, this.ctx.currentTime, 0.4); try { localStorage.setItem('aqp-music', v ? '1' : '0'); } catch (e) {} },
};
try { if (localStorage.getItem('aqp-music') === '0') MUS.on = false; } catch (e) {}
{ const _amb = SFX.ambient; SFX.ambient = function (pump, air, spd) { _amb.call(this, pump, air, spd); try { MUS.tick(spd || 0); } catch (e) {} }; }
if (typeof EXTRA_A !== 'object') var EXTRA_A = {};
EXTRA_A.mus = () => { SFX.init(); MUS.setOn(!MUS.on); };
