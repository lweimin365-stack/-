"""Compile the semester question bank, retaining the original numbering and code."""
from html import escape
import json
from pathlib import Path
import re

WARN = {
 14:'pdata 选中的是一个 256 字节页，页基址可配置。题目采用第 0 页的说法。',
 51:'idata 说明寻址范围。经典 8051 只有 128 字节片内 RAM，带高 128 字节 RAM 的芯片才能用满 256 字节。',
 63:'高 128 字节是否存在取决于型号。经典 8051 只有低 128 字节片内 RAM。',
 65:'题库按 B 判分。SCON 从高到低应读 SM0、SM1。SM0 SM1=01 才是方式 1。若严格按题面 SM1 SM0=01，实际为方式 2（C）。',
 112:'80H～FFH 是直接寻址的 SFR 地址范围，中间有保留地址。它和高 128 字节间接寻址 RAM 分开。',
 114:'本题假定芯片配有高 128 字节 RAM，如 8052。',
 127:'严格来说波特率是每秒符号数。这里每个符号携带一个二进制位，数值才与 bit/s 相同。奇偶校验统计数据位及校验位。',
 131:'区分逻辑地址范围和实际容量。经典 8051 只有 128 字节片内 RAM，直接寻址的高半区映射到 SFR。',
 153:'原例的亮灭写反了。P2=count=3 即 00000011B，低电平亮，所以 P2.0 和 P2.1 灭，其余六盏亮。第 10 次归零，八盏全亮。按一次只产生一个有效下降沿来算。',
 155:'到端点时原代码会再次输出相同端点值，亮点在那里多停留一拍。',
 160:'五次翻转等于两次半周期往复再翻转一次。程序没有设置 IT0，按复位默认低电平触发，长按可能重复进入中断。',
 166:'原程序只短时扫描，等待松手也会中断刷新。持续显示可用定时中断轮流选位，主循环只更新键号。下方另附改法。',
 167:'实际分配时要保留 30H～3FH 原数据区，避免与 buf、堆栈或编译器分配的变量重叠。',
 169:'原代码 _cror_ 是循环右移，FEH 下一步会到 7FH。题目要求先到 FDH，应改用循环左移 _crol_。空循环的时间随编译优化而变。',
 170:'原代码注释中提到了 P1_0，但未真正声明。要观察完成信号，还应先将该位清零。请同时保留 30H～37H 原数据区。',
 172:'两次指两组驱动与采样。原例另做了消抖和等待释放。若严格限定两次读取，可用下方版本，消抖在外层做。',
 173:'按单个可被程序检测到的脉冲计算，须在上升沿前启动。本例未处理溢出，计数应小于 65536。',
 174:'原例未先拉低完成指示。若要求接收完出现上升沿，应先清零，并把跨中断共享的 done 声明为 volatile。'
}
FIX = {
 166:'''/* 保留原段码表、key_scan 和消抖函数。
   下面替换 display 和 main。示例按 12 MHz、12T。 */
volatile unsigned char num=0;
void scan(void) interrupt 1 {
  static bit ones;
  TH0=0xFC; TL0=0x18; /* 约 1 ms */
  P2 |= 3;           /* 先关位选，避免串光 */
  P0=tab[ones ? num%10 : num/10];
  P2=ones ? 0xFD : 0xFE;
  ones=!ones;
}
void main(void) {
  unsigned char k;
  TMOD=1; TH0=0xFC; TL0=0x18;
  ET0=1; EA=1; TR0=1;
  while(1) {
    k=key_scan();
    if(k!=0xFF) num=k;
  }
}''',
 169:'led = _crol_(led, 1);  /* FE → FD → FB → … → 7F → FE */',
 170:'sbit P1_0=P1^0;  /* 写在头文件之后、main 之前 */\n/* main 内局部变量声明后、发送前加上 */\nP1_0=0;',
 172:'''/* 假设只有一个稳定闭合的按键 */
unsigned char key_scan(void) {
  unsigned char a,b,r,c;
  P1=0xF0; a=P1 & 0xF0;
  P1=0x0F; b=P1 & 0x0F;
  for(r=0;r<4;r++)
    if(!(b & (1<<r)))
      for(c=0;c<4;c++)
        if(!(a & (0x10<<c))) return 4*r+c;
  return 0xFF;
}''',
 174:'volatile bit done=0; /* 替换原定义 */\n/* main 中打开中断前加上 */\nP1_0=0;'
}
GUIDES = """先画出 8 的轮廓。七段全亮、小数点灭，位图是 01111111。相同引脚排列下换共阳极，八位逐位取反得到 80H。
先把所有行拉低，读列线确认有键。消抖后每次只拉低一行，记录变低的列。算完键号还要等松手。
假设正在处理普通定时中断，紧急按键来了。给按键更高优先级并打开两个分闸和总闸，处理完按键再回到被打断的位置。
先求一拍，再乘 12。12 MHz 时一拍约 0.0833 μs，一个机器周期 1 μs。一条指令用时还取决于它占几个机器周期。
先放 A 后放 B，最先弹出 B。复位 SP 指在 07H，第一次压栈存到 08H。调用时自动保存返回地址，其他现场要按需保护。
第一轮让行输出低电平，找到哪一列被拉低。第二轮交换角色，找到哪一行被拉低。两次结果的交点就是按键。
先区别速度和包装。帧是一个完整包，校验位用来查错。比如 00000011 已有两个 1，偶校验位就填 0。
两条查表指令都用 A 作偏移，区别在基址来自 PC 还是 DPTR。再看 EA 引脚电平，判断表在片内还是片外。
方式 0 直接读写，方式 1 多了收发双方的确认，方式 2 允许 A 口双向传递。同一个 C 口的部分线要留给联络信号。
画一条从 00H 到 7FH 的尺子，在 20H 和 30H 分两刀。三段分别为 32、16、80 字节，合计 128。
给地址加上空间名再读。相同的 0030H 用 MOVC 查程序表，用 MOVX 取外部数据，MOV 可读片内 30H。
方式 1 容量大，适合较长定时。方式 2 的 TL1 每次溢出会从 TH1 补回起点，适合连续产生等间隔的串口节拍。
看公共端接哪里。接地时其余段要拉高才亮，接电源时要拉低。比如显示 1 的 06H 按位取反就是 F9H。
每步 12÷6=2 μs，从 0 数到溢出需要 65536 步。结果 131072 μs，再除 1000 得毫秒。
先列 10 位和 11 位两种帧，再比较速率来源。多机通信可约定第 9 位为 1 代表地址，为 0 代表数据。
想象只用一套段线显示 23。先送 2 的段码并选十位，再送 3 的段码并选个位。快速重复就能看到两位数。
按请求、开关、优先级、断点、入口、返回的顺序作答。CPU 通常先完成当前指令，保存断点，再转到对应中断入口。
12 MHz 时 250 μs 走 250 步。方式 2 的模数只有 256，倒推起点为 6。TH0、TL0 都写 06H，第一段也能准时。
写 SBUF 相当于投信，查 TI 确认可以继续发送，清 TI 再投下一封。读同一地址拿到的是收到的数据。
把转换器想成电子秤。最小一格、多久读一次、读数偏了多少，分别对应分辨率、转换时间和精度。
按下瞬间触点会反复碰撞。先等约 10 ms 再读一次，仍为低才确认。松手时也要消抖，延时按实际按键调整。
一次下降沿至少要看到高、低两次采样。经典内核每 12 拍采一次，两个机器周期共 24 拍。12 MHz 时上限约 500 kHz。
PC 负责下一条指令，DPTR 像可以手写的书签。二者都是 16 位，但程序能直接给 DPTR 装数，PC 通常由跳转改变。
消抖解决触点弹跳，等释放解决手一直按着的问题。只延时一次，长按时仍可能被反复识别。
先把 50 ms 换成 50000 μs，再求需要的步数。65536−50000=15536，除以 256 商 60 余 176，高低字节为 3C 和 B0。
画出信号流。三位地址选择输入，启动转换，等 EOC，再通过输出允许信号读八位数据。还要给转换器提供时钟和基准。
先识别电平标准。用 MAX232 做转换，发送接对方接收，接收接对方发送，信号地相连。
以按键控制流水灯为例。先定方向和速度，再接电路、写程序、编译下载，最后逐个测试按键、灯和定时是否符合预期。
一位数字只偶尔变化时静态显示省事。多位时钟用动态扫描省引脚，代价是必须反复刷新。
从 0003H 开始每次加 8。依次把 INT0、T0、INT1、T1、串口写到五行，最后一个地址应为 0023H。
把 82H 拆成 1000 0010，先看 D7 确定格式，再读方向位。第二问切到按位控制，PC3 编号 3 左移一位再加 1。
看重装式里的 40000。每步 1 μs，40 ms 翻转一次，亮和灭各一次才回到起点，1÷0.08=12.5 Hz。
IT0 选触发方式，interrupt 0 选入口。把 count 从 0 写到 9，再归零。逐位看输出，值为 0 的引脚才亮。
列出前三次输出 FE、FD、FB。左移后最低位先变成 0，用按位或补成 1，才能一直只亮一盏。
跟踪 dir 和 led 两列。去程 0 从低位移向高位，回程反过来。7FH 只有最高位是 0。
晶振减半，每步要 2 μs。10000 步耗时 20 ms，两次翻转合为 40 ms，频率为 25 Hz。
先算一轮 256−6=250 步，再乘 8 次中断得 2 ms，最后乘 2 得到完整周期 4 ms。
从 tab 的第 9 项向前读。程序先显示再判断是否退出，所以把停止条件改为 i==5 时，5 仍会显示。
FAH 等于 250，离溢出还有 6 步。28800÷6=4800。再读 SCON 的 REN 位为 0，判断它只发送。
一条时间线画 50 ms 翻转，另一条画按键中断。PX0 提高了按键的优先级，因此先处理按键，再回到定时服务。
把 i=0、1、2、3、4 分别乘 2 就得到表下标。想停在数字 4，只允许 i 到 2。
先看数组从下标 0 起，再看循环上界是小于 10。因此改成小于 8 就只显示 0～7。
确定行列编号后算 4×行+列。例如键号 11 查十六进制表，取下标 11 显示 b。无键返回 FFH，不能拿它当下标。
cnt 为 3 时，1 左移 3 位得 8，减 1 是 7。取低八位反码 F8H，正好点亮最低三盏。第九次回到全灭。
先算 FDH 再配 SCON=50H。收到 55H 取反为 AAH，写入发送缓冲器。接收和发送完成标志都要清零。
按 8 号键时，8 除以 10 的商为 0、余数为 8。把两张段码交替送出，持续扫描才能稳定显示 08。
从 30H 数 16 项，最后是 3FH。每写一次 SBUF 就等 TI 并清零。2400 对应 12 步，初值 F4H。
用一位 state 记住上一次状态。每确认一次按键就翻转它，输出 FFH 或 F0H，然后等待松手。
在纸上先写 FE、FD、FB、F7。观察 0 是否向高位走。每隔约半秒移一步，第八步后返回初值。
把起点 30H 和终点 37H 圈出，共发 8 字节。4800 对应 FAH。最后一次 TI 也要等到再置完成位。
用同一个 50 ms 闹钟。每响一次翻转 P1.0，累计 20 次再翻转 P1.7。后者每秒翻转一次，完整周期 2 秒。
先写 F0H 读高四位，再写 0FH 读低四位。分别找为 0 的位，行列编号从零开始。无有效交点返回 FFH。
把 TR0 当作准备开关，INT0 高电平才真正计时。在 12 MHz 下若读到 03E8H，就量得 1000 μs。30H 存 E8，31H 存 03。
先配置串口并使能 ES、EA。每次 RI 有效只取一个字节，写到 buf[0] 至 buf[7]。第八次关闭串口中断并通知主程序。""".splitlines()

def paragraph(text,cls=''):
    return f'<p class="{cls}">'+escape(text)+'</p>'

from source_answers import display,paragraph as source_para

def build_mcu():
    data=json.loads(Path('inputs/mcu-course.json').read_text('utf8'))
    assert [r['n'] for r in data]==list(range(1,175)) and len(GUIDES)==54
    titles=['']; points={}; aliases={}; tags={}; chapters={}; extras={}
    lines=iter(Path('mcu-lessons.txt').read_text('utf8').splitlines())
    route='<h2>从按键到亮灯</h2>'+paragraph('先学会把一盏灯点亮，再让它按照节拍闪烁，最后让电脑也能控制它。各章按知识联系重组，试卷页保留原题序。')
    check='<h2>考前自查</h2>'+paragraph('先遮住提示，试着举一个例子，再展开核对。')
    for line in lines:
        if line.startswith('# '):
            title=line[2:]; ch=len(titles); titles.append(title)
            intro=next(lines)
            chapters[ch]=dict(title=title,intro=intro)
            route+=f'<h3>{ch}　{title}</h3>'+paragraph(intro)
            check+=f'<h3>{title}</h3>'
            continue
        key,name,terms=line.split(' ',2)
        body,example,tip=next(lines),next(lines),next(lines)
        points[key]=dict(name=name,ch=ch,body=body,example=example,tip=tip)
        aliases[key]=terms
        check+=f'<details><summary>{name}，最容易错在哪里？</summary>'+paragraph(tip)+paragraph(example)+'</details>'
        for n in map(int,next(lines).split()):
            assert n not in tags
            tags[n]=[key]
    assert set(tags)==set(range(1,175))
    for n,k in {41:'reset',53:'reset',59:'timer',65:'baud',68:'timer',71:'move',77:'memory',123:'vector',128:'bus',134:'clock',137:'vector',138:'clock',145:'clock',151:'base',152:'tmod',153:'led',154:'port',156:'clock',157:'tmod',159:'serial',160:'timer',163:'seg',164:'keypad',165:'baud',166:'seg',167:'serial',168:'keypad',170:'serial',171:'led',173:'timer',174:'irq'}.items():
        tags[n].append(k)
    for ch,c in chapters.items():
        li=[(k,p) for k,p in points.items() if p['ch']==ch]
        out=f'<div class="chapter"><h2>第 {ch} 章　{c["title"]}</h2>'+paragraph(c['intro'])+paragraph(' → '.join(p['name'] for k,p in li),'concepts')+'</div>'
        for k,p in li:
            out+='<h3>'+p['name']+'</h3>'+paragraph(p['body'])+paragraph('举例　'+p['example'],'result')+paragraph('易错点　'+p['tip'],'note')
            out+=f'<div class="osLessonNav"><button data-action="point:{k}">关联题目</button><button data-action="labTopic:{k}">动手验证</button></div>'
        c['content']=out
    extras.update(route=route,check=check)
    for i in (0,1):
        html='<h2>'+['基础、存储和端口','中断、定时和通信接口'][i]+'</h2><table class="words"><tr><th>术语</th><th>通俗解释</th><th>例子</th></tr>'
        for key,p in points.items():
            if (p['ch']>3)==i:
                html+='<tr><td>'+'、'.join(aliases[key].split('|'))+'</td><td>'+p['body']+'</td><td>'+p['example']+'</td></tr>'
        extras['words'+str(i)]=html+'</table>'
    kinds=['全部题型','单项选择','简答题','程序分析','程序设计']
    volumes=['','单选 1–60','单选 61–120','简答 121–150','分析 151–162','设计 163–174','全卷 174 题']
    questions=[];groups={}
    for r in data:
        n=r['n']; uid='mcu'+str(n); pt=points[tags[n][0]]
        k=1+(n>120)+(n>150)+(n>162)
        v=k+(n>60); code=r.get('code',''); a=r['answer']
        warn=WARN.get(n,'')
        ans=''
        if k==1:
            ans=a[0]; lead=ans+'　'+r['options']['ABCD'.index(ans)]
            reason=re.sub(r'^(?:。依据：|（)','',a[1:]).removesuffix('）') if a[1:].startswith('（') else a[1:].removeprefix('。依据：')
            guide=reason.rstrip('。')+'。'
            original=source_para(a)
            lead=a
            body=paragraph(pt['body'])+paragraph('举例　'+pt['example'],'result')
        else:
            guide=GUIDES[n-121]
            lead=a
            original=source_para(a) if a else ''
            if k==3 and code:
                groups[uid]='<h3>第 '+str(n)+' 题 · C51 程序</h3><pre>'+escape(code)+'</pre>'
            if k==4:
                assert code
                original+='<h4>原题参考程序</h4><pre>'+escape(code)+'</pre>'
                lead=(a+'\n' if a else '')+code
            body=paragraph(guide,'osGuide')+paragraph(pt['tip'],'result')
        if warn:
            body=paragraph('核对提醒　'+warn,'note')+body
        if n in FIX:
            body+='<h4>补充写法</h4><pre>'+escape(FIX[n])+'</pre>'
        body=display(original,body,'原题 '+str(n))
        questions.append(dict(id=uid,k=k,j=n,c=pt['ch'],v=v,vols=[v,6],label=f'{kinds[k]}　{n:03d}',title=pt['name'],source=f'2026–2027 第一学期 · 原题 {n}',stem=r['stem'],choices=r['options'],ans=ans,g=uid if uid in groups else '',tags=tags[n],guide=guide,warn=bool(warn),ex=body,answerText=lead,correction=warn))
    assert len(groups)==11 and all(len(q['choices'])==4 and q['ans'] in 'ABCD' for q in questions[:120])
    return dict(titles=titles,types=kinds,volumes=volumes,points=points,aliases=aliases,questions=questions,groups=groups,chapters=chapters,extras=extras)

if __name__=='__main__':
    bank=build_mcu()
    Path('build').mkdir(exist_ok=True)
    Path('build/mcu-bank.json').write_bytes(json.dumps(bank,ensure_ascii=False,separators=(',',':')).encode())
    print(len(bank['questions']),len(bank['points']))
