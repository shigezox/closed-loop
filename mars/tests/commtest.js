const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(700);await p.evaluate(()=>{S=newGame();S.briefed=true;save();const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);for(let h=0;h<30;h++)tick(S);S.feederStock=0;for(let h=0;h<6;h++)tick(S);openSheet('todo');renderAll(true);});
await p.waitForTimeout(400);await p.screenshot({path:'comms.png'});
const r=await p.evaluate(()=>({q:S.comms.q.map(m=>[m.sol,+(m.at-m.sent).toFixed(1),m.t.slice(0,30),m.at<=S.t]),txt:document.getElementById('todoList').innerText.slice(0,500)}));
console.log(JSON.stringify({errs,r},null,0).slice(0,1500));await b.close()})();
