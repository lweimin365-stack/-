"""Build the operating systems course from the supplied exercise collection."""
from pathlib import Path
from html import escape as e
import json,re

def build_os():
    content=json.loads(Path('inputs/os-course.json').read_text(encoding='utf8'))
    a=content['paragraphs']
    notes=json.loads(Path('os-lessons.json').read_text(encoding='utf8'))
    points=notes['points']
    kinds=['全部题型','单选题','辨析题','算法设计与分析','综合题']
    vol=['','2023—2024（2）A卷','2025—2026（2）A卷','2025—2026（2）B卷','全题库复习（原有52题）','计科期末复习·大二下（PPT 46题 + 学习通 12题）']
    bank=dict(titles=notes['titles'],types=kinds,volumes=vol,points=points,aliases=notes['aliases'],questions=[],groups={},chapters={},extras={})
    tables=content['tables']
    assert len(tables)==5 and len(a)==398 and sum(t.startswith('【来源】') for t in a)==52
    def grid(rows,cls=''):
        html='<table class="'+cls+'">'
        for i,row in enumerate(rows):
            tag='td' if i else 'th'
            html+='<tr>'+''.join(f'<{tag}>{e(v)}</{tag}>' for v in row)+'</tr>'
        return '<div class="tablewrap">'+html+'</table></div>'
    def pic(idx,caption):
        data=content['images'][idx-1]
        return f'<figure class="osFig"><img src="data:image/png;base64,{data}" alt="{caption}"><figcaption>{caption}</figcaption></figure>'
    def para(s,cl=''):
        return '<p class="'+cl+'">'+e(s)+'</p>'
    notes_warn={
        9:'原讲义最后的加法式重复算了 30 微秒，答案 B 正确。应写成 80 + 40 + max(30, 80) + 40 + 30 = 270 微秒。',
        17:'原解析把 P 操作一概写成阻塞。若还有可用许可，P 操作会成功并继续执行。',
        18:'本题按教材最典型的分时算法选 C。多级反馈队列也可以服务交互式任务。',
        24:'本题按讲义选 A。Ⅱ 的措辞有歧义。文件映射建立文件区间与虚拟地址区间的联系，底层也可能以页为单位关联文件块。',
        29:'题库标 D，按题库判分。若只增加外存交换区而没有增加可用内存，通常不能消除抖动。按工作集原理应选 A（仅Ⅰ），请核对课堂答案。',
        35:'讲义按应用主动请求内核服务的含义判对。若按题干字面把中断、异常也算在内，“唯一途径”不成立。',
        36:'题库按主动申请内核服务判对。若把所有服务理解为含用户空间完成的功能，则“所有”过于绝对。',
        38:'讲义以绝对路径为前提判对。相对路径可以从当前目录出发，题干少了这个限定，注意与单选第 31 题对照。',
        44:'原图把加工写在 P3，文字解答把加工放在 P2。八个空只管 B1、B2。若 P2、P3 是独立进程，还要像下方代码一样增加交接同步。',
        45:'原例列出 full 并执行 V(full)，但没有相应的 P(full)。用 odd 和 even 分别计数即可，下面的可核对版本已去掉冗余 full。',
        47:'原题干说全部在 0 到达，原表和答案却用了 0、1、2、3、4。原图的副标题也与图中顺序不一致。以表中数据为准，另列同时到达的解法。表内周转汇总按执行顺序读。',
        49:'原文扫描序列 2、1、0、3 表示表中页的编号。找出被淘汰页之后，仍需读对应的物理块号。',
        51:'题目没有给出最外磁道。讲义按最后一个请求处折返来算，即 LOOK。严格 SCAN 还需知道磁盘边界。',
        52:'由“仅移动到最远请求位置”可知本题按 LOOK 折返。传输时间用 1 MB = 1024 KB 换算。'
    }
    slots=[(1,i+1,4+8*i) for i in range(31)]+[(2,i+1,254+4*i) for i in range(11)]+[(3,i+1,n) for i,n in enumerate([300,316,334])]+[(4,i+1,n) for i,n in enumerate([356,364,372,379,384,389,394])]
    for idx,(k,j,start) in enumerate(slots,1):
        entry=notes['steps'][idx-1]
        key=entry['tags'][0];pt=points[key]
        stem=a[start].split('．',1)[1]
        assert a[start].startswith(str(j)+'．') and a[start+1].startswith('【来源】')
        refs=a[start+1][4:].split('、')
        vols=[vol.index(v) for v in refs]+[4]
        title=a[start-1].split('．',1)[1] if k>=3 else pt['name']
        qid=f'os{k}q{j}'
        label=kinds[k]+f'　{j:02}'
        choices=[];ans='';material='';extras='';code='';solution=''
        if k==1:
            choices=[a[start+n][2:] for n in range(2,6)]
            ans=a[start+6][4:]
            assert ans in list('ABCD') and all(choices)
            lead=ans+'　'+choices['ABCD'.index(ans)]
            solution=a[start+7][4:]
        elif k==2:
            choices=['正确','错误']
            lead=a[start+2][4:];ans={'正确':'√','错误':'×'}[lead]
            solution=a[start+3][4:]
        elif k==3:
            lead=a[[314,332,353][j-1]][4:]
            solution=a[start+2][4:]
            if j==1:
                material='<h3>输入与计算的填空位置</h3><pre>输入进程　读入 → ① → 写缓冲区 → ②\n计算进程　③ → 取记录 → ④ → 计算</pre>'
                code='semaphore empty = 1, full = 0;\nInput() {\n  while (1) {\n    读入记录; P(empty);\n    写入缓冲区; V(full);\n  }\n}\nCalculate() {\n  while (1) {\n    P(full); 取出记录;\n    V(empty); 计算记录;\n  }\n}'
            elif j==2:
                material='<h3>原图的八个空</h3>'+para('P1 写 B1，P2 取 B1，P3 加工后写 B2，P4 取 B2。每次在存取前后各填一个操作。')+pic(1,'①② 写入 B1，③④ 从 B1 取出')+pic(2,'⑤⑥ 写入 B2，⑦⑧ 从 B2 取出')
                code='\n'.join(a[322:332])
            else:
                lead='empty=N、mutex=1、odd=0、even=0。按奇偶通知对应消费者，取走后释放一个空位。'
                code='\n'.join(a[337:353]).replace('full = 0, ','').replace('V(mutex); V(full);','V(mutex);')
                extras=para('每个进程循环执行对应的一轮。只有取走了数据才释放空位。')+para('原讲义另写了 full = 0 和 V(full)，但消费者并未等待 full。')
            extras='<pre>'+e(code)+'</pre>'+extras
        else:
            if j<=2:
                t=tables[j-1];cols=j+2
                material='<h3>作业原始数据</h3>'+grid([r[:cols] for r in t])
                if j==2:material+=para('题干和表格的到达时刻不同，练习时可以分别按两种条件推演。','note')
                lead=a[start+2][4:]
                headings=['FCFS','SJF','HRRN' if j==1 else '非抢占优先级']
                extras='<h4>按原表核对完成与周转</h4>'+grid(t)
                if j==2:
                    extras+='<h4>若全部在 0 时刻到达</h4>'+grid([['规则','执行顺序','平均周转'],['FCFS','1、2、3、4、5','15'],['SJF','4、3、2、5、1','8.4'],['优先级','2、5、1、3、4','14']])+para('同时到达时，周转就等于完成时刻。SJF 依次完成于 1、3、6、11、21，平均 42 ÷ 5 = 8.4。优先级相同按原顺序。')
                extras+='<div class="osCharts">'+''.join(pic(3+(j-1)*3+i,'原图 · '+h+' 调度') for i,h in enumerate(headings))+'</div>'
            else:
                if j<=5:
                    material='<h3>本题页表</h3>'+grid(tables[j-1])
                    if j==3:material+=pic(9,'CLOCK 按页 3、1、0、2 顺时针扫描')
                n=376 if j==3 else start+2
                lead=a[n+1][4:];solution=a[n][4:]
        if material:bank['groups'][qid]=material
        if idx==9:solution='前一块的处理和后一块的输入并行，故总时间为 80 + 40 + max(30, 80) + 40 + 30 = 270 微秒。'
        warn=notes_warn.get(idx,'')
        body=para(lead,'lead')+(para(warn,'note') if warn else '')+para(entry['guide'],'osGuide')
        if solution:body+='<h4>讲义解析</h4>'+para(solution)
        body+=extras+para(pt['tip'],'result')
        q=dict(id=qid,k=k,j=j,v=vols[0],vols=vols,source='、'.join(refs),label=label,stem=stem,title=title,g=qid if material else '',ans=ans,choices=choices,c=pt['ch'],tags=entry['tags'],guide=entry['guide'],warn=bool(warn),ex=body,answerText=lead)
        bank['questions'].append(q)
    extras=bank['extras']
    supplement=json.loads(Path('inputs/os-supplement.json').read_text(encoding='utf8'))
    for item in supplement['questions']:
        tag=item['tag'];pt=points[tag]
        stem=item['stem'];answer=item['answer'];choices=[];ans=''
        if item['kind']=='PPT' and item['sourceType']=='选择':
            marks=list(re.finditer(r'(?<![A-Za-z])([ABCD])\.\s*',stem))
            if len(marks)==4:
                choices=[stem[m.end():(marks[i+1].start() if i+1<4 else len(stem))].strip() for i,m in enumerate(marks)]
                stem=stem[:marks[0].start()].strip()
                am=re.match(r'\s*([ABCD])(?:[.、\s]|$)',answer)
                if not am:raise ValueError(f"Missing answer letter in {item['id']}")
                ans=am.group(1)
            elif item['number']==38:
                lead,options=stem.split('：',1)
                choices=[x.strip() for x in options.split('、')]
                if len(choices)!=4 or '删除此文件所在的目录' not in answer:raise ValueError('Bad file-delete choices')
                stem=lead+'中不可能执行的操作是？';ans='A'
            else:raise ValueError(f"Cannot split choices in {item['id']}")
            k=1
        elif item['sourceType']=='判断' and answer.strip() in ('正确','错误','对','错','√','×'):
            choices=['正确','错误'];ans='√' if answer.strip() in ('正确','对','√') else '×';k=2
        elif item['sourceType'] in ('计算','地址','银行家','同步') or item['kind']=='学习通':
            k=3
        else:k=4
        sourceName='PPT题目' if item['kind']=='PPT' else '学习通题目'
        source=f"计科期末复习·大二下｜{sourceName} {item['number']}｜{item['source']}"
        if item.get('sourceOriginalQuestion'):
            source+=f"｜原资料题号 {item['sourceOriginalQuestion']}"
        guide=pt['tip']
        body=para('参考答案','lead')+para(answer)
        body+='<h4>做题思路</h4>'+para(item['explanation'])
        if item['id']=='osstudy-1':
            body+='<h4>资料中的调度结果表</h4>'+grid([
                ['作业','到达','执行','优先级','FCFS完成','FCFS周转','SJF完成','SJF周转','优先级完成','优先级周转'],
                ['J1','0','10','3','10','10','10','10','10','10'],['J2','1','3','1','13','12','16','15','13','12'],
                ['J3','2','2','3','15','13','13','11','20','18'],['J4','3','1','4','16','13','11','8','21','18'],
                ['J5','4','5','2','21','17','21','17','18','14']], 'words')
        if item['id']=='osstudy-2':
            body+='<h4>资料中的三种算法结果表</h4>'+grid([
                ['作业','到达','执行','FCFS完成','FCFS周转','SJF完成','SJF周转','HRRN完成','HRRN周转'],
                ['1','0','30','30','30','30','30','30','30'],['2','10','60','90','80','150','140','90','80'],
                ['3','20','40','130','110','120','70','150','130'],['4','30','20','150','120','50','20','110','80']], 'words')
        if item.get('pitfall'):body+=para('容易漏掉　'+item['pitfall'],'note')
        body+=para('对应知识点　'+pt['name'],'result')+para('通俗记法　'+pt['body'])
        q=dict(id=item['id'],k=k,j=item['number'],v=5,vols=[5],source=source,
            label=f"{sourceName}　{item['number']:02}　{item['sourceType'] or '综合题'}",
            stem=stem,title=item['concept'] or pt['name'],g='',ans=ans,choices=choices,
            c=pt['ch'],tags=[tag],guide=guide,warn=bool(item.get('pitfall')),
            ex=body,answerText=answer)
        bank['questions'].append(q)
    outline='<h2>计科期末复习·大二下提纲</h2><p>这份补充提纲按原资料的八章结构整理。原有 52 题与本资料的 58 题分卷保留，便于按老师的课件和学习通题号复习。</p>'
    for ch in supplement['chapters']:
        outline+='<h3>第 '+str(ch['number'])+' 章　'+e(ch['title'])+'</h3>'
        if ch['knowledge']:
            outline+=grid([['知识点','做题时这样理解']]+[[x['term'],x['explain']] for x in ch['knowledge']],'words')
        if ch['templates']:
            outline+='<h4>题型模板</h4><ul>'+''.join('<li>'+e(s)+'</li>' for s in ch['templates'])+'</ul>'
    extras['secondyear']=outline
    extras['check']='<h2>闭卷自查</h2>'+para('先用自己的话回答，再展开核对。')
    extras['route']='<h2>从开机到读取文件</h2>'+para('先认识内核，再跟着一次程序运行理解调度与同步。最后沿着地址和设备请求找到数据。')
    for ch,title in enumerate(notes['titles'][1:],1):
        pts=[(k,p) for k,p in points.items() if p['ch']==ch]
        heading=f'第 {ch} 章　{title}'
        names='、'.join(p['name'] for k,p in pts)
        body='<div class="chapter"><h2>'+e(heading)+'</h2>'+para(notes['lectures'][ch])+para(names,'concepts')+'</div>'
        extras['route']+=f'<h3>{e(heading)}</h3>'+para(notes['lectures'][ch])
        extras['check']+='<h3>'+e(title)+'</h3>'
        for key,p in pts:
            body+='<h3>'+e(p['name'])+'</h3>'+para(p['body'])+para('举例　'+p['example'],'result')+para('记住　'+p['tip'],'note')
            body+=f'<div class="osLessonNav"><button data-action="point:{key}">关联题目</button><button data-action="labTopic:{key}">动手验证</button></div>'
            extras['check']+='<details><summary>'+e(p['name'])+'，关键判断是什么？</summary>'+para(p['tip'])+para(p['example'])+'</details>'
        bank['chapters'][ch]={'title':title,'content':body}
    words=[[p['name'],p['body'],p['example']] for k,p in points.items()]+notes['words']
    for n,part in enumerate([words[:len(points)],words[len(points):]]):
        extras['words'+str(n)]='<h2>'+['核心知识','常用术语'][n]+'</h2>'+grid([['术语','通俗解释','小例子']]+part,'words')
    assert set(k for q in bank['questions'] for k in q['tags'])==set(points)
    assert [sum(i in q['vols'] for q in bank['questions']) for i in range(1,5)]==[23,19,19,52]
    assert len(bank['questions'])==110 and sum(5 in q['vols'] for q in bank['questions'])==58
    assert sum(q['ex'].count('<img') for q in bank['questions'])+sum(g.count('<img') for g in bank['groups'].values())==9
    print('OS checked: 52 questions, 3 attributed sets, 5 tables, 9 images,',len(points),'concepts')
    return bank

