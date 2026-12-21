// Original cricket field player, adapted from MakeHuman; source.zip contains credits.
import * as T from '../vendor/three.module.min.js';
import {solveLimb} from './action-motion.js?v=real30b';
import {GLTFLoader} from './loader.js';
import {rest} from './field-rest.js';
import {loadAppearance,createAppearance} from './appearance.js?v=real30a';
const V=(a)=>new T.Vector3(...a);
const base=Object.fromEntries(Object.entries(rest).map(([k,a])=>[k,V(a)]));
const tmp=new T.Vector3(),tmp2=new T.Vector3(),inv=new T.Matrix4(),iq=new T.Quaternion(),q=new T.Quaternion();
const Y=new T.Vector3(0,-1,0);
let promise;
function load(){
 if(!promise)promise=(async()=>{
  let r=await fetch(new URL('field.bin',import.meta.url));if(!r.ok)throw Error('Field asset unavailable');
  let b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return (await new GLTFLoader().parseAsync(b,'')).scene;
 })();
 return promise;
}
function cloneSkeleton(original){
 const copy=original.clone(true),map=new Map(),old=[],cloned=[];
 original.traverse(o=>old.push(o));copy.traverse(o=>cloned.push(o));
 old.forEach((o,i)=>map.set(o,cloned[i]));
 old.forEach(o=>{
  if(!o.isSkinnedMesh)return;
  let m=map.get(o);m.bind(new T.Skeleton(o.skeleton.bones.map(b=>map.get(b)),o.skeleton.boneInverses),o.bindMatrix);
  m.material=o.material.clone();if(m.material.transparent){m.material.alphaTest=.3;m.material.transparent=false}
  m.frustumCulled=false;m.castShadow=true;m.receiveShadow=false;m.material.side=T.DoubleSide;
 });
 return copy;
}
export async function createFieldFactory(){
 const [original,faceData]=await Promise.all([load(),loadAppearance().catch(()=>null)]);
 return function make(r){
  const oldMeshes=[];r.root.traverse(o=>{if(o.isMesh)oldMeshes.push(o)});
  const oldVisibility=new Map(oldMeshes.map(o=>[o,o.visible]));
  const model=cloneSkeleton(original),bone={},mats={},beards=[];
  model.visible=false;model.position.y=-.074;r.root.add(model);
  model.traverse(o=>{
   if(o.isBone)bone[o.name]=o;
   if(o.isMesh){const k=o.material.name;mats[k]=o.material;if(/beard|moustache/i.test(k))beards.push(o)}
  });
  const appearance=createAppearance(model,faceData);
  const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=224;
  const ink=labelCanvas.getContext('2d'),labelMap=new T.CanvasTexture(labelCanvas);labelMap.colorSpace=T.SRGBColorSpace;
  const shirtLabel=new T.Mesh(new T.PlaneGeometry(.22,.205),new T.MeshBasicMaterial({map:labelMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  shirtLabel.rotation.y=Math.PI;shirtLabel.position.set(0,.18,-.129);bone.Thorax.add(shirtLabel);shirtLabel.visible=r.role!=='umpire';
  // Team-coloured cap with a curved bill; keeper equipment has layered padding.
  let cap,gloveMat=new T.MeshStandardMaterial({color:'#dedbd0',roughness:.8}),gripMat=new T.MeshStandardMaterial({color:'#222933',roughness:.86});
  if(r.role!=='bowler'&&r.role!=='umpire'){
   const capMat=new T.MeshStandardMaterial({color:r.shirt.color.clone(),roughness:.84});
   cap=new T.Group();cap.position.set(0,.212,.025);bone.Head.add(cap);
   const crown=new T.Mesh(new T.SphereGeometry(.104,24,12,0,Math.PI*2,0,Math.PI*.55),capMat);crown.scale.set(1.02,.80,1.13);cap.add(crown);
   // Low, elliptical visor with curved outer edge.
   const bill=new T.Mesh(new T.SphereGeometry(1,24,8),capMat);bill.scale.set(.103,.012,.113);bill.position.set(0,-.003,.08);bill.rotation.x=-.12;cap.add(bill);
   cap.userData.material=capMat;
  }
  if(r.role==='keeper')for(let side of ['R','L']){
   const sign=side==='R'?-1:1,hand=bone['Wrist'+side],shin=bone['Shin'+side];
   const glove=new T.Mesh(new T.CapsuleGeometry(.063,.075,4,12),gloveMat);
   glove.position.set(sign*.034,-.055,.05);glove.rotation.z=sign*.48;hand.add(glove);
   for(let i=0;i<3;i++){let pad=new T.Mesh(new T.BoxGeometry(.09,.022,.05),gripMat);pad.position.set(sign*.034,-.092+i*.035,.098);pad.rotation.z=sign*.48;hand.add(pad);}
   const legpad=new T.Mesh(new T.CapsuleGeometry(.085,.23,5,12),gloveMat);legpad.position.set(0,-.18,.073);legpad.scale.z=.64;shin.add(legpad);
   for(let j=-1;j<2;j++){let rib=new T.Mesh(new T.CapsuleGeometry(.018,.26,3,8),gloveMat);rib.position.set(j*.047,-.18,.126);shin.add(rib);}
  }
  let visible=false,signature='';
  function restore(){
   if(!visible)return;
   model.visible=false;oldMeshes.forEach(o=>{if(!r.fine.includes(o))o.visible=oldVisibility.get(o)});
   r.fine.forEach(o=>o.visible=!!r.near);visible=false;
  }
  const position=o=>o.getWorldPosition(tmp).applyMatrix4(inv).clone();
  const rotation=o=>o.getWorldQuaternion(q).premultiply(iq).clone();
  const direction=(p,o)=>position(o).sub(position(p)).normalize();
  function segment(key,next,anchor,dir){
   const diff=base[next].clone().sub(base[key]),axis=diff.clone().normalize();
   bone[key].position.copy(anchor);bone[key].quaternion.setFromUnitVectors(axis,dir);
   return anchor.clone().addScaledVector(dir,diff.length());
  }
  function update(){
   if(!visible){model.visible=true;visible=true;}oldMeshes.forEach(o=>o.visible=false);
   r.root.updateWorldMatrix(true,true);inv.copy(r.root.matrixWorld).invert();r.root.getWorldQuaternion(iq).invert();
   let body=rotation(r.body),torso=position(r.body);torso.y+=.074;
   bone.Thorax.position.copy(torso);bone.Thorax.quaternion.copy(body);
   bone.Pelvis.position.copy(base.Pelvis).add(torso.clone().sub(base.Thorax));bone.Pelvis.quaternion.copy(body);
   bone.Head.position.copy(base.Head).sub(base.Thorax).applyQuaternion(body).add(torso);
   bone.Head.quaternion.copy(rotation(r.head));
   for(let [i,side] of [[0,'R'],[1,'L']]){
    const a=r.arms[i],l=r.legs[i],shoulder='UpperArm'+side,elbow='Forearm'+side,wrist='Wrist'+side,hip='Thigh'+side,knee='Shin'+side,foot='Boot'+side;
    let anchor=base[shoulder].clone().sub(base.Thorax).applyQuaternion(body).add(torso);
    let desired=position(a.hand);desired.y+=.074;
    const elbowPole=position(a.elbow).sub(position(a.shoulder));
    let [e,h]=solveLimb(anchor,desired,base[elbow].distanceTo(base[shoulder]),base[wrist].distanceTo(base[elbow]),elbowPole);
    segment(shoulder,elbow,anchor,e.clone().sub(anchor).normalize());
    segment(elbow,wrist,e,h.clone().sub(e).normalize());
    bone[wrist].position.copy(h);bone[wrist].quaternion.copy(bone[elbow].quaternion);
    // Keep the skinned boots on the same planted targets as the articulated driver.
    let h0=position(l.hip);h0.y+=.088;
    let desiredFoot=position(l.foot);desiredFoot.y+=.074;
    let [k,end]=solveLimb(h0,desiredFoot,base[knee].distanceTo(base[hip]),base[foot].distanceTo(base[knee]),position(l.knee).sub(position(l.hip)));
    segment(hip,knee,h0,k.clone().sub(h0).normalize());
    segment(knee,foot,k,end.clone().sub(k).normalize());
    bone[foot].position.copy(end);bone[foot].quaternion.copy(rotation(l.foot));
   }
   const id=r.person||{},key=[r.shirt.color.getHex(),r.trousers.color.getHex(),r.trim.color.getHex(),id.id,id.name].join('|');
   if(signature!==key){
    signature=key;appearance.set(id,[r.shirt.color,r.trim.color,r.trousers.color]);
    if(cap)cap.userData.material.color.copy(r.shirt.color);
    const surname=String(id.name||'RISE').split(/\s+/).pop().toUpperCase();
    ink.clearRect(0,0,256,224);ink.fillStyle='#fff6e4';ink.textAlign='center';ink.font='bold 38px sans-serif';ink.fillText(surname,128,42,248);ink.font='bold 162px sans-serif';ink.fillText(String(id.number??(Math.abs(Number(id.id)||0)%99+1)).slice(-2),128,190,235);labelMap.needsUpdate=true;
   }
  }
  return {update,restore,model,appearance};
 }
}
