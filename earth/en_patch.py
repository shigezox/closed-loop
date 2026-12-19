# 英語版だけの手直し：日本語の文章を読んで判定している所（正規表現など）を、英語の文章に合わせて書き換える
# (英語版に残る日本語のコード, 英語版のコード) の組。見つからなければ知らせる
PATCH = [
 # 効果音：記録の文を見て鳴らす（ui.js・audio.js）
 ("/死に|枯れ/.test(l.msg)", "/ died\\b/.test(l.msg)"),
 ("/稚魚が.*(生まれ|放し)/.test(l.msg)", "/\\bfry\\b.*(hatched|released|born)/i.test(l.msg)"),
 ("/^達成/.test(l.msg)", "/^Achieved/.test(l.msg)"),
 ("/年目が終わりました|太陽光発電|^達成/.test(m)", "/^Year \\d+ is over|[Ss]olar|^Achieved/.test(m)"),
 ("/年目/.test(ev)", "/^Year \\d/.test(ev)"),
 # ロボが口で言うとき、助言と原因を落とす（robot.js rbSayText）
 ("t = t.replace(/[。！]\\s*(原因：.*)$/, '.')", "t = t.replace(/[.!]?\\s*Cause: .*$/, '.')"),
 (".split(/(?<=[。！])/).filter(x => !/しないと|ください|お店で|ショップで|すぐ足し水|治せない|保ち|やすい|減らす|強くする|上げると|待つ|使えません|買う。/.test(x)).join('').trim();",
  ".split(/(?<=[.!])\\s+/).filter(x => !/\\b(unless|please|or the|at the shop|in the shop|top up|can't be (cured|treated)|keep|easily|reduce|cut back|strengthen|raise|wait|can't use|buy)\\b/i.test(x)).join(' ').trim();"),
 ("String(msg).match(/^(.+?がとう立ちし始めた。)明るい時間が1日(\\d+)時間/)", "String(msg).match(/^(.+? has started bolting\\.) With (\\d+) hours of daylight/)"),
 ("t = `${bolt[1]}Light hours: ${bolt[2]} per day.`", "t = `${bolt[1]} Daylight: ${bolt[2]} hours a day.`"),
 # 売り場：収穫の記録を「売り場に並べた」に書き換える（shop.js）
 ("msg.replace(/ ?¥[\\d,]+ で売りました/, 'put out at the farm stand')", "msg.replace(/ and sold (it|them) for \\$[\\d,.]+/, ' and put out at the farm stand')"),
 ("msg.replace(/（品質(\\d+)）/, ", "msg.replace(/ \\(quality (\\d+)\\)/, "),
 ("msg.replace(/売ったのは(\\d+)株・¥[-\\d,]+。/, ", "msg.replace(/Sold (\\d+) plants · \\$[-\\d,.]+\\./, "),
 ("L.msg.replace('put out at the farm stand', '').replace(/^(.*?)(摘んで|収穫して)/, (m0, a, v) => a + (v === 'picked' ? 'Picked' : 'Harvested')).replace(/。また伸びてきます。$/, '.') .replace(/。?$/, '') + tag + '.' + tail + (P.type === 'cut' ? 'It will grow back.' : '')",
  "L.msg.replace(/ and put out at the farm stand/, '').replace(/\\s*It will regrow\\.$/, '').replace(/\\.?$/, '') + tag + '. ' + tail + (P.type === 'cut' ? ' It will grow back.' : '')"),
 # 結果の画面：戻るボタンを消す（patch.js）
 ("/<button data-r=\"close\"[^>]*>戻る<\\/button>/", "/<button data-r=\"close\"[^>]*>Back<\\/button>/"),
 # タイトル画面の言語の切り替え：英語版からは日本語版へ
 ('href="https://shigezox.github.io/closed-loop/earth/aquaponics-en.html" hreflang="en" lang="en">English</a>', 'href="https://shigezox.github.io/closed-loop/earth/aquaponics.html" hreflang="ja" lang="ja">日本語</a>'),
 # クリア条件の手元の金額（円は万単位、ドルは千単位）
 ("(cash ¥${Math.round(S2.money / 10000)}0k / starting ¥3,000k)", "(cash $${Math.round(S2.money / 1000)}k / starting $${MAIN_FUND / 1000}k)"),
 # GoatCounter：英語版の節目は頭に en- を付けて、日本語版と分けて数える
 ("window.goatcounter.count({ path: name, title: title, event: true })", "window.goatcounter.count({ path: 'en-' + name, title: '[EN] ' + title, event: true })"),
 # お金の短い書き方：円は「万」、ドルは「k」か、そのまま（2026-12-19 点検2回目）
 ("const RM = n => Math.abs(n) >= 10000 ? (n / 10000).toFixed(Math.abs(n) >= 100000 ? 0 : 1) + '0k' : String(Math.round(n));", "const RM = n => Math.abs(n) >= 1000 ? (n / 1000).toFixed(Math.abs(n) >= 10000 ? 0 : 1) + 'k' : String(Math.round(n));"),
 ("function xpMan(y) { return '¥' + (y / 10000).toFixed(y % 10000 ? 1 : 0) + '0k'; }", "function xpMan(y) { return '¥' + Math.round(y).toLocaleString(); }"),
 ("function solMan(y) { return '¥' + (y / 10000).toLocaleString() + '0k'; }", "function solMan(y) { return '¥' + Math.round(y).toLocaleString(); }"),
 ("Math.abs(v) >= 10000 ? (v / 10000).toFixed(v % 10000 ? 1 : 0) + '0k' : Math.round(v)}</text>", "Math.abs(v) >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : Math.round(v)}</text>"),
 ("(solYear(S2, 5) * ELEC_YEN_PER_KWH).toLocaleString()", "Math.round(solYear(S2, 5) * ELEC_YEN_PER_KWH / 10) * 10"),
 # 稚魚の値段など小さい金額はセントまで（据え付けの質問の Y）
 ("Y = n => '¥' + Math.round(n).toLocaleString()", "Y = n => '¥' + (n < 100 && n % 1 ? n.toFixed(2) : Math.round(n).toLocaleString())"),
 # 記号と単位
 ("v >= lo && v <= hi ? '○' : v >= lo2 && v <= hi2 ? '△' : '×'", "v >= lo && v <= hi ? '✓' : v >= lo2 && v <= hi2 ? '~' : '✗'"),
 ("v => v.toFixed(1) + 'kg/t']", "v => v.toFixed(1) + ' kg/m³']"),
 # 狭い欄に収める
 ('<span class="l">Robot battery</span>', '<span class="l">Battery</span>'),
 # 画面の枠（body.html）
 ('aria-label="記録"', 'aria-label="Log"'), ('>記録<', '>Log<'), ('たまに見るもの', 'Now and then'),
 ('aria-label="戻る"', 'aria-label="Back"'), ('aria-label="閉じる"', 'aria-label="Close"'), ('aria-label="窓辺の水槽と栽培ベッド"', 'aria-label="Fish tanks and grow beds"'),
]
import re, json
EN_URL = 'https://shigezox.github.io/closed-loop/earth/aquaponics-en.html'
EN_DESC = 'A free browser game about aquaponics: raise fish, and grow vegetables with their water. Feed tilapia, catfish or trout, keep the nitrifying bacteria alive (ammonia to nitrite to nitrate), watch pH, oxygen and nutrients, and grow lettuce, tomatoes and basil. Give orders to a robot and keep the loop of fish, plants and microbes running. Plays on phone and PC.'
EN_SHORT = 'Give orders to a robot and keep fish, plants and microbes in balance. A free aquaponics simulator in your browser.'
EN_KW = 'aquaponics game, aquaponics simulator, aquaponics simulation, fish and plants, tilapia, hydroponics, nitrogen cycle, nitrifying bacteria, farming sim, browser game, free game'
def en_head(html):
    i = html.index('<html lang="ja">'); j = html.index('</script>', html.index('application/ld+json')) + len('</script>')
    ld = {"@context": "https://schema.org", "@type": ["VideoGame", "WebApplication"], "name": "Closed Loop", "alternateName": "Closed Loop: an aquaponics simulator", "url": EN_URL,
          "image": "https://shigezox.github.io/closed-loop/earth/og.jpg", "description": EN_DESC, "inLanguage": "en", "genre": ["Simulation", "Farming"],
          "gamePlatform": ["Web browser", "Smartphone", "PC"], "applicationCategory": "GameApplication", "operatingSystem": "Any (web browser)", "isAccessibleForFree": True,
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "keywords": EN_KW}
    head = f'''<html lang="en">
<meta charset="utf-8">
<meta name="google-site-verification" content="bryzPAcWRN4Hwgt496mnyXiavkjmP55d1n6cCNNOclI" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Closed Loop — Aquaponics Simulator (free browser game)</title>
<meta name="description" content="{EN_DESC}">
<meta name="keywords" content="{EN_KW}">
<link rel="canonical" href="{EN_URL}">
<link rel="alternate" hreflang="ja" href="https://shigezox.github.io/closed-loop/earth/aquaponics.html">
<link rel="alternate" hreflang="en" href="{EN_URL}">
<link rel="alternate" hreflang="x-default" href="{EN_URL}">
<meta name="theme-color" content="#0f1a17">
<meta property="og:site_name" content="Closed Loop">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="ja_JP">
<meta property="og:title" content="Closed Loop — an aquaponics simulator">
<meta property="og:description" content="{EN_SHORT}">
<meta property="og:type" content="website">
<meta property="og:url" content="{EN_URL}">
<meta property="og:image" content="https://shigezox.github.io/closed-loop/earth/og.jpg">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="670">
<meta property="og:image:alt" content="Closed Loop title screen: a pixel-art greenhouse with fish tanks">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Closed Loop — an aquaponics simulator">
<meta name="twitter:description" content="{EN_SHORT}">
<meta name="twitter:image" content="https://shigezox.github.io/closed-loop/earth/og.jpg">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False)}
</script>'''
    return html[:i] + head + html[j:]
def apply(html):
    html = en_head(html)
    for a, b in PATCH:
        if a in html: html = html.replace(a, b)
        else: print('EN-PATCH MISS', a[:70])
    return usd_apply(html)

# ---- 英語版のお金：アメリカの値段（2026-12-18）。直訳の換算ではなく、向こうで実際に払う・売れる値段 ----
# 値段の表は i18n/usd_prices.json（調べた出どころつき）。日本語版の値段は変えない。日本語版に品物を足したら、この表にも足す
USD_CONST = [  # (日本語版の定義, 英語版の定義) — 書き換えられない定数
 ("const ELEC_YEN_PER_KWH = 31;", "const ELEC_YEN_PER_KWH = {ELEC_PER_KWH};"),
 ("const URI_RENT = 10000;", "const URI_RENT = {URI_RENT};"),
 ("const FRY_YEN = 200;", "const FRY_YEN = {FRY};"),
 ("BSF_FRASS_YEN = 100;", "BSF_FRASS_YEN = {BSF_FRASS_PER_KG};"),
 ("const SOL_SELL = 16;", "const SOL_SELL = {SOL_SELL};"),
 ("const MAIN_FUND = 3000000;", "const MAIN_FUND = {MAIN_FUND};"),
 ("const WAGE = 1350;", "const WAGE = {WAGE};"),
 ("S.money -= add * 0.25; ledger(S, 'water', -add * 0.25); S.stats.waterBill = (S.stats.waterBill || 0) + add * 0.25;",
  "S.money -= add * {WATER_PER_L}; ledger(S, 'water', -add * {WATER_PER_L}); S.stats.waterBill = (S.stats.waterBill || 0) + add * {WATER_PER_L};"),
 # 小さい魚の値段（円の式 → ドル。食用は1gあたり、金魚は観賞用）
 ("return isFood(f) ? Math.max(sp.fryPrice || 20, Math.round(f.w * 0.6)) : Math.max(20, Math.round(20 + f.w * 1.5));",
  "return isFood(f) ? Math.max(sp.fryPrice || 0.15, Math.round(f.w * 0.011 * 100) / 100) : Math.max(0.15, Math.round((0.15 + f.w * 0.033) * 100) / 100);"),
 # 売り場の値段は25セント刻み（1円刻みのままだと、トマト1個 $0.45 が $1 になる）
 ("function uriUnitYen(S2, lot) { return Math.max(1, Math.round(lot.base * uriMul(S2))); }",
  "function uriUnitYen(S2, lot) { return Math.max(0.25, Math.round(lot.base * uriMul(S2) * 4) / 4); }"),
]
def usd_apply(html):
    import os
    U = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'i18n', 'usd_prices.json'), encoding='utf-8'))
    for a, b in USD_CONST:
        for k, v in U.items():
            if not isinstance(v, (dict, list)): b = b.replace('{' + k + '}', repr(v))
        if a in html: html = html.replace(a, b)
        else: print('USD MISS', a[:60])
    B = U.get('balance', {}); mul = B.get('setup_mul', 1)  # 難しさを日本版にそろえる（作者の判断B）
    if B.get('MAIN_FUND'): html = html.replace(f"const MAIN_FUND = {U['MAIN_FUND']!r};", f"const MAIN_FUND = {B['MAIN_FUND']!r};")
    scale = lambda v: {k: scale(x) for k, x in v.items()} if isinstance(v, dict) else round(v * mul)
    U['MAIN_KIT'] = scale(U['MAIN_KIT']); U['SU_SHOP'] = scale(U['SU_SHOP'])
    data = {'shop': {k: v['usd'] for k, v in U['shop'].items()},
            'plants': {k: [v['usd_per_harvest'], v['seed_usd']] for k, v in U['plants'].items()},
            'fish': {k: [v['usd_per_lb_live'], v.get('usd_base_each', 0), v['fry_usd_each']] for k, v in U['fish'].items()},
            'kit': U['MAIN_KIT'], 'mainFish': U['MAIN_FISH'], 'suShop': U['SU_SHOP'], 'sol': U['SOL_PKG'], 'kitFry': U['KIT_FRY'], 'kitSmall': U['KIT_SMALL']}
    js = ('\n// ---- 英語版：アメリカの値段に差し替える（en_patch.py が作る） ----\n(function () { const U = ' + json.dumps(data) + ';\n'
          '  const miss = []; for (const it of SHOP) { if (!(it.price > 0)) continue; if (U.shop[it.id] != null) it.price = U.shop[it.id]; else miss.push(it.id); } if (miss.length) console.warn("USD price missing", miss);\n'
          '  for (const k in U.plants) if (PLANT[k]) { PLANT[k].price = U.plants[k][0]; PLANT[k].seed = U.plants[k][1]; }\n'
          '  for (const k in U.fish) if (FISH[k]) { const [lb, base, fry] = U.fish[k]; FISH[k].sell = w => Math.round((base + w / 453.6 * lb) * 100) / 100; FISH[k].fryPrice = fry; }\n'
          '  Object.assign(MAIN_KIT, U.kit); for (const k in U.mainFish) if (MAIN_FISH[k]) MAIN_FISH[k].price = U.mainFish[k];\n'
          '  Object.assign(SU_SHOP, U.suShop); SOL_PKG.forEach((p, i) => { if (U.sol[i] != null) p.yen = U.sol[i]; }); KIT.FRY_YEN = U.kitFry; KIT.SMALL_YEN = U.kitSmall;\n'
          '})();\n')
    i = html.rindex('</script>')
    html = html[:i] + js + html[i:]
    # 通貨の記号。正規表現の中の ¥ は \$ にしてから、残りを $ に
    html = html.replace("replace(/¥/g, '')", "replace(/\\$/g, '')").replace('[-¥\\d.,]', '[-$\\d.,]')
    return html.replace('¥', '$').replace('℃', '°C')
