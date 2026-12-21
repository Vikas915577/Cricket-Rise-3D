// Match model sources, credits and licenses: ./source.zip
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from './loader.js';
import {loadAppearance,createAppearance,playerProfile} from './appearance.js?v=real30a';
import {joints as shotJoints, shots} from './shots.js';
const requestShots=()=>fetch(new URL('shots.bin',import.meta.url)).then(r=>{if(!r.ok)throw Error('Motion data unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}).then(b=>new Int16Array(b));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
let shared;
const loadShared=()=>shared||=(async()=>{
 const response=await fetch(new URL('arjun.bin',import.meta.url));
 if(!response.ok)throw Error('Striker data unavailable');
 const [binary,shotData,faceData]=await Promise.all([new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),requestShots().catch(()=>null),loadAppearance().catch(()=>null)]);
 return {binary,shotData,faceData};
})();
export async function createStriker(scene){
 const {binary,shotData,faceData}=await loadShared();
 const {scene:model,animations}=await new GLTFLoader().parseAsync(binary,'');
 const mixer=new T.AnimationMixer(model),clips=new Map(animations.map(a=>[a.name,mixer.clipAction(a)]));
 let current,signature='',line=0,age=0,lastClock=0;
 const joint={},materials={};
 model.traverse(o=>{
  if(o.isBone)joint[o.name]=o;
  if(!o.isMesh)return;
  o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;
  const m=o.material;materials[m.name]=m;
  if(m.transparent){m.alphaTest=.32;m.transparent=false}
  m.side=T.DoubleSide;
  // Remove the sample surname and number, keeping all panels and front marks.
  if(m.name==='Flame'||m.name==='Ivory'){
   const geo=o.geometry,idx=geo.index,p=geo.attributes.position,keep=[];
   for(let i=0;i<idx.count;i+=3){
    const k=idx.getX(i),y=p.getY(k);
    if(y>1.18&&y<1.495&&p.getZ(k)<-.04&&Math.abs(p.getX(k))<.118)continue;
    keep.push(k,idx.getX(i+1),idx.getX(i+2));
   }
   geo.setIndex(keep)
  }
 });
 const shirt=joint.Thorax,bat=joint.Willow;
 // Fine, low amplitude fabric microstructure on real kit geometry.
 const fabric=document.createElement('canvas');fabric.width=fabric.height=64;
 const fc=fabric.getContext('2d');fc.fillStyle='#888';fc.fillRect(0,0,64,64);fc.fillStyle='#949494';
 for(let y=0;y<64;y+=4)for(let x=y%8;x<64;x+=4)fc.fillRect(x,y,2,2);
 const weave=new T.CanvasTexture(fabric);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(10,10);
 for(const k of ['Midnight','Saffron','Ink'])if(materials[k]){materials[k].bumpMap=weave;materials[k].bumpScale=.004;materials[k].roughness=.83}

 if(!shirt||!bat||clips.size<3)throw Error('Missing batting rig');
 const appearance=createAppearance(model,faceData,{batting:true});
 const c=document.createElement('canvas');c.width=256;c.height=224;
 const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const back=new T.Mesh(new T.PlaneGeometry(.24,.205),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 back.rotation.y=Math.PI;back.position.set(0,.218,-.124);shirt.add(back);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
 const s=shadowCanvas.getContext('2d'),g=s.createRadialGradient(32,32,2,32,32,32);
 g.addColorStop(0,'rgba(0,0,0,.52)');g.addColorStop(1,'rgba(0,0,0,0)');s.fillStyle=g;s.fillRect(0,0,64,64);
 const shadow=new T.Mesh(new T.PlaneGeometry(.92,.82),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;
 model.visible=shadow.visible=false;scene.add(model,shadow);
 function uniform(f){
  let person=f.cast?.[0]||{},kit=f.innings==='bat'?f.kit||['#153355','#ff9431','#101f38']:['#942b32','#ffce85','#461b28'];
  const name=String(person.name||'RISE').trim().split(/\s+/).pop().toUpperCase(),number=String(person.number??person.id??18).slice(-2);
  let sig=[...kit,name,number,person.id].join();if(sig===signature)return;signature=sig;
  const ident=appearance.set(person,kit);
  // Root-scale follows real athlete stature, limited for the fixed cricket rig.
  model.scale.set(ident.width,ident.height/1.86,ident.width);
  ctx.clearRect(0,0,256,224);ctx.fillStyle='#fff5db';ctx.textAlign='center';ctx.font='bold 40px sans-serif';ctx.fillText(name,128,43,245);ctx.font='bold 164px sans-serif';ctx.fillText(number,128,191,223);tex.needsUpdate=true;
 }
 const qa=new T.Quaternion(),qb=new T.Quaternion();
 function sampleBaked(id,t){
  const d=shots[id];if(!shotData||!d)return false;
  current?.stop();current=null;
  let p=clamp(t/d.duration)*(d.frames-1),a=Math.min(d.frames-2,Math.floor(p)),k=p-a;
  for(let i=0;i<shotJoints.length;i++){
   const bone=joint[shotJoints[i]];if(!bone)continue;
   let n=d.offset+(a*16+i)*10,b=n+160;
   const v=(j)=>(shotData[n+j]*(1-k)+shotData[b+j]*k)/8000;
   bone.position.set(v(0),v(1),v(2));
   bone.quaternion.copy(qa.set(shotData[n+3],shotData[n+4],shotData[n+5],shotData[n+6]).normalize().slerp(qb.set(shotData[b+3],shotData[b+4],shotData[b+5],shotData[b+6]).normalize(),k));
   bone.scale.set(v(7),v(8),v(9));
  }
  return true;
 }
 function sample(name,t){
  const next=clips.get(name);
  if(current!==next){current?.stop();current=next;current.play()}
  current.time=Math.min(current.getClip().duration-.001,Math.max(0,t));mixer.update(0)
 }
 // Baked joints are siblings. Add a coordinated grip offset after each sample.
 const gripParts=['Willow','WristR','WristL','ForearmR','ForearmL'];
 const original=new Map();
 const restore=()=>{for(const [o,[p,q]] of original){o.position.copy(p);o.quaternion.copy(q)}original.clear()};
 function remember(o){if(!original.has(o))original.set(o,[o.position.clone(),o.quaternion.clone()]);}
 const spin=new T.Quaternion(),axis=new T.Vector3(1,0,0);
 function show(f,travel,batZ){
  restore();uniform(f);
  const incoming=f.state==='delivery'||f.state==='bowled',follow=f.state==='flight'||f.state==='fielding',running=f.state==='flight'&&f.runAnimation>0;
  const id=f.motionClip||'straight-drive',p=f.progress||0,def=/defen|soft-hands/.test(f.motionClip||'')||f.shotStyle==='defence';
  const dt=clamp(((f.clock||0)-lastClock)/1000,0,.08);lastClock=f.clock||0;
  if(!f.paused)age+=dt;
  let weight=0,t=0;
  const contact=f.contact||[0,.34,.72];
  if(incoming){
   t=.45+Math.min(p,.82)*.94;
   if(f.attacking){t+=.32*ease((p-.60)/.22);weight=ease((p-.55)/.27)}
   else if(p>.82)t-=.43*ease((p-.82)/.18);
   line=clamp(contact[0],-.49,.49)*ease(p/.65)
  }else if(follow&&!running&&!f.miss){
   t=1.54+Math.min(def?1.31:1.98,Math.max(0,f.after)*1.28);weight=1-ease(f.after/.31);
   line=clamp(contact[0],-.49,.49)
  }else line=0;
  const baked=t&&sampleBaked(id,t);
  if(!baked)sample(t?(def?'Forward Defence':'Straight Drive'):'Ready',t||age%1.9);
  model.position.set(.474+line,.048,.22);model.rotation.y=-Math.PI/2;
  if(weight){
   const blade=baked?shots[id].contact:[def?.464:.553,def?.215:.304,def?.473:.494];
   const change=new T.Vector3((contact[2]-.22)/model.scale.x-blade[0],clamp((contact[1]-.048)/model.scale.y-blade[1],-.17,.34),(.474+line-contact[0])/model.scale.z-blade[2]).clampLength(0,.31).multiplyScalar(weight);
   // Two-bone grip correction: elbows follow the wrists without splitting hands from bat.
   remember(bat);bat.position.add(change);
   for(let side of ['R','L']){
    let upper=joint['UpperArm'+side],fore=joint['Forearm'+side],wrist=joint['Wrist'+side];
    if(!upper||!fore||!wrist)continue;
    remember(upper);remember(fore);remember(wrist);
    let a=upper.position,b=fore.position,c=wrist.position;
    const dir1=b.clone().sub(a),dir2=c.clone().sub(b),l1=dir1.length(),l2=dir2.length();
    const dest=c.clone().add(change),v=dest.clone().sub(a),d=clamp(v.length(),.1,l1+l2-.008);v.normalize();
    const pole=dir1.clone().addScaledVector(v,-dir1.dot(v)).normalize();
    const proj=(l1*l1-l2*l2+d*d)/(2*d),bend=Math.sqrt(Math.max(.001,l1*l1-proj*proj));
    b.copy(a).addScaledVector(v,proj).addScaledVector(pole,bend);c.copy(dest);
    upper.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(dir1.normalize(),b.clone().sub(a).normalize()));
    fore.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(dir2.normalize(),c.clone().sub(b).normalize()));
   }
  }
  if(follow&&!running&&!f.miss&&!def&&!baked){
   const loft=f.shotStyle==='loft'||/loft|six|slog/.test(f.motionClip||'');
   const arc=ease(f.after/.23)*(1-ease((f.after-.63)/.61));
   const yaw=clamp(f.aim||0,-1.4,1.4)*arc;
   model.rotation.y-=yaw*.35;
   if(loft){
    remember(bat);bat.rotateZ(.24*arc);
    for(let id of gripParts){
     let o=joint[id];if(!o)continue;
     if(id!=='Willow')remember(o);
     o.position.y+=arc*(id.startsWith('Fore')?.04:.087);
    }
   }
  }
  if(running){
   const progress=f.runAnimation*(f.runCount||1),phase=progress*2*Math.PI*10;
   model.position.set(.66,.048+.054*Math.abs(Math.sin(phase)),batZ);
   model.rotation.y=Math.floor(progress)%2?Math.PI:0;
   for(let [side,sign] of [['R',1],['L',-1]]){
    const thigh=joint['Thigh'+side];if(!thigh)continue;
    const q=spin.setFromAxisAngle(axis,sign*.61*Math.sin(phase));
    for(let part of ['Thigh','Shin','Boot']){
     const o=joint[part+side];remember(o);
     o.position.sub(original.get(thigh)[0]).applyQuaternion(q).add(original.get(thigh)[0]);o.quaternion.premultiply(q);
    }
   }
  }
  model.visible=shadow.visible=true;shadow.position.set(model.position.x,.042,model.position.z+.04);
 }
 function standby(f,x,z,rot,running=false){
  show({...f,cast:[f.cast?.[1]||{}],state:running?'flight':'waiting',runAnimation:running?f.runAnimation:0,miss:true,contact:undefined},0,z);
  model.position.set(x,.048+(running?.025:0),z);model.rotation.y=rot;shadow.position.set(x,.042,z+.04)
 }
 return {show,standby,appearance,shotCount:shotData?Object.keys(shots).length:2,hide(){model.visible=shadow.visible=false},model}
}
