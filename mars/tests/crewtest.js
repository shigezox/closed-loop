const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(700);
const n=await p.evaluate(()=>{S=newGame();S.briefed=true;save();const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);let cnt=0;const _p=CREW_Q.push.bind(CREW_Q);for(let d=0;d<200;d++)for(let h=0;h<24;h++){tick(S); if(h===9&&d%2===0){for(let b2=0;b2<12;b2++){if(tierReady(b2).length)tierHarvest(S,b2);tierPlant(S,b2,BEDS[b2].tier<2?'potato':'chard');}}}
 const all=CREW_Q.slice(); return {queued:all.length,sample:all.slice(0,30).map(m=>m.sol+' '+m.who+' '+m.mood+' '+m.text)};});
await p.waitForTimeout(1500);await p.screenshot({path:'crew_msg.png'});
await p.evaluate(()=>{CREW_Q.length=0;CREW_UI.busy=false;S.rations.deficit=FOOD.fatKcalPerKg*4*9;crewSay(S,'mo','話す回数が減った。それも記録しておく。','We talk less now.','grim');});await p.waitForTimeout(3200);await p.screenshot({path:'crew_msg2.png',clip:{x:60,y:560,width:560,height:160}});
console.log(JSON.stringify({errs,n}));await b.close()})();
