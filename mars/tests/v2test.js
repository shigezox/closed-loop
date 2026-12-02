const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
const lang=process.argv[2]||'ja';
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+(lang==='en'?'?lang=en':''));await p.waitForTimeout(1500);
await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';S.briefed=true;setSpeed(0);for(let i=0;i<48;i++){const B=BEDS[Math.floor(i/4)];if(!S.plants[i])plant(S,i,B.tier<2?'potato':['lettuce','basil','chard','tomato'][i%4]);}S.plants.forEach((q,i)=>{if(q)q.g=0.3+(i%9)/10;});for(let d=0;d<3;d++)for(let h=0;h<24;h++)tick(S);S.t=Math.floor(S.t/24)*24+13;setSpeed(1);renderAll(true);});
await p.waitForTimeout(1500);await p.screenshot({path:`v2_${lang}_main.png`});
const st=await p.evaluate(()=>({on:V2.on,cam:V2.cam,cw:cv.style.width,ch:cv.style.height,vw:innerWidth,vh:innerHeight}));
await p.click('#v2mon .nav.r');await p.waitForTimeout(700);await p.screenshot({path:`v2_${lang}_racks.png`});
// tap a plant on the rack camera
const pt=await p.evaluate(()=>{const B=BEDS[2];const q={x:B.x+B.w*0.125,y:B.y-12};const s=sceneToScreen(q);return [s.x,s.y]});
await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(400);const m1=await p.evaluate(()=>document.getElementById('smenu').hidden?null:document.getElementById('smenu').innerText.slice(0,60));await p.screenshot({path:`v2_${lang}_menu.png`});
await p.evaluate(()=>closeMenu());
await p.click('#v2bar [data-v2=plant]');await p.waitForTimeout(500);await p.screenshot({path:`v2_${lang}_grid.png`});
await p.click('#v2sheet [data-v2cell="9"]');await p.waitForTimeout(400);const m2=await p.evaluate(()=>document.getElementById('smenu').hidden?null:document.getElementById('smenu').innerText.slice(0,60));
await p.evaluate(()=>{closeMenu();v2SheetClose();});await p.click('#v2bar [data-v2=fish]');await p.waitForTimeout(400);await p.screenshot({path:`v2_${lang}_fish.png`});
console.log(JSON.stringify({errs,st,m1,m2}));await b.close()})();
