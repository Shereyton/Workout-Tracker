const {pressCycle,pressAt,pressPose}=require('../lift-demos');
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('shoulder press is listed with dumbbells in the exercise picker',()=>{
  expect(require('../data/exercises.json')).toContainEqual({
    name:'Shoulder Press',category:'Shoulders',equipment:'Dumbbell'
  });
});

test('each four-second rep pauses at both ends and lowers more slowly',()=>{
  expect(pressCycle).toBe(4000);
  expect(pressAt(0)).toBe(0);
  expect(pressAt(280)).toBe(0);
  expect(pressAt(1720)).toBe(1);
  expect(pressAt(2080)).toBe(1);
  expect(pressAt(3840)).toBe(0);
  expect(pressAt(2080+720)).toBeGreaterThan(pressAt(280+720));
  for(let ms=0;ms<pressCycle;ms+=20){
    const position=pressAt(ms);
    expect(pressAt(ms+pressCycle)).toBe(position);
    if(ms<1900)expect(pressAt(ms+20)).toBeGreaterThanOrEqual(position);
    else expect(pressAt(ms+20)).toBeLessThanOrEqual(position);
  }
});

test('wrists start over elbows beside the face and finish above the shoulders',()=>{
  const start=pressPose(0),top=pressPose(1);
  expect(start.elbow[1]).toBeLessThan(start.shoulder[1]);
  expect(start.elbow[2]).toBeGreaterThan(start.shoulder[2]);
  expect(start.hand[0]).toBeCloseTo(start.elbow[0],8);
  expect(start.hand[1]-start.shoulder[1]).toBeLessThan(18);
  expect(start.hand[1]).toBeGreaterThan(start.shoulder[1]);
  expect(top.hand[1]).toBeGreaterThan(top.spine(85)[1]+20);
  expect(Math.abs(top.hand[0]-top.shoulder[0])).toBeLessThan(3);
  expect(distance(top.hand,top.shoulder)).toBeCloseTo(60,8);
});

test('101 positions keep feet, legs and torso still, extending rigid arms without weight collisions',()=>{
  const start=pressPose(0);
  let height=0,extension=0;
  for(let i=0;i<=100;i++){
    const {ankle,knee,hip,spine,hand,shoulder,elbow}=pressPose(i/100);
    expect(ankle).toEqual(start.ankle);
    expect(knee).toEqual(start.knee);
    expect(hip).toEqual(start.hip);
    expect(spine(60)).toEqual(start.spine(60));
    expect(distance(shoulder,elbow)).toBeCloseTo(30,8);
    expect(distance(elbow,hand)).toBeCloseTo(30,8);
    expect(distance(shoulder,hand)).toBeGreaterThan(extension);
    extension=distance(shoulder,hand);
    expect(hand[1]-elbow[1]).toBeGreaterThan(29);
    expect(hand[1]).toBeGreaterThan(height);
    height=hand[1];
    // Each mirrored weight occupies less than 17 units on either side of the hand.
    expect(hand[0]).toBeGreaterThan(19);
    if(height<spine(95)[1])expect(hand[0]-17).toBeGreaterThan(13);
  }
});
