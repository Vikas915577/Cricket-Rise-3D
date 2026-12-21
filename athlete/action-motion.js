// Original articulated cricket locomotion and action choreography, in metres.
// No scoring or ball physics here; the match clock drives every action.
import * as T from '../vendor/three.module.min.js';
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const V=a=>new T.Vector3(...a), down=new T.Vector3(0,-1,0);
const mix=(a,b,t)=>a.map((x,i)=>Array.isArray(x)?mix(x,b[i],t):x+(b[i]-x)*t);
export function solveLimb(a,target,l1,l2,pole){
 const v=target.clone().sub(a),d=clamp(v.length(),Math.abs(l1-l2)+.002,l1+l2-.002);
 if(v.lengthSq()<1e-9)v.set(0,-1,0);else v.normalize();
 const n=pole.clone().addScaledVector(v,-pole.dot(v));
 if(n.lengthSq()<1e-8){n.set(0,0,1).addScaledVector(v,-v.z);if(n.lengthSq()<1e-8)n.set(1,0,0).addScaledVector(v,-v.x)}
 n.normalize();const x=(l1*l1+d*d-l2*l2)/(2*d);
 return [a.clone().addScaledVector(v,x).addScaledVector(n,Math.sqrt(Math.max(0,l1*l1-x*x))),a.clone().addScaledVector(v,d)];
}
const make=(drop=0,lean=0,turn=0,roll=0,hands=[[-.32,1.02,.12],[.32,1.02,.12]],feet=[[-.15,.035,0],[.15,.035,0]])=>({drop,lean,turn,roll,hands,feet});
const idle=make();
export function blendAction(a,b,k){return make(...mix([a.drop,a.lean,a.turn,a.roll,a.hands,a.feet],[b.drop,b.lean,b.turn,b.roll,b.hands,b.feet],smooth(k)))}
export function walkCycle(distance,pace=1,stop=0,carry=false){
 const t=distance/(pace>.8?2.55:1.96),m=1-smooth(stop),feet=[],hands=[];
 for(let i=0;i<2;i++){
  let sign=i?1:-1,p=((t+i*.5)%1+1)%1,stance=p<.58,phase=stance?p/.58:(p-.58)/.42;
  let z=stance?.47-.94*phase:-.47+.94*smooth(phase),lift=stance?0:.24*Math.sin(Math.PI*phase);
  feet.push([sign*.14,.035+lift*m,z*m*pace]);
  hands.push([sign*.32,1.18+.12*Math.cos(2*Math.PI*p)*m,.13-z*.62*m]);
 }
 if(carry){hands[0]=[-.12,1.06,.28];hands[1]=[.02,1.11,.29]}
 return make(.085-.027*Math.cos(t*Math.PI*4)*m,.19*m,.12*Math.sin(t*2*Math.PI)*m,.035*Math.sin(t*2*Math.PI)*m,hands,feet)
}
const K=(t,d,l,y,r,h,f)=>[t,make(d,l,y,r,h,f)];
// Four independent actions; the common 0.52 frame is release.
const fast=[
 K(0,.08,.20,-.25,0,[[-.28,1.38,.44],[.28,1.12,-.18]],[[-.14,.035,.37],[.14,.12,-.25]]),
 K(.23,.03,-.08,-.60,.08,[[-.20,1.86,.28],[.42,1.16,-.29]],[[-.14,.15,.31],[.14,.035,-.28]]),
 K(.40,.04,-.12,-.44,.14,[[-.24,1.64,.33],[.40,1.72,-.31]],[[-.16,.035,.48],[.14,.06,-.35]]),
 K(.52,.02,.08,.12,-.09,[[-.23,1.10,.20],[.23,2.02,.04]],[[-.16,.035,.38],[.15,.13,-.40]]),
 K(.72,.17,.49,.57,-.12,[[-.40,1.04,-.09],[.14,.91,.43]],[[-.18,.035,.25],[.15,.23,-.42]]),
 K(.88,.10,.26,.22,0,[[-.35,1.15,.19],[.38,1.07,-.06]],[[-.15,.13,-.27],[.15,.035,.37]]),
 [.99,idle]
];
const swing=[
 K(0,.07,.10,-.37,.04,[[-.13,1.59,.32],[.25,1.47,.27]],[[-.16,.035,.27],[.16,.07,-.29]]),
 K(.28,.02,-.07,-.68,.03,[[-.23,1.77,.29],[.31,1.38,-.39]],[[-.15,.12,.35],[.15,.035,-.20]]),
 K(.52,.03,.09,.03,-.04,[[-.24,1.20,.22],[.20,2.02,.08]],[[-.15,.035,.42],[.16,.10,-.39]]),
 K(.74,.13,.31,.42,-.06,[[-.32,1.21,-.12],[.06,1.06,.43]],[[-.15,.035,.16],[.15,.13,-.35]]),
 [1,idle]
];
const leg=[
 K(0,.12,.05,-.27,0,[[-.11,1.31,.30],[.15,1.29,.30]],[[-.15,.035,.20],[.15,.035,-.17]]),
 K(.24,.09,-.01,-.74,.09,[[-.30,1.63,.35],[.48,1.23,-.22]],[[-.16,.10,.25],[.16,.035,-.23]]),
 K(.43,.07,-.02,-.43,.18,[[-.31,1.49,.27],[.59,1.64,-.13]],[[-.16,.035,.29],[.16,.035,-.24]]),
 K(.52,.05,.08,.22,-.12,[[-.26,1.20,.15],[.43,1.97,.08]],[[-.17,.035,.28],[.15,.05,-.17]]),
 K(.75,.09,.19,.76,-.13,[[-.28,1.08,-.12],[.05,1.20,.40]],[[-.15,.035,.16],[.16,.08,.22]]),
 [1,idle]
];
const off=[
 K(0,.06,.03,-.14,0,[[-.15,1.35,.29],[.14,1.36,.29]],[[-.14,.035,.16],[.14,.035,-.16]]),
 K(.29,.05,-.03,-.40,0,[[-.20,1.74,.22],[.23,1.45,-.27]],[[-.14,.09,.20],[.14,.035,-.18]]),
 K(.52,.02,.04,.18,-.03,[[-.22,1.34,.18],[.22,2.04,.14]],[[-.15,.035,.26],[.14,.04,-.15]]),
 K(.75,.08,.21,.41,.03,[[-.24,1.15,-.13],[.12,1.11,.37]],[[-.15,.035,.10],[.14,.06,.18]]),
 [1,idle]
];
export function sampleBowling(style,p,left=false){
 const keys=({swing,leg,off,fast})[style]||fast;let a=keys[0],b=keys[1];
 for(let i=1;i<keys.length;i++){a=keys[i-1];b=keys[i];if(p<=b[0])break}
 const out=blendAction(a[1],b[1],(clamp(p)-a[0])/(b[0]-a[0]));
 if(left){out.turn*=-1;out.roll*=-1;for(const k of ['hands','feet'])out[k]=out[k].reverse().map(([x,y,z])=>[-x,y,z])}
 return out
}
export function fieldAction(kind,t,target=[0,1.1,.42],variant='catch'){
 const p=clamp(t);let dst;
 if(kind==='keeper')return make(.27,.26,0,0,[[-.20,.78,.39],[.20,.78,.39]],[[-.26,.035,.05],[.26,.035,.05]]);
 if(kind==='catch'||kind==='gather'){
  const y=clamp(target[1],kind==='gather'?.21:.88,1.98),low=clamp((1.25-y)*.9,0,.61),x=clamp(target[0],-.29,.29),z=clamp(target[2],.22,.52);
  dst=make(low,.17+low*.65,0,0,[[x-.085,y,z],[x+.085,y,z]],[[-.24,.035,.11],[.25,.035,-.06]]);
  return blendAction(kind==='gather'?fieldAction('keeper',0):idle,dst,.4+.6*smooth(p/.62));
 }
 if(kind==='dive'||kind==='slide'){
  let side=Math.sign(target[0])||1,k=smooth(p/.45)*(1-.30*smooth((p-.65)/.35)),x=.2*side;
  dst=make(kind==='dive'?.68:.50,kind==='dive'?1.04:.49,side*.24,-side*.39,[[x-.11,.44,.48],[x+.11,.44,.52]],[[-.23,.035,-.29],[.20,.10,-.42]]);
  return blendAction(make(.12,.3),dst,k);
 }
 if(kind==='throw'){
  const a=make(.12,.14,-.4,0,[[-.24,1.32,.28],[.46,1.66,-.25]],[[-.18,.035,.22],[.18,.035,-.2]]),b=make(.04,.18,.42,0,[[-.27,1.03,-.05],[.25,1.64,.45]],[[-.18,.035,.35],[.18,.05,-.30]]);
  return p<.45?blendAction(a,b,p/.45):blendAction(b,idle,(p-.45)/.55)
 }
 if(kind==='celebrate'){
  const pump=.5+.5*Math.sin(p*Math.PI*4);
  dst=variant==='wicket'?make(.035,-.08,0,.04,[[-.40,1.79,.10],[.40,1.84+.10*pump,.10]],[[-.17,.035,.06],[.17,.035,-.02]]):make(.06,.03,0,0,[[-.3,1.40,.22],[.40,1.72,.22]],[[-.15,.035,.03],[.15,.035,-.04]]);
  return blendAction(idle,dst,smooth(p/.23)*(1-smooth((p-.72)/.28)))
 }
 return idle
}
export function applyDriver(r,data){
 const {drop,lean,turn,roll,hands,feet}=data;
 r.body.position.set(0,1.15-drop,0);r.body.rotation.set(lean,turn,roll);
 r.head.rotation.set(-lean*.55,-turn*.35,-roll*.45);
 const iq=r.body.quaternion.clone().invert(),body=r.body.position;
 for(let i=0;i<2;i++){
  const sign=i?1:-1,a=r.arms[i],l=r.legs[i],target=V(hands[i]).sub(body).applyQuaternion(iq);
  const [e,w]=solveLimb(a.shoulder.position,target,.27,.28,V([sign*.63,-.2,.7]));
  a.shoulder.quaternion.setFromUnitVectors(down,e.clone().sub(a.shoulder.position).normalize());
  a.elbow.quaternion.setFromUnitVectors(down,w.clone().sub(e).normalize().applyQuaternion(a.shoulder.quaternion.clone().invert()));
  l.hip.position.set(sign*.116,.84-drop,0);
  const [k,f]=solveLimb(l.hip.position,V(feet[i]),.43,.405,V([0,0,1]));
  l.hip.quaternion.setFromUnitVectors(down,k.clone().sub(l.hip.position).normalize());
  l.knee.quaternion.setFromUnitVectors(down,f.clone().sub(k).normalize().applyQuaternion(l.hip.quaternion.clone().invert()));
  l.foot.quaternion.copy(l.hip.quaternion).multiply(l.knee.quaternion).invert();
 }
}
const base={Pelvis:[0,.97,0],Thorax:[0,1.15,.01],Head:[0,1.56,.015],Willow:[-.02748668,1.16439061,.3395637],ThighR:[-.112,.958,0],ShinR:[-.166,.51,.02],BootR:[-.211,.102,.023],UpperArmR:[-.202,1.463,.002],ForearmR:[-.317,1.167,.08],WristR:[-.148,1.221,.257],ThighL:[.112,.958,0],ShinL:[.166,.51,.02],BootL:[.211,.102,.023],UpperArmL:[.202,1.463,.002],ForearmL:[.317,1.145,.08],WristL:[.126,1.119,.257]};
export function applyBatterRun(joint,distance,stop,dive=0){
 const data=walkCycle(distance,1,stop,true),q=new T.Quaternion().setFromEuler(new T.Euler(data.lean+.38*dive,data.turn,data.roll));
 const {feet}=data,drop=data.drop+.24*dive,mid=V(base.Thorax).add(V([0,-drop,0]));
 for(const k of ['Pelvis','Thorax','Head']){const b=joint[k];b.position.copy(V(base[k]).sub(V(base.Thorax)).applyQuaternion(q).add(mid));b.quaternion.copy(k==='Head'?new T.Quaternion().slerp(q,.35):q);b.scale.set(1,1,1)}
 const bat=joint.Willow,ground=smooth(stop)*.7,axis=V([.28,-.22-ground+1.05*dive,-1+2*dive]).normalize();
 bat.position.set(-.015,1.08-ground*.20-.25*dive,.28+ground*.22+.18*dive);bat.quaternion.setFromUnitVectors(V([-.2798189,.9586448,.0519766]),axis);bat.scale.set(1,1,1);
 function pair(a,b,c,start,target,pole,endQ){
  const one=V(base[b]).sub(V(base[a])),two=V(base[c]).sub(V(base[b]));
  const [mid,end]=solveLimb(start,target,one.length(),two.length(),pole);
  joint[a].position.copy(start);joint[b].position.copy(mid);joint[c].position.copy(end);
  joint[a].quaternion.setFromUnitVectors(one.normalize(),mid.clone().sub(start).normalize());
  joint[b].quaternion.setFromUnitVectors(two.normalize(),end.clone().sub(mid).normalize());joint[c].quaternion.copy(endQ||joint[b].quaternion);
  for(const k of [a,b,c])joint[k].scale.set(1,1,1);
 }
 for(let i=0;i<2;i++){
  const s=i?'L':'R',sign=i?1:-1,hip=V(base['Thigh'+s]).add(V([0,-drop,0])),foot=V(feet[i]);foot.y+=.067;
  pair('Thigh'+s,'Shin'+s,'Boot'+s,hip,foot,V([0,0,1]),new T.Quaternion());
  const shoulder=V(base['UpperArm'+s]).sub(V(base.Thorax)).applyQuaternion(q).add(mid),grip=bat.position.clone().addScaledVector(axis,i?-.059:.059);
  const wrist=grip.clone().addScaledVector(shoulder.clone().sub(grip).normalize(),.11);
  pair('UpperArm'+s,'Forearm'+s,'Wrist'+s,shoulder,wrist,V([sign*.8,-.4,.4]));
 }
}
