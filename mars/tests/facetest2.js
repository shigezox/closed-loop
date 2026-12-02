const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext(devices['iPhone 13']);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';S.briefed=true;setSpeed(0);CREW_Q.length=0;CREW_UI.busy=false;S.rations.deficit=FOOD.fatKcalPerKg*4*8;S.vit.sev=0.4;S.vit.store=0;crewSay(S,'fe','手が震えて配線が見えない。','My hands shake.','grim');});
await p.waitForTimeout(700);await p.screenshot({path:'face_msg_a.png'});await p.waitForTimeout(160);await p.screenshot({path:'face_msg_b.png'});
const r=await p.evaluate(()=>({bar:!!document.getElementById('crewbar'),tiles:document.querySelectorAll('#v2g button').length}));
console.log(JSON.stringify({errs,r}));await b.close()})();
