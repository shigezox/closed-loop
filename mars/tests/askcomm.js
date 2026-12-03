// 画面をさわらず、問いに答えるだけで何ソル回るか（答えは pol で選ぶ）
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const pol=process.argv[2]||'0';const sols=+(process.argv[3]||200);
const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.clear()}catch(e){}});await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(1200);
await p.click('[data-go="start"]');await p.waitForTimeout(300);
const r=await p.evaluate(([pol,sols])=>{const cnt={},seq=[];const pick=(id,n)=>{if(pol==='0')return 0; if(pol==='mid')return Math.min(1,n-1); return Math.floor(Math.random()*n);};
 const t0=S.t;let guard=0;while(S.t-t0<sols*24&&!S.gameOver&&guard++<sols*24*3){ if(S.ask.cur){const id=S.ask.cur.id,q=askFind(S,S.ask.cur);const k=pick(id,q.o.length);cnt[id]=(cnt[id]||0)+1;if(id==='comm')seq.push(solOf(S)+' '+document.querySelector('#askcard .tx').textContent.slice(0,80)+' ['+q.o.map(o=>o.t[0]).join('/')+']');askAnswer(k);ASKUI.hold=false;if(S.ask.cur&&S.ask.cur.id===id&&k!==q.o.length-1){askAnswer(q.o.length-1);ASKUI.hold=false;}continue;} ASKUI.hold=false;tick(S);askTick(S);}
 return {sol:solOf(S),go:S.gameOver&&S.gameOver.kind,loss:+crewLoss(S).toFixed(1),plants:S.plants.map(x=>x?x.sp[0]:'.').join(''),harv:S.stats.harvested,fish:S.fish.filter(f=>!f.dead).length,feed:Math.round(S.inv.feed),cnt,seq:seq.join(' | ')};},[pol,sols]);
console.log(JSON.stringify({errs:errs.slice(0,5),r},null,1));await b.close()})();
