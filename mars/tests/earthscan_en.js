const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'?lang=en');await p.waitForTimeout(700);
const r=await p.evaluate(()=>{
 const W=/[\u3040-\u30ff\u4e00-\u9fff]|Shop|shop|yen|¥|goldfish|Goldfish|allowance|neighbor|Eheim|oyster/;
 const hits={};const add=(src,t)=>{if(!t)return;const s=String(t);if(W.test(s)){(hits[src]=hits[src]||new Set()).add(s.replace(/\s+/g,' ').slice(0,110));}};
 S=newGame();S.briefed=true;setSpeed(0);
 SHOP.forEach(it=>{add('shop',it.name);add('shop',it.what);add('shop',it.note);});
 TIPS.forEach(t=>{add('tip:'+t.id,t.title||t.t);add('tip:'+t.id,t.body||t.html||t.text);});
 Object.values(AIR_MODELS).forEach(a=>add('air',a.name));
 // run with mishaps to collect logs/todos
 for(let i=0;i<48;i++){const B=BEDS[Math.floor(i/4)];plant(S,i,B.tier<2?'potato':'lettuce');}
 const scanUI=()=>{for(const pane of ['todo','tank','shop','rec']){openSheet(pane);renderAll(true);const el=document.getElementById('sheet-'+pane);el&&el.innerText.split('\n').forEach(l=>add('ui:'+pane,l));}
   if(typeof recView!=='undefined'){for(const v of ['fin','log','goal','tips','set','xfer']){recView=v;openSheet('rec');renderAll(true);document.getElementById('sheet-rec').innerText.split('\n').forEach(l=>add('rec:'+v,l));}recView='';}
   todoItems().forEach(t=>{add('todo',t.t);add('todo',t.why);add('todo',t.go);});};
 scanUI();
 for(let d=0;d<40;d++){for(let h=0;h<24;h++)tick(S); if(d===5){S.pumpOk=false;} if(d===8){S.pumpOk=true;feed(S,8);} if(d===15){S.inv.feed=0;S.feederStock=0;} if(d===20){S.inv.feed=3000;S.weather='typhoon';} if(d===30){S.kh=0;} if(d%10===9)scanUI();}
 S.log.forEach(l=>add('log',l.msg));
 // menus
 try{waterMenu({x:100,y:400});add('menu:water',document.getElementById('smenu').innerText);}catch(e){}
 try{const f=S.fish.find(f=>!f.dead);if(f){fishMenu(f,{x:100,y:400});add('menu:fish',document.getElementById('smenu').innerText);}}catch(e){}
 try{plantMenu(0,{x:500,y:400});add('menu:plant',document.getElementById('smenu').innerText);}catch(e){}
 try{openPicker(4);add('picker',document.getElementById('picker').innerText);}catch(e){}
 const out={};for(const k in hits)out[k]=[...hits[k]];return out;});
for(const k of Object.keys(r).sort()){console.log('##',k);r[k].slice(0,14).forEach(x=>console.log('  ',x));}
await b.close()})();
