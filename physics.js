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
function surface(k){if(typeof k!=='object'||!k)return pitches[k]||pitches.balanced;let p=pitches[k.base]||pitches.balanced,w=clamp(k.wear||0,0,1),dew=clamp(k.dew||0,0,.35);return {...p,restitution:p.restitution*(1-w*.10),grip:clamp(p.grip-w*.06+dew*.09,.5,.95),seam:p.seam*(1+w*.18-dew*.8),roll:p.roll*(1+w*.10-dew*.45)}}
// Ballistic delivery in metre coordinates. The release-to-contact point is
// paced for accessibility by the match clock, without changing flight geometry.
function delivery(d,t,pitch='balanced'){
 const s=surface(pitch),p=clamp(t/.82,0,1.22),startZ=20.25,land=clamp(d.land??6.9,1.15,12.4),contactZ=.72;
 const metres=startZ-contactZ,speed=(d.speed||136)/3.6,flight=metres/speed;
 const bounceT=(startZ-land)/metres*flight,sec=p*flight,releaseY=2.08,g=9.81;
 const initialY=(.085-releaseY+.5*g*bounceT*bounceT)/bounceT,downV=initialY-g*bounceT;
 const post=Math.max(0,sec-bounceT),lift=-downV*s.restitution;
 let y=sec<=bounceT?releaseY+initialY*sec-.5*g*sec*sec:.085+lift*post-.5*g*post*post;
 const seam=(d.seam||0)*s.seam,after=Math.max(0,(sec-bounceT)/flight);
 const x=(d.line||0)*p+seam*Math.sin(Math.PI*Math.min(p,1))+(p>=1?after*seam*.8:after*seam*.8);
 return [x,Math.max(.085,y),startZ-metres*p];
}
function fieldSpots(layout='balanced'){let scale=layout==='boundary'?1.15:layout==='close'?.69:1;return fields.map(([x,z])=>[x*scale,20+(z-20)*scale]);}
function chase(trace,progress,layout='balanced'){
 if(!trace?.points?.length)return null;
 const time=clamp(progress,0,1)*trace.duration,spots=fieldSpots(layout),end=trace.interception?.point||trace.end;
 if(!end)return null;
 let i=trace.interception?.i??spots.reduce((best,v,k)=>Math.hypot(v[0]-end[0],v[1]-end[2])<Math.hypot(spots[best][0]-end[0],spots[best][1]-end[2])?k:best,0);
 const [x,z]=spots[i],dist=Math.hypot(end[0]-x,end[2]-z),speed=trace.fieldSpeed||5.15;
 const k=clamp((time-.18)*speed/Math.max(.1,dist),0,1);
 return {i,x:x+(end[0]-x)*k,z:z+(end[2]-z)*k,heading:Math.atan2(end[0]-x,end[2]-z),action:trace.interception&&progress>.88?(trace.interception.air?'catch':'dive'):k>.02?'run':'stand',t:time};
}
function duration(base,speed){return clamp(base*136/(speed||136),base*.79,base*1.32)}
function insideBoundary(x,z){return (x/43)**2+((z-20)/39)**2<1}
function fly({from,vx,vy,vz,pitch='balanced',fieldSpeed=5.6,fielding=true,fieldLayout='balanced'}){
 const s=surface(pitch),dt=1/60,points=[from.slice()],positions=fieldSpots(fieldLayout);
 let [x,y,z]=from,t=0,bounced=false,boundary=false,airBoundary=false,interception=null;
 for(let i=1;i<=360;i++){t=i*dt;let grounded=y<=.086&&Math.abs(vy)<.20;if(grounded){let v=Math.hypot(vx,vz),newV=Math.max(0,v-s.roll*dt);if(v>0){vx*=newV/v;vz*=newV/v;}vy=0;}else{vy-=9.81*dt;vx*=.998;vz*=.998;}
 x+=vx*dt;y+=vy*dt;z+=vz*dt;
 if(y<=.085){y=.085;if(vy<-.20){vy=-vy*s.restitution;vx*=s.grip;vz*=s.grip;bounced=true;if(vy<.52)vy=0}else vy=0}
 points.push([x,y,z]);
 if(!insideBoundary(x,z)){boundary=true;airBoundary=!bounced&&y>.085;break;}
 if(fielding&&t>.40&&y<2.25&&z>2){let best=-1,bd=Infinity;for(let j=0;j<positions.length;j++){let d=Math.hypot(x-positions[j][0],z-positions[j][1]);if(d<bd){bd=d;best=j;}}if(bd<.72+Math.max(0,t-.18)*fieldSpeed){interception={i:best,t,air:!bounced&&y>.30,point:[x,y,z],speed:Math.hypot(vx,vy,vz)};break;}}
 if(y<=.086&&Math.hypot(vx,vz)<.2&&t>.55)break;
 }
 return {points,fieldSpeed,duration:Math.max(.45,t),boundary,airBoundary,interception,bounced,dist:Math.hypot(x-from[0],z-from[2]),end:[x,y,z]};
}
function point(trace,t){let a=trace?.points;if(!a?.length)return null;let i=clamp(t,0,1)*(a.length-1),j=Math.floor(i),k=Math.min(a.length-1,j+1),f=i-j;return a[j].map((n,v)=>n+(a[k][v]-n)*f)}
function batting(o){
 let {delivery:d,progress,style,aim,power=1,foot='auto',pitch='balanced',tolerance=.09,skill=70,difficulty='pro',missed=false,random=Math.random}=o;
 let ideal=d.kind==='Short ball'?'back':'front',feet=foot==='auto'?ideal:foot,footPenalty=feet===ideal?0:.18;
 const err=Math.abs(progress-.82),line=Math.abs(d.line||0),rating=clamp((skill-65)/100,-.12,.30);
 // A timed swipe swings a swept blade through the reachable contact region.
 // Sample actual delivery coordinates rather than award a preset score.
 const ball=delivery(d,clamp(progress,.68,.96),pitch);
 const reachLimit=1.0+(foot==='auto'?.10:0),heightLimit=d.kind==='Short ball'?1.95:1.52;
 const window=Math.min(.14,Math.max(.048,tolerance*1.45));
 const reach=clamp(1-Math.abs(ball[0])/(reachLimit*1.45),0,1);
 const timing=clamp(1-err/(window*1.65),0,1);
 const contact=clamp(timing*.76+reach*.24+rating-footPenalty,0,1);
 const aimed=aim===0?0:aim*.90,early=progress<.82?-1:1,angle=aimed+early*(1-contact)*.55;
 // Impact begins at the physical batting zone, not at the moment of an early tap.
 const from=delivery(d,.82,pitch);
 if(missed||err>window||Math.abs(ball[0])>reachLimit||from[1]>heightLimit){
   const wicketPoint=delivery(d,.82*(20.25/(20.25-.72)),pitch);
   let w=Math.abs(wicketPoint[0])<.245&&wicketPoint[1]<.82;
   const pitched=delivery(d,.82*(20.25-(d.land??6.9))/(20.25-.72),pitch);
   const padHit=w&&feet==='front'&&from[1]<.78&&Math.abs(from[0])>.115&&Math.abs(from[0])<.32&&pitched[0]<.36;
   const stumped=!w&&d.kind==='Spin'&&feet==='front'&&Math.abs(from[0])>.78&&Math.abs(from[0])<1.20&&random()<.10;
   const dismissal=padHit?'LBW':stumped?'STUMPED':w?'BOWLED':'BEATEN';w=w||stumped;
   const tail=[];for(let i=0;i<=30;i++)tail.push(delivery(d,.82+i*.008,pitch));
   if(w&&!stumped){const hit=tail.findIndex(v=>v[2]<=0);if(hit>=0)tail.splice(hit+1);}
   return {runs:0,w,grade:dismissal,contact:0,trace:{points:tail,duration:.5,dist:0,end:tail.at(-1),boundary:false},missed:true};
 }
 let edge=contact<.47&&style!=='defence'&&random()<.48;
 let speed=(style==='loft'?30:style==='drive'?27:10)*(.35+.65*contact)*power*(1+rating*.22);
 let elevation=edge?.50:style==='loft'?.50+contact*.12:style==='defence'?.08:.08+(1-contact)*.16;
 let vx=Math.sin(edge?angle+early*1.3:angle)*speed*Math.cos(elevation),vz=Math.cos(edge?angle+early*1.3:angle)*speed*Math.cos(elevation),vy=speed*Math.sin(elevation);
 let trace=fly({from,vx,vy,vz,pitch,fieldSpeed:difficulty==='legend'?6.4:difficulty==='rookie'?4.35:5.15,fieldLayout:o.fieldLayout});
 let w=false,runs=0,grade=contact>.81?'CLEAN CONTACT':edge?'EDGE':contact>.55?'GOOD CONTACT':progress<.82?'EARLY CONTACT':'LATE CONTACT';
 if(trace.boundary){runs=trace.airBoundary?6:4;grade=trace.airBoundary?'CLEAN SIX':'BOUNDARY'}
 else if(trace.interception?.air&&(edge||style==='loft'||contact<.48)){let risk=clamp(.90-contact*.20+(difficulty==='legend'?.06:0)-trace.interception.speed*.006,.3,.95);w=random()<risk;grade=w?'CAUGHT':edge?'EDGE DROPPED':'CATCH DROPPED';runs=w?0:1;}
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
g.CricketPhysics={pitches,delivery,duration,fly,point,batting,bowlAI,fieldSpots,chase};
})(globalThis);
