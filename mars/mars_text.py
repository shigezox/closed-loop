# 火星ビルドだけの文言差し替え（土台の「売る・買う・円・ショップ」を火星の言葉に）。build_mars.py から読み込む
UI = [
 ('<button class="btn" data-a="feederAuto">${S.feederAuto ? \'おまかせ中（止まっています）\' : \'おまかせにする\'}</button>', ''),
 ("""      <button class="btn" data-a="feederAuto">${S.feederAuto ? 'おまかせ中' : 'おまかせにする'}</button>
""", ""),
 ("""      <button class="btn" data-a="feederAuto">${S.feederAuto ? 'おまかせ（魚に合わせる）' : '量を固定'}</button>
""", ""),
 (""" + (shopTab === '生き物' ? `<div class="item"><div class="tx"><b>錦鯉／チョウザメ</b><div class="w">家庭の水槽には大きすぎます。段階②「ハウス」の1トン水槽から。</div></div></div>` : '');""", """ + (shopTab === '生き物' ? `<div class="item"><div class="tx"><b>${TXT('生き物は積んでいない', 'No livestock in the stores')}</b><div class="w">${TXT('魚はタンクにいる40匹だけ。地球のように取り寄せては増やせない。増やすなら、タンクの中で殖やす（オスメス混合・水温が合えば産む。稚魚はタンク02に分けられる）。', 'The fish are the 40 in the tank. Nothing can be ordered in. To get more, breed them (mixed sex, they spawn when the water is right; fry can be moved to tank 02).')}</div></div></div>` : '');"""),
 ("""  rows.push(confirmKey === 'reset'
    ? `<div class="set confirm"><label>本当に最初からやり直しますか？今のデータは消えます。</label><button class="btn" data-a="reset">やり直す</button><button class="btn" data-a="cancel">やめる</button></div>`
    : `<div class="set"><label>最初からやり直す</label><button class="btn" data-a="reset">やり直す…</button></div>`);""", ""),
 ("S.shell > 0 ? 'お店へ' :", "S.shell > 0 ? 'マニフェストへ' :"),
 ("{ go: 'ヒーターを買う' }", "{ go: '予備ヒーターを出庫' }"),
 ("{ go: '餌を買う' }", "{ go: '餌を出庫する' }"),
 ("・出荷サイズ${bigN}匹（約¥${bigY.toLocaleString()}）", "・食べられる大きさ${bigN}匹（可食部 約${bigY.toLocaleString()}g）"),
 ("ショップで買い直しを。", "予備ポンプに交換を（マニフェスト）。"),
 ("大きい魚を売るか、小さい魚を間引きましょう。", "大きい魚を食卓へ回すか、タンク02を開けて分けましょう。"),
 ("大きい魚を売る・栽培ベッドを増やす・餌を控える、のどれかを。", "大きい魚を食卓へ回すか、餌を控えるか、どちらかを。"),
 ("出荷サイズ${big.length}匹をまとめて売る ¥${bigYen.toLocaleString()}", "食べられる大きさ${big.length}匹をまとめて食卓へ（可食部 約${bigYen.toLocaleString()}g）"),
 ("sub: '池用の大型給餌器をショップで'", "sub: '回数を増やすか、手で足す'"),
 ("機材名と価格は2026年時点の参考実勢価格です。数値モデルは", "機材名は実在の物に寄せています。数値モデルは"),
 ("'もう一度押すと売ります'", "'もう一度押すと決まる'"),
 ("'買い直す（ショップ）'", "'交換する（マニフェスト）'"),
 ("'ポンプを買い直す'", "'予備ポンプに交換（マニフェスト）'"),
 ("'餌を買う'", "'餌を出庫する'"),
]
SIM = [
 ("no3: '硝酸が溜まりすぎた。作物を増やすか水換えを。',", "no3: '硝酸が溜まりすぎた。作物を増やすか、液肥や窒素を控える。',"),
 ("ポンプが空運転で壊れました。ショップで買い直してください。", "ポンプが空運転で壊れました。マニフェストの予備ポンプに交換してください。"),
 ("を間引いて、¥${yen} で引き取ってもらいました。", "を間引きました。"),
 ("餌が足りません。ショップで買えます。", "餌が足りません。マニフェストから出庫してください。"),
 ("プロホース（底床掃除ホース）がありません。ショップで買えます。", "汚泥を抜く道具がありません。"),
 ("卵をくわえているメスは売れません。", "卵をくわえているメスは食卓へ回せません。"),
 ("を ¥${yen.toLocaleString()} で売りました。`, 'good');\n", "を食卓へ回しました。`, 'good');\n"),
 ("売れる大きさの魚がいません（金魚40g・ティラピア250g以上）。", "食べられる大きさの魚がいません（250g以上）。"),
]
GFX = [("'ポンプを買い直す'", "'予備ポンプに交換（マニフェスト）'")]
EN = {
 'マニフェストへ': 'To manifest', '予備ヒーターを出庫': 'Issue the spare heater', '出庫する': 'Issue', '餌を出庫する': 'Issue feed',
 '{0}匹{1}': None,
 '予備ポンプに交換を（マニフェスト）。': 'Swap in the spare pump (manifest).',
 '大きい魚を食卓へ回すか、タンク02を開けて分けましょう。': 'Send the big fish to the galley, or open tank 02 and split them.',
 '大きい魚を食卓へ回すか、餌を控えるか、どちらかを。': 'Either send the big fish to the galley or cut back the feed.',
 'もう一度押すと決まる': 'press again to confirm', '交換する（マニフェスト）': 'Swap (manifest)', '予備ポンプに交換（マニフェスト）': 'Swap in the spare pump (manifest)',
 'ポンプが空運転で壊れました。マニフェストの予備ポンプに交換してください。': 'The pump ran dry and broke. Swap in the spare pump from the manifest.',
 '小さい魚{0}匹を間引きました。': 'Culled {0} small fish.',
 '餌が足りません。マニフェストから出庫してください。': 'Not enough feed. Issue some from the manifest.',
 '汚泥を抜く道具がありません。': 'No tool to drain the sludge.',
 '卵をくわえているメスは食卓へ回せません。': 'A female brooding eggs cannot go to the galley.',
 '{0}（{1}g・{2}cm）を食卓へ回しました。': '{0} ({1} g · {2} cm) sent to the galley.',
 '食べられる大きさの魚がいません（250g以上）。': 'No fish at eating size (250 g and up).',
 '大きくなった魚（{0}）を食卓へ回しました。': 'Sent the grown fish ({0}) to the galley.',
}
