const models=require('../exercise-poses');
const list=require('../data/exercises.json');
const previous=['Squat','Deadlift','Bench Press','Shoulder Press','Lateral Raise'];
const additions=list.filter(x=>!previous.includes(x.name)&&!['Cycling','Jump Rope'].includes(x.name));
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('new demonstrations use exact picker names and equipment',()=>{
  expect([...models.keys()]).toEqual(additions.map(x=>x.name));
  expect(models.has('Incline Dumbbell Press')).toBe(false);
  expect(models.has('Custom Squat')).toBe(false);
});

test.each(additions)('$name repeats with stable limb lengths and a valid still pose',({name,equipment})=>{
  const m=models.get(name);
  expect(m.equipment).toBe(equipment);
  expect(m.staticDescription).toContain(name);
  expect(m.still).toBeGreaterThanOrEqual(0);
  expect(m.still).toBeLessThanOrEqual(1);
  const ref=m.solve(0);
  for(let i=0;i<=100;i++){
    const ms=m.cycle*i/100;
    expect(m.sample(ms)).toBeCloseTo(m.sample(ms+m.cycle),9);
    const p=m.solve(m.sample(ms));
    for(const side of [p,{...p,...p.left}]){
      const hip=side===p?p.hip:[-p.hip[0],p.hip[1],p.hip[2]];
      const shoulder=side===p||!p.left?p.shoulder:p.left.shoulder||[-p.shoulder[0],p.shoulder[1],p.shoulder[2]];
      expect(length(side.knee,p.left&&side!==p&&p.left.knee?hip:p.hip)).toBeCloseTo(44,6);
      expect(length(side.knee,side.ankle)).toBeCloseTo(42,6);
      expect(length(shoulder,side.elbow)).toBeCloseTo(length(ref.shoulder,ref.elbow),6);
      expect(length(side.elbow,side.hand)).toBeCloseTo(length(ref.elbow,ref.hand),6);
    }
    if(p.bar)expect(p.hand.slice(1)).toEqual(p.bar.slice(1));
  }
});

test('different variants keep their distinguishing equipment and movement',()=>{
  const pose=(key,t)=>models.get(key).solve(t);
  const high=pose('Incline Bench Press',0);
  expect(high.shoulder[1]-high.hip[1]).toBeCloseTo(25);
  expect(high.bar[1]).toBeGreaterThan(pose('Incline Bench Press',1).bar[1]);
  expect(pose('Front Squat',1).bar[1]).toBeLessThan(pose('Overhead Squat',1).bar[1]);
  expect(pose('Lat Pulldown (Underhand)',1).palmUp).toBe(true);
  expect(pose('Lat Pulldown (Overhand)',1).hand[0]).toBeGreaterThan(pose('Lat Pulldown (Underhand)',1).hand[0]);
  expect(pose('Bicep Curl',0).bells).toBeTruthy();
  expect(pose('Barbell Curl',0).bar).toBeTruthy();
  expect(pose('Push Up',0).hand).toEqual(pose('Push Up',1).hand);
  expect(pose('Plank',0).shoulder).toEqual(pose('Plank',1).shoulder);
  expect(pose('Running',0).ankle).toEqual(pose('Running',.5).left.ankle.map((v,i)=>i===0?-v:v));
});
