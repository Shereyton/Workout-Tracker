// Shared strength demonstration rig. X spans the shoulders, Y is up,
// Z points forward. Dimensions are in model units, approximately centimetres.
(function () {
  'use strict';
  const cycle = 3800;
  const smooth = x => (1 - Math.cos(Math.PI * x)) / 2;
  function depthAt(ms) {
    const t = ms % cycle;
    if (t < 300) return 0;
    if (t < 2050) return smooth((t - 300) / 1750);
    if (t < 2250) return 1;
    if (t < 3650) return 1 - smooth((t - 2250) / 1400);
    return 0;
  }

  // Flexion drives the skeleton instead of interpolating a hip position.
  // Account for stance width so that both bones retain their full 3D length.
  function pose(t) {
    const ankle = [17, 8, 0];
    const kneeX = 16 + 4 * t;
    const shin = Math.sqrt(42 ** 2 - (kneeX - 17) ** 2);
    const thigh = Math.sqrt(44 ** 2 - (kneeX - 10) ** 2);
    const s = .46 * t * (1.6 - .6 * t);
    const f = .045 + 1.64 * t;
    const knee = [kneeX, 8 + shin * Math.cos(s), shin * Math.sin(s)];
    const hip = [10, knee[1] + thigh * Math.cos(f), knee[2] - thigh * Math.sin(f)];
    // Solve the trunk angle for a bar on the upper back above midfoot.
    const lean = Math.asin((5 - hip[2]) / Math.hypot(54, 6)) + Math.atan2(6, 54);
    const spine = (y, z = 0) => [0, hip[1] + y*Math.cos(lean) - z*Math.sin(lean),
      hip[2] + y*Math.sin(lean) + z*Math.cos(lean)];
    return {ankle, knee, hip, lean, spine, bar:spine(54,-6)};
  }

  // Solve the arm triangle with a fixed grip. Pick the point on the
  // elbow circle nearest the down-and-back direction in world space.
  function elbowFor(shoulder, hand) {
    const delta=hand.map((x,i)=>x-shoulder[i]);
    const distance=Math.hypot(...delta);
    const axis=delta.map(v=>v/distance);
    const along=(29**2 - 27**2 + distance**2)/(2*distance);
    const down=[0,-1,-.53];
    const dot=down.reduce((sum,x,i)=>sum+x*axis[i],0);
    const normal=down.map((x,i)=>x-axis[i]*dot);
    const scale=Math.sqrt(29**2-along**2)/Math.hypot(...normal);
    return shoulder.map((x,i)=>x+axis[i]*along+normal[i]*scale);
  }

  // This lift starts at rest with the plates on the floor. Travel is a
  // fraction of bar height, not a squat depth or an interpolated spine angle.
  const pullCycle = 4400, gripWidth = 22, plateCenter = 22.3;
  function pullAt(ms) {
    const t = ms % pullCycle;
    if(t < 400) return 0;
    if(t < 1920) return smooth((t-400)/1520);
    if(t < 2400) return 1;
    if(t < 4200) return 1-smooth((t-2400)/1800);
    return 0;
  }

  function deadliftPose(travel) {
    const ankle=[12,8,0], barZ=11.2;
    const arm=63, trunk=49, thigh=Math.sqrt(44**2-2**2);
    // Keep a small knee angle at lockout and the shoulders over the hips.
    const shoulderTop=1;
    const reach=dz=>Math.sqrt(arm**2-(gripWidth-18)**2-dz**2);
    const top=8+42+thigh+trunk-.06-reach(shoulderTop-barZ);
    // Slow the final few centimetres to ease the joint angles into lockout.
    const height=travel + travel**3*(1-travel);
    const y=plateCenter+(top-plateCenter)*height;
    const bar=[0,y,barZ];
    // The shins are close to vertical by the time the bar reaches the
    // kneecaps. Reversing this path folds the hips first on the return.
    const shin=.222*Math.pow(Math.max(0,(55-y)/(55-plateCenter)),1.25);
    const knee=[12,8+42*Math.cos(shin),42*Math.sin(shin)];
    const above=Math.max(0,(y-50)/(top-50));
    const shoulderZ=12.5+(shoulderTop-12.5)*above**2;
    const shoulder=[18,y+reach(shoulderZ-barZ),shoulderZ];
    // Intersection of the thigh and trunk arcs, choosing the rearward
    // solution. Both links are rigid, even as the knees clear the bar.
    const dy=shoulder[1]-knee[1], dz=shoulder[2]-knee[2];
    const d=Math.hypot(dy,dz);
    const along=(d*d+thigh*thigh-trunk*trunk)/(2*d);
    const back=Math.sqrt(thigh*thigh-along*along);
    const hip=[10,knee[1]+(along*dy+back*dz)/d,knee[2]+(along*dz-back*dy)/d];
    const lean=Math.atan2(shoulderZ-hip[2],shoulder[1]-hip[1]);
    const spine=(height,z=0)=>[0,hip[1]+height*Math.cos(lean)-z*Math.sin(lean),
      hip[2]+height*Math.sin(lean)+z*Math.cos(lean)];
    const hand=[gripWidth,y,barZ];
    const elbow=shoulder.map((x,i)=>x+(hand[i]-x)*30/arm);
    return {ankle,knee,hip,lean,spine,bar,shoulder,elbow,hand};
  }

  const pressCycle = 4000;
  function pressAt(ms) {
    const t=ms%pressCycle;
    if(t<280) return 0;
    if(t<1720) return smooth((t-280)/1440);
    if(t<2080) return 1;
    if(t<3840) return 1-smooth((t-2080)/1760);
    return 0;
  }

  function standingBase(){
    const ankle=[17,8,0], knee=[15,8+Math.sqrt(42**2-8),2];
    const hip=[10,knee[1]+Math.sqrt(44**2-29),0];
    const spine=(y,z=0)=>[0,hip[1]+y,z];
    return {ankle,knee,hip,spine};
  }

  // Standing dumbbell press. Both arms follow the same forward-angled
  // plane. The shoulders rise slightly as the elbows extend overhead.
  function pressPose(t) {
    const {ankle,knee,hip,spine}=standingBase();
    const shoulder=[18-t,hip[1]+49+3*t,1];
    const angle=-.43+1.955*t;
    const reach=(p,len,a)=>[p[0]+len*Math.cos(a)*Math.cos(.4),
      p[1]+len*Math.sin(a),p[2]+len*Math.cos(a)*Math.sin(.4)];
    const elbow=reach(shoulder,30,angle);
    const hand=reach(elbow,30,Math.PI/2+.165*Math.sin(Math.PI*t)+(1.525-Math.PI/2)*t);
    return {ankle,knee,hip,spine,shoulder,elbow,hand};
  }

  const raiseCycle=4000;
  function raiseAt(ms) {
    const t=ms%raiseCycle;
    if(t<240)return 0;
    if(t<1680)return smooth((t-240)/1440);
    if(t<2000)return 1;
    if(t<3800)return 1-smooth((t-2000)/1800);
    return 0;
  }

  // Raise both arms just forward of the frontal plane. A small, fixed
  // elbow bend brings the hand forward and slightly below the elbow.
  function raisePose(t){
    const base=standingBase();
    const shoulder=[18,base.hip[1]+49,1];
    const angle=.31+(Math.PI/2-.31)*t;
    const s=Math.sin(angle), c=Math.cos(angle);
    const across=Math.cos(.23), forward=Math.sin(.23);
    const upper=[across*s,-c,forward*s];
    const tangent=[across*c,s,forward*c];
    const normal=[-forward,0,across];
    const forearm=upper.map((v,i)=>v*Math.cos(.24)+Math.sin(.24)*
      (normal[i]*Math.cos(.52)-tangent[i]*Math.sin(.52)));
    const elbow=shoulder.map((v,i)=>v+30*upper[i]);
    const hand=elbow.map((v,i)=>v+30*forearm[i]);

    // Neutral grip. Keep the handle perpendicular to the forearm and
    // tip its front end up slightly near the top of the arc.
    const tip=.09*smooth(Math.max(0,(t-.65)/.35));
    const dot=forearm[2]+tip*forearm[1];
    const axis=[0,tip,1].map((v,i)=>v-dot*forearm[i]);
    const size=Math.hypot(...axis);
    return {...base,shoulder,elbow,hand,handle:axis.map(v=>v/size)};
  }

  const benchCycle=4200, benchGrip=38.5;
  function benchAt(ms) {
    const t=ms%benchCycle;
    if(t<320)return 0;
    if(t<2120)return smooth((t-320)/1800);
    if(t<2400)return 1;
    if(t<3880)return 1-smooth((t-2400)/1480);
    return 0;
  }

  // Flat bench coordinates: Z runs from head to feet, Y is height
  // above the floor and X spans the bar. The pad surface is at 42.
  function benchPose(depth){
    const hip=[10,54,50], knee=[24,50,50+Math.sqrt(44**2-14**2-4**2)];
    const ankle=[24,8,knee[2]];
    const spine=(length,rise=0)=>[0,54+rise,50-length];
    const shoulder=[18,54,0];
    const upper=31, lower=30, width=benchGrip-shoulder[0];
    const top=Math.sqrt((upper+lower)**2-width**2);
    // At chest contact, the elbows sit directly below the wrists.
    const bottom=16, offset=Math.sqrt(upper**2-width**2-(lower-bottom)**2);
    const f=depth*(1-(1-depth)**5);
    const rise=top-(top-bottom)*f;
    const bar=[0,shoulder[1]+rise,offset*f];
    const hand=[benchGrip,bar[1],bar[2]];
    // Intersect the two arm-length spheres and resolve the elbow
    // toward the feet and away from the ribs as the bar descends.
    const length=Math.hypot(width,rise,bar[2]);
    const axis=[width/length,rise/length,bar[2]/length];
    const along=(upper**2-lower**2+length**2)/(2*length);
    const direction=[width,0,offset*(.4+.6*f)];
    const dot=axis[0]*width+axis[2]*direction[2];
    const normal=direction.map((v,i)=>v-dot*axis[i]);
    const radius=depth===0?0:Math.sqrt(Math.max(0,upper**2-along**2));
    const scale=radius/Math.hypot(...normal);
    const elbow=shoulder.map((v,i)=>v+along*axis[i]+scale*normal[i]);
    return {hip,knee,ankle,spine,shoulder,elbow,hand,bar};
  }

  // Slightly elevated, looking along the bench from beside the head.
  const benchView=([x,y,z])=>[.6*x+.8*z,.245*(.8*x-.6*z)-Math.sqrt(1-.245**2)*y];

  const lifts = new Map([
    ['Squat', {
      cycle, sample:depthAt, solve:pose, still:1, grip:35,
      label:'squat', description:'Barbell back squat. Hips and knees bend together, then extend to stand.',
      staticDescription:'Barbell back squat at the bottom, feet flat and bar above midfoot.'
    }],
    ['Shoulder Press', {
      cycle:pressCycle, sample:pressAt, solve:pressPose, still:0,
      label:'shoulder press', description:'Standing shoulder press. Both dumbbells rise from beside the shoulders to overhead and lower together. The legs stay still.',
      staticDescription:'Standing dumbbell shoulder press setup. Wrists above bent elbows, dumbbells beside the shoulders. Press overhead and return to this position.'
    }],
    ['Lateral Raise', {
      cycle:raiseCycle, sample:raiseAt, solve:raisePose, still:1,
      label:'lateral raise',
      description:'Standing dumbbell lateral raise. Both arms sweep out from the thighs to shoulder height with a slight elbow bend, then slowly lower.',
      staticDescription:'Dumbbell lateral raise at shoulder height. Arms out to the sides, elbows slightly bent, wrists just below the elbows, torso upright.'
    }],
    ['Bench Press', {
      cycle:benchCycle, sample:benchAt, solve:benchPose, still:1, grip:benchGrip,
      label:'bench press', description:'Flat barbell bench press. The bar lowers from above the shoulders to the chest and rises back up. Feet stay on the floor.',
      staticDescription:'Flat bench press at chest level. Elbows bent beneath the wrists, head and hips on the bench, both feet on the floor.'
    }],
    ['Deadlift', {
      cycle:pullCycle, sample:pullAt, solve:deadliftPose, still:0, grip:gripWidth,
      label:'deadlift', description:'Conventional deadlift. The bar rises close to the legs from the floor to standing, then returns with a hip hinge.',
      staticDescription:'Conventional deadlift setup. Hips above the knees, back flat and arms straight down to the bar on the floor.'
    }]
  ]);

  const additions=typeof module!=='undefined' && module.exports
    ? require('./exercise-poses') : (typeof trackerPoses==='undefined' ? [] : trackerPoses);
  for(const [name,lift] of additions)lifts.set(name,lift);

  const yaw = .945, co = Math.cos(yaw), si = Math.sin(yaw);
  const barbellView = ([x,y,z]) => [84 + x*co + z*si, 189 - y + .128*(z*co - x*si)];
  const side = (point, sign) => [sign*point[0], point[1], point[2]];
  const skin = ['#713f31','#ad6246','#e19468','#f5b686'];
  const cloth = ['#68707d','#b5bec7','#e3e7ed','#fff'];
  const navy = ['#101623','#202c40','#354862','#50627b'];
  

  function draw(c, lift, t) {
    const body=lift.solve(t);
    const {ankle,knee,hip,spine,bar}=body;
    const pulling=lift.solve===deadliftPose;
    const raising=lift.solve===raisePose;
    const frontView=raising || lift.solve===pressPose;
    const benching=lift.solve===benchPose;
    const [,,,across,tilt=.12,near=-1]=lift.view||[];
    const depth=Math.sqrt(1-across*across);
    const project=lift.view ? ([x,y,z])=>[x*across+z*depth,
      -y*Math.sqrt(1-tilt*tilt)+near*tilt*(depth*x-across*z)] : benching ? benchView : frontView ? ([x,y,z])=>[x,-y+.06*z] : barbellView;
    const gradient = (x,y,u,v,colors) => {
      const g = c.createLinearGradient(x,y,u,v);
      colors.forEach((col,i) => g.addColorStop(i/(colors.length-1),col));
      return g;
    };
    const fill = (path, color) => { c.fillStyle=color; c.fill(new Path2D(path)); };
    const line = (path, color, width=1) => {
      c.strokeStyle=color; c.lineWidth=width; c.stroke(new Path2D(path));
    };
    function oval(x,y,rx,ry,color) {
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    // Draw profiled limbs between projected joints. The outline follows the
    // moving endpoints while retaining thickness through foreshortening.
    function limb(a,b,r,colors,paint) {
      const [x,y]=project(a), [u,v]=project(b);
      c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x)-Math.PI/2);
      c.scale(1,Math.hypot(u-x,v-y)/40);
      paint(gradient(-r,0,r,0,colors));c.restore();
    }
    const limbPoint=(key,sign)=>sign<0&&body.left?.[key] || side(body[key],sign);
    function leg(sign) {
      const h=side(hip,sign), k=limbPoint('knee',sign), a=limbPoint('ankle',sign);
      limb(k,a,7,skin,g=>{
        fill('M-6 -1 Q-5 3 -7 11 C-8 20 -4 24 -3 40 L3 40 Q3 28 6 12 L6 0 Q0 -7 -6 -1',g);
        fill('M-6 9 Q-4 21 -1 23 L-3 15Z','#6d382e59');
        fill('M-4.5 28 L4 28 L4 42 L-4 42Z',gradient(-4,0,4,0,cloth));
        line('M-4 30 H4 M-4 32 H4','#313847',1.1);
      });
      const [x,y]=project(a);
      c.save();c.translate(x,y);
      if(lift.view)c.rotate((sign<0?body.left?.shoe:null)??body.shoe??0);
      c.scale(frontView||body.front?sign*.68:(sign<0?1:.77),1);
      fill('M-7 6 L-6 -3 L-3 -2 Q1 0 5 -4 Q9 1 17 2 Q22 2 21 6 L17 7Z','#151922');
      fill('M-7 5 Q7 7 21 4 L21 7 Q15 9 -7 8Z','#eef2f6');
      fill('M-6 0 L-1 3 L8 1 L2 5 L-5 4Z','#939eb2');
      line('M4 -1 L7 -2 M6 1 L9 0 M8 2 L11 1','#e5ebf4',.9);
      c.restore();
      limb(h,k,11,skin,g=>{
        fill('M-9 8 Q-12 18 -8 29 L-6 40 Q0 46 6 40 L7 34 Q12 27 10 10Z',g);
        fill('M-7 19 Q-2 34 4 34 Q-5 35 -6 31Z','#77393268');
        fill('M-11 -3 Q-15 5 -11 21 L-12 24 Q0 27 11 23 L12 10 Q14 -5 5 -9 Q-7 -12 -11 -3',gradient(-11,0,12,0,navy));
        line('M-11 22 Q0 25 11 21','#74869a',1);
        line('M-5 2 Q-8 10 -7 22','#647893',1.3);
      });
      oval(...project(k),5.8,5.6,gradient(project(k)[0]-6,0,project(k)[0]+6,0,skin));
    }
    // Head-on view for the two independent dumbbells. Keep the torso,
    // shoes and gaze fixed throughout both standing lifts.
    function frontTorso(){
      c.save();c.translate(...project(spine(0)));
      fill('M-19 1 L-16 -15 L16 -15 L19 1 L0 9Z',gradient(-18,0,18,0,navy));
      fill('M-15 -8 L-21 -43 Q-23 -54 -7 -56 L7 -56 Q23 -54 21 -43 L15 -8 Q0 -5 -15 -8',gradient(-21,0,21,0,cloth));
      fill('M-19 -42 Q-10 -19 12 -14 L-14 -11Z','#53627641');
      line('M-11 -25 L-3 -22 M-11 -21 L4 -17 M6 -37 L15 -39','#67748288',1);
      fill('M-16 -13 Q0 -10 16 -13 L16 -6 Q0 -3 -16 -6Z','#151d2c');
      fill('M-3 -11 H4 V-7 H-3Z','#8999ab');
      fill('M-6 -65 L-7 -55 Q0 -48 7 -55 L6 -65Z',gradient(-6,0,6,0,skin));
      line('M-8 -55 Q0 -47 8 -55','#7a8594',1.5);
      c.translate(0,-60);
      oval(-10,-10,2.3,3.6,'#b97050');oval(10,-10,2.3,3.6,'#d48a62');
      fill('M-10 -16 Q-10 -23 0 -23 Q11 -23 10 -14 L9 -5 Q8 1 2 2 H-2 Q-9 0 -10 -9Z',gradient(-10,0,10,0,skin));
      fill('M-10 -9 Q-14 -22 -8 -23 Q-5 -28 5 -25 Q14 -25 10 -10 L8 -17 Q4 -16 -7 -18Z','#151922');
      fill('M-10 -20 Q-5 -26 6 -23 L-2 -22Z','#4c5562');
      fill('M-10 -12 L-6 -6 L0 -4 L6 -6 L10 -12 L9 -4 Q7 3 0 3 Q-7 3 -9 -4Z','#482c28');
      line('M-7 -13 L-3 -12 M3 -12 L7 -13 M-6 -10.7 H-4 M4 -10.7 H6','#3b2423',1.2);
      line('M0 -11 L-1 -7 H1','#9a513b',.9);
      line('M-2 -3 H2','#e4a17d',.9);
      c.restore();
    }
    function dumbbell(sign) {
      c.save();c.translate(...project(limbPoint('hand',sign)));
      c.scale(sign,1);
      const steel=gradient(0,-9,0,9,['#cbd4e1','#627185','#303a4b','#161b24','#7c8ba2']);
      fill('M-15 -2 H15 V2 H-15Z','#e2ebfa');
      for(const end of [-1,1]){
        c.save();c.scale(end,1);c.translate(3.2,0);c.scale(.73,.94);
        fill('M6 -6 L8 -10 H15 L18 -6 V6 L15 10 H8 L6 6Z',steel);
        line('M7 -6 L9 -9 H15','#d5deee',1.1);
        fill('M13 -5 L15 -9 L18 -6 V6 L15 9 L13 6Z','#141b27');
        oval(15.6,0,1.1,3.6,'#8897af');c.restore();
      }
      oval(0,0,5.7,5.2,gradient(-5,0,5,0,skin));
      for(let i=-3;i<=3;i+=2)line('M'+i+' -3 v4','#824736',.8);
      line('M-5 0 Q-4 3 0 2','#f1ad79',2.4);
      c.restore();
    }
    function raiseWeight(sign) {
      const [x,y]=project(limbPoint('hand',sign));
      const [dx,dy]=project(body.handle);
      c.save();c.translate(x,y);c.scale(sign,1);
      // The caps are seen nearly end-on at the thighs. Their spacing
      // is the projection of the handle rather than a fixed screen width.
      const cap=(offset,front)=>{
        c.save();c.translate(dx*offset,dy*offset);
        c.scale(.81*Math.sqrt(1-dx*dx),.81);
        const steel=gradient(-4,-8,3,8,['#dce5f4','#8290a2','#394554','#8997ac']);
        const inset=gradient(-3,-7,2,6,['#515f75','#283242','#111620']);
        const hex='M-8 -4.6 L0 -9.2 L8 -4.6 V4.6 L0 9.2 L-8 4.6Z';
        fill(hex,steel);
        c.scale(.82,.82);fill(hex,inset);
        if(front){
          oval(0,0,4.2,4.2,'#171e2b');
          oval(0,0,2.9,2.9,steel);
          oval(0,0,1.6,1.6,'#283241');
        }
        c.restore();
      };
      cap(-14,false);cap(-9.5,false);
      line('M'+(-10*dx)+' '+(-10*dy)+' L'+10*dx+' '+10*dy,'#e2ebfa',3);
      oval(0,0,5.1,5.4,gradient(-5,-3,5,2,skin));
      cap(9.5,false);cap(14,true);
      c.restore();
    }
    function flatBench(){
      const beam=(a,b,w,color)=>{
        const [x,y]=project(a),[u,v]=project(b);
        line('M'+x+' '+y+' L'+u+' '+v,color,w);
      };
      for(const z of [-27,51]){
        beam([-20,0,z],[20,0,z],7,'#131823');
        beam([-15,1,z],[15,1,z],5,'#687486');
        beam([-15,3,z],[15,3,z],1.2,'#c7ceda');
        beam([0,4,z],[0,33,z],8,'#222c3d');
        beam([0,5,z],[0,33,z],5,'#8392a6');
        beam([2,6,z],[2,32,z],1,'#dce2ec');
      }
      beam([0,32,-33],[0,32,57],7,'#738095');
      beam([0,31,-33],[0,31,57],3,'#364050');
      const face=(corners,col)=>fill('M'+corners.map(p=>project(p).join(' ')).join(' L')+' Z',col);
      face([[-14,42,-42],[14,42,-42],[14,42,64],[-14,42,64]],gradient(-40,-30,48,-50,['#6d7b90','#333c4c','#536072']));
      face([[-14,42,-42],[14,42,-42],[14,34,-42],[-14,34,-42]],'#222b3a');
      face([[14,42,-42],[14,42,64],[14,34,64],[14,34,-42]],gradient(-20,-40,-18,-32,['#273349','#111620']));
      beam([-14,42,-42],[14,42,-42],1.1,'#99a5bb');
      beam([14,42,-42],[14,42,64],1.1,'#939fb1');
      beam([14,35,-42],[14,35,64],.8,'#56657c');
    }
    function benchPlate(sign){
      const [x,y]=project([sign*82,bar[1],bar[2]]);
      c.save();c.translate(x,y);c.rotate(Math.atan2(.196,.6));
      c.scale(-.6,.67);plateFace();c.restore();
    }
    function torso(){
      const [x,y]=project([0,hip[1],hip[2]]), [u,v]=project(spine(51));
      c.save();c.translate(x,y);c.rotate(Math.atan2(u-x,y-v));c.scale(1,Math.hypot(u-x,v-y)/51);
      fill('M-14 2 Q-20 -6 -10 -14 L11 -13 Q18 -7 13 3 Q3 12 -14 2',gradient(-15,0,14,0,navy));
      if(body.breath)c.scale(1+.095*body.breath,1);
      fill('M-12 -10 C-14 -21 -20 -39 -15 -50 Q-13 -56 -3 -58 L6 -57 Q23 -47 17 -33 L12 -12 Q2 -7 -12 -10',gradient(-16,0,17,0,cloth));
      fill('M-14 -47 Q-9 -19 7 -13 L-11 -15Z','#5362765c');
      fill('M-13 -15 Q0 -11 13 -16 L13 -9 Q0 -5 -13 -9Z','#1b202c');
      fill('M4 -13 L12 -14 L12 -11 L4 -10Z','#798598');
      line('M-9 -22 L3 -18 M-10 -25 L-3 -22','#697382',.8);
      c.restore();
      const neck=spine(60,2);
      limb(spine(54,2),spine(66,3),6,skin,g=>fill('M-7 -2 L-5 40 L5 40 L7 -2Z',g));
      const [nx,ny]=project(neck);
      c.save();c.translate(nx,ny);c.rotate(body.head ?? (benching ? -1.77 : pulling ? .04+.74*body.lean : .04+.23*t));
      fill('M-6 -2 Q-13 -16 -5 -21 Q5 -27 11 -17 L11 -12 L14 -8 L11 -7 L10 -1 Q9 2 4 1 L-2 -1Z',gradient(-9,0,13,0,skin));
      fill('M-8 -4 Q-13 -8 -10 -18 Q-10 -22 -6 -22 Q-2 -27 5 -24 Q14 -24 12 -18 L9 -15 L3 -16 L-1 -10 L-4 -11 L-5 -5Z','#141722');
      fill('M-10 -17 Q-4 -25 7 -23 Q-3 -20 -5 -17Z','#464c58');
      fill('M2 -6 Q5 -3 11 -5 L10 -1 Q9 3 3 1 L-1 -6 L-2 -12 L0 -12Z','#462e2b');
      oval(-2,-9,2.3,3.1,'#ce805b');
      line('M6 -12 L10 -12 M8 -10.4 L9 -10.4','#392625',1.1);c.restore();
    }
    function arm(sign) {
      const at=(p,x)=>[sign*x,p[1],p[2]];
      const shoulder=body.shoulder ? limbPoint('shoulder',sign) : at(spine(49,1),18);
      const hand=body.hand ? limbPoint('hand',sign) : at(bar,lift.grip);
      const elbow=body.elbow ? limbPoint('elbow',sign) : elbowFor(shoulder,hand);
      limb(shoulder,elbow,8,skin,g=>{
        fill('M-7 0 Q-11 9 -6 24 L-5 40 Q0 47 5 40 Q6 30 8 23 Q11 9 7 0Z',g);
        fill('M-9 -2 Q0 -19 9 -2 L10 13 Q0 18 -10 13Z',gradient(-10,0,10,0,cloth));
        line('M-9 11 Q0 16 9 11','#788594',1);
      });
      limb(elbow,hand,6,skin,g=>{
        fill('M-5 0 Q-8 9 -5 19 L-3.5 40 L4 40 Q4 27 6 15 Q7 4 5 0 Q0 -9 -5 0',g);
        fill('M-4.5 29 L5 29 L4 36 L-4 36Z','#171d2b');
        line('M-4 31 H4','#7f899a',1.2);
      });
    }
    function plate(sign){
      const [x,y]=project([sign*86,bar[1],bar[2]]);
      c.save();c.translate(x,y);
      plateFace();c.restore();
    }
    function plateFace(){
      const rim=gradient(-9,-21,10,21,['#dce1eb','#6d7a8b','#303745','#8994a9']);
      oval(0,0,18,21.5,rim);
      oval(-4, .8,18,21.5,rim);
      oval(-4, .8,17,20.4,gradient(-10,-16,7,18,['#535b6a','#222730','#10131c']));
      oval(-4,.8,14.8,17.7,'#81899b');
      oval(-4,.8,14,16.8,'#222835');
      oval(-4,.8,10.5,12.5,'#141822');
      oval(-4,.8,6,7,rim);
      oval(-4,.8,4.6,5.6,'#0c1118');
    }
    function extraScene(){
      const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
      const at=([,y,z],x)=>[x,y,z];
      const [cx,cy,scale,across,tilt=.12,near=-1]=lift.view;
      const far=-near;
      const segment=(a,b,w=4,color='#8795a8')=>{
        const [x,y]=project(a),[u,v]=project(b);
        line('M'+x+' '+y+' L'+u+' '+v,color,w);
      };
      const rail=(a,b,w=6)=>{
        segment(a,b,w+2,'#161b26');segment(a,b,w,'#758298');
        segment(shift(a,0,1,0),shift(b,0,1,0),w*.32,'#c1ccdc');
      };
      const pad=(a,b,w=10)=>{
        segment(a,b,w+2,'#111723');segment(a,b,w,'#344055');
        segment(shift(a,0,w*.34,0),shift(b,0,w*.34,0),1.4,'#9aaac3');
      };
      const disc=(p,r,color)=>oval(...project(p),r,r,color);
      function equipment(parts=[]){
        for(const [type,a,b,w,color] of parts){
          if(type==='rail')rail(a,b,w);
          if(type==='pad')pad(a,b,w);
          if(type==='line')segment(a,b,w,color);
          if(type==='disc')disc(a,b,w);
          if(type==='ring'){
            c.beginPath();c.arc(...project(a),b,0,Math.PI*2);
            c.lineWidth=w;c.strokeStyle=color;c.stroke();
          }
        }
      }
      function benchFrame(){
        if(body.bench==='flat'){flatBench();return}
        if(body.bench!=='incline')return;
        for(const z of [-24,52]){
          rail([-18,2,z],[18,2,z],5);
          rail([0,3,z],[0,33,z],6);
        }
        rail([0,31,-27],[0,31,60]);
        rail([0,32,-25],[0,67,-8]);
        rail([0,32,15],[0,62,0]);
        pad(spine(88,-16),spine(1,-16),11);
        pad([0,37,49],[0,37,68],11);
      }
      function weight(s){
        const p=[s*(body.span||77),bar[1],bar[2]];
        c.save();c.translate(...project(p));
        c.rotate(Math.atan2(near*tilt*Math.sqrt(1-across**2),across));
        const r=body.radius||.67;
        c.scale(-near*r*Math.sqrt(1-across**2)/.84,r);
        plateFace();c.restore();
      }
      function grip(s){
        const h=limbPoint('hand',s);
        const [x,y]=project(h);
        if(body.bells){
          c.save();c.translate(x,y);
          const k=body.bells;
          line('M-10 0 H10','#e1e8f2',3);
          for(const d of [-1,1]){
            const dx=k*d;
            oval(dx,0,5,9,'#8d9baf');oval(dx+1,0,4.4,8,'#182031');
            oval(dx+1,0,2,3,'#74849b');
          }
          c.restore();
        }
        if(body.palm)segment(h,shift(h,0,-1,10),5,'#da8b62');
        oval(x,y,5,4.8,gradient(x-5,y-2,x+5,y+1,skin));
        if(body.palmUp){
          oval(x,y+1,5.1,4.6,"#eda57b");
          line("M"+(x-3*s)+" "+(y+3)+" l"+(s*4)+" -3","#965738",1.5);
          line("M"+(x-4)+" "+(y-2)+" h8","#394359",2);return;
        }
        for(let i=-2;i<=2;i+=2)line('M'+(x+i)+' '+(y-3)+' l.5 3','#874935',.7);
      }
      function crossbar(){
        const span=body.span||77;
        const a=x=>at(bar,x);
        segment(a((body.bench||body.splitBar)?0:-span),a(span),3.6,'#8995a7');
        segment(shift(a((body.bench||body.splitBar)?0:-span),0,1,0),shift(a(span),0,1,0),1.2,'#f4f6ff');
        for(const s of ((body.bench||body.splitBar)?[near]:[far,near])){
          weight(s);segment(a(s*(span+6)),a(s*(span+17)),5,'#8894a7');
        }
        if(!body.bench&&!body.splitBar)grip(far);
        grip(near);
      }
      c.save();c.translate(cx,cy);c.scale(scale,scale);
      oval((88-cx)/scale,0,68/scale,7,'#0004');
      equipment(body.back);
      leg(far);benchFrame();if(!body.twist)arm(far);
      if((body.bench||body.splitBar)&&bar){
        segment(at(bar,-(body.span||77)-17),bar,3.6,"#c1ccdc");weight(-1);grip(-1);
      }
      if(!bar)grip(far);
      if(body.rearBar)crossbar();
      if(body.front){leg(near);frontTorso()}
      else{torso();leg(near)}
      equipment(body.middle);
      if(body.twist){arm(far);grip(far)}
      arm(near);
      if(bar&&!body.rearBar)crossbar();
      else grip(near);
      equipment(body.fore);
      if(body.regrip){grip(far);grip(near)}
      c.restore();
    }
    c.clearRect(0,0,176,208);
    c.lineCap='round';c.lineJoin='round';
    if(lift.view){extraScene();return}
    if(frontView){
      const scale=raising ? .94 : .86;
      c.save();c.translate(88,raising?189:194);c.scale(scale,scale);
      oval(0,0,56,8,'#0003');
      for(const sign of [-1,1]){
        oval(sign*20,0,15,2.8,'#0009');
        leg(sign);
      }
      frontTorso();
      for(const sign of [-1,1]){
        arm(sign);
        if(raising)raiseWeight(sign);
        else dumbbell(sign);
      }
      c.restore();
      return;
    }
    if(!benching){
      oval(87,191,64,9,'#0003');
      for(const sign of [-1,1]){
        const [x,y]=project(side(ankle,sign));oval(x+6,y+8,21,2.6,'#0009');
      }
    }
    const end=x=>[x,bar[1],bar[2]];
    const shaft=(x1,x2,w)=>{
      const [x,y]=project(end(x1)),[u,v]=project(end(x2));
      line('M'+x+' '+y+' L'+u+' '+v,'#818d9c',w);
      line('M'+x+' '+(y-1)+' L'+u+' '+(v-1),'#eff3ff',w*.37);
    };
    const hand=sign=>{
      const [x,y]=project(end(sign*lift.grip));
      oval(x,y,5,4.4,gradient(x-4,0,x+4,0,skin));
      for(let i=-2;i<3;i+=2)line('M'+(x+i)+' '+(y-3)+' l.5 3','#814637',.7);
    };
    if(benching){
      c.save();c.translate(70,174);c.scale(.975,.975);
      c.save();c.translate(21,-4);c.rotate(-.18);
      oval(0,0,76,11,'#0004');c.restore();
      for(const sign of [-1,1]){
        const [x,y]=project(side(ankle,sign));oval(x+5,y+8,17,2.8,'#0009');
      }
      leg(-1);flatBench();
      shaft(-100,-81,5);benchPlate(-1);
      arm(-1);
      torso();leg(1);arm(1);
      shaft(-82,82,3.2);hand(-1);hand(1);benchPlate(1);shaft(89,100,5.5);
      oval(...project(end(100)),2.6,3,'#3d4657');
      c.restore();return;
    }
    if(pulling) {
      for(const sign of [-1,1]){
        const [x,y]=project([86*sign,plateCenter,bar[2]]);
        oval(x-2,y+21.3,13,2.4,'#0008');
      }
    }
    shaft(85,107,5);plate(1);
    if(pulling){
      leg(1);arm(1);torso();leg(-1);arm(-1);
      // At the front of the body the shaft passes over both legs.
      shaft(-86,85,3.3);hand(1);
    }else{
      shaft(0,85,3.3);
      arm(1);hand(1);leg(1);torso();leg(-1);arm(-1);
      shaft(-86,-3,3.3);
    }
    hand(-1);plate(-1);shaft(-92,-107,5.5);
    oval(...project(end(-107)),2.6,3,'#3d4657');
  }

  function mount(doc, win) {
    const stage=doc.querySelector('#exerciseStage'), title=doc.querySelector('#exerciseName');
    if(!stage || !title) return;
    const missing=doc.createElement('p');
    missing.className='lift-missing';
    missing.textContent='No demonstration available for this exercise.';
    const canvas=doc.createElement('canvas');
    canvas.width=528;canvas.height=624;canvas.className='lift-demo';
    canvas.setAttribute('role','img');
    const c=canvas.getContext('2d');
    if(!c){stage.append(missing);return}
    c.scale(3,3);
    const toggle=doc.createElement('button');
    toggle.type='button'; toggle.className='lift-toggle';
    const motion=win.matchMedia('(prefers-reduced-motion: reduce)');
    let active=null, paused=false, elapsed=0, frame=null, last=null;
    function tick(now){
      if(last!==null)elapsed=(elapsed+Math.max(0,Math.min(now-last,100)))%active.cycle;
      last=now;
      draw(c,active,active.sample(elapsed));
      frame=win.requestAnimationFrame(tick);
    }
    function sync(){
      if(frame!==null)win.cancelAnimationFrame(frame);
      frame=last=null;
      const name=title.textContent.trim();
      const selected=lifts.get(name);
      if(active!==selected){
        elapsed=0;paused=false;
        active=selected;
        stage.classList.toggle('has-lift',!!active);
        if(active) {
          missing.remove();
          stage.dataset.lift=name;
          stage.classList.toggle('lift-extra',!!active.view);
          stage.append(canvas,toggle);
        } else {
          delete stage.dataset.lift;
          stage.classList.remove('lift-extra');
          canvas.remove();toggle.remove();
        }
      }
      if(!active){
        if(name)stage.append(missing);
        else missing.remove();
        return;
      }
      toggle.hidden=motion.matches;
      toggle.dataset.paused=String(paused);
      toggle.textContent=paused?'Play':'Pause';
      toggle.setAttribute('aria-label',toggle.textContent+' '+active.label+' demonstration');
      canvas.setAttribute('aria-label',motion.matches?active.staticDescription:active.description);
      draw(c,active,motion.matches?active.still:active.sample(elapsed));
      if(!paused&&!motion.matches&&!doc.hidden&&!stage.closest('[hidden],.hidden')){
        frame=win.requestAnimationFrame(tick);
      }
    }
    toggle.addEventListener('click',()=>{paused=!paused;sync()});
    motion.addEventListener('change',sync);
    doc.addEventListener('visibilitychange',sync);
    const observer=new win.MutationObserver(sync);
    observer.observe(title,{childList:true,subtree:true,characterData:true});
    for(const id of ['interface','view-train']){
      const panel=doc.getElementById(id);
      if(panel)observer.observe(panel,{attributes:true,attributeFilter:['hidden','class']});
    }
    sync();
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={cycle,depthAt,pose,elbowFor,mount,deadliftPose,pullCycle,pullAt,pressCycle,pressAt,pressPose,benchCycle,benchAt,benchPose,raiseCycle,raiseAt,raisePose};
  else mount(document,window);
})();
