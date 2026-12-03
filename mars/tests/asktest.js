const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.addInitScript(()=>{try{localStorage.clear()}catch(e){}});await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.click('[data-go="start"]');await p.waitForTimeout(1500);
const log=[];const ans=async(k)=>{const q=await p.evaluate(()=>S.ask&&S.ask.cur&&S.ask.cur.id);if(!q)return null;const t=await p.evaluate(()=>document.querySelector('#askcard .tx').textContent);await p.click(`#askcard .op[data-k="${k}"]`);await p.waitForTimeout(200);log.push(q+':'+k);return q;};
await p.screenshot({path:'../ask1.png'});
await ans(1);await p.waitForTimeout(800);await ans(2);await p.waitForTimeout(800);await ans(1);await p.waitForTimeout(800);await ans(1);await p.screenshot({path:'../ask1b.png'});
const st=await p.evaluate(()=>({plants:S.plants.map(x=>x?x.sp[0]:'.').join(''),heat:S.heaterSet,fg:S.feederG,speed,led:[S.ledFrom,S.ledTo]}));
// 次のメッセージまで進む：何度か
for(let i=0;i<25;i++){const cur=await p.evaluate(()=>S.ask.cur&&S.ask.cur.id);if(cur){await ans(cur==='sludge'?2:0);continue;}
  await p.click('#asknext');await p.waitForFunction(()=>speed!==24||S.gameOver,null,{timeout:60000}).catch(()=>{});await p.waitForTimeout(300);
  const s=await p.evaluate(()=>({sol:solOf(S),cur:S.ask.cur&&S.ask.cur.id,sp:speed}));log.push(JSON.stringify(s)); if(i===6)await p.screenshot({path:'../ask2.png'});}
const end=await p.evaluate(()=>({sol:solOf(S),done:Object.keys(S.ask.done),w:S.weather,kg:typeof crewLoss==='function'?crewLoss(S):0,chain:S.chain.filter(c=>c.kind==='act').map(c=>c.sol+' '+c.msg).slice(-12)}));
console.log(JSON.stringify({errs,st,end},null,1));console.log(log.join('\n'));await b.close()})();
