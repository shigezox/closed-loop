const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')errs.push(m.text())});
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(600);await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(800);
const r=await p.evaluate(()=>{setSpeed(0);const t0=performance.now();
  // 下手な手：餌をどっさり、何も植えない、魚を食べない → 時間を進める
  for(let d=0;d<100;d++){for(let h=0;h<24;h++){tick(S);} if(d%3===0) feed(S,5); }
  // 乗員の体重を限界近くまで落として、崩れを早送り
  S.rations.deficit = FOOD.fatKcalPerKg*MARS_ECON.crew*13.5;
  for(let d=0;d<40 && !S.gameOver;d++){for(let h=0;h<24;h++)tick(S);}
  return {ms:Math.round(performance.now()-t0),go:S.gameOver&&{kind:S.gameOver.kind,sol:S.gameOver.sol,alts:S.gameOver.alts},chain:S.chain.length,snaps:(S.snaps||[]).map(s=>s.sol),fish:S.fish.filter(f=>!f.dead).length};});
await p.waitForTimeout(500);await p.screenshot({path:'gameover.png'});
const txt=await p.evaluate(()=>{const e=document.getElementById('gameover');return e?e.innerText.slice(0,1400):'none'});
console.log(JSON.stringify({errs,r}));console.log(txt);await b.close()})();
