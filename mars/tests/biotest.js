const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(700);
await p.evaluate(()=>{S=newGame();S.briefed=true;save();const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);for(let d=0;d<30;d++)for(let h=0;h<24;h++)tick(S);vacuumGravel(S);bioLoad(S,'sludge');bioLoad(S,'feces');bioToggle(S);for(let d=0;d<10;d++)for(let h=0;h<24;h++)tick(S);S.t=Math.floor(S.t/24)*24+7;VIEW.userLeft=-99999;fit();});
await p.waitForTimeout(800);
const pt=await p.evaluate(()=>{const r=cv.getBoundingClientRect();const TW=W+2*VIEW.mx, TH=H+VIEW.my+VIEW.myB;const x=BIOR.x+40,y=BIOR.y+90;return [r.left+(x+VIEW.mx)/TW*r.width, r.top+(y+VIEW.my)/TH*r.height]});
await p.screenshot({path:'bio.png'});await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(300);
const menu=await p.evaluate(()=>document.getElementById('smenu').innerText);await p.screenshot({path:'bio_menu.png'});
console.log(JSON.stringify({errs,menu,bio:await p.evaluate(()=>({kg:S.bio.kg.toFixed(1),ready:S.bio.readyP.toFixed(0),P:Pc(S).toFixed(1)}))}));await b.close()})();
