// ===== 描き込み強化版の絵（壁・窓・台・LED・水槽の質感・魚・ベッド・作物） =====
const LAYERS = {};
 // 画面に出す明るさ（なじませた値）
function mkLayer(w, h, fn) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); fn(g, w, h); return c; }
function drawSofa(g, x, fy) { // x: 左端, fy: 床に接する線。グレージュの布張り2.5人掛け
  const w = 262, seatY = fy - 42, backY = fy - 86, armW = 24;
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x + w / 2 + 6, fy + 1, w / 2 + 4, 4, 0, 0, 7); g.fill();  // 床の影
  g.fillStyle = '#9d9891'; [x + 12, x + w - 16].forEach(lx => g.fillRect(lx, fy - 8, 4, 8));                          // 脚（細い木）
  g.fillStyle = '#6a5a48'; [x + 12, x + w - 16].forEach(lx => g.fillRect(lx, fy - 8, 4, 8));
  const body = g.createLinearGradient(0, backY, 0, fy); body.addColorStop(0, '#c9c4bb'); body.addColorStop(1, '#aaa49a');
  g.fillStyle = body;
  rr(g, x + armW, backY, w - armW * 2, fy - 8 - backY, 4);                                                           // 背もたれ
  rr(g, x, seatY - 14, armW, fy - 8 - (seatY - 14), 6); rr(g, x + w - armW, seatY - 14, armW, fy - 8 - (seatY - 14), 6); // 肘掛け
  g.fillStyle = '#bdb7ad'; rr(g, x + armW + 2, seatY, w - armW * 2 - 4, 16, 4);                                      // 座面
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + armW + 2, seatY + 15, w - armW * 2 - 4, 2);
  g.fillStyle = '#d2cdc4'; rr(g, x + armW + 4, backY + 6, (w - armW * 2) / 2 - 6, seatY - backY - 8, 5); rr(g, x + w / 2 + 2, backY + 6, (w - armW * 2) / 2 - 6, seatY - backY - 8, 5); // 背クッション
  g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + armW + 4, seatY - 3, w - armW * 2 - 8, 2);
  g.fillStyle = '#7f95a8'; g.save(); g.translate(x + armW + 36, seatY - 12); g.rotate(-0.12); rr(g, -15, -15, 30, 30, 4); g.restore(); // クッション（くすんだ青）
  g.fillStyle = '#d9c8a8'; g.save(); g.translate(x + w - armW - 38, seatY - 11); g.rotate(0.1); rr(g, -14, -14, 28, 28, 4); g.restore(); // クッション（生成り）
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + armW, backY, w - armW * 2, 2);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
function layer(name, w) {
  const key = name + (w || '');
  if (LAYERS[key]) return LAYERS[key];
  let c;
  if (name.startsWith('lensbg')) { const r = +name.slice(6); c = mkLayer(2 * r, 2 * r, g => { // ハイドロコーンの表面：赤茶の焼き物に大小の穴、うっすらバイオフィルム
      const bg = g.createRadialGradient(r * 0.6, r * 0.6, 4, r, r, r * 1.2); bg.addColorStop(0, '#e2ad7c'); bg.addColorStop(1, '#b87a4b'); g.fillStyle = bg; g.fillRect(0, 0, 2 * r, 2 * r);
      let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${120 + rn() * 60},${70 + rn() * 40},${40 + rn() * 20},.35)`; g.fillRect(rn() * 2 * r, rn() * 2 * r, 1.2, 1.2); } // 粒子
      for (let i = 0; i < 26; i++) { const x = rn() * 2 * r, y = rn() * 2 * r, a = 2 + rn() * 6, b = a * (0.6 + rn() * 0.3), t = rn() * 3;
        g.fillStyle = 'rgba(90,48,22,.55)'; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill(); // 穴（菌の住みか）
        g.strokeStyle = 'rgba(255,225,190,.35)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x - 0.6, y - 0.6, a, b, t, 3.3, 5.2); g.stroke(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(120,190,170,.13)'; g.beginPath(); g.ellipse(rn() * 2 * r, rn() * 2 * r, 12 + rn() * 18, 7 + rn() * 10, rn() * 3, 0, 7); g.fill(); } // ぬめり
    }); LAYERS[key] = c; return c; }
  if (name === 'wall') c = mkLayer(W, H, (g) => {
    // モデルハウスのリビング：塗り壁調の白（グレージュ）、天井の見切り、白い幅木
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4f1ea'); gr.addColorStop(0.6, '#ebe6dd'); gr.addColorStop(1, '#e1dbd0');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,110,95'},${Math.random() * 0.05})`; const r = 0.6 + Math.random() * 1.6; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, r, 0, 7); g.fill(); } // 漆喰のざらつき
    g.fillStyle = '#d9d3c9'; g.fillRect(0, 0, W, 3); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 3, W, 5);   // 天井との見切り（廻り縁）とその影
    // 奥の壁は y=322 で床に落ちる。水槽のローボードは部屋の手前に置かれていて、その間に床が見える（奥行き）
    const FY = 322;
    g.fillStyle = '#f9f7f2'; g.fillRect(0, FY - 10, W, 10); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, FY - 12, W, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, FY - 1, W, 1); // 幅木
    // 床：ナチュラルオークのフローリング。奥ほど板が細く見える（遠近）
    const fg = g.createLinearGradient(0, FY, 0, 440); fg.addColorStop(0, '#dcc4a0'); fg.addColorStop(1, '#c8a677');
    g.fillStyle = fg; g.fillRect(0, FY, W, 440 - FY);
    let yy = FY, row = 0;
    for (const hgt of [6, 7, 8, 9, 11, 13, 15, 18, 21, 24]) {
      g.fillStyle = 'rgba(90,60,30,.18)'; g.fillRect(0, yy, W, 1);                     // 板の継ぎ目（横）
      const off = (row * 137) % 260;                                                   // 板の端（縦）は段ごとにずらす
      for (let x = off - 260; x < W; x += 260) { g.fillStyle = 'rgba(90,60,30,.16)'; g.fillRect(x, yy, 1, hgt); }
      for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(120,85,45,${0.05 + Math.random() * 0.05})`; g.lineWidth = 0.6; const y0 = yy + 1 + Math.random() * (hgt - 2); g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 50) g.lineTo(x, y0 + Math.sin(x * 0.01 + row + k) * 0.6); g.stroke(); }
      yy += hgt; row++;
    }
    const sheen = g.createLinearGradient(0, FY, 0, 440); sheen.addColorStop(0, 'rgba(255,255,255,.22)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.04)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(0, FY, W, 440 - FY);                               // 奥の床は窓明かりで白っぽく
    // ラグとソファ（水槽の向こう側、部屋の奥）
    g.fillStyle = '#e4dfd6'; g.beginPath(); g.moveTo(440, 404); g.lineTo(760, 404); g.lineTo(790, 440); g.lineTo(405, 440); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(405, 439, 385, 1);
    drawSofa(g, 468, 432);
    // フロアランプ（右奥）
    g.fillStyle = '#2d2d2f'; g.beginPath(); g.ellipse(756, 437, 11, 2.5, 0, 0, 7); g.fill(); g.fillRect(755, 322, 2, 115);
    const lg = g.createLinearGradient(740, 0, 772, 0); lg.addColorStop(0, '#f4efe4'); lg.addColorStop(0.5, '#fffdf7'); lg.addColorStop(1, '#ddd6c8');
    g.fillStyle = lg; g.beginPath(); g.moveTo(744, 296); g.lineTo(768, 296); g.lineTo(772, 324); g.lineTo(740, 324); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(740, 323, 32, 1.5);
  });
  else if (name === 'table') c = mkLayer(W, 40, (g) => {
    // ナチュラルオークのローボード（天板＋前板）。木目は淡く、艶は控えめ
    g.fillStyle = '#e3cba4'; g.fillRect(0, 0, W, 9);                                   // 天板
    const gr = g.createLinearGradient(0, 9, 0, 40); gr.addColorStop(0, '#cfae7e'); gr.addColorStop(1, '#b8945f');
    g.fillStyle = gr; g.fillRect(0, 9, W, 31);                                         // 前板
    for (let i = 0; i < 22; i++) { g.strokeStyle = `rgba(120,85,45,${0.07 + Math.random() * 0.08})`; g.lineWidth = 0.5 + Math.random() * 0.8; const y0 = 10 + Math.random() * 30; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 40) g.lineTo(x, y0 + Math.sin(x * 0.008 + i) * 1.8); g.stroke(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(140,100,55,.12)'; g.lineWidth = 0.6; const y0 = 1 + Math.random() * 7; g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 60) g.lineTo(x, y0 + Math.sin(x * 0.006 + i) * 0.8); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, W, 1.5);                   // 天板の照り
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 9, W, 1.5);                         // 天板の小口の影
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 10.5, W, 1);
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 24, W, 1); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 25, W, 1); // 引き出しの目地
  });
  else if (name === 'gravel') c = mkLayer(440, 16, (g) => {
    g.fillStyle = '#6d6255'; g.fillRect(0, 0, 440, 16);
    const cols = ['#8c8072', '#a39684', '#6e6458', '#b8ab97', '#7d6f5e', '#94897a'];
    for (let i = 0; i < 520; i++) { const x = Math.random() * 440, y = 2 + Math.random() * 14, r = 1.2 + Math.random() * 2.2; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(x, y, r * 1.2, r, Math.random() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); g.fill(); }
  });
  else if (name === 'hydro') c = mkLayer(w, 24, (g) => {
    g.fillStyle = '#5a3820'; g.fillRect(0, 0, w, 24);
    for (let row = 0; row < 5; row++) for (let i = 0; i < w / 5.8 + 1; i++) {
      const x = i * 5.8 + (row % 2) * 2.9 + (Math.random() - 0.5) * 2, y = 3 + row * 4.9 + (Math.random() - 0.5) * 1.2, r = 2.3 + Math.random() * 1.5;
      const wet = Math.random() < 0.22, dark = row >= 3;
      const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
      const base = wet ? ['#9a5a30', '#6e3a18', '#3e1f0c'] : dark ? ['#c06e36', '#96501f', '#5f2f12'] : ['#e8945a', '#b4602a', '#7a3d18'];
      gr.addColorStop(0, base[0]); gr.addColorStop(0.6, base[1]); gr.addColorStop(1, base[2]);
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = 'rgba(40,20,8,.35)'; g.beginPath(); g.arc(x + r * 0.45, y + r * 0.4, r * 0.35, 0, 7); g.fill(); // 粒の下側の陰
      if (Math.random() < 0.35) { g.fillStyle = 'rgba(60,30,10,.5)'; g.beginPath(); g.arc(x + r * 0.2, y - r * 0.1, 0.6, 0, 7); g.fill(); } // 焼き物の穴
      if (Math.random() < 0.25) { g.fillStyle = 'rgba(255,240,220,.55)'; g.beginPath(); g.arc(x - r * 0.4, y - r * 0.45, r * 0.22, 0, 7); g.fill(); } // 照り
    }
  });
  else if (name === 'vig') c = mkLayer(W, H, (g) => {
    const gr = g.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.95);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,15,5,.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  LAYERS[key] = c; return c;
}




// 水槽の質感（drawTank の中から呼ぶ）
function bubble(x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.6, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,.6)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}

// ===== 作物の「個体差」と「動き」 =====
// 本物の植物は早送りで見るとよく動く。光が当たると張りが出て葉を立て（膨圧）、暗いと葉を下げてしおれ気味になり（就眠運動）、
// 光の来る方へ体を傾け（屈光性）、伸びている先端は常にゆっくり首を振っている（回旋運動）。株ごとに葉の数・長さ・向きも少しずつ違う。
// ===== 水の循環（流れの向きが見えるように） =====
// 水中ポンプ → 立ち上がりのホース → ベッド右端の吐出口 → 粒の間を右から左へ → 左端の排水管 → 水槽へ落ちる
// 横長画面のとき、絵の左右に部屋を描き足す（壁・幅木・床・ローボード）。壁のレイヤーの端を引き伸ばすのではなく同じ配色で塗る
// サーキュレーター：ベッドの右端、壁ぎわの棚に置いた小型扇風機。羽根が回り、風の筋がベッドの上を左へ流れる
// 縦長画面のとき、絵の上に天井、下に床の手前を描き足す
// 苗：双葉と小さな本葉
// ギザギザのふちの小葉（トマト用）

// ロメインレタス：実物の生育に合わせて形を変える
//  幼苗(〜0.3) へら形の小さな葉がロゼット状にほぼ水平に広がる → 生育中(0.3〜0.7) 葉が長く立ち上がり外葉は斜めに開く
//  → 結球期(0.7〜1.1) 内葉が直立して内側へ抱き込み、白菜に似た丸い頭の「砲弾型」の半結球。外葉は濃緑、内葉は淡い黄緑
//  → 過熟(1.1〜) 頭がゆるみ、1.25〜 とう立ち（芯が伸びて開く。このときだけ先がとがる）

// バジル：つやのある丸い葉が対になって茂る
// スイスチャード：赤や黄色の茎に、しわのある濃い緑の大きな葉
// 空芯菜：中空の太い茎がしなって伸び、矢じり形の細長い葉が互い違いに付く
// クレソン：低く広がる、小さな丸い葉の茂み



// 台の上の餌袋（つまんで水槽へ）

// 手やりのとき：水面の上で手をひらいて「ぱらっ」と撒く（0.7秒）
// 株をタップしてアブラムシを取ったときの手と、はじかれて落ちる虫

// ガラスを叩いた所から広がる輪

// 葉面散布の霧

// 共通のバッジ：赤「！」＝すぐ手当て、橙「！」＝気にかけて、緑「✓」＝収穫どき
const BADGES = []; // このフレームに描いたバッジ（タップで説明を出すため）
// 株ごとの状態を見て、いちばん大事なバッジを1つ出す

// ローボードの上の観葉植物（モンステラ・白い鉢）：VGA流、平らな形に切れ込みと揺れで本物らしさを出す
// ガラスの花瓶（一輪挿し）

// ===== 流木（3本）：先細りの幹に枝・節・木目・白っぽく洗われた稜線。上面にウィローモス =====
function woodBranch(g, pts, w0, w1, dark, base, light) {
  // pts: 折れ線 [[x,y],...]。根元 w0 → 先端 w1 に細くなる。影→地→ハイライトの3層で丸みを出す
  const n = pts.length - 1;
  const seg = (ox, oy, wid, col) => { g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; g.lineWidth = Math.max(0.8, wid(t0)); g.beginPath(); g.moveTo(pts[i][0] + ox, pts[i][1] + oy); g.lineTo(pts[i + 1][0] + ox, pts[i + 1][1] + oy); g.stroke(); } };
  seg(1.5, 2, t => w0 + (w1 - w0) * t, dark);                                 // 影（右下）
  seg(0, 0, t => (w0 + (w1 - w0) * t) * 0.92, base);                        // 地
  seg(-0.6, -(w0 * 0.22), t => (w0 + (w1 - w0) * t) * 0.3, light);          // 洗われた稜線（左上）
  // 木目：長さ方向の細い筋
  g.strokeStyle = 'rgba(40,24,12,.35)'; g.lineWidth = 0.7;
  for (let k = -1; k <= 1; k++) { g.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n, wd = (w0 + (w1 - w0) * t); g.lineTo(pts[i][0] + k * wd * 0.22, pts[i][1] + k * wd * 0.2 + Math.sin(i * 2.1 + k) * 0.5); } g.stroke(); }
}
function woodKnot(g, x, y, r) {
  g.fillStyle = '#2e1b0e'; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.3, 0, 7); g.fill();
  g.strokeStyle = 'rgba(150,110,70,.5)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 1.05, 0.3, 0, 7); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.1, r * 0.45, r * 0.3, 0.3, 0, 7); g.fill();
}
function vallis(bx, by, n, maxH, time, ph) {
  for (let i = 0; i < n; i++) {
    const hgt = maxH * (0.6 + 0.4 * ((i * 0.618) % 1)), lean = (i / (n - 1) - 0.5) * 0.5, wv = Math.sin(time * 0.9 + i * 0.8 + ph);
    const g = ctx.createLinearGradient(0, by, 0, by - hgt); g.addColorStop(0, '#2f6b2a'); g.addColorStop(1, '#8cc45a');
    ctx.strokeStyle = g; ctx.lineWidth = 2.2 - (i % 2) * 0.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + (i - n / 2) * 2, by);
    for (let k = 1; k <= 6; k++) { const t = k / 6; ctx.lineTo(bx + (i - n / 2) * 2 + lean * hgt * t * t + Math.sin(t * 3 + wv) * t * t * 10 + wv * t * 4, by - hgt * t); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(bx + (i - n / 2) * 2 - 0.5, by - 4);
    for (let k = 1; k <= 6; k++) { const t = k / 6; ctx.lineTo(bx + (i - n / 2) * 2 - 0.5 + lean * hgt * t * t + Math.sin(t * 3 + wv) * t * t * 10 + wv * t * 4, by - hgt * t); }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
function anubias(bx, by, time) {
  const leaves = [[-0.9, 22, 1], [-0.35, 28, 1.1], [0.3, 26, 1.05], [0.95, 20, 0.9], [-0.1, 16, 0.7]];
  leaves.forEach(([ang, len, sc], i) => {
    const a = ang + Math.sin(time * 0.7 + i) * 0.03;
    ctx.strokeStyle = '#2b5a26'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(a) * len * 0.55, by - Math.cos(a) * len * 0.55); ctx.stroke(); // 葉柄
    ctx.save(); ctx.translate(bx + Math.sin(a) * len * 0.55, by - Math.cos(a) * len * 0.55); ctx.rotate(a); ctx.scale(sc, sc);
    const g = ctx.createLinearGradient(-7, 0, 7, 0); g.addColorStop(0, '#1f4f1e'); g.addColorStop(0.5, '#2e6e2a'); g.addColorStop(1, '#1b4419');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -10, 6.5, 11, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(190,220,160,.45)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -19); ctx.stroke();
    for (let k = 1; k < 4; k++) { ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -4 - k * 4); ctx.lineTo(5, -7 - k * 4); ctx.moveTo(0, -4 - k * 4); ctx.lineTo(-5, -7 - k * 4); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(-2.5, -12, 2, 5, 0.2, 0, 7); ctx.fill(); // 厚い葉の照り
    ctx.restore();
  });
  ctx.fillStyle = '#3d5a2a'; ctx.beginPath(); ctx.ellipse(bx, by, 5, 2.5, 0, 0, 7); ctx.fill(); // 根茎
}
// 流木の形はレイヤーに1回だけ描く（水槽幅ごと）
(function () {
  const orig = layer;
  layer = function (name, w) {
    if (!name.startsWith('wood')) return orig(name, w);
    const key = name; if (LAYERS[key]) return LAYERS[key];
    const h = 190, gnd = h - 14;
    const c = mkLayer(w, h, g => {
      const dark = '#31200f', base = '#5c3f25', light = '#9b7a52';
      // 影（砂利の上）
      g.fillStyle = 'rgba(0,0,0,.22)'; [[100, 60], [280, 34], [350, 16]].forEach(([cx, r]) => { g.beginPath(); g.ellipse(cx, gnd + 3, r, 4, 0, 0, 7); g.fill(); });
      // A: 横たわる太い幹。左が根元（太い）、右へ細く反りながら伸び、途中から上へ2本の枝
      woodBranch(g, [[40, gnd - 10], [75, gnd - 16], [110, gnd - 20], [145, gnd - 18], [175, gnd - 24], [200, gnd - 34]], 16, 5, dark, base, light);
      woodBranch(g, [[118, gnd - 20], [124, gnd - 36], [128, gnd - 52], [136, gnd - 66]], 7, 2.5, dark, base, light);
      woodBranch(g, [[128, gnd - 52], [118, gnd - 60], [112, gnd - 70]], 3, 1.2, dark, base, light);
      woodBranch(g, [[150, gnd - 18], [156, gnd - 30], [166, gnd - 40]], 5, 2, dark, base, light);
      woodBranch(g, [[46, gnd - 10], [36, gnd - 4], [30, gnd + 2]], 7, 3, dark, base, light);   // 根の切り株
      woodKnot(g, 92, gnd - 15, 3.2); woodKnot(g, 160, gnd - 21, 2.4);
      // B: 細い枝流木。右へ倒れ、先が上に跳ねる
      woodBranch(g, [[236, gnd - 4], [256, gnd - 14], [278, gnd - 22], [296, gnd - 36], [304, gnd - 54]], 9, 2.5, dark, base, light);
      woodBranch(g, [[272, gnd - 20], [284, gnd - 18], [300, gnd - 22]], 3.5, 1.4, dark, base, light);
      woodBranch(g, [[250, gnd - 12], [248, gnd - 24], [252, gnd - 32]], 3, 1.2, dark, base, light);
      woodKnot(g, 262, gnd - 17, 2);
      // C: 立った切り株。上面は白っぽく割れている
      woodBranch(g, [[348, gnd - 2], [346, gnd - 20], [350, gnd - 40]], 13, 10, dark, base, light);
      g.fillStyle = '#8b6d48'; g.beginPath(); g.ellipse(350, gnd - 40, 5.2, 2.6, 0.1, 0, 7); g.fill();
      g.strokeStyle = 'rgba(40,24,12,.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(346, gnd - 41); g.lineTo(354, gnd - 39); g.moveTo(348, gnd - 42); g.lineTo(352, gnd - 38); g.stroke();
      g.fillStyle = '#9b7a52'; g.beginPath(); g.ellipse(344, gnd - 30, 1.6, 4, 0.2, 0, 7); g.fill(); // 皮がはがれた白い部分
      // 全体に、水の中で見える緑がかった沈着
      g.fillStyle = 'rgba(60,90,50,.12)'; g.fillRect(0, gnd - 70, w, 70);
    });
    LAYERS[key] = c; return c;
  };
})();
