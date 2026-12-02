const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13 landscape']});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')errs.push(m.text())});
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1500);
await p.evaluate(()=>{const e=document.getElementById('briefing');if(e)e.style.display='none';});await p.screenshot({path:'z0.png'});
const info=await p.evaluate(()=>({vw:innerWidth,vh:innerHeight,scale:VIEW.scale.toFixed(2)}));
for(const k of ['water','eclss','cam']){await p.evaluate(k=>zoomOpen(k),k);await p.waitForTimeout(600);await p.screenshot({path:`z_${k}.png`});await p.evaluate(()=>zoomClose());}
// tap on water board via real tap
const pt=await p.evaluate(()=>{const r=cv.getBoundingClientRect();const TW=W+2*VIEW.mx, TH=H+VIEW.my+VIEW.myB;const x=BOARD.water.x+60,y=BOARD.water.y+60;return [r.left+(x+VIEW.mx)/TW*r.width, r.top+(y+VIEW.my)/TH*r.height]});
await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(400);const open=await p.evaluate(()=>ZOOM.key);
console.log(JSON.stringify({errs,info,open}));await b.close()})();
