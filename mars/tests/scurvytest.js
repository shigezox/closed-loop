const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(700);
const r=await p.evaluate(()=>{S=newGame();S.briefed=true;setSpeed(0);for(let d=0;d<40;d++)for(let h=0;h<24;h++)tick(S);vitOf(S).store=0;vitOf(S).sev=0.97;for(let d=0;d<5&&!S.gameOver;d++)for(let h=0;h<24;h++)tick(S);return {go:S.gameOver&&S.gameOver.kind,h:document.querySelector('#gameover h1')&&document.querySelector('#gameover h1').innerText,picker:Object.keys(PLANT).join(',')};});
await p.waitForTimeout(300);await p.screenshot({path:'scurvy.png'});console.log(JSON.stringify({errs,r}));await b.close()})();
