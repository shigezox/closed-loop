const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const lang of ['ja','en']){const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__T=new Set();const re=/買|購入|円|¥|売|お店|ショップ|代金|お金|\byen\b|\bbuy|\bbought|\bsell|\bsold|\bprice|\bshop\b/i;const rec=s=>{s=String(s||'');if(re.test(s))(s.match(/[^\n]{0,30}(買|購入|円|¥|売|お店|ショップ|代金|お金|yen|buy|bought|sell|sold|price|shop)[^\n]{0,30}/gi)||[]).forEach(x=>window.__T.add(x.trim()));};
 const ft=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){rec(t);return ft.call(this,t,...a);};
 const st=()=>new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')rec(m.target.data);for(const n of m.addedNodes||[])rec(n.textContent);}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});if(document.documentElement)st();else document.addEventListener('DOMContentLoaded',st);});
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+(lang==='en'?'?lang=en':''));await p.waitForTimeout(1200);
await p.evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);
 for(const id of SHOP.map(s=>s.id)){buy(S,id);} S.fish.forEach(f=>f.w=300);
 for(const t of ['all','消耗品','機材','生き物']){shopTab=t;openSheet('shop');renderAll(true);await sl(60);}
 for(const v of ['fin','log','goal','tips','set']){recView=v;openSheet('rec');renderAll(true);await sl(50);} recView='';
 openSheet('tank');renderAll(true);await sl(80);document.querySelectorAll('#sheet-tank details').forEach(d=>d.open=true);renderAll(true);await sl(80);openSheet('todo');renderAll(true);await sl(60);closeSheets();
 try{openFishPicker();await sl(60);$('picker').hidden=true;}catch(e){} try{openPicker(4);await sl(60);$('picker').hidden=true;}catch(e){} try{waterMenu({x:100,y:400});await sl(40);fishMenu(S.fish[0],{x:1,y:1});await sl(40);}catch(e){}
 for(const t of TIPS){try{showTip(t.id);}catch(e){}} for(const t of TIPS){window.__T.add&&Object.values(t).forEach(v=>{if(typeof v==='string'&&/円|¥|売|買|\byen\b|\bsell|\bbuy|\bprice/i.test(v))window.__T.add('TIP '+t.id+': '+v.slice(0,80));});}
 S.log.forEach(l=>{if(/円|¥|買|\byen\b|\bbought/i.test(l.msg))window.__T.add('log: '+l.msg);});});
const t=await p.evaluate(()=>[...window.__T]);console.log('=== '+lang+' '+JSON.stringify(errs));t.sort().forEach(x=>console.log(x));await p.close();}
await b.close()})();
