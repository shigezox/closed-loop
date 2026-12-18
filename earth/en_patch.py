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
 ("msg.replace(/ ?¥[\\d,]+ で売りました/, 'put out at the farm stand')", "msg.replace(/ and sold (it|them) for ¥[\\d,]+/, ' and put out at the farm stand')"),
 ("msg.replace(/（品質(\\d+)）/, ", "msg.replace(/ \\(quality (\\d+)\\)/, "),
 ("msg.replace(/売ったのは(\\d+)株・¥[-\\d,]+。/, ", "msg.replace(/Sold (\\d+) plants · ¥[-\\d,]+\\./, "),
 ("L.msg.replace('put out at the farm stand', '').replace(/^(.*?)(摘んで|収穫して)/, (m0, a, v) => a + (v === 'picked' ? 'Picked' : 'Harvested')).replace(/。また伸びてきます。$/, '.') .replace(/。?$/, '') + tag + '.' + tail + (P.type === 'cut' ? 'It will grow back.' : '')",
  "L.msg.replace(/ and put out at the farm stand/, '').replace(/\\s*It will regrow\\.$/, '').replace(/\\.?$/, '') + tag + '. ' + tail + (P.type === 'cut' ? ' It will grow back.' : '')"),
 # 結果の画面：戻るボタンを消す（patch.js）
 ("/<button data-r=\"close\"[^>]*>戻る<\\/button>/", "/<button data-r=\"close\"[^>]*>Back<\\/button>/"),
 # タイトル画面の言語の切り替え：英語版からは日本語版へ
 ('href="https://shigezox.github.io/closed-loop/earth/aquaponics-en.html" hreflang="en" lang="en">English</a>', 'href="https://shigezox.github.io/closed-loop/earth/aquaponics.html" hreflang="ja" lang="ja">日本語</a>'),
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
    return html
