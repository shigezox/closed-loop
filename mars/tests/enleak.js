const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__JP=new Map();const re=/[぀-ヿ一-鿿]/;const rec=(src,s)=>{s=String(s);if(re.test(s)){const k=src+' | '+(s.match(/[^\n]{0,40}[\u3040-\u30ff\u4e00-\u9fff][^\n]{0,40}/g)||[]).join(' ⟂ ').slice(0,200);window.__JP.set(k,(window.__JP.get(k)||0)+1);}};
 const ft=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){rec('canvas',t);return ft.call(this,t,...a);};
 const startMO=()=>new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')rec('dom',m.target.data);for(const n of m.addedNodes||[]){rec('dom',n.textContent||'');}}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true}); if(document.documentElement) startMO(); else document.addEventListener('DOMContentLoaded',startMO);});
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'?lang=en');await p.waitForTimeout(1500);
await p.evaluate(async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));S=newGame();S.briefed=true;const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);
 for(let i=0;i<48;i++){const B=BEDS[Math.floor(i/4)];plant(S,i,B.tier<2?'potato':['lettuce','basil','chard','tomato'][i%4]);}
 const panes=async()=>{for(const pn of ['todo','tank','shop','rec']){openSheet(pn);renderAll(true);await sleep(60);} for(const v of ['fin','log','goal','tips','set','xfer','missions']){recView=v;openSheet('rec');renderAll(true);await sleep(40);} recView='';closeSheets&&closeSheets();
   for(const t of ['all','消耗品','機材','生き物']){shopTab=t;openSheet('shop');renderAll(true);await sleep(30);} closeSheets&&closeSheets();
   try{waterMenu({x:100,y:400});await sleep(30);}catch(e){} try{const f=S.fish.find(f=>!f.dead);fishMenu(f,{x:100,y:400});await sleep(30);}catch(e){} try{plantMenu(0,{x:500,y:400});await sleep(30);}catch(e){} try{openPicker(4);await sleep(30);document.getElementById('picker').hidden=true;}catch(e){}
   try{tierMenu(1,{x:500,y:400});await sleep(30);t2Menu({x:300,y:400});await sleep(30);bioMenu({x:1100,y:400});await sleep(30);filterMenu({x:420,y:400});await sleep(30);}catch(e){console.warn(e)} closeMenu();
   for(const k of ['water','eclss','cam','ext']){zoomOpen(k);await sleep(80);zoomClose();} };
 await panes();
 for(let d=0;d<120;d++){for(let h=0;h<24;h++)tick(S);
   if(d===5)S.pumpOk=false; if(d===7)S.pumpOk=true; if(d===10){feed(S,8);} if(d===20){S.weather='typhoon';} if(d===30){S.kh=0;} if(d===40){t2Open(S);} if(d===50){t2Half(S);} if(d===55){vacuumGravel(S);bioLoad(S,'sludge');bioLoad(S,'feces');bioToggle(S);}
   if(d===70){S.rations.deficit=FOOD.fatKcalPerKg*4*7;} if(d===80){vitOf(S).store=10;} if(d===90){vitOf(S).sev=0.4;vitOf(S).store=0;}
   if(d%3===0){for(let b2=0;b2<12;b2++){if(tierReady(b2).length)tierHarvest(S,b2);tierPlant(S,b2,BEDS[b2].tier<2?'potato':'chard');}}
   if(d%15===0){renderAll(true);await sleep(120);} if(d%40===39) await panes(); }
 S.log.forEach(l=>{if(/[぀-ヿ一-鿿]/.test(l.msg))window.__JP.set('log | '+l.msg.slice(0,90),1);});
 (S.comms&&S.comms.q||[]).forEach(m=>{const t=m.t+' '+m.why;if(/[぀-ヿ一-鿿]/.test(t))window.__JP.set('comms | '+t.slice(0,90),1);});
 (S.chain||[]).forEach(c=>{if(/[぀-ヿ一-鿿]/.test(c.msg))window.__JP.set('chain | '+c.msg.slice(0,90),1);});
 CREW_Q.forEach(m=>{if(/[぀-ヿ一-鿿]/.test(m.text))window.__JP.set('crew | '+m.text,1);});
 S.rations.deficit=FOOD.fatKcalPerKg*4*14.1;for(let h=0;h<48&&!S.gameOver;h++)tick(S);await sleep(500);});
const jp=await p.evaluate(()=>[...window.__JP.keys()]);console.log(JSON.stringify(errs));jp.sort().forEach(s=>console.log(s));await b.close()})();
