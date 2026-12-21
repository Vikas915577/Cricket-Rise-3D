/* Original cricket motion library. Normalized time; independent of scoring. */
(function(g){
'use strict';
const clips={
 'forward-defence':{name:'Forward defence',start:[.24,.19,.24],hit:[.37,.10,.31],end:[.31,.17,.32],blade:[-.09,.02,.18],finish:[-.30,.05,.25],turn:.16,lean:.28,stride:.24,back:0},
 'back-defence':{name:'Back-foot defence',start:[.20,.22,.22],hit:[.39,.23,.23],end:[.25,.24,.28],blade:[-.30,.12,.14],finish:[-.25,.02,.18],turn:.08,lean:-.09,stride:.05,back:1},
 'soft-hands':{name:'Soft hands',start:[.21,.22,.22],hit:[.39,.16,.28],end:[.17,.20,.26],blade:[-.21,.03,.27],finish:[-.14,-.12,.23],turn:.14,lean:.12,stride:.12,back:0},
 'cover-drive':{name:'Cover drive',start:[.27,.33,.10],hit:[.40,.13,.30],end:[-.13,.57,.29],blade:[-.78,.18,.56],finish:[-2.16,-.22,-.26],turn:.86,lean:.18,stride:.28,back:0},
 'straight-drive':{name:'Straight drive',start:[.26,.33,.13],hit:[.39,.11,.32],end:[.04,.57,.37],blade:[-.68,.04,.27],finish:[-2.5,.10,.12],turn:.50,lean:.19,stride:.29,back:0},
 'on-drive':{name:'On drive',start:[.27,.32,.12],hit:[.32,.14,.30],end:[.01,.48,-.03],blade:[-.72,-.28,-.43],finish:[-2.15,-.35,.78],turn:-.73,lean:.13,stride:.21,back:0},
 'square-cut':{name:'Square cut',start:[.24,.38,.08],hit:[.34,.36,.31],end:[-.20,.36,.25],blade:[-.41,.12,1.33],finish:[-1.0,.15,2.0],turn:.92,lean:-.15,stride:.07,back:1},
 'pull':{name:'Pull shot',start:[.22,.43,.16],hit:[.35,.39,.31],end:[-.19,.35,-.10],blade:[-.36,-.22,-1.45],finish:[-1.35,-.35,-2.0],turn:-1.1,lean:-.12,stride:.08,back:1},
 'back-punch':{name:'Back-foot punch',start:[.25,.29,.09],hit:[.39,.20,.31],end:[.09,.43,.37],blade:[-.60,.04,.38],finish:[-1.67,.12,.34],turn:.42,lean:-.10,stride:.08,back:1},
 'sweep':{name:'Sweep shot',start:[.25,.27,.18],hit:[.38,-.01,.30],end:[-.06,.21,-.06],blade:[-.13,-.20,-1.36],finish:[-1.4,-.23,-2.1],turn:-.82,lean:.42,stride:.31,back:0,low:1},
 'loft-cover':{name:'Lofted cover',start:[.24,.35,.07],hit:[.40,.18,.32],end:[-.16,.64,.14],blade:[-1.10,.30,.74],finish:[-2.72,-.32,-.55],turn:.9,lean:-.13,stride:.28,back:0},
 'loft-straight':{name:'Lofted straight',start:[.28,.36,.08],hit:[.37,.17,.32],end:[.02,.67,.21],blade:[-1.15,.03,.18],finish:[-2.88,.08,.19],turn:.55,lean:-.13,stride:.23,back:0},
 'loft-on':{name:'Lofted on drive',start:[.27,.33,.09],hit:[.36,.17,.31],end:[-.08,.59,-.13],blade:[-1.05,-.32,-.75],finish:[-2.7,-.30,-.65],turn:-.97,lean:-.14,stride:.22,back:0},
 'hook':{name:'Hook shot',start:[.25,.39,.10],hit:[.35,.42,.31],end:[-.2,.55,-.15],blade:[-.74,-.45,-1.65],finish:[-2.4,-.3,-1.6],turn:-1.15,lean:-.15,stride:.06,back:1},
 'late-cut':{name:'Late cut',start:[.23,.36,.08],hit:[.35,.31,.32],end:[.02,.32,.12],blade:[-.28,.02,1.54],finish:[-.86,.24,2.2],turn:.65,lean:-.13,stride:.03,back:1},
 'leg-glance':{name:'Leg glance',start:[.25,.27,.13],hit:[.34,.22,.28],end:[.11,.36,-.09],blade:[-.34,-.42,-.65],finish:[-1.4,-.40,-1.37],turn:-.61,lean:.20,stride:.13,back:0},
 'flick':{name:'Wrist flick',start:[.27,.33,.13],hit:[.33,.16,.28],end:[-.08,.48,-.12],blade:[-.65,-.48,-.91],finish:[-2.1,-.48,-1.37],turn:-.68,lean:.1,stride:.11,back:0},
 'off-drive':{name:'Off drive',start:[.26,.33,.13],hit:[.40,.11,.32],end:[-.02,.55,.35],blade:[-.68,.21,.43],finish:[-2.43,.02,-.03],turn:.58,lean:.19,stride:.27,back:0},
 'slog-sweep':{name:'Slog sweep',start:[.23,.36,.12],hit:[.38,.02,.30],end:[-.14,.54,-.10],blade:[-.55,-.23,-1.47],finish:[-2.48,-.28,-1.93],turn:-1.16,lean:.38,stride:.30,back:0,low:1},
 'upper-cut':{name:'Upper cut',start:[.24,.42,.10],hit:[.36,.48,.28],end:[-.16,.63,.26],blade:[-.58,.27,1.46],finish:[-2.3,.28,1.72],turn:.8,lean:-.22,stride:.04,back:1},
};
function choose(style,dir,delivery){
 if(style==='defence')return delivery==='Short ball'?'back-defence':dir===0?'forward-defence':dir>.86?'leg-glance':'soft-hands';
 if(style==='drive'){
  if(delivery==='Short ball')return dir<-.9?'late-cut':dir<0?'square-cut':dir>0?'pull':'back-punch';
  if((delivery==='Spin'||delivery==='Full delivery')&&dir>0)return dir>1.05?'flick':'sweep';
  return dir<-.95?'off-drive':dir<0?'cover-drive':dir>1.05?'flick':dir>0?'on-drive':'straight-drive';
 }
 if(delivery==='Short ball')return dir>0?'hook':dir<0?'upper-cut':'loft-straight';
 if(delivery==='Spin'&&dir>.5)return 'slog-sweep';
 return dir<0?'loft-cover':dir>0?'loft-on':'loft-straight';
}
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function sample(id,t,ready=0){const c=clips[id]||clips['straight-drive'];t=clamp(t);const k=t<.34?ease(t/.34):ease((t-.34)/.48),settle=ease((t-.82)/.18),guard=[.25,.10,.23],guardBat=[-.31,.03,.10],pre=ease(ready);let grip=t===0?mix(guard,c.start,pre):t<=.34?mix(c.start,c.hit,k):mix(c.hit,c.end,k);let blade=t===0?mix(guardBat,[-.90,.07,.14],pre):t<=.34?mix([-.90,.07,.14],c.blade,k):mix(c.blade,c.finish,k);if(t>.82){grip=mix(grip,guard,settle);blade=mix(blade,guardBat,settle)}let power=t===0?0:Math.sin(Math.PI*Math.min(1,t)),step=(t===0?pre*.15:ease(t/.34)*(1-settle));return {grip,blade,twist:c.turn*power,lean:c.lean*power,step:c.stride*step,back:c.back,drop:(c.low?.25:.06)*power,power};}
function athlete(id=0){
 const n=Math.abs(Math.trunc(id))%120;
 return {id:n,height:.91+(n%6)*.017,width:.86+(Math.floor(n/6)%4)*.045,skin:['#965d40','#bf8864','#74432d','#c59974','#a66b4a'][Math.floor(n/24)],hair:n%3,beard:n%4===1||n%4===2};
}
g.CricketMotion={athlete,clips,choose,sample,label:(id)=>clips[id]?.name||'Straight drive'};
})(globalThis);
/* CPU mesh renderer for near characters when a browser cannot initialize WebGL.
   Faces are projected and depth sorted, with directional lighting. */
(function(g){
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const light=unit([-.5,.9,-.45]);
function rgb(hex){let n=parseInt(hex.replace('#',''),16);return [n>>16,(n>>8)&255,n&255]}
function shade(c,k){return 'rgb('+rgb(c).map(v=>Math.round(Math.max(0,Math.min(255,v*k)))).join(',')+')'}
function paint(o){
 const {ctx,project,camera,x,z,role,number,base,accent}=o;let model=o.model||g.CricketMotion.athlete(Number(number)||0),skin=model.skin,kit=base,navy='#182d3a',pads='#d5d8d0',shoes='#e4e5df',gold='#d1af74',faces=[],labels=[];
 const clip=o.clip||'straight-drive',motion=g.CricketMotion.sample(clip,role==='bat'?o.t:0,role==='bat'?o.ready:0),t=o.t||0;
 let flip=o.turn===Math.PI?-1:1,twist=role==='bat'?-.39+motion.twist*.6:role==='bowl'?-.32*Math.sin(t*Math.PI):0;
 const world=p=>[x+p[0]*flip*model.width,p[1]*model.height+.08,z+p[2]*flip*model.width],rot=(p,a)=>[Math.cos(a)*p[0]+Math.sin(a)*p[2],p[1],-Math.sin(a)*p[0]+Math.cos(a)*p[2]];
 function face(v,c){let w=v.map(world),n=unit(cross(sub(w[1],w[0]),sub(w[2],w[0]))),center=mul(w.reduce(add,[0,0,0]),1/w.length);if(dot(n,sub(camera,center))<0)return;let q=w.map(p=>project(...p));if(q.some(p=>!p))return;faces.push({q,d:q.reduce((a,p)=>a+p[3],0)/q.length,c:shade(c,.56+.48*Math.max(0,dot(n,light)))});}
 // Tapered rings: a true volumetric surface, not a 2D silhouette.
 function form(rings,c,seg=9,angle=0){let rows=rings.map(([y,rx,rz,cx=0,cz=0])=>Array.from({length:seg},(_,i)=>{let a=i/seg*Math.PI*2;return rot([cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz],angle)}));for(let k=0;k<rows.length-1;k++)for(let i=0;i<seg;i++){let j=(i+1)%seg;face([rows[k][i],rows[k+1][i],rows[k+1][j],rows[k][j]],c)};}
 function limb(a,b,ra,rb,c,depth=1,seg=7){let v=unit(sub(b,a)),u=unit(cross(v,Math.abs(v[0])>.8?[0,0,1]:[1,0,0])),w=unit(cross(v,u));let rows=[0,.18,.78,1].map((k,idx)=>{let center=mix(a,b,k),r=(ra+(rb-ra)*k)*(idx===0?.8:idx===3?.9:1);return Array.from({length:seg},(_,j)=>{let th=j/seg*Math.PI*2;return add(center,add(mul(u,Math.cos(th)*r),mul(w,Math.sin(th)*r*depth)))})});for(let k=0;k<rows.length-1;k++)for(let i=0;i<seg;i++){let j=(i+1)%seg;let vv=[rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]];let normal=cross(sub(vv[1],vv[0]),sub(vv[2],vv[0]));if(dot(normal,sub(vv[0],mix(a,b,k/3)))<0)vv.reverse();face(vv,c)}}
 let bat=role==='bat',run=['run','run-bat','field','bowl'].includes(role),step=run?Math.sin(t*14)*.24:0,drop=bat?.08+motion.drop:role==='keeper'?.18:0,hip=.88-drop,shoulder=1.48-drop,head=1.715-drop;
 for(let i of [-1,1]){let stride=run?step*i:bat?(i<0?motion.step:-motion.step*.25):0,foot=[i*.181,.06,stride+(bat?i*.105:0)],knee=[i*.171,.43-drop*.5,stride*.46+(bat?.117:.025)];limb([i*.12,hip,0],knee,.112,.081,o.trouser||kit,.90);limb(knee,foot,.079,.045,o.trouser||kit,.88);if(bat){limb(add(knee,[0,-.035,.07]),add(foot,[0,.09,.09]),.089,.064,pads,.60);for(let yy of [.22,.36]){limb([i*.174-.076,yy,stride*.66-.047],[i*.174+.076,yy,stride*.66-.047],.028,.028,'#cbd1ca',.8,6);limb([i*.174-.075,yy,stride*.66+.07],[i*.174+.075,yy,stride*.66+.07],.014,.014,'#adb8b1',.8,5)}}limb([i*.181,.065,stride-.065],[i*.181,.075,stride+.17],.076,.07,shoes,.54);}
 form([[hip-.07,.015,.015],[hip,.19,.118],[hip+.14,.224,.14],[1.18-drop,.229,.151],[1.38-drop,.28,.16],[shoulder,.26,.131],[shoulder+.08,.09,.075],[shoulder+.09,.015,.015]],kit,12,twist);
 for(let side of [-1,1]){
 limb(rot([side*.202,hip+.05,-.066],twist),rot([side*.24,shoulder-.085,-.081],twist),.014,.029,accent,.6,5);
 limb(rot([side*.09,shoulder+.05,-.075],twist),rot([side*.265,shoulder,-.059],twist),.014,.018,accent,.8,5);
 }
 limb([0,shoulder+.035,0],[0,head-.045,0],.072,.067,skin);
 const armA=rot([-.28,shoulder,0],twist),armB=rot([.28,shoulder,0],twist);
 let grip=bat?[motion.grip[0]+.055,1.10-drop+motion.grip[1],motion.grip[2]-.12]:[.38,1.02+step,0];
 if(role==='bowl')grip=[.32,1.28+Math.sin(t*Math.PI)*.53,-.24-Math.cos(t*Math.PI)*.37];
 if(role==='catch')grip=[.22,1.75+.20*Math.sin(t*Math.PI),.25];
 let hands=[bat?add(grip,[-.035,.08,0]):[-.36,role==='catch'?1.83:1.02-step,.12],grip];
 for(let i=0;i<2;i++){let a=i?armB:armA,h=hands[i],e=mix(a,h,.48);e[0]+=(i?1:-1)*.09;e[1]-=.04;limb(a,e,.082,.061,kit);limb(e,h,.061,.044,skin);limb(h,add(h,[0,-.055,.015]),bat?.053:.043,bat?.049:.04,bat?pads:skin);}
 form([[head-.12,.005,.005],[head-.105,.058,.062],[head-.04,.087,.081],[head+.035,.102,.099],[head+.12,.076,.078],[head+.145,.005,.005]],skin,12);
 form([[head+.065,.115,.115],[head+.12,.115,.116],[head+.18,.083,.085],[head+.205,.005,.005]],bat?navy:kit,12);
 if(bat){
 for(let i of [-1,1])limb([i*.10,head+.093,.001],[i*.105,head-.03,.01],.028,.022,navy);
 limb([-.083,head+.074,-.092],[.083,head+.074,-.092],.009,.009,accent);
 limb([-.105,head+.055,.10],[.105,head+.055,.10],.021,.021,navy,1,6);for(let yy of [-.045,-.005,.035])limb([-.096,head+yy,.11],[.096,head+yy,.11],.006,.006,'#adbbbf',1,5);let a=motion.blade[0],b=motion.blade[2],dir=unit([Math.sin(b),-Math.cos(a)*Math.cos(b),Math.sin(-a)*Math.cos(b)]),end=add(grip,mul(dir,.78));limb(grip,add(grip,mul(dir,.19)),.021,.019,navy,.8);let bladeStart=add(grip,mul(dir,.18));limb(bladeStart,end,.066,.064,'#e5c08d',.68,8);limb(add(grip,mul(dir,.228)),add(grip,mul(dir,.38)),.067,.066,navy,.7,8);limb(add(grip,mul(dir,.38)),add(grip,mul(dir,.412)),.067,.066,gold,.7,8);}
 faces.sort((a,b)=>b.d-a.d);for(let f of faces){ctx.fillStyle=f.c;ctx.beginPath();f.q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.strokeStyle=f.c;ctx.lineWidth=.65;ctx.stroke();ctx.fill();}
 if(bat&&flip*(camera[2]-z)<0){let q=project(...world(rot([0,1.245-drop,-.18],twist)));if(q){ctx.font='bold '+Math.max(8,q[2]*.17)+'px system-ui';ctx.fillStyle='#e6e7df';ctx.textAlign='center';ctx.fillText(number,q[0],q[1]);if(o.name&&q[2]>55){ctx.font='bold '+Math.max(7,q[2]*.065)+'px system-ui';ctx.fillText(o.name.toUpperCase().slice(0,10),q[0],q[1]-q[2]*.2,q[2]*.36)}ctx.textAlign='left'}}
}
g.CricketMotion.paintAthlete=paint;
})(globalThis);
