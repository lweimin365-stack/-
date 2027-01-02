"""Import the marked revision handout. Retain its order, tables and Word math."""
from pathlib import Path
from zipfile import ZipFile
from lxml import etree as ET
import sys,re,json
ROOT=Path(__file__).resolve().parent

def parse(path):
    with ZipFile(path) as z:
        root=ET.fromstring(z.read('word/document.xml'),ET.XMLParser(resolve_entities=False,no_network=True))
    ns=root.nsmap
    body=root.find('w:body',ns)
    def text(node):return ''.join(node.xpath('.//w:t/text()',namespaces=ns))
    def style(node):return ''.join(node.xpath('./w:pPr/w:pStyle/@w:val',namespaces=ns)) or ET.QName(node).localname
    def math(n):
        tag=ET.QName(n).localname
        if tag=='t':return n.text or ''
        if tag in ('sSub','sSup'):
            a,b=map(math,list(n)[-2:])
            return a+('_{' if tag=='sSub' else '^{')+b+'}'
        if tag=='f':return '⟦'+math(n[-2])+'⟧/⟦'+math(n[-1])+'⟧'
        return ''.join(map(math,n))
    out=[];chapter=0;pages='';q=None
    for i,n in enumerate(body):
        s,t=style(n),text(n)
        if s=='Heading1':
            chapter=int(re.match(r'第 (\d+) 章',t)[1])
            pages='教材'+t.split('教材')[1];continue
        if s=='Heading2' and i not in (30,66,122):
            if '教材' in t:pages='教材'+t.split('教材')[1]
            continue
        if s=='题干' or i==122:
            label,stem=t.split('　',1)
            if i==122:stem+='。'+text(body[123])
            if i==11:stem+='\n'+text(body[12])
            if i==81:label='补录 · '+label
            q=dict(chapter=chapter,originalNo=label,stem=stem,pages=pages,choices=[],blocks=[])
            if i==81:q['blocks'].append(['说明',text(body[80])])
            out.append(q);continue
        if not q or i in (12,80,123) or s=='sectPr':continue
        if s=='选项':
            opts=n.xpath('.//w:t/text()',namespaces=ns)
            for opt in opts:
                assert opt.startswith('ABCD'[len(q['choices'])]+'.')
                q['choices'].append(opt[2:].strip())
        elif s=='tbl':
            q['blocks'].append([s,[[text(cell) for cell in row.findall('w:tc',ns)] for row in n.findall('w:tr',ns)]])
        elif s=='公式行':q['blocks'].append([s,math(n)])
        elif i in (35,47):q['tree']='3.29' if i==35 else '3.46'
        elif i in (154,177):q['blocks'].append(['图','meter' if i==154 else 'cell'])
        elif t:q['blocks'].append([s,t])
    assert len(out)==40 and sum(len(q['choices']) for q in out)==56
    assert sum(k=='tbl' for q in out for k,_ in q['blocks'])==15
    assert sum(k=='公式行' for q in out for k,_ in q['blocks'])==12
    for q in out:
        a=next(t for k,t in q['blocks'] if k=='p' and t.startswith('答案　'))
        q['ans']=a[3] if q['choices'] else ''
        if q['choices']:assert q['ans'] in 'ABCD'
    return out

if __name__=='__main__':
    data=parse(sys.argv[1])
    (ROOT/'inputs/iot-focus.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n','utf8')
    print(len(data),'focus items')
