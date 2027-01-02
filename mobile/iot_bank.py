"""Keep PDF keys, supplemental explanations and the priority handout separate."""
from base64 import b64encode
from html import escape
from pathlib import Path
from io import BytesIO
import json
import pypdfium2 as pdf
from iot_focus import diagram,table,focus_questions

def excerpt(doc,page,box,caption):
    pg=doc[page-1]
    im=pg.render(scale=1350/pg.get_width()).to_pil().convert('RGB')
    im=im.crop(im.convert('L').point(lambda x:255 if x<158 else 0).getbbox())
    im=im.crop(tuple(round(k*d) for k,d in zip(box,im.size*2)))
    out=BytesIO()
    im.save(out,format='JPEG',quality=89)
    return '<figure class="sourceFigure"><img src="data:image/jpeg;base64,'+b64encode(out.getvalue()).decode()+'" alt="'+caption+'"><figcaption>'+caption+'</figcaption></figure>'

def build_iot():
    data=json.loads(Path('inputs/iot-course.json').read_text('utf8'))
    docs=[];data['originals']=[]
    for name in '一二三四五六七八九':
        path=Path('inputs/iot-pdfs')/f'复习题{name}.pdf'
        raw=path.read_bytes()
        docs.append(pdf.PdfDocument(raw))
        data['originals'].append(dict(name=path.name,pages=len(docs[-1]),data=b64encode(raw).decode('ascii')))
    assert [len(p) for p in docs]==[8,7,12,4,5,4,7,2,4]
    data['volumes'].append('标红必考题')
    focus=list(focus_questions())
    for q in focus:
        pt=data['points'][q['tags'][0]]
        q.update(c=pt['ch'],title=pt['name'])
    refs={'iot8q5':focus[12],'iot9q1':focus[38]}
    for q in data['questions']:
        uid=q['id'];v=q['v']
        q.update(vols=[v],g='',warn=bool(q.get('warn')))
        if q['k']==2:
            q['ans']={'A':'√','B':'×'}.get(q['ans'],q['ans'])
            assert q['ans'] in ('√','×')
        if q.get('derived'):q['ans']=q['derived']
        if q['k'] in (1,6):
            assert len(q['choices'])<=8 and q['ans'] and (q['k']==1)==(len(q['ans'])==1)
            assert all(x in 'ABCDEFGH'[:len(q['choices'])] for x in q['ans'])
        content=escape(q['answerText']).replace('\n','<br>')
        body='<p class="verbatim">'+content+'</p>' if content else '<p>原卷未标答案，见下方备考参考。</p>'
        p=q.get('answerPage',q['pdfPage'])
        heading='原卷图示' if q.get('figureText') else '原题库答案' if content else '原卷说明'
        if 'nodes' in q:
            q['figure']=diagram('3.29' if uid=='iot4q4' else '3.46')
            depth=[0]
            for parent in q['parents']:depth.append(depth[parent-1]+1)
            body+=table([['节点','深度','Cskip','地址']]+[[i+1,d,[21,5,1,0][d],a] for i,(d,a) in enumerate(zip(depth,q['nodes']))])
        if uid=='iot6q7':body+=excerpt(docs[5],3,(.055,.20,1,.717),'纯 ALOHA 的两种碰撞')
        if uid=='iot9q3':body+=excerpt(docs[8],1,(0,.405,1,.771),'NB-IoT 远程抄表系统')
        if uid=='iot9q4':
            body+=excerpt(docs[8],2,(0,0,1,1),'图 1　发卡硬件连接')
            body+=excerpt(docs[8],3,(0,0,1,.73),'图 2、3　刷卡开门与上位机软件')
        notes=escape(q['guide'])
        if uid in refs:
            ref=refs[uid]
            notes=escape(ref['answerText'])+'<br>详见标红必考题第 '+str(ref['j'])+' 条。'
            q['guide']=ref['answerText']
        if uid=='iot4q5':notes+=' 标红题第 11 条假设 6 号先加入，原卷表中为 9 号先加入，两者地址互换。'
        if uid=='iot4q3':notes+=' 标红题第 4 条保留更多中间小数，得 107.546 bit。'
        if uid=='iot5q10':
            q['choicesHtml']=[s.replace('P_signal','P<sub>signal</sub>').replace('P_noise','P<sub>noise</sub>') for s in q['choices']]
        q['ex']=(f'<div class="sourceAnswer"><div class="sourceHeading"><b>{heading}</b><small>复习题{"一二三四五六七八九"[v-1]} · 第 {p} 页</small></div>'+body+'</div>'+
            '<div class="studyNotes"><div class="studyHeading">'+('补充讲解' if content else '备考参考 · '+('据同页简答推断' if q.get('derived') else '据标红题详解'))+'</div><p>'+notes+'</p></div>')
    for doc in docs:doc.close()
    data['questions']=focus+data['questions']
    assert len({q['id'] for q in data['questions']})==126
    return data
