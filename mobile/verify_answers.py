"""Check original answer text, bundled IoT scans and all printable review books."""
from pathlib import Path
from base64 import b64decode
import hashlib, json, re, os
from lxml import html
import pypdfium2 as pdf

os.chdir(Path(__file__).resolve().parent)
def read(n): return json.loads(Path(n+'.json').read_text('utf8'))
def tight(s): return re.sub(r'[\s\u200b\ufeff]', '', s)
def flat(s): return ''.join(map(flat,s)) if isinstance(s,list) else s

def verify():
    page=Path('assets/index.html').read_text('utf8')
    db=json.loads(page.split('var bank=',1)[1].split(';</script>',1)[0])['questions']
    osq,mc,net,iot=[read('build/'+name+'-bank')['questions'] for name in ('os','mcu','network','iot')]
    for name in ('os','mcu','network','iot'):
        expected=Path('build/'+name+'-bank.json').read_text('utf8').replace('</','<\\/')
        assert expected in page,name
    raw=read('inputs/originals')
    base=read('inputs/os-course')
    oskeys=[s[4:] for s in base['paragraphs'] if s.startswith(('【答案】','【判断】'))]
    supplement=read('inputs/os-supplement')['questions']
    mcu_data=read('inputs/mcu-course')
    iot_source=read('inputs/iot-course')
    assert len({q['id'] for q in db+osq+mc+net+iot})==835
    checks={}
    for q in db+osq+mc+net:
        root=html.fragment_fromstring(q['ex'],create_parent=True)
        first,second=root
        uid=q['id']
        assert first.get('class')=='sourceAnswer' and second.get('class')=='studyNotes',uid
        original=tight(first.text_content())
        def contains(*parts):
            for part in parts:
                assert part and tight(flat(part)) in original,(uid,str(part)[:66])
        if uid in raw['database']:
            src=raw['database'][uid]
            assert q['answerText']==src['answer']
            contains(src['answer'])
            if q['ans']: assert q['ans']==src['answer']
            if 'figure' in src: assert src['figure'] in q['ex']
        elif uid in raw['network']:
            src=raw['network'][uid]
            assert q['stem']==src['stem'] and q['choices']==src.get('options',[]) and q['ans']==src.get('letter','')
            contains(*src['answer'])
            if uid=='netq61': assert src['figure'] in q['ex']
        elif uid.startswith('mcu'):
            ref=mcu_data[q['j']-1]
            assert ref['stem']==q['stem'] and ref['options']==q['choices']
            if ref['answer']: contains(ref['answer'])
            if q['k']==4: contains(ref['code'])
            if q['ans']: assert q['ans']==ref['answer'][0]
        elif q['v']==5:
            ref=next(x for x in supplement if x['id']==uid)
            contains(ref['answer'],ref['explanation'])
            if 'answerTable' in ref: contains(ref['answerTable'])
        else:
            i=osq.index(q)
            contains(oskeys[i])
            if q['k']==3:
                a,b=[(303,314),(319,332),(337,353)][q['j']-1]
                assert first.find('.//pre').text_content()=='\n'.join(base['paragraphs'][a:b])
            if q['k']==4 and q['j']<=2: contains(base['tables'][q['j']-1])
        checks[uid]=[tight(t.text_content()) for t in first.xpath('.//p|.//pre|.//td|.//th') if t.get('class')!='lead']

    source_by_id={q['id']:q for q in iot_source['questions']}
    assert len(iot)==126 and [sum(q['v']==v for q in iot) for v in range(1,11)]==[11,8,14,5,16,9,12,7,4,40]
    assert len({q['id'] for q in iot})==126
    originals=read('build/iot-bank')['originals']
    assert len(originals)==9 and sum(x['pages'] for x in originals)==53
    for v,(name,original) in enumerate(zip('一二三四五六七八九',originals),1):
        source=Path('inputs/iot-pdfs')/f'复习题{name}.pdf'
        assert source.name==original['name']
        assert hashlib.sha256(source.read_bytes()).digest()==hashlib.sha256(b64decode(original['data'])).digest()
    focus=read('inputs/iot-focus')
    assert len(focus)==40
    keys={1:'ABCDF AD ABCEFG BD A BD C ABE C BCD BCEG',2:'B ACD B C ABC B C A',
          3:'ABDEFG ABC E B CE ABDEF C E C ABDFH C CD B D',5:'C A B D C B B B B A ABC ABC ABCD ABC ABC',
          6:'ABD AD √ √ √ √ √ √ √',7:'A',8:'× B √ C B',10:'C A D A C D A B C D A B A B'}
    for v,letters in keys.items():
        assert [q['ans'] for q in iot if q['v']==v and q['choices']]==letters.split(),v
    for q in iot:
        uid=q['id']
        assert q['vols']==[q['v']]
        root=html.fragment_fromstring(q['ex'],create_parent=True)
        src=root.find('.//div[@class="sourceAnswer"]')
        assert src is not None
        if q.get('focus'):
            ref=focus[q['j']-1]
            for key in ('stem','ans','choices','originalNo','chapter'): assert q[key]==ref[key],uid
            for k,t in ref['blocks']:
                if k not in ('公式行','图'): assert tight(flat(t)) in tight(src.text_content()),(uid,k)
            assert len(src.findall('.//p[@class="iotMath"]'))==sum(k=='公式行' for k,t in ref['blocks'])
            assert not re.search('[⟦⟧{}]',src.text_content())
        else:
            ref=source_by_id[uid]
            assert all(1<=p<=originals[q['v']-1]['pages'] for p in [q['pdfPage'],q.get('answerPage',1)])
            for key in ('k','stem','choices','answerText','pdfPage'):assert q[key]==ref[key],(uid,key)
            if q['k']==2:assert q['ans'] in ('√','×')
            if q['k']==1:assert len(q['ans'])==1
            if q['k']==6:assert 1<len(q['ans'])<=len(q['choices'])
            if not q['answerText']:assert uid in ['iot7q7','iot8q5','iot9q1'] and q['warn']
            if uid=='iot5q10':assert q['choices'][0]=='SNR = P_signal / P_noise'
        assert tight(q['answerText']) in tight(src.text_content()),uid
        checks[uid]=[tight(q['stem'])]+[tight(t.text_content()) for t in src.xpath('.//p|.//td|.//th') if t.get('class')!='iotMath']
    print('Verified 835 records including 40 handout items, 86 PDF exercises and 9 bundled scans')
    seen=set();failures=[]
    for v in range(1,36):
        if v<=10: qs=[q for q in db if q['v']==v]
        elif v<=15: qs=[q for q in osq if v-10 in q['vols']]
        elif v<=21: qs=[q for q in mc if v-15 in q['vols']]
        elif v<=25: qs=[q for q in net if v-21 in q['vols']]
        else: qs=[q for q in iot if q['v']==v-25]
        doc=pdf.PdfDocument(f'assets/print/v{v}.pdf')
        pages=[tight(doc[i].get_textpage().get_text_range().replace('\ufffe','-')) for i in range(len(doc))]
        if v<=25: assert sum(p.count('原题库答案') for p in pages)==len(qs),v
        for q in qs:
            uid=q['id']
            texts=[t for t in pages if tight(q['stem']) in t]
            missing=[s for s in checks[uid] if not any(s in t for t in texts)]
            if missing or not texts: failures.append((v,uid,len(texts),[s[:38] for s in missing][:2]))
            else: seen.add(uid)
        doc.close()
    print('Checked all 35 PDFs, unique items with matching stems and answers:',len(seen))
    assert len(seen)==835 and not failures,failures

if __name__=='__main__': verify()
