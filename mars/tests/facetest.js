const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [n,dev] of [['phone',devices['iPhone 13']],['pc',{viewport:{width:1280,height:720}}]]){const ctx=await b.newContext(dev);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';S.briefed=true;setSpeed(0);S.t=Math.floor(S.t/24)*24+13;});await p.waitForTimeout(800);
await p.screenshot({path:`face_${n}_ok.png`});
await p.evaluate(()=>{S.rations.deficit=FOOD.fatKcalPerKg*4*9;S.vit.sev=0.5;S.vit.store=0;crewSay(S,'fe','手が震えて配線が見えない。','My hands shake.','grim');});await p.waitForTimeout(1500);
await p.screenshot({path:`face_${n}_bad.png`});
await p.click('#crewbar [data-crew="2"]');await p.waitForTimeout(300);const info=await p.evaluate(()=>document.getElementById('smenu').innerText.slice(0,120));
console.log(n,JSON.stringify({errs,info,place:await p.evaluate(()=>document.getElementById('crewbar').parentNode.id||document.getElementById('crewbar').parentNode.className)}));await ctx.close();}
await b.close()})();
