# 英語版だけの手直し：日本語の文章を読んで判定している所（正規表現など）を、英語の文章に合わせて書き換える
# (日本語版のコード, 英語版のコード) の組。訳が入ってから中身を埋める。見つからなければ知らせる
PATCH = [
]
def apply(html):
    for a, b in PATCH:
        if a in html: html = html.replace(a, b)
        else: print('EN-PATCH MISS', a[:60])
    return html
