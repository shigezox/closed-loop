# 地球版の組み立て：head + body + <script> sim, tips, sfx, icons </script> + <script> ui, gfx, fish2, helper2 </script>
r = lambda f: open(f, encoding='utf-8').read()
html = r('head.html') + r('body.html') + "<script>\n" + r('sim.js') + "\n" + r('tips.js') + "\n" + r('sfx.js') + "\n" + r('icons.js') + "\n</script>\n<script>\n" + r('ui.js') + "\n" + r('gfx.js') + "\n" + r('fish2.js') + "\n" + r('helper2.js') + "\n" + r('deco.js') + "\n" + r('drawer.js') + "\n" + r('cards.js') + "\n" + r('result.js') + "\n" + r('door.js') + "\n" + r('human.js') + "\n" + r('sep.js') + "\n" + r('trim.js') + "\n" + r('bsfpx.js') + "\n" + r('ibc.js') + "\n" + r('zen.js') + "\n" + r('bedpx.js') + "\n" + r('scopepx.js') + "\n" + r('chips.js') + "\n" + r('robot.js') + "\n" + r('stage.js') + "\n" + r('setup.js') + "\n" + r('shop.js') + "\n" + r('fishpow.js') + "\n" + r('tour.js') + "\n" + r('patch.js') + "\n</script>\n"
open('aquaponics.html', 'w', encoding='utf-8').write(html)
print('built', len(html))
