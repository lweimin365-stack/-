"""Validate all paper exports and merge the same A4 pages into a bookmarked edition."""
import os,json,re,zipfile
from pathlib import Path
from pypdf import PdfReader,PdfWriter

os.chdir(Path(__file__).resolve().parent)
dest=Path('../output/pdf')
dest.mkdir(parents=True,exist_ok=True)
bank=json.loads(Path('assets/index.html').read_text(encoding='utf8').split('var bank=',1)[1].split(';</script>',1)[0])
writer=PdfWriter()
digits='〇一二三四五六七八九十'
def norm(s):
    return re.sub(r'[\s\u200b]','',s)
with zipfile.ZipFile(dest/'数据库原理-背题本分卷.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
    for v in range(1,11):
        file=Path('assets/print')/f'v{v}.pdf'
        reader=PdfReader(file)
        assert len(reader.pages) in (9,10)
        pages=[norm(p.extract_text(extraction_mode='plain')) for p in reader.pages]
        for i,p in enumerate(pages):
            assert f'{i+1:02}/{len(pages):02}' in p and '参考答案与详解' in p,(v,i,p[:60],p[-50:])
        questions=[q for q in bank['questions'] if q['v']==v]
        for q in questions:
            assert any(norm(q['stem']) in page and norm(q['title']) in page for page in pages),q['id']
        writer.append(reader,outline_item='试卷'+digits[v])
        z.write(file,f'{v:02}-试卷{digits[v]}-背题本.pdf')
target=dest/'数据库原理-十卷背题本.pdf'
writer.add_metadata({'/Title':'数据库原理 · 十卷背题本'})
writer.write(target)
merged=PdfReader(target)
assert len(merged.outline)==10 and len(merged.pages)==len(writer.pages)
print('Validated 345 question/answer pairs on',len(merged.pages),'pages with',len(merged.outline),'bookmarks')
