# Translation guide — Closed Loop (Earth), Japanese → English

Context: a browser simulation game about aquaponics. The player runs a small commercial aquaponics farm in a greenhouse on a plot of land: fish tanks (tilapia, catfish, rainbow trout, goldfish), a solids separator, grow beds (media beds, NFT, rafts), a farm stand that sells produce and fish, a black soldier fly (BSF) bin, and a humanoid robot that does all the work and asks the player for decisions. Everything is computed hourly from real numbers (water temperature, dissolved oxygen, pH, KH, ammonia, nitrite, nitrate, potassium, iron). Three stages by climate: tropical, temperate, cold. The money is yen (¥) and stays yen.

Tone: quiet, plain, a little dry. The robot states facts only: it never gives the answer, never says why, never cheers. Customers at the stand say short, calm remarks (no exclamation marks). Tips and notes read like a good field manual. US English.

## Rules (strict)
1. Output ONLY a JSON array: `[{"id": <same id>, "en": "<translation>"}, ...]` covering every id in the batch, same order. Write it with the Write tool to the output path you are given. No commentary in the file.
2. Placeholders `{0}`, `{1}` … are code expressions. Keep every placeholder, the same tokens. You may reorder them. Never add or drop one.
3. Keep HTML tags and attributes exactly (`<b>`, `<small>`, `<span class="...">`, `<br>`, `data-a="..."`, `style="..."`). Translate only the readable text between tags. Never translate ids, class names, data-* values, or CSS.
4. If an entry is clearly not human-readable text (a CSS rule, a key, a code fragment, a lone punctuation mark used for joining like `、` or `・`), translate only the punctuation to its English equivalent (`、`→`, `, `・`→` · `, `。`→`. `, `：`→`: `, `（`→` (`, `）`→`)`) and keep everything else.
5. Units and symbols: mg/L, g, kg, L, L/min, W, kWh, %, ppm, ℃ → °C, °dKH stays. Keep numbers. Japanese counters disappear: `3匹` → `3 fish`, `4株` → `4 plants`, `2台` → `2 units` (or the noun), `10日` → `10 days`, `1日目` → `Day 1`.
6. Full-width punctuation → ASCII. 「」 → quotes or nothing. ・ → ` · ` or a comma. （）→ ( ). Ellipsis `…` stays.
7. Keep length close to the Japanese. Buttons ≤ 4 words. Gauge labels 1–2 words.
8. Japanese wording that speaks of "I/me" from the robot: the robot uses "I" plainly ("I fed the fish.").
9. Lines that start with `ロボ：` become `Robot: `. `お客さん「…」` becomes `Customer: "…"`.

## Glossary (use consistently)
- ロボ / ロボット = the robot · 電池 = battery · 充電台 = charging dock · 作業中/充電中/待機 = working / charging / idle · 停電 = power outage · 予備 = backup
- 水槽/タンク/IBC = tank · 分離槽/固形分離 = separator / solids separator · 汚泥/ヘドロ = sludge · 排泥 = sludge drain · ベッド/培地 = grow bed · メディアベッド = media bed · NFT = NFT · いかだ/ラフト = raft · ハイドロボール/ハイドロトン = clay pebbles · 苗床 = nursery tray · 苗 = seedling · 株 = plant
- ハウス = greenhouse · 土地 = land/plot · 据え付け = setup · 開業 = opening · 売り場 = farm stand · 棚 = shelf · 品出し = restocking · レジ = register · 厨房 = kitchen · 加工用 = for processing · 卸す/まとめて卸す = sell wholesale · 評判 = reputation · 品質 = quality · 売れた品質 = sold quality · 手持ち/所持金 = cash · 元手 = starting funds · 黒字/赤字 = in the black / in the red · 電気代 = electricity · 収入/出費 = income / expenses
- ティラピア = tilapia · ナマズ = catfish · ニジマス = rainbow trout (short: trout) · 金魚 = goldfish · 稚魚 = fry · 親魚 = broodfish · 出荷サイズ = market size · 選別 = grading · 餌 = feed · 給餌 = feeding · 食い = appetite · 食べ残し = uneaten feed · フン = waste · やせる = get thin · 鼻上げ = gasping at the surface · 酸欠 = low oxygen · 白点病 = ich · 死んだ魚 = dead fish
- ロメインレタス = romaine lettuce · 中玉トマト = mid-size tomato · スイートバジル = sweet basil · スイスチャード = Swiss chard · クレソン = watercress · 空芯菜 = water spinach (kangkong) · とう立ち = bolting · 収穫 = harvest · 植える/植え付け = plant/planting · 種まき = sowing · 摘む = pick · 尻腐れ = blossom-end rot · 受粉 = pollination
- アンモニア = ammonia · 亜硝酸 = nitrite · 硝酸 = nitrate · 塩化物 = chloride · 硝化菌/菌 = nitrifying bacteria / bacteria · 菌の処理力 = bacteria capacity · 立ち上げ = cycling · 溶存酸素/酸素 = dissolved oxygen / oxygen · KH = KH · カキ殻 = oyster shell · KHの粉 = KH powder · pHの粉 = pH powder · カリウム = potassium · 鉄 = iron · 食塩/塩 = salt · 試験紙 = test strip · 色見本 = color chart · 水換え = water change · 足し水 = top-up · 脱塩素剤/カルキ抜き = dechlorinator · 井戸水 = well water
- アメリカミズアブ / BSF = black soldier fly (BSF) · 幼虫 = larvae · フラス = frass · 残飯 = food scraps · ミミズコンポスト = worm bin
- エアポンプ = air pump · ブロワー = blower · エアストーン = air stone · 水中ポンプ = submersible pump · ヒーター = heater · 加温機 = heater unit · 冷却ファン = cooling fan · 遮光 = shade cloth · 保温カーテン = thermal curtain · 育成LED = grow light · タイマー = timer · pHコントローラー = pH controller · 顕微鏡 = microscope
- 熱帯 = tropical · 温暖地 = temperate · 寒冷地 = cold climate · 亜熱帯 = subtropical · 梅雨 = rainy season · 台風 = typhoon · 雪 = snow · 晴れ/くもり/雨 = sunny / cloudy / rain
- 決まりごと = Rules · 記録 = Log · 全景 = Overview · アップ = close-up · 一時停止 = pause · ステージ = stage · クリア = clear · ひと区切り = milestone
- しない = Don't · もう聞かない = Don't ask again · わかりました = Understood · はい/いいえ = Yes / No · 戻る = Back · 閉じる = Close
- Verdict words (gauges, one or two words): 出ていない = none · 少し = trace · 魚に負担 = stress · 魚に危険 = danger · 肥料が足りない = low for crops · ちょうどよい = good · 多め = high · 魚に多すぎ = too high for fish · 十分 = enough · 空き = empty
