// A complete offline scene uses the same document format as a model response.
var directorExample=(function(){
 function train(color,label,left){
  return '<g transform="'+(left?'scale(-1 1)':'scale(1 1)')+'">'+
   '<rect x="-93" y="-14" width="171" height="23" rx="10" fill="#172f40"/>'+
   '<circle cx="-60" cy="6" r="13" fill="#21374a" stroke="#91abbd" stroke-width="5"/><circle cx="51" cy="6" r="13" fill="#21374a" stroke="#91abbd" stroke-width="5"/>'+
   '<path d="M-101 -6V-68Q-101 -82 -86 -82H39Q53 -82 65 -67L98 -27Q107 -11 95 -6Z" fill="#fbf6de"/>'+
   '<path d="M-101 -31H96L101 -13L88 -6H-101Z" fill="'+color+'"/>'+
   '<path d="M32 -71H47L75 -39H32Z" fill="#183f52"/><rect x="-85" y="-69" width="34" height="30" rx="4" fill="#32536b"/><rect x="-40" y="-69" width="34" height="30" rx="4" fill="#32536b"/>'+
   '<path d="M-12 -82L-42 -101L-15 -119H18" stroke="#b2d1d7" stroke-width="5" fill="none"/><circle cx="89" cy="-21" r="6" fill="#fff6a3"/>'+
   '<text transform="'+(left?'scale(-1 1)':'scale(1 1)')+'" x="'+(left?26:-26)+'" y="-138" font-size="35" text-anchor="middle" font-weight="700" fill="'+color+'">'+label+'</text></g>'
 }
 var city='<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0C2139"/><stop offset="1" stop-color="#397890"/></linearGradient></defs>'+
 '<rect width="720" height="640" fill="url(#sky)"/><circle cx="592" cy="99" r="46" fill="#ffdda8"/>'+
 '<path d="M0 290L69 192L156 248L299 146L432 272L588 174L720 228V420H0Z" fill="#265168"/>'+
 '<path d="M0 314L186 228L276 277L454 201L600 263L720 217V421H0Z" fill="#1a465f"/>';
 for(var i=0;i<15;i++){
  var h=55+(i*103)%123,x=i*51-14;
  city+='<rect x="'+x+'" y="'+(420-h)+'" width="46" height="'+h+'" fill="#153447"/>';
  for(var k=0;k<3;k++)city+='<rect x="'+(x+8+k*12)+'" y="'+(436-h)+'" width="6" height="10" fill="'+((i+k)%3?'#396278':'#ffca72')+'"/>'
 }
 city+='<path d="M0 412H720V640H0Z" fill="#0c2335"/><path d="M0 425H720" stroke="#9db9c6" stroke-width="8"/><path d="M0 438H720" stroke="#476b80" stroke-width="11" stroke-dasharray="14 12"/><path d="M360 188V524" stroke="#a3bcbb" stroke-dasharray="7 11" stroke-width="3"/>'+
 '<path d="M25 473H335" stroke-width="8" stroke="#54efcf"/><path d="M385 473H695" stroke-width="8" stroke="#ffab6c"/>'+
 '<g font-size="31" text-anchor="middle"><text x="180" y="522" fill="#62e6ce">A 区段</text><text x="540" y="522" fill="#ffaf78">B 区段</text></g>';
 var a=train('#54efcf','T1',false),b=train('#ffab6c','T2',true);
 function start(x,y,end,dur,body){
  return '<g><animateTransform attributeName="transform" type="translate" from="'+x+' 395" to="'+end+' 395" begin="'+y+'s" dur="'+dur+'s" calcMode="spline"/>'+body+'</g>'
 }
 function header(t){return '<text x="35" y="82" font-size="44" fill="#f4f7ed" font-weight="700">'+t+'</text>'}
 function bottom(t){return '<text x="360" y="599" fill="#fff6db" text-anchor="middle" font-size="32">'+t+'</text>'}
 var cars=start(231,0,231,1,a)+start(489,0,489,1,b);
 return '<lesson><scene title="排它锁就像单线区段" duration="7.5" poster="6">'+
 '<cue clip="0" at="0">想象一条单线铁路。每段只许一列车通行。</cue><cue clip="1" at="3.4">列车代表事务。T1 锁住左边的 A，T2 锁住右边的 B。</cue>'+
 '<svg viewBox="0 0 720 640">'+city+header('两列车，一条线')+start(115,0,231,3.2,a)+start(605,0,489,3.2,b)+bottom('一把排它锁，只交给一个事务')+'</svg></scene>'+
 '<scene title="谁在等谁" duration="9" poster="8.8"><cue clip="2" at="0">T1 要进右边的 B，只能等 T2 放锁。</cue><cue clip="3" at="3.5">T2 也在等 T1，两个箭头连成了环。</cue><cue clip="4" at="6.5">双方都不放锁，就发生了死锁。</cue>'+
 '<svg viewBox="0 0 720 640"><rect width="720" height="640" fill="#fff8e9"/><g text-anchor="middle" fill="#133c42"><text x="360" y="80" font-size="44" font-weight="bold">等待关系图</text>'+
 '<g font-size="32"><text x="159" y="458">握着 A</text><text x="561" y="458">握着 B</text></g>'+
 '<circle cx="159" cy="324" r="87" fill="#4bd8bd"/><circle cx="561" cy="324" r="87" fill="#ffae68"/><g font-size="52" font-weight="bold"><text x="159" y="342">T1</text><text x="561" y="342">T2</text></g>'+
 '<g stroke="#12675d" stroke-width="9" fill="none"><path d="M224 258Q360 98 496 258" stroke-dasharray="400"><animate attributeName="stroke-dashoffset" from="400" to="0" dur="2.8s"/></path></g>'+
 '<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="2s" dur=".4s"/><path d="M455 245L502 266L490 218" fill="#12675d"/><text x="360" y="144" font-size="31">等 B</text></g>'+
 '<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="3.4s" dur=".1s"/><path d="M496 390Q360 550 224 390" stroke="#be522b" stroke-width="9" fill="none" stroke-dasharray="400"><animate attributeName="stroke-dashoffset" from="400" to="0" begin="3.5s" dur="2.7s"/></path></g>'+
 '<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="5.6s" dur=".4s"/><path d="M264 405L218 383L230 431" fill="#be522b"/><text x="360" y="517" font-size="31">等 A</text></g>'+
 '<text x="360" y="601" font-weight="bold" font-size="37" fill="#b03e27" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="6.5s" dur=".5s"/>互相等待，形成死锁</text></g></svg></scene>'+
 '<scene title="改变处理方式" duration="8.5" poster="5.5" options="回滚 T2|继续等待"><cue clip="5" at="0">试试两种做法。</cue>'+
 '<cue clip="6" option="0" at="1.7">回滚 T2，释放右边的锁。</cue><cue clip="7" option="0" at="4.1">T1 拿到锁，继续前进。等待环被打破了。</cue>'+
 '<cue clip="8" option="1" at="1.7">如果双方都继续等，没人能拿到下一把锁。光是多等一会儿解决不了死锁。</cue>'+
 '<svg viewBox="0 0 720 640">'+city+'<g data-option="0">'+header('回滚 T2')+start(489,1.7,855,2.1,b)+start(231,4,853,3.4,a)+bottom('释放 B，打破等待环')+'</g>'+
 '<g data-option="1">'+header('仍在互相等待')+cars+'<circle cx="360" cy="342" r="17" fill="#ff725f"><animate attributeName="opacity" values="1;0.3;1" dur="1.4s" repeatCount="indefinite"/></circle>'+bottom('两把锁都没有释放')+'</g></svg></scene></lesson>'
})();
