const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(800);
await p.evaluate(()=>{localStorage.clear();});await p.reload();await p.waitForTimeout(800);
// plant a few, grow them
await p.evaluate(()=>{setSpeed(0);for(let i=0;i<48;i++){if(!S.plants[i]){const sp=(i%12)>=8?'tomato':(i%3==1?'basil':'lettuce');plant(S,i,sp);}} S.plants.forEach((q,i)=>{if(q){q.g=0.2+((i*7)%10)/10*1.1;}}); S.eq.feeder=true;S.feederStock=20; S.t=Math.floor(S.t/24)*24+13; renderAll(true);});
await p.waitForTimeout(600);await p.screenshot({path:'m2_day.png'});
await p.evaluate(()=>{S.t=Math.floor(S.t/24)*24+23;});await p.waitForTimeout(3500);await p.screenshot({path:'m2_night.png'});
await p.evaluate(()=>{S.t=Math.floor(S.t/24)*24+13;S.outage=1;S.weather='typhoon';S.dustFilm=0.7;});await p.waitForTimeout(3500);await p.screenshot({path:'m2_storm.png'});
console.log(JSON.stringify({errs,slots:await p.evaluate(()=>[S.slots,S.cap,S.plants.filter(Boolean).length,BEDS.length])}));await b.close()})();
