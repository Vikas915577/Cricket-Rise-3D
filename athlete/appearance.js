// Morphable professional-cricket characters. Original archetypes; not licensed face scans.
// MakeHuman facial target-derived displacement grid (AGPL-3.0, see source.zip).
import * as T from '../vendor/three.module.min.js';
import {profiles,aliases} from './profiles.js';
import {grid} from './faces-meta.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function hash(s){let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return a>>>0}
export function playerProfile(person={}){
 const name=normalize(person.name),id=aliases[name]??(hash(name||String(person.id??18))%profiles.length);
 const p=profiles[id];return {...p,index:id,key:id,scale:[p.width,p.height/1.86,p.width]};
}
let pending;
export function loadAppearance(){
 if(!pending)pending=(async()=>{
  const r=await fetch(new URL('faces.bin',import.meta.url));if(!r.ok)throw Error('Face shape data unavailable');
  const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  let d=new Int16Array(b),count=grid.shape.reduce((p,n)=>p*n,1)*3;
  if(d.length!==count*grid.names.length)throw Error('Face grid corrupt');
  return {d,count};
 })();
 return pending;
}
const [nx,ny,nz]=grid.shape;
const mixed=new Float32Array(nx*ny*nz*3);
function blend(data,p){
 mixed.fill(0);
 if(!data)return;
 for(let f=0;f<p.face.length;f++){
  let k=p.face[f]/100000,start=f*data.count;
  for(let i=0;i<mixed.length;i++)mixed[i]+=data.d[start+i]*k;
 }
}
function shiftAt(x,y,z,target){
 target[0]=target[1]=target[2]=0;
 if(y<grid.min[1]||y>grid.max[1])return target;
 const a=clamp((x-grid.min[0])/(grid.max[0]-grid.min[0])*(nx-1),0,nx-1.001),b=clamp((y-grid.min[1])/(grid.max[1]-grid.min[1])*(ny-1),0,ny-1.001),c=clamp((z-grid.min[2])/(grid.max[2]-grid.min[2])*(nz-1),0,nz-1.001);
 let ix=a|0,iy=b|0,iz=c|0,fx=a-ix,fy=b-iy,fz=c-iz;
 for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++)for(let dz=0;dz<2;dz++){
  let w=(dx?fx:1-fx)*(dy?fy:1-fy)*(dz?fz:1-fz),i=(((ix+dx)*ny+iy+dy)*nz+iz+dz)*3;
  target[0]+=w*mixed[i];target[1]+=w*mixed[i+1];target[2]+=w*mixed[i+2];
 }
 for(let d=0;d<3;d++)target[d]=clamp(target[d],-.019,.019);
 return target;
}
const words=new Set(['Body','short01','Full_beard','Moustache','Brows','Low-Poly','Midnight','Saffron','Ink']);
let micro=null;
function pores(){
 if(micro)return micro;
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 let seed=1942;ctx.fillStyle='#828282';ctx.fillRect(0,0,128,128);
 for(let i=0;i<1900;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed&127,y=(seed>>>7)&127,v=110+(seed>>>14)%35;ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1)}
 micro=new T.CanvasTexture(c);micro.wrapS=micro.wrapT=T.RepeatWrapping;micro.repeat.set(10,10);return micro;
}
function knit(){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#808080';ctx.fillRect(0,0,96,96);
 for(let y=0;y<96;y+=4)for(let x=0;x<96;x+=4){ctx.fillStyle=(x+y)%8?'#929292':'#6f6f6f';ctx.fillRect(x+(y%8?1:0),y,2,3)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(16,16);return t;
}
let clothMap=null;
export function createAppearance(model,data,{batting=false}={}){
 const meshes=[],gear=[];
 model.traverse(o=>{
  if(!o.isMesh)return;
  if(batting&&['Flame','Marine','Carbon','Champagne'].includes(o.material?.name)){
   o.material=o.material.clone();gear.push({o,name:o.material.name,section:o.parent.name});
  }
  if(!words.has(o.material?.name))return;
  const name=o.material.name,g=o.geometry.clone();o.geometry=g;o.material=o.material.clone();
  const pos=g.attributes.position;
  if(name==='Body'){
   o.material.roughness=.73;o.material.metalness=0;o.material.bumpMap=pores();o.material.bumpScale=.0015;o.material.vertexColors=true;
  }
  if(name==='Midnight'||name==='Saffron'||name==='Ink'){clothMap ||= knit();o.material.bumpMap=clothMap;o.material.bumpScale=.0028;o.material.roughness=.87;}
  if(/beard|moustache|short01/i.test(name)){o.material.roughness=.92;o.material.metalness=0;o.material.alphaTest=.31;o.material.transparent=false;}
  meshes.push({o,name,g,rest:pos.array.slice(),index:g.index?.array.slice(),norm:g.attributes.normal?.array.slice()});
 });
 let identity=null,key='';
 function set(person,palette){
  const p=playerProfile(person),sig=[p.index,...(palette||[]).map(v=>v?.isColor?v.getHexString():v)].join('|');
  if(sig===key)return p;key=sig;identity=p;blend(data,p);
  const shift=[0,0,0];
  if(palette)for(const {o,name,section} of gear){
   // Kit and helmet accents follow the selected team. The wooden blade is unchanged.
   if(name==='Flame')o.material.color.set(palette[1]);
   if(name==='Marine')o.material.color.set(palette[0]);
   if(name==='Carbon')o.material.color.set(palette[2]).multiplyScalar(.7);
   if(name==='Champagne'&&section==='Helmet')o.material.color.set(palette[1]);
  }
  for(const {o,name,g,rest,index,norm} of meshes){
   const m=o.material,a=g.attributes.position.array,isHead=/short01|beard|moustache|Brows|Low-Poly/.test(name),skin=name==='Body',fabric=['Midnight','Saffron','Ink'].includes(name);
   if(fabric&&palette)m.color.set(palette[['Midnight','Saffron','Ink'].indexOf(name)]);
   if(skin)m.color.setRGB(...p.skin);
   if(name==='short01'){m.color.setRGB(...(p.index===2?[.15,.14,.13]:p.index===7||p.index===9||p.index===10||p.index===17?[.26,.18,.12]:[.115,.09,.07]));}
   if(name==='Full_beard'||name==='Moustache'){m.color.setRGB(...(p.index===2?[.21,.20,.19]:p.index===7||p.index===9||p.index===10||p.index===17?[.32,.22,.14]:[.13,.10,.083]));o.visible=name==='Full_beard'?['full','boxed','goatee'].includes(p.beard):['full','boxed','goatee','moustache'].includes(p.beard);}
   const color=skin?new Float32Array(rest.length):null;
   for(let i=0;i<a.length;i+=3){
    let x=rest[i],y=rest[i+1],z=rest[i+2],xx=x,yy=y,zz=z;
    if((isHead||skin)&&y>1.48){shiftAt(x,y,z,shift);xx+=shift[0];yy+=shift[1];zz+=shift[2];}
    if(name==='short01'){
     // Sculpt real geometric variations of the original hair volume.
     let crown=smooth(1.738,1.849,y),sides=smooth(.038,.085,Math.abs(x)),lift=p.hair[0],sweep=p.hair[1],fade=p.hair[2];
     yy+=(Math.max(0,lift)*.043+.003)*crown;
     // Keep cap-less hair above the scalp on short and faded styles.
     yy+=.004*sides*smooth(1.67,1.80,y);
     xx+=sweep*.029*crown*(1-sides*.25)+x*fade*.035*sides;
     zz+=sweep*.013*crown;
    }
    if(name==='Brows'){yy-=(y-1.744)*(.18+.08*(p.index%3));}
    if((fabric||skin)&&y<1.48&&y>1.015){
     // Fit the clothing and torso together; fade to preserve hand and neck attachments.
     const center=1-smooth(.20,.32,Math.abs(x)),chest=smooth(1.04,1.26,y)*(1-smooth(1.40,1.51,y));
     xx+=x*p.chest*.16*chest*center;zz+=z*p.chest*.48*chest*center;
    }
    a[i]=xx;a[i+1]=yy;a[i+2]=zz;
    if(skin){
     let k=1;
     if(p.beard==='stubble'||p.beard==='goatee'||p.beard==='boxed'){
      let jaw=smooth(1.593,1.62,y)*(1-smooth(1.688,1.718,y))*smooth(.07,.13,z);
      let mouth=(1-smooth(.032,.043,Math.abs(x)))*smooth(1.645,1.657,y)*(1-smooth(1.665,1.675,y));
      let fade=p.beard==='stubble'?.44:p.beard==='goatee'?.28:.15;
      k-=fade*jaw*(1-mouth);
     }
     // Small low-frequency skin colour differences instead of a flat plastic tint.
     let noise=.013*Math.sin(x*651+y*419+z*291),cheek=smooth(1.66,1.705,y)*(1-smooth(1.72,1.75,y))*smooth(.025,.044,Math.abs(x))*smooth(.08,.13,z);
     color[i]=clamp(k+noise+cheek*.018,.45,1);color[i+1]=clamp(k+noise-cheek*.028,.45,1);color[i+2]=clamp(k+noise-cheek*.035,.45,1);
    }
   }
   g.attributes.position.needsUpdate=true;
   if(skin)g.setAttribute('color',new T.BufferAttribute(color,3));
   if(name==='Full_beard'&&index){
    if(p.beard==='goatee'||p.beard==='boxed'){
     let keep=[];for(let i=0;i<index.length;i+=3){
      let ii=[index[i]*3,index[i+1]*3,index[i+2]*3],x=ii.reduce((s,n)=>s+Math.abs(rest[n]),0)/3,y=ii.reduce((s,n)=>s+rest[n+1],0)/3;
      if(p.beard==='goatee'?x<.041&&y<1.675:y<1.704-.16*x)keep.push(index[i],index[i+1],index[i+2]);
     }g.setIndex(keep);
    }else g.setIndex(new T.BufferAttribute(index.slice(),1));
   }
   // Recalculate surface normals only for deformed face/body geometry. Preserve leaf normals on hair cards.
   if(name==='Body'||fabric){g.computeVertexNormals();let dst=g.attributes.normal.array;if(norm)for(let i=0;i<dst.length;i+=3){if(rest[i+1]<1.48&&Math.abs(rest[i])>.26){dst[i]=norm[i];dst[i+1]=norm[i+1];dst[i+2]=norm[i+2]}}g.attributes.normal.needsUpdate=true;}
   g.computeBoundingSphere();
  }
  return p;
 }
 return {set,get profile(){return identity},count:profiles.length};
}
