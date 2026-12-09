// ===== 人（自分）— 場面の中で作業する姿のドット絵（2026-12-09） =====
// 顔は見せない（横顔の輪郭だけ）。作業着・ゴム長・黄色い手袋。pose: walk / crouch / reach / carry / stand
// R＝四角を塗る関数、x＝足もとの中心、y＝足もとの高さ、dir＝1で右向き。opts.hand＝手の先に持つ物を描く関数（手の位置を受け取る）
const HUM = { skin: ['#94644f', '#c08b6c', '#d9a989'], hair: '#1c1a1e', jk: ['#26332b', '#34473a', '#4a6250'], pt: ['#1f2740', '#2e3a5c', '#44557d'], boot: ['#121416', '#22262a'], glove: ['#a07c2e', '#d8b552'], cap: ['#5a2f24', '#8f3e2c'] };
function humanDraw(R, x, y, pose, t, dir, opts) {
  opts = opts || {}; dir = dir || 1;
  const P = (dx, dy, w, h, c) => R(dir > 0 ? x + dx : x - dx - w, y + dy, w, h, c); // dx は体の前向きを正に
  const walk = pose === 'walk' || pose === 'carry' ? Math.sin(t * 8) : 0, s = walk > 0 ? 1 : -1, sw = Math.round(Math.abs(walk) * 2) * s;
  let hand = null;
  if (pose === 'crouch' || pose === 'reach') {
    // しゃがむ：かかとに腰を落とし、膝は前、背中は丸く前へ
    P(-5, -5, 7, 5, HUM.boot[0]); P(2, -5, 7, 5, HUM.boot[1]);
    P(-5, -14, 6, 9, HUM.pt[0]); P(-3, -16, 14, 6, HUM.pt[1]); P(-3, -16, 14, 1, HUM.pt[2]); // すね・もも
    P(-6, -34, 13, 19, HUM.jk[1]); P(-6, -34, 3, 19, HUM.jk[0]); P(4, -33, 3, 16, HUM.jk[2]); // 背中（丸い）
    P(0, -45, 10, 11, HUM.skin[1]); P(0, -45, 10, 4, HUM.hair); P(-1, -43, 3, 6, HUM.hair); P(9, -40, 1, 2, HUM.skin[0]); // 頭（後ろ寄り）
    P(-1, -47, 12, 3, HUM.cap[1]); P(9, -45, 4, 1, HUM.cap[0]); // 帽子のつば
    const reach = pose === 'reach' ? 6 + Math.round(Math.sin(t * 3) * 1) : 2;
    P(5, -31, 4 + reach, 4, HUM.jk[2]); P(9 + reach, -31, 4, 4, HUM.glove[1]); hand = [9 + reach + 2, -29];
  } else {
    // 立ち・歩き：脚を交互に、腕を振る
    P(-4 + sw, -5, 7, 5, HUM.boot[0]); P(1 - sw, -5, 7, 5, HUM.boot[1]);
    P(-3 + sw, -30, 6, 25, HUM.pt[0]); P(1 - sw, -30, 6, 25, HUM.pt[1]); P(1 - sw, -30, 1, 25, HUM.pt[2]);
    P(-5, -52, 14, 23, HUM.jk[1]); P(-5, -52, 3, 23, HUM.jk[0]); P(8, -50, 1, 20, HUM.jk[2]);
    P(-1, -64, 10, 12, HUM.skin[1]); P(-1, -64, 10, 4, HUM.hair); P(-2, -62, 3, 7, HUM.hair); P(8, -59, 1, 2, HUM.skin[0]);
    P(-2, -66, 12, 3, HUM.cap[1]); P(8, -64, 4, 1, HUM.cap[0]);
    if (pose === 'carry') { P(3, -48, 4, 20, HUM.jk[2]); P(3, -28, 4, 4, HUM.glove[1]); hand = [5, -25]; } // 腕を下ろして物を提げる
    else if (pose === 'pour') { P(5, -48, 12, 4, HUM.jk[2]); P(16, -49, 4, 4, HUM.glove[1]); hand = [18, -47]; } // 前へ差し出す
    else { P(1 - sw, -48, 4, 18, HUM.jk[2]); P(1 - sw, -30, 4, 4, HUM.glove[1]); hand = [3 - sw, -27]; }
  }
  if (opts.hand && hand) opts.hand(dir > 0 ? x + hand[0] : x - hand[0], y + hand[1]);
}
