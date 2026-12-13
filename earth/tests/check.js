// 地球版の確かめ（2026-12-13）。使い方：cd earth && python3 build_earth.py && node tests/check.js
// ・ページを開いてエラーが出ないか
// ・ステージ1を新しく始め、据え付けの質問を全部いちばん目立つ答えで進めて、本編に入れるか
// ・1年進めて、エラーが出ないか／お金・評判・水が変な値になっていないか
// ・決まりごとの行が全部、分類（RR_GROUPS）のどこかに入っているか／速さの名前がかぶっていないか
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = [], fails = [];
  p.on('pageerror', e => errs.push(e.message));
  const ok = (cond, what) => { console.log((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) fails.push(what); };
  await p.goto('file://' + path.resolve(__dirname, '../aquaponics.html')); await p.waitForTimeout(1000);
  ok(errs.length === 0, '開いてエラーなし');
  await p.evaluate(() => { stageSet({ cur: 0, best: 0 }); stageNew(0); }); await p.waitForTimeout(300);
  await p.click('#title button[data-t="go"]'); await p.waitForTimeout(500);
  for (let i = 0; i < 40; i++) { // 据え付け：目立つ答え（カキ殻は「沈める・減ったら足す」）
    const q = await p.evaluate(() => S.setup && !S.setup.done ? S.setup.q : 'done'); if (q === 'done') break;
    if (q === 'wait') { await p.evaluate(() => { for (let k = 0; k < 600 && S.setup.q === 'wait'; k++) { rbStep(0.5); } }); await p.waitForTimeout(300); continue; }
    const sel = q === 'shell' ? '#cd-ask button[data-su="shellauto"]' : '#cd-ask button.go:not([disabled])';
    if (await p.$(sel)) await p.click(sel); await p.waitForTimeout(150);
  }
  ok(await p.evaluate(() => !!(S.setup && S.setup.done) && isMain(S)), '据え付けが終わって本編に入る');
  const r = await p.evaluate(() => { const n0 = S.fish.length; for (let d = 0; d < 365; d++) { for (let h = 0; h < 24; h++) { tick(S); } S.rb.asks = []; }
    return { money: S.money, rep: S.rep, vol: S.vol, cap: S.cap, fish: S.fish.filter(f => !f.dead).length, n0 }; });
  ok(isFinite(r.money), `1年後のお金が数（¥${Math.round(r.money)}）`); ok(r.rep >= 0 && r.rep <= 100, `評判が0〜100（${r.rep.toFixed(1)}）`);
  ok(r.vol > 0 && r.vol <= r.cap * 1.01, `水の量が0〜満水（${Math.round(r.vol)}／${r.cap}L）`);
  await p.evaluate(() => { renderAll(true); }); await p.waitForTimeout(800);
  const rows = await p.evaluate(() => { RULES2.tab = 'ほか'; const el = document.getElementById('cd-rules'); if (el) el._k = null; const t = document.createElement('template'); t.innerHTML = rbRulesHtml(S); return [...t.content.querySelectorAll('.rr2t')].map(b => b.dataset.rr2t); });
  ok(!rows.includes('ほか'), `決まりごとの行が全部どこかの分類に入っている（タブ：${rows.join(' / ')}）`);
  ok(await p.evaluate(() => new Set(MAIN_SPEEDS.map(x => x[0])).size === MAIN_SPEEDS.length && new Set(MAIN_SPEEDS.map(x => x[1])).size === MAIN_SPEEDS.length), '速さの名前と速さがかぶっていない');
  ok(errs.length === 0, 'ここまでエラーなし' + (errs.length ? '：' + errs.slice(0, 3).join(' / ') : ''));
  await b.close(); console.log(fails.length ? `\n${fails.length}件 だめ` : '\n全部 ok'); process.exit(fails.length ? 1 : 0);
})();
