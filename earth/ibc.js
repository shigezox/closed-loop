// ===== 本編の魚タンク — IBCの断面をドット絵で描き起こす（2026-12-08） =====
// 192×108 の小さな画布。手前の壁を切り取った断面：鉄の籠・白いタンク・水・魚・エアストーンの泡・底のフンを吸い上げる管・ヒーター
// 2台のときは2台を並べる。魚・餌・フン・泡・ヒーターはすべて今の状態から毎コマ描く
const IBCV = { cv: null, g: null, off: null, og: null, W: 192, H: 108, last: 0 };
const IBC_PAL = { bg0: '#141b1f', bg1: '#1a2328', floor: '#2b2622', floor2: '#201c19',
  cage: ['#3f4b57', '#65727c', '#93a0a6'], hdpe: ['#9fadb3', '#c3cecf', '#dfe6e3'], pal: ['#1d2124', '#2c3236'],
  water: ['#163a44', '#1d4a57', '#245a66', '#2c6b78'], bub: ['#7fb8c0', '#cfe7ea'], poop: ['#3d2b1f', '#5c4330'],
  pipe: ['#4b545a', '#6f7a80', '#9aa5ab'], heat: ['#5a2a22', '#c9452e', '#ff7a3a', '#ffd08a'], pellet: '#a8743a', ink: '#e6e9ea' };
const IBC_FISH = {
  tilapia: { b: '#6f7c78', d: '#47524f', l: '#b9c2bd', s: '#5a6663', f: '#59625f', // 下はティラピア専用の描き分け（ibcTila）
    t0: '#38432f', t1: '#55604a', t2: '#727d62', t3: '#9aa287', t4: '#c3c4b0', t5: '#d5c9bd', bar: '#4a5540', op: '#232a1f', fin: '#6a7064', fin2: '#4f564a', edge: '#a3574a', iris: '#c19a3c' },
  trout: { b: '#7d8a76', d: '#4e5a49', l: '#e3e4da', s: '#d58a86', f: '#66705f', dots: 1 },
  catfish: { b: '#4a4036', d: '#30291f', l: '#9a8c76', s: '#3b332a', f: '#3b332a', barbel: 1 },
  goldfish: { b: '#e07a2c', d: '#a8501c', l: '#f6c08a', s: '#c8621f', f: '#e07a2c' },
};
function ibcFine() { let F = IBCV.f2; if (!F) { const c = document.createElement('canvas'); c.width = IBCV.W * 2; c.height = IBCV.H * 2; F = IBCV.f2 = { c, g: c.getContext('2d') }; } F.g.clearRect(0, 0, F.c.width, F.c.height); return F; }
function ibcHash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function ibcShown() { return CARDS.on && CARD_CAMS[CARDS.cam] && CARD_CAMS[CARDS.cam].id === 'ibc'; }
function ibcEnsure() {
  if (IBCV.cv) return; const vis = document.getElementById('cd-vis'); if (!vis) return;
  const c = document.createElement('canvas'); c.hidden = true; c.style.cssText = 'display:block;margin:0 auto;image-rendering:pixelated;image-rendering:crisp-edges;touch-action:pan-y';
  vis.insertBefore(c, vis.querySelector('.osd')); IBCV.cv = c; IBCV.g = c.getContext('2d');
  const o = document.createElement('canvas'); o.width = IBCV.W; o.height = IBCV.H; IBCV.off = o; IBCV.og = o.getContext('2d');
}
// 場面の並び：本編では魚タンクをこの絵に差し替え、練習の部屋の「魚タンク」「部屋」は隠す
{ const i = CARD_CAMS.findIndex(c => c.id === 'tank');
  CARD_CAMS.splice(i + 1, 0, { id: 'ibc', name: '魚タンク', px: true, hide: () => !isMain(S), r: () => ({ x: 0, y: 0, w: W, h: H }) });
  for (const id of ['tank', 'room']) { const c = CARD_CAMS.find(c => c.id === id); if (c) c.hide = () => isMain(S); } }
{ const _fit = fit; fit = function () {
  _fit(); if (!CARDS.on) return; ibcEnsure(); const c = IBCV.cv; if (!c) return;
  const on = ibcShown(); c.hidden = !on; if (!on) return; $('stage').style.display = 'none';
  const vis = document.getElementById('cd-vis'); document.getElementById('cd-visempty').hidden = true;
  const { vw, maxH } = cardsVis();
  let cw = vw, ch = Math.round(vw * IBCV.H / IBCV.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * IBCV.W / IBCV.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px';
}; }
// 魚1匹：横向きのドット。len＝体長(px)、dir＝1で右向き、mouth＝口を開ける
// o: { ph 体のうねりの位相, amp うねりの強さ(px), tilt 頭の上げ下げ(-1〜1), sq 向きを変える途中の縮み(0〜1) }
const IBC_PALE = new Map();
function ibcPale(P, a) { const q = Math.round(a * 10) / 10, key = P, m = IBC_PALE.get(key) || new Map(); IBC_PALE.set(key, m); if (m.has(q)) return m.get(q);
  const mix = c => { if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c; const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), gy = (v[0] + v[1] + v[2]) / 3 * 0.9 + 25; return '#' + v.map(x => Math.round(x + (gy - x) * q).toString(16).padStart(2, '0')).join(''); };
  const o = {}; for (const k in P) o[k] = mix(P[k]); m.set(q, o); return o; } // 弱った魚は色があせる
function ibcFish(R, x, y, len, dir, sp, t, k, mouth, o) {
  o = o || {}; if (sp === 'tilapia') return ibcTila(R, x, y, len, dir, t, k, mouth, o); const P0 = IBC_FISH[sp] || IBC_FISH.goldfish, sq = o.sq == null ? 1 : o.sq, P = o.pale > 0.05 ? ibcPale(P0, o.pale) : P0;
  const L0 = Math.max(4, Math.round(len * (0.35 + 0.65 * sq))), h = Math.max(3, Math.round(len * (sp === 'catfish' ? 0.24 : 0.34) * (1 - 0.38 * (o.thin || 0)))); // やせると体が薄くなる
  const tail = Math.max(2, Math.round(L0 * 0.22)), body = L0 - tail, ph = o.ph == null ? t * 9 + k : o.ph, amp = o.amp == null ? 0.6 : o.amp, tilt = o.tilt || 0, ymin = o.ymin == null ? -1e9 : o.ymin, ymax = o.ymax == null ? 1e9 : o.ymax;
  // 体の中心線：尾へ行くほど大きくうねる（頭はほとんど動かない）＋頭の上げ下げで全体を傾ける
  const yo = i => { const u = i / L0; return Math.round(amp * Math.pow(u, 1.6) * Math.sin(ph - u * 5.5) + tilt * (i - L0 * 0.35) * 0.45); };
  const hAt = i => { const u = Math.min(1, i / Math.max(1, body)); return Math.max(1, Math.round(h / 2 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.95)))); }, cyAt = i => Math.min(ymax - Math.round(h / 2) - 1, Math.max(ymin + Math.round(h / 2) + 2, y + yo(i))); // 背びれの先まで水の中、腹は底より上 // 背びれまで水の中
  const px = (i, yy, w, hh, col) => { const xx = dir > 0 ? x - i - w : x + i; R(xx, yy, w, hh, col); }; // i＝鼻先からの距離
  for (let i = 0; i < body; i++) {
    const u = i / body, half = Math.max(1, Math.round(h / 2 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.95)))), cy = Math.min(ymax - half, Math.max(ymin + half, cyAt(i))); // 水面より上には出さない // 鼻先は細く、真ん中が太い
    px(i, cy - half, 1, half, P.b); px(i, cy, 1, half, P.l); px(i, cy - half, 1, 1, P.d);
    if (h >= 7 && half >= 3) px(i, cy - 1, 1, 1, P.s); // 側線
    else if (P.s && h >= 4 && i > 1 && i < body - 1) px(i, cy - (sp === 'trout' ? 0 : half + 1), 1, 1, sp === 'trout' ? P.s : P.b);
    if (h >= 6 && half >= 3) px(i, cy + half - 1, 1, 1, P.d); // 腹の影
    if (h >= 14 && i > 2) for (let j = 2; j < half - 1; j += 2) if ((i + j + (j >> 1)) % 4 === 0) px(i, cy - half + j, 1, 1, P.d); // うろこ（背の側に細かく）
  }
  if (P.dots && L0 > 8) for (let j = 0; j < 3 + (L0 > 20 ? 3 : 0); j++) { const i = Math.round(body * (0.25 + j * (L0 > 20 ? 0.11 : 0.2))); px(i, cyAt(i) - Math.max(1, h / 2 - 1) | 0, 1, 1, P.d); }
  if (o.ich > 0 && L0 >= 6) { const n = Math.round((L0 / 3) * o.ich); for (let j = 0; j < n; j++) { const i = 1 + Math.floor(ibcHash(j * 7 + k * 13) * (body - 2)), hf = hAt(i), dy = Math.round((ibcHash(j * 3 + k) * 2 - 1) * (hf - 1)); px(i, cyAt(i) + dy, 1, 1, '#f4f6f2'); } } // 白点病：白い粒
  // 尾びれ：根元からうねりの続きで振れる。横に振る分は開いたり閉じたりに見える
  const sw = Math.sin(ph - 5.5), open = 0.55 + 0.45 * Math.abs(Math.cos(ph - 5.5));
  for (let i = 0; i < tail; i++) { const sp2 = Math.max(1, Math.round((0.35 + 0.75 * i / tail) * h * 0.5 * open)), cy = Math.min(ymax - sp2, Math.max(ymin + sp2, cyAt(body) + Math.round(sw * amp * 0.5 * (i / tail)))); px(body + i, cy - sp2, 1, sp2 * 2, P.f); }
  if (L0 >= 7) {
    { const ei = Math.max(1, Math.round(L0 * 0.08)), ey = cyAt(1) - Math.max(1, Math.round(h * 0.15)); if (h >= 14) { px(ei, ey - 1, 3, 3, '#0c1012'); px(ei + 1, ey - 1, 1, 1, '#dfe6e3'); } else px(ei, ey, h >= 8 ? 2 : 1, 1, '#0c1012'); } // 目（大きいときは光を入れる）
    if (h >= 5) { const bi = Math.round(body * 0.4), bw = Math.max(1, Math.round(body * 0.3)); for (let j = 0; j < bw; j++) { const ii = bi + j; px(ii, cyAt(ii) - Math.round(h / 2) - 1 - (j < bw / 2 && h >= 8 ? 1 : 0), 1, 1 + (h >= 8 && j < bw - 1 ? 1 : 0), P.f); } } // 背びれ
    if (h >= 6) { const fi = Math.round(body * 0.28), fl = Math.sin(ph * 1.7) > 0; px(fi, cyAt(fi) + 1, 1, fl ? 2 : 1, P.f); px(fi + 1, cyAt(fi + 1) + 2, 1, fl ? 1 : 1, P.f); } // 胸びれ：ぱたぱた
    if (h >= 6) { const ai = Math.round(body * 0.72); px(ai, cyAt(ai) + Math.round(h / 2) - 1, Math.max(1, Math.round(body * 0.12)), 1, P.f); } // 尻びれ
  }
  if (P.barbel && L0 >= 7) { px(-1, y + 1, 1, 1, P.d); px(-2, y + 2, 1, 1, P.d); if (L0 >= 16) { px(-3, y + 3, 1, 1, P.d); px(-1, y - 1, 1, 1, P.d); px(-2, y - 1, 1, 1, P.d); } }
  if (mouth) { px(-1, cyAt(0) - 1, 1, 2, '#0c1012'); if (h >= 8) px(-2, cyAt(0) - 1, 1, 1, '#0c1012'); }
}
// ティラピア（シクリッドの形）：尖った鼻先から額がわずかに凹んで背が盛り上がる・背も腹も体高がある・後ろが尖ったひし形の背びれと尻びれ・角のない扇の尾
// 色はうろこごとに緑・紫・茶が混ざり、光の帯が体をなでるとてらっと光る（2026-12-11 作者の写真に寄せて）
const TILA_PAL = (() => { const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), toH = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  const lv = ['#2f3a2c', '#46523f', '#5f6b55', '#808a73', '#a9ad99', '#d3cdc2']; // 背から腹への明るさ
  const tint = { g: '#5e8a4e', p: '#7c5f8c', b: '#806446', n: '#7a8076' }; // 緑・紫・茶・灰（頭）
  const o = { fin: '#75838a', fin2: '#606d76', finR: '#a0626c', edge: '#b4505a', op: '#1f241c', iris: '#d08a3a', ring: '#7a3a34', jaw: '#c7a7a2', eye: '#0c1012', hi: '#e8ecea' };
  for (const k in tint) { const T = hx(tint[k]); lv.forEach((c, i) => { const L = hx(c), w = i < 5 ? 0.55 : 0.12; o[k + i] = toH(L.map((x, j) => x + (T[j] - x) * w)); o[k + i + 's'] = toH(L.map((x, j) => x + (T[j] - x) * w + (i < 5 ? 38 : 20))); }); } // ＋てり（明るい版）
  return o; })();
function ibcTila(R, x, y, len, dir, t, k, mouth, o) {
  const P = o.pale > 0.05 ? ibcPale(TILA_PAL, o.pale) : TILA_PAL, sq = o.sq == null ? 1 : o.sq;
  const L0 = Math.max(4, Math.round(len * (0.35 + 0.65 * sq))), h = Math.max(3, Math.round(len * 0.41 * (1 - 0.34 * (o.thin || 0))));
  const tail = Math.max(2, Math.round(L0 * 0.23)), body = L0 - tail, ph = o.ph == null ? t * 9 + k : o.ph, amp = o.amp == null ? 0.6 : o.amp, tilt = o.tilt || 0, ymin = o.ymin == null ? -1e9 : o.ymin, ymax = o.ymax == null ? 1e9 : o.ymax;
  const yo = i => { const u = i / L0; return Math.round(amp * Math.pow(u, 1.6) * Math.sin(ph - u * 5.5) + tilt * (i - L0 * 0.35) * 0.45); };
  const lerp = (K, u) => { for (let j = 1; j < K.length; j++) if (u <= K[j][0]) { const [a0, b0] = K[j - 1], [a1, b1] = K[j]; return b0 + (b1 - b0) * (u - a0) / (a1 - a0); } return K[K.length - 1][1]; };
  const UP = [[0, 0.08], [0.05, 0.3], [0.14, 0.4], [0.24, 0.66], [0.38, 0.94], [0.5, 1], [0.75, 0.74], [1, 0.32]]; // 鼻先は尖り、目の上でわずかに凹む
  const DN = [[0, 0.06], [0.06, 0.34], [0.16, 0.68], [0.3, 0.94], [0.46, 1], [0.72, 0.76], [1, 0.32]];
  const H2 = h / 2, cyAt = i => Math.min(ymax - Math.round(H2) - 1, Math.max(ymin + Math.round(H2) + 2, y + yo(i)));
  const px = (i, yy, w, hh, col) => { const xx = dir > 0 ? x - i - w : x + i; R(xx, yy, w, hh, col); };
  const big = h >= 9, huge = h >= 16;
  const topAt = i => cyAt(i) - Math.max(1, Math.round(H2 * lerp(UP, Math.min(1, i / body)))), botAt = i => cyAt(i) + Math.max(1, Math.round(H2 * lerp(DN, Math.min(1, i / body))));
  // ひし形のひれ：前から後ろへだんだん高くなり、後ろの角で尖って尾の上（下）へ流れる
  const finH = (u, pk, hi) => u < pk ? 0.12 + (hi - 0.12) * Math.pow(u / pk, 2.2) : hi * Math.max(0, 1 - (u - pk) / (1 - pk)) * 0.85 + (u < 0.99 ? 0.05 : 0);
  if (h >= 5) { const a = Math.round(body * 0.24), b = body + Math.round(tail * 0.6);
    for (let i = a; i < b; i++) { const u = (i - a) / (b - a), soft = u > 0.62, hh = Math.max(1, Math.round(h * finH(u, 0.78, 0.6)) + (!soft && big && i % 2 ? -1 : 0)), tp = topAt(Math.min(i, body - 1));
      const cut = i >= body ? Math.round((i - body + 1) * Math.max(1, h * 0.09)) : 0, fh = hh + 1 - cut; if (fh <= 0) continue; // 体より後ろは下を切り上げて、尖った先だけ尾の上に浮かせる
      px(i, tp - hh, 1, fh, P.fin); if (big && i % 3 === 0) px(i, tp - hh, 1, Math.max(1, fh - 1), P.fin2); // 棘とすじ
      if (big && soft) px(i, tp - hh, 1, 1, P.edge); } }
  if (h >= 6) { const a = Math.round(body * 0.62), b = body + Math.round(tail * 0.45);
    for (let i = a; i < b; i++) { const u = (i - a) / (b - a), hh = Math.max(1, Math.round(h * finH(u, 0.74, 0.42))), bt = botAt(Math.min(i, body - 1)), cut = i >= body ? Math.round((i - body + 1) * Math.max(1, h * 0.12)) : 0, fh = hh + 1 - cut; if (fh <= 0) continue; px(i, bt - 1 + cut, 1, fh, P.fin); if (big && i % 3 === 0) px(i, bt + cut, 1, Math.max(1, fh - 1), P.fin2); if (big && u > 0.5) px(i, bt + hh - 1, 1, 1, P.finR); } }
  if (h >= 7) { const a = Math.round(body * 0.3); for (let j = 0; j < Math.max(2, Math.round(h * 0.32)); j++) { const bt = botAt(a + j); px(a + j, bt - 1, 1, Math.max(1, Math.round(h * 0.26) - (j >> 1)), j < 2 ? P.fin2 : P.finR); } } // 腹びれ（長め）
  // 尾びれ：角のない扇。縞と、ふちへ行くほど赤い
  const sw = Math.sin(ph - 5.5), open = 0.75 + 0.25 * Math.abs(Math.cos(ph - 5.5));
  for (let i = 0; i < tail; i++) { const u = (i + 0.5) / tail, s2 = Math.max(1, Math.round(h * open * (u < 0.42 ? 0.16 + 0.36 * u / 0.42 : 0.52 * Math.sqrt(Math.max(0.05, 1 - Math.pow((u - 0.42) / 0.62, 2)))))), cy = Math.min(ymax - s2, Math.max(ymin + s2, cyAt(body) + Math.round(sw * amp * 0.5 * u)));
    px(body + i, cy - s2, 1, s2 * 2, u > 0.75 ? P.finR : P.fin); if (h >= 12 && i % 3 === 1) for (let yy = cy - s2 + 1; yy < cy + s2 - 1; yy += 2) px(body + i, yy, 1, 1, P.fin2); if (h >= 10 && u > 0.8) { px(body + i, cy - s2, 1, s2 * 2, P.edge); } }
  // 体：明るさ6段 × うろこごとの色（緑・紫・茶）。光の帯がゆっくり体をなでて、てらっと光る
  for (let i = 0; i < body; i++) {
    const u = i / body, tp = topAt(i), bt = botAt(i), hh = bt - tp; if (hh <= 0) continue;
    for (let yy = tp; yy < bt; yy++) { const v = (yy - tp) / hh; let lv = v < 0.12 ? 0 : v < 0.3 ? 1 : v < 0.5 ? 2 : v < 0.7 ? 3 : v < 0.86 ? 4 : 5;
      let tc = 'n';
      if (u > 0.24 && big) { const ry = Math.floor((yy - tp) / 2), cx = Math.floor((i + (ry & 1)) / 2), r = ibcHash(cx * 17 + ry * 31 + k * 7); tc = r < 0.45 ? 'g' : r < 0.62 ? 'p' : r < 0.8 ? 'b' : 'n';
        if (huge && ((i + (ry & 1)) % 2 === 0) && ((yy - tp) % 2 === 1) && lv < 5) lv = Math.max(0, lv - 1); } // うろこのふちは一段暗い
      else if (u > 0.24) tc = v < 0.5 ? 'g' : 'p';
      else if (v > 0.6) tc = 'n';
      const sh = big && Math.sin(t * 0.9 + k * 1.7 + i * 0.12 - yy * 0.06) > 0.9 && ibcHash(i * 13 + yy * 7) > 0.35 && lv < 5;
      let c = P[tc + lv + (sh ? 's' : '')]; if (u < 0.12 && v > 0.55) c = P.jaw; px(i, yy, 1, 1, c); }
  }
  // えらぶた：弧の線と、後ろ上の黒い点
  if (h >= 7) { const gi = Math.round(body * 0.25); for (let yy = topAt(gi) + Math.round(h * 0.2); yy < botAt(gi) - Math.round(h * 0.14); yy++) { const v = (yy - cyAt(gi)) / H2, di = Math.round(-Math.abs(v) * h * 0.1); px(gi + di, yy, 1, 1, P.n1); }
    const sy = cyAt(gi) - Math.round(h * 0.16); px(gi - 1, sy, big ? 2 : 1, big ? 2 : 1, P.op); }
  if (o.ich > 0 && L0 >= 6) { const n = Math.round((L0 / 3) * o.ich); for (let j = 0; j < n; j++) { const i = 1 + Math.floor(ibcHash(j * 7 + k * 13) * (body - 2)), tp = topAt(i), bt = botAt(i); px(i, tp + 1 + Math.floor(ibcHash(j * 3 + k) * Math.max(1, bt - tp - 2)), 1, 1, '#f4f6f2'); } }
  // 胸びれ：透けた赤みのひれがぱたぱた
  if (h >= 6) { const fi = Math.round(body * 0.3), fl = Math.sin(ph * 1.7) > 0; for (let j = 0; j < (big ? 3 : 2); j++) px(fi + j, cyAt(fi + j) + 1 + (fl ? j >> 1 : 0), 1, 1, P.finR); }
  // 唇：鼻先の合わせ目
  if (h >= 6) px(0, cyAt(0) + 1, 2, 1, P.op);
  // 目：赤い縁どりと橙の虹彩
  if (L0 >= 6) { const ei = Math.max(1, Math.round(body * 0.13)), ey = cyAt(ei) - Math.max(1, Math.round(h * 0.15));
    if (h >= 14) { px(ei - 1, ey - 1, 4, 4, P.ring); px(ei - 1, ey - 1, 3, 3, P.iris); px(ei - 1, ey, 2, 1, P.eye); px(ei, ey - 1, 1, 2, P.eye); px(ei + 1, ey - 1, 1, 1, P.hi); }
    else if (h >= 8) { px(ei, ey, 2, 1, P.eye); px(ei + 1, ey - 1, 1, 1, P.iris); } else px(ei, ey, 1, 1, P.eye); }
  if (mouth) { px(-1, cyAt(0) - 1, 1, 2, '#0c1012'); if (h >= 8) px(-2, cyAt(0) - 1, 1, 1, '#0c1012'); }
}
// ---- 魚の動き：泳ぐ・すっと流す・急にダッシュ・底で休む。餌が入ると水面へ突進して食いつき、身をひるがえして潜る ----
const IBC_ST = new WeakMap(); // 魚ごとの見た目の状態（セーブしない）
function ibcMove(f, k, Bx, dt, len, feeding, pel, surf, fx, C) { // C: { bpel 底の餌, bot, lowO2, pp フン }
  let s = IBC_ST.get(f); const rnd = Math.random;
  if (!s) { s = { x: Bx.x0 + rnd() * (Bx.x1 - Bx.x0), y: Bx.y0 + rnd() * (Bx.y1 - Bx.y0), vx: (rnd() - 0.5) * 10, vy: 0, dir: rnd() < 0.5 ? 1 : -1, mode: 'cruise', tm: rnd() * 2, tx: 0, ty: 0, ph: rnd() * 6, turn: 1, gulp: 0, lazy: 0.6 + rnd() * 0.8 }; IBC_ST.set(f, s); s.tx = s.x; s.ty = s.y; }
  const cat = f.sp === 'catfish', cold = Math.max(0.35, Math.min(1, ((S.T || 20) - 8) / 14)), bl = Math.max(6, len); // 冷たいと鈍い
  const wk = f.hp < 60 ? (60 - f.hp) / 60 : 0, sat = f.satAvg == null ? 1 : f.satAvg; // 弱っている度合い・ここ数日の食べた割合
  const cruise = bl * 0.9 * cold * s.lazy * (1 - 0.6 * wk), dash = bl * 4.5 * Math.max(0.6, cold) * (1 - 0.65 * wk);
  s.tm -= dt; s.gulp = Math.max(0, s.gulp - dt);
  const pickTarget = () => { const band = cat ? 0.7 + 0.3 * rnd() : f.sp === 'trout' ? 0.15 + 0.6 * rnd() : 0.1 + 0.8 * rnd(); s.tx = Bx.x0 + rnd() * (Bx.x1 - Bx.x0); s.ty = Bx.y0 + band * (Bx.y1 - Bx.y0); };
  if (feeding && s.mode !== 'rush' && s.mode !== 'dive' && s.mode !== 'strike' && pel.length && f.hp > 25 && rnd() < dt * (cat ? 0.8 : 2.2) * (sat < 0.7 ? 2.2 : (f.sat || 0) > 1.05 ? 0.12 : 1)) { /* 腹ぺこは飛びつき、満腹は見向きもしない */ s.mode = 'rush'; s.pel = pel[(rnd() * pel.length) | 0]; s.tm = 3; }
  if (!feeding && C.bpel.length && s.mode !== 'peck' && s.mode !== 'forage' && rnd() < dt * (cat ? 0.5 : 0.15)) { s.mode = 'forage'; s.bp = C.bpel[(rnd() * C.bpel.length) | 0]; s.tm = 5; } // 沈んだ餌を拾いに行く
  if (s.mode === 'rush' && (!s.pel || s.pel.gone)) { s.pel = pel.length ? pel[(rnd() * pel.length) | 0] : null; if (!s.pel) { s.mode = 'cruise'; s.tm = 0; } }
  if (s.tm <= 0) { // 次に何をするか
    if (s.mode === 'strike') { s.mode = 'dive'; s.tm = 0.4 + rnd() * 0.4; s.vy = dash * 0.5; s.vx = -s.dir * dash * 0.4; }
    else if (s.mode === 'sip' && (s.n = (s.n || 0) - 1) > 0) { s.tm = 0.35 + rnd() * 0.3; s.gulp = 0.18; fx.push({ x: s.x + s.dir * 1, y: surf, t: 0.25 }); } // 水面で口をぱくぱく
    else if (s.mode === 'peck' && (s.n = (s.n || 0) - 1) > 0) { s.tm = 0.3 + rnd() * 0.3; s.gulp = 0.15; if (s.bp && !s.bp.gone && s.n === 1) s.bp.gone = true; for (let j = 0; j < 2; j++) C.pp.push({ x: s.x + s.dir * 2 + (rnd() - 0.5) * 3, y: C.bot - 2, vx: (rnd() - 0.5) * 3, vy: -2 - rnd() * 3, life: 2 + rnd() * 2, c: 1 }); } // 底をつつく：砂ぼこりのようにフンが舞う
    else { const r = rnd(); if (wk > 0.5 && r < 0.6) { s.mode = 'rest'; s.tm = 3 + rnd() * 6; } else if (!cat && r < (C.lowO2 ? 0.25 : 0.05)) { s.mode = 'sip'; s.n = 3 + (rnd() * 4 | 0); s.tm = 4; s.tx = s.x + (rnd() - 0.5) * 20; } else if (cat && r < 0.35) { s.mode = 'rest'; s.tm = 2 + rnd() * 5; } else if (r < 0.55) { s.mode = 'cruise'; s.tm = 1.5 + rnd() * 3; pickTarget(); } else if (r < 0.85) { s.mode = 'glide'; s.tm = 0.8 + rnd() * 1.6; } else { s.mode = 'burst'; s.tm = 0.25 + rnd() * 0.3; const a = (rnd() - 0.5) * 1.2; const d2 = rnd() < 0.6 ? s.dir : -s.dir; s.vx = d2 * dash * Math.cos(a); s.vy = dash * Math.sin(a) * 0.6; } }
  }
  let ax = 0, ay = 0, drag = 1.2, vmax = cruise;
  if (s.mode === 'cruise') { const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy) || 1; ax = dx / d * cruise * 1.6; ay = dy / d * cruise * 1.2; if (d < 3) { s.mode = 'glide'; s.tm = 0.6 + rnd(); } }
  else if (s.mode === 'glide') { drag = 0.7; vmax = dash; }
  else if (s.mode === 'rest') { drag = 3; ay = (Bx.y1 - s.y) * 2; }
  else if (s.mode === 'burst') { drag = 0.3; vmax = dash; }
  else if (s.mode === 'rush') { const P = s.pel, dx = P.x - (s.x + s.dir * len * 0.5), dy = surf + Math.round(len * 0.17) + 1 - s.y, d = Math.hypot(dx, dy) || 1; vmax = dash * 0.9; ax = dx / d * dash * 5; ay = dy / d * dash * 5; drag = 2; ax += (rnd() - 0.5) * dash * 3; // 押し合いで小刻みにぶれる
    if (Math.abs(dx) < Math.max(2, len * 0.25) && s.y < surf + len * 0.17 + 4) { s.mode = 'strike'; s.tm = 0.18; P.gone = true; s.gulp = 0.25; fx.push({ x: P.x, y: surf, t: 0 }); } }
  else if (s.mode === 'strike') { s.vy = -dash * 0.2; drag = 4; }
  else if (s.mode === 'dive') { drag = 1.5; vmax = dash; }
  else if (s.mode === 'sip') { const top2 = surf + Math.round(len * 0.17) + 1; ay = (top2 - s.y) * 6; ax = (s.tx - s.x) * 0.5; drag = 3; vmax = cruise * 1.5; if (s.y > top2 + 2) s.tm = Math.max(s.tm, 0.3); }
  else if (s.mode === 'forage') { const P = s.bp; if (!P || P.gone) { s.mode = 'cruise'; s.tm = 0; } else { const dx = P.x - (s.x + s.dir * len * 0.5), dy = Bx.y1 - s.y, d = Math.hypot(dx, dy) || 1; ax = dx / d * cruise * 3; ay = dy / d * cruise * 3; drag = 2; vmax = cruise * 1.5; if (Math.abs(dx) < Math.max(2, len * 0.25) && dy < 3) { s.mode = 'peck'; s.n = 2 + (rnd() * 3 | 0); s.tm = 0.2; } } }
  else if (s.mode === 'peck') { drag = 5; ay = (Bx.y1 - s.y) * 4; }
  s.vx += ax * dt; s.vy += ay * dt; const k2 = Math.exp(-drag * dt); s.vx *= k2; s.vy *= k2;
  const v = Math.hypot(s.vx, s.vy); if (v > vmax && s.mode !== 'glide' && s.mode !== 'dive' && s.mode !== 'burst') { s.vx *= vmax / v; s.vy *= vmax / v; }
  s.x += s.vx * dt; s.y += s.vy * dt;
  const lo = Bx.x0 + (s.dir > 0 ? len : 0), hi = Bx.x1 - (s.dir < 0 ? len : 0); // 鼻先から尾まで水の中に
  if (lo > hi) s.x = (lo + hi) / 2; else if (s.x < lo) { s.x = lo; s.vx = Math.abs(s.vx) * 0.3; if (s.mode === 'cruise') pickTarget(); } if (s.x > hi) { s.x = hi; s.vx = -Math.abs(s.vx) * 0.3; if (s.mode === 'cruise') pickTarget(); }
  const ytop = s.mode === 'rush' || s.mode === 'strike' || s.mode === 'sip' ? surf + Math.round(len * 0.17) + 1 : Bx.y0; if (s.y < ytop) { s.y = ytop; s.vy = Math.max(0, s.vy); } if (s.y > Bx.y1) { s.y = Bx.y1; s.vy = Math.min(0, s.vy); }
  // 向き：横の速さがはっきり逆になったら振り返る（少しのあいだ縮んで見える）
  if (s.vx * s.dir < -Math.max(2, cruise * 0.4)) { s.dir = -s.dir; s.turn = 0; } s.turn = Math.min(1, s.turn + dt * 5);
  const sp = Math.hypot(s.vx, s.vy), thrust = s.mode === 'glide' || s.mode === 'rest' ? 0.25 : 1;
  s.ph += dt * (3 + sp / bl * 7) * thrust * (cat ? 0.8 : 1);
  s.amp = Math.max(0.4, Math.min(len * 0.12, 0.5 + sp / bl * 0.9)) * (s.mode === 'glide' ? 0.5 : 1) * (s.mode === 'rest' ? 0.3 : 1);
  s.tilt = s.mode === 'peck' ? -0.55 : s.mode === 'sip' ? 0.45 : Math.max(-0.7, Math.min(0.7, -s.vy / (sp + 3))); // つつくときは頭を下げ、水面では頭を上げる
  return s;
}
function ibcDraw(time) {
  const g = IBCV.og, Wd = IBCV.W, Hd = IBCV.H, P = IBC_PAL, t = time * 0.001;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); };
  const NT = Math.max(1, S.tanks || 1), run = pumpRunning(S), air = airRunning(S);
  // 背景：ハウスの中の暗がりと土間
  R(0, 0, Wd, Hd, P.bg0); R(0, 0, Wd, 30, P.bg1); R(0, 98, Wd, 10, P.floor); R(0, 104, Wd, 4, P.floor2);
  const lvl = Math.max(0.2, Math.min(1, S.vol / Math.max(1, S.cap))); // 水位
  const alive = S.fish.filter(f => !f.dead), food = S.food || 0, poop = S.wPoop || 0;
  const heating = S.eq.heater && (S.eq.heatpump ? S.backupOn : S.heaterOn), hpRun = S.eq.heatpump && S.T < S.heaterSet + 0.2 && !S.outage;
  const one = Math.min(NT - 1, Math.max(0, IBCV.ti || 0)), tw = 156, x00 = Math.round((Wd - tw) / 2); // アップは1台だけを大きく（2台なら覗いた方）
  const now = time / 1000, dt = Math.min(0.1, now - (IBCV.lt || now)); IBCV.lt = now;
  for (let ti = one; ti <= one; ti++) {
    const X = x00, Y = 14, Hh = 78, inX = X + 4, inW = tw - 8, top = Y + 6, bot = Y + Hh - 3;
    const surf = Math.round(bot - (bot - top - 12) * lvl); // 満水でも上に白い肩（籠の格子が見える）を残す
    // パレット（下の黒い台）
    R(X - 2, Y + Hh, tw + 4, 6, P.pal[1]); R(X - 2, Y + Hh + 6, tw + 4, 2, P.pal[0]); for (let k = 0; k < 4; k++) R(X + 4 + k * (tw - 12) / 3, Y + Hh + 2, 4, 4, P.pal[0]);
    // 奥の籠の格子（水越しに薄く見える）
    for (let gx = X; gx <= X + tw; gx += 14) R(gx, Y, 1, Hh, P.cage[0]);
    for (let gy = Y; gy <= Y + Hh; gy += 13) R(X, gy, tw, 1, P.cage[0]);
    // 白いタンクの奥の壁
    R(inX - 1, top - 2, inW + 2, bot - top + 3, P.hdpe[0]);
    // 水：上から下へ少しずつ暗く。汚れが多いと茶色がかる
    const murk = Math.min(1, (S.waste || 0) / 400);
    for (let y = surf; y < bot; y++) { const u = (y - surf) / Math.max(1, bot - surf); R(inX, y, inW, 1, P.water[3 - Math.min(3, Math.floor(u * 4))]); }
    if (murk > 0.2) { g.fillStyle = `rgba(92,67,48,${(murk * 0.35).toFixed(2)})`; g.fillRect(inX, surf, inW, bot - surf); }
    // 水面より上：白いタンクの肩。手前の籠の格子が重なる
    R(inX, top, inW, Math.max(0, surf - top), P.hdpe[1]); R(inX, surf - 2, inW, 2, P.hdpe[0]);
    for (let gx = X + 7; gx < X + tw - 2; gx += 14) R(gx, top, 1, Math.max(0, surf - top - 1), P.cage[1]);
    R(inX, top + Math.round((surf - top) / 2), inW, 1, P.cage[1]);
    // 底のフン：量に応じて点々。ゆらゆらしながら吸い込み口へ寄っていく
    const pipeX = inX + inW - 8, nP = Math.min(60, Math.round(poop * 3 / NT));
    for (let k = 0; k < nP; k++) { const hx = ibcHash(k + ti * 97), drift = run ? ((t * 0.02 + hx) % 1) : 0, x = inX + 2 + hx * (inW - 14) + drift * ((pipeX - (inX + 2 + hx * (inW - 14))) * 0.5) + Math.sin(t * 1.3 + k) * 0.8; R(x, bot - 1 - (k % 3 === 0 ? 1 : 0) - (Math.sin(t * 0.9 + k * 2) > 0.85 ? 1 : 0), k % 4 ? 1 : 2, 1, P.poop[k % 2]); }
    // 底に沈んだ餌：食べ残しの量から。魚がつついて減る（次に増えるまで戻らない）
    const bwant = Math.min(40, Math.round((S.wFood || 0) * 3 / NT)), bpel = IBCV.bpel || (IBCV.bpel = []);
    for (let i = bpel.length - 1; i >= 0; i--) if (bpel[i].gone) bpel.splice(i, 1);
    if ((S.wFood || 0) > (IBCV.lastWF || 0) + 0.05) while (bpel.length < bwant) bpel.push({ x: inX + 8 + Math.random() * (inW - 24) });
    while (bpel.length > bwant) bpel.shift(); IBCV.lastWF = S.wFood || 0;
    for (const q of bpel) R(q.x, bot - 1, 1, 1, P.pellet);
    // エアストーン：底に3つ（台数で割る）。泡の柱がゆらぎながら上がる
    const nS = Math.max(1, Math.round((S.airStones || 3) / NT + 0.4)), stoneX = k => inX + 10 + k * Math.round((inW - 30) / Math.max(1, nS - 1 || 1));
    for (let k = 0; k < nS; k++) {
      const sx = nS === 1 ? inX + inW / 2 - 10 : stoneX(k); R(sx - 2, bot - 2, 5, 2, '#5c5f63'); R(sx - 2, bot - 2, 5, 1, '#7d8086');
      R(sx, top - 4, 1, bot - top + 2, '#2a3236'); // 吸気の細い管
      if (air) { const nB = Math.round(8 + 8 * (S.airPower || 1)); for (let b = 0; b < nB; b++) { const ph = (ibcHash(b + k * 31 + ti * 7) + t * (0.35 + 0.25 * ibcHash(b + 50))) % 1, y = bot - 3 - ph * (bot - 3 - surf), x = sx + Math.round(Math.sin(t * 5 + b * 1.7) * (1 + ph * 2)); if (y > surf) R(x, y, b % 3 ? 1 : 2, b % 3 ? 1 : 2, P.bub[b % 3 ? 0 : 1]); }
        R(sx - 3 + ((t * 8 | 0) % 3), surf, 6, 1, P.bub[1]); } // 水面の泡立ち
    }
    // ヒーター（左の底近く）：加温中は赤く光り、上に揺らぎ。ヒートポンプがあれば熱交換コイルも描く
    if (S.eq.heater) {
      const hx = inX + 4, hy = bot - 9; R(hx, hy, 18, 3, heating ? P.heat[1] : '#3a3f44'); R(hx, hy, 18, 1, heating ? P.heat[2] : '#565c62'); R(hx - 2, hy - 1, 3, 5, '#2a2f33');
      if (heating) { const fl = (t * 6 | 0) % 2; R(hx + 2, hy + 1, 14, 1, fl ? P.heat[3] : P.heat[2]); for (let k = 0; k < 5; k++) { const ph = (ibcHash(k + 11) + t * 0.6) % 1, y = hy - 2 - ph * 14; if (y > surf) R(hx + 3 + k * 3 + Math.round(Math.sin(t * 4 + k) * 1), y, 1, 1, 'rgba(255,150,90,.55)'); } }
      if (S.eq.heatpump) { const cx = hx + 1, cy = hy - 12; for (let k = 0; k < 4; k++) R(cx + k * 4, cy, 2, 6, hpRun ? '#c98a5a' : '#6f7a80'); R(cx, cy - 1, 16, 1, '#4b545a'); R(cx + 15, top - 4, 2, cy - top + 4, '#4b545a'); }
    }
    // 吸い上げ管（右）：底の口からフンを吸って、上で分離層へ出ていく。ポンプが動くと中をフンが昇る
    R(pipeX, top - 4, 5, bot - top + 2, P.pipe[0]); R(pipeX + 1, top - 4, 3, bot - top + 2, '#22343a'); R(pipeX - 1, bot - 3, 7, 2, P.pipe[1]);
    R(pipeX, top - 6, tw - (pipeX - X) + 6, 3, P.pipe[1]); R(pipeX, top - 6, tw - (pipeX - X) + 6, 1, P.pipe[2]);
    if (run) for (let k = 0; k < 10; k++) { const ph = (ibcHash(k + 70 + ti) + t * 0.45) % 1, y = bot - 3 - ph * (bot - top); R(pipeX + 1 + (k % 3), y, 1, 1, k % 2 ? P.poop[1] : P.bub[0]); }
    // 浮いている餌：数は餌の量から。食べられた粒は、次に餌が入るまで戻らない
    const mine = alive.filter(f => tankOf(S, f) === ti), want = Math.min(40, Math.round(food * 2 / NT));
    const pel = IBCV.pel || (IBCV.pel = []), fx = IBCV.fx || (IBCV.fx = []);
    for (let i = pel.length - 1; i >= 0; i--) if (pel[i].gone) pel.splice(i, 1);
    if (food > (IBCV.lastFood || 0) + 0.05) { while (pel.length < want) pel.push({ x: inX + 6 + Math.random() * (inW - 22), y: top - 6 - Math.random() * 10, v: 0, b: Math.random() * 6 }); } // 入った分だけ上から落ちてくる
    while (pel.length > want) pel.shift(); IBCV.lastFood = food;
    for (const q of pel) { if (q.y < surf) { q.v += 60 * dt; q.y = Math.min(surf, q.y + q.v * dt); if (q.y >= surf) fx.push({ x: q.x, y: surf, t: 0.2 }); } else q.y = surf + (Math.sin(t * 2 + q.b) > 0.6 ? 1 : 0); q.x += Math.sin(t * 0.7 + q.b) * 0.05; R(q.x, q.y, 1, 1, P.pellet); }
    // 水中のフン：魚のお尻から出て、ゆらゆら沈みながら流れに乗って吸い込み管へ
    const pp = IBCV.pp || (IBCV.pp = []);
    for (let i = pp.length - 1; i >= 0; i--) { const q = pp[i]; q.life -= dt; if (q.life <= 0 || q.y >= bot - 1 && q.x > pipeX - 3) { pp.splice(i, 1); continue; }
      q.vy += (2.5 - q.vy) * dt * 0.8; if (run) q.vx += ((pipeX + 2 - q.x) * 0.04 - q.vx) * dt * 0.5; q.x += (q.vx + Math.sin(t * 1.7 + i) * 1.2) * dt; q.y = Math.min(bot - 1, q.y + q.vy * dt);
      if (q.y <= surf) q.y = surf + 1; R(q.x, q.y, 1, q.c ? 1 : 2, P.poop[q.c ? 1 : 0]); }
    // 魚：最大40匹。自分の動きで泳ぐ
    IBCV.surf = surf; IBCV.bot = bot; const feeding = pel.length > 0, Bx = { x0: inX + 3, x1: inX + inW - 10, y0: surf + 5, y1: bot - 4 };
    const shown = mine.slice(0, 40).map((f, k) => { const cm = Math.cbrt(Math.max(1, f.w) / 0.012), len = Math.max(5, Math.min(40, Math.round((Bx.x1 - Bx.x0) * 0.4), Math.round(cm * 1.15))); return { f, k, len, s: ibcMove(f, k, { x0: Bx.x0, x1: Bx.x1, y0: Bx.y0, y1: Bx.y1 - Math.round(len * 0.15) }, dt, len, feeding, pel, surf, fx, { bpel, bot, lowO2: S.DO < 4 || (f.str || 0) > 0.3, pp }) }; });
    for (const { f, len, s } of shown) if (pp.length < 60 && Math.random() < dt * Math.min(0.25, f.w / 2000)) pp.push({ x: s.x - s.dir * len * 0.7, y: s.y + 1, vx: -s.vx * 0.2, vy: 0.5, life: 10 + Math.random() * 8, c: 0 }); // 大きい魚ほどよく出す
    // 魚だけは2倍細かいドットで描く（アップの見ごたえ。2026-12-11）
    const F2 = ibcFine(), R2 = (x, y, w, h, c) => { F2.g.fillStyle = c; F2.g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    shown.sort((a, b) => a.len - b.len).forEach(({ f, k, len, s }) => {
      const sat = f.satAvg == null ? 1 : f.satAvg, wk = f.hp < 60 ? (60 - f.hp) / 60 : 0;
      ibcFish(R2, Math.round(s.x * 2), Math.round(s.y * 2), len * 2, s.dir, f.sp, t, k, s.gulp > 0, { ph: s.ph, amp: s.amp * 2, tilt: s.tilt + (s.mode === 'rest' && wk > 0.6 ? 0.35 : 0), sq: 0.3 + 0.7 * s.turn, ymin: (surf + 1) * 2, ymax: (bot - 1) * 2, thin: Math.max(0, Math.min(1, (0.65 - sat) / 0.5)), pale: Math.min(0.7, wk * 0.8), ich: S.ich && S.ich.on ? Math.min(1, 0.5 + (1 - (S.ich.cure || 0)) * 0.5) : 0 });
    });
    // 死んだ魚：腹を上にして水面に浮かぶ（回収するまで）
    S.fish.filter(f => f.dead).filter(f => tankOf(S, f) === ti).slice(0, 12).forEach((f, j) => { const cm = Math.cbrt(Math.max(1, f.w) / 0.012), len = Math.max(5, Math.min(40, Math.round((Bx.x1 - Bx.x0) * 0.4), Math.round(cm * 1.15)));
      let d = IBC_ST.get(f); if (!d) { d = { x: Bx.x0 + len + ibcHash(j + 5) * Math.max(1, Bx.x1 - Bx.x0 - len * 2), dir: ibcHash(j) < 0.5 ? 1 : -1 }; IBC_ST.set(f, d); } d.x += Math.sin(t * 0.3 + j) * dt * 0.6; d.x = Math.max(Bx.x0 + len, Math.min(Bx.x1 - len, d.x));
      const yy = (surf + 2 + Math.round(len * 0.1)) * 2, gc = F2.g; gc.save(); gc.translate(0, yy * 2); gc.scale(1, -1);
      ibcFish(R2, Math.round(d.x * 2), yy, len * 2, d.dir, f.sp, 0, j, false, { ph: 0, amp: 0, tilt: 0.1, pale: 0.75 }); gc.restore(); });
    // しぶきと波紋：食いついた所・粒が落ちた所
    for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t += dt; if (e.t > 0.7) { fx.splice(i, 1); continue; } const r = Math.round(1 + e.t * 9);
      R(e.x - r, surf, 1, 1, P.bub[1]); R(e.x + r, surf, 1, 1, P.bub[1]); if (e.t < 0.35) { const hgt = Math.round(Math.sin(e.t / 0.35 * Math.PI) * 4); R(e.x - 1, surf - hgt, 1, 1, P.bub[1]); R(e.x + 1, surf - hgt - 1, 1, 1, P.bub[0]); R(e.x, surf - 1, 1, 1, P.bub[1]); } }
    // 断面の切り口：白いタンクの壁の厚み（左右と底）
    R(inX - 2, top - 2, 2, bot - top + 4, P.hdpe[2]); R(inX + inW, top - 2, 2, bot - top + 4, P.hdpe[1]); R(inX - 2, bot, inW + 4, 2, P.hdpe[1]);
    R(inX - 2, top - 3, inW + 4, 1, P.hdpe[2]); // 上は切り開いて開けてある
    // 手前の籠：四隅の柱と、上下の枠だけ（中は見せる）
    R(X, Y, 2, Hh, P.cage[2]); R(X + tw - 2, Y, 2, Hh, P.cage[1]); R(X, Y + Hh - 2, tw, 2, P.cage[1]); R(X, Y, tw, 1, P.cage[2]);
    for (let gx = X + 14; gx < X + tw - 2; gx += 14) { R(gx, Y, 1, 3, P.cage[2]); R(gx, Y + Hh - 4, 1, 3, P.cage[2]); }
    if (S.outage && ((t * 2 | 0) % 2)) R(X + 2, Y + 2, 3, 1, '#d9533f');
  }
  // 画面へ
  const c = IBCV.cv, G = IBCV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(IBCV.off, 0, 0, c.width, c.height); if (IBCV.f2) G.drawImage(IBCV.f2.c, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) { const avg = alive.length ? alive.reduce((a, f) => a + f.w, 0) / alive.length : 0; nm.textContent = `魚タンク　${alive.length}匹・平均${avg < 100 ? avg.toFixed(0) : Math.round(avg)}g${food > 0.3 ? '・食べている' : ''}${heating ? '・加温中' : ''}${air ? '' : '・エアレーション停止'}`; }
}
(function ibcLoop(time) { requestAnimationFrame(ibcLoop); if (!IBCV.cv || IBCV.cv.hidden || !S || !isMain(S)) return; if (time - IBCV.last < 66) return; IBCV.last = time; ibcDraw(time); })(0);

// 練習の部屋の絵を本編から切り離す（2026-12-11）：本編では描かない・出さない（重さと、ちらっと見える不具合の元）
{ const _d = draw; draw = function (time) { if (typeof S === 'object' && S && isMain(S)) return; if (typeof CARDS === 'object' && CARDS.on && $('stage').style.display === 'none') return; return _d(time); }; }
{ const st = document.createElement('style'); st.textContent = 'body.mainmode #stage{display:none!important}'; document.head.appendChild(st);
  const upd = () => { try { document.body.classList.toggle('mainmode', !!(typeof S === 'object' && S && isMain(S))); } catch (e) { } }; upd(); setInterval(upd, 200); }
