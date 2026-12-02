// 画面に「実際に残った」文字から、お金・売り買いの言葉を探す（日本語と英語）
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const lang of ['ja','en']){for(const vp of [{width:1280,height:720},{width:390,height:844}]){const p=await b.newPage({viewport:vp});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+(lang==='en'?'?lang=en':''));await p.waitForTimeout(1200);
const found=await p.evaluate(async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const re=/売|買|円|¥|お店|ショップ|お金|小遣い|\byen\b|\bbuy\b|\bbought\b|\bsell\b|\bsells\b|\bsold\b|\bprice|\bshop\b|allowance/i;const out=new Set();
 const grab=(tag,el)=>{if(!el)return;(el.innerText||'').split('\n').forEach(l=>{if(re.test(l))out.add(tag+': '+l.trim().slice(0,100));});};
 const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);for(const id of SHOP.map(s=>s.id))buy(S,id);S.fish.forEach(f=>f.w=300);S.pumpOk=false;S.inv.feed=0;
 for(let h=0;h<30;h++)tick(S);
 for(const t of ['all','消耗品','機材','生き物']){shopTab=t;openSheet('shop');renderAll(true);await sl(50);grab('shop',document.getElementById('sheet-shop'));}
 for(const v of ['fin','log','goal','tips','set']){recView=v;openSheet('rec');renderAll(true);await sl(50);document.querySelectorAll('#sheet-rec details').forEach(d=>d.open=true);await sl(20);grab('rec:'+v,document.getElementById('sheet-rec'));} recView='';
 openSheet('tank');renderAll(true);await sl(60);document.querySelectorAll('#sheet-tank details').forEach(d=>d.open=true);await sl(40);grab('tank',document.getElementById('sheet-tank'));
 openSheet('todo');renderAll(true);await sl(60);grab('todo',document.getElementById('sheet-todo'));closeSheets();
 if(window.V2&&V2.on){grab('feed',document.getElementById('v2feed'));}
 openFishPicker();await sl(60);grab('fishpick',$('picker'));$('picker').hidden=true; openPicker(4);await sl(60);grab('plantpick',$('picker'));$('picker').hidden=true;
 for(const f of [()=>waterMenu({x:100,y:400}),()=>fishMenu(S.fish[0],{x:1,y:1}),()=>sceneTap({x:FEEDER_RECT.x+10,y:FEEDER_RECT.y+10}),()=>t2Menu({x:1,y:1}),()=>bioMenu({x:1,y:1}),()=>filterMenu({x:1,y:1}),()=>plantMenu(0,{x:1,y:1})]){try{f();await sl(40);grab('menu',document.getElementById('smenu'));}catch(e){}}
 for(const t of TIPS){try{showTip(t.id);await sl(5);}catch(e){} Object.values(t).forEach(v=>{if(typeof v==='string'&&re.test(v))out.add('TIP '+t.id+': '+v.slice(0,90));});}
 S.log.forEach(l=>{if(re.test(l.msg))out.add('log: '+l.msg.slice(0,90));});(S.comms&&S.comms.q||[]).forEach(m=>{const t=m.t+' '+(m.why||'')+' '+(m.go||'');if(re.test(t))out.add('comms: '+t.slice(0,90));});
 return [...out];});
console.log('=== '+lang+' '+vp.width+' '+JSON.stringify(errs));found.filter(x=>!/soldier/i.test(x)).sort().forEach(x=>console.log(x));await p.close();}}
await b.close()})();
