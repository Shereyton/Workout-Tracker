const {raiseCycle,raiseAt,raisePose,pressPose}=require('../lift-demos');
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);

test('the built-in lateral raise uses dumbbells and is distinct from the press',()=>{
  expect(require('../data/exercises.json')).toContainEqual({
    name:'Lateral Raise',category:'Shoulders',equipment:'Dumbbell'
  });
  const start=raisePose(0), peak=raisePose(1), overhead=pressPose(1);
  expect(start.hand[1]).toBeLessThan(start.hip[1]);
  expect(start.hand[0]).toBeGreaterThan(28);
  expect(start.hand[0]).toBeLessThan(34);
  expect(peak.elbow[1]).toBeCloseTo(peak.shoulder[1],8);
  expect(peak.hand[1]).toBeGreaterThan(peak.elbow[1]-5);
  expect(peak.hand[0]).toBeGreaterThan(peak.shoulder[0]+54);
  expect(peak.hand[0]).toBeGreaterThan(overhead.hand[0]+45);
  expect(peak.hand[1]).toBeLessThan(overhead.hand[1]-55);
});

test('each four-second loop holds briefly at both ends and lowers more slowly',()=>{
  expect(raiseCycle).toBe(4000);
  for(const ms of [0,240,3800,3999])expect(raiseAt(ms)).toBe(0);
  for(const ms of [1680,1840,2000])expect(raiseAt(ms)).toBe(1);
  expect(raiseAt(2720)).toBeGreaterThan(raiseAt(960));
  for(let ms=0;ms<raiseCycle;ms+=20){
    const t=raiseAt(ms);
    expect(raiseAt(ms+raiseCycle)).toBe(t);
    if(ms<1840)expect(raiseAt(ms+20)).toBeGreaterThanOrEqual(t);
    else expect(raiseAt(ms+20)).toBeLessThanOrEqual(t);
  }
});

test('feet, hips and shoulders stay fixed while elbows lead a smooth outward arc',()=>{
  const base=raisePose(0);
  let previous=null;
  for(let i=0;i<=100;i++){
    const p=raisePose(i/100);
    for(const key of ['ankle','knee','hip','shoulder'])expect(p[key]).toEqual(base[key]);
    expect(p.spine(64)).toEqual(base.spine(64));
    expect(p.elbow[1]).toBeLessThanOrEqual(p.shoulder[1]);
    expect(p.hand[1]).toBeLessThan(p.elbow[1]);
    expect(p.hand[0]).toBeGreaterThan(p.elbow[0]);
    if(previous){
      expect(p.hand[1]).toBeGreaterThan(previous.hand[1]);
      expect(p.hand[0]).toBeGreaterThan(previous.hand[0]);
    }
    previous=p;
  }
});

test('arm lengths, slight elbow bend and perpendicular dumbbell grip are preserved',()=>{
  for(let i=0;i<=100;i++){
    const {hand,handle,elbow,shoulder}=raisePose(i/100);
    const upper=delta(elbow,shoulder), forearm=delta(hand,elbow);
    expect(Math.hypot(...upper)).toBeCloseTo(30,8);
    expect(Math.hypot(...forearm)).toBeCloseTo(30,8);
    expect(Math.acos(dot(upper,forearm)/900)).toBeCloseTo(.24,8);
    expect(Math.hypot(...handle)).toBeCloseTo(1,8);
    expect(dot(forearm,handle)).toBeCloseTo(0,8);
    expect(handle[2]).toBeGreaterThan(.85);
    expect(handle[1]).toBeGreaterThan(0);
    expect(.94*(hand[0]+14*Math.abs(handle[0])+8)).toBeLessThan(88);
  }
});
