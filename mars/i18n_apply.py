# ビルド時に Japanese リテラルを L('ja','en') に置き換える（Mars ビルド専用）。辞書は i18n/out_*.json + strings.json
import re,json,glob,os
HERE=os.path.dirname(os.path.abspath(__file__))
jp=re.compile(r'[぀-ヿ一-鿿！-｠　-〿]')
def scan(src):
    """yield (start,end,kind) for top-level string/template/comment tokens; templates handle nested ${} with nested literals"""
    i=0;n=len(src)
    while i<n:
        c=src[i]
        if c=='/' and i+1<n and src[i+1]=='/':
            j=src.find('\n',i); j=n if j<0 else j; yield (i,j,'c'); i=j; continue
        if c=='/' and i+1<n and src[i+1]=='*':
            j=src.find('*/',i+2); j=n if j<0 else j+2; yield (i,j,'c'); i=j; continue
        if c in '\'"':
            j=i+1
            while j<n and src[j]!=c:
                if src[j]=='\\': j+=1
                if src[j]=='\n': break
                j+=1
            yield (i,j+1,'s'); i=j+1; continue
        if c=='`':
            j=skip_template(src,i); yield (i,j,'t'); i=j; continue
        i+=1
def skip_template(src,i):
    """i at opening backtick; return index after closing backtick"""
    j=i+1;n=len(src)
    while j<n:
        c=src[j]
        if c=='\\': j+=2; continue
        if c=='`': return j+1
        if c=='$' and j+1<n and src[j+1]=='{':
            j=skip_expr(src,j+2); continue
        j+=1
    return n
def skip_expr(src,i):
    """i after '${'; return index after matching '}' (handles nested strings/templates/braces)"""
    depth=1;j=i;n=len(src)
    while j<n and depth:
        c=src[j]
        if c in '\'"':
            k=j+1
            while k<n and src[k]!=c:
                if src[k]=='\\': k+=1
                k+=1
            j=k+1; continue
        if c=='`': j=skip_template(src,j); continue
        if c=='{': depth+=1
        elif c=='}': depth-=1
        j+=1
    return j
def split_template(body):
    out=[];exprs=[];i=0;n=0
    while i<len(body):
        if body.startswith('${',i):
            j=skip_expr(body,i+2); exprs.append(body[i+2:j-1]); out.append('{%d}'%n); n+=1; i=j
        else: out.append(body[i]); i+=1
    return ''.join(out),exprs
def is_key(src,s,e):
    pre=src[max(0,s-40):s]; post=src[e:e+20]
    if re.search(r'[{,]\s*$',pre) and re.match(r'\s*:',post): return True
    if re.search(r'\bcase\s*$',pre): return True
    return False
def collect(src, found):
    """collect Japanese literal patterns recursively (also inside template expressions)"""
    for s,e,k in scan(src):
        if k=='c': continue
        lit=src[s:e]
        if k=='t':
            pat,ex=split_template(lit[1:-1])
            for x in ex: collect(x,found)
            if jp.search(pat) and not is_key(src,s,e): found.append((pat,True))
        else:
            if jp.search(lit) and not is_key(src,s,e): found.append((lit[1:-1],False))
def load_dict():
    d={}
    for f in sorted(glob.glob(os.path.join(HERE,'i18n','out_*.json'))):
        try: arr=json.load(open(f,encoding='utf-8'))
        except Exception as e: print('bad json',f,e); continue
        for it in arr: d[it['id']]=it['en']
    strings=json.load(open(os.path.join(HERE,'i18n','strings.json'),encoding='utf-8'))
    return {s['ja']:d[s['id']] for s in strings if s['id'] in d}
def fill(pat,exprs):
    return re.sub(r'\{(\d+)\}', lambda m: '${'+exprs[int(m.group(1))]+'}' if int(m.group(1))<len(exprs) else m.group(0), pat)
def esc_tpl(s): return s.replace('\\','\\\\').replace('`','\\`').replace('${','\\${')
MISS=[]
def apply(src, D, stats):
    out=[];last=0;prev_l_first=False
    for s,e,k in scan(src):
        if k=='c': continue
        lit=src[s:e]
        pre=src[max(0,s-40):s]
        in_L = bool(re.search(r'\b(?:L|TXT)\(\s*$',pre)) or (prev_l_first and bool(re.search(r',\s*$',pre)))
        prev_l_first = bool(re.search(r'\b(?:L|TXT)\(\s*$',pre))
        if k=='t':
            pat,ex=split_template(lit[1:-1])
            ex2=[apply(x,D,stats) for x in ex]  # 式の中の日本語も変換
            ja_tpl='`'+fill(pat,ex2)+'`' if ex2!=ex else lit
            if jp.search(pat) and not is_key(src,s,e) and not in_L:
                en=D.get(pat)
                if en is None: stats['miss']+=1; MISS.append(pat); rep=ja_tpl
                else: rep='TXT(%s, `%s`)'%(ja_tpl, fill(esc_tpl(en),ex2)); stats['hit']+=1
            else: rep=ja_tpl
            if rep!=lit: out.append(src[last:s]); out.append(rep); last=e
        else:
            if not jp.search(lit) or is_key(src,s,e) or in_L: continue
            pat=lit[1:-1]; en=D.get(pat)
            if en is None: stats['miss']+=1; MISS.append(pat); continue
            q=lit[0]; en_lit=q+en.replace('\\','\\\\').replace(q,'\\'+q)+q
            out.append(src[last:s]); out.append('TXT(%s, %s)'%(lit,en_lit)); last=e; stats['hit']+=1
    out.append(src[last:]); return ''.join(out)
if __name__=='__main__':
    D=load_dict(); print('dict',len(D))
