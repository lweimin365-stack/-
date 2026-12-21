"""One-time import of the 2026–27 semester 1 DOCX. Retain only course content."""
from pathlib import Path
import json, re, sys, textwrap
from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph

def read_questions(path):
    rows = []
    for block in Document(path).iter_inner_content():
        if isinstance(block, Table):
            assert len(block.rows)==len(block.columns)==1
            code = textwrap.dedent(block.cell(0,0).text).strip()
            assert '#include' in code and 'code' not in rows[-1]
            assert ('answer' in rows[-1]) == (len(rows)>=163)
            rows[-1]['code'] = code
            continue
        assert isinstance(block, Paragraph)
        s = block.text.strip()
        if not s or re.match(r'^[一二三四]、', s):
            continue
        m = re.fullmatch(r'(\d+)\.\s*(.+)', s, re.S)
        if m:
            assert int(m[1])==len(rows)+1
            rows.append(dict(n=int(m[1]),stem=m[2],options=[]))
        elif rows:
            q = rows[-1]
            if re.match(r'^[ABCD]\.',s):
                assert s[0]=='ABCD'[len(q['options'])]
                q['options'].append(s[2:].strip())
            elif s.startswith('参考答案'):
                assert 'answer' not in q
                q['answer'] = re.sub(r'^参考答案(?:（要点）)?：\s*','',s)
            elif 'answer' in q:
                q['answer'] = (q['answer']+'\n'+s).strip()
            else:
                q['stem'] += '\n'+s
    assert len(rows)==174
    for q in rows:
        assert len(q['options'])==(4 if q['n']<=120 else 0)
        assert ('code' in q)==(q['n']>=152)
        if q['n']<=120:
            assert q['answer'][0] in 'ABCD' and all(q['options'])
        if q['n']<163:
            assert q['answer']
    return rows

if __name__=='__main__':
    data=read_questions(sys.argv[1])
    Path(__file__).with_name('inputs').joinpath('mcu-course.json').write_bytes(
        (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
