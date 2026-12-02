# アクアポニックス工房（地球版・保存版）

火星版（Closed Loop: Mars）へ全振りする前の、地球の家庭用40L水槽バージョンの一式です（2026-12-01 時点）。

- 公開先（動くもの）: https://claude.ai/artifact/Pnkfnw5GWxiu37P2LUfvRp
- `aquaponics.html` が組み上がった1枚もの。ブラウザで開けばそのまま遊べます。
- 分割ソース: `head.html`（CSS）・`body.html`・`sim.js`（計算）・`tips.js`（豆知識）・`sfx.js`（音）・`icons.js`・`ui.js`（画面）・`gfx.js`（絵）・`fish2.js`（魚）・`helper2.js`（アルバイト）
- 組み立て順: head + body + `<script>` sim, tips, sfx, icons `</script>` + `<script>` ui, gfx, fish2, helper2 `</script>`
- 保存データは localStorage の `aquaponics-koubou-v1`（火星版は `closed-loop-mars-v1` で別）。
