// Local, deterministic teaching models. No packets leave the device.
var netModels=(function(){
 'use strict';
 var frames=['AB','BA','CD','DB'], hosts='ABCD';
 function switching(sent){
  var mac={},events=[];
  sent.forEach(function(pair){
   var src=pair[0],dst=pair[1],input=hosts.indexOf(src)+1,refresh=!!mac[src];
   mac[src]=input;
   var hit=mac[dst],ports=hit?[hit]:[1,2,3,4].filter(function(n){return n!==input});
   events.push({src:src,dst:dst,input:input,refresh:refresh,ports:ports,
    action:dst==='*'?'广播':hit?'单播':'泛洪'});
  });
  return {mac:mac,events:events,last:events[events.length-1]};
 }
 // Each step includes delivery and the receiver's immediate response state.
 // For loss, the server's retry timer fires first in this example.
 function handshake(loss,x,y,bytes){
  var a=x+1,b=y+1,end=a+bytes;
  var res=[['待发起连接','CLOSED','LISTEN','客户端从序号 '+x+' 开始，服务端从 '+y+' 开始。点下方按钮发送第一个报文。']];
  res.push(['SYN','SYN-SENT','SYN-RCVD','客户端用 SYN 请求连接。SYN 占一个序号，所以下一个序号是 '+a+'。',1,'seq '+x]);
  if(loss)res.push(['SYN + ACK','SYN-SENT','SYN-RCVD','这次回复丢了。客户端还在等，服务端也没收到确认。这里假设服务端先超时。',-1,'seq '+y+' · ack '+a,true]);
  res.push([loss?'重传 SYN + ACK':'SYN + ACK','ESTABLISHED','SYN-RCVD',
   (loss?'服务端沿用原序号重传。':'服务端也发出自己的 SYN。')+'客户端收到后发出最终确认，服务端还要等它到达。',-1,'seq '+y+' · ack '+a]);
  res.push(['ACK','ESTABLISHED','ESTABLISHED','确认号 '+b+' 表示下一次期待序号 '+b+'。纯 ACK 不消耗序号，第一段数据仍从 '+a+' 开始。',1,'seq '+a+' · ack '+b]);
  res.push(['数据 '+bytes+' B','ESTABLISHED','ESTABLISHED','收到的 '+bytes+' 字节占用 '+a+'～'+(end-1)+'。下一个期望字节是 '+a+' + '+bytes+' = '+end+'。',1,'seq '+a+' · ack '+b]);
  res.push(['ACK','ESTABLISHED','ESTABLISHED','服务端回送 ack = '+end+'。它只发送过一个 SYN 和纯确认，所以自己的序号仍为 '+b+'。',-1,'seq '+b+' · ack '+end]);
  return res;
 }
 // Fixed receiver capacity with out-of-order buffering, as assumed by question 79.
 function receive(have,read){
  var sizes=[1000,1500,500],used=0,ordered=0,continuous=true;
  sizes.forEach(function(n,i){
   if(have[i])used+=n;else continuous=false;
   if(continuous)ordered+=n;
  });
  var taken=Math.min(ordered,read);
  return {ack:1001+ordered,used:used-taken,free:4000-used+taken,readable:ordered-taken,read:taken};
 }
 function fragments(total,mtu){
  if(!Number.isInteger(total)||total<20||total>65535||!Number.isInteger(mtu)||mtu<68||mtu>65535)
   throw Error('总长度应为 20～65535 B，MTU 应为 68～65535 B，均为整数。');
  var cap=mtu-20,aligned=Math.floor(cap/8)*8,offset=0,remaining=total-20,rows=[];
  do{
   var bytes=remaining>cap?aligned:remaining;
   remaining-=bytes;
   rows.push({bytes:bytes,total:bytes+20,mf:remaining?1:0,offset:offset/8});
   offset+=bytes;
  }while(remaining);
  return {rows:rows,max:aligned,payload:total-20};
 }
 function subnet(bits,index){
  var count=Math.pow(2,bits),size=256/count,lo=Math.min(index,count-1)*size;
  return {count:count,size:size,mask:'255.255.255.'+(256-size),prefix:24+bits,lo:lo,hi:lo+size-1};
 }
 // Undirected costs from the original diagram in question 74.
 var edges={AB:2,AC:5,AD:3,BC:2,BE:8,CD:2,CE:3,DE:2},nodes='ABCDE'.split('');
 function route(off){
  var dist={A:0,B:Infinity,C:Infinity,D:Infinity,E:Infinity},paths={A:'A'},order=[];
  while(order.length<nodes.length){
   var best,lowest=Infinity;
   nodes.forEach(function(n){
    if(order.indexOf(n)<0&&dist[n]<lowest){best=n;lowest=dist[n]}
   });
   if(!isFinite(lowest))break;
   order.push(best);
   nodes.forEach(function(n){
    var id=best<n?best+n:n+best,cost=edges[id];
    if(cost&&!off.includes(id)&&lowest+cost<dist[n]){
     dist[n]=lowest+cost;paths[n]=paths[best]+n;
    }
   });
  }
  return {dist:dist,paths:paths,order:order};
 }
 return {frames:frames,hosts:hosts,switching:switching,handshake:handshake,receive:receive,
  fragments:fragments,subnet:subnet,edges:edges,nodes:nodes,route:route};
})();
