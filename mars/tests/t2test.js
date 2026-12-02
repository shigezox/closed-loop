const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(700);
const r=await p.evaluate(()=>{S=newGame();S.briefed=true;save();const e=document.getElementById('briefing');if(e)e.style.display='none';setSpeed(0);
 const o={};for(let d=0;d<60;d++)for(let h=0;h<24;h++)tick(S);
 o.before={d1:+densityOf(S,1).toFixed(1),no2:+C.no2(S).toFixed(2),T:+S.T.toFixed(1),ph:+pH(S).toFixed(2),vol:S.vol,res:S.h2oReserve,fish:S.fish.filter(f=>!f.dead).length};
 o.open=t2Open(S);for(let h=0;h<3;h++)tick(S);o.mid={vol:+S.vol.toFixed(0),T:+S.T.toFixed(1),state:S.t2.state};
 for(let h=0;h<6;h++)tick(S);o.after={vol:S.vol,cap:S.cap,T:+S.T.toFixed(1),ph:+pH(S).toFixed(2),state:S.t2.state,res:S.h2oReserve};
 o.half=t2Half(S);o.dens=[+densityOf(S,1).toFixed(1),+densityOf(S,2).toFixed(1)];o.n=[fishIn(S,1).length,fishIn(S,2).length];
 for(let h=0;h<24;h++)tick(S);o.day1={T:+S.T.toFixed(1),ph:+pH(S).toFixed(2),kwh:+S.kwhToday.toFixed(1)};
 return o;});
await p.waitForTimeout(800);await p.screenshot({path:'t2.png'});
await p.screenshot({path:'t2_zoom.png',clip:{x:80,y:440,width:600,height:280}});
// tap tank 02
const pt=await p.evaluate(()=>{const r=cv.getBoundingClientRect();const TW=W+2*VIEW.mx, TH=H+VIEW.my+VIEW.myB;const x=M2.tank[1].x+130,y=M2.tank[1].y+40;return [r.left+(x+VIEW.mx)/TW*r.width, r.top+(y+VIEW.my)/TH*r.height]});
await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(300);const menu=await p.evaluate(()=>document.getElementById('smenu').innerText.slice(0,200));
console.log(JSON.stringify({errs,r,menu},null,0));await b.close()})();
