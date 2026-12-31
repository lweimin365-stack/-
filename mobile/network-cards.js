var netExperiments=(function(){
 'use strict';
 var N=netModels, bankCards={
  switch:{ids:[67,47],key:'lan',title:'交换机怎么学会认路？',goal:'按原题依次发送四帧，观察第一次 A 找 B 和 B 回复 A 时，亮起的端口有什么不同。',params:{frames:N.frames},
   test:['已知 B 在端口 2，D 从端口 4 发给 B，交换机从哪里转发？',['端口 2','端口 1、2、3','全部端口'],0,'先从源地址学到 D 在端口 4，再查目的 B，表中已知 B 在端口 2，只从该口发出。']},
  handshake:{ids:[53,32,33],key:'tcp',title:'TCP 三次握手',goal:'逐次传递报文，再试一次丢包。看看哪一端先进入连接状态，第一段数据用哪个序号。',params:{loss:false,x:300,y:700,bytes:200},
   test:['客户端初始序号为 300，只完成握手，还没发数据。第一个数据字节的序号是多少？',['300','301','302'],1,'SYN 占一个序号，纯 ACK 不占。所以是 300 + 1。']},
  receive:{ids:[79],key:'flow',title:'少了中间一段，能确认到哪？',goal:'先收段 1，再收段 3。观察确认号，然后补齐段 2，最后让应用读走 2000 B。',params:{order:[1,3,2],read:2000},
   test:['段 1 已收到，段 2 丢失，段 3 到达并缓存。此刻 ack 是多少？',['2001','3501','4001'],0,'段 2 的第一个字节 2001 仍未到达。即使段 3 已缓存，累计确认也不能跳过缺口。']},
  fragment:{ids:[70,75],key:'ipfrag',title:'一个数据报要拆几片？',goal:'调小链路 MTU，观察分片数量和片偏移。假设首部固定 20 B，允许分片。',params:{total:3820,mtu:1500},
   test:['第一片总长 1500 B，首部 20 B，第二片的片偏移是多少？',['1480','185','1500'],1,'偏移从原载荷开头算，单位为 8 B。(1500 − 20) ÷ 8 = 185。']},
  route:{ids:[74,27],key:'routing',title:'断一条链路，包会绕哪走？',goal:'从 A 发到 E。先看最短路径，再断开 D–E，比较新的下一跳和总代价。',params:{target:'E',down:[]},
   test:['原图所有链路正常时，A 发往 E 的下一跳是谁？',['B','C','D'],2,'经 D 的代价为 3 + 2 = 5，比经 B、C 的路径代价 7 更低。']},
  subnet:{ids:[22],key:'cidr',title:'借几位，才能分够子网？',goal:'把 210.45.160.0/24 等分为至少 18 个子网。试着用最少的借位数，留出最多的主机地址。',params:{base:'210.45.160',need:18,bits:3},
   test:['一个 /29 子网在常规广播网络中有多少个可用主机地址？',['8 个','6 个','30 个'],1,'剩下 3 位主机位，共 8 个地址。减去网络地址和广播地址，可分给主机 6 个。']}
 };
 function match(id,k){
  return Object.keys(bankCards).find(t=>id?bankCards[t].ids.includes(+id.slice(4)):bankCards[t].key===k);
 }
 function local(t,id){
  var c=bankCards[t],q=c.test;
  return {type:t,title:c.title,goal:c.goal,quiz:{ask:q[0],choices:q[1],correct:q[2],why:q[3]},
   params:t==='fragment'&&id==='netq75'?{total:4000,mtu:1420}:c.params};
 }
 function schema(t){
  return t+' 是本题专用交互模型，优先选用。增加 params，例如 '+JSON.stringify(bankCards[t].params)+'。'+({
   switch:'四台主机 A B C D 分别在 1 至 4 口。提供 2～8 个帧，AB 表示 A 发往 B，A* 表示 A 广播，源和目的不能相同。',
   handshake:'三次握手。x、y 为双方初始序号 0～99999，bytes 为之后发送的字节数 1～9999，loss 布尔值表示是否丢失第一次 SYN+ACK。',
   receive:'固定第 79 题缓存和报文段。order 为 1、2、3 的排列，表示实际到达顺序，read 为之后读取的字节数 1～3000。',
   fragment:'首部固定 20 B，total 为总字节数 100～8000，mtu 为 500～2000 的整数。',
   route:'原题 74 无向图 '+JSON.stringify(N.edges)+'，源 A，target 从 B C D E 选，down 为初始断开的边名数组，可为空。',
   subnet:'常规 /24 子网，base 是前三段十进制地址，need 为所需等长子网数 2～64，bits 为初始借位 0～6。'
  })[t];
 }
 function validate(t,p,int,check){
  check(p&&bankCards[t],'缺少实验参数');
  if(t==='switch'){
   check(Array.isArray(p.frames)&&p.frames.length>=2&&p.frames.length<=8&&p.frames.every(f=>typeof f==='string'&&/^[A-D][A-D*]$/.test(f)&&f[0]!==f[1]),'帧的发送顺序无效');
   return {frames:p.frames};
  }
  if(t==='handshake'){check(typeof p.loss==='boolean');return {loss:p.loss,x:int(p.x,0,99999),y:int(p.y,0,99999),bytes:int(p.bytes,1,9999)}}
  if(t==='receive'){
   check(Array.isArray(p.order)&&p.order.length===3&&[1,2,3].every(i=>p.order.includes(i)));
   return {order:p.order,read:int(p.read,1,3000)};
  }
  if(t==='fragment')return {total:int(p.total,100,8000),mtu:int(p.mtu,500,2000)};
  if(t==='subnet'){
   check(typeof p.base==='string'&&p.base.split('.').length===3&&p.base.split('.').every(n=>/^(0|[1-9]\d{0,2})$/.test(n)&&+n<256));
   return {base:p.base,need:int(p.need,2,64),bits:int(p.bits,0,6)};
  }
  check(t==='route'&&['B','C','D','E'].includes(p.target)&&Array.isArray(p.down)&&p.down.length<=8&&
   p.down.every(x=>Object.keys(N.edges).includes(x))&&new Set(p.down).size===p.down.length);
  return {target:p.target,down:p.down};
 }
 function start(m){
  return Object.assign({step:0,sent:[],have:[false,false,false],taken:0,index:0,src:'A',dst:'B'},m.params);
 }
 function action(m,d,a){
  var op=a[1],v=a[2];
  switch(op){
   case 'send':d.sent.push(v==='manual'?d.src+d.dst:v);break;
   case 'toggle':d.loss=!d.loss;d.step=0;break;
   case 'step':d.step++;break;
   case 'recv':d.have[+v-1]=true;break;
   case 'read':d.taken+=Math.min(N.receive(d.have,d.taken).readable,d.read);break;
   case 'link':d.down=d.down.includes(v)?d.down.filter(e=>e!==v):d.down.concat(v);break;
   case 'target':d.target=v;break;
   case 'index':d.index+=+v;break;
  }
 }
 function render(m,d){
  var U=expUI,c=U.control,svg=U.svg,txt=U.text,stats=U.stats,stage='',controls='',title='',note='';
  if(m.type==='switch'){
   var sw=N.switching(d.sent),e=sw.last,next=d.frames[d.sent.length],lines='',boxes='';
   for(var i=0;i<4;i++){
    var x=44+84*i,x2=126+i*29,host=N.hosts[i],input=e&&e.input===i+1,out=e&&e.ports.includes(i+1);
    var color=input?'#ffd082':out?'#61f1bc':'#7aaca5';
    lines+='<path d="M'+x2+' 50 L'+x+' 110" stroke="'+color+'" stroke-width="'+(input||out?3:1.5)+'" '+(input||out?'class="lxSignal '+(input?'lxReverse':'')+'"':'')+'/>';
    boxes+='<rect x="'+(x-22)+'" y="107" width="44" height="30" rx="8" stroke="'+color+'" fill="#143e3d"/>'+
     txt(x,128,host,16,color)+txt(x,155,'端口 '+(i+1),12,color)+txt(x2,45,i+1,11,'#baf6e1');
   }
   stage=svg(166,lines+'<rect x="99" y="6" width="141" height="46" rx="12" fill="#225653" stroke="#5ab598"/>'+txt(169,28,'二层交换机',14)+boxes,'四端口交换机与主机 A、B、C、D')+
    stats(N.hosts.split('').map(h=>[h+h,sw.mac[h]?'端口 '+sw.mac[h]:'未学习']));
   title=e?e.src+' → '+(e.dst==='*'?'全部':e.dst)+'　'+e.action+'至端口 '+e.ports.join('、'):'MAC 地址表为空';
   note=e?(e.refresh?'刷新':'学习')+'源地址 '+e.src+e.src+' → 端口 '+e.input+'。'+(e.action==='单播'?'目的地址已知，只发往对应端口。':(e.dst==='*'?'广播帧':'目的地址未知')+'，发往同一 VLAN 的其余端口。'):'四台主机在同一 VLAN。金色是入端口，绿色是出端口。交换机先学源地址，再查目的地址。';
   var select=(k,label,choices)=>'<label>'+label+'<select data-live="'+k+'">'+choices.split('').map(x=>'<option value="'+x+'"'+(d[k]===x?' selected':'')+'>'+(x==='*'?'广播':x)+'</option>').join('')+'</select></label>';
   controls=(next?c('send:'+next,'第 '+(d.sent.length+1)+' 帧　'+next[0]+' → '+(next[1]==='*'?'广播':next[1])):'')+
    '<div class="lxSend">'+select('src','从','ABCD')+select('dst','发给','ABCD*')+c('send:manual','自由发帧',true,d.src===d.dst||d.sent.length>=40)+'</div>'+
    (d.sent.length>=40?'<small>已发 40 帧，请重置后再试。</small>':'');
  }else if(m.type==='handshake'){
   var steps=N.handshake(d.loss,d.x,d.y,d.bytes),s=steps[d.step],to=steps[d.step+1],forward=s[4]===1;
   var a=forward?49:291,b=s[6]?170:forward?291:49,col=s[6]?'#ffb58e':'#76f4c9';
   var wire=s[4]?'<line x1="'+a+'" x2="'+b+'" y1="92" y2="92" class="lxSignal" stroke="'+col+'" stroke-width="3"/>'+txt(b,98,s[6]?'×':forward?'▶':'◀',18,col):'';
   stage=svg(145,txt(49,23,'客户端 A',14)+txt(291,23,'服务端 B',14)+
    '<path d="M40 36 V135 M300 36 V135" stroke="#73a9a0" stroke-width="1.6" stroke-dasharray="4 5"/>'+wire+
    txt(170,75,s[0]+(s[6]?' · 丢失':''),17,col)+txt(170,118,s[5]||'准备发送 SYN',14,'#ffda98'),'客户端与服务端报文方向')+stats([['客户端',s[1]],['服务端',s[2]]]);
   title='第 '+d.step+' / '+(steps.length-1)+' 步　'+s[0];note=s[3];
   controls=(to?c('step',(to[0]==='ACK'&&d.step===steps.length-4?'送达':to[0].startsWith('重传')?'模拟':'发送')+' '+to[0]):'')+c('toggle',d.loss?'改为正常传输':'试试丢失 SYN + ACK',true);
  }else if(m.type==='receive'){
   var r=N.receive(d.have,d.taken),first=d.order.find(v=>!d.have[v-1]);
   stage='<div class="lxBand">'+[1000,1500,500].map((n,i)=>'<b style="flex:'+n+'" class="'+(d.have[i]?'lxFilled':'')+'">段 '+(i+1)+'<small>'+n+' B</small></b>').join('')+'</div>'+
    stats([['累计 ack',r.ack],['可读字节',r.readable],['缓存空闲',r.free+' B']]);
   title=r.ack===4001?'三段已收齐':'下一字节等 '+r.ack;
   note=(d.have[2]&&!d.have[1]?'段 3 暂存，确认号不能跳过缺口。':'起始序号 1001，确认号只随连续到达的字节前移。')+'缓存共 4000 B，已读 '+r.read+' B。按题意忽略拥塞控制。'+(first?'建议下一步收段 '+first+'。':'');
   controls='<div class="lxChoices">'+[1,2,3].map(v=>c('recv:'+v,(d.have[v-1]?'已收':'接收')+'段 '+v,v!==first,d.have[v-1])).join('')+'</div>'+
    c('read','应用读取 '+Math.min(d.read,r.readable||d.read)+' B',true,!r.readable);
  }else if(m.type==='fragment'){
   var f=N.fragments(d.total,d.mtu),rows=f.rows;
   stage='<div class="lxBand lxSegments">'+rows.map((r,i)=>'<b style="flex:'+r.bytes+'">'+(rows.length<=7&&r.bytes/f.payload>.08?'#'+(i+1):'')+'</b>').join('')+'</div>'+
    stats([['原载荷',f.payload+' B'],['分片数',rows.length],['末片偏移',rows[rows.length-1].offset]]);
   title=rows.length===1?'可直接通过链路':'非末片最多装 '+f.max+' B';
   note='原载荷 = '+d.total+' − 20。非末片按 8 B 对齐。片偏移 = 此前已发载荷 ÷ 8，只有末片 MF 为 0。';
   controls=U.slider('total','总长度',100,8000,1,d.total,'B')+U.slider('mtu','链路 MTU',500,2000,1,d.mtu,'B');
   var table='<table class="lxTable"><thead><tr><th>片</th><th>载荷 B</th><th>总长 B</th><th>MF</th><th>偏移</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+r.bytes+'</td><td>'+r.total+'</td><td>'+r.mf+'</td><td>'+r.offset+'</td></tr>').join('')+'</tbody></table>';
  }else if(m.type==='subnet'){
   var sub=N.subnet(d.bits,d.index),idx=sub.lo/sub.size;
   stage='<div class="lxBits">'+Array.from({length:8},(_,i)=>'<b class="'+(i<d.bits?'lxFilled':'')+'">'+(i<d.bits?'1':'0')+'</b>').join('')+'</div>'+
    stats([['前缀','/'+sub.prefix],['子网数',sub.count],['每网可用',sub.size-2]]);
   title=sub.count<d.need?'还差 '+(d.need-sub.count)+' 个子网':sub.count/2>=d.need?'分够了，还可以少借一位':'刚好是最少借位数';
   note='目标 ≥ '+d.need+' 个。掩码 '+sub.mask+'。第 '+(idx+1)+' 块是 '+d.base+'.'+sub.lo+'～.'+sub.hi+'，主机可用 .'+(sub.lo+1)+'～.'+(sub.hi-1)+'。';
   controls=U.slider('bits','借用主机位',0,6,1,d.bits,'位')+'<div class="lxChoices">'+c('index:-1','上个子网',true,!idx)+c('index:1','下个子网',true,idx===sub.count-1)+'</div>';
  }else{
   var graph=N.route(d.down),path=graph.paths[d.target],pos={A:[29,97],B:[126,24],C:[170,97],D:[126,170],E:[309,97]},edges='',nodes='';
   Object.keys(N.edges).forEach(function(k){
    var a=pos[k[0]],b=pos[k[1]],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,off=d.down.includes(k);
    var on=path&&(path.includes(k)||path.includes(k[1]+k[0])),clr=off?'#ffac93':on?'#7bf3bf':'#74a99f';
    edges+='<path d="M'+a.join(' ')+' L'+b.join(' ')+'" stroke="'+clr+'" stroke-width="'+(on?4:2)+'" '+(off?'stroke-dasharray="3 5"':on?'class="lxSignal"':'')+'/>'+
     '<circle cx="'+x+'" cy="'+y+'" r="11" fill="#153e3e"/>'+txt(x,y+5,off?'×':N.edges[k],14,clr);
   });
   N.nodes.forEach(function(v){
    var a=pos[v],on=path&&path.includes(v);
    nodes+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="17" fill="'+(on?'#a6f3d1':'#205250')+'" stroke="#79bcaa"/>'+txt(a[0],a[1]+5,v,16,on?'#083e33':'white');
   });
   stage=svg(194,edges+nodes,'A 到 '+d.target+' 的最短路径图');
   title=path?path.split('').join(' → ')+'　代价 '+graph.dist[d.target]:'A 无法到达 '+d.target;
   note=(path?'下一跳是 '+path[1]+'。':'试着恢复一条链路。')+'从 A 运行 Dijkstra，依次确定 '+graph.order.join('、')+'。点下方链路可断开或恢复。';
   controls='<div class="lxChoices">'+N.nodes.slice(1).map(v=>c('target:'+v,'到 '+v,v!==d.target)).join('')+'</div><div class="lxEdges">'+Object.keys(N.edges).map(k=>c('link:'+k,(d.down.includes(k)?'恢复 ':'断开 ')+k,true)).join('')+'</div>';
  }
  return {stage:stage,title:title,note:note,controls:controls,table:table||''};
 }
 return {cards:bankCards,match:match,local:local,schema:schema,validate:validate,start:start,action:action,render:render};
})();
