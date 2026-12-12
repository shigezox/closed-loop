// ===== 音楽の手直し（2026-12-12）：「ずっと同じに聞こえる」 =====
// 1. 季節ごとに音色：鈴の代わりに 春＝笛（息まじり）・夏＝木琴（短く）・秋＝低い打鍵（ピアノ寄り）・冬＝ガラス（高く長く）。
//    和音（パッド）の波形も季節で変える（夏はやわらかい正弦波・秋は少しざらつく）。タイトル・まとめ・ゲームオーバーは今まで通り
// 2. 鳴らない時間：和音10回（約3分）鳴ったら、1〜2分は外の音（雨・虫・風）だけにする。戻ったときに新しく聞こえる
// 3. 時刻で速さと密度：朝は和音の替わりが早く鈴が多い／昼はゆったり／夕方は少しゆっくり／夜はまばら
// 4. 季節の変わり目に、その季節の短い旋律を1回だけ
{
  const M0 = MUS, _bell = M0.bell, _voice = M0.voice, _tick = M0.tick;
  const env = (g, t0, vol, at, dec) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + at); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dec); };
  const osc = (c, type, f, t0, t1, dst, det) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(dst); o.start(t0); o.stop(t1); return o; };
  const out = (m, g, echo) => { g.connect(m.dry); g.connect(m.wet); if (echo) g.connect(m.echo); };
  M0.LEAD = {
    spring(m, n, t0, vol) { // 笛：やわらかい立ち上がり、ゆれ（ビブラート）、息の音
      const c = m.ctx, f = m.hz(n), g = c.createGain(); env(g, t0, vol * 0.9, 0.12, 1.9);
      const o = osc(c, 'sine', f, t0, t0 + 2.2, g), lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5; lg.gain.value = f * 0.006; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0 + 0.3); lfo.stop(t0 + 2.2);
      const s = c.createBufferSource(); s.buffer = SFX.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2; const ng = c.createGain(); env(ng, t0, vol * 0.25, 0.05, 0.5); s.connect(bp); bp.connect(ng); ng.connect(g); s.start(t0); s.stop(t0 + 0.7);
      out(m, g, true);
    },
    summer(m, n, t0, vol) { // 木琴：短く乾いた音（基音＋4倍の倍音がすぐ消える）
      const c = m.ctx, f = m.hz(n), g = c.createGain(); env(g, t0, vol * 1.1, 0.004, 0.55); osc(c, 'sine', f, t0, t0 + 0.7, g);
      const g2 = c.createGain(); env(g2, t0, vol * 0.5, 0.002, 0.12); osc(c, 'sine', f * 3.93, t0, t0 + 0.2, g2); g2.connect(g);
      out(m, g, true);
    },
    autumn(m, n, t0, vol) { // 低い打鍵：1オクターブ下、三角波＋2倍音、ゆっくり消える
      const c = m.ctx, f = m.hz(n - 12), g = c.createGain(); env(g, t0, vol * 1.2, 0.006, 2.6); osc(c, 'triangle', f, t0, t0 + 2.8, g);
      const g2 = c.createGain(); env(g2, t0, vol * 0.35, 0.004, 0.9); osc(c, 'sine', f * 2.01, t0, t0 + 1, g2); g2.connect(g);
      out(m, g, false);
    },
    winter(m, n, t0, vol) { // ガラス：1オクターブ上、澄んだ正弦波に金属っぽい倍音、長く残る
      const c = m.ctx, f = m.hz(n + 12), g = c.createGain(); env(g, t0, vol * 0.7, 0.008, 4.8); osc(c, 'sine', f, t0, t0 + 5, g);
      for (const [k, v, d] of [[2.76, 0.3, 1.4], [5.4, 0.12, 0.6]]) { const g2 = c.createGain(); env(g2, t0, vol * v, 0.004, d); osc(c, 'sine', f * k, t0, t0 + d + 0.1, g2); g2.connect(g); }
      out(m, g, true);
    },
  };
  M0.bell = function (n, t0, vol) { const se = !this.sc && this.M && this.M.season; if (se && this.LEAD[se]) return this.LEAD[se](this, n, t0, vol); return _bell.call(this, n, t0, vol); };
  M0.voice = function (n, t0, dur, vol, at) { // 和音の波形を季節で
    const se = !this.sc && this.M && this.M.season;
    if (!se || se === 'spring' || se === 'winter') return _voice.call(this, n, t0, dur, vol, at);
    const c = this.ctx, f = this.hz(n), g = c.createGain(), v = se === 'autumn' ? vol * 0.55 : vol * 1.15;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + at); g.gain.setValueAtTime(v, t0 + dur - 5); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    for (const det of [-5, 6]) osc(c, se === 'autumn' ? 'sawtooth' : 'sine', f, t0, t0 + dur + 0.1, g, det + (Math.random() - 0.5) * 4);
    g.connect(this.dry); g.connect(this.wet);
  };
  // 4. 季節ごとの短い旋律（音階の何番目か）
  M0.SEASON_MOTIF = { spring: [0, 2, 4, 3, 5, 4], summer: [4, 5, 4, 2, 4, 6], autumn: [5, 4, 2, 3, 1, 0], winter: [7, 5, 4, 2, 4, 3] };
  M0.tick = function (spd) {
    if (!SFX.ctx || !S || SFX.ctx.state !== 'running' || !this.ctx || this.ctx !== SFX.ctx) return _tick.call(this, spd);
    const now = this.ctx.currentTime, inGame = !this.scene(), on = this.on;
    // 2. 鳴らない時間
    if (inGame && on) {
      if (this.restTo && now < this.restTo) { this.on = false; try { _tick.call(this, spd); } finally { this.on = on; } return; }
      if (this.restTo && now >= this.restTo) { this.restTo = 0; this.restCi = this.ci; this.nextChord = Math.min(this.nextChord, now + 0.5); }
      if (this.ci - (this.restCi ?? this.ci) >= 10 && now >= this.nextChord - 0.6) { this.restTo = now + 60 + Math.random() * 60; this.restCi = this.ci; this.on = false; try { _tick.call(this, spd); } finally { this.on = on; } return; }
      if (this.restCi == null) this.restCi = this.ci;
    }
    const ci0 = this.ci, nb0 = this.nextBell, se0 = this.M && this.M.season;
    _tick.call(this, spd);
    if (!inGame || !this.M) return;
    const M = this.M;
    // 3. 時刻で速さと密度（和音の替わりの間隔と、鈴の間隔）
    if (this.ci !== ci0) { const gap = M.dark ? 22 : M.night ? 26 : M.dawn ? 13 : M.dusk ? 21 : 17; this.nextChord = this.nextChord - 18 + gap; }
    if (this.nextBell !== nb0) { const k = M.night ? 1.5 : M.dawn ? 0.65 : M.dusk ? 1.1 : 1; this.nextBell = now + (this.nextBell - now) * k; }
    // 4. 季節が変わったら、その季節の旋律を1回
    if (se0 && M.season !== se0 && this.on && !this.restTo) {
      const K = this.KEYS[M.season], m = this.SEASON_MOTIF[M.season] || [0, 2, 4]; const t0 = now + 1;
      m.forEach((ix, j) => this.bell(K.sc[Math.min(K.sc.length - 1, ix)], t0 + j * 0.5 + (j === m.length - 1 ? 0.25 : 0), j === m.length - 1 ? 0.055 : 0.045));
      this.motifT = t0 + m.length * 0.5;
    }
  };
}
