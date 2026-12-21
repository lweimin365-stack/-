// Input is interpreted as fixed-width numbers or a bounded list of port writes.
function mcuConfig(k,id){
 var n=B[id]&&B[id].j,pt=points[k];
 function spec(type,title,hint,code,modes){return {type:type,title:title,hint:hint,code:code,modes:modes||[]}}
 if(n===153||k==='led'||k==='port'||k==='sfr'){
  var seq={153:'P2=0;\nP2=1;\nP2=3;\nP2=9;\nP2=0;',155:'P1=0xBF;\nP1=0x7F;\nP1=0x7F;\nP1=0xBF;',164:'P1=0xFF;\nP1=0xFE;\nP1=0xFC;\nP1=0xF8;',168:'P2=0xFF;\nP2=0xF0;\nP2=0xFF;'};
  return spec('led','逐行写端口，看哪盏灯亮','仅模拟 P0～P3 赋值、循环移位与取反，每行一条，最多 12 条。可把 _crol_ 改为 _cror_ 比较方向。各口从 FFH 开始，假设驱动电路工作正常。',seq[n]||'P1=0xFE;\nP1=_crol_(P1,1);\nP1=_crol_(P1,1);',['低电平亮','高电平亮'])
 }
 if(k==='timer'||k==='clock'||k==='tmod'&&n===173){
  var defaults={35:'12 8 256 1',110:'6 16 10000 1',134:'6 16 65536 1',138:'12 8 250 1',152:'12 16 40000 1',156:'6 16 10000 1',157:'12 8 250 8',173:'12 16 1000 1'};
  return spec('timer',n===173?'门控测脉宽':'从步数推回定时初值','依次填晶振 MHz、计数位数（8 或 16）、计数步数、几次溢出翻转一次。经典 12T，忽略程序开销。',defaults[n]||'12 16 50000 1',n===173?['门控计时','定时翻转']:['定时翻转','门控计时'])
 }
 if(n===65)return spec('scon','SCON 的位序','输入一个字节。如 0x40 或 0x80，比较 SM0 和 SM1。','0x40');
 if(k==='baud'){
  if([45,95,117].includes(n))return spec('fixed','固定速率串口','输入晶振 MHz、SMOD（0 或 1）。','11.0592 '+(n===45?1:0),n===117?['方式 0','方式 2']:['方式 2','方式 0']);
  return spec('baud','串口速率计算器','依次填晶振 MHz、SMOD（0 或 1）、TH1 初值。串口方式 1 或 3，T1 方式 2，采用 12T。','11.0592 0 '+({159:'0xFA',167:'0xF4',170:'0xFA'}[n]||'0xFD'))
 }
 if(k==='vector'||k==='irq')return spec('vector','中断可以进来吗？','依次填中断号（0～4）、EA 总开关和对应分开关（1 开、0 关）。假设已有请求，CPU 可响应。',({1:2,21:2,22:4,38:3,61:1,64:4,120:1}[n]||0)+' 1 1');
 if(k==='seg')return spec('seg','七段数字显示台','输入一个 0～9 的数字。a 接最低位，dp 接最高位，小数点熄灭。',String(({25:1,121:8,158:9,161:6})[n]||0),['共阴极','共阳极']);
 if(k==='keypad')return spec('key','矩阵键盘定位','依次填行号与列号，从 0 到 3。假设只有一键按下，低四位接行线。','2 3');
 if(k==='tmod')return spec('tmod','逐位拆开 TMOD','输入一个字节，如 0x05、0x20。T1 看高四位，T0 看低四位。',n===82?'0x20':n===8?'0x01':'0x05');
 if(k==='flags')return spec('flags','比较进位和溢出','输入两个 8 位数。减法假设初始 CY=0，结果保留低八位。',n===3?'1 2':'127 1',n===3?['减法','加法']:['加法','减法']);
 if(k==='memory'||k==='bus')return spec('capacity','多少根地址线够用？','输入地址线根数（1～16）。假设按字节编址。',n===28?'12':'16');
 if(k==='parallel')return spec('parallel','拆解 8255A 控制字','输入一个字节。试试 0x82 或 0x07。','0x82');
 if(k==='adc'||k==='dac')return spec(k,'数值与电压的换算',k==='adc'?'依次填满量程和输入电压（伏）。理想 8 位量化，按区间下限取整，顶端限幅。':'依次填参考电压的幅值（伏）和数字码（0～255）。假设理想等比例输出，显示电压幅值。',k==='adc'?'5 2.5':'5 128');
 if(k==='frame'||k==='serial'||k==='level')return spec('serial','跟踪一帧串行数据','依次填接收字节（0～255）和每秒位数。方式 1 先发低位，起始位 0，停止位 1。','0x55 9600',n===165?['取反回发','原样回发']:['原样回发','取反回发']);
 if(k==='base')return spec('base','进制换算','输入一个数（0～65535）。支持十进制、0x 前缀、H 后缀和二进制 B 后缀。',({36:'3EH',78:'10110101B',97:'0FH',98:'2BH',104:'100H',113:'11000110B'})[n]||'3EH');
 if(k==='reset')return spec('stack','一次调用如何保存地址？','输入 SP 初值（0～125）和返回地址（0～65535）。','07H 1234H');
 if(k==='move'||k==='cdata')return spec('mov','数字、地址还是表下标？','输入地址（0～127）和该地址存放的字节。假设 R0 指向它。','30H 7');
 return spec('core',pt.name+' · 情境推演','先想一想共享或分开的存储空间会产生什么影响，再换一种结构对照。','',['程序数据分开','程序数据统一'])
}
function mcuEvaluate(p){
 var c=p.cfg,m=c.modes[p.d.mode]||points[p.k].name,steps=[],lights=[],display=null;
 function requireM(ok,msg){if(!ok)throw Error(msg||'输入超出范围，请按上方的说明修改。')}
 function add(title,expr,rows,note){steps.push(simStep(title,expr,[['观察项','结果']].concat(rows.map(row=>row.map(String))),note))}
 function done(summary){return {label:m,steps:steps,summary:summary,lights:lights,display:display}}
 function number(s){
  if(/^[01]+B$/i.test(s))return parseInt(s.slice(0,-1),2);
  if(/^[\da-f]+H$/i.test(s))return parseInt(s.slice(0,-1),16);
  requireM(/^(0x[\da-f]+|\d+(\.\d+)?)$/i.test(s),'请用普通数字、0x 前缀或 H、B 后缀。');
  return Number(s)
 }
 function hex(x,n){return x.toString(16).toUpperCase().padStart(n||2,'0')+'H'}
 function bits(x){return x.toString(2).padStart(8,'0')}
 function fmt(x){return String(+x.toFixed(6))}
 function args(...max){
  var a=p.d.code.trim().split(/[\s,，]+/).map(number);
  requireM(a.length===max.length&&a.every((x,i)=>x>=0&&x<=Math.abs(max[i])&&(max[i]<0||Number.isInteger(x))),'检查数字个数和范围，按提示用空格分开。');return a
 }
 var pt=points[p.k],a,b,x,y,z,t,u,h,rows;
 if(c.type==='led'){
  var ports=[255,255,255,255],lines=p.d.code.trim().split(/\n+/);
  requireM(lines.length<=12,'一次最多 12 条端口指令。');
  lines.forEach(function(line,i){
   var match=line.replace(/\s+/g,'').match(/^P([0-3])=(?:(_cro[lr]_)\(P\1,([1-7])\)|(~)P\1|([0-9a-fxBH]+));?$/i);
   requireM(match,'第 '+(i+1)+' 行请仿照 P1=0xFE; 或 P1=_crol_(P1,1); 或 P1=~P1;');
   var j=+match[1],v=ports[j],d=+match[3],pins=[];
   if(match[2]){if(match[2].toLowerCase()==='_cror_')d=8-d;v=(v<<d|v>>>(8-d))&255}
   else v=match[4]?255-v:number(match[5]);
   requireM(Number.isInteger(v)&&v>=0&&v<=255,'端口只接受 0～255。');ports[j]=v;
   var on=p.d.mode?v:255-v;
   for(var l=0;l<8;l++)if(on&(1<<l))pins.push('P'+j+'.'+l);
   lights.push({port:j,value:v,on:on});
   add('写入 P'+j,line.trim(),[['十六进制',hex(v)],['从 7 到 0',bits(v)],['点亮',pins.length?pins.join('、'):'全灭']],m+'。右端是第 0 位。')
  });
  return done('最后输出 '+hex(vLast())+' · '+steps[steps.length-1].table[3][1])
 }
 function vLast(){return lights[lights.length-1].value}
 if(c.type==='timer'){
  var [f,width,count,repeat]=args(-1000,16,65536,65535);
  requireM(f>=0.001&&[8,16].includes(width)&&count&&repeat&&count<=2**width);
  t=12/f;u=t*count;x=2**width-count;
  add('每步时间','12 ÷ '+f+' = '+fmt(t)+' μs',[['晶振',f+' MHz'],['步数',count],['用时',fmt(u)+' μs']],points.clock.tip);
  if(m==='门控计时'){
   if(count===2**width){
    add('发生溢出','从 0 开始，满量程后回到 0',[['计数读值','00H'],['溢出标志','1']],'若没有记录溢出次数，单靠剩余读数无法得出实际脉宽。');
    return done('溢出一次 · 计数读值为 0')
   }
   add('读取计数','TR0=1，INT0 高电平期间计数',[['低字节',hex(count&255)],['高字节',hex(count>>8)]],'从 0 开始计数，假定没有发生溢出。');
   return done('脉宽 '+fmt(u)+' μs')
  }
  add('倒推起点',2**width+' − '+count+' = '+x,[['初值',hex(x,width/4)],['TH',hex(width===8?x:x>>8)],['TL',hex(x&255)]],width===8?'TH 保存重装值，TL 从同一数开始。':'拆成高、低两个字节，溢出后需要重装。');
  z=u*repeat*2;
  add('算完整周期',fmt(u)+' × '+repeat+' × 2 μs',[['周期',fmt(z/1000)+' ms'],['频率',fmt(1e6/z)+' Hz']],points.timer.tip);
  return done(hex(x,width/4)+' · '+fmt(z/1000)+' ms · '+fmt(1e6/z)+' Hz')
 }
 if(c.type==='baud'||c.type==='fixed'){
  var vals=c.type==='baud'?args(-1000,1,255):args(-1000,1);
  requireM(vals[0]>=0.001);x=vals[0]*1e6;y=2**vals[1];
  if(c.type==='baud'){
   z=x/12/(256-vals[2]);t=z*y/32;
   add('先算溢出率',x+' ÷ 12 ÷ '+(256-vals[2]),[['每轮步数',256-vals[2]],['每秒溢出',fmt(z)]],pt.body)
  }else t=m==='方式 0'?x/12:x*y/64;
  add('计算速率',c.type==='baud'?fmt(z)+' × '+y+' ÷ 32':m==='方式 0'?'晶振 ÷ 12':'晶振 × '+y+' ÷ 64',[['速率',fmt(t)+' bps']],points.baud.tip);
  return done(fmt(t)+' bps')
 }
 if(c.type==='vector'){
  [x,a,b]=args(4,1,1);var src=['INT0','T0','INT1','T1','串口'][x];h=hex(3+8*x,4);
  add('检查开关','EA 与分开关同时打开才放行',[['总闸',a],['分闸',b],['响应',a&&b?'允许':'屏蔽']],points.irq.body);
  add('查对应入口','3 + 8 × '+x,[['来源',src],['向量地址',h]],points.vector.tip);
  return done(src+' · '+(a&&b?'转到 '+h:'已屏蔽，未进入中断'))
 }
 if(c.type==='seg'){
  [x]=args(9);display=[63,6,91,79,102,109,125,7,127,111][x];y=p.d.mode?255-display:display;
  add('找出要点亮的段','a 对应最低位',[['数字',x],['亮段','abcdefg'.split('').filter((v,i)=>display&(1<<i)).join(' ')]],pt.body);
  add('输出段码',m,[['二进制',bits(y)],['段码',hex(y)]],pt.tip);return done(x+' → '+hex(y))
 }
 if(c.type==='key'){
  [x,y]=args(3,3);z=x*4+y;
  add('反向读取行列','高四位读列，低四位读行',[['列读值',hex(240^(16<<y))],['行读值',hex(15^(1<<x))]],pt.body);
  add('计算键号',x+' × 4 + '+y,[['十进制',z],['十六进制',hex(z)]],pt.tip);return done('键号 '+z+' · '+hex(z))
 }
 if(c.type==='scon'){
  [x]=args(255);add('从高到低读取',bits(x),[['SM0',x>>7],['SM1',x>>6&1],['REN',x>>4&1]],pt.tip);return done('串口方式 '+(x>>6))
 }
 if(c.type==='tmod'){
  [x]=args(255);
  for(var i=0;i<2;i++){
   y=x>>(i*4)&15;
   add('T'+i+' · 方式 '+(y&3),bits(y).slice(-4),[['GATE',y>>3],['工作',y&4?'计数':'定时'],['模式位',bits(y).slice(-2)]],(y&3)===3?'方式 3 为特殊模式，T0 可拆分，T1 单设方式 3 时停止。':pt.body)
  }
  return done('TMOD = '+hex(x)+' · '+bits(x))
 }
 if(c.type==='flags'){
  [x,y]=args(255,255);var sign=v=>v<128?v:v-256,op=m==='加法'?1:-1;
  t=x+op*y;u=sign(x)+op*sign(y);a=+(t<0||t>255);b=+(u< -128||u>127);
  add('看无符号结果',x+(op===1?' + ':' − ')+y,[['原值',t],['CY',a]],pt.body);
  add('看有符号结果',sign(x)+(op===1?' + ':' − ')+sign(y),[['原值',u],['OV',b]],pt.tip);return done(hex(t&255)+' · CY='+a+' · OV='+b)
 }
 if(c.type==='capacity'){
  [x]=args(16);requireM(x>0);y=2**x;
  add('地址组合','2 的 '+x+' 次方',[['字节数',y],['最后地址',hex(y-1,4)]],points.memory.example);
  add('拆开末地址','高位与低位',[['高八位',hex((y-1)>>8)],['低八位',hex((y-1)&255)]],points.bus.body);return done(y+' B · '+y/1024+' KB')
 }
 if(c.type==='parallel'){
  [x]=args(255);var direct=i=>x&(1<<i)?'输入':'输出',modeA=Math.min(2,x>>5&3),modeB=x>>2&1;
  rows=x<128?[['目标','PC'+(x>>1&7)],['操作',x&1?'置位':'复位']]:[['A 口','方式 '+modeA+' '+(modeA===2?'双向':direct(4))],['B 口','方式 '+modeB+' '+direct(1)],['C 口',modeA||modeB?'部分作联络线':'高半 '+direct(3)+'，低半 '+direct(0)]];
  add('读控制字',bits(x),rows,pt.tip);return done(x<128?rows[0][1]+rows[1][1]:rows[0][1]+' · B 口'+rows[1][1])
 }
 if(c.type==='adc'||c.type==='dac'){
  [x,y]=args(-100,c.type==='adc'?-100:255);requireM(x>=0.001&&(c.type==='dac'||y<=x));
  z=c.type==='adc'?Math.min(255,Math.floor(y*256/x)):y;
  add('分成 256 格',x+' ÷ 256 V',[['一格',fmt(x/256)+' V'],['数字码',hex(z)],['对应电压',fmt(z*x/256)+' V']],pt.body);
  return done(hex(z)+' · '+fmt(z*x/256)+' V')
 }
 if(c.type==='serial'){
  [x,y]=args(255,1e7);requireM(y>0);z=m==='取反回发'?255-x:x;
  add('收发缓冲区','读 SBUF → 处理 → 写 SBUF',[['输入',hex(x)],['输出',hex(z)]],points.serial.body);
  add('一帧 10 位','0 '+bits(z).split('').reverse().join('')+' 1',[['速率',y+' bps'],['一帧',fmt(10000/y)+' ms']],points.frame.tip);
  return done('回发 '+hex(z)+' · '+fmt(10000/y)+' ms')
 }
 if(c.type==='base'){
  [x]=args(65535);add('每四位一组','从右向左分组',[['二进制',bits(x).padStart(x>255?16:8,'0').match(/.{4}/g).join(' ')],['十六进制',hex(x)],['十进制',x]],pt.body);return done(x+' = '+hex(x))
 }
 if(c.type==='stack'){
  [x,y]=args(125,65535);add('先增后存','返回地址 '+hex(y,4),[[hex(x+1),hex(y&255)],[hex(x+2),hex(y>>8)]],pt.example);return done('SP = '+hex(x+2))
 }
 if(c.type==='mov'){
  [x,y]=args(127,255);add('对比三种 MOV','R0 = '+hex(x),[['#'+hex(x),x],[hex(x),y],['@R0',y]],points.move.body);return done('立即数 '+x+' · 读内存 '+y)
 }
 add('观察存储空间',m,[['结构',p.d.mode?'冯·诺依曼':'哈佛'],['同号地址',p.d.mode?'共用一个位置':'可指向不同空间']],pt.body);return done(m)
}
function mcuDisplay(r){
 if(r.display!==null){
  var parts=['M20 10H60','M68 18V58','M68 74V114','M20 122H60','M12 74V114','M12 18V58','M20 66H60'];
  return '<div class="mcuRead"><svg viewBox="0 0 80 132" width="70" role="img" aria-label="七段显示">'+parts.map((d,i)=>'<path d="'+d+'" stroke-width="9" stroke-linecap="round" stroke="'+(r.display&(1<<i)?'#ffbd63':'#345356')+'"/>').join('')+'</svg></div>'
 }
 if(!r.lights.length)return '';
 return '<div class="mcuRead"><div><b>端口</b><span>7</span><span>6</span><span>5</span><span>4</span><span>3</span><span>2</span><span>1</span><span>0</span></div>'+r.lights.map(v=>'<div><b>P'+v.port+'</b>'+Array.from({length:8},(_,i)=>'<i class="'+(v.on&(128>>i)?'lit':'')+'">'+((v.value>>(7-i))&1)+'</i>').join('')+'</div>').join('')+'</div>'
}
