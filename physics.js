/* Original cricket simulation. Fixed-step flight with gravity, restitution, surface friction and field interception.
   Normalized delivery clock remains accessible; metre-scale flight and outcomes are computed here. */
(function(g){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), pitches={
 balanced:{label:'Balanced',restitution:.56,grip:.79,seam:1,roll:4.1},
 green:{label:'Green seam',restitution:.67,grip:.72,seam:1.45,roll:4.6},
 dry:{label:'Dry turn',restitution:.44,grip:.64,seam:1.25,roll:5.1},
 hard:{label:'Hard surface',restitution:.73,grip:.86,seam:.82,roll:3.1}
};
const fields=[[-15,25],[15,28],[-24,46],[24,46],[-9,50],[9,52],[-5,7],[10,12]];
function surface(k){return pitches[k]||pitches.balanced}
function delivery(d,t,pitch='balanced'){const s=surface(pitch),p=clamp(t/.82,0,1.14),b=d.bounce||.59,land=d.land||6.9,z=p<=b?20-(20-land)*p/b:land-(land-.6)*(p-b)/(1-b),line=(d.line||0)*p,seam=(d.seam||0)*s.seam,x=line+Math.sin(Math.PI*p)*seam+(p>b?(p-b)*seam*.68:0);let y;if(p<=b){let q=p/b;y=2.1*(1-q)+.085+Math.sin(Math.PI*q)*.23}else{let q=(p-b)/(1-b),height=d.kind==='Short ball'?1.65:d.kind==='Full delivery'?.44:.95;y=.085+height*(s.restitution/.56)*Math.sin(Math.min(1.12,q)*Math.PI*.53)}return [x,Math.max(.085,y),z]}
function duration(base,speed){return clamp(base*136/(speed||136),base*.79,base*1.32)}
function insideBoundary(x,z){return (x/43)**2+((z-20)/39)**2<1}
function fly({from,vx,vy,vz,pitch='balanced',fieldSpeed=5.6,fielding=true,fieldLayout='balanced'}){
 const s=surface(pitch),dt=1/60,points=[from.slice()],positions=fieldLayout==='boundary'?fields.map(([x,z])=>[x*1.22,20+(z-20)*1.22]):fieldLayout==='close'?fields.map(([x,z])=>[x*.69,20+(z-20)*.69]):fields;
 let [x,y,z]=from,t=0,bounced=false,boundary=false,airBoundary=false,interception=null;
 for(let i=1;i<=360;i++){t=i*dt;let grounded=y<=.086&&Math.abs(vy)<.20;if(grounded){let v=Math.hypot(vx,vz),newV=Math.max(0,v-s.roll*dt);if(v>0){vx*=newV/v;vz*=newV/v;}vy=0;}else{vy-=9.81*dt;vx*=.998;vz*=.998;}
 x+=vx*dt;y+=vy*dt;z+=vz*dt;
 if(y<=.085){y=.085;if(vy<-.20){vy=-vy*s.restitution;vx*=s.grip;vz*=s.grip;bounced=true;if(vy<.52)vy=0}else vy=0}
 points.push([x,y,z]);
 if(!insideBoundary(x,z)){boundary=true;airBoundary=!bounced&&y>.085;break;}
 if(fielding&&t>.40&&y<2.25&&z>2){let best=-1,bd=Infinity;for(let j=0;j<positions.length;j++){let d=Math.hypot(x-positions[j][0],z-positions[j][1]);if(d<bd){bd=d;best=j;}}if(bd<.85+Math.max(0,t-.32)*fieldSpeed){interception={i:best,t,air:!bounced&&y>.30,point:[x,y,z],speed:Math.hypot(vx,vy,vz)};break;}}
 if(y<=.086&&Math.hypot(vx,vz)<.2&&t>.55)break;
 }
 return {points,duration:Math.max(.45,t),boundary,airBoundary,interception,bounced,dist:Math.hypot(x-from[0],z-from[2]),end:[x,y,z]};
}
function point(trace,t){let a=trace?.points;if(!a?.length)return null;let i=clamp(t,0,1)*(a.length-1),j=Math.floor(i),k=Math.min(a.length-1,j+1),f=i-j;return a[j].map((n,v)=>n+(a[k][v]-n)*f)}
function batting(o){
 let {delivery:d,progress,style,aim,power=1,foot='auto',pitch='balanced',tolerance=.09,skill=70,difficulty='pro',missed=false,random=Math.random}=o;
 let ideal=d.kind==='Short ball'?'back':'front',feet=foot==='auto'?ideal:foot,footPenalty=feet===ideal?0:.18;
 let err=Math.abs(progress-.82),line=Math.abs(d.line||0),timing=clamp(1-err/(Math.max(.05,tolerance)*2.4),0,1),rating=clamp((skill-65)/100,-.12,.30),reach=clamp(1-line*.31,0,1),contact=clamp(timing*.79+reach*.21+rating-footPenalty,0,1),aggression=style==='loft'?1.25:style==='drive'?1:.45;
 const aimed=aim===0?0:aim*.74,early=progress<.82?-1:1,angle=aimed+early*(1-contact)*.44;
 let from=delivery(d,clamp(progress,.63,.99),pitch);
 // A missed delivery travels through the crease rather than flying off the bat.
 if(missed||err>tolerance*2.8){let w=line<.22,lbw=!w&&line<.48&&d.kind!=='Short ball'&&random()<.27;return {runs:0,w:w||lbw,grade:w?'BOWLED':lbw?'LBW':'MISSED',contact:0,trace:fly({from:delivery(d,.82,pitch),vx:(d.line||0)*.8,vy:.2,vz:-8,pitch,fielding:false})}}
 let edge=contact<.42&&style!=='defence'&&random()<.48;
 let speed=(style==='loft'?28:style==='drive'?26:10)*(.35+.65*contact)*power*(1+rating*.22);
 let elevation=edge?.50:style==='loft'?.50+contact*.12:style==='defence'?.08:.08+(1-contact)*.16;
 let vx=Math.sin(edge?angle+early*1.3:angle)*speed*Math.cos(elevation),vz=Math.cos(edge?angle+early*1.3:angle)*speed*Math.cos(elevation),vy=speed*Math.sin(elevation);
 let trace=fly({from,vx,vy,vz,pitch,fieldSpeed:difficulty==='legend'?6.4:difficulty==='rookie'?4.35:5.15,fieldLayout:o.fieldLayout});
 let w=false,runs=0,grade=contact>.81?'CLEAN CONTACT':edge?'EDGE':contact>.55?'GOOD CONTACT':progress<.82?'EARLY CONTACT':'LATE CONTACT';
 if(trace.boundary){runs=trace.airBoundary?6:4;grade=trace.airBoundary?'CLEAN SIX':'BOUNDARY'}
 else if(trace.interception?.air&&(edge||style==='loft'||contact<.48)){let risk=clamp(.61-contact*.26+(difficulty==='legend'?.12:0),.12,.84);w=random()<risk;grade=w?'CAUGHT':edge?'EDGE DROPPED':'CATCH DROPPED';runs=w?0:1;}
 else if(trace.interception){runs=trace.dist<7?0:trace.dist<21?1:2;}
 else runs=trace.dist<4?0:trace.dist<13?1:trace.dist<26?2:3;
 if(!w&&runs>0&&runs<4&&power>1.12&&contact<.48&&trace.interception&&random()<.18){w=true;runs=Math.max(0,runs-1);grade='RUN OUT'}
 return {runs,w,grade,contact,trace};
}
function bowlAI(o){let {progress,tolerance,type,aim,recent=[],needRate=6,difficulty='pro',skill=70,random=Math.random,pitch='balanced'}=o;let accuracy=clamp(1-Math.abs(progress-.82)/(tolerance*2.9),0,1),repeat=recent.slice(-3).filter(x=>x===type).length,skillBonus=(skill-70)*.003;
 let line=aim*.40+(1-accuracy)*(random()-.5)*1.65;
 if(Math.abs(progress-.82)>.55||Math.abs(line)>1.3)return {runs:1,w:false,wide:true,field:null,grade:'WIDE',line:1.8,dir:aim||1};
 let pressure=clamp((needRate-7)/15,0,.35),adapt=repeat*.065,aiSkill=difficulty==='legend'?.13:difficulty==='rookie'?-.13:0;
 let wicketChance=clamp(.04+accuracy*.20+skillBonus+pressure*.12-adapt-aiSkill,.015,.4),u=random(),dir=aim===0?(random()<.5?-1:1):aim;
 if(u<wicketChance)return {runs:0,w:true,field:null,wide:false,grade:type==='spin'?'LBW':'BOWLED',line,dir};
 let aggression=clamp(.24+pressure+adapt+aiSkill+(1-accuracy)*.32,.08,.85),fieldChance=clamp(.16+accuracy*.18+pressure*.20,.1,.55);
 if(u<wicketChance+fieldChance)return {runs:aggression>.48?4:2,w:false,field:aggression>.42?'throw':'catch',wide:false,grade:'CHANCE',line,dir};
 let v=random(),runs=v<aggression*.19?6:v<aggression*.63?4:v<.61?1:v<.83?2:0;
 return {runs,w:false,field:runs===4?'throw':null,wide:false,grade:accuracy>.8?'ACCURATE':accuracy>.45?'GOOD':'LOOSE',line,dir};
}
g.CricketPhysics={pitches,delivery,duration,fly,point,batting,bowlAI};
})(globalThis);
