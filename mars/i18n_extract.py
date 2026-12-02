import re,json,sys
files=['ui.js','gfx.js','sim.js','tips.js','helper2.js','marsecon.js','mars2.js','marsfood.js','marschain.js','marsboard.js','marsbrief.js','body.html','mars.js']
jp=re.compile(r'[぀-ヿ一-鿿！-｠　-〿]')
TOK=re.compile(r"(?P<s>'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\")|(?P<t>`(?:[^`\\]|\\.)*`)|(?P<c>//[^\n]*|/\*.*?\*/)", re.S)
def split_template(body):
    # returns (pattern with {n}, [exprs])
    out=[];exprs=[];i=0;n=0
    while i<len(body):
        if body.startswith('${',i):
            j=i+2;depth=1
            while j<len(body) and depth:
                if body[j]=='{':depth+=1
                elif body[j]=='}':depth-=1
                j+=1
            exprs.append(body[i+2:j-1]);out.append('{%d}'%n);n+=1;i=j
        else: out.append(body[i]);i+=1
    return ''.join(out),exprs
def tokens(s):
    for m in TOK.finditer(s):
        yield m
uniq={};order=[]
for f in files:
    s=open(f,encoding='utf-8').read()
    for m in tokens(s):
        if m.group('c'): continue
        lit=m.group(0)
        if not jp.search(lit): continue
        # skip object keys / case labels
        pre=s[max(0,m.start()-40):m.start()]; post=s[m.end():m.end()+20]
        if re.search(r'[{,]\s*$',pre) and re.match(r'\s*:',post): continue
        if re.search(r'\bcase\s*$',pre): continue
        if lit[0]=='`': pat,ex=split_template(lit[1:-1])
        else: pat,ex=lit[1:-1],[]
        key=pat
        if key not in uniq: uniq[key]={'id':len(order),'ja':pat,'files':[],'n':0,'tpl':lit[0]=='`'}; order.append(key)
        uniq[key]['n']+=1
        if f not in uniq[key]['files']: uniq[key]['files'].append(f)
items=[uniq[k] for k in order]
json.dump(items,open('i18n/strings.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(items), sum(len(i['ja']) for i in items))
# batches
import math
B=[('ui',[i for i in items if i['files'][0]=='ui.js']),('sim',[i for i in items if i['files'][0]=='sim.js']),('tips',[i for i in items if i['files'][0]=='tips.js']),('rest',[i for i in items if i['files'][0] not in('ui.js','sim.js','tips.js')])]
k=0
for name,lst in B:
    size={'ui':4,'sim':2,'tips':3,'rest':2}[name]
    per=math.ceil(len(lst)/size)
    for b in range(size):
        chunk=lst[b*per:(b+1)*per]
        if not chunk: continue
        json.dump([{'id':i['id'],'ja':i['ja']} for i in chunk],open(f'i18n/batch_{k:02d}.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
        print(f'batch_{k:02d}',name,len(chunk),sum(len(i['ja']) for i in chunk)); k+=1
