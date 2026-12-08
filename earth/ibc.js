// ===== 本編の魚タンク — IBCの断面をドット絵で描き起こす（2026-12-08） =====
// 192×108 の小さな画布。手前の壁を切り取った断面：鉄の籠・白いタンク・水・魚・エアストーンの泡・底のフンを吸い上げる管・ヒーター
// 2台のときは2台を並べる。魚・餌・フン・泡・ヒーターはすべて今の状態から毎コマ描く
const IBCV = { cv: null, g: null, off: null, og: null, W: 192, H: 108, last: 0 };
const IBC_PAL = { bg0: '#141b1f', bg1: '#1a2328', floor: '#2b2622', floor2: '#201c19',
  cage: ['#3f4b57', '#65727c', '#93a0a6'], hdpe: ['#9fadb3', '#c3cecf', '#dfe6e3'], pal: ['#1d2124', '#2c3236'],
  water: ['#163a44', '#1d4a57', '#245a66', '#2c6b78'], bub: ['#7fb8c0', '#cfe7ea'], poop: ['#3d2b1f', '#5c4330'],
  pipe: ['#4b545a', '#6f7a80', '#9aa5ab'], heat: ['#5a2a22', '#c9452e', '#ff7a3a', '#ffd08a'], pellet: '#a8743a', ink: '#e6e9ea' };
const IBC_FISH = {
  tilapia: { b: '#6f7c78', d: '#47524f', l: '#b9c2bd', s: '#5a6663', f: '#59625f' },
  trout: { b: '#7d8a76', d: '#4e5a49', l: '#e3e4da', s: '#d58a86', f: '#66705f', dots: 1 },
  catfish: { b: '#4a4036', d: '#30291f', l: '#9a8c76', s: '#3b332a', f: '#3b332a', barbel: 1 },
  goldfish: { b: '#e07a2c', d: '#a8501c', l: '#f6c08a', s: '#c8621f', f: '#e07a2c' },
};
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
  const vw = Math.min(innerWidth - 20, 640), maxH = Math.round(Math.min(innerHeight * 0.4, vw * 0.9));
  let cw = vw, ch = Math.round(vw * IBCV.H / IBCV.W); if (ch > maxH) { ch = maxH; cw = Math.round(maxH * IBCV.W / IBCV.H); }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginTop = Math.max(0, Math.round((maxH - ch) / 2)) + 'px';
  vis.style.height = maxH + 'px';
}; }
// 魚1匹：横向きのドット。len＝体長(px)、dir＝1で右向き、mouth＝口を開ける
function ibcFish(R, x, y, len, dir, sp, t, k, mouth) {
  const P = IBC_FISH[sp] || IBC_FISH.goldfish, h = Math.max(3, Math.round(len * (sp === 'catfish' ? 0.24 : 0.34)));
  const tail = Math.max(2, Math.round(len * 0.22)), body = len - tail, wag = Math.sin(t * 9 + k) > 0 ? 1 : 0;
  const px = (i, yy, w, hh, col) => { const xx = dir > 0 ? x - i - w : x + i; R(xx, yy, w, hh, col); }; // i＝鼻先からの距離
  for (let i = 0; i < body; i++) {
    const u = i / body, half = Math.max(1, Math.round(h / 2 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.95)))); // 鼻先は細く、真ん中が太い
    px(i, y - half, 1, half, P.b); px(i, y, 1, half, P.l); px(i, y - half, 1, 1, P.d);
    if (P.s && h >= 4 && i > 1 && i < body - 1) px(i, y - (sp === 'trout' ? 0 : half + 1) , 1, 1, sp === 'trout' ? P.s : P.b);
  }
  if (P.dots && len > 8) for (let j = 0; j < 3; j++) px(Math.round(body * (0.3 + j * 0.2)), y - Math.max(1, h / 2 - 1) | 0, 1, 1, P.d);
  for (let i = 0; i < tail; i++) { const sp2 = 1 + Math.round(i * 0.7); px(body + i, y - sp2 + wag, 1, sp2 * 2 - 1 + (wag ? 0 : 1), P.f); }
  if (len >= 7) { px(1, y - 1, 1, 1, '#0c1012'); if (h >= 5) px(Math.round(body * 0.45), y - Math.round(h / 2) - 1, Math.max(1, Math.round(body * 0.2)), 1, P.f); } // 目と背びれ
  if (P.barbel && len >= 7) { px(-1, y + 1, 1, 1, P.d); px(-2, y + 2, 1, 1, P.d); }
  if (mouth) px(-1, y - 1, 1, 2, '#0c1012');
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
  const tw = NT > 1 ? 84 : 112, gap = NT > 1 ? 10 : 0, x00 = Math.round((Wd - (tw * NT + gap * (NT - 1))) / 2);
  for (let ti = 0; ti < NT; ti++) {
    const X = x00 + ti * (tw + gap), Y = 14, Hh = 78, inX = X + 4, inW = tw - 8, top = Y + 6, bot = Y + Hh - 3;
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
    // 底のフン：量に応じて点々。吸い込み口へ寄っていく
    const pipeX = inX + inW - 8, nP = Math.min(60, Math.round(poop * 3 / NT));
    for (let k = 0; k < nP; k++) { const hx = ibcHash(k + ti * 97), drift = run ? ((t * 0.02 + hx) % 1) : 0, x = inX + 2 + hx * (inW - 14) + drift * ((pipeX - (inX + 2 + hx * (inW - 14))) * 0.5); R(x, bot - 1 - (k % 3 === 0 ? 1 : 0), k % 4 ? 1 : 2, 1, P.poop[k % 2]); }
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
    // 浮いている餌
    const mine = alive.filter((f, i) => i % NT === ti), nPel = Math.min(40, Math.round(food * 2 / NT));
    for (let k = 0; k < nPel; k++) R(inX + 3 + ibcHash(k + 200 + ti * 13) * (inW - 16) + Math.sin(t + k) * 1, surf - (k % 4 === 0 ? 0 : -1), 1, 1, P.pellet);
    // 魚：餌があると水面へ寄って口を開ける。最大40匹まで描く
    const shown = mine.slice(0, 40), feeding = food > 0.3;
    shown.forEach((f, k0) => { const k = k0 + ti * 53;
      const cm = Math.cbrt(Math.max(1, f.w) / 0.012), len = Math.max(4, Math.min(20, Math.round(cm * 0.55 * (NT > 1 ? 0.85 : 1))));
      const hs = ibcHash(k * 3 + 1), sp = 0.03 + 0.05 * ibcHash(k * 3 + 2) * (feeding ? 1.8 : 1), ph = (hs + t * sp) % 2, tri = ph < 1 ? ph : 2 - ph, dir = ph < 1 ? 1 : -1;
      const x = inX + 2 + len + tri * (inW - 14 - len * 2) + (dir > 0 ? 0 : 0);
      const band = f.sp === 'catfish' ? 0.75 + 0.2 * ibcHash(k * 5) : f.sp === 'trout' ? 0.25 + 0.5 * ibcHash(k * 5) : 0.2 + 0.65 * ibcHash(k * 5);
      let y = surf + 4 + band * (bot - surf - 10) + Math.sin(t * 1.3 + k) * 2;
      const hh = ibcHash(k * 7 + Math.floor(t * 0.25 + hs * 3)), pull = feeding && hh > 0.35 ? Math.min(1, (hh - 0.35) * 2.2) : 0; // 餌のときは半分ほどが入れ替わりで上がってくる
      y = y + (surf + 3 - y) * pull;
      const gulp = pull > 0.85 && Math.sin(t * 4 + k * 2) > 0.6;
      ibcFish(R, x, Math.round(y), len, dir, f.sp, t, k, gulp);
      if (gulp) R(x - 2, surf, 5, 1, P.bub[1]); // 水面の波紋
    });
    // 断面の切り口：白いタンクの壁の厚み（左右と底）
    R(inX - 2, top - 2, 2, bot - top + 4, P.hdpe[2]); R(inX + inW, top - 2, 2, bot - top + 4, P.hdpe[1]); R(inX - 2, bot, inW + 4, 2, P.hdpe[1]);
    R(inX - 2, top - 3, inW + 4, 1, P.hdpe[2]); // 上は切り開いて開けてある
    // 手前の籠：四隅の柱と、上下の枠だけ（中は見せる）
    R(X, Y, 2, Hh, P.cage[2]); R(X + tw - 2, Y, 2, Hh, P.cage[1]); R(X, Y + Hh - 2, tw, 2, P.cage[1]); R(X, Y, tw, 1, P.cage[2]);
    for (let gx = X + 14; gx < X + tw - 2; gx += 14) { R(gx, Y, 1, 3, P.cage[2]); R(gx, Y + Hh - 4, 1, 3, P.cage[2]); }
    if (S.outage && ((t * 2 | 0) % 2)) R(X + 2, Y + 2, 3, 1, '#d9533f');
  }
  // 画面へ
  const c = IBCV.cv, G = IBCV.g; G.imageSmoothingEnabled = false; G.clearRect(0, 0, c.width, c.height); G.drawImage(IBCV.off, 0, 0, c.width, c.height);
  const nm = document.querySelector('#cd-vis .nm');
  if (nm) { const avg = alive.length ? alive.reduce((a, f) => a + f.w, 0) / alive.length : 0; nm.textContent = `魚タンク　${alive.length}匹・平均${avg < 100 ? avg.toFixed(0) : Math.round(avg)}g${food > 0.3 ? '・食べている' : ''}${heating ? '・加温中' : ''}${air ? '' : '・エアレーション停止'}`; }
}
(function ibcLoop(time) { requestAnimationFrame(ibcLoop); if (!IBCV.cv || IBCV.cv.hidden || !S || !isMain(S)) return; if (time - IBCV.last < 66) return; IBCV.last = time; ibcDraw(time); })(0);
