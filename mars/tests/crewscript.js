// 自動操縦で780ソルを回し、乗員が言ったことを台本として書き出す。node crewscript.js [policy] [lang] > 出力.md
const {chromium}=require('playwright');(async()=>{const pol=process.argv[2]||'careful+bio', lang=process.argv[3]||'ja';const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html')+(lang==='en'?'?lang=en':''));await p.waitForTimeout(1000);
const r=await p.evaluate((pol)=>{S=newGame();S.briefed=true;setSpeed(0);window.CREW_LOG=[];const end=S.nextShip;let day=0;const events=[];
 const plantFor=(b)=>pol==='potato-only'?(BEDS[b].tier<2?'potato':null):pol==='greens-only'?['lettuce','basil','chard','lettuce'][b%4]:BEDS[b].tier<2?'potato':['lettuce','basil','chard','tomato'][b%4];
 const _log=addLog; addLog=function(S,msg,kind){const r=_log(S,msg,kind);if(kind==='bad'||kind==='warn')events.push({sol:solOf(S),h:Math.floor(hourOf(S)),msg:String(msg).slice(0,60)});return r;};
 while(S.t<end&&!S.gameOver){tick(S);const h=Math.floor(hourOf(S));
  if(h===9){day++; if(C.no3(S)*N_TO_NO3<40)doseEclssN(S); S.feederG=Math.max(0.05,smartMeal(S)); if(hasFeeder(S)&&(S.feederStock||0)<200&&(S.inv.feed||0)>0){const k=Math.min(S.inv.feed,feederCap(S)-(S.feederStock||0));S.feederStock+=k;S.inv.feed-=k;}
   if(S.corpses>0)removeCorpses(S); if((S.waste||0)>0.5||((S.bio&&S.bio.sludgeKg)||0)>0.4)vacuumGravel(S);
   if(pol.includes('bio')){bioLoad(S,'sludge');bioLoad(S,'residue');if(day%3===0)bioLoad(S,'feces');if(!S.bio.on)bioToggle(S);if(S.bio.readyP>=300)bioReturn(S);}
   if((S.dustFilm||0)>0.4)cleanDust(S); if((S.inv.feed||0)<2000&&(S.massLeft||0)>=2)buy(S,'feed2'); if((S.inv.k2co3||0)<1500&&(S.massLeft||0)>=1)buy(S,'k2co3'); if((S.inv.evaO2||0)<1&&(S.massLeft||0)>=2.4)buy(S,'o2'); if((S.inv.suitFilter||0)<1&&(S.massLeft||0)>=0.6)buy(S,'suitfilter');
   for(let b2=0;b2<12;b2++){if(tierReady(b2).length)tierHarvest(S,b2);const sp=plantFor(b2);if(sp)tierPlant(S,b2,sp);}
   const alive=S.fish.filter(f=>!f.dead);if(alive.length>16){const big=alive.filter(f=>f.w>=300).sort((a,b)=>b.w-a.w);if(big.length)sellFishById(S,big[0].id);}}
 }
 return {log:CREW_LOG,events,end:solOf(S),go:S.gameOver&&S.gameOver.kind,loss:+crewLoss(S).toFixed(1),vit:Math.round(S.vit.store)};},pol);
const name={cdr:'ルイス',fe:'リンド',mo:'佐藤'};
console.log(`# 乗員の台本（${pol}・${lang}）\n\n結末：ソル${r.end} ${r.go||'進行中'}・体重 −${r.loss}kg・ビタミン ${r.vit}ソル分・台詞 ${r.log.length}本\n`);
let ei=0;for(const l of r.log){while(ei<r.events.length&&(r.events[ei].sol<l.sol||(r.events[ei].sol===l.sol&&r.events[ei].h<=l.h))){const e=r.events[ei++];if(/死に|砂嵐|節電|壊血|配給|ポンプ|ビタミン/.test(e.msg))console.log(`> ソル${e.sol}　〔${e.msg}〕`);}
 console.log(`- **ソル${l.sol} ${String(l.h).padStart(2,'0')}時 ${name[l.who]}**（${l.key}${l.mood?'・'+l.mood:''}）　${lang==='en'?l.en:l.ja}`);}
const ids=r.log.map(l=>l.id);const dup=ids.length-new Set(ids).size;console.log(`\n---\n同じ台詞の繰り返し：${dup}回／エラー：${JSON.stringify(errs)}`);
await b.close()})();
