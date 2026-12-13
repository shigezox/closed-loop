// 前と同じに動くかの確かめ（2026-12-13）。作りを整理したときに使う。
// 使い方：cd earth && git show HEAD:earth/aquaponics.html > /tmp/old.html && python3 build_earth.py && node tests/same.js /tmp/old.html [日数]
// 前の版で据え付けまで済ませた状態を、前の版と今の版の両方に読ませ、乱数を固定・描画を止めて同じ日数だけ回し、セーブの中身を比べる。
const { chromium } = require('playwright'); const OLD = require('path').resolve(process.argv[2]), NEW = require('path').resolve(__dirname, '../aquaponics.html');
const INIT = () => { let s = 12345; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; window.requestAnimationFrame = () => 0; window.setInterval = () => 0; };
async function setupState(b) { const p = await b.newPage({viewport:{width:390,height:844}});
  await p.goto('file://'+OLD); await p.waitForTimeout(800);
  await p.evaluate(()=>{ localStorage.clear(); stageSet({cur:0,best:0}); stageNew(0); }); await p.click('#title button[data-t="go"]'); await p.waitForTimeout(400);
  await p.evaluate(()=>Object.assign(S.setup.opts,{tanks:2,bsf:true,scope:true}));
  for (let i=0;i<40;i++){ const q=await p.evaluate(()=>S.setup&&!S.setup.done?S.setup.q:'done'); if(q==='done')break;
    if(q==='wait'){await p.evaluate(()=>{for(let k=0;k<600&&S.setup.q==='wait';k++)rbStep(.5)});await p.waitForTimeout(300);continue}
    const s=q==='shell'?'#cd-ask button[data-su="shellauto"]':'#cd-ask button.go:not([disabled])'; if(await p.$(s))await p.click(s); await p.waitForTimeout(120);}
  const st = await p.evaluate(()=>JSON.stringify(S)); await p.close(); return st; }
async function run(b, html, st, days) { const p = await b.newPage({viewport:{width:390,height:844}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(INIT); await p.goto('file://'+html); await p.waitForTimeout(500);
  const r = await p.evaluate(([st,days])=>{ S = JSON.parse(st); ROBOT.q=[]; ROBOT.cur=null; for (let d=0; d<days; d++) { for (let h=0;h<24;h++) tick(S);
      for (let k=0;k<6;k++){ const a=S.rb.asks[0]; if(!a)break; ROBOT.uiKey=null; rbRender(); const b=document.querySelector('#cd-ask .opts button.go:not([disabled])')||document.querySelector('#cd-ask .opts button:not([disabled])'); if(b) b.click(); if(S.rb.asks[0]===a) S.rb.asks.shift(); } }
    return JSON.stringify(S).replace(/"savedAt":\d+/g, "\"savedAt\":0"); }, [st, days]);
  await p.close(); return { r, errs }; }
(async () => { const b = await chromium.launch(); const days = +(process.argv[3] || 120); const st = await setupState(b); console.log('据え付けた状態', JSON.parse(st).stage, JSON.parse(st).setup.done);
  const a = await run(b, OLD, st, days), a2 = await run(b, OLD, st, days), n = await run(b, NEW, st, days);
  console.log('旧どうし同じ:', a.r === a2.r);
  { const sortK = o => Array.isArray(o) ? o.map(sortK) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sortK(o[k])])) : o; console.log('並びを無視して同じ:', JSON.stringify(sortK(JSON.parse(a.r))) === JSON.stringify(sortK(JSON.parse(n.r)))); }
  if (a.r === n.r) console.log('新旧 同じ（' + a.r.length + '字）'); else { let i = 0; while (a.r[i] === n.r[i]) i++; console.log('新旧 違う 位置', i, '\n旧…' + a.r.slice(Math.max(0, i - 200), i + 120) + '\n新…' + n.r.slice(Math.max(0, i - 200), i + 120)); }
  const A = JSON.parse(a.r), N = JSON.parse(n.r); console.log('お金', Math.round(A.money), Math.round(N.money), '評判', A.rep, N.rep, '魚', A.fish.filter(f=>!f.dead).length, N.fish.filter(f=>!f.dead).length);
  console.log(a.errs, n.errs); await b.close(); })();
