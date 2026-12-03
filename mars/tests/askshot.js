const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [w,h,n] of [[1280,720,'pc'],[390,844,'ph'],[844,390,'phl']]){const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.clear()}catch(e){}});await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.click('[data-go="start"]',{timeout:4000}).catch(e=>errs.push('nostart'));await p.waitForTimeout(1200);await p.screenshot({path:`../ask_${n}_q.png`});
for(let i=0;i<4;i++){await p.click('#askcard .op[data-k="1"]',{timeout:3000}).catch(e=>errs.push('noop'+i));await p.waitForTimeout(900);}
await p.evaluate(()=>{for(let h=0;h<30;h++)tick(S)});await p.waitForTimeout(800);await p.screenshot({path:`../ask_${n}_n.png`});
console.log(n,errs,await p.evaluate(()=>({cur:S.ask&&S.ask.cur,nx:document.getElementById('asknext').className})));await p.close();}
await b.close()})();
