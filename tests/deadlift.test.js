const {deadliftPose, pullAt, pullCycle, pose: squat} = require('../lift-demos');

const length = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
test('deadlift pauses on the floor, pulls, stands, then returns to a dead stop',()=>{
  expect(pullAt(0)).toBe(0);
  expect(pullAt(360)).toBe(0);
  expect(pullAt(1920)).toBe(1);
  expect(pullAt(2400)).toBe(1);
  expect(pullAt(4220)).toBe(0);
  for(let t=0;t<pullCycle;t+=20) {
    expect(pullAt(t+pullCycle)).toBe(pullAt(t));
    if(t<2200)expect(pullAt(t+20)).toBeGreaterThanOrEqual(pullAt(t));
    else expect(pullAt(t+20)).toBeLessThanOrEqual(pullAt(t));
  }
});

test('floor setup has high hips and more forward torso inclination than a squat',()=>{
  const start=deadliftPose(0), bottom=squat(1);
  expect(start.bar[1]).toBeCloseTo(22.3,6);
  expect(start.hip[1]-start.knee[1]).toBeGreaterThan(12);
  expect(start.shoulder[1]).toBeGreaterThan(start.hip[1]);
  expect(start.shoulder[2]).toBeGreaterThan(start.bar[2]);
  expect(start.lean).toBeGreaterThan(bottom.lean+.3);
  expect(start.knee[2]).toBeLessThan(bottom.knee[2]);
  expect(bottom.bar[1]).toBeGreaterThan(bottom.hip[1]);
  expect(bottom.hip[1]).toBeLessThan(bottom.knee[1]);
});

test('rigid legs and torso, straight arms, even grip and vertical bar at all 101 samples',()=>{
  const start=deadliftPose(0);
  let previousY=0;
  for(let i=0;i<=100;i++){
    const {bar,ankle,knee,hip,spine,shoulder,elbow,hand}=deadliftPose(i/100);
    expect(ankle).toEqual(start.ankle);
    expect(length(knee,ankle)).toBeCloseTo(42,8);
    expect(length(hip,knee)).toBeCloseTo(44,8);
    expect(length(spine(0),spine(49))).toBeCloseTo(49,8);
    expect(spine(49)[1]).toBeCloseTo(shoulder[1],8);
    expect(spine(49)[2]).toBeCloseTo(shoulder[2],8);
    expect(length(shoulder,elbow)).toBeCloseTo(30,8);
    expect(length(elbow,hand)).toBeCloseTo(33,8);
    expect(length(shoulder,hand)).toBeCloseTo(63,8);
    expect(hand[0]).toBeGreaterThan(knee[0]);
    expect(hand.slice(1)).toEqual(bar.slice(1));
    expect(bar[1]).toBeGreaterThan(previousY);
    previousY=bar[1];
    expect(bar[2]).toBe(start.bar[2]);
    expect(bar[1]).toBeLessThan(hip[1]);
    if(Math.abs(bar[1]-knee[1])<5)expect(bar[2]-knee[2]).toBeGreaterThan(8);
  }
});

test('upright finish without leaning back, then hips go back before knees bend',()=>{
  const top=deadliftPose(1), hinge=deadliftPose(.65);
  expect(top.lean).toBeGreaterThanOrEqual(0);
  expect(top.lean).toBeLessThan(.08);
  expect(top.hip[1]).toBeGreaterThan(93);
  expect(top.bar[1]).toBeGreaterThan(top.knee[1]);
  expect(top.hip[2]-hinge.hip[2]).toBeGreaterThan(15);
  expect(hinge.knee[2]).toBeCloseTo(top.knee[2],6);
  expect(hinge.bar[1]).toBeGreaterThan(hinge.knee[1]);
  expect(deadliftPose(0).knee[2]).toBeGreaterThan(hinge.knee[2]);
});
