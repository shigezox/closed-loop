// ===== 効果音（WebAudioでその場で合成。音声ファイルは使わない） =====
const SFX = {
  ctx: null, on: true, master: null, noise: null, amb: null, nextBubble: 0, nextDrop: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.55 : 0; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // 環境音：ポンプの水音（ちょろちょろ）
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 600; bp.Q.value = 0.4;
    const g = this.ctx.createGain(); g.gain.value = 0;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = 3.3; lg.gain.value = 0.002; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(bp); bp.connect(g); g.connect(this.master); src.start();
    this.amb = g;
  },
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.55 : 0, this.ctx.currentTime, 0.05); },
  t() { return this.ctx.currentTime; },
  tone(freq, dur, { type = 'sine', vol = 0.2, slide = null, at = 0, attack = 0.005 } = {}) {
    if (!this.ctx || !this.on) return;
    const t0 = this.t() + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  hiss(dur, { freq = 1200, q = 1, vol = 0.15, at = 0, type = 'bandpass', wobble = 0, attack = 0 } = {}) {
    if (!this.ctx || !this.on) return;
    const t0 = this.t() + at, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; s.playbackRate.value = 1; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + (attack || Math.min(0.08, dur / 4)));
    if (wobble) for (let k = 0.1; k < dur; k += 0.12) g.gain.setValueAtTime(vol * (0.5 + Math.random() * 0.6), t0 + k);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  },
  // ---- 個別の音 ----
  click() { this.tone(1800, 0.03, { type: 'square', vol: 0.03 }); },
  plop(n) { // 餌がぽちゃぽちゃ水面に落ちる
    n = Math.max(1, Math.min(14, n));
    for (let i = 0; i < n; i++) { const at = Math.random() * (0.15 + n * 0.05); this.tone(700 + Math.random() * 500, 0.07, { slide: 220, vol: 0.12, at }); }
  },
  pour() { // 足し水：静かに注ぐ。低めのこもった水音に、とくとくと小さな泡の音が混じる（シャーという高い音は出さない）
    this.hiss(2.4, { freq: 420, q: 0.5, vol: 0.055, type: 'lowpass', attack: 0.5 });
    this.hiss(2.0, { freq: 1100, q: 0.7, vol: 0.02, at: 0.3, attack: 0.4 });
    for (let i = 0; i < 7; i++) { const at = 0.35 + i * 0.26 + Math.random() * 0.1; this.tone(260 + i * 22 + Math.random() * 40, 0.16, { slide: 520 + i * 30, vol: 0.035, at, attack: 0.02 }); } // 水位が上がるにつれ少し高く
  },
  pip() { this.tone(1500, 0.07, { type: 'triangle', vol: 0.12 }); this.tone(2000, 0.09, { type: 'triangle', vol: 0.1, at: 0.09 }); },
  pinch() { this.hiss(0.18, { freq: 3000, q: 2, vol: 0.06 }); this.tone(500, 0.08, { slide: 200, vol: 0.06, at: 0.1 }); },
  pick() { for (let i = 0; i < 3; i++) this.hiss(0.08, { freq: 4000, q: 3, vol: 0.05, at: i * 0.09 }); },
  coin() { this.tone(988, 0.09, { type: 'square', vol: 0.06 }); this.tone(1319, 0.35, { type: 'square', vol: 0.06, at: 0.08 }); },
  harvest() { this.hiss(0.12, { freq: 2200, q: 1.5, vol: 0.12 }); this.tone(160, 0.12, { slide: 90, vol: 0.15 }); setTimeout(() => this.coin(), 180); },
  buy() { this.tone(1200, 0.05, { type: 'square', vol: 0.05 }); this.tone(900, 0.05, { type: 'square', vol: 0.05, at: 0.06 }); this.tone(1500, 0.25, { type: 'triangle', vol: 0.07, at: 0.12 }); },
  plant() { this.hiss(0.15, { freq: 600, q: 0.8, vol: 0.1, type: 'lowpass' }); this.tone(300, 0.1, { slide: 180, vol: 0.08, at: 0.05 }); },
  warn() { this.tone(660, 0.18, { type: 'triangle', vol: 0.12 }); this.tone(440, 0.3, { type: 'triangle', vol: 0.12, at: 0.18 }); },
  death() { this.tone(240, 0.9, { type: 'sine', vol: 0.15, slide: 90 }); this.tone(180, 0.9, { type: 'triangle', vol: 0.05, slide: 70, at: 0.05 }); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i === 3 ? 0.5 : 0.14, { type: 'triangle', vol: 0.1, at: i * 0.11 })); },
  born() { [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, { vol: 0.08, at: i * 0.07 })); },
  drop(big) { // 水滴がぽちょんと落ちる音（短く音程が上がる）
    const f0 = big ? 500 + Math.random() * 300 : 1100 + Math.random() * 900;
    this.tone(f0, big ? 0.09 : 0.045, { slide: f0 * (big ? 2.6 : 1.9), vol: big ? 0.05 : 0.025, attack: 0.002 });
  },
  gulp() { // 魚が餌をパクッと食べる
    if (!this.ctx || !this.on || this.ctx.currentTime - (this.lastGulp || 0) < 0.07) return;
    this.lastGulp = this.ctx.currentTime;
    const f = 380 + Math.random() * 160;
    this.tone(f, 0.055, { slide: f * 0.4, vol: 0.09, attack: 0.002 });
    this.hiss(0.04, { freq: 900, q: 1, vol: 0.04, type: 'lowpass' });
  },
  peck() { // 底をつつく
    if (!this.ctx || !this.on || this.ctx.currentTime - (this.lastPeck || 0) < 0.12) return;
    this.lastPeck = this.ctx.currentTime;
    this.tone(260 + Math.random() * 80, 0.04, { slide: 150, vol: 0.05, attack: 0.002 });
  },
  door(open) { // ドア：取っ手のカチャ＋蝶番のきしみ＋閉まるときのトン
    if (open) { this.hiss(0.05, { freq: 2600, q: 3, vol: 0.08 }); this.tone(1800, 0.05, { type: 'square', vol: 0.03, at: 0.02 }); this.hiss(0.6, { freq: 700, q: 4, vol: 0.035, at: 0.1, wobble: 1 }); }
    else { this.hiss(0.5, { freq: 600, q: 4, vol: 0.03, wobble: 1 }); this.tone(140, 0.18, { type: 'triangle', vol: 0.14, slide: 70, at: 0.5 }); this.hiss(0.08, { freq: 500, q: 1, vol: 0.1, at: 0.5 }); }
  },
  step(k) { // 足音：フローリングを靴で歩く「コツ」。k で左右の違い
    this.tone(k ? 150 : 125, 0.09, { type: 'triangle', vol: 0.07, slide: 70 }); this.hiss(0.06, { freq: 1500, q: 1.2, vol: 0.05 });
  },
  knock() { // ガラスを指で叩く「コン」
    this.tone(210, 0.05, { type: 'square', vol: 0.07, slide: 140, attack: 0.002 }); this.hiss(0.05, { freq: 900, q: 1, vol: 0.05, type: 'lowpass' });
    this.tone(190, 0.05, { type: 'square', vol: 0.06, slide: 130, at: 0.13, attack: 0.002 });
  },
  bubble() { this.tone(260 + Math.random() * 260, 0.06, { slide: 900 + Math.random() * 600, vol: 0.035 }); },
  // 毎フレーム：環境音
  ambient(pump, air, speed) {
    if (!this.ctx || !this.amb) return;
    this.amb.gain.setTargetAtTime(this.on && pump ? 0.008 : 0, this.ctx.currentTime, 0.3);
    if (this.on && pump && this.ctx.currentTime > this.nextDrop) {
      if (Math.random() < 0.25) { const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) setTimeout(() => this.drop(false), i * (35 + Math.random() * 30)); } // ちょろろ
      else this.drop(Math.random() < 0.3); // ぽちょん
      this.nextDrop = this.ctx.currentTime + 0.12 + Math.random() * 0.45;
    }
    if (this.on && air && this.ctx.currentTime > this.nextBubble) { this.bubble(); this.nextBubble = this.ctx.currentTime + 0.08 + Math.random() * 0.35; }
  },
};
