const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';});
await p.click('#v2bar [data-v2=plant]');await p.waitForTimeout(300);await p.click('#v2sheet [data-v2cell="20"]');await p.waitForTimeout(400);
await p.evaluate(()=>{document.getElementById('picker').scrollTop=600;});await p.waitForTimeout(200);
await p.screenshot({path:'picker.png'});
const vis=await p.evaluate(()=>{const btn=document.querySelector('#picker [data-a=pickclose]');const r=btn.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {btnTop:Math.round(r.top),onTop:el===btn,barVisible:document.elementFromPoint(40,innerHeight-20).closest('#v2bar')!==null};});
await p.click('#picker [data-a=pickclose]');await p.waitForTimeout(200);const closed=await p.evaluate(()=>document.getElementById('picker').hidden);
// reopen and close via bar button
await p.click('#v2sheet [data-v2cell="20"]');await p.waitForTimeout(300);await p.click('#v2bar [data-v2=fish]');await p.waitForTimeout(200);const closed2=await p.evaluate(()=>document.getElementById('picker').hidden);
// plant through picker
await p.click('#v2bar [data-v2=plant]');await p.waitForTimeout(300);await p.click(`#v2sheet [data-v2cell="12"]`);await p.waitForTimeout(300);await p.click(`#picker [data-a=plantSp][data-id=potato]`);await p.waitForTimeout(300);
const planted=await p.evaluate(()=>[S.plants[12]&&S.plants[12].sp,document.getElementById('picker').hidden]);
console.log(JSON.stringify({errs,vis,closed,closed2,planted}));await b.close()})();
