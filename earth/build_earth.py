# 地球版の組み立て：head + body + <script> sim, tips, sfx, icons </script> + <script> ui, gfx, …（後付けの層） </script>
r = lambda f: open(f, encoding='utf-8').read()
def build(r): return r('head.html') + r('body.html') + "<script>\n" + r('sim.js') + "\n" + r('tips.js') + "\n" + r('sfx.js') + "\n" + r('icons.js') + "\n</script>\n<script>\nvar CLOUD_HAD_LOCAL = (() => { try { return !!localStorage.getItem('aquaponics-koubou-v1'); } catch (e) { return false; } })();\n" + r('ui.js') + "\n" + r('gfx.js') + "\n" + r('cards.js') + "\n" + r('result.js') + "\n" + r('trim.js') + "\n" + r('zen.js') + "\n" + r('scopepx.js') + "\n" + r('robot.js') + "\nconst TITLE_IMG = 'title.png'; // タイトルの絵（別ファイル。公開時に title.png を一緒に出す。夜明け前の全景ドット絵）\n" + r('stage.js') + "\n" + r('version.js') + "\n" + r('setup.js') + "\n" + r('shop.js') + "\n" + r('fishpow.js') + "\n" + r('tour.js') + "\n" + r('expand.js') + "\n" + r('gameover.js') + "\n" + r('rbpow.js') + "\n" + r('monitor.js') + "\n" + r('cloud.js') + "\n" + r('count.js') + "\n" + r('line.js') + "\n" + r('line2.js') + "\n" + r('line3.js') + "\n" + r('grade.js') + "\n" + r('fryshop.js') + "\n" + r('solar.js') + "\n" + r('kaki.js') + "\n" + r('kitchen.js') + "\n" + r('advisor.js') + "\n" + r('clog.js') + "\n" + r('data.js') + "\n" + r('audio.js') + "\n" + r('music2.js') + "\n" + r('patch.js') + "\n" + r('trouble.js') + "\n" + r('rules2.js') + "\n" + r('speedui.js') + "\n" + r('voice.js') + "\n</script>\n"
html = build(r)
open('aquaponics.html', 'w', encoding='utf-8').write(html)
print('built', len(html))

# ---- 英語版（2026-12-17）：日本語の文字列だけ英語に差し替えた別のページ。日本語版は上のまま変えない。セーブも別 ----
import os
if os.path.exists('i18n/strings.json'):
    import i18n_tool; D = i18n_tool.load_dict(); st = {'hit': 0, 'miss': 0}; miss = []
    def r_en(f):
        s = r(f)
        if f.endswith('.js'): return i18n_tool.apply_en(s, D, st, miss)
        if f == 'head.html' and os.path.exists('head_en.html'): return r('head_en.html')
        return s
    en = build(r_en).replace("'aquaponics-koubou-v1'", "'aquaponics-koubou-en-v1'")
    import en_patch; en = en_patch.apply(en)
    open('aquaponics-en.html', 'w', encoding='utf-8').write(en)
    print('built en', len(en), 'translated', st['hit'], 'miss', st['miss'])
