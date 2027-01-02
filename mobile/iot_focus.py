"""Shared, offline presentation for the priority handout and the full app."""
from pathlib import Path
from html import escape as e
import re,math,json
ROOT=Path(__file__).resolve().parent

def diagram(name,reverse=False):
    shapes=[]
    def line(x,y,a,b):
        shapes.append(f'<path d="M{x} {y}L{a} {b}" stroke="#759c96" stroke-width="1.8"/>')
    def text(x,y,t,color='#15493f',size=15):
        shapes.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" text-anchor="middle" font-weight="600">{t}</text>')
    height=150
    if name in ('3.29','3.46'):
        first=name=='3.29'
        xy={1:(223,17),2:(73,64),3:(171,64),4:(269,64),5:(368,64)}
        if first:xy.update({6:(73,111),7:(146,111),8:(196,111),9:(343,111),10:(393,111),11:(343,158)})
        else:xy.update({7:(171,111),8:(269,111),9:(393 if reverse else 343,111),6:(343 if reverse else 393,111)})
        height=178 if first else 131
        for i,p in enumerate([1,1,1,1,2,3,3,5,5,9] if first else [1,1,1,1,5,3,4,5],2):line(*xy[p],*xy[i])
        for i in range(4 if first else 3):text(22,22+i*47,'d = '+str(i),'#58706e',13)
        for i,(x,y) in xy.items():
            color='#145b50' if i==1 else '#edf8f4'
            shapes.append(f'<circle cx="{x}" cy="{y}" r="15" fill="{color}" stroke="#267866"/>')
            text(x,y+5,i,'white' if i==1 else '#164940')
    elif name=='meter':
        height=102
        for i,(a,b) in enumerate([('一体式表计','采集与通信'),('NB-IoT','基站'),('核心网',''),('物联网','接入平台'),('综合管理','平台')]):
            x=40+i*87;shapes.append(f'<rect x="{x-36}" y="18" width="72" height="66" rx="9" fill="#e4f3ed"/>')
            text(x,47 if b else 56,a,size=13);text(x,66,b,size=13)
            if i<4:text(x+43,56,'⇄')
    else:
        for i,n in enumerate((3,4,6)):
            x=70+140*i
            pts=' '.join('%.2f,%.2f'%(x+48*math.cos(2*j*math.pi/n-math.pi/2),57+48*math.sin(2*j*math.pi/n-math.pi/2)) for j in range(n))
            shapes.append(f'<circle cx="{x}" cy="57" r="48" stroke="#72a099" fill="none" stroke-dasharray="4 3"/><polygon points="{pts}" stroke="#237765" fill="#e5f5ed" stroke-width="2"/><circle cx="{x}" cy="57" r="3" fill="#17483e"/>')
            text(x,131,['正三角形','正方形','正六边形'][i])
    return f'<svg class="iotDiagram" role="img" aria-label="{name}" viewBox="0 0 430 {height}" xmlns="http://www.w3.org/2000/svg">'+''.join(shapes)+'</svg>'

def table(rows):
    def row(i,r):
        tag='td' if i else 'th'
        return '<tr>'+''.join(f'<{tag}>{e(str(a))}</{tag}>' for a in r)+'</tr>'
    return '<div class="tablewrap"><table class="iotTable">'+''.join(row(i,r) for i,r in enumerate(rows))+'</table></div>'

def block(k,t):
    if k=='tbl':return table(t)
    if k=='图':return diagram(t)
    if k=='公式行':
        val=re.sub(r'_\{(.*?)\}',r'<sub>\1</sub>',e(t))
        val=re.sub(r'\^\{(.*?)\}',r'<sup>\1</sup>',val)
        val=re.sub(r'⟦(.*?)⟧/⟦(.*?)⟧',r'<span class="iotFrac"><span>\1</span><span>\2</span></span>',val)
        return '<p class="iotMath">'+val+'</p>'
    a,sep,b=t.partition('　')
    s='<strong>'+e(a)+'</strong>　'+e(b) if sep and len(a)<24 else e(t)
    return '<p class="'+('iotCaption' if k=='说明' else 'iotBody')+'">'+s+'</p>'

def focus_questions():
    data=json.loads((ROOT/'inputs/iot-focus.json').read_text('utf8'))
    for j,q in enumerate(data,1):
        ch=q['chapter'];no=q['originalNo']
        k=1 if q['choices'] else 7 if '填空' in no else 4 if j in (4,10,11,25,27) else 5 if j==32 else 3
        tag={2:'coding',3:'zigbee',4:'bluetooth',5:'rfid',7:'lpwan',8:'cell',9:'architecture'}[ch]
        if j in (16,17,20,21,22,25):tag='coding'
        if j in (23,33,34):tag='protocol'
        label=f'教材第 {ch} 章 · {no}'
        ans=''.join(block(*b) for b in q['blocks'])
        yield dict(id=f'iotFocus{j}',v=10,vols=[10],j=j,k=k,chapter=ch,source=q['pages'],label=label,originalNo=no,focus=True,tags=[tag],stem=q['stem'],choices=q['choices'],ans=q['ans'],warn=j in (11,18),g='',figure=diagram(q['tree']) if 'tree' in q else '',answerText=next(t[3:] for k,t in q['blocks'] if k=='p' and t.startswith('答案　')),ex='<div class="sourceAnswer"><div class="sourceHeading"><b>标红题原文与详解</b><small>'+e(label)+'</small></div>'+ans+'</div>')

def quick_html(web=False):
    parts=['''<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>物联网通信技术 · 必考题速背</title><style>
    *{box-sizing:border-box}body{margin:0 auto;max-width:820px;color:#183632;background:#f4f6f2;font:16px/1.75 system-ui;padding:16px;overflow-wrap:anywhere}
    header{border-radius:18px;padding:22px;background:#164b42;color:white}header h1{font-size:24px;margin:4px 0}nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:13px}
    a,button,summary{cursor:pointer;text-decoration:none;font:inherit;font-size:14px}a,button{color:#155247;background:white;border:0;border-radius:9px;padding:5px 10px}
    article{padding:20px;border:1px solid #dce6df;border-radius:16px;background:white;margin:12px 0}h3{font-size:18px;margin:8px 0 14px;color:#972f37}
    h2{font-size:20px}summary{font-weight:650;color:#175e50;padding:10px 0}details{border-top:1px solid #deebe7;margin-top:12px}small,.sourceHeading{font-size:13px;color:#566e68}
    .sourceHeading{display:none}.tablewrap{overflow:auto}article>button{display:block;text-align:left;margin:5px 0;width:100%;background:#f2f7f5;font-size:16px}button.sel{background:#fbe4db}button.ok{background:#d8f2df}
    '''+(ROOT/'iot.css').read_text('utf8')+'''</style><header id="top">物联网通信技术及应用<h1>标红必考题速背</h1>39 道题和 1 组 LoRa 演算，按教材顺序复习<nav>''']
    names={2:'通信原理',3:'ZigBee',4:'蓝牙',5:'RFID',7:'NB-IoT 与 LoRa',8:'移动通信',9:'综合应用'}
    parts.extend(f'<a href="#c{n}">第 {n} 章</a>' for n in names)
    if web:
        parts.append('<a href="./study-116.html?course=iot">打开完整题库</a><a href="print/v35.pdf">打印必考题</a>')
    parts.append('''<button onclick="document.querySelectorAll('details').forEach(el=>el.open=this.textContent==='展开全部');this.textContent=this.textContent==='展开全部'?'收起全部':'展开全部'">展开全部</button></nav></header>''')
    prev=0
    for q in focus_questions():
        ch=q['chapter']
        if ch!=prev:parts.append(f'<h2 id="c{ch}">第 {ch} 章　{names[ch]}　<a href="#top">回目录 ↑</a></h2>');prev=ch
        parts.append(f'<article><small>{q["j"]:02} / 40　{e(q["originalNo"])}　{q["source"]}</small><h3>{e(q["stem"])}</h3>'+q['figure'])
        for l,c in zip('ABCD',q['choices']):parts.append(f'<button data-ok="{int(q["ans"]==l)}">{l}. {e(c)}</button>')
        parts.append('<details><summary>查看答案与详细解答</summary>'+q['ex']+'</details></article>')
    parts.append('''<script>document.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{b.parentNode.querySelectorAll('button').forEach(x=>x.className=x.dataset.ok==='1'?'ok':x===b?'sel':'');b.parentNode.querySelector('details').open=true})</script></html>''')
    return ''.join(parts)

def quick():
    out=ROOT.parent/'output'/'物联网通信技术-必考题速背.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(quick_html(),'utf8');print(out)
if __name__=='__main__':quick()
