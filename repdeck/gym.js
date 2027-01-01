'use strict';
const $=id=>document.getElementById(id);
const paths={
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M18 6 6 18',down:'M6 9l6 6 6-6',check:'m4 12 5 5L20 6',
 target:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
 bolt:'M13.8 2 4 13.4h7L10.3 22 20 10.4h-7L13.8 2Z',
 trend:'M3 18l7-7 4 4 7-9M15 6h6v6',
};
function icon(which,size=20){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['bolt'].includes(which)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[which]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(n=>n.outerHTML=icon(n.dataset.i));
const {unitInfo,snap,convert,target,plates,recipe}=calc;
const data={unit:'lb',max:0,goal:0};
const storageKey='tracker.repdeck.v1';
try {
 const saved=JSON.parse(localStorage.getItem(storageKey));
 if(saved && ['lb','kg'].includes(saved.unit) && [saved.max,saved.goal].every(n=>Number.isFinite(n)&&n>=0&&n<=1400)){
   data.unit=saved.unit;data.max=saved.max;data.goal=saved.goal;
 }
} catch {}
let ready=false;
const num=x=>String(Math.round(x*100)/100);
const wt=v=>num(v)+' '+data.unit;
const info=()=>unitInfo[data.unit];
const shown=k=>snap(convert(data[k],'lb',data.unit),.1);
const keys=['max','goal'];
function sync(){
 for(const k of keys)$(k).value=shown(k)?num(shown(k)):'';
 document.querySelectorAll('.unit').forEach(el=>el.textContent=data.unit);
 document.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.unit===data.unit));
 readValues();
}
function readValues(){
 let bad=false;
 for(const k of keys){
  const raw=$(k).value.trim(),v=Number(raw.replace(',','.'));
  const invalid=!!raw&&(!/^\d+(?:[.,]\d?)?$/.test(raw)||v<info().min||v>info().max);
  if(invalid)bad=true;
  else if(v!==Number(num(shown(k))))data[k]=convert(v,data.unit,'lb');
  $(k).setAttribute('aria-invalid',invalid);
  $(k).style.width=Math.max(3,raw.length+.15)+'ch';
  document.querySelector('[data-clear="'+k+'"]').hidden=!raw;
 }
 if(ready&&!bad){
   try{localStorage.setItem(storageKey,JSON.stringify(data));$('storage').hidden=true}
   catch{$('storage').hidden=false;$('storage').textContent='Could not save these estimates locally.'}
 }
 render(bad);
}
let convertedLoad=false;
const loadInput=$('load');
function showLoad(){
 const {bar,step,max}=info(), raw=loadInput.value.trim(), total=Number(raw.replace(',','.'));
 loadInput.placeholder=data.unit==='lb'?'215':'100';
 const out=$('loadResult');
 out.textContent='Standard '+wt(bar)+' bar · Enter the total for both sides.';
 if(!raw)return;
 const parts=/^\d+(?:[.,]\d*)?$/.test(raw)&&total<=max&&plates(total,data.unit,bar);
 if(!parts){
   out.textContent='Use '+wt(bar)+' to '+wt(max)+' in '+wt(step)+' steps, including the bar.';
   return;
 }
 if(!parts.length){out.textContent='Empty bar · '+wt(bar);return}
 const side=(total-bar)/2;
 out.innerHTML='<strong>'+wt(side)+' per side</strong><div class="stack">'+
   parts.map(p=>'<span>'+p.count+' × '+wt(p.size)+'</span>').join('')+'</div>'+
   '<div>'+wt(bar)+' bar + 2 × '+wt(side)+' = '+wt(total)+'</div>';
}
loadInput.addEventListener("input",()=>{convertedLoad=false;showLoad()});
function render(bad){
 showLoad();
 if(convertedLoad) $("loadResult").append(" Converted to the nearest loadable step.");
 const u=data.unit,m=shown('max'),g=shown('goal'),p=bad?null:recipe(m||g,u),q=recipe(g,u);
 $('warning').hidden=!bad;
 $('warning').textContent='Enter '+info().min+'–'+wt(info().max)+' or clear the field.';
 $('chart').hidden=$('advice').hidden=!p;
 if(!p){
  $('plan').innerHTML='<div class="empty"><h2>'+(bad?'Check your numbers':(m||g)?'Weight too low':'Enter a max')+'</h2><p>'+(bad?'Fix the highlighted field to see your sets and reps.':(m||g)?'This max is too low for the available weight increments.':'Your max is the most you can lift once with good form. Include the weight of the bar.')+'</p></div>';
  return;
 }
 const art='<div class="art">'+barbell(plates(p.weight,u,info().bar),u)+'</div>';
 const strip=!m?'<span>Future target only</span>':q&&g>m?'<span>At a <b>'+wt(g)+'</b> max</span><strong>'+wt(q.weight)+' <em>·</em> 5 × 5</strong>':g&&m>=g?'<span>Goal reached</span><strong>'+wt(g)+'</strong>':'<span>Based on your '+wt(m)+' max</span>';
 $('plan').innerHTML=art+'<div class="recipe"><div class="eyebrow">'+icon(m?'bolt':'target',18)+(m?'Estimated workout':'Goal workout')+'</div>'+
  '<div class="weight '+(num(p.weight).length>=5?'long':'')+'"><b>'+num(p.weight)+'</b> <span>'+u+'</span></div>'+
  '<div class="sets">5 sets <span>×</span> 5 reps</div></div><div class="targetline">'+icon('target',22)+strip+'</div>';
 const rule=!m?'This example is for when you can lift <b>'+wt(g)+'</b> once. Add your current max to see what to lift today.':
  (p.next?'Do 5 sets of 5 for two workouts in a row. If you could have done 2 more reps on every set, try <b>'+wt(p.next)+'</b> next time.':'When you can finish all 5 sets with 2 good reps left in each, use the smallest increase available, up to 10%.');
 $('advice').innerHTML='<div class="hinticon">'+icon('trend',24)+'</div><div><h2>'+(!m?'Find your starting weight':'When to add weight')+'</h2><p>'+rule+'</p></div>';
 const col=(v,label)=>v?'<th scope="col">'+label+'<span>'+wt(v)+'</span></th>':'';
 const value=(v,r,goal)=>v?'<td class="'+(goal?'blue':'')+'">'+wt(target(v,r,u))+'</td>':'';
 $('chart').innerHTML='<div class="charthead"><div><h2>One-set rep chart</h2><p>Each row shows an estimated weight for one hard set. Use the plan above for your workout.</p></div></div>'+
  '<div class="panel tablewrap"><table><thead><tr><th scope="col">Reps</th>'+col(m,'Current')+col(g,'Goal')+'</tr></thead><tbody>'+
  Array.from({length:9},(_,i)=>'<tr><th scope="row">'+(i+2)+'</th>'+value(m,i+2,false)+value(g,i+2,true)+'</tr>').join('')+'</tbody></table></div>'+
  '<p class="source">The chart uses your PDF’s estimates. The 5 × 5 plan starts at about 75% of your max, rounded to the nearest '+wt(info().step)+'. Lower the weight if your form slips.</p>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b){
  const field=e.target.closest('.stepper')?.querySelector('input');
  if(field&&e.target!==field){field.focus();field.select()}
  return;
 }
 const d=b.dataset;
 if(d.unit&&d.unit!==data.unit){const value=Number(loadInput.value.replace(',','.'));
   loadInput.value=value>0&&value<=info().max?num(snap(convert(value,data.unit,d.unit),unitInfo[d.unit].step)):'';
   convertedLoad=!!loadInput.value;data.unit=d.unit;sync()}
 else if(d.clear){$(d.clear).value='';readValues()}
 else if(d.step){
  let [k,dir]=d.step.split(','),v=shown(k);
  const delta=Number(dir)*info().step;
  v=v?v+delta:k==='goal'&&shown('max')?shown('max')+info().step:info().bar;
  $(k).value=v<info().min?'':num(Math.min(v,info().max));readValues();
 }
});
for(const k of keys){
 $(k).addEventListener('focus',e=>{const el=e.target;requestAnimationFrame(()=>{if(document.activeElement===el)el.select()})});
 $(k).addEventListener('input',readValues);
 $(k).addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
 $(k).addEventListener('blur',e=>{if(e.target.getAttribute('aria-invalid')!=='true')e.target.value=shown(k)?num(shown(k)):''});
}
sync();

ready=true;
