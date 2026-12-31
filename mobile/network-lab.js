function networkStart(qid,key,replace){
 var q=B[qid],k=key||(q&&q.tags[0])||'cidr';
 var card=netExperiments.match(qid,k);
 if(card)return liveLab.local(card,qid,replace);
 if(!['cidr','flow','congestion','tcp','ipfrag','crc'].includes(k))return liveLab.act(['lxOpen',qid||'topic-'+k]);
 networkCalculator(qid,k,replace)
}
function networkCalculator(qid,k,replace){
 var mode=k==='crc'?3:k==='ipfrag'?2:['flow','congestion','tcp'].includes(k)?1:0;
 labGo({view:'network',qid:qid||'',k:k,mode:mode,code:networkSample(mode,qid),result:null},replace)
}
function networkSample(mode,id){
 return ['192.168.1.0/24\n4',id==='netq31'?'40 28':'32 16',id==='netq75'?'4000 1420':'3820 1500',id==='netq15'?'1101011011\n10011':'101001\n11001'][mode]
}
function networkList(){
 var p=labPage,term=(p.find||'').trim().toLowerCase(),history=p.mode==='history',exam=p.mode==='exam',rows=history?labRows.filter(function(r){return !r.film&&r.sim==='network'}):exam?Q:pointKeys,html='',group='',count=0;
 rows.forEach(function(item){var q=history?B[item.qid]:exam?item:null,k=history?item.k:exam?q.tags[0]:item;if(!points[k]||p.qid&&p.qid!==item.qid)return;var pt=points[k],title=history?item.title:exam?clipWords(q.stem,60):pt.name,sub=history?labDate(item.time)+' · '+item.summary:exam?q.label+' · '+pt.name:netExperiments.match('',k)?'离线模拟卡':'按考点做实验';if(![title,sub,pt.name,bank.aliases[k],q&&q.search].join(' ').toLowerCase().includes(term))return;var name=history?labDate(item.time).slice(0,10):exam?types[q.k]:'第 '+pt.ch+' 章　'+chTitles[pt.ch];if(group!==name){group=name;html+='<h3 class="labGroup">'+esc(name)+'</h3>'}html+='<div class="labItem">'+btn(history?'labReplay:'+item.id:exam?'labOpen:'+q.id:'labTopic:'+k,'<span class="labBadge">'+aiIcon(history?'Play':'FlaskConical')+'</span><span>'+esc(title)+'<small>'+esc(sub)+'</small></span>'+aiIcon('ChevronRight'),'labRow')+(history?aiTool('labDelete:'+item.id,'Trash2','删除记录','labDelete'):'')+'</div>';count++});el('labList').innerHTML=(!history&&!exam?liveLab.shelf(term)+(term?'':btn('netCalc',aiIcon('Sigma')+'子网、TCP 窗口、分片与 CRC 计算器','secondary full')):'')+'<div class="labCount">'+(history?'本机记录':exam?'原题实验':'知识点实验')+' · '+count+'</div>'+(html||'<p class="empty">'+(history?'暂无实验记录':'没有匹配的知识点')+'</p>')
}
function networkLabDraw(p){
 var q=B[p.qid],pt=points[p.k]||{name:'网络实验'};
 el('labBody').innerHTML='<section class="osPanel"><small>'+(q?esc(q.label)+' · ':'')+esc(pt.name)+'</small><h3>可编辑网络实验台</h3>'+
  '<details><summary>展开题目条件</summary>'+(q?esc(q.stem):'选择一个地址、协议或窗口参数进行演算。')+'</details>'+
  liveLab.link(p.qid||'topic-'+p.k)+'<p id="netHint" class="osTip"></p>'+
  '<label>实验模式<select id="netMode" class="field"><option value="0">CIDR 子网划分</option><option value="1">TCP 实际发送窗口</option><option value="2">IPv4 分片</option><option value="3">CRC 模 2 除法</option></select></label>'+
  '<label>输入参数<textarea class="field" id="netCode" rows="3" spellcheck="false">'+esc(p.code)+'</textarea></label>'+
  '<div class="osControls">'+btn('netRun',aiIcon('Play')+' 运行')+btn('netSave',aiIcon('Clapperboard')+' 记录本次实验','filmLink')+btn('netReset','还原')+'</div></section><div id="netOut" aria-live="polite"></div>';
 var hints=['第一行输入 IPv4/前缀，第二行输入至少需要的等长子网数。','依次输入接收窗口 rwnd、拥塞窗口 cwnd，以空格分开，单位相同。','依次输入 IPv4 总长度和 MTU，用空格分开，单位为 B。首部固定 20 B。','第一行输入信息比特，第二行输入生成多项式的二进制系数。'];
 el('netMode').value=String(p.mode);el('netHint').textContent=hints[p.mode];
 el('netMode').onchange=function(){p.mode=+this.value;p.code=networkSample(p.mode,p.qid);p.result=null;networkLabDraw(p)};
 el('netCode').oninput=function(){p.code=this.value;p.result=null;el('netOut').innerHTML=''};if(p.result)networkOutput(p)
}
function networkEvaluate(p){
 var lines=p.code.trim().split(/\n+/).map(function(x){return x.trim()});
 function nums(s){return s.split(/[\s,，、]+/).filter(Boolean).map(Number)}
 function step(name,code,note){return {name:name,code:code,table:[['步骤','结果'],[name,code]],note:note}}
 if(p.mode===0){var m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(lines[0]),n=+(lines[1]||'4');if(!m||!/^\d+$/.test(String(n))||n<1||n>1024)throw Error('请输入 IPv4/前缀 和子网数量');var oct=m[1].split('.').map(Number),pre=+m[2],bits=Math.ceil(Math.log2(n)),np=pre+bits;if(oct.some(o=>o>255))throw Error('IPv4 每段应为 0～255');if(np>30)throw Error('子网数量超过地址块可分配范围');var size=2**(32-np),base=(oct[0]*2**24+oct[1]*2**16+oct[2]*256+oct[3])>>>0,net=pre?(base>>>(32-pre))<<(32-pre):0,addr=[(net>>>24)&255,(net>>>16)&255,(net>>>8)&255,net&255].join('.');return {label:'CIDR 子网划分',summary:'至少 '+n+' 个子网需要借 '+bits+' 位，得到 /'+np+'，每个子网 '+size+' 个地址。',steps:[step('按块大小划分',m[1]+'/'+pre+' → '+addr+'/'+np,'网络地址按块大小对齐，主机位全部清零。'),step('检查主机数',String(size)+' 个地址，通常可用主机数为 '+(size-2),'首尾地址分别是网络地址和广播地址。')]}}
 if(p.mode===1){var a=nums(lines[0]);if(a.length!==2||a.some(v=>!Number.isFinite(v)||v<0))throw Error('请输入两个非负的窗口值');var w=Math.min(a[0],a[1]),unit=p.qid==='netq31'?' KB':' MSS';return {label:'TCP 实际发送窗口',summary:'实际发送窗口 = min(rwnd, cwnd) = '+w+unit+'。',steps:[step('比较接收能力与拥塞能力','rwnd = '+a[0]+'，cwnd = '+a[1],'流量控制保护接收方，拥塞控制保护网络。')]}}
 if(p.mode===2){var a=nums(lines[0]);if(a.length<2)throw Error('请输入 IP 总长度和 MTU');var f=netModels.fragments(a[0],a[1]),payload=f.payload,max=f.max,count=f.rows.length;return {label:'IPv4 分片',summary:count===1?'无需分片。':'非末片最多承载 '+max+' 字节，需 '+count+' 片。',steps:[step('扣除首部',String(a[0])+' − 20 = '+payload,'片偏移以 8 字节为单位，除最后一片外载荷取 8 的整数倍。')]}}
 var bits=(lines[0]||'101001').replace(/[^01]/g,''),poly=(lines[1]||'11001').replace(/[^01]/g,'');if(!bits||poly.length<2)throw Error('请输入信息比特和生成多项式');var r=poly.length-1,work=bits+'0'.repeat(r),arr=work.split('').map(Number),div=poly.split('').map(Number);for(var i=0;i<=arr.length-div.length;i++)if(arr[i])for(var j=0;j<div.length;j++)arr[i+j]^=div[j];var rem=arr.slice(-r).join('');return {label:'CRC 模 2 除法',summary:'FCS = '+rem+'，完整发送序列 = '+bits+rem+'。',steps:[step('异或除法',bits+' × x^'+r+' ÷ '+poly,'模 2 减法就是逐位异或，不借位也不进位。')]}
}
function networkOutput(p){var r=p.result;el('netOut').innerHTML='<div class="simVerdict"><small>运行结果 · '+esc(r.label)+'</small><strong>'+esc(r.summary)+'</strong></div>'+r.steps.map(function(s,i){return '<div class="osSteps"><b>'+(i+1)+' · '+esc(s.name)+'</b><pre>'+esc(s.code)+'</pre><p>'+esc(s.note)+'</p></div>'}).join('')}
function networkRecord(p){var r=p.result,t=Date.now();return {id:t.toString(36)+'-'+Math.random().toString(36).slice(2),time:t,sim:'network',k:p.k,qid:p.qid,title:(points[p.k]||{name:'网络实验'}).name,label:r.label,mode:'本机仿真',summary:r.summary,steps:r.steps,settings:{mode:p.mode,code:p.code}}}
function networkAction(a){if(!isNetwork||!a[0].startsWith('net'))return false;if(a[0]==='netCalc'){networkCalculator('','cidr');return true}var p=labPage;if(!p||p.view!=='network')return false;if(a[0]==='netReset'){p.code=networkSample(p.mode,p.qid);p.result=null;networkLabDraw(p);return true}if(a[0]==='netSave'){if(p.result)labRun();else toast('先运行一次再保存');return true}try{p.result=networkEvaluate(p);networkOutput(p)}catch(e){p.result=null;el('netOut').innerHTML='<p role="alert" class="osError">'+esc(e.message)+'</p>'}return true}
