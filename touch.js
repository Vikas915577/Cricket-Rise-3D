/* Original touch control math; independent of the DOM. */
(function(g){
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const lengths={short:{label:'Bouncer',land:11.2,bounce:.38},good:{label:'Good length',land:7.1,bounce:.59},full:{label:'Full length',land:3.8,bounce:.73},yorker:{label:'Yorker',land:1.55,bounce:.91}};
const lines={off:{label:'Outside off',value:-.67},middle:{label:'Middle stump',value:0},leg:{label:'Leg stump',value:.53}};
const directions=[-1.5,-.75,0,.75,1.5];
function gesture(dx,dy,elapsed=120){
 const distance=Math.hypot(dx,dy);
 if(distance<18)return null;
 const angle=clamp(dx/Math.max(24,Math.abs(dy)*.65+Math.abs(dx)*.48),-1.5,1.5);
 const aim=directions.reduce((a,b)=>Math.abs(b-angle)<Math.abs(a-angle)?b:a,0);
 const style=dy< -Math.abs(dx)*.48?'loft':dy>Math.abs(dx)*.60?'defence':'drive';
 return {aim,style,power:style==='defence'?.85:clamp(.86+distance/360+Math.max(0,200-elapsed)/2200,.85,1.22),foot:style==='loft'?'auto':Math.abs(dx)>Math.abs(dy)*1.8?'back':'auto'};
}
// Absolute thumb position, with a configurable dead zone and sensitivity.
// Horizontal motion steers the shot; vertical motion selects footwork.
function joystick(dx,dy,radius=46,sensitivity=1){
 const r=Math.max(1,radius),gain=clamp(Number(sensitivity)||1,.6,1.6);
 let x=clamp(dx/r,-1,1),y=clamp(dy/r,-1,1),d=Math.hypot(x,y);
 if(d>1){x/=d;y/=d}
 const scaled=Math.abs(x)<.12?0:Math.sign(x)*clamp((Math.abs(x)-.12)/.88*gain,0,1);
 const aim=Math.round(scaled*10)*.15;
 return {x,y,aim:Math.round(aim*100)/100,foot:y<-.48?'front':y>.48?'back':'auto'};
}
// Client coordinates in the real landscape plane, including a rotated portrait viewport.
function localPoint(rect,x,y,sideways=false){return sideways?{x:y-rect.top,y:rect.right-x,w:rect.height,h:rect.width}:{x:x-rect.left,y:y-rect.top,w:rect.width,h:rect.height}}
function localDelta(dx,dy,sideways=false){return sideways?{x:dy,y:-dx}:{x:dx,y:dy}}
// Normalize a pointer timestamp to the animation clock, rejecting stale events.
function eventClock(timestamp,now){return Number.isFinite(timestamp)&&timestamp>=0&&timestamp<=now&&now-timestamp<=120?timestamp:now}
function timingCue(progress,tolerance){let delta=progress-.82,window=Math.max(.035,tolerance||.09);return Math.abs(delta)<=window?'ready':delta<0?'early':'late'}
function placement(line,length,type,pace,accuracy,random=Math.random){
 let l=lengths[length]||lengths.good,ln=lines[line]||lines.middle;
 const spin=type==='spin',swing=type==='swing',speeds=spin?[78,88,96]:swing?[114,132,139]:[119,136,147];
 const speed=speeds[clamp(Number.isFinite(Number(pace))?Number(pace):1,0,2)]||speeds[1];
 let error=(1-clamp(accuracy,0,1)),land=clamp(l.land+(random()-.5)*4*error,1.1,12.6);
 return {kind:length==='short'?'Short ball':length==='full'||length==='yorker'?'Full delivery':spin?'Spin':swing?'Swing':'Good length',
 line:ln.value+(random()-.5)*2.45*error,land,bounce:l.bounce,speed,seam:(spin?.55:swing?.46:.12)*(ln.value<0?-1:1),label:l.label+' · '+ln.label};
}
function precisePlacement(target,type,pace,accuracy,variation,stamina=100,random=Math.random){
 const x=clamp(target.x,-1,1),y=clamp(target.y,0,1),length=y<.20?'short':y<.50?'good':y<.78?'full':'yorker';
 let d=placement(x<-.28?'off':x>.28?'leg':'middle',length,type,pace,accuracy,random);
 let fatigue=(100-clamp(stamina,0,100))/100,error=1-clamp(accuracy,0,1);
 d.line=x*1.12+(random()-.5)*(1.65*error+fatigue*.35);
 d.land=clamp(11.6-y*10.15+(random()-.5)*(2.8*error+fatigue),1.15,12.4);
 d.speed=Math.round(d.speed-fatigue*(type==='spin'?5:13));
 let v=Number(variation)||0;d.seam=(type==='spin'?.8:type==='swing'?.61:.19)*clamp(v,-1,1);
 d.overstep=accuracy<.15&&random()<.34;
 d.label=(lengths[length].label)+' · '+(x<-.28?'Outside off':x>.28?'Leg side':'Stumps');
 return d;
}
function windowForRun(safeRuns,traceDuration){return {safe:clamp(safeRuns,1,3),deadline:Math.max(1550,Math.min(4900,traceDuration*1100+900)),crossing:760};}
function runOutcome(completed,safe,dived,random=Math.random){if(completed<=safe)return {runs:completed,w:false};return random()<(dived?.22:.68)?{runs:completed-1,w:true}:{runs:completed,w:false}}
g.CricketTouch={gesture,joystick,localPoint,localDelta,eventClock,timingCue,placement,precisePlacement,windowForRun,runOutcome,directions,lengths,lines};
})(globalThis);
