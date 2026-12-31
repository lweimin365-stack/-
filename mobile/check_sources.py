"""Reconcile the five provided documents, without depending on a local user directory.
Run with the two PDFs then both OS Word documents then the MCU Word document.
Use --refresh once to rebuild the PDF excerpts and restore the original code indentation.
"""
import argparse, base64, hashlib, io, json, re
from pathlib import Path
from zipfile import ZipFile
from docx import Document
import pdfplumber
import pypdfium2 as pdf
from import_mcu import read_questions

root = Path(__file__).resolve().parent
inputs = root / 'inputs'

def read(name):
    return json.loads((inputs / (name+'.json')).read_text('utf8'))

def clean(t):
    return re.sub(r'\s', '', t)

def page_span(text, start, end, offset):
    a = offset + text.count('\f',0,start)
    b = offset + text.count('\f',0,end)
    return str(a) if a == b else f'{a}–{b}'

def flow(s):
    # Keep numbered steps, paragraphs, and schedule lines. Undo PDF line wraps only.
    s = s.strip()
    return re.sub(r'(?<![。！？：；])\s*\n\s*(?![①-⑳•]|（\d+）|t\d+\s|T\d+[：:]|时间 |时刻 |注：)',
                  lambda m: ' ' if s[m.start()-1].isascii() or s[m.end():m.end()+1].isascii() else '',s.strip()).strip()

def images(doc, with_mask=False):
    found = {}
    for n,p in enumerate(doc,1):
        for obj in p.get_objects(filter=[pdf.raw.FPDF_PAGEOBJ_IMAGE]):
            buf = io.BytesIO()
            if with_mask:
                # The ER diagrams use a separate transparency mask for lines and labels.
                x,y,r,t=obj.get_bounds()
                crop=(x,y,p.get_width()-r,p.get_height()-t)
                p.render(scale=3.25,crop=crop).to_pil().save(buf,format='PNG')
            else:
                obj.extract(buf)
            blob = buf.getvalue()
            assert n not in found and blob.startswith((b'\xff\xd8',b'\x89PNG'))
            found[n] = base64.b64encode(blob).decode()
    return found

def database(path):
    doc = pdf.PdfDocument(path)
    pages = [p.get_textpage().get_text_range().replace('\r','') for p in doc]
    diagrams = {n:fig for n,fig in images(doc,with_mask=True).items() if n>34}
    assert len(pages)==81 and len(diagrams)==10
    text = '\n\f\n'.join(p.split('\n',1)[1] for p in pages[34:])
    exams = list(re.finditer(r'试卷[一二三四五六七八九十]参考答案',text))
    assert len(exams)==10
    result = {}
    for v,exam in enumerate(exams,1):
        start = exam.end()
        vol = text[start:exams[v].start() if v<10 else len(text)]
        sections = list(re.finditer('[一二三四五六七]、|（二）用 SQL',vol))
        assert len(sections)==8, (v,len(sections))
        for k,section in enumerate(sections,1):
            base = start+section.end()
            sec = vol[section.end():sections[k].start() if k<8 else len(vol)]
            marks = list(re.finditer(r'(?<!\S)(\d+)．' if k<=3 else r'^（(\d+)）',sec,re.M))
            for i,mark in enumerate(marks,1):
                assert i==int(mark[1])
                uid = f'v{v}k{k}q{i}'
                part = sec[mark.end():marks[i].start() if i<len(marks) else len(sec)].rstrip()
                location = page_span(text,base+mark.start(),base+mark.end()+len(part),35)
                part = part.replace('图 1 本试卷第六大题 E-R 图','').replace('\n\f\n','\n').strip()
                more = {}
                if k<=2:
                    pieces = re.split('[ABCD]．',part) if k==1 else [part]
                    ans, = re.findall('（([ABCD√×])）',pieces[0])
                    stem = re.sub('（[ABCD√×]）','（　）',pieces[0])
                    if k==1:
                        assert len(pieces)==5
                        more['options'] = [flow(x) for x in pieces[1:]]
                elif k==5:
                    stem,ans = re.split(r'(?<=分）)\s*\n',part,maxsplit=1)
                    assert re.match('SELECT|CREATE|GRANT|UPDATE|DELETE|INSERT|REVOKE|ALTER|DROP',ans)
                else:
                    stem,ans = part.split('答：',1)
                    assert clean(ans)==clean(flow(ans))
                    ans = flow(ans)
                if k==7 and i==1:
                    page = list(diagrams)[v-1]
                    more.update(figure=diagrams[page],figurePage=page)
                result[uid]=dict(stem=flow(stem),answer=ans,page=location,**more)
    # Rejoin the transaction schedule split at the page break in paper one.
    with pdfplumber.open(path) as src:
        for v,numbers in [(1,[38,39]),(2,[44]),(9,[76])]:
            rows=[row for n in numbers for row in src.pages[n-1].find_tables()[-1].extract()]
            item=result[f'v{v}k8q2']
            head=item['answer'].index('时刻 事务 T1')
            assert clean(item['answer'][head:])==clean(''.join(''.join(r) for r in rows))
            item['schedule']=[[flow(cell) for cell in row] for row in rows]
    assert len(result)==345
    return result

def network(path):
    drawings = images(pdf.PdfDocument(path))
    assert list(drawings)==[9,12,14,17,19]
    pages,grids = [],[]
    with pdfplumber.open(path) as doc:
        for page in doc.pages:
            # Layout order matters for CRC operators, powers, fractions and a two-page table.
            p = page.crop((46,50,550,790)).filter(lambda x:x.get('upright',True) and x.get('size',0)<16)
            for c in p.chars:
                if c['size']<7:
                    c['text']=c['text'].translate(str.maketrans('0123456789-n','⁰¹²³⁴⁵⁶⁷⁸⁹⁻ⁿ'))
            lines = []
            top = 50
            for table in p.find_tables():
                x,y,r,b = table.bbox
                lines.append(p.crop((46,top,550,y-1)).extract_text(y_tolerance=4))
                lines.append(f'@@{len(grids)}@@')
                grids.append([[flow(c) for c in row] for row in table.extract()])
                top = b+1
            lines.append(p.crop((46,top,550,790)).extract_text(y_tolerance=4))
            pages.append('\n'.join(lines).strip())
    assert len(grids)==18
    text = '\n\f\n'.join(pages)
    marks = list(re.finditer(r'^(\d+)\. ',text,re.M))
    assert len(marks)==80
    result = {}
    for n,mark in enumerate(marks,1):
        assert n==int(mark[1])
        part = text[mark.end():marks[n].start() if n<80 else len(text)].rstrip()
        part = re.sub(r'[二三]、(?:分析|应用)题$', '',part).rstrip()
        loc = page_span(text,mark.start(),mark.end()+len(part),1)
        stem,ans = re.split(r'【(?:解析|参考答案(?:与解答)?)】',part.replace('\f',''))
        more = {}
        if n<=40:
            fields = re.split(r'(?<!\S)[ABCD]\.\s*',stem)
            assert len(fields)==5,(n,fields)
            letter, = re.findall('（\\s*([ABCD])\\s*）',fields[0])
            stem = re.sub('（\\s*[ABCD]\\s*）','（　）',fields[0])
            more.update(letter=letter,options=[flow(t) for t in fields[1:]])
        def parts(s):
            return [grids[int(x[2:-2])] if x.startswith('@@') else flow(x)
                    for x in re.split(r'(@@\d+@@)',s) if x.strip()]
        pieces = parts(stem)
        if len(pieces)>1:
            more['materials']=[x for x in pieces if isinstance(x,list)]
        if n in (57,61,67,74,78):
            more['figure']=drawings[{57:9,61:12,67:14,74:17,78:19}[n]]
        result[f'netq{n}']=dict(stem='\n'.join(x for x in pieces if isinstance(x,str)),answer=parts(ans),page=loc,**more)
    return result

def check_word(os_path,supp_path,mcu_path,refresh):
    base=read('os-course')
    doc=Document(os_path)
    paras=[p.text for p in doc.paragraphs]
    assert [s.strip() for s in paras[4:]]==[s.strip() for s in base['paragraphs'][4:]]
    assert sum(s.startswith(('【答案】','【判断】')) for s in paras)==52
    cells=lambda t:[[c.text for c in r.cells] for r in t.rows]
    assert [cells(t) for t in doc.tables]==base['tables']
    with ZipFile(os_path) as z:
        for i,fig in enumerate(base['images'],1):
            assert base64.b64decode(fig)==z.read(f'word/media/image{i}.png')
    if refresh:
        base['paragraphs'][4:]=paras[4:]
        (inputs/'os-course.json').write_text(json.dumps(base,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    assert base['paragraphs'][4:]==paras[4:]
    rows=[r for t in Document(supp_path).tables[17:] for r in t.rows]
    assert len(rows)==58
    for row,q in zip(rows,read('os-supplement')['questions'],strict=True):
        source,notes=row.cells
        question,answer=source.text.split('原题：',1)[1].split('答案：',1)
        assert clean(question)==clean(q['stem']) and clean(answer)==clean(q['answer']),q['id']
        assert clean(q['explanation']) in clean(notes.text),q['id']
        assert [cells(t) for t in source.tables]==([q['answerTable']] if q.get('answerTable') else [])
    assert read_questions(mcu_path)==read('mcu-course')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files',type=Path,nargs=5)
    parser.add_argument('--refresh',action='store_true')
    args=parser.parse_args()
    db,net,os1,os2,mcu=args.files
    check_word(os1,os2,mcu,args.refresh)
    excerpts=dict(sha256=[hashlib.sha256(f.read_bytes()).hexdigest() for f in args.files],
                  database=database(db),network=network(net))
    if args.refresh:
        (inputs/'originals.json').write_bytes((json.dumps(excerpts,indent=2,ensure_ascii=False)+'\n').encode())
    assert read('originals')==excerpts
    print('Originals verified: database 345, computer networks 80, OS 52 + 58, MCU 174.')

if __name__=='__main__':
    main()
