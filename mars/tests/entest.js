const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'?lang=en');await p.waitForTimeout(600);await p.evaluate(()=>{S=newGame();save();showBriefing(true);});await p.waitForTimeout(300);await p.screenshot({path:'brief_en.png'});
const t=await p.evaluate(()=>document.getElementById('briefing').innerText.slice(0,200));
await p.click('#briefing [data-go=start]');await p.evaluate(()=>{tierMenu(1,{x:600,y:380});});const m=await p.evaluate(()=>document.getElementById('smenu').innerText.slice(0,160));
console.log(JSON.stringify({errs,t,m,lang:await p.evaluate(()=>LANG)}));await b.close()})();
