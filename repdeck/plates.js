'use strict';
// Scaled plate stack, viewed along the bar. Text stays attached to the matching plate.
function barbell(load,unit){
 const plates=(load||[]).flatMap(o=>Array(Math.min(o.count,8)).fill(o.size)).slice(-8);
 const dims=unit==='lb'?{45:[121,39],35:[110,35],25:[96,28],10:[70,20],5:[56,15],2.5:[43,11]}:{25:[121,44],20:[121,38],15:[110,32],10:[96,27],5:[72,21],2.5:[57,15],1.25:[46,11]};
 function grad(id,colors,dir='x1="0" y1="0" x2="0" y2="1"'){
   return '<linearGradient id="'+id+'" '+dir+'>'+colors.split(' ').map(v=>{let [s,c]=v.split(':');return '<stop offset="'+s+'%" stop-color="#'+c+'"/>'}).join('')+'</linearGradient>';
 }
 const diag='x1=".25" x2=".68" y1="0" y2=".94"';
 const defs='<clipPath id="silhouette"><circle r="119"/></clipPath>'+grad('metal','0:202e48 4:8799bb 9:ebf4ff 13:fbffff 17:d7e7ff 23:7a90ac 29:3c4d67 39:2b3850 45:445979 49:8fa4c4 52:dae9f8 55:ffffff 61:eff8ff 69:b6c6df 75:7086a8 84:3c506d 93:1b283e 100:809ac4')+
 grad('rim','0:acc7ff 4:58719c 12:34496f 27:273957 46:16253e 62:0e1a30 84:061021 100:152c56',diag)+
 grad('edge','0:87b4ff 2:506da5 4:314667 8:1c2f54 14:111f3d 26:0a162c 47:071129 67:060d1e 80:0c1629 90:1e2b47 96:263a67 99:101d37 100:081127')+
 grad('face','0:334668 14:243553 36:162641 64:111c31 89:0a142a 100:182d53',diag)+
 grad('ridge','0:071023 29:0a152b 56:162541 82:273753 100:5977aa',diag)+
 grad('line','0:749dff 15:366cf4 44:1a4abe 73:0b3067 100:648aff',diag)+
 grad('silver','0:f1f8ff 20:a5bbdc 38:445f7f 49:f6faff 60:a9c1e6 92:4c6388 100:16243d',diag)+
 grad('cap','0:526583 50:213049 100:0d192d',diag)+
 grad('paint','0:ffffff 65:dce8ff 100:92afd5',diag)+
 '<pattern id="threads" width="2.4" height="9" patternUnits="userSpaceOnUse"><rect width=".8" height="9" fill="#324467" opacity=".32"/></pattern>'+
 '<pattern id="knurl" width="3" height="4" patternUnits="userSpaceOnUse"><path stroke="#192237" stroke-width=".8" opacity=".6" d="M0 0L3 4 M0 4L3 0"/></pattern>'+
 '<filter id="rough" x="0%" y="0%" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".54" numOctaves="3" stitchTiles="stitch"/></filter>'+
 '<path id="arcBrand" d="M-78 0 A78 78 0 0 1 78 0"/>';
 const f=c=>c[0]==='#'?c:'url(#'+c+')',circle=(r,c,more='')=>'<circle r="'+r+'" fill="'+f(c)+'" '+more+'/>';
 function cyl(x,y,r,color,pattern=''){
  const path='M'+x+' '+(-r)+'H'+y+'a'+(r*.72)+' '+r+' 0 0 1 0 '+2*r+'H'+x+'Z';
  return '<path d="'+path+'" fill="'+f(color)+'"/>'+(pattern?'<path d="'+path+'" fill="'+f(pattern)+'"/>':'');
 }
 let total=plates.reduce((n,p)=>n+dims[p][1],0);
 let pos=total;
 let bars=cyl(total,490,10,'metal','knurl')+cyl(total, total+19,22,'metal')+cyl(total+6,total+11,22,'#0e1c36');
 for(let i=0;i<plates.length;i++){
  const size=plates[i],[r,depth]=dims[size];pos-=depth;
  const big=r>=90;
  const label=big?'<g fill="url(#paint)" font-family="Deck,Arial,sans-serif" text-anchor="middle" font-weight="700">'+
    [0,180].map(angle=>'<g transform="rotate('+angle+')"><text font-size="28" y="-72" letter-spacing="-1">'+size+'</text><text font-size="11" y="-58" letter-spacing="1">'+unit.toUpperCase()+'</text></g>').join('')+
    [90,270].map(angle=>'<text font-size="16" letter-spacing="3" transform="rotate('+angle+')"><textPath href="#arcBrand" startOffset="50%">REPDECK</textPath></text>').join('')+'</g>':
   '<g fill="#dbeaff" font-weight="bold" text-anchor="middle" font-family="Deck,Arial,sans-serif">'+[0,180].map(a=>'<text transform="rotate('+a+')" font-size="25" y="-67">'+size+'</text>').join('')+'</g>';
  const groove=(offset,color,width)=>'<path d="M'+(pos+depth-offset)+' '+(-r)+'a'+(r*.72)+' '+r+' 0 0 1 0 '+(2*r)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
  bars+=cyl(pos,pos+depth,r,'edge')+groove(2,'#050d1c',3)+groove(4,'#425f8f',1)+groove(6,'#13233e',2)+'<g transform="translate('+pos+') scale('+(r*.72/121)+' '+r/121+')">'+
   circle(121,'rim')+circle(119.3,'face')+circle(116,'rim')+circle(113.5,'face')+circle(110,'ridge')+circle(107,'#060f21')+circle(105.5,'line')+circle(102.6,'#09162c')+circle(100,'ridge')+circle(98,'face')+
   (big?circle(54,'ridge')+circle(51,'rim')+circle(48.8,'face')+circle(42,'ridge')+circle(40,'#070e1c'):'')+
   '<g clip-path="url(#silhouette)"><circle r="119" filter="url(#rough)" opacity=".08" style="mix-blend-mode:screen"/></g>'+label+
   (big?[45,135,225,315].map(a=>'<g transform="rotate('+a+') translate(0 -81)"><rect x="-7" y="-2.3" width="14" height="4.6" rx="2" fill="#568aff"/></g>').join(''):'')+'</g>';
 }
 const end=plates.length? -94:-110;
 bars+='<g transform="scale(.72 1)">'+circle(31,'silver')+circle(29,'cap')+circle(27,'silver')+circle(23,'#091326')+'</g>'+
  cyl(end,0,17,'metal','threads')+cyl(end,end+5,17,'metal')+cyl(-15,-10,17,'#293652')+cyl(-9,-4,17,'metal')+
  '<g transform="translate('+end+') scale(.72 1)">'+circle(17,'silver')+circle(15.6,'cap')+circle(13.8,'silver')+circle(12.5,'#101d33')+circle(10.8,'cap')+circle(6,'#205bfd')+circle(3,'#90b3ff')+'</g>';
 const scale=Math.min(1.12,1.04-(Math.max(0,total-90)*.0014));
 return '<svg viewBox="0 0 392 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>'+defs+'</defs><g transform="translate('+(190-Math.max(0,total-78)*.195)+' '+(165+Math.max(0,total-78)*.105)+') rotate(-29) scale('+scale+')">'+bars+'</g></svg>';
}
