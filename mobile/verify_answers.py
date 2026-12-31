"""Check the actual offline study data and its A4 exports against source text."""
from pathlib import Path
import json, re, os
from lxml import html
import pypdfium2 as pdf

os.chdir(Path(__file__).resolve().parent)
def read(n):return json.loads(Path(n+'.json').read_text('utf8'))
def tight(s):return re.sub(r'[\s\u200b\ufeff]','',s)
def flat(s):return ''.join(map(flat,s)) if isinstance(s,list) else s
def verify():
    page=Path('assets/index.html').read_text('utf8')
    db=json.loads(page.split('var bank=',1)[1].split(';</script>',1)[0])['questions']
    osq,mc,net=[read('build/'+name+'-bank')['questions'] for name in ('os','mcu','network')]
    for name in ('os','mcu','network'):
        expected=Path('build/'+name+'-bank.json').read_text('utf8').replace('</','<\\/')
        assert expected in page,name
    raw=read('inputs/originals')
    base=read('inputs/os-course')
    oskeys=[s[4:] for s in base['paragraphs'] if s.startswith(('【答案】','【判断】'))]
    supplement=read('inputs/os-supplement')['questions']
    mcu=read('inputs/mcu-course')
    assert len({q['id'] for q in db+osq+mc+net})==709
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
            if q['ans']:assert q['ans']==src['answer']
            if 'figure' in src:assert src['figure'] in q['ex']
        elif uid in raw['network']:
            src=raw['network'][uid]
            assert q['stem']==src['stem'] and q['choices']==src.get('options',[]) and q['ans']==src.get('letter','')
            contains(*src['answer'])
            if uid=='netq61':assert src['figure'] in q['ex']
        elif uid.startswith('mcu'):
            ref=mcu[q['j']-1]
            assert ref['stem']==q['stem'] and ref['options']==q['choices']
            if ref['answer']:contains(ref['answer'])
            if q['k']==4:contains(ref['code'])
            if q['ans']:assert q['ans']==ref['answer'][0]
        elif q['v']==5:
            ref=next(x for x in supplement if x['id']==uid)
            contains(ref['answer'],ref['explanation'])
            if 'answerTable' in ref:contains(ref['answerTable'])
        else:
            i=osq.index(q)
            contains(oskeys[i])
            if q['k']==3:
                a,b=[(303,314),(319,332),(337,353)][q['j']-1]
                assert first.find('.//pre').text_content()=='\n'.join(base['paragraphs'][a:b])
            if q['k']==4 and q['j']<=2:contains(base['tables'][q['j']-1])
        checks[uid]=[tight(t.text_content()) for t in first.xpath('.//p|.//pre|.//td|.//th') if t.get('class')!='lead']
    print('Verified 709 original-answer panels and independent supplementary sections')
    seen=set();failures=[]
    for v in range(1,26):
        qs=([q for q in db if q['v']==v] if v<=10 else
            [q for q in osq if v-10 in q['vols']] if v<=15 else
            [q for q in mc if v-15 in q['vols']] if v<=21 else [q for q in net if v-21 in q['vols']])
        doc=pdf.PdfDocument('assets/print/v%d.pdf'%v)
        # PDFium reports a line-ending hyphen as FFFE on wrapped MAC addresses.
        pages=[tight(p.get_textpage().get_text_range().replace('\ufffe','-')) for p in doc]
        assert sum(p.count('原题库答案') for p in pages)==len(qs),v
        for q in qs:
            uid=q['id']
            texts=[t for t in pages if tight(q['stem']) in t]
            missing=[s for s in checks[uid] if not any(s in t for t in texts)]
            if missing or not texts:
                failures.append((v,uid,len(texts),[s[:38] for s in missing][:2]))
            else:seen.add(uid)
        doc.close()
    print('Checked all 25 PDFs, unique items with matching text:',len(seen))
    assert len(seen)==709 and not failures,failures
if __name__=='__main__':verify()
