const {benchCycle,benchAt,benchPose}=require('../lift-demos');
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));

test('flat and incline bench press have distinct entries in the picker',()=>{
  const exercises=require('../data/exercises.json');
  for(const name of ['Bench Press','Incline Bench Press']){
    expect(exercises).toContainEqual({name,category:'Chest',equipment:'Barbell'});
  }
});

test('bar starts above the shoulders, pauses on the chest and returns smoothly',()=>{
  expect(benchCycle).toBe(4200);
  expect(benchAt(0)).toBe(0);
  expect(benchAt(320)).toBe(0);
  expect(benchAt(2120)).toBe(1);
  expect(benchAt(2400)).toBe(1);
  expect(benchAt(3880)).toBe(0);
  for(let ms=0;ms<benchCycle;ms+=20){
    const depth=benchAt(ms);
    expect(benchAt(ms+benchCycle)).toBe(depth);
    if(ms<2240)expect(benchAt(ms+20)).toBeGreaterThanOrEqual(depth);
    else expect(benchAt(ms+20)).toBeLessThanOrEqual(depth);
  }
});

test('elbows extend at the top, wrists stack above the elbows at the bottom',()=>{
  const top=benchPose(0),touch=benchPose(1);
  expect(top.bar[2]).toEqual(top.shoulder[2]);
  expect(length(top.shoulder,top.hand)).toBeCloseTo(61,8);
  expect(touch.elbow[1]).toBeLessThan(touch.shoulder[1]);
  expect(touch.hand[0]).toBeCloseTo(touch.elbow[0],8);
  expect(touch.hand[2]).toBeCloseTo(touch.elbow[2],8);
  expect(touch.bar[1]).toBeCloseTo(70,8);
  expect(touch.bar[2]).toBeGreaterThan(12);
  expect(touch.bar[2]).toBeLessThan(22);
});

test('101 samples preserve grip, limb lengths, head, hips, shoulders and planted feet',()=>{
  const fixed=benchPose(0);
  let previous=[0,Infinity,-1];
  for(let i=0;i<=100;i++){
    const {spine,ankle,knee,hip,shoulder,elbow,hand,bar}=benchPose(i/100);
    expect(spine(72)).toEqual(fixed.spine(72));
    expect(ankle).toEqual(fixed.ankle);
    expect(ankle[1]).toBe(8);
    expect(knee).toEqual(fixed.knee);
    expect(hip).toEqual(fixed.hip);
    expect(shoulder).toEqual(fixed.shoulder);
    expect(length(ankle,knee)).toBeCloseTo(42,8);
    expect(length(knee,hip)).toBeCloseTo(44,8);
    expect(length(shoulder,elbow)).toBeCloseTo(31,8);
    expect(length(elbow,hand)).toBeCloseTo(30,8);
    expect(hand[0]).toBe(fixed.hand[0]);
    expect(hand.slice(1)).toEqual(bar.slice(1));
    expect(bar[1]).toBeLessThan(previous[1]);
    expect(bar[2]).toBeGreaterThan(previous[2]);
    expect(bar[1]).toBeGreaterThanOrEqual(70);
    previous=bar;
  }
});
