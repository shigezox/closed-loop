// ===== お客さんのひとこと（2026-12-12）=====
// 出来を感じる手がかり。買った物の品質・前に買ったときとの違い・棚が空っぽ、から短く静かに言う。記録に「お客さん「…」」で残る
// ロボと違って、お客さんは感想を言ってよい。言い方は冷たく静かに（感嘆符なし・短く）。出しすぎない：だいたい半日に1回まで
const VOICE = {
  hi: ['{v}、重い。', '{v}、しっかりしてる。', '葉の色が濃い。', '{v}、香りが残ってる。', 'ここのは、ちがう。', 'また来ます。'],
  ok: ['{v}、ひとつ。', 'いつもの{v}。', '{v}、ください。', 'ふつうに、いい。'],
  lo: ['{v}、少しくたっとしてる。', '{v}、元気がない。', 'これで、この値段か。', '…まあ、いいか。'],
  up: ['{v}、前より、いい。', '先週のより、重い。'],
  down: ['{v}、前のほうがよかった。', '最近、しおれてる。'],
  fruit: { hi: ['{v}、甘い。', '{v}、色がいい。'], lo: ['{v}、水っぽい。'] },
  fish: ['大きいね。', '身が締まってそう。', '一匹、ください。'],
  empty: ['今日は、ないのか。', '…また来ます。', '棚、空いてるね。'],
};
function voicePick(a) { return a[Math.floor(Math.random() * a.length)]; }
function voiceSay(S2, U, msg) { U.voiceT = S2.t; addLog(S2, `お客さん「${msg}」`, 'info'); }
{ const _c = uriCustomer; uriCustomer = function (S2, U) {
  const before = new Map(U.stock.map(l => [l, l.n])), fish0 = U.day.fish, miss0 = U.day.miss;
  const r = _c.apply(this, arguments);
  try {
    if (!isMain(S2)) return r;
    const quiet = S2.t - (U.voiceT ?? -1e9) < 12;
    if (U.day.miss > miss0) { if (S2.t - (U.emptyT ?? -1e9) >= 24 * 4 && !quiet && Math.random() < 0.3) { U.emptyT = S2.t; voiceSay(S2, U, voicePick(VOICE.empty)); } /* 空っぽの声は4日に1回まで */ return r; }
    let lot = null; for (const [l, n] of before) if (l.n < n) { lot = l; break; }
    if (!lot && U.day.fish > fish0) { if (!quiet && Math.random() < 0.15) voiceSay(S2, U, voicePick(VOICE.fish)); return r; }
    if (!lot) return r;
    const sp = lot.sp, P = PLANT[sp], q = lot.q, v = P.short, M = U.voiceQ || (U.voiceQ = {}), prev = M[sp];
    M[sp] = prev == null ? q : prev * 0.8 + q * 0.2; // 前に買ったときの品質（ゆっくり追う）
    if (quiet || Math.random() > 0.2) return r;
    let L;
    if (prev != null && q - prev >= 10) L = VOICE.up; else if (prev != null && prev - q >= 10) L = VOICE.down;
    else if (P.type === 'fruit') L = q >= 85 ? VOICE.fruit.hi : q < 72 ? VOICE.fruit.lo : VOICE.ok;
    else L = q >= 85 ? VOICE.hi : q < 72 ? VOICE.lo : VOICE.ok;
    voiceSay(S2, U, voicePick(L).replace('{v}', v));
  } catch (e) { }
  return r; }; }
