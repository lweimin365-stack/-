from pathlib import Path
from lxml import html
import os, json,re
os.chdir(Path(__file__).resolve().parent)
tree=html.fromstring(Path('inputs/database.html').read_text(encoding='utf8'))
def render(node):
    return html.tostring(node,encoding='unicode',method='html',with_tail=False).replace('viewbox=', 'viewBox=')
def byclass(node,cls):
    return node.xpath('.//*[contains(concat(" ", normalize-space(@class), " "), " '+cls+' ")]')
def inside(node):return ''.join(render(c) for c in node)
def one(node,cls):return byclass(node,cls)[0]
bank={'questions':[],'groups':{},'chapters':{},'extras':{}}
for item in tree.find('.//main'):
    uid=item.get('id',''); cls=item.get('class','').split()
    if 'opening' in cls:
        chapter=item.get('data-c')
        bank['chapters'][chapter]={'title':item.find('.//h2').text_content(),'content':inside(item)}
    elif 'lesson' in cls:bank['chapters'][chapter]['content']+=inside(item)
    elif 'case' in cls:bank['groups'][uid]=inside(item)
    elif 'question' in cls:
        v,k,j=map(int,re.fullmatch('v([0-9]+)k([0-9]+)q([0-9]+)',uid).groups())
        opt=byclass(item,'choices')
        answer=byclass(item,'practice')
        choices=[z.text_content().strip()[1:] for z in opt[0]] if opt else (['正确','错误'] if k==2 else [])
        assert len(choices)==(4 if k==1 else 2 if k==2 else 0)
        h=one(item,'qhead')
        bank['questions'].append(dict(id=uid,v=v,k=k,j=j,c=int(item.get('data-c')),g=item.get('data-g',''),label=h.find('span').text_content(),title=h.find('strong').text_content(),warn=h.find('em') is not None,stem=one(item,'stem').text_content(),choices=choices,ans=answer[0].get('data-answer') if answer else '',ex=inside(one(item,'answer'))))
    elif uid in ['words0','words1','route','check']:bank['extras'][uid]=inside(item)
bank['questions'].sort(key=lambda q:(q['v'],q['k'],q['j']))
assert len(bank['questions'])==345 and len(bank['groups'])==40 and len(bank['chapters'])==8
assert sum(bool(q['ans']) for q in bank['questions'])==150 and sum('<svg' in q['ex'] for q in bank['questions'])==10
assert all(not q['g'] or q['g'] in bank['groups'] for q in bank['questions'])
def txt(n):return Path(n).read_text(encoding='utf8')
bank['points']=json.loads(txt('points.json'))
links=json.loads(txt('question-points.json'))
assert {q['id'] for q in bank['questions']}==set(links)
assert {key for keys in links.values() for key in keys}==set(bank['points'])
for q in bank['questions']:
    q['tags']=links[q['id']]
    assert q['tags'] and len(q['tags'])==len(set(q['tags']))
from experiments import build_labs
labs,sql=build_labs(bank)
# SQLite demonstrations use the runnable examples, not the paper's SQL dialect.
from source_answers import mark_db
mark_db(bank)
data=json.dumps(bank,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
Path('assets').mkdir(exist_ok=True)
Path('assets/lab-sql.json').write_text(json.dumps(sql,ensure_ascii=False),encoding='utf8')
logic=txt('ui.js').replace('/*TUTOR*/','\n'.join(txt(f) for f in ['math-chat.js','tutor.js','study.js','lab.js','recall.js','film.js','studio.js','sim.js','director.js','screening.js','showcase.js','sound.js','editor.js','os-lab.js','mcu-lab.js','network-lab.js','network-models.js','network-cards.js','interactive-model.js','interactive.js','materials-read.js','materials.js','notebook.js','handwriting.js','practice.js','batch.js','companion.js','pet-dock.js','note-links.js','ink-capture.js','selection.js'])).replace('/*ICONS*/',txt('lucide.json')).replace('/*LABS*/',json.dumps(labs,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
from os_bank import build_os
os_data=json.dumps(build_os(),ensure_ascii=False,separators=(',',':'))
Path('build').mkdir(exist_ok=True)
Path('build/os-bank.json').write_text(os_data,encoding='utf8')
logic=logic.replace('/*OS_BANK*/',os_data.replace('</','<\\/'))
from mcu_bank import build_mcu
mcu_data=json.dumps(build_mcu(),ensure_ascii=False,separators=(',',':'))
Path('build/mcu-bank.json').write_text(mcu_data,encoding='utf8')
logic=logic.replace('/*MCU_BANK*/',mcu_data.replace('</','<\\/'))
from network_bank import build_network
network_data=json.dumps(build_network(),ensure_ascii=False,separators=(',',':'))
Path('build/network-bank.json').write_text(network_data,encoding='utf8')
logic=logic.replace('/*NETWORK_BANK*/',network_data.replace('</','<\\/'))
from iot_bank import build_iot
iot_data=json.dumps(build_iot(),ensure_ascii=False,separators=(',',':'))
Path('build/iot-bank.json').write_text(iot_data,encoding='utf8')
logic=logic.replace('/*IOT_BANK*/',iot_data.replace('</','<\\/'))
import base64
clips=[base64.b64encode(Path(f'audio/line{n}.mp3').read_bytes()).decode() for n in range(9)]
logic=logic.replace('/*VOICE_CLIPS*/',json.dumps(clips))
engine={'wasm':base64.b64encode(Path('sql-wasm.wasm').read_bytes()).decode(),'worker':base64.b64encode((txt('sql-wasm.js')+'\n'+txt('sql-worker.js')).encode()).decode()}
logic=logic.replace('/*SQL_ASSETS*/',json.dumps(engine)).replace('/*SQL_EXAMPLES*/',json.dumps(sql,ensure_ascii=False).replace('</','<\\/'))
notices='\n'.join(txt(f) for f in ['pptxgen-LICENSE.txt','jszip-LICENSE.txt','sql-LICENSE.txt','vendor/pdfjs-LICENSE.txt','vendor/cfb-LICENSE.txt','vendor/katex/LICENSE'])
doc=txt('ui.html').replace('</body>','<!--'+notices.replace('--','—')+'-->\n</body>').replace('/*STYLE*/','\n'.join(txt(f) for f in ['ui.css','tutor.css','study.css','lab.css','recall.css','film.css','studio.css','director.css','editor.css','os.css','mcu.css','materials.css','chat.css','notebook.css','source_answers.css','handwriting.css','inline-tutor.css','interactive.css','practice.css','companion.css','selection.css','iot.css'])).replace('/*DATA*/',data).replace('/*LOGIC*/',logic)
# Bundle KaTeX and only the WOFF2 font sources for offline WebView and Safari.
def font_source(match):
    data=base64.b64encode(Path('vendor/katex',match[1]).read_bytes()).decode()
    return 'src:url(data:font/woff2;base64,'+data+') format("woff2")'
math_css=re.sub(r'src:url\((fonts/[\w-]+\.woff2)\)[^}]*',font_source,txt('vendor/katex/katex.min.css'))
assert 'url(fonts/' not in math_css and 'data:font/woff2' in math_css
doc=doc.replace('<style>', '<style>'+math_css+'\n',1).replace("style-src 'unsafe-inline'", "style-src 'unsafe-inline'; font-src data:")
doc=doc.replace('<script>var bank=', '<script>'+txt('vendor/katex/katex.min.js')+'\n;'+txt('webm-muxer.js')+'</script><script>'+txt('vendor/cfb.min.js')+'\n;'+txt('pptxgen.bundle.js')+'\n'+'</script><script>var bank=')
doc=doc.replace("img-src data:","img-src data: blob:; media-src blob:").replace('</head>','<!--\n'+txt('webm-LICENSE.txt').replace('--','__')+'\n--></head>')
doc=doc.replace('</head>','<!--\n'+txt('lucide-LICENSE.txt').replace('---','___')+'\n--></head>')
import hashlib,base64
scripts=re.findall(r'<script>(.*?)</script>',doc,re.S)
digests=["'sha256-"+base64.b64encode(hashlib.sha256(s.replace('\r\n','\n').encode()).digest()).decode()+"'" for s in scripts]
assert len(digests)==4
# Isolate the PDF module from the main script so older engines can still study.
for file in ['vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs']:
    module=txt(file)+'\n'
    assert '</script' not in module
    digests.append("'sha256-"+base64.b64encode(hashlib.sha256(module.encode()).digest()).decode()+"'")
    doc=doc.replace('</body>', '<script type="module">'+module+'</script></body>')
doc=doc.replace("script-src 'unsafe-inline'",'script-src '+' '.join(digests)+" 'wasm-unsafe-eval'; worker-src blob:; frame-src 'none'; base-uri 'none'; form-action 'none'")
Path('assets').mkdir(exist_ok=True)
Path('assets/index.html').write_text(doc,encoding='utf8')
print('phone app',len(bank['questions']),'+ 110 + 174 + 80 + 126 questions,',len(doc.encode()),'bytes')
