"""Build the read-only answer section separately from authored study notes."""
from html import escape
import json
import re
from pathlib import Path

sources = json.loads(Path(__file__).with_name('inputs').joinpath('originals.json').read_text('utf8'))

def paragraph(s):
    return '<p class="verbatim">'+escape(s)+'</p>'

def display(original, notes, location=''):
    where = '<small>'+escape(location)+'</small>' if location else ''
    return ('<section class="sourceAnswer"><div class="sourceHeading"><b>原题库答案</b>'+where+
            '</div>'+original+'</section><div class="studyNotes"><div class="studyHeading">补充讲解</div>'+notes+'</div>')

def figure(data,caption):
    kind='png' if data.startswith('iVBOR') else 'jpeg'
    return (f'<figure class="sourceFigure"><img src="data:image/{kind};base64,{data}" alt="{caption}">'
            f'<figcaption>{caption}</figcaption></figure>')

def grid(rows):
    body=''
    for i,row in enumerate(rows):
        tag='td' if i else 'th'
        body+='<tr>'+''.join(f'<{tag}>{escape(x)}</{tag}>' for x in row)+'</tr>'
    return '<div class="tablewrap"><table>'+body+'</table></div>'

def mark_db(bank):
    assert set(sources['database'])=={q['id'] for q in bank['questions']}
    for q in bank['questions']:
        ref=sources['database'][q['id']]
        key=ref['answer']
        k=q['k']
        normalize=lambda s:re.sub(r'\s|[（〔]\s*\d+\s*分[）〕]','',s)
        assert normalize(q['stem'])==normalize(ref['stem']),q['id']
        if k<=2:
            assert q['ans']==key
            if k==1:
                assert list(map(normalize,q['choices']))==list(map(normalize,ref['options']))
            q['answerText']=key
            lead,rest=q['ex'].split('</p>',1)
            q['ex']=display(lead+'</p>',rest,f'PDF 第 {ref["page"]} 页')
            continue
        if k==4:
            equation=re.sub(r'([πσ])([^（]+)（',r'\1<sub>\2</sub>（',escape(key))
            first='<p class="sourceAlgebra">'+equation+'</p>'
        elif k==5:
            sql,sep,comment=key.partition('\n注：')
            first='<pre>'+escape(sql)+'</pre>'
            if sep:
                first+=paragraph(sep.strip()+comment)
        else:
            first=paragraph(key)
        if 'schedule' in ref:
            first=paragraph(key.split('时刻 事务 T1')[0].strip())+grid(ref['schedule'])
        if 'figure' in ref:
            first+=figure(ref['figure'],f'原卷 E-R 图 · PDF 第 {ref["figurePage"]} 页')
        q['answerText']=key
        notes=q['ex'].replace('考场写法','帮助记忆')
        q['ex']=display(first,notes,f'PDF 第 {ref["page"]} 页')

def mark_network(bank):
    assert set(sources['network'])=={q['id'] for q in bank['questions']}
    for n,q in enumerate(bank['questions'],1):
        ref=sources['network'][q['id']]
        assert q['id']=='netq'+str(n) and q['ans']==ref.get('letter','')
        q['stem']=ref['stem']
        if 'options' in ref:
            q['choices']=ref['options']
        if 'materials' in ref:
            q['g']='net-q'+str(n)
            tables=ref['materials']
            assert len(tables)==2
            bank['groups'][q['g']]='<h3>原题路由表</h3><h4>当前路由表</h4>'+grid(tables[0])+'<h4>邻居发来的路由表</h4>'+grid(tables[1])
        if 'figure' in ref and n!=61:
            material=bank['groups'][q['g']]
            title,rest=material.split('</h3>',1)
            bank['groups'][q['g']]=title+'</h3>'+figure(ref['figure'],f'第 {n} 题原图')+('<details><summary>查看文字与示意图</summary>'+rest+'</details>')
        raw=ref['answer']
        q['answerText']='\n'.join(x if isinstance(x,str) else '\n'.join(' | '.join(r) for r in x) for x in raw)
        body=''.join(paragraph(x) if isinstance(x,str) else grid(x) for x in raw)
        if n==61:
            body+=figure(ref['figure'],'原题库标准波形图')
        notes=q['ex'].split('<h4>换个说法</h4>',1)[1]
        if q['ans']:
            body='<p class="lead">'+q['ans']+'　'+escape(q['choices']['ABCD'.index(q['ans'])])+'</p>'+body
        q['ex']=display(body,notes,f'PDF 第 {ref["page"]} 页')
