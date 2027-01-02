"""Create the combined IoT Communications review booklet from its priority handout and nine volumes."""
from pathlib import Path
from pypdf import PdfWriter, PdfReader

ROOT = Path(__file__).resolve().parent
writer = PdfWriter()
for volume in [35,*range(26,35)]:
    path = ROOT / 'assets' / 'print' / f'v{volume}.pdf'
    reader = PdfReader(path)
    writer.append(reader,outline_item='标红必考题' if volume==35 else '复习题'+'一二三四五六七八九'[volume-26])
target = ROOT.parent / 'output' / 'pdf' / '物联网通信技术-126题背题本.pdf'
target.parent.mkdir(parents=True, exist_ok=True)
with target.open('wb') as stream:
    writer.write(stream)
(ROOT/'assets/print/iot-all.pdf').write_bytes(target.read_bytes())
reader = PdfReader(target)
assert len(reader.pages) >= 9
print(target.resolve(), len(reader.pages), target.stat().st_size)
