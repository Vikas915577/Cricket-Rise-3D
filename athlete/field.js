// Original cricket field player, adapted from MakeHuman; source.zip contains credits.
import * as T from '../vendor/three.module.min.js';
import {GLTFLoader} from './loader.js';
import {rest} from './field-rest.js';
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
 const original=await load();
 return function make(r){
  const oldMeshes=[];r.root.traverse(o=>{if(o.isMesh)oldMeshes.push(o)});
  const oldVisibility=new Map(oldMeshes.map(o=>[o,o.visible]));
  const model=cloneSkeleton(original),bone={},mats={},beards=[];
  model.visible=false;model.position.y=-.074;r.root.add(model);
  model.traverse(o=>{
   if(o.isBone)bone[o.name]=o;
   if(o.isMesh){const k=o.material.name;mats[k]=o.material;if(/beard|moustache/i.test(k))beards.push(o)}
  });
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
    let e=segment(shoulder,elbow,anchor,direction(a.shoulder,a.elbow));
    let h=segment(elbow,wrist,e,direction(a.elbow,a.hand));
    bone[wrist].position.copy(h);bone[wrist].quaternion.copy(bone[elbow].quaternion);
    // Use the motion rig's actual foot placement, then align knee and thigh to it.
    let h0=position(l.hip);h0.y+=.088;
    let k=segment(hip,knee,h0,direction(l.hip,l.knee));
    let end=segment(knee,foot,k,direction(l.knee,l.foot));
    bone[foot].position.copy(end);bone[foot].quaternion.copy(rotation(l.foot));
   }
   const id=r.person||{},traits=globalThis.CricketMotion?.athlete(id.id||0),key=[r.shirt.color.getHex(),r.trousers.color.getHex(),r.trim.color.getHex(),id.id].join('|');
   if(signature!==key){signature=key;mats.Midnight?.color.copy(r.shirt.color);mats.Saffron?.color.copy(r.trim.color);mats.Ink?.color.copy(r.trousers.color);
    if(traits){mats.Body?.color.set(traits.skin).lerp(new T.Color('#fff'),.58);for(const m of beards)m.visible=traits.beard}
   }
  }
  return {update,restore,model};
 }
}
