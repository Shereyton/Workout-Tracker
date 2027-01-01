const {cycle,depthAt,pose,elbowFor,mount}=require('../lift-demos');

test('repeated squat cycles start upright, descend, reach depth and rise to the same pose',()=>{
  expect(depthAt(0)).toBe(0);
  expect(depthAt(2100)).toBe(1);
  expect(depthAt(cycle-1)).toBe(0);
  for(let t=0;t<cycle;t+=20){
    expect(depthAt(t+cycle)).toBe(depthAt(t));
    if(t<2100)expect(depthAt(t+20)).toBeGreaterThanOrEqual(depthAt(t));
    else expect(depthAt(t+20)).toBeLessThanOrEqual(depthAt(t));
  }
});

test('bar stays above midfoot, heels planted, hips below knees at depth, bones constant',()=>{
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  let last=Infinity;
  for(let i=0;i<=100;i++){
    const {bar,ankle,knee,hip,spine}=pose(i/100);
    expect(ankle).toEqual([17,8,0]);
    expect(bar[2]).toBeCloseTo(5,8);
    expect(bar[1]).toBeLessThan(last);
    last=bar[1];
    expect(distance(ankle,knee)).toBeCloseTo(42,8);
    expect(distance(knee,hip)).toBeCloseTo(44,8);
    expect(knee[0]).toBeGreaterThanOrEqual(16);
    const shoulder=spine(49,1),hand=bar.slice();
    shoulder[0]=18;hand[0]=35;
    const elbow=elbowFor(shoulder,hand);
    expect(distance(shoulder,elbow)).toBeCloseTo(29,8);
    expect(distance(elbow,hand)).toBeCloseTo(27,8);
  }
  expect(pose(1).hip[1]).toBeLessThan(pose(1).knee[1]);
  expect(pose(1).hip[2]).toBeLessThan(pose(0).hip[2]);
});

test('one player, pause/resume, static preference, navigation, switching and no storage writes',async()=>{
  document.body.innerHTML='<div id="view-train"><div id="interface"><div id="exerciseStage"><h2 id="exerciseName">Squat</h2></div></div></div>';
  const pending=new Map();
  let id=0;
  const mq=new EventTarget();
  mq.matches=true;
  const fakeWindow={
    MutationObserver,matchMedia:()=>mq,
    requestAnimationFrame:fn=>{pending.set(++id,fn);return id},
    cancelAnimationFrame:n=>pending.delete(n)
  };
  const store=jest.spyOn(Storage.prototype,'setItem');
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),clearRect:jest.fn()},{get:(o,k)=>o[k]||(()=>{})});
  const originalPath=global.Path2D;
  global.Path2D=class {};
  jest.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue(ctx);
  jest.spyOn(document,'hidden','get').mockReturnValue(false);
  const button=()=>document.querySelector('.lift-toggle');
  const preference=value=>{mq.matches=value;mq.dispatchEvent(new Event('change'))};
  const tick=now=>{const frames=[...pending.values()];pending.clear();frames.forEach(fn=>fn(now))};
  const select=async name=>{document.querySelector('#exerciseName').textContent=name;await Promise.resolve()};
  try{
    mount(document,fakeWindow);
    expect(button().hidden).toBe(true);
    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
    expect(pending.size).toBe(0);
    preference(false);
    expect(pending.size).toBe(1);
    tick(1);tick(20);
    button().click();
    expect(button().textContent).toBe('Play');
    expect(pending.size).toBe(0);
    preference(true);preference(false);
    expect(pending.size).toBe(0);
    button().click();
    expect(pending.size).toBe(1);
    document.querySelector('#view-train').hidden=true;
    await Promise.resolve();
    expect(pending.size).toBe(0);
    document.querySelector('#view-train').hidden=false;
    await Promise.resolve();
    expect(pending.size).toBe(1);
    for(const name of ['Goblet Squat','Box Squat','Romanian Deadlift','Sumo Deadlift','Custom Squat','']){
      await select(name);
      expect(document.querySelector('.lift-demo')).toBeNull();
      expect(button()).toBeNull();
      expect(!!document.querySelector('.lift-missing')).toBe(!!name);
      expect(pending.size).toBe(0);
      await select('Squat');await select('Squat');
      expect(document.querySelectorAll('.lift-demo')).toHaveLength(1);
      expect(pending.size).toBe(1);
    }
    expect(store).not.toHaveBeenCalled();
  }finally{
    await select('');
    global.Path2D=originalPath;
    jest.restoreAllMocks();
  }
});
