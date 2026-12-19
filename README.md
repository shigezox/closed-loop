# Closed Loop — an aquaponics simulator

**▶ Play in English (free, browser, phone or PC): https://shigezox.github.io/closed-loop/en/**

Raise fish and grow vegetables in their water. Bacteria turn fish waste into fertilizer for the plants, and the plants clean the water and return it to the fish. A robot does the work and asks you only for decisions.

- Computed hourly from real numbers: water temperature, dissolved oxygen, pH, KH, ammonia, nitrite, nitrate, chloride, potassium, iron
- Fish: tilapia, channel catfish, rainbow trout. Vegetables: lettuce, tomato, basil, Swiss chard, watercress, water spinach
- The robot states facts only; you make the calls. Three stages by climate (tropical, temperate, cold)
- Pixel art; runs from a single HTML file (no server needed)

日本語は下に。

---

# Closed Loop — アクアポニックス育成シミュレーションゲーム

**▶ 遊ぶ（無料・ブラウザ・スマホ対応）: https://shigezox.github.io/closed-loop/**

魚を育てて、その水で野菜を育てる「アクアポニックス」のシミュレーションゲームです。
ティラピアに餌をやると、フンからアンモニアが出て、菌が亜硝酸・硝酸に変え、それをトマトやレタスが吸って水がきれいになる。
この見えない循環を、ロボットに指示を出しながら回します。

- 本物の数字で動く：水温・溶存酸素・pH・KH・アンモニア・亜硝酸・硝酸・カリウム・鉄を1時間ごとに計算
- 魚：ティラピア・ナマズ・ニジマス・金魚。育ち・食い・繁殖・水の悪さによる弱り
- 野菜：トマト・レタス・バジル・チャード・クレソン・空芯菜。光・温度・肥料・pHで育ちと品質が決まる
- ロボットは事実だけを言い、判断はあなたがする。気候（熱帯・温暖地・寒冷地）ごとの3つのステージ
- ドット絵、1枚のHTMLで動く（サーバー不要）



---

# Closed Loop: Mars（仮題）

火星の居住モジュールの農業区画で、アクアポニックス（ティラピア＋水耕栽培）を26か月回して、乗員4人を補給便まで生かすサバイバル・シミュレーション。
1枚の HTML で動く（サーバー不要・ブラウザで開くだけ）。日本語／英語。

- 遊ぶ: `mars/mars.html` をブラウザで開く（英語は末尾に `?lang=en`）
- 地球版（家庭の90cm水槽から屋外500Lへ。縦持ちのスマホはカード画面）: `earth/aquaponics.html`（`?ui=pc` で従来画面、`?ui=cards` でカード画面を強制）

## 構成

```
earth/   地球版（手直し中。序章＝90cm水槽、本編＝屋外500L・分離層。火星版の土台になったもの）
mars/    火星版のソースとビルド
  head.html body.html sim.js tips.js sfx.js icons.js ui.js gfx.js fish2.js helper2.js   … 共通の土台（地球版から引き継いだ計算と画面）
  mars.js        環境（太陽光43%・外気・砂嵐）、外部カメラ
  marsecon.js    ペイロード（kg）と電力（kWh）の経済
  marsi18n.js    言語（TXT/L・HTMLの骨組みの英訳）
  mars2.js       部屋の絵：タンク2本・ろ過列・NFTラック4台、段単位の操作、画面合わせ
  marsfood.js    備蓄食の時計、ジャガイモ、ECLSSの回収窒素、RASの設備
  marschain.js   因果連鎖・ゲームオーバー・「別の手だったら」の再計算・任務の記録
  marsboard.js   壁の計器（水質・ECLSS）とタンク内カメラ
  marsbrief.js   積み荷（マニフェスト）・最初の状況説明・豆知識の整理
  marscomms.js   地球との通信（光の時間の遅延・太陽合の途絶）
  marsclean.js   地球の名残の掃除・火星の到達点
  marsvit.js     ビタミンと壊血病
  marstank2.js   タンク02（回収水で開ける予備・魚の分割・過密）
  marscrew.js    乗員3人からの受信メッセージ（ドット絵の顔）
  build_mars.py  ビルド：土台＋火星層を連結し、地球向けの文言を差し替え、英訳を埋め込んで mars.html を作る
  i18n/          英訳の辞書（strings.json＝原文、out_*.json＝訳）と翻訳ガイド
  tests/         Playwright の確認スクリプト（通しの780ソル試験など）
docs/    設計メモ
```

## ビルドと確認

```sh
cd mars
python3 build_mars.py          # → mars.html
cd tests
node m2shot.js                 # 画面が出てエラーが無いか
node fullrun.js                # 自動操縦で780ソルを通しで回し、結末を比べる
node earthscan.js              # 画面に地球の言葉が残っていないか（日本語）
node earthscan_en.js           # 同（英語）
```

Playwright と Chromium が要る。`mars.html` は生成物だが、そのまま遊べるようにコミットしている。

## 英訳

ソースは日本語のまま書き、`build_mars.py` がビルド時に日本語の文字列を `TXT('日本語', 'English')` に置き換える。
訳の無い文字列はビルドの最後に件数が出る。新しい文言を足したら `python3 i18n_extract.py` で抜き出し、`i18n/GUIDE.md` に沿って訳して `i18n/out_NN.json` に入れる。
火星層の手書きの文言は最初から `L('日本語', 'English')` で書く。

セーブは localStorage の `closed-loop-mars-v1`（地球版は `aquaponics-koubou-v1`）。
