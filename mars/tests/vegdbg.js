const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(700);
const r=await p.evaluate(()=>{const run=(force,bio)=>{S=newGame();S.briefed=true;setSpeed(0);if(force){BIO.Pmin=1;}else{BIO.Pmin=0.25;}
 const plantFor=(b)=>BEDS[b].tier<2?'potato':(['lettuce','basil','chard','lettuce'][b%4]);let day=0;const harv={};
 while(solOf(S)<200){tick(S);if(Math.floor(hourOf(S))===9){day++;if(C.no3(S)*N_TO_NO3<40)doseEclssN(S);if(hasFeeder(S)&&(S.feederStock||0)<200){const k=Math.min(S.inv.feed,feederCap(S)-(S.feederStock||0));S.feederStock+=k;S.inv.feed-=k;}
  for(let b2=0;b2<12;b2++){const rd=tierReady(b2);rd.forEach(i=>{const sp=S.plants[i].sp;harv[sp]=(harv[sp]||0)+1;});if(rd.length)tierHarvest(S,b2);tierPlant(S,b2,plantFor(b2));} if(bio){ if((S.waste||0)>0.5||(S.bio.sludgeKg||0)>0.4) vacuumGravel(S); bioLoad(S,'sludge'); bioLoad(S,'residue'); if(day%3===0) bioLoad(S,'feces'); if(!S.bio.on) bioToggle(S); if(S.bio.readyP>=300) bioReturn(S);} }}
 return {veg:+S.galley.veg.toFixed(1),harv,pf:S.pFactor,P:+Pc(S).toFixed(1),no3:Math.round(C.no3(S)*N_TO_NO3),k:+C.k(S).toFixed(0),ph:+pH(S).toFixed(2),T:+S.T.toFixed(1),out:S.outage,top:S.plants.slice(8,12).map(q=>q&&[q.sp,+q.g.toFixed(2),+q.age.toFixed(0)]),pot:S.plants.slice(0,4).map(q=>q&&[q.sp,+q.g.toFixed(2)])};};
 return {normal:run(false),bio:run(false,true),noP:run(true)};});
console.log(JSON.stringify(r));await b.close()})();
