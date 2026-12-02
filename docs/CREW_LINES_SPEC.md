# 乗員の台詞の書き方（仕様）

人物設定は `docs/CREW.md`。台詞は1人1ファイルの JSON 配列 `mars/crew/lines_<who>.json`（who = cdr / fe / mo）。

## 1本の形
```json
{ "id": "fe_bet_potato_open", "who": "fe", "ja": "芋の初収穫、ソル83に賭けた。外したら私のデザートは君のものだ、農家。", "en": "I've got sol 83 for the first potato. If I'm wrong, my dessert is yours, farmer.",
  "on": "ambient", "mood": ["calm"], "need": { "sol": [10, 60] }, "once": true, "after": null, "w": 1 }
```
- `id`：一意。`<who>_<短い名前>`
- `on`：いつ言うか。`ambient`（ふとした一言）か、下の出来事のどれか
- `mood`：言う人の空気。`calm` / `tired` / `worried` / `grim` のうち当てはまるもの（省略＝どれでも）
- `need`：細かい条件。数値は `[最小, 最大]`（片方は null 可）、真偽は `true` / `false`。下の「事実」から
- `once`：任務中1回だけ（物語の一場面に使う）
- `after`：この id の台詞が先に出ていることが条件（話をつなげる）
- `w`：重み（省略 1）。同じくらい合う候補の中での出やすさ
- `next`：`{ "on": "出来事", "h": 時間 }`。この台詞の後、h時間おいてその出来事の台詞を言わせる（別の人が答える会話に使う）

選び方：出来事か ambient に合う候補のうち、**条件が多く当てはまる（具体的な）台詞が優先**される。無ければ一般的な台詞に落ちる。直近に言った台詞は避ける。

## 出来事（on に書けるもの）
- 収穫・食卓：`firstHarvest`（任務最初の収穫）`firstPotato` `potato`（芋の収穫、2回目以降）`greens`（葉物の収穫）`tomato`（トマト）`fish`（魚を食卓へ）
- 事故：`fishDeath`（魚が死んだ）`massDeath`（一度に何匹も）`pumpFail` `storm`（砂嵐が来た）`outage`（節電に入った）`nitrite`（亜硝酸が危ない）`pLow`（リン不足で育ちが鈍い）`crowd`（タンク過密）
- 体：`vitLow`（ビタミンの貯えが少ない）`scurvy`（壊血病が始まった）`ration90`（配給が9割に）`ration80`（8割に）`weightLoss5`（平均体重が5kg落ちた）`weightLoss9`（9kg）`recovery`（体重の落ち方が止まった・回復）
- 地球：`earthAdvice`（地球から助言が届いた）`earthStale`（届いた助言がもう手遅れ・的外れだった）`conjStart`（太陽合、通信途絶の始まり）`conjMid`（途絶中、毎ソル候補）`conjEnd`
- 設備：`t2open`（タンク02を開けた）`bioOn`（リアクター起動）`bioReady`（液肥ができた）`eva`（船外活動に出た）
- 節目：`sol50` `sol100` `sol200` `sol300` `sol400` `sol500` `sol600` `sol700` `left30`（便まで30ソル）`left7`（7ソル）`shipLanded`（補給便到着＝任務成功）
- 明かし：`cdrSecret`（体重−5kg・ソル150以降、佐藤がルイスの配給に気づく）→ `cdrSecretReply` → `cdrSecretFe`（next でつなぐ）
- 農家を見ている：`farmerNight`（プレイヤーが夜中に3回作業した）
- 個人：`elenaBirthday`（ソル380、ルイスの娘の誕生日。太陽合の最中）`night`（夜、たまに）

## 事実（need に書けるもの）
`sol` `left`（便までのソル）`loss`（平均体重の減り kg）`vit`（ビタミンの貯え ソル）`scurvy`（0〜1）`ration`（0〜1）`farm`（農場の寄与 0〜1）`potatoes`（芋の収穫回数）`harvests`（全収穫回数）`fishEaten`（食卓へ回した魚の数）`fishAlive` `fishDeaths` `pLow`(真偽) `t2Open`(真偽) `bioOn`(真偽) `storm`(真偽) `outage`(真偽) `dust`（0〜1）`conj`(真偽) `hour`（0〜23） `conjDeaths`（直近の通信途絶の間に死んだ魚の数） `nightWork`（夜中の作業回数）

## 書くときの決まり
- 日本語は1文〜2文、40字以内が目安。英語は自然な口語。直訳しない
- **自分（MS＝プレイヤー）を責めない**。呼ぶ時は「農家」（英語 farmer）。不満は地球の管制に向く（置き換え）
- **苦しいほど短く、少なく**。grim は10字前後、ほぼ単語。ユーモアは消える
- **飢えると食べ物の話**（料理、匂い、故郷の味）。「腹が減った」と直接言わない
- 体重が戻り始めても、すぐには笑わない（recovery は控えめに）
- 冗談は人ごとに：ルイス＝親父ギャグ（誰も笑わない）、リンド＝乾いた皮肉・黒い冗談・数える、佐藤＝医者の真顔の冗談
- 好み（音楽・漫画）は設定どおり。出しすぎない（全体の1割程度）
- 科学的に間違ったことは言わせない（火星の重力・ソル・塵・光の遅れ・壊血病の症状など）
- 「買う・売る・お金・円・店」は使わない（積み荷は「出庫」、魚は「食卓へ」）
- 3人の物語：ルイス＝娘エレナ（動画、誕生日がソル380で通信途絶中）、リンド＝賭け帳と数えること、佐藤＝日誌と料理。各5〜8本を once と after でつなぐ
