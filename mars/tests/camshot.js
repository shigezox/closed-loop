const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(600);await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(1);VIEW.userLeft=-700;fit();});await p.waitForTimeout(2500);await p.screenshot({path:'cam.png'});
await p.screenshot({path:'cam_zoom.png',clip:{x:600,y:40,w:0,h:0,width:680,height:260}});console.log(JSON.stringify(errs));await b.close()})();
