'use strict';
const calc = (()=>{
 const unitInfo={
  lb:{step:5,bar:45,plates:[45,35,25,10,5,2.5],min:5,max:1400},
  kg:{step:2.5,bar:20,plates:[25,20,15,10,5,2.5,1.25],min:2.5,max:635}
 };
 const snap=(v,step)=>Math.round(v/step)*step;
 const convert=(v,from,to)=>from===to?v:(from==='lb'?v*0.45359237:v/0.45359237);
 // The 2–10-rep columns are 95%, 92.5%, ... 75%. A single is 100%.
 const fraction=r=>r===1?1:(40-r)/40;
 const estimate=(w,r,u='lb')=>snap(w/fraction(r),u==='lb'?1:0.5);
 const target=(v,r,u)=>snap(v*fraction(r),unitInfo[u].step);
 function plates(w,u,b){
  if(!b || b>w || (w-b)%unitInfo[u].step!==0) return null;
  let rem=(w-b)/2, parts=[];
  for(const size of unitInfo[u].plates){
   let count=Math.floor(rem/size);
   if(count) parts.push({size,count});
   rem-=count*size;
  }
  return rem===0?parts:null;
 }
 function recipe(max,unit){
  const step=unitInfo[unit].step;
  if(!max)return null;
  let weight=snap(max*.75,step);
  if(weight>=max)weight=Math.floor((max-.001)/step)*step;
  if(weight<=0)return null;
  const next=step/weight<=.10?weight+step:null;
  return {weight,next};
 }
 return {unitInfo,snap,convert,fraction,estimate,target,plates,recipe};
})();
if(typeof module!=='undefined')module.exports=calc;
