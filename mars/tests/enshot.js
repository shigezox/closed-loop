const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'?lang=en');await p.waitForTimeout(700);await p.evaluate(()=>{S=newGame();S.briefed=true;save();const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);for(let i=0;i<48;i++){const B=BEDS[Math.floor(i/4)];if(!S.plants[i])plant(S,i,B.tier<2?'potato':'lettuce');}S.plants.forEach((q,i)=>{if(q)q.g=0.3+(i%7)/10;});renderAll(true);openSheet('todo');});
await p.waitForTimeout(400);await p.screenshot({path:'en_todo.png'});
await p.evaluate(()=>{openSheet('tank');renderAll(true);});await p.waitForTimeout(300);await p.screenshot({path:'en_tank.png'});
await p.evaluate(()=>{openSheet('shop');renderAll(true);});await p.waitForTimeout(300);await p.screenshot({path:'en_shop.png'});
await p.evaluate(()=>{closeSheets();tierMenu(1,{x:600,y:380});});await p.waitForTimeout(300);await p.screenshot({path:'en_tier.png'});
const jp=await p.evaluate(()=>{const re=/[぀-ヿ一-鿿]/;const out=[];for(const sel of ['#sheet-todo','#sheet-tank','#sheet-shop','#sheet-rec','#dock','#top','#smenu']){const el=document.querySelector(sel);if(!el)continue;const t=el.innerText||'';const lines=t.split('\n').filter(l=>re.test(l));if(lines.length)out.push([sel,lines.slice(0,8)]);}return out;});
console.log(JSON.stringify({errs,jp}));await b.close()})();
