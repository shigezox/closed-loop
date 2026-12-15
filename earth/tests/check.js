// 地球版の確かめ（2026-12-13）。使い方：cd earth && python3 build_earth.py && node tests/check.js
// 気候・ベッド・魚の組み合わせを4通り、それぞれ：
// ・ステージを新しく始め、据え付けの質問を進めて本編に入れるか
// ・1年進めて、エラーが出ないか／お金・評判・水が変な値になっていないか
// ・セーブして開き直し、続きから動くか
// ほかに1回だけ：決まりごとの行が全部分類に入っているか／速さの名前がかぶっていないか／ロボの画面と全景が描けるか
const { chromium } = require('playwright');
const path = require('path');
const CASES = [
  { st: 0, bed: 'media', fish: 'tilapia', house: true },
  { st: 1, bed: 'nft', fish: 'catfish', house: true },
  { st: 2, bed: 'dwc', fish: 'trout', house: true },
  { st: 0, bed: 'nft', fish: 'trout', house: true }, // 露地（ハウスなし）は今は選べない（挨拶のあと自動でハウスを建てる）
];
const fails = [];
const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };

async function play(b, c, extra) {
  const p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const name = `[${['熱帯', '温暖', '寒冷'][c.st]}・${c.bed}・${c.fish}]`;
  await p.goto('file://' + path.resolve(__dirname, '../aquaponics.html')); await p.waitForTimeout(800);
  await p.evaluate(st => { localStorage.clear(); localStorage.setItem('cl-intro-seen', '1'); stageSet({ cur: st, best: st }); stageNew(st); }, c.st); await p.waitForTimeout(300);
  await p.click('#title button[data-t="go"]'); await p.waitForTimeout(400);
  await p.evaluate(c => Object.assign(S.setup.opts, { bed: c.bed, fish: c.fish, house: c.house }), c);
  for (let i = 0; i < 40; i++) { // 据え付け：目立つ答え（カキ殻は「沈める・減ったら足す」）
    const q = await p.evaluate(() => S.setup && !S.setup.done ? S.setup.q : 'done'); if (q === 'done') break;
    if (q === 'wait') { await p.evaluate(() => { for (let k = 0; k < 600 && S.setup.q === 'wait'; k++) rbStep(0.5); }); await p.waitForTimeout(300); continue; }
    const sel = q === 'shell' ? '#cd-ask button[data-su="shellauto"]' : '#cd-ask button.go:not([disabled])';
    if (await p.$(sel)) await p.click(sel); await p.waitForTimeout(150);
  }
  ok(await p.evaluate(() => !!(S.setup && S.setup.done) && isMain(S)), name + ' 据え付けが終わって本編に入る');
  // 1年：ロボに聞かれたら、いちばん目立つ答え（緑のボタン、なければ最初のボタン）で答える。答えられない質問は捨てる
  let asked = 0, stuck = 0;
  for (let d = 0; d < 365; d++) {
    await p.evaluate(() => { for (let h = 0; h < 24; h++) tick(S); });
    for (let k = 0; k < 6; k++) {
      const id = await p.evaluate(() => { const a = S.rb.asks[0]; if (!a) return null; ROBOT.uiKey = null; rbRender(); renderAll(true); return a.id; });
      if (!id) break;
      const btn = await p.$('#cd-ask .opts button.go:not([disabled])') || await p.$('#cd-ask .opts button:not([disabled])');
      if (btn) { await btn.click().catch(() => {}); asked++; }
      if (await p.evaluate(id => S.rb.asks[0] && S.rb.asks[0].id === id, id)) { stuck++; await p.evaluate(() => S.rb.asks.shift()); }
    }
  }
  const r = await p.evaluate(() => ({ money: S.money, rep: S.rep, vol: S.vol, cap: S.cap, t: S.t, sold: (S.stats && S.stats.sold) || 0, alive: S.fish.filter(f => !f.dead).length }));
  console.log(`     ${name} 答えた ${asked}回・答えられず捨てた ${stuck}回・生きている魚 ${r.alive}匹`);
  ok(isFinite(r.money) && isFinite(r.rep) && isFinite(r.vol), `${name} 1年後の数がこわれていない（¥${Math.round(r.money)}）`);
  ok(r.rep >= 0 && r.rep <= 100, `${name} 評判が0〜100（${r.rep.toFixed(1)}）`);
  ok(r.vol > 0 && r.vol <= r.cap * 1.01, `${name} 水の量が0〜満水（${Math.round(r.vol)}／${r.cap}L）`);
  await p.evaluate(() => { renderAll(true); save(); }); await p.waitForTimeout(500);
  await p.reload(); await p.waitForTimeout(1200);
  const back = await p.evaluate(() => ({ main: isMain(S), t: S.t }));
  ok(back.main && Math.abs(back.t - r.t) < 48, `${name} 開き直すと続きから（${Math.round(back.t / 24)}日目）`);
  await p.evaluate(() => { for (let h = 0; h < 24 * 7; h++) tick(S); renderAll(true); }); await p.waitForTimeout(500);
  if (extra) await extra(p);
  ok(errs.length === 0, name + ' エラーなし' + (errs.length ? '：' + errs.slice(0, 3).join(' / ') : ''));
  await p.close();
}

(async () => {
  const b = await chromium.launch();
  for (let i = 0; i < CASES.length; i++) await play(b, CASES[i], i ? null : async p => {
    const tabs = await p.evaluate(() => { RULES2.tab = 'ほか'; const t = document.createElement('template'); t.innerHTML = rbRulesHtml(S); return [...t.content.querySelectorAll('.rr2t')].map(x => x.dataset.rr2t); });
    ok(!tabs.includes('ほか'), `決まりごとの行が全部どこかの分類に入っている（タブ：${tabs.join(' / ')}）`);
    ok(await p.evaluate(() => new Set(MAIN_SPEEDS.map(x => x[0])).size === MAIN_SPEEDS.length && new Set(MAIN_SPEEDS.map(x => x[1])).size === MAIN_SPEEDS.length), '速さの名前と速さがかぶっていない');
    const h = await p.evaluate(() => { const a = rbHtml(S); ROBOT.uiKey = null; rbRender(); return typeof a === 'string' && a.length > 50; });
    ok(h, 'ロボの画面が描ける');
    // 全景の各場所をタップしたら、その場所の線画（顕微鏡はドット絵）が開く
    const peek = await p.evaluate(() => { const L = ZEN.L || zenLayout(), out = {};
      for (const [k, x] of [['tank', L.tanks[0] + .5], ['sep', L.sep + .3], ['drum', (L.drums || [])[0] + .3], ['bed', L.beds[0] && L.beds[0].x + 1]]) { if (x == null || isNaN(x)) continue; ROBOT.peek = null; cardsCamTo('zen'); rbPeekAt(x, 100); out[k] = CARD_CAMS[CARDS.cam].id; }
      ROBOT.peek = null; cardsCamTo('zen'); return out; });
    ok(peek.tank === 'ucam' && peek.sep === 'lsep' && peek.drum === 'lchips' && peek.bed === 'lbed', `タップした場所の画面が開く（${JSON.stringify(peek)}）`);
    // 記録・設定の画面のボタンを一通り押す（押してもエラーが出ないか）
    for (const sel of ['[data-cd="rec"]', '[data-a="recview"]', '[data-a="finrange"]', '[data-a="snd"]', '[data-a="snd"]', '[data-cd="set"]', '[data-a="reset"]', '[data-a="cancel"]']) {
      for (const el of (await p.$$(sel + ':visible')).slice(0, 8)) { await el.click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(150); } }
    await p.evaluate(() => closeSheets());
    ok(await p.evaluate(() => isMain(S) && S.t > 24 * 300), '記録・設定のボタンを押しても、続きのまま（やり直しは「やめる」で取り消し）');
    await p.evaluate(() => { setSpeed(FF * 9); S.rb.asks.length = 0; }); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => S.t > 0), '9×で動かしても止まらない');
  });
  await b.close(); console.log(fails.length ? `\n${fails.length}件 だめ` : '\n全部 ok'); process.exit(fails.length ? 1 : 0);
})();
