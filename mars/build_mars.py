r=lambda f:open(f,encoding='utf-8').read()
import glob as _glob, json as _json
def crew_lines_js():
    out=[]
    files=sorted(_glob.glob('crew/lines_*.json'))
    if len(files)<3: print('crew lines: waiting for all 3 files',files); return 'var CREW_LINES = [];'
    for f in files:
        try: out+=_json.load(open(f,encoding='utf-8'))
        except Exception as e: print('CREW JSON ERROR',f,e)
    print('crew lines',len(out))
    return 'var CREW_LINES = '+_json.dumps(out,ensure_ascii=False)+';'
import i18n_apply; _D=i18n_apply.load_dict(); _ST={'hit':0,'miss':0}
I=lambda s: i18n_apply.apply(s,_D,_ST)
sim=r('sim.js')
for a,b in [("const pr = (indoor ? 0.00004 : 0.0002)","const pr = 0 * (indoor ? 0.00004 : 0.0002)"),("if (rnd(S) < 0.07) { S.plants[i].pest = 0.03;","if (false) { S.plants[i].pest = 0.03;"),("S.vol += add; S.kh += add * 2.5; S.k += add * 1.5; S.no3 += add / N_TO_NO3;","S.vol += add; /* 火星：回収水は蒸留水に近く、硬度も栄養も無い */"),("S.vol += L; S.kh += L * 2.5; S.k += L * 1.5; S.no3 += L * 1 / N_TO_NO3; S.fe += L * 0.05;","S.vol += L; /* 火星：回収水 */"),("addLog(S, `台風で停電！ ${S.outage}時間ほどポンプもエアも止まります。`, 'bad');","addLog(S, `砂嵐で発電が落ちました。${S.outage}時間の節電に入ります（LED・ヒーター停止。ブロワーとポンプは重要負荷で動き続けます）。`, 'bad');"),("S.DO = Math.max(0, S.DO + (doSat(S.T) - S.DO) * (1 - Math.exp(-kla * 1.3)) - o2demand / vol);","{ const n = 6; for (let q = 0; q < n; q++) S.DO = Math.max(0, S.DO + (doSat(S.T) - S.DO) * (1 - Math.exp(-kla * 1.3 / n)) - o2demand / vol / n); }")]:
    assert sim.count(a)==1, a[:50]; sim=sim.replace(a,b)
ui=r("ui.js").replace("const W = 800;", "const W = 1200;").replace("const yen = n =>", "let yen = n =>"); gfx=r("gfx.js")
rep=[
 ("`${PLANT[p.sp].short}：今売ると 約¥${salePrice(S, p)}`","`${PLANT[p.sp].short}：収穫 約${salePrice(S, p)}g`"),
 ("<span class=\"pr\">${it.price ? yen(it.price) : '無料'}</span>","<span class=\"pr\">${(it.mass || 0).toFixed(1)} kg</span>"),
 ("const lack = S.money < it.price || (it.needRep && S.rep < it.needRep);","const lack = (S.massLeft || 0) < (it.mass || 0) || (it.needRep && S.rep < it.needRep);"),
 ("${it.channel ? '契約' : '買う'}","${it.channel ? '契約' : '出庫'}"),
 ("苗を植える ¥${P.seed}","苗を植える（在庫）"),
 ("${S.money < P.seed ? 'disabled' : ''}",""),
 ("const sell = P.type === 'fruit' ? `1個 約¥${P.price}（ご近所）` : `1回 約¥${P.price}（ご近所）`;","const sell = P.type === 'fruit' ? '1個 約60g' : P.type === 'head' ? '1株 約250g' : '1回 約60g';"),
 ("<b>帳簿</b><span>${yen(S.money)}・小遣い 毎月¥${ALLOWANCE.toLocaleString()}</span>","<b>補給と電力</b><span>${(S.massLeft || 0).toFixed(1)}kg・${(S.kwhToday || 0).toFixed(1)}kWh</span>"),
 ("label: P.type === 'fruit' ? '熟した実を収穫' : P.type === 'cut' ? '摘んで出荷' : '収穫して出荷'","label: P.type === 'fruit' ? '熟した実を収穫' : P.type === 'cut' ? '摘んで食卓へ' : '収穫して食卓へ'"),
 ("const price = P.type === 'fruit' ? (p.ripe > 0 ? `約¥${salePrice(S, p)}（${p.ripe}個）` : `熟した実はまだ無い`) : canH ? `約¥${salePrice(S, p)}${p.g < 1 ? `・100%で約¥${salePrice(S, p, 1)}` : ''}` : `育つと約¥${salePrice(S, p, 1)}`;",
  "const price = P.type === 'fruit' ? (p.ripe > 0 ? `約${salePrice(S, p)}g（${p.ripe}個）` : `熟した実はまだ無い`) : canH ? `約${salePrice(S, p)}g${p.g < 1 ? `・100%で約${salePrice(S, p, 1)}g` : ''}` : `育つと約${salePrice(S, p, 1)}g`;"),
 ("label: ask ? `本当に売る（¥${fishPrice(f).toLocaleString()}）` : `この魚を売る ¥${fishPrice(f).toLocaleString()}`","label: ask ? `本当にさばく（可食部${fishPrice(f)}g）` : `この魚を食卓へ（可食部${fishPrice(f)}g）`"),
 ("{ a: 'sellfish', label: '魚をまとめて売る', sub: '一覧から選ぶ' }","{ a: 'sellfish', label: '魚をまとめて食卓へ', sub: '一覧から選ぶ' }"),
 ("<label>テスト用：お金を足す${S.cheated ? `（これまで ${yen(S.cheated)}）` : ''}</label>","<label>テスト用：補給枠を足す</label>"),
 ("cheat: () => { S.money += 100000; ledger(S, 'other', 100000); S.cheated = (S.cheated || 0) + 100000;","cheat: () => { S.massLeft = (S.massLeft || 0) + 50; S.cheated = (S.cheated || 0) + 50;"),
 ("<b>補給と電力</b>","<b>ペイロードと電力</b>"),
 ("const g = (k, bar, v, cls, tipT, label) => {","const g = (k, bar, v, cls, tipT, label) => { if (k === '外気') { v = outdoorT(S).toFixed(0) + '℃'; bar = [-90, 20, null, null, outdoorT(S)]; }"),
]
for a,b in rep:
    assert ui.count(a)>=1, a[:60]; ui=ui.replace(a,b)
grep=[("why = `収穫どきです（今売ると 約¥${salePrice(S, p)}）。`","why = `収穫どきです（約${salePrice(S, p)}g）。`"),
      ("harvestItem = { a: 'harvest', i, label: P.type === 'fruit' ? '熟した実を収穫' : '収穫して出荷', cls: 'primary' };","harvestItem = { a: 'harvest', i, label: P.type === 'fruit' ? '熟した実を収穫' : '収穫して食卓へ', cls: 'primary' };")]
for a,b in grep:
    assert gfx.count(a)==1, a[:60]; gfx=gfx.replace(a,b)
ui=ui.replace("ctx.fillStyle = '#fff'; ctx.fillRect(x + 40, y + 20, 48, 20); ctx.fillStyle = '#18302a';\n  ctx.font = '600 13px ui-monospace,Menlo,monospace'; ctx.fillText(S.T.toFixed(1) + '℃', x + 43, y + 35);", "")

ui=ui.replace("(worst ? `育ちを止めている原因：${worst[0]}` : 'よく育っている')","(worst ? `育ちを止めている原因：${({ 光: TXT('光', 'light'), 温度: TXT('温度', 'temperature'), pH: 'pH', '肥料（硝酸）': TXT('肥料（硝酸）', 'nutrients (nitrate)'), 鉄: TXT('鉄', 'iron'), 害虫: TXT('害虫', 'pests') })[worst[0]] || worst[0]}` : 'よく育っている')")
ui=ui.replace("R('お金', S.money < 0 ? 'bad' : S.money < 2000 ? 'warn' : 'good', `電気代 1日約${Math.round(elecDay)}円（月${Math.round(elecDay * 30).toLocaleString()}円ペース）・売上累計 ${yen(S.stats.earned)}・評判${Math.floor(S.rep)}`, 'elec');","R('電力', (S.kwhToday || 0) > (S.kwhCap || 9) * 0.9 ? 'bad' : (S.kwhToday || 0) > (S.kwhCap || 9) * 0.7 ? 'warn' : 'good', `きょう ${(S.kwhToday || 0).toFixed(1)} / ${(S.kwhCap || 9).toFixed(1)} kWh・パネルの砂 ${Math.round((S.dustFilm || 0) * 100)}%`, 'dust');")
ui=ui.replace("out.push(B('sellfish', '魚を売る', big ? `出荷サイズ ${big}匹（約¥${bigFish(S).reduce((a, f) => a + fishPrice(f), 0).toLocaleString()}）` : '1匹ずつ選べる・小さい魚は安い'));","out.push(B('sellfish', '魚を食卓へ', big ? `食べられる大きさ ${big}匹（可食部 約${bigFish(S).reduce((a, f) => a + fishPrice(f), 0).toLocaleString()}g）` : '1匹ずつ選べる・250g未満はほとんど食べる所が無い'));")
ui=ui.replace('<span class="fp">¥${fishPrice(f).toLocaleString()}<small>${fishPriceLabel(f)}</small></span><button class="btn" data-a="sellone" data-id="${f.id}" ${ok ? \'\' : \'disabled\'}>売る</button>','<span class="fp">${fishPrice(f).toLocaleString()}g<small>${fishPriceLabel(f)}</small></span><button class="btn" data-a="sellone" data-id="${f.id}" ${ok ? \'\' : \'disabled\'}>食卓へ</button>')
ui=ui.replace("{ a: 'sellfish', label: '魚をまとめて売る', sub: '一覧から選ぶ' }","{ a: 'sellfish', label: '魚を食卓へ', sub: '一覧から選ぶ' }")
sim=sim.replace("addLog(S, `${it.name} を ¥${it.price.toLocaleString()} で買いました。`, 'info');","addLog(S, `${it.name} を出庫した（${(it.mass || 0).toFixed(1)}kg）。`, 'info');")
import mars_text
for a,b_ in mars_text.UI:
    if a in ui: ui=ui.replace(a,b_)
    else: print('MISS-UI', a[:50])
for a,b_ in mars_text.SIM:
    if a in sim: sim=sim.replace(a,b_)
    else: print('MISS-SIM', a[:50])
for a,b_ in mars_text.GFX:
    if a in gfx: gfx=gfx.replace(a,b_)
    else: print('MISS-GFX', a[:50])
# --- 地球の名残の掃除 2（機材銘柄・売値・電気代・売り先） ---
for a,b in [
 ("`今売ると 約¥${salePrice(S, p)}（${p.ripe}個）` : `熟したら1個 約¥${salePrice(S, Object.assign({}, p, { ripe: 1 }))}`","`収穫 約${salePrice(S, p)}g（${p.ripe}個）` : `熟したら1個 約${salePrice(S, Object.assign({}, p, { ripe: 1 }))}g`"),
 ("canH ? `今売ると 約¥${salePrice(S, p)}${p.g < 1 ? `（100%まで待つと約¥${salePrice(S, p, 1)}）` : ''}` : `育つと 約¥${salePrice(S, p, 1)}`;","canH ? `収穫 約${salePrice(S, p)}g${p.g < 1 ? `（100%で約${salePrice(S, p, 1)}g）` : ''}` : `育つと 約${salePrice(S, p, 1)}g`;"),
 ("R('水中ポンプ（エーハイム コンパクトオン 600）',","R('循環ポンプ P1（12V DC）',"),
 ("rows.push(`<div class=\"set\"><label>菌のルーペ（右上の拡大図）</label><button class=\"btn\" data-a=\"lens\">${S.showLens === false ? '隠している' : '表示中'}</button></div>`);",""),
 ("${S.eq.pondfeeder ? '池用給餌器' : 'エーハイム'}","${S.eq.pondfeeder ? 'バルク給餌器' : '給餌器'}"),
 ("rows.push(`<div class=\"set\"><label>売り先（収穫した物はここで売る）</label>${ch}</div>`);",""),
 ("rows.push(`<div class=\"set\"><label>今月の電気代（31円/kWh）</label><span class=\"num\">${yen(S.stats.elecMonth)}</span></div>`);",""),
 ("rows.push(`<div class=\"set\"><label>これまで：売上 ${yen(S.stats.earned)}・収穫 ${S.stats.harvested}回・電気代 ${yen(S.stats.elec)}・死なせた魚 ${S.stats.deaths}匹</label></div>`);","rows.push(`<div class=\"set\"><label>これまで：収穫 ${S.stats.harvested}回・死なせた魚 ${S.stats.deaths}匹</label></div>`);"),
 ("<button class=\"btn\" data-a=\"cheat\">¥100,000 もらう</button>","<button class=\"btn\" data-a=\"cheat\">+50 kg</button>"),
 ("add('urgent', 'ポンプが壊れている', 'ベッドに水が行かず、作物がしおれます', 'goshop', { go: 'お店へ' });","add('urgent', 'ポンプが壊れている', 'ラックに水が行かず、作物がしおれます。予備ポンプに交換を', 'goshop', { go: 'マニフェストへ' });"),
 ("else if (t.kh <= 2 && !S.shell) add('', 'KHが薄くなってきた', `KH ${t.kh}°。カキ殻を沈めておくと、pHが7を切ったときだけ溶けて支えます`, 'goshop', { go: 'カキ殻を買う' });",""),
 ("h('ベッド・在庫');","h('ラック・在庫');"),
]:
    if ui.count(a)>=1: ui=ui.replace(a,b)
    else: print('MISS2', a[:60])
# --- 地球の名残の掃除（火星ビルドだけ） ---
for a,b in [
 ("const SHOP_TABS = [['all', 'おすすめ'], ['消耗品', '餌と消耗品'], ['機材', '機材'], ['生き物', '魚と苗'], ['販路', '販路と人手']];","const SHOP_TABS = [['all', 'おすすめ'], ['消耗品', '餌と消耗品'], ['機材', '予備部品'], ['生き物', '魚と苗']];"),
 ("fin: ['帳簿', '売上・小遣い・出費']","fin: ['備蓄と食卓', '備蓄・配給・電力・積み荷']"),
 ("out.push(B('top', '足し水', `${Math.max(0, S.cap - S.vol).toFixed(1)}L・カルキ抜き${S.inv.dechlor}回`));","out.push(B('top', '足し水', `${Math.max(0, S.cap - S.vol).toFixed(1)}L・ECLSSの回収水から`));"),
 ("<div class=\"meta\">ハイドロコーンに苗を挿す</div>","<div class=\"meta\">ロックウールの苗を植穴に</div>"),
 ("<b>魚を売る</b><span>出荷サイズ：金魚40g・ティラピア250g以上。小さい魚は安く、稚魚は稚魚の値段です</span>","<b>魚を食卓へ</b><span>可食サイズはティラピア250g以上（可食部は体重の45%）。小さい魚はさばく意味が薄い</span>"),
 ("{ a: 'top', label: '足し水', sub: `${Math.max(0, S.cap - S.vol).toFixed(1)}L・カルキ抜き${S.inv.dechlor}回` },","{ a: 'top', label: '足し水', sub: `${Math.max(0, S.cap - S.vol).toFixed(1)}L・ECLSSの回収水から` },"),
 ("{ a: 'change', label: '水を1/4換える', sub: 'アンモニア・亜硝酸を薄める' },","null,"),
 ("sub: `プロホース・フン${(S.wPoop || 0).toFixed(1)}g","sub: `分離器の汚泥を抜く・フン${(S.wPoop || 0).toFixed(1)}g"),
 ("<h2>作物（ハイドロコーン ${S.bedL}L・${S.slots}株）</h2>","<h2>作物（NFTラック4台・${S.slots}株）</h2>"),
 ("toast('餌がありません。ショップで買えます。')","toast('餌がありません。マニフェストから出庫してください。')"),
 ("{ a: 'goshop', label: '餌を買う（ショップ）' }","{ a: 'goshop', label: '餌を出庫する（マニフェスト）' }"),
 ("<b>ペイロードと電力</b>","<b>備蓄と食卓</b>"),
]:
    if ui.count(a)>=1: ui=ui.replace(a,b)
    else: print('MISS', a[:50])
ui=ui.replace("      vac: () => act(", "      eclssn: () => act(() => doseEclssN(S), 'ECLSSの回収窒素を入れました'), t2open: () => act(() => t2Open(S)), t2half: () => act(() => t2Half(S)), t2back: () => act(() => t2Back(S)), t2fry: () => act(() => t2Fry(S)), t2drain: () => act(() => t2Drain(S)), fishmove: () => { const f = S.fish.find(x => x.id === id); act(() => moveFish(S, f, f && f.tank === 2 ? 1 : 2), f && f.tank === 2 ? TXT('01へ戻しました', 'Moved back to 01') : TXT('02へ移しました', 'Moved to 02')); }, biotoggle: () => act(() => bioToggle(S)), bioret: () => act(() => bioReturn(S), TXT('液肥をループに戻しました', 'Returned the digestate')), bioload: () => act(() => bioLoad(S, id)), tierharvest: () => act(() => tierHarvest(S, i), 'まとめて収穫しました'), tierplant: () => act(() => tierPlant(S, i, id), '空きに植えました'), tierclear: () => act(() => tierClear(S, i), '抜きました'),\n      cleandust: () => act(() => cleanDust(S), '船外活動で砂を払いました'),\n      vac: () => act(")
head=r('head.html').replace('<title>アクアポニックス工房</title>','<title>Closed Loop: Mars</title>\n<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,'+__import__('urllib.parse').parse.quote(r('favicon.svg').strip())+'">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',1)
html = head + r('body.html') + "<script>\n"+r('marsboot.js')+"\n</script>\n<script>\n"+r('marsi18n.js')+"\n"+I(sim)+"\n"+I(r('tips.js'))+"\n"+r('sfx.js')+"\n"+r('icons.js')+"\n</script>\n<script>\n"+I(ui)+"\n"+I(gfx)+"\n"+r('fish2.js')+"\n"+I(r('helper2.js'))+"\n"+I(r('mars.js'))+"\n"+I(r('marsecon.js'))+"\n"+I(r('mars2.js'))+"\n"+I(r('marsfood.js'))+"\n"+I(r('marschain.js'))+"\n"+I(r('marsboard.js'))+"\n"+I(r('marsbrief.js'))+"\n"+I(r('marscomms.js'))+"\n"+r('marsplan.js')+"\n"+I(r('marsclean.js'))+"\n"+I(r('marsvit.js'))+"\n"+I(r('marstank2.js'))+"\n"+I(r('marscrew.js'))+"\n"+I(r('marsbio.js'))+"\n"+I(r('marszoom.js'))+"\n"+I(r('marsv2.js'))+"\n"+I(r('marsface.js'))+"\n"+crew_lines_js()+"\n"+I(r('marscrew2.js'))+"\n"+r('marsui2.js')+"\n"+r('marsearthpop.js')+"\n"+r('marsstore.js')+"\n"+r('marsask.js')+"\n</script>\n"
html=html.replace("'aquaponics-koubou-v1'","'closed-loop-mars-v1'")
html=html.replace('<span>やること</span>','<span>通信</span>').replace('<h2>やること</h2>','<h2>地球との通信</h2>').replace('aria-label="やること"','aria-label="通信"').replace('<span>水槽の様子</span>','<span>タンク</span>').replace('<h2>水槽の様子</h2>','<h2>タンク 01</h2>').replace('aria-label="水槽の様子"','aria-label="タンク"').replace('<span>お店</span>','<span>マニフェスト</span>').replace('<h2>お店</h2>','<h2>マニフェスト</h2>').replace('aria-label="お店"','aria-label="マニフェスト"').replace("$('shopSub').textContent = `所持金 ${yen(S.money)}`", "$('shopSub').textContent = `ペイロード 残り ${(S.massLeft || 0).toFixed(1)} kg`")
open('mars.html','w',encoding='utf-8').write(html)
print('built', len(html), 'i18n', _ST)
