const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+'');await p.waitForTimeout(700);
const policies=['careful+bio','careful','potato-only','greens-only'];
for(const pol of policies){
 const r=await p.evaluate((pol)=>{
  S=newGame();S.briefed=true;setSpeed(0);const t0=performance.now();const end=S.nextShip;const rows=[];let lastHarvestSol=0;
  const plantFor=(b)=>BEDS[b].tier<2?'potato':(['lettuce','basil','chard','lettuce'][b%4]);
  const every=pol==='lazy5'?5:1;
  // 段ずらし：ジャガイモの段を4つの時期に分けて植える
  const stagger=pol==='careful-stagger';
  let day=0;
  while(S.t<end && !S.gameOver){
    tick(S);
    const h=Math.floor(hourOf(S));
    if(h===9){ day++;
      if(day%every===0){
        if(C.no3(S)*N_TO_NO3<40) doseEclssN(S); S.feederG=Math.max(0.05,smartMeal(S));
        if(hasFeeder(S)&&(S.feederStock||0)<200&&(S.inv.feed||0)>0){const k=Math.min(S.inv.feed,feederCap(S)-(S.feederStock||0));S.feederStock+=k;S.inv.feed-=k;}
        if(S.corpses>0) removeCorpses(S);
        if((S.waste||0)>0.5||((S.bio&&S.bio.sludgeKg)||0)>0.4) vacuumGravel(S); if(pol==='careful+bio'){ bioLoad(S,'sludge'); bioLoad(S,'residue'); if(day%3===0) bioLoad(S,'feces'); if(!S.bio.on) bioToggle(S); if(S.bio.readyP>=300) bioReturn(S); }
        if((S.dustFilm||0)>0.4) cleanDust(S);
        if((S.inv.feed||0)<2000&&(S.massLeft||0)>=2) buy(S,'feed2');
        if((S.inv.k2co3||0)<1500&&(S.massLeft||0)>=1) buy(S,'k2co3');
        if((S.inv.evaO2||0)<1&&(S.massLeft||0)>=2.4) buy(S,'o2'); if((S.inv.suitFilter||0)<1&&(S.massLeft||0)>=0.6) buy(S,'suitfilter');
        for(let b2=0;b2<12;b2++){ if(tierReady(b2).length && pol!=='nofresh') tierHarvest(S,b2);
          const sp=pol==='greens-only'?['lettuce','basil','chard','lettuce'][b2%4]:pol==='potato-only'||pol==='nofresh'?(BEDS[b2].tier<2?'potato':null):pol==='greens-heavy'?(BEDS[b2].tier===0?'potato':['chard','basil','lettuce','chard'][b2%4]):plantFor(b2); if(!sp) continue;
          if(stagger&&BEDS[b2].tier<2){ const grp=(BEDS[b2].rack); if(day<grp*20) continue; }
          tierPlant(S,b2,sp); }
        if(pol==='hoard+t2' && solOf(S)===250 && S.t2.state==='dry'){t2Open(S);} if(pol==='hoard+t2' && S.t2.state==='open' && densityOf(S,1)>densityOf(S,2)+5){t2Half(S);} if(!pol.startsWith('hoard')){ const alive=S.fish.filter(f=>!f.dead); if(alive.length>16){const big=alive.filter(f=>f.w>=300).sort((a,b)=>b.w-a.w); if(big.length) sellFishById(S,big[0].id);} }
      }
    }
    if(h===0 && solOf(S)%60===0){const F=S.rations;rows.push({sol:solOf(S),veg:+S.galley.veg.toFixed(0),led:ledActive(S)?1:0,ledOn:S.ledOn?1:0,eqled:S.eq.led?1:0,ppfd:Math.round(totalPPFD(S)),P:+Pc(S).toFixed(1),pf:+(S.pFactor||1).toFixed(2),vit:Math.round(vitOf(S).store),sev:+vitOf(S).sev.toFixed(2),loss:+crewLoss(S).toFixed(1),farm7:+(F.farmPct*100).toFixed(1),ration:+F.ration.toFixed(2),fish:S.fish.filter(f=>!f.dead).length,fw:Math.round(fishBiomass(S)),feed:Math.round(S.inv.feed),mass:+S.massLeft.toFixed(0),k2:Math.round(S.inv.k2co3),no3:Math.round(C.no3(S)*N_TO_NO3),DO:+S.DO.toFixed(1),ph:+pH(S).toFixed(2),kwh:+S.kwhCap.toFixed(1)});}
  }
  const F=S.rations;const bad=(S.chain||[]).filter(c=>c.cls==='bad').map(c=>c.sol+':'+c.msg.slice(0,28));
  return {pol,ms:Math.round(performance.now()-t0),endSol:solOf(S),gameOver:S.gameOver&&S.gameOver.kind,loss:+crewLoss(S).toFixed(1),farmTotal:+((F.eatFarm||0)/Math.max(1,(F.eatFarm||0)+(F.eatRation||0))*100).toFixed(1),veg:+S.galley.veg.toFixed(0),fishKg:+S.galley.fish.toFixed(1),rows,bad:bad.slice(0,12),nbad:bad.length,eva:S.stats.eva||0,outages:(S.chain||[]).filter(c=>/節電モード/.test(c.msg)).length,kwhUsed:+(S.kwhToday||0).toFixed(1)};
 },pol);
 console.log(JSON.stringify(r));
}
await b.close()})();
