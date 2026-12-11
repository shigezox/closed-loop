// ===== ゲームオーバーの1枚絵と原因の分析（2026-12-11）=====
// 絵：本物の全景を夜の暗さにして、ロボのまわりだけを切り出す。電気は止まり、残った小さな灯りの中でロボがうつむいて立つ。
// 分析：出ていったお金の内訳・入ったお金・魚が死んだ理由・野菜と売り場・評判を並べ、大きかったものから順に一言ずつ。
// 死んだ理由を数えておく（分析で使う）
{ const _f = fishDeathReason; fishDeathReason = function (S2, ...a) { const r = _f(S2, ...a), k = String(r).split(/[（。]/)[0]; (S2.dwhy = S2.dwhy || {})[k] = (S2.dwhy[k] || 0) + 1; return r; }; }
// 暗さ：ゲームオーバーの後は夜の色にする
{ const _tw = zenTwilight; zenTwilight = function (S2, wet) { _tw(S2, wet); if (S2 && S2.over) { ZG.n = 1; ZG.w = 0; ZG.c = 0; ZG.ph = 'night'; } }; }
{ const _l = ledActive; ledActive = function (S2) { return S2 && S2.over ? false : _l(S2); }; } // 電気代が払えず育成灯は消えている
{ const _b = bedLedOn; bedLedOn = function (S2, i) { return S2 && S2.over ? false : _b(S2, i); }; }
const GO = { raf: 0 };
function goPose() { ROBOT.q.length = 0; ROBOT.cur = null; ROBOT.x = rbTankX() + 0.15; ROBOT.dir = -1; ROBOT.pose = 'idle'; ROBOT.look = { mode: 'side', tilt: 1, until: Infinity }; ROBOT.follow = Date.now() + 1e9; }
function goLoop() {
  const cv = document.getElementById('gocv'); if (!cv || document.getElementById('stover').hidden) { GO.raf = 0; return; }
  if (ZEN.off && ZEN.off.width) { const g = cv.getContext('2d'), M = ZEN.M, cx = Math.round((ROBOT.x || 4) * M), w = cv.width, h = cv.height, sx = Math.max(0, Math.min(ZEN.off.width - w, cx - Math.round(w * 0.55)));
    g.imageSmoothingEnabled = false; g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h); g.drawImage(ZEN.off, sx, ZEN.off.height - h, w, h, 0, 0, w, h);
    g.fillStyle = 'rgba(2,4,10,0.55)'; g.fillRect(0, 0, w, h); // 電気の止まった夜
    { const ex = cx - sx, ey = h - 75, gl = g.createRadialGradient(ex, ey, 0, ex, ey, 26), k = 0.22 + 0.04 * Math.sin(performance.now() / 900); // ロボの目の灯りだけが残る
      gl.addColorStop(0, `rgba(150,210,255,${k})`); gl.addColorStop(1, 'rgba(150,210,255,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.fillRect(ex - 26, ey - 26, 52, 52); g.globalCompositeOperation = 'source-over'; }
    // まわりを暗く（端ほど黒い）
    const vg = g.createRadialGradient(cx - sx, h * 0.62, 8, cx - sx, h * 0.62, w * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = vg; g.fillRect(0, 0, w, h); }
  GO.raf = requestAnimationFrame(goLoop);
}
{ const _o = stageOver; stageOver = function (why) { _o(why); try { goPose();
  const el = document.getElementById('stover'), r = el.querySelector('.robo'); if (r) { const c = document.createElement('canvas'); c.id = 'gocv'; c.width = 168; c.height = 112; c.style.cssText = 'width:min(92vw,504px);aspect-ratio:3/2;image-rendering:pixelated;display:block;margin:0 auto 18px;border-radius:6px;background:#05070a'; r.replaceWith(c); }
  if (!GO.raf) GO.raf = requestAnimationFrame(goLoop); } catch (e) { console.warn(e); } }; }

// ---- 原因の分析 ----
const GO_OUT = Object.assign({ tour: '見学・研修' }, LEDGER.out), GO_IN = Object.assign({ tour: '見学・研修' }, LEDGER.in);
function goLed() { const t = {}; const add = L => { for (const k in L || {}) t[k] = (t[k] || 0) + L[k]; }; (S.years || []).forEach(y => add(y.led)); if (S.yr) add(S.yr.led); return t; } // ステージを始めてからの合計
function goWhy() {
  const led = goLed(), yen = v => '¥' + Math.round(Math.abs(v)).toLocaleString();
  const outs = Object.entries(led).filter(([k, v]) => v < 0 && k !== 'fund').sort((a, b) => a[1] - b[1]), outT = outs.reduce((t, [, v]) => t - v, 0);
  const ins = Object.entries(led).filter(([k, v]) => v > 0 && k !== 'fund').sort((a, b) => b[1] - a[1]), inT = ins.reduce((t, [, v]) => t + v, 0);
  const days = Math.max(1, Math.floor((S.t - (S.mainT0 || 0)) / 24)), mon = days / 30.4;
  const kit = S.kit || 0, run = outs.filter(([k]) => k !== 'equip' && k !== 'life').reduce((t, [, v]) => t - v, 0);
  const lines = []; // 大きかったことから順に、事実だけ
  lines.push(`${Math.floor(days / 365)}年${Math.floor(days % 365 / 30.4)}か月で、入ったお金 ${yen(inT)}、出ていったお金 ${yen(outT)}（ほかに始めの設備 ${yen(kit)}）。`);
  lines.push(`月にならすと、入ったお金 ${yen(inT / mon)}、毎月かかるお金（電気・水道・餌・種・地代など）${yen(run / mon)}。`);
  if (outs[0]) lines.push(`出ていったお金でいちばん大きかったのは「${GO_OUT[outs[0][0]] || outs[0][0]}」で、全体の${Math.round(-outs[0][1] / Math.max(1, outT) * 100)}%。`);
  const dead = S.stats.deaths || 0, dw = Object.entries(S.dwhy || {}).sort((a, b) => b[1] - a[1]);
  if (dead) lines.push(`死なせた魚は${dead}匹。${dw.length ? 'いちばん多かった原因は「' + dw[0][0] + '」（' + dw[0][1] + '匹）。' : ''}`);
  const U = S.uri; if (U) lines.push(`売り場で売った野菜は${U.n || 0}点、評判は最後に${Math.round(S.rep)}、並べた野菜の品質はならして${Math.round(U.qa || 0)}。`);
  if (S.tour && (S.tour.n.kengaku || S.tour.n.kenshu)) lines.push(`見学${S.tour.n.kengaku}回・研修${S.tour.n.kenshu}回で ${yen(S.tour.yen)}。`);
  const bar = (L, tot, names, cls) => L.slice(0, 6).map(([k, v]) => { const p = Math.abs(v) / Math.max(1, tot); return `<div class="gob"><span>${names[k] || k}</span><i class="${cls}" style="width:${Math.max(2, Math.round(p * 100))}%"></i><b>${yen(v)}</b></div>`; }).join('');
  const bad = (S.log || []).filter(l => l.kind === 'bad').slice(0, 8), T = stageTotals();
  const el = document.getElementById('stover');
  el.innerHTML = `<style>#stover .gob{display:grid;grid-template-columns:7.5em 1fr 6.5em;gap:6px;align-items:center;font-size:12px;margin:3px 0}#stover .gob i{display:block;height:8px;border-radius:2px;background:#c55a4a}#stover .gob i.in{background:#6aa86a}#stover .gob b{font-weight:400;text-align:right;color:#cfd6da}#stover ol{padding-left:1.3em;line-height:1.7}</style>
  <div class="in">
    <h1 style="font-size:22px;letter-spacing:.1em">原因</h1>
    <ol>${lines.map(s => `<li>${s}</li>`).join('')}</ol>
    <div class="stgl">出ていったお金</div>${bar(outs, outT, GO_OUT, 'out')}
    <div class="stgl">入ったお金</div>${ins.length ? bar(ins, inT, GO_IN, 'in') : '<p>ありません。</p>'}
    ${dw.length ? `<div class="stgl">魚が死んだ理由</div>${bar(dw.map(([k, n]) => [k, n]), dead, {}, 'out').replace(/¥/g, '').replace(/<\/b>/g, '匹</b>')}` : ''}
    <div class="nums" style="margin-top:10px">
      <span class="k">亜硝酸が高かった日 / アンモニアが出た日</span><span class="v">${T.no2Days}日 / ${T.nh3Days}日</span>
      <span class="k">水温30℃超 / 12℃未満の日</span><span class="v">${T.hotDays}日 / ${T.coldDays}日</span>
    </div>
    ${bad.length ? `<div class="stgl">最後のころの出来事</div><ul>${bad.map(l => `<li><small style="color:#8fa0a6">${l.at}</small>　${l.msg}</li>`).join('')}</ul>` : ''}
    <button class="go" data-o="again">もう一度　${stageName(S.stageN || 0)}</button></div>`;
  el.scrollTop = 0;
}
stageWhy = goWhy;
