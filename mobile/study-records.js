// Shared by the web client and the cloud function. All study days use China time.
function makeStudyRecords(){
 const sizes={db:345,os:110,mcu:174,net:80,iot:126};
 function day(time){return new Date(time+8*3600000).toISOString().slice(0,10)}
 function empty(){
  const courses={};
  for(const id of Object.keys(sizes))courses[id]={answers:{},stars:{}};
  return {courses,days:{}}
 }
 function apply(data,e){
  if(sizes[e.course]&&!data.courses[e.course])data.courses[e.course]={answers:{},stars:{}};
  const course=data.courses[e.course],date=day(e.at);
  const d=data.days[date]||(data.days[date]=[0,0,0,0]);
  if(e.kind==='answer'||e.kind==='star'){
   const list=e.kind==='answer'?course.answers:course.stars;
   if(!list[e.q]||list[e.q][0]<=e.at)list[e.q]=[e.at,e.value];
   if(e.kind==='answer'){d[0]++;d[1]+=e.value}
  }else if(e.kind==='lab')d[2]++;
  else if(e.kind==='time')d[3]+=e.value;
  {
   const cutoff=day(Date.now()-89*86400000);
   for(const k of Object.keys(data.days))if(k<cutoff)delete data.days[k]
  }
 }
 function stats(data){
  const counts={},totals={done:0,yes:0,stars:0};
  for(const id of Object.keys(sizes)){
   const course=data.courses[id]||{answers:{},stars:{}},a=Object.values(course.answers);
   const c=counts[id]={done:a.length,yes:a.filter(x=>x[1]===1).length,stars:Object.values(course.stars).filter(x=>x[1]===1).length};
   for(const k of Object.keys(totals))totals[k]+=c[k]
  }
  return {counts,totals,today:data.days[day(Date.now())]||[0,0,0,0]}
 }
 return {apply,empty,stats,sizes,day}
}
if(typeof module!=='undefined'&&module.exports)module.exports=makeStudyRecords;
