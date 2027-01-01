// Models for the remaining built-in exercises. Coordinates use centimetres.
// X goes across the body, Y is height and Z faces forward in a standing pose.
const trackerPoses = (() => {
  'use strict';
  const {sin,cos,sqrt,PI,hypot}=Math;
  const models=new Map();
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
  const at=([,y,z],x)=>[x,y,z];
  const ease=t=>(1-cos(PI*t))/2;
  const signOf=(pt,s)=>at(pt,pt[0]*s);
  const joint=(a,b,len1,len2,dir)=>{
    const delta=b.map((v,i)=>v-a[i]), d=hypot(...delta);
    const u=delta.map(v=>v/d), pos=(len1**2-len2**2+d*d)/(2*d);
    const dot=u.reduce((sum,v,i)=>sum+v*dir[i],0);
    const n=dir.map((v,i)=>v-dot*u[i]);
    const radius=sqrt(Math.max(0,len1**2-pos**2))/hypot(...n);
    return a.map((v,i)=>v+pos*u[i]+radius*n[i]);
  };
  // origin X, floor Y, scale, visible fraction of shoulder width,
  // downward camera tilt and nearer side.
  function model(name,equipment,description,view,solve,options={}){
    const {cycle=4000,still=1,continuous=false}=options;
    const sample=ms=>{
      const phase=(ms%cycle)/cycle;
      if(continuous)return phase;
      if(phase<.06)return 0;
      if(phase<.46)return ease((phase-.06)/.4);
      if(phase<.53)return 1;
      if(phase<.96)return 1-ease((phase-.53)/.43);
      return 0;
    };
    models.set(name,{label:name.toLowerCase(),equipment,description,view,solve,cycle,still,sample,
      staticDescription:name+' · Static illustration. '+description});
  }
  function trunk(hip,lean=0){
    const spine=(h,z=0)=>[0,hip[1]+h*cos(lean)-z*sin(lean),hip[2]+h*sin(lean)+z*cos(lean)];
    return {hip,spine,head:lean,shoulder:at(spine(50),18)};
  }
  function feet(){
    const ankle=[15,8,0], knee=[15,8+sqrt(42**2-4),2];
    return {ankle,knee,...trunk([10,knee[1]+sqrt(44**2-29),0])};
  }
  function reach(body,hand,dir=[1,0,-1]){
    return {hand,elbow:joint(body.shoulder,hand,30,30,dir)};
  }
  function bench(angle=0){
    const body=trunk([10,54,50],angle-PI/2);
    const knee=[24,50,50+sqrt(44**2-14**2-4**2)];
    return {...body,knee,ankle:[24,8,knee[2]],bench:angle?'incline':'flat',
      head:angle? -1.14:-1.77};
  }
  const benchView=[70,174,.975,.6,.245,1];
  model('Incline Bench Press','Barbell','On a 30° bench, the bar lowers toward the upper chest and returns above the shoulders. Both feet stay on the floor.',
    [65,177,.92,.48,.12,1],t=>{
      const b=bench(PI/6), width=20.5, low=11;
      const top=sqrt(60**2-width**2);
      const offset=sqrt(30**2-width**2-(30-low)**2);
      const f=t*(1-(1-t)**5);
      const hand=shift(b.shoulder,width,top+(low-top)*f,offset*f);
      return {...b,...reach(b,hand,[width,0,offset*(.4+.6*f)]),bar:at(hand,0),radius:.58,span:91};
    });
  // Rotate the whole shoulder-to-ankle line about the feet.
  function prone(height){
    const lean=Math.acos((height-18)/136);
    const point=(x,l)=>[x,18+l*cos(lean),-72+l*sin(lean)];
    return {...trunk(point(10,86),lean),knee:point(10,42),ankle:point(10,0),
      shoe:1.21,palm:true,back:[['pad',[0,-4,-86],[0,-4,86],6]]};
  }
  model('Push Up','Bodyweight','The palms and toes stay planted. The chest lowers between the hands and the whole body rises together.',
    [84,145,.91,.33,.17],t=>{
      const b=prone(63-43*t),hand=[26,4,54];
      return {...b,...reach(b,hand,[.55,0,-1])};
    });
  model('Dumbbell Fly','Dumbbell','Lying on the bench, the arms open wide to either side. A slight elbow bend stays constant as the dumbbells arc back above the chest.',
    [79,164,.89,.916,.38,1],t=>{
      const b=bench(), angle=.33+1.24*t;
      const arc=(p,a)=>shift(p,30*sin(a),30*cos(a),0);
      const elbow=arc(b.shoulder,angle),hand=arc(elbow,angle-.34);
      return {...b,hand,elbow,bells:7};
    });
  model('Chest Dip','Bodyweight','On parallel bars, the torso leans forward as the elbows bend. The arms straighten to lift the body, with the feet suspended.',
    [90,194,.84,.54,.13],t=>{
      const lean=.28+.2*t,hand=[27,125,0];
      const hip=[10,125+58-34*t-50*cos(lean),10+8*t-50*sin(lean)];
      const b=trunk(hip,lean);
      const knee=shift(hip,0,-43,sqrt(87)),ankle=shift(knee,0,-14,-sqrt(1568));
      const bars=x=>[['rail',[x,3,-30],[x,3,28]],['rail',[x,3,5],[x,123,5],7],
        ['rail',[x,123,-28],[x,123,28]],['pad',[x,123,-11],[x,123,11],6]];
      return {...b,...reach(b,hand,[.38,0,-1]),knee,ankle,shoe:1.05,back:bars(27),middle:bars(-27)};
    });
  // Both squat variants balance the bar above the middle of the feet.
  function squatBase(t){
    const ankle=[17,8,0], x=16+4*t;
    const shin=sqrt(42**2-(x-17)**2),thigh=sqrt(44**2-(x-10)**2);
    const a=.62*t*(1.6-.6*t),b=.06+1.62*t;
    const knee=[x,8+shin*cos(a),shin*sin(a)];
    return {ankle,knee,hip:[10,knee[1]+thigh*cos(b),knee[2]-thigh*sin(b)]};
  }
  model('Front Squat','Barbell','The bar rests across the front of the shoulders. The elbows point forward while the knees and hips bend, then the legs straighten.',
    [83,189,.98,.48,.13],t=>{
      const base=squatBase(t);
      const angle=Math.asin((7-base.hip[2])/hypot(55,10))-Math.atan2(10,55);
      const body=trunk(base.hip,angle),bar=body.spine(55,10),hand=at(bar,30);
      return {...base,...body,head:angle*.42,bar,hand,elbow:joint(body.shoulder,hand,29,27,[0,.05,1]),
        span:88,radius:.83};
    });
  model('Leg Press','Machine','The back stays against the seat while both feet push the moving platform away. The knees bend again as the sled returns.',
    [77,171,1,.34,.14],t=>{
      const b=trunk([10,50,-26],-.35),ankle=[15,50,34+24*t];
      const knee=joint(b.hip,ankle,44,42,[0,1,0]);
      const z=ankle[2]+11, hand=[23,47,-11];
      const back=[['rail',[0,4,-57],[0,4,79],8],['rail',[0,4,-29],[0,36,-29],9],
        ['pad',[0,33,-35],[0,33,-1],12],['pad',b.spine(0,-16),b.spine(65,-16),12],
        ['rail',[0,11,21],[0,11,78]],['rail',[0,10,z],[0,63,z]],['pad',[0,30,z],[0,83,z],17],['rail',[0,32,-24],[23,45,-11]],['pad',[23,45,-17],[23,45,-4],5]];
      return {...b,...reach(b,hand,[0,0,-1]),knee,ankle,shoe:-PI/2,back,
        middle:[['rail',[-23,34,-24],[-23,45,-11]],['pad',[-23,45,-17],[-23,45,-4],5]]};
    });
  model('Calf Raise','Machine','Under the shoulder pads, the heels rise while the balls of the feet stay on the step. The heels lower slowly past the edge.',
    [86,200,.9,.38,.10],t=>{
      const shoe=-.22+.97*t,body=feet();
      const y=14+8*cos(shoe)+16*sin(shoe), z=16-16*cos(shoe)+8*sin(shoe);
      const move=p=>shift(p,0,y-8,z);
      const b=trunk(move(body.hip)),hand=shift(b.shoulder,3,0,20);
      const back=[['rail',[0,3,-44],[0,3,46],7],['rail',[0,4,-34],[0,201,-34],9],
        ['rail',[0,198,-35],[0,198,-19]],['pad',[-15,7,13],[-15,7,24],13],['pad',[15,7,12],[15,7,24],13]];
      const h=hand[1]+12;
      for(const x of [-21,21]){
        back.push(['rail',[0,h,-34],[x,h,z+17]],['rail',[x,h,z+19],[x,h-19,z+19]]);
      }
      const pads=x=>['pad',[x,h,z-9],[x,h,z+11],9];
      back.push(pads(21));
      return {...b,...reach(b,hand,[.2,-1,0]),shoe,knee:move(body.knee),ankle:move(body.ankle),back,fore:[pads(-21)]};
    });
  model('Hamstring Curl','Machine','Seated with the thighs supported, the heels curl down and back against the roller. The lower legs extend again under control.',
    [78,179,1,.42,.125],t=>{
      const b=trunk([10,69,-24],-.18),knee=[10,69,20],a=.08+1.67*t;
      const ankle=shift(knee,0,-42*sin(a),42*cos(a)),hand=[22,67,-7];
      const roller=shift(knee,0,-34*sin(a)-9*cos(a),34*cos(a)-9*sin(a));
      const back=[['rail',[0,3,-47],[0,3,51],8],['rail',[0,3,-14],[0,55,-14],9],
        ['pad',[0,52,-36],[0,52,15],12],['pad',b.spine(0,-16),b.spine(65,-16),12],
        ['rail',[0,5,22],[0,69,22]],['pad',at(roller,-19),at(roller,19),13]];
      const fore=[['rail',at(knee,-21),at(roller,-21),4],['disc',at(knee,-21),5,'#90a2b5'],
        ['disc',at(roller,-21),7,'#28354b'],['rail',[-21,69,20],[-18,83,7],4],['pad',[-18,83,7],[18,83,7],10]];
      return {...b,...reach(b,hand,[0,0,-1]),knee,ankle,shoe:a-PI/2,back,fore,
        middle:[['rail',[-22,54,-17],[-22,67,-7]],['pad',[-22,67,-14],[-22,67,2],5]]};
    });
  model('Hip Thrust','Barbell','With upper back on the bench and feet planted, the hips lift the padded bar until the shoulders, hips and knees line up. The hips lower together.',
    [80,157,.97,.46,.13,1],t=>{
      const a=.66*(1-t),hip=[10,50-50*sin(a),-34+50*cos(a)];
      const b=trunk(hip,a-PI/2),ankle=[16,8,59];
      const knee=joint(hip,ankle,44,42,[0,1,0]);
      const bar=shift(at(hip,0),0,14,0),hand=at(bar,29);
      const back=[['rail',[0,3,-63],[0,3,-18]],['rail',[0,4,-39],[0,32,-39],8],
        ['pad',[0,32,-57],[0,32,-30],11]];
      return {...b,...reach(b,hand,[.4,-1,0]),head:-.85,knee,ankle,bar,back,splitBar:true,span:74,radius:.69,
        middle:[['pad',at(bar,-17),at(bar,17),9]]};
    });
  model('Overhead Squat','Barbell','With a wide grip and extended elbows, the bar stays overhead and balanced above the feet as the hips descend and rise.',
    [85,191,.88,.6,.12],t=>{
      const b=squatBase(t),lean=.07+.45*t;
      const body=trunk(b.hip,lean);
      const dz=6-body.shoulder[2];
      const hand=shift(body.shoulder,36,sqrt(60**2-36**2-dz**2),dz);
      return {...b,...body,head:lean*.55,hand,elbow:mix(body.shoulder,hand,.5),bar:at(hand,0),span:88};
    });
  function hinge(t){
    const ankle=[14,8,0],knee=[14,8+sqrt(42**2-4**2),4];
    const a=.1+.6*t;
    return {ankle,knee,...trunk([10,knee[1]+sqrt(44**2-16)*cos(a),
      4-sqrt(44**2-16)*sin(a)],.045+1.06*t)};
  }
  model('Bent Over Row','Barbell','The torso holds its hinge. The elbows travel behind the ribs, bringing the bar toward the lower ribs before the arms extend.',
    [76,165,1,.52,.045],t=>{
      const b=hinge(1),hand=mix(shift(b.shoulder,10,-sqrt(3500),0),at(b.spine(29,17),28),t*t*(2-t));
      return {...b,...reach(b,hand,[.35,.7,-1]),bar:at(hand,0),radius:.66};
    });
  model('Good Morning','Barbell','The bar stays on the upper back. The hips travel backward with soft knees, then move forward to stand.',
    [78,191,.97,.5,.14],t=>{
      const b=hinge(t),bar=b.spine(54,-7),hand=at(bar,35);
      return {...b,...reach(b,hand,[0,-1,-.65]),bar,rearBar:true,span:85,radius:.77};
    });
  model('Pull Up','Bodyweight','With hands fixed on the overhead bar, the elbows draw down until the chin clears the bar. The body lowers to a long hang.',
    [87,196,.72,.84,.085],t=>{
      const f=t*t*(2-t),b=trunk([10,109+46*f,-3],-.08);
      const hand=[36,213,11],knee=shift(b.hip,0,-44,0),ankle=shift(knee,0,-39,-sqrt(243));
      const fore=[['rail',[-73,213,11],[73,213,11],4]];
      for(const s of [-1,1])fore.push(['pad',[s*28,213,11],[s*45,213,11],5]);
      return {...b,...reach(b,hand,[1,-1.25,-.35]),knee,ankle,head:-.14,shoe:.58,fore,regrip:true};
    });
  function pulley(x,y,z){
    const center=[x,y,z];
    return [['disc',center,7,'#131b27'],['disc',center,5.3,'#8092aa'],['disc',center,2.6,'#222c3f']];
  }
  function pulldown(t,reverse){
    const b=trunk([10,53,-12],-.18),knee=[10,50,-12+sqrt(44**2-9)],ankle=shift(knee,0,-42,0);
    const x=reverse?19:44, z=-4;
    const h=sqrt(60**2-(x-18)**2-(z-b.shoulder[2])**2);
    const hand=[x,b.shoulder[1]+h-(h-1)*t*t*(2-t),z];
    const back=[['rail',[0,3,-41],[0,3,77],8],['rail',[0,3,72],[0,195,72],8],
      ['rail',[0,191,72],[0,191,z]],['rail',[0,4,-10],[0,35,-10]],
      ['pad',[0,35,-28],[0,35,8],12],...pulley(0,188,z),
      ['line',[0,188,z],at(hand,0),2,'#e1e5ee']];
    const width=reverse?32:49,fore=[['rail',at(hand,-width),at(hand,width),3]];
    for(const s of [-1,1]){
      fore.push(['pad',at(hand,s*(x-7)),at(hand,s*(x+7)),5]);
      if(!reverse)fore.push(['rail',at(hand,s*width),shift(at(hand,s*width),s*11,-6,0),3]);
    }
    return {...b,...reach(b,hand,reverse?[.15,-1,.1]:[1,-2,-.25]),knee,ankle,back,fore,
      middle:[['rail',[-18,3,23],[-18,66,23]],['pad',[-20,65,17],[20,65,17],11]],
      regrip:true,palmUp:reverse};
  }
  const cableView=[85,192,.91,.78,.105];
  model('Lat Pulldown (Overhand)','Machine','A wide palms-away grip brings the bar in front of the head toward the upper chest. The elbows move down and out.',
    cableView,t=>pulldown(t,false));
  model('Lat Pulldown (Underhand)','Machine','The hands face the lifter on a shoulder-width grip. The elbows stay closer to the sides as the bar comes toward the chest.',
    cableView,t=>pulldown(t,true));
  function curl(t){
    const b=feet(), elbow=shift(b.shoulder,4,-sqrt(868),4);
    const a=.21+2.18*t;
    return {...b,elbow,hand:shift(elbow,0,-30*cos(a),30*sin(a)),palmUp:true};
  }
  model('Bicep Curl','Dumbbell','Both dumbbells curl toward the shoulders. The upper arms stay beside the torso while the forearms rotate around the elbows.',
    [77,191,1,.72,.12],t=>({...curl(t),bells:10}));
  model('Barbell Curl','Barbell','Both palms face up on one straight bar. The elbows stay beside the body as the bar arcs up and then lowers.',
    [74,191,1,.6,.13],t=>{
      const b=curl(t);
      return {...b,bar:at(b.hand,0),span:62,radius:.61};
    });
  model('Tricep Pushdown','Cable','A high cable pulls against the handle. The elbows stay tucked as the forearms straighten down toward the thighs and bend again.',
    [60,196,.94,.48,.09],t=>{
      const b=feet(),elbow=shift(b.shoulder,2,-sqrt(815),9);
      const a=1.92-1.62*t,hand=shift(elbow,0,-30*cos(a),30*sin(a));
      const back=[['rail',[0,3,41],[0,3,92],8],['rail',[0,4,83],[0,191,83],9],
        ['rail',[0,187,83],[0,187,57]],...pulley(0,183,57),['line',[0,183,57],at(hand,0),2,'#c8d3e2']];
      for(let j=0;j<5;j++){
        const h=10+6*j+23*t;
        back.push(['pad',[0,h,71],[0,h,94],4]);
      }
      back.push(['line',[0,183,57],[0,190,76],2,'#c8d3e2'],['line',[0,190,76],[0,34+23*t,76],2,'#c8d3e2']);
      return {...b,elbow,hand,back,fore:[['rail',at(hand,-27),at(hand,27),4]],regrip:true};
    });
  model('Skull Crusher','Barbell','Lying on a flat bench, the elbows bend to lower a short bar toward the hairline. The upper arms stay still as the elbows extend.',
    [87,172,.83,.48,.17,1],t=>{
      const b=bench(),elbow=shift(b.shoulder,0,sqrt(884),-4);
      const a=.14+1.50*t,hand=shift(elbow,0,30*cos(a),-30*sin(a));
      return {...b,elbow,hand,bar:at(hand,0),span:53,radius:.52};
    });
  function floorSeat(angle){
    const b=trunk([10,14,0],angle);
    const ankle=[10,8,62], knee=joint(b.hip,ankle,44,42,[0,1,0]);
    return {...b,knee,ankle,back:[['pad',[0,-4,-85],[0,-4,83],6]]};
  }
  model('Crunch','Bodyweight','The shoulder blades curl a short distance off the mat. The hands slide toward the knees while the feet and pelvis stay down.',
    [88,144,.93,.32,.14],t=>{
      const b=floorSeat(-PI/2+.33*t);
      const elbow=shift(b.shoulder,2,5,sqrt(871));
      return {...b,head:-1.48+.68*t,elbow,hand:shift(elbow,0,7-6*t,sqrt(900-(7-6*t)**2))};
    });
  // An isometric hold. Only the shirt moves gently with breathing.
  model('Plank','Bodyweight','The forearms and toes support a steady hold, with elbows under the shoulders. The small movement shows breathing.',
    [80,138,.86,.3,.14],t=>{
      const b=prone(35),elbow=shift(b.shoulder,0,-30,0);
      return {...b,elbow,hand:shift(elbow,0,0,30),breath:t};
    },{cycle:4800});
  model('Russian Twist','Bodyweight','Seated with feet grounded and torso reclined, the shoulders and joined hands turn to one side, through center, then to the other side.',
    [81,152,1.08,.87,.22],t=>{
      const b=floorSeat(-.65),a=.92*sin(2*PI*t);
      const turn=(x,h,z)=>at(b.spine(h,z*cos(a)-x*sin(a)),x*cos(a)+z*sin(a));
      function arms(s){
        const shoulder=turn(s*18,50,0), hand=turn(s*3,18,34);
        return {shoulder,hand,elbow:joint(shoulder,hand,30,30,[s,-1,0])};
      }
      return {...b,...arms(1),left:arms(-1),head:-.42+.21*sin(a),twist:true};
    },{continuous:true,still:.25});
  // Smooth repeating ankle path through contact, toe-off and recovery.
  function stride(t){
    const keys=[[8,22,0],[8,1,0],[12,-20,.24],[23,-42,.98],
      [47,-53,1.22],[60,-35,1.1],[54,-6,.58],[31,20,.06],[13,29,-.12]];
    const f=keys.length*t,i=Math.floor(f),u=f-i;
    const at=j=>keys[(i+j+keys.length)%keys.length];
    return at(0).map((v,k)=>{
      const p=at(-1)[k],q=at(1)[k],r=at(2)[k];
      return v+.5*u*(q-p+u*(2*p-5*v+4*q-r+u*(3*(v-q)+r-p)));
    });
  }
  model('Running','None','The arms swing opposite the legs. Each foot lands, pushes off, then lifts behind the body as the other leg comes forward.',
    [81,190,.98,.35,.09],t=>{
      const b=trunk([9,87-3*cos(4*PI*(t-.12)),0],.12);
      function step(s,phase){
        const [y,z,shoe]=stride(phase),ankle=[s*9,y,z];
        const knee=joint(signOf(b.hip,s),ankle,44,42,[0,0,1]);
        const a=-.23-.75*cos(2*PI*(phase+.02));
        const elbow=shift(signOf(b.shoulder,s),0,-30*cos(a),30*sin(a));
        const hand=shift(elbow,0,30*sin(a+.38),30*cos(a+.38));
        return {ankle,knee,shoe,elbow,hand};
      }
      return {...b,...step(1,t),left:step(-1,(t+.5)%1)};
    },{continuous:true,cycle:880,still:.36});
  return models;
})();
if(typeof module!=='undefined'&&module.exports)module.exports=trackerPoses;
