# 地球版の英語化（2026-12-17）。火星版の i18n_apply.py の読み取り部分を写して、英語版だけ「日本語の文字列 → 英語の文字列」に直接差し替える
# 日本語版 aquaponics.html は一切変えない。英語版 aquaponics-en.html は別のページ・別のセーブ
#   python3 i18n_tool.py extract   … i18n/strings.json を作り直す（id は前の版を引き継ぐ）
#   python3 i18n_tool.py seed      … 火星版の訳で使えるものを i18n/out_mars.json に写す
#   python3 i18n_tool.py batches N … まだ訳の無い文を N 個の束（i18n/batch_XX.json）に分ける
import re,json,glob,os,sys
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

def build_files():
    s=open(os.path.join(HERE,'build_earth.py'),encoding='utf-8').read()
    return [f for f in re.findall(r"r\('([^']+)'\)",s) if f.endswith('.js')]
def load_dict():
    d={}
    for f in sorted(glob.glob(os.path.join(HERE,'i18n','out_*.json'))):
        for it in json.load(open(f,encoding='utf-8')): d[it['id']]=it['en']
    strings=json.load(open(os.path.join(HERE,'i18n','strings.json'),encoding='utf-8'))
    return {s['ja']:d[s['id']] for s in strings if s['id'] in d}
def fill(pat,exprs):
    return re.sub(r'\{(\d+)\}', lambda m: '${'+exprs[int(m.group(1))]+'}' if int(m.group(1))<len(exprs) else m.group(0), pat)
def esc_tpl(s): return s.replace('\\','\\\\').replace('`','\\`').replace('${','\\${')
def apply_en(src, D, stats, miss):
    """日本語の文字列を英語の文字列に置き換える（訳が無いものは日本語のまま残して数える）"""
    out=[];last=0
    for s,e,k in scan(src):
        if k=='c': continue
        lit=src[s:e]
        if k=='t':
            pat,ex=split_template(lit[1:-1])
            ex2=[apply_en(x,D,stats,miss) for x in ex]
            rep='`'+fill(pat,ex2)+'`' if ex2!=ex else lit
            if jp.search(pat) and not is_key(src,s,e):
                en=D.get(pat)
                if en is None: stats['miss']+=1; miss.append(pat)
                else: rep='`'+fill(esc_tpl(en),ex2)+'`'; stats['hit']+=1
            if rep!=lit: out.append(src[last:s]); out.append(rep); last=e
        else:
            if not jp.search(lit) or is_key(src,s,e): continue
            pat=lit[1:-1]; en=D.get(pat)
            if en is None: stats['miss']+=1; miss.append(pat); continue
            q=lit[0]; out.append(src[last:s]); out.append(q+en.replace('\\','\\\\').replace(q,'\\'+q)+q); last=e; stats['hit']+=1
    out.append(src[last:]); return ''.join(out)
def extract():
    p=os.path.join(HERE,'i18n','strings.json'); old={x['ja']:x for x in json.load(open(p,encoding='utf-8'))} if os.path.exists(p) else {}
    nid=max([x['id'] for x in old.values()]+[-1])+1; seen={}; items=[]
    for f in build_files():
        found=[]; collect(open(os.path.join(HERE,f),encoding='utf-8').read(),found)
        for pat,tpl in found:
            if pat in seen: seen[pat]['n']+=1; (f in seen[pat]['files']) or seen[pat]['files'].append(f); continue
            if pat in old: it=dict(old[pat]); it['files']=[f]; it['n']=1
            else: it={'id':nid,'ja':pat,'files':[f],'n':1,'tpl':tpl}; nid+=1
            seen[pat]=it; items.append(it)
    json.dump(items,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=0); print('strings',len(items),sum(len(i['ja']) for i in items),'chars')
def seed():
    mars={}
    md={x['id']:x['en'] for f in glob.glob(os.path.join(HERE,'..','mars','i18n','out_*.json')) for x in json.load(open(f,encoding='utf-8'))}
    for s in json.load(open(os.path.join(HERE,'..','mars','i18n','strings.json'),encoding='utf-8')):
        if s['id'] in md: mars[s['ja']]=md[s['id']]
    S=json.load(open(os.path.join(HERE,'i18n','strings.json'),encoding='utf-8'))
    out=[{'id':s['id'],'en':mars[s['ja']]} for s in S if s['ja'] in mars]
    json.dump(out,open(os.path.join(HERE,'i18n','out_mars.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=0); print('seeded',len(out))
def batches(n):
    S=json.load(open(os.path.join(HERE,'i18n','strings.json'),encoding='utf-8')); D=set()
    for f in glob.glob(os.path.join(HERE,'i18n','out_*.json')): D|={x['id'] for x in json.load(open(f,encoding='utf-8'))}
    todo=[{'id':s['id'],'ja':s['ja'],'file':s['files'][0]} for s in S if s['id'] not in D]
    tot=sum(len(t['ja']) for t in todo); per=tot/n; b=[];cur=[];c=0
    for t in todo:
        cur.append(t); c+=len(t['ja'])
        if c>=per and len(b)<n-1: b.append(cur); cur=[]; c=0
    if cur: b.append(cur)
    for f in glob.glob(os.path.join(HERE,'i18n','batch_*.json')): os.remove(f)
    for i,x in enumerate(b): json.dump(x,open(os.path.join(HERE,'i18n','batch_%02d.json'%i),'w',encoding='utf-8'),ensure_ascii=False,indent=0)
    print('todo',len(todo),tot,'chars in',len(b),'batches')
if __name__=='__main__':
    a=sys.argv[1:]
    if a[:1]==['extract']: extract()
    elif a[:1]==['seed']: seed()
    elif a[:1]==['batches']: batches(int(a[1]))
