import * as T from './vendor/three.module.min.js';
function init(){
const el=document.getElementById('canvas'), wrap=el.parentElement;
const canvas=document.createElement('canvas');canvas.id='realismCanvas';canvas.setAttribute('aria-label','3D rendered stadium');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none';wrap.insertBefore(canvas,el.nextSibling);
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){window.Cricket3DStatus='Classic graphics · WebGL unavailable';document.getElementById('engineStatus').textContent=window.Cricket3DStatus;canvas.remove();return}
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
const scene=new T.Scene();scene.background=new T.Color('#8eb8d1');scene.fog=new T.FogExp2('#8eb8d1',.0035);const camera=new T.PerspectiveCamera(53,1,.1,240);camera.position.set(-2.6,2.8,-6.4);const look=new T.Vector3(0,1,11);
const light=new T.HemisphereLight('#d7ebff','#60734f',2.0);scene.add(light);const sun=new T.DirectionalLight('#fff0d8',3.0);sun.position.set(-22,45,-12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-24,right:24,top:30,bottom:-30,near:1,far:110});sun.target.position.set(0,0,12);sun.shadow.bias=-.0003;scene.add(sun,sun.target);
const mat=(c,rough=.85,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const cloth=mat('#174b63'),other=mat('#8c2529'),skin=mat('#b87a55'),shoe=mat('#e2e4e2'),dark=mat('#111f2b'),white=mat('#eee8d4'),wood=mat('#c7a273'),steel=mat('#647e89',.38,.45),pad=mat('#e1e4de'),grass=mat('#427d43'),pitch=mat('#c1a87d');
function tex(kind){let c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d'),im=x.createImageData(256,256);let seed=42;for(let i=0;i<65536;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let n=(seed/4294967296-.5)*32, row=i>>8,band=kind==='grass'?((row>>5)%2?8:-6):0;let base=kind==='grass'?[58,110,52]:[175,144,99];for(let j=0;j<3;j++)im.data[i*4+j]=Math.max(0,Math.min(255,base[j]+n+band));im.data[i*4+3]=255;}x.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='grass'?24:1,kind==='grass'?24:8);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;}
grass.map=tex('grass');grass.color.set('#ffffff');pitch.map=tex('pitch');pitch.color.set('#ffffff');
const sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12),caps=new T.CapsuleGeometry(1,1,5,12);
function mesh(parent,geo,m,p,s,cast=false){let q=new T.Mesh(geo,m);q.position.set(...p);q.scale.set(...s);q.castShadow=cast;q.receiveShadow=true;parent.add(q);return q}
function group(parent,p=[0,0,0]){let g=new T.Group();g.position.set(...p);parent.add(g);return g}
function grounded(w,h,z,m,x=0,y=0){return mesh(scene,box,m,[x,y,z],[w,.06,h])}
grounded(140,140,20,grass,0,-.04);grounded(3.1,22.1,10,pitch,0,.01);
function stripe(x,z,w,h){grounded(w,h,z,white,x,.044)}
for(let z of [1.22,18.78])stripe(0,z,4.0,.055);for(let x of [-1.35,1.35]){stripe(x,.8,.055,3);stripe(x,19.2,.055,3)}
let boundary=new T.Mesh(new T.TorusGeometry(43,.10,6,128),white);boundary.rotation.x=Math.PI/2;boundary.position.set(0,.05,20);boundary.scale.y=.92;scene.add(boundary);
const arena=group(scene),local=group(scene),concrete=mat('#6c7d83'),seat=mat('#213849'),rim=mat('#3c515d'),ad=mat('#153042'),gold=mat('#c6a968');
function ring(radius,y,height,m,parent=arena){let obj=mesh(parent,new T.CylinderGeometry(radius,radius,height,96,1,true),m,[0,y,20],[1,1,.92]);obj.material.side=T.DoubleSide;return obj}
for(let i=0;i<12;i++){let r=47+i*.85,y=.6+i*.56;ring(r,y,.54,i%3===0?concrete:seat);let tread=new T.Mesh(new T.RingGeometry(r,r+.83,96),i%3===0?concrete:seat);tread.rotation.x=-Math.PI/2;tread.position.set(0,y+.27,20);tread.scale.y=.92;arena.add(tread);}
ring(59,8,1.5,rim);ring(46.6,.7,1.4,ad);ring(58.8,8.9,.23,gold);
let crowd=new T.InstancedMesh(sphere,mat('#ffffff'),3000),dummy=new T.Object3D(),palette=['#b3bfc2','#53617c','#ac9d74','#314c5f','#a35d42','#ddd4b7','#4a8270'];let n=0;for(let row=0;row<10;row++)for(let j=0;j<300;j++){let a=j/300*Math.PI*2+row*.008,r=47.8+row*.85;dummy.position.set(Math.cos(a)*r,1.3+row*.56,20+Math.sin(a)*r*.92);dummy.scale.set(.13,.28,.13);dummy.updateMatrix();crowd.setMatrixAt(n,dummy.matrix);crowd.setColorAt(n++,new T.Color(palette[(j*7+row*5+j%11)%palette.length]));}arena.add(crowd);
const pole=mat('#75858d'),lamp=mat('#f8f3cf',.4,.1);for(let a of [.35,1.75,3.12,4.5,5.6]){let x=Math.cos(a)*51,z=20+Math.sin(a)*48;mesh(arena,cyl,pole,[x,9,z],[.14,18,.14]);let g=group(arena,[x,18,z]);g.rotation.y=-a+Math.PI/2;mesh(g,box,dark,[0,0,0],[3.6,1.3,.18]);for(let r=0;r<3;r++)for(let j=0;j<7;j++)mesh(g,box,lamp,[-1.47+j*.49,-.4+r*.4,.12],[.39,.28,.08]);}
const tree=mat('#294e35'),building=[mat('#aaa08d'),mat('#8a989d'),mat('#b5a186')];for(let i=0;i<18;i++){let a=i/18*Math.PI*2,r=49,x=Math.cos(a)*r,z=20+Math.sin(a)*r;if(i%3===0){mesh(local,box,building[i%3],[x,1.9,z],[6,3.8,5]);mesh(local,box,dark,[x,4,z],[6.4,.28,5.4]);}else{mesh(local,cyl,wood,[x,1.4,z],[.18,2.8,.18]);mesh(local,sphere,tree,[x,3.3,z],[1.8,2.2,1.7]);}}
for(let z of [0,20]){for(let x of [-.19,0,.19])mesh(scene,cyl,wood,[x,.37,z],[.036,.74,.036],true);mesh(scene,box,wood,[0,.76,z],[.47,.035,.06],true)}
function capsule(parent,m,p,s){return mesh(parent,caps,m,p,s,true)}
function ell(parent,m,p,s){return mesh(parent,sphere,m,p,s,true)}
const torsoGeo=new T.LatheGeometry([[0,-.40],[.19,-.40],[.245,-.28],[.26,-.10],[.31,.12],[.33,.24],[.27,.32],[.105,.39],[0,.39]].map(v=>new T.Vector2(...v)),20);
const ribGeo=new T.BoxGeometry(1,1,1), kneeGeo=new T.CapsuleGeometry(1,1,4,10);
const trim=mat('#c9a76d',.7), rubber=mat('#17212a'), leather=mat('#d5d9d5',.66), hair=mat('#231b19'), seamMat=mat('#a77b44',.6);
const skinTones=['#ad7150','#c18b68','#845234','#d0a17e','#9e6549'].map(c=>mat(c,.93));let rigId=0;
function rig(isBatter=false,team='blue'){
 let id=rigId++,skin=skinTones[id%skinTones.length],root=group(scene), body=group(root,[0,.92,0]),shirt=team==='blue'?cloth:other, trousers=team==='blue'?mat('#17354c'):mat('#452c34');let core=mesh(body,torsoGeo,shirt,[0,.31,0],[1,1,.62],true);
 mesh(body,box,trim,[0,.60,.13],[.18,.035,.035]);mesh(body,box,trim,[0,.025,.15],[.35,.023,.024]);
 for(let i of [-1,1]){let stripe=mesh(body,box,trim,[i*.255,.40,.105],[.055,.32,.028]);stripe.rotation.z=-i*.15;}
 mesh(body,box,white,[.15,.49,.169],[.09,.085,.015]);ell(body,trousers,[0,-.015,0],[.23,.16,.15]);ell(body,skin,[0,.68,0],[.083,.12,.08]);let head=group(body,[0,.79,0]);ell(head,skin,[0,.065,0],[.114,.155,.11]);ell(head,skin,[0,.058,.105],[.035,.041,.027]);ell(head,hair,[0,.143,-.035],[.118,.09,.105]);
 for(let x of [-.109,.109])ell(head,skin,[x,.055,.005],[.027,.043,.022]);
 if(!isBatter){for(let x of [-.043,.043])ell(head,dark,[x,.086,.103],[.013,.009,.008]);ell(head,skin,[0,.006,.075],[.076,.056,.05]);}
 if(isBatter){ell(head,dark,[0,.13,0],[.147,.133,.145]);mesh(head,box,dark,[0,.105,.14],[.29,.03,.15]);for(let y of [0,.043,.086])mesh(head,cyl,steel,[0,y,.14],[.013,.25,.013]).rotation.z=Math.PI/2;for(let x of [-.12,.12]){mesh(head,cyl,steel,[x,.035,.124],[.012,.14,.012]);mesh(head,box,dark,[x,.085,0],[.035,.12,.09]);}
 mesh(head,box,steel,[0,-.015,.11],[.26,.014,.08]);}
 let arms=[],legs=[];
 for(let i of [-1,1]){let shoulder=group(body,[i*.31,.49,0]),upper=capsule(shoulder,shirt,[0,-.13,0],[.075,.105,.08]);let elbow=group(shoulder,[0,-.27,0]);capsule(elbow,skin,[0,-.13,0],[.061,.098,.064]);let hand=group(elbow,[0,-.27,0]);ell(hand,isBatter?leather:skin,[0,-.015,0],[.073,.095,.069]);if(isBatter){for(let k=0;k<3;k++)mesh(hand,box,pad,[-.043+k*.043,-.028,.055],[.032,.105,.025]);mesh(hand,box,trim,[0,.045,.038],[.12,.025,.055]);}arms.push({shoulder,elbow,hand});let hip=group(root,[i*.13,.88,0]);capsule(hip,trousers,[0,-.212,0],[.115,.144,.116]);let knee=group(hip,[0,-.43,0]);capsule(knee,trousers,[0,-.20,0],[.087,.135,.089]);if(isBatter){ell(knee,pad,[0,-.18,.064],[.105,.225,.059]);for(let x of [-.05,0,.05])mesh(knee,box,white,[x,-.19,.115],[.016,.31,.016]);}ell(knee,shoe,[0,-.40,.08],[.10,.065,.17]);mesh(knee,box,rubber,[0,-.449,.075],[.18,.025,.27]);if(isBatter)for(let y of [-.08,-.27])mesh(knee,box,trim,[0,y,.09],[.20,.035,.05]);legs.push({hip,knee});}
 let bat=null;if(isBatter){bat=group(arms[1].hand,[0,-.04,.035]);mesh(bat,cyl,dark,[0,-.13,0],[.025,.26,.025],true);mesh(bat,box,wood,[0,-.56,0],[.108,.60,.043],true);mesh(bat,box,gold,[0,-.49,.025],[.09,.15,.015]);bat.rotation.x=-.45;}
 return {root,body,arms,legs,trousers,shirt,bat,head,detail:isBatter};
}
const batter=rig(true,'blue'),partner=rig(true,'blue'),bowler=rig(false,'red'),keeper=rig(false,'red'),ump=rig(false,'blue'),fields=Array.from({length:8},()=>rig(false,'red'));
const ball=mesh(scene,new T.SphereGeometry(1,20,12),mat('#eee9d2',.48),[0,1,10],[.085,.085,.085],true);
 const seam=new T.Mesh(new T.TorusGeometry(.97,.035,5,24),seamMat);ball.add(seam);seam.rotation.x=Math.PI/2;
 const boardMat=mat('#102631'), boardFrame=mat('#b19a71');
 for(let i=0;i<16;i++){let a=i*Math.PI/8,x=Math.cos(a)*45.9,z=20+Math.sin(a)*42.2;let g=group(arena,[x,.55,z]);g.rotation.y=-a+Math.PI/2;mesh(g,box,boardMat,[0,0,0],[5.5,.78,.13]);mesh(g,box,boardFrame,[0,.42,0],[5.5,.05,.145]);}
 // Lightweight roof canopy segments and aisle structure.
 for(let i=0;i<32;i++){let a=i*Math.PI/16,x=Math.cos(a)*56,z=20+Math.sin(a)*51.5;let g=group(arena,[x,9.3,z]);g.rotation.y=-a+Math.PI/2;mesh(g,box,rim,[0,0,0],[10.3,.12,4.2]);if(i%2===0)mesh(g,box,concrete,[0,-2.8,-1.5],[.24,5.6,.24]);}
 const cameraGoal=new T.Vector3(),focusGoal=new T.Vector3();
function pose(r,kind,t,dir=1){
 let run=kind==='run'||kind==='bowl',swing=kind==='bat'?Math.sin(Math.PI*Math.min(1,t)):0,phase=t*16,step=run?Math.sin(phase)*.65:0;
 const strike=kind==='bat'?Math.min(1,Math.max(0,t)):0;
 r.body.position.y=.92+(run?Math.abs(Math.sin(phase))*.045:kind==='bat'?-.035:0);
 r.body.rotation.set(kind==='bat'?.10-.22*swing:run?.23:0,kind==='bat'?-.64*swing:kind==='bowl'?-.4*Math.sin(t*Math.PI):0,0);
 for(let i=0;i<2;i++){let sign=i?1:-1;let a=r.arms[i],l=r.legs[i];a.shoulder.rotation.set(run?sign*step*.95:kind==='bat'?-0.68-swing*.85:0,0,sign*.12+(kind==='bat'?sign*.20:0));a.elbow.rotation.x=kind==='bat'?-1.12+swing*.65:run?-.82:-.16;l.hip.rotation.x=sign*step+(kind==='bat'?-.11:0);l.knee.rotation.x=run?Math.max(0,-sign*step)*.95:kind==='bat'?.11:0;}
 if(kind==='bat'){r.body.rotation.y=-.20-swing*.80*dir;r.legs[0].hip.rotation.x=-.20-swing*.29;r.legs[0].knee.rotation.x=.32+swing*.27;r.legs[1].knee.rotation.x=.22;r.arms[1].shoulder.rotation.y=-.22-swing*.60*dir;r.arms[0].shoulder.rotation.y=.35+swing*.23*dir;if(r.bat){r.bat.rotation.x=-.70-swing*1.9;r.bat.rotation.z=-.12-swing*.48*dir;}r.head.rotation.y=.20;}
 if(kind==='keeper'){r.body.position.y=.73;r.body.rotation.x=.28;for(let l of r.legs){l.hip.rotation.x=-.55;l.knee.rotation.x=1.05;}for(let a of r.arms){a.shoulder.rotation.x=-.63;a.elbow.rotation.x=-.6;}}
 if(kind==='bowl'){r.arms[1].shoulder.rotation.x=-(Math.PI*2*Math.min(1,t));r.arms[1].elbow.rotation.x=-.1;r.arms[0].shoulder.rotation.x=-1.1*Math.sin(t*Math.PI);r.body.rotation.z=.21*Math.sin(t*Math.PI);}
 if(kind==='catch'){for(let a of r.arms){a.shoulder.rotation.x=-2.0;a.elbow.rotation.x=-.25;}}
}
function place(r,x,z,rot,kind,t){r.root.position.set(x,0,z);r.root.rotation.y=rot;pose(r,kind,t,renderDirection);}
let sizeW=0,sizeH=0,lastFrame=0,avg=16.7,count=0,quality=1.65,active=true,first=true,lastNight=null,renderDirection=1,preset='auto',shadowPreset='high';
 function configure(q){preset=q;quality=q==='low'?1:q==='high'?1.8:1.5;renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality));renderer.shadowMap.enabled=q!=='low';crowd.count=q==='low'?1200:3000;sizeW=0;avg=16.7;lastFrame=0;count=0;}
 configure('auto');
function render(f){if(!active)return false;let w=wrap.clientWidth,h=wrap.clientHeight;if(w<2||h<2)return false;let now=performance.now();if(lastFrame){let dt=now-lastFrame;if(dt<150){avg=avg*.95+dt*.05;if(preset==='auto'&&++count%90===0&&avg>28){quality=Math.max(.85,quality-.20);renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality));crowd.count=avg>38?1200:2100;renderer.shadowMap.enabled=avg<38;sizeW=0}}}lastFrame=now;
 if(w!==sizeW||h!==sizeH){sizeW=w;sizeH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 if(f.night!==lastNight){lastNight=f.night;scene.background.set(f.night?'#14243c':'#8eb8d1');scene.fog.color.copy(scene.background);sun.intensity=f.night?1.6:3;light.intensity=f.night?1.3:2;renderer.toneMappingExposure=f.night?1.3:1.17;}
 arena.visible=!f.localGround;local.visible=f.localGround;cloth.color.set(f.innings==='bat'?(f.colour||'#174b63'):'#8c2529');other.color.set(f.innings==='bat'?'#8c2529':(f.colour||'#174b63'));
 // Uniform materials are shared; swap colours according to the active innings.
 let p=f.progress,swing=f.swing;renderDirection=f.aim||1;
 place(batter,-.56+(f.aim||0)*.11,.4,0,'bat',swing);if(f.shotStyle==='loft')batter.body.rotation.x-=.17*swing;if(f.shotStyle==='defence')batter.body.rotation.x+=.18*swing;place(partner,.7,19.4,Math.PI,'bat',0);
 let moving=['delivery','bowled','aim'].includes(f.state),bz=moving?20.4+Math.max(0,1-p*2)*3:f.state==='waiting'?25-3*(f.runup||0):23;place(bowler,.35,bz,Math.PI,moving?'bowl':f.state==='waiting'?'run':'stand',moving?p:f.runup||0);
 place(keeper,0,-1.55,0,'keeper',0);place(ump,1.8,21.4,Math.PI,'stand',0);
 const spots=[[-15,25],[15,28],[-24,46],[24,46],[-9,50],[9,52],[-5,7],[10,12]];
 fields.forEach((r,i)=>{let [x,z]=spots[i];if(f.state==='fielding'&&i===(f.dir===-1?0:1)){let k=Math.min(1,f.fieldProgress);x+=(f.dir*8-x)*k*.5;z+=(18-z)*k*.5;place(r,x,z,Math.atan2(-x,10-z),'run',k);}else place(r,x,z,Math.atan2(-x,10-z),'stand',0)});
 ball.visible=!!f.ball;if(f.ball){ball.position.set(...f.ball);ball.rotation.x=p*22;ball.rotation.z=p*7;}
 let positions=[[-2.6,2.8,-6.4],[13.8,7.7,-12],[2.5,3.1,29]],targets=[[0,1.0,12],[0,.8,14],[0,.9,6]];
 let desired=cameraGoal.set(...positions[f.cam]),focus=focusGoal.set(...targets[f.cam]);let a=first?1:Math.min(.3,Math.max(.06,(now-(render.last||now))/105));render.last=now;camera.position.lerp(desired,a);look.lerp(focus,a);camera.lookAt(look);first=false;
 renderer.render(scene,camera);canvas.style.display='block';el.style.visibility='hidden';return true
}
function fallback(){canvas.style.display='none';el.style.visibility='visible'}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;fallback();window.Cricket3DStatus='Software fallback';});canvas.addEventListener('webglcontextrestored',()=>{active=true;window.Cricket3DStatus='WebGL 3D'});
window.Cricket3DEngine={render, fallback, configure, get stats(){return {fps:Math.round(1000/avg),pixelRatio:renderer.getPixelRatio(),preset,crowd:crowd.count,shadows:renderer.shadowMap.enabled}}};
window.Cricket3DStatus='WebGL 3D';
}
init();
