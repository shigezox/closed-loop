// 明かしの場面：任務の終わりの画面（成功＝最後の通信／失敗＝残されたもの）と、ルイスの隠しごとの会話
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:1400}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'..','mars.html'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{S=newGame();S.briefed=true;setSpeed(0);window.CREW_LOG=[];const C=crew2(S);
 for(const id of ['fe_book_hidden','mo_envelope_1','cdr_secret_reply'])C.said[id]=1;
 S.t=300*24;S.rations.deficit=FOOD.fatKcalPerKg*4*5.5;for(let i=0;i<30;i++)tick(S);
 const talk=CREW_LOG.map(l=>l.id);
 S.rations.success=true;S.gameOver={kind:'success'};showGameOver();const ok=[...document.querySelectorAll('#gameover .lastwords .alt')].map(e=>e.textContent);
 document.getElementById('gameover').remove();S.gameOver={kind:'crew'};S.rations.success=false;try{showGameOver();}catch(e){return {err:String(e)}}const bad=[...document.querySelectorAll('#gameover .lastwords .alt')].map(e=>e.textContent);
 return {talk,ok,bad};});
await p.screenshot({path:require('path').resolve(__dirname,'reveal_bad.png')});
console.log(JSON.stringify({errs,r},null,1));await b.close()})();
