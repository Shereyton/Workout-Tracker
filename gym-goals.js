(()=>{
const {goals,days,equipment,extras,notes,ranks}=gymGuide;
const guide=document.createElement('details');
guide.className='guide';
guide.innerHTML='<summary>Gym Goals <small>12-week guide</small></summary><select aria-label="Browse guide"><option>Physique goals</option><option>Five-day routine</option><option>Equipment finder</option><option>Muscle rankings</option><option>Swaps & progression</option></select><div class="results"></div>';
document.querySelector('.deck').before(guide);
const results=guide.querySelector('.results');
function el(parent,tag,text){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function lift(parent,[id,name,reps,rest,gear,cue],prefix=''){
  const box=el(parent,'article','');
  el(box,'strong',prefix+name);
  el(box,'b',reps+' · Rest '+rest.replace(/^Rest /,''));
  el(box,'small',gear);el(box,'p',cue);

}
function renderGuide(){
  const section=guide.querySelector('select').selectedIndex;
  results.replaceChildren();
  if(section<2){
    let list=section?days:goals;
    const query=section?null:el(results,'input','');
    if(query){
      query.type='search';query.placeholder='Search goals, codes or lifts';
      query.setAttribute('aria-label',query.placeholder);
    }
    const select=el(results,'select','');
    select.setAttribute('aria-label',section?'Workout day':'Physique goal');
    list.forEach(row=>el(select,'option',section?row[0].split(' · ')[0]:row[0]));
    if(section)el(results,'p','Rest Wednesday and Sunday. Week one · Two sets per exercise with three clean reps left. Count each set once. For weeks 2–12, see Swaps & progression.');
    const cards=el(results,'div','');
    select.onchange=()=>{
      const [title,desc,lifts,rule,note]=list[select.selectedIndex];
      cards.replaceChildren();
      if(section)el(cards,'h3',title.split(' · ')[1]);
      el(cards,'p',desc);
      if(section)el(cards,'p','★ Short day · Two sets of the starred exercises only.');
      lifts.forEach((row,i)=>{
        if(!section&&i===2){el(cards,'h3','Ranked swaps');el(cards,'p',rule)}
        lift(cards,row,(section?(row[6]?'★ ':'')+(i+1):['A','B','1','2'][i])+' · ');
      });
      el(cards,'p',note||rule);
    };
    if(query)query.oninput=()=>{
      const term=query.value.trim().toLowerCase();
      list=goals.filter(([title,desc,rows])=>[title,desc,...rows.map(r=>r[1])].join(' ').toLowerCase().includes(term));
      select.replaceChildren();select.hidden=!list.length;
      list.forEach(row=>el(select,'option',row[0]));
      if(list.length)select.onchange();
      else cards.textContent='No matching goals. Try another lift or goal code.';
    };
    select.onchange();
  }else if(section===2){
    const filter=el(results,'select','');filter.setAttribute('aria-label','Equipment type');
    for(const type of new Set(['All equipment',...Object.values(equipment).map(v=>v[1])]))el(filter,'option',type);
    const search=el(results,'input','');search.type='search';search.placeholder='Search lifts or equipment';search.setAttribute('aria-label',search.placeholder);
    const list=el(results,'div','');
    search.oninput=filter.onchange=()=>{
      list.replaceChildren();
      for(const [id,[name,type]] of Object.entries(equipment)){
        if(filter.selectedIndex&&filter.value!==type)continue;
        const rows=[...days,...goals,['Optional','',extras]].flatMap(([label,,items])=>items.filter(r=>r[0]===id).map(r=>[label,r]));
        if(!rows.length||![name,type,rows[0][1][4]].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))continue;
        const group=el(list,'details','');el(group,'summary',name);
        for(const [label,row] of rows)lift(group,row,label+' · ');
      }
      if(!list.children.length)el(list,'p','No matches. Try another name or equipment type.');
    };
    search.oninput();
  }else if(section===3){
    for(const rank of ranks)el(results,'article',rank.replace(/^(\d)\n(.+)\n/gm,'$1 · $2 — ').replace(/^(\d\d .*)/gm,'\n$1'));
  }else{
    el(results,'p',notes);extras.forEach(row=>lift(results,row));
    el(results,'h3','Training references');
    for(const [name,pmid] of [['ACSM review','41843416'],['Exercise variation','35438660']]){
      const link=el(results,'a',name+' ↗');
      link.href='https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/';
      link.target='_blank';link.rel='noopener noreferrer';
    }
  }
}
guide.querySelector('select').onchange=renderGuide;
renderGuide();
})();
