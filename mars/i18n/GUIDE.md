# Translation guide — Closed Loop: Mars (game UI, Japanese → English)

Context: a browser survival game. A 4-person crew on Mars runs a small aquaponics module (one 300 L tilapia tank, 4 NFT racks × 3 tiers × 4 plants) for 26 months until resupply. Tone: terse, technical, calm, like mission-control UI and a good field manual. No exclamation marks unless the Japanese has one. Prefer short sentences. US English.

Rules (strict):
1. Output ONLY a JSON array: [{"id": <same id>, "en": "<translation>"}, ...] covering every id in the batch, same order. Write it to the output path you are given. No commentary.
2. Placeholders like {0}, {1} are code expressions. Keep every placeholder, same tokens; you may reorder them if English needs it. Never add or drop one. Never translate text inside a placeholder (there is none; they are opaque).
3. Keep HTML tags and attributes exactly (<b>, <small>, <span class="...">, <br>, data-a="...", style="..."). Translate only human-readable text between tags. Do not translate ids or class names.
4. Keep units and symbols: mg/L, kcal, kg, g, L, ℃ → °C, µmol, kWh, %, dKH → °dH. Keep numbers.
5. Full-width punctuation → ASCII. Japanese brackets 「」 → quotes or nothing. ・ → " · " or a comma, as fits. （）→ ( ).
6. Glossary (use consistently):
   ソル = sol · 備蓄（食） = rations (stored food) · 配給 = ration/issue · 積み荷/ペイロード = stores / payload · 出庫 = issue (from stores) · マニフェスト = manifest · 食卓へ = to the galley · 乗員 = crew
   受注… (none) · 水槽/タンク = tank · 培地/ベッド = grow bed (Earth) / channel (Mars) · 段 = tier · ラック = rack · 樋 = trough · 植穴 = plant hole · 苗 = seedling · 株 = plant (count: "4 plants")
   ティラピア = tilapia · 金魚 = goldfish · 稚魚 = fry · 可食部 = edible yield · さばく = dress (a fish) / "eat" in casual lines
   アンモニア = ammonia · 亜硝酸 = nitrite · 硝酸 = nitrate · 硝化菌 = nitrifying bacteria (short: nitrifiers) · 立ち上げ = cycling (of the biofilter) · KH（緩衝力）= KH (buffering) · 緩衝剤/炭酸カリウム = buffer / potassium carbonate · 鉄キレート = iron chelate · 鉄 = iron · カリウム = potassium · pHコントローラー = pH controller
   酸欠 = low oxygen · 鼻上げ = gasping at the surface · 溶存酸素/DO = dissolved oxygen · エアポンプ/ブロワー = air pump / blower · エアストーン = air stone · 散気 = aeration
   フン = waste (fish waste) · 食べ残し = uneaten feed · 汚泥 = sludge · 固形分離器 = solids separator · MBBR = MBBR · ろ過 = filtration · 死骸 = carcass
   餌 = feed · おまかせ = auto · 給餌器 = feeder · ひとつまみ = a pinch · どっさり = a big handful
   収穫 = harvest · 抜く = pull (a plant) · とう立ち = bolting · 黄化/黄色くなる = yellowing · アブラムシ = aphids · 受粉 = pollinate · 葉面散布 = foliar spray · 光/PPFD/DLI = light / PPFD / DLI · LED = LED · タイマー = timer
   砂嵐 = dust storm · 砂（の堆積） = dust (buildup) · 船外活動 = EVA · 節電/ブラウンアウト = load shedding · 電力 = power · 発電 = generation · 補給便 = resupply ship · 帰還機 = ascent vehicle · ECLSS = ECLSS · 回収水 = recovered water · 回収窒素 = recovered nitrogen (urine-derived)
   やること = To do · 記録 = Log · 出来事 = Events · 豆知識 = Notes · 帳簿 = Ledger · 目標 = Goals · 設定 = Settings · 別の端末へ = Transfer · 状況 = Briefing · 任務 = Mission
   お金/円/¥/小遣い (Earth leftovers): translate literally as yen / allowance; they are rarely shown.
7. Keep length similar to the Japanese (UI space is tight). Button labels ≤ 4 words where possible.
8. Verdict words (one or two words): 出ていない = none · 少し = trace · 魚に負担 = stress · 魚に危険 = danger · 肥料が足りない = low for crops · ちょうどよい = good · 多め = high · 魚に多すぎ = too high for fish · pHが落ちやすい = pH may drop · 高め = high · 十分 = enough · 育成中 = growing · 待機 = idle · 空き = empty.
