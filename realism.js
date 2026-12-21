import * as T from './vendor/three.module.min.js';
import {applyDriver,walkCycle,sampleBowling,fieldAction,smooth,clamp,blendAction} from './athlete/action-motion.js?v=real30b';
import {playerProfile} from './athlete/appearance.js?v=real30a';
function init(){
const el=document.getElementById('canvas'), wrap=el.parentElement;
const canvas=document.createElement('canvas');canvas.id='realismCanvas';canvas.setAttribute('aria-label','3D rendered stadium');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none';wrap.insertBefore(canvas,el.nextSibling);
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){window.Cricket3DStatus='Software 3D · WebGL unavailable';document.getElementById('engineStatus').textContent=window.Cricket3DStatus;canvas.remove();return}
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
const scene=new T.Scene();scene.background=new T.Color('#8eb8d1');scene.fog=new T.FogExp2('#8eb8d1',.0035);const camera=new T.PerspectiveCamera(53,1,.1,240);camera.position.set(-2.6,2.8,-6.4);const look=new T.Vector3(0,1,11);
const light=new T.HemisphereLight('#c9e1fa','#5e6950',1.55);scene.add(light);const sun=new T.DirectionalLight('#fff0d8',3.0);sun.position.set(-22,45,-12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-24,right:24,top:30,bottom:-30,near:1,far:110});sun.target.position.set(0,0,12);sun.shadow.bias=-.0003;scene.add(sun,sun.target);
const fill=new T.DirectionalLight('#cbe8ff',.55);fill.position.set(17,12,26);scene.add(fill);
const mat=(c,rough=.85,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const cloth=mat('#174b63'),other=mat('#8c2529'),skin=mat('#b87a55'),shoe=mat('#e2e4e2'),dark=mat('#111f2b'),white=mat('#eee8d4'),wood=mat('#c7a273'),steel=mat('#647e89',.38,.45),pad=mat('#e1e4de'),grass=mat('#427d43'),pitch=mat('#c1a87d');
function tex(kind){
 let c=document.createElement('canvas');const n=512;c.width=c.height=n;let ctx=c.getContext('2d'),im=ctx.createImageData(n,n),seed=12872,grass=kind==='grass';
 for(let i=0;i<n*n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  let y=i>>9,x=i&511,r=seed/4294967296-.5;
  let m=Math.sin(x*.043+y*.021)*3.2+Math.cos(y*.087-x*.039)*2.3;
  let grain=grass?r*27+Math.sin(x*2.42+y*.84)*4.4+m:r*21+m+Math.sin(y*.37+x*.065)*3;
  let base=grass?[71,114,50]:[187,159,114];
  for(let j=0;j<3;j++)im.data[i*4+j]=Math.max(0,Math.min(255,base[j]+grain));im.data[i*4+3]=255;
 }
 ctx.putImageData(im,0,0);
 if(!grass){
  ctx.strokeStyle='rgba(85,64,40,.21)';ctx.lineWidth=.7;
  for(let i=0;i<44;i++){let x=(i*71)%512,y=(i*139)%512;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3*Math.sin(i),y+11+i%17);ctx.stroke();}
 }
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(grass?45:1,grass?45:8);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
}
grass.map=tex('grass');grass.bumpMap=grass.map;grass.bumpScale=.009;grass.color.set('#ffffff');pitch.map=tex('pitch');pitch.bumpMap=pitch.map;pitch.bumpScale=.015;pitch.color.set('#ffffff');
const sphere=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12),caps=new T.CapsuleGeometry(1,1,5,12);
function mesh(parent,geo,m,p,s,cast=false){let q=new T.Mesh(geo,m);q.position.set(...p);q.scale.set(...s);q.castShadow=cast;q.receiveShadow=true;parent.add(q);return q}
function group(parent,p=[0,0,0]){let g=new T.Group();g.position.set(...p);parent.add(g);return g}
function grounded(w,h,z,m,x=0,y=0){return mesh(scene,box,m,[x,y,z],[w,.06,h])}
grounded(140,140,20,grass,0,-.04);
 const mowed=grass.clone();mowed.color.set('#dce9d1');const mowing=new T.InstancedMesh(box,mowed,14),mm=new T.Matrix4();
 for(let i=0;i<14;i++){mm.makeScale(5,.002,140);mm.setPosition(-67.5+i*10,-.008,20);mowing.setMatrixAt(i,mm);}mowing.receiveShadow=true;scene.add(mowing);
 grounded(3.1,22.1,10,pitch,0,.01);
const wornCanvas=document.createElement('canvas');wornCanvas.width=256;wornCanvas.height=512;const wc=wornCanvas.getContext('2d'),wear=wc.createRadialGradient(128,256,4,128,256,128);wear.addColorStop(0,'rgba(110,77,47,.28)');wear.addColorStop(.6,'rgba(118,92,54,.13)');wear.addColorStop(1,'rgba(118,92,54,0)');wc.fillStyle=wear;wc.fillRect(0,0,256,512);const wornTex=new T.CanvasTexture(wornCanvas);const worn=new T.MeshBasicMaterial({map:wornTex,transparent:true,depthWrite:false});
 for(let z of [1,19]){let m=new T.Mesh(new T.PlaneGeometry(2.85,4),worn);m.rotation.x=-Math.PI/2;m.position.set(0,.041,z);scene.add(m)}
 function stripe(x,z,w,h){grounded(w,h,z,white,x,.044)}
for(let z of [1.22,18.78])stripe(0,z,4.0,.055);for(let x of [-1.35,1.35]){stripe(x,.8,.055,3);stripe(x,19.2,.055,3)}
let boundary=new T.Mesh(new T.TorusGeometry(43,.10,6,128),white);boundary.rotation.x=Math.PI/2;boundary.position.set(0,.05,20);boundary.scale.y=.92;scene.add(boundary);
const arena=group(scene),local=group(scene),concrete=mat('#6c7d83'),seat=mat('#213849'),rim=mat('#3c515d'),ad=mat('#153042'),gold=mat('#c6a968');
function ring(radius,y,height,m,parent=arena){let obj=mesh(parent,new T.CylinderGeometry(radius,radius,height,96,1,true),m,[0,y,20],[1,1,.92]);obj.material.side=T.DoubleSide;return obj}
for(let i=0;i<12;i++){let r=47+i*.85,y=.6+i*.56;ring(r,y,.54,i%3===0?concrete:seat);let tread=new T.Mesh(new T.RingGeometry(r,r+.83,96),i%3===0?concrete:seat);tread.rotation.x=-Math.PI/2;tread.position.set(0,y+.27,20);tread.scale.y=.92;arena.add(tread);}
ring(59,8,1.5,rim);ring(46.6,.7,1.4,ad);ring(58.8,8.9,.23,gold);
let crowd=new T.InstancedMesh(new T.SphereGeometry(1,6,4),mat('#ffffff'),3000),dummy=new T.Object3D(),palette=['#b3bfc2','#53617c','#ac9d74','#314c5f','#a35d42','#ddd4b7','#4a8270'];let n=0;for(let row=0;row<10;row++)for(let j=0;j<300;j++){let a=j/300*Math.PI*2+row*.008,r=47.8+row*.85;dummy.position.set(Math.cos(a)*r,1.3+row*.56,20+Math.sin(a)*r*.92);dummy.scale.set(.13,.28,.13);dummy.updateMatrix();crowd.setMatrixAt(n,dummy.matrix);crowd.setColorAt(n++,new T.Color(palette[(j*7+row*5+j%11)%palette.length]));}arena.add(crowd);
const bloom=document.createElement('canvas');bloom.height=bloom.width=128;
const bg=bloom.getContext('2d'),glow=bg.createRadialGradient(64,64,1,64,64,64);
glow.addColorStop(0,'rgba(255,252,225,.86)');glow.addColorStop(.32,'rgba(255,211,160,.25)');glow.addColorStop(1,'rgba(255,190,120,0)');bg.fillStyle=glow;bg.fillRect(0,0,128,128);
const glowMaterial=new T.SpriteMaterial({map:new T.CanvasTexture(bloom),blending:T.AdditiveBlending,transparent:true,depthWrite:false});
const pole=mat('#75858d'),lamp=mat('#f8f3cf',.4,.1);for(let a of [.35,1.75,3.12,4.5,5.6]){let x=Math.cos(a)*51,z=20+Math.sin(a)*48;mesh(arena,cyl,pole,[x,9,z],[.14,18,.14]);let g=group(arena,[x,18,z]);g.rotation.y=-a-Math.PI/2;let halo=new T.Sprite(glowMaterial);halo.scale.set(10,7,1);halo.position.z=.33;g.add(halo);mesh(g,box,dark,[0,0,0],[3.6,1.3,.18]);for(let r=0;r<3;r++)for(let j=0;j<7;j++)mesh(g,box,lamp,[-1.47+j*.49,-.4+r*.4,.12],[.39,.28,.08]);}
const tree=mat('#294e35'),building=[mat('#aaa08d'),mat('#8a989d'),mat('#b5a186')];for(let i=0;i<18;i++){let a=i/18*Math.PI*2,r=49,x=Math.cos(a)*r,z=20+Math.sin(a)*r;if(i%3===0){mesh(local,box,building[i%3],[x,1.9,z],[6,3.8,5]);mesh(local,box,dark,[x,4,z],[6.4,.28,5.4]);}else{mesh(local,cyl,wood,[x,1.4,z],[.18,2.8,.18]);mesh(local,sphere,tree,[x,3.3,z],[1.8,2.2,1.7]);}}
for(let z of [0,20]){for(let x of [-.19,0,.19])mesh(scene,cyl,wood,[x,.37,z],[.036,.74,.036],true);mesh(scene,box,wood,[0,.76,z],[.47,.035,.06],true)}
function capsule(parent,m,p,s){return mesh(parent,caps,m,p,s,true)}
function ell(parent,m,p,s){return mesh(parent,sphere,m,p,s,true)}
// Elliptical sculpted ring surfaces: independent width/depth and anatomical profiles.
function sculpt(rings,segments=20,skinned=false,joint=0,blend=.09){
 const positions=[],uvs=[],indices=[],skinIndices=[],skinWeights=[];
 for(let i=0;i<rings.length;i++){const [y,rx,rz,cx=0,cz=0]=rings[i];for(let j=0;j<=segments;j++){let a=j/segments*Math.PI*2;positions.push(cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz);uvs.push(j/segments,i/(rings.length-1));if(skinned){let w=Math.max(0,Math.min(1,(joint-y+blend)/(2*blend)));skinIndices.push(0,1,0,0);skinWeights.push(1-w,w,0,0);}}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){let a=i*(segments+1)+j,b=a+segments+1;if(rings[0][0]<rings[rings.length-1][0])indices.push(a,b,a+1,a+1,b,b+1);else indices.push(a,a+1,b,a+1,b+1,b);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
 if(skinned){geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));}
 return geo;
}
const torsoGeo=sculpt([[-.28,.01,.01],[-.26,.182,.113],[-.19,.222,.138],[-.08,.234,.149],[.05,.245,.145],[.17,.273,.165],[.29,.303,.172],[.39,.302,.151],[.46,.25,.131],[.49,.13,.103],[.5,.095,.083],[.51,.01,.01]],24);
const armGeo=sculpt([[.04,.01,.01],[.025,.082,.083],[-.045,.086,.083],[-.12,.073,.069],[-.21,.061,.061],[-.27,.059,.055],[-.32,.067,.063],[-.40,.055,.053],[-.49,.04,.04],[-.55,.037,.035],[-.56,.005,.005]],14,true,-.27,.075);
const legGeo=sculpt([[.03,.01,.01],[0,.109,.115],[-.12,.117,.119],[-.25,.10,.105],[-.36,.079,.084],[-.43,.079,.083],[-.49,.075,.087],[-.58,.079,.083],[-.69,.068,.067],[-.82,.044,.047],[-.86,.042,.043],[-.88,.005,.005]],16,true,-.43,.095);
const sleeveGeo=sculpt([[.03,.01,.01],[.02,.094,.093],[-.03,.10,.095],[-.09,.089,.085],[-.16,.078,.077],[-.18,.077,.076]],16);
const headGeo=sculpt([[-.083,.005,.005],[-.075,.049,.055,0,.008],[-.045,.077,.079,0,.01],[.001,.099,.095],[.05,.104,.108],[.105,.098,.102],[.145,.071,.083],[.163,.038,.04],[.169,.005,.005]],24);
const trim=mat('#c9a76d',.7), rubber=mat('#17212a'), leather=mat('#d5d9d5',.66), hair=mat('#231b19'), seamMat=mat('#a77b44',.6);
cloth.roughness=.89;other.roughness=.89;
function weave(){let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),im=x.createImageData(128,128);for(let i=0;i<16384;i++){let row=i>>7,col=i&127,n=124+15*Math.sin(col*2.4)*Math.sin(row*2.7)+8*Math.sin(i*12.9898);for(let j=0;j<3;j++)im.data[i*4+j]=n;im.data[i*4+3]=255;}x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,6);return t;}
const fabric=weave();cloth.bumpMap=fabric;other.bumpMap=fabric;cloth.bumpScale=other.bumpScale=.012;
const trousersBlue=mat('#174052'),trousersRed=mat('#4d2831');for(const m of [trousersBlue,trousersRed]){m.bumpMap=fabric;m.bumpScale=.008;}
const skinTones=['#ad7150','#c18b68','#845234','#d0a17e','#9e6549'].map(c=>mat(c,.84));let rigId=0;
const shoeGeo=sculpt([[-.055,.078,.130,0,.04],[-.034,.094,.162,0,.065],[.018,.093,.159,0,.06],[.05,.069,.13,0,.045],[.079,.043,.074,0,.02],[.085,.005,.005]],18);
const bladeShape=new T.Shape();bladeShape.moveTo(-.046,-.18);bladeShape.lineTo(-.055,-.68);bladeShape.quadraticCurveTo(-.055,-.81,0,-.82);bladeShape.quadraticCurveTo(.055,-.81,.055,-.68);bladeShape.lineTo(.046,-.18);bladeShape.closePath();
const bladeGeo=new T.ExtrudeGeometry(bladeShape,{depth:.024,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.009});
function bone(parent,pos){let b=new T.Bone();b.position.set(...pos);parent.add(b);return b;}
function skinMesh(parent,geometry,material,b1,b2){let m=new T.SkinnedMesh(geometry,material);m.position.copy(b1.position);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;parent.add(m);parent.updateWorldMatrix(true,false);b1.updateMatrixWorld(true);m.updateMatrixWorld(true);m.bind(new T.Skeleton([b1,b2]));return m;}
const homeTrim=mat('#d8bf83'),awayTrim=mat('#ffc990'),iris=mat('#34221a'),helmet=mat('#102235',.38,.23);
function rig(isBatter=false,team='blue',role='field'){
 let id=rigId++,skin=skinTones[id%skinTones.length].clone(),trim=team==='blue'?homeTrim:awayTrim,root=group(scene),body=group(root,[0,1.15,0]),shirt=team==='blue'?cloth:other,trousers=team==='blue'?trousersBlue:trousersRed;
 if(role==='umpire'){shirt=white;trousers=dark;}root.scale.setScalar(1);let core=mesh(body,torsoGeo,shirt,[0,0,0],[1,1,1],true);
 mesh(body,box,trim,[0,.423,.12],[.18,.026,.025]);mesh(body,box,trim,[0,-.245,.116],[.36,.02,.012]);
 for(let i of [-1,1]){let stripe=mesh(body,box,trim,[i*.233,.12,.127],[.038,.43,.024]);stripe.rotation.z=-i*.12;}
 mesh(body,box,white,[.13,.32,.171],[.075,.075,.012]);ell(body,trousers,[0,-.265,0],[.205,.12,.12]);
 ell(body,skin,[0,.53,0],[.071,.10,.07]);let head=group(body,[0,.635,0]);mesh(head,headGeo,skin,[0,0,0],[1,1,1],true);ell(head,skin,[0,.025,.104],[.025,.033,.025]);ell(head,hair,[0,.122,-.025],[.105,.065,.093]);
 for(let x of [-.105,.105])ell(head,skin,[x,.013,.004],[.022,.041,.022]);
 let crown=ell(head,hair,[.006,.137,-.016],[.107,.066,.104]),beard=ell(head,hair,[0,-.048,.023],[.081,.044,.073]);
 for(let side of [-1,1]){
 let x=.038*side;
 ell(head,skin,[side*.051,-.004,.077],[.037,.034,.022]);
 ell(head,white,[x,.047,.099],[.017,.006,.005]);ell(head,iris,[x,.047,.104],[.006,.006,.003]);
 let brow=ell(head,hair,[x,.061,.10],[.024,.004,.006]);brow.rotation.z=.12*side;
 let piping=mesh(body,box,trim,[side*.201,.045,-.095],[.019,.43,.012]);piping.rotation.z=-side*.11;
 let ep=mesh(body,box,trim,[side*.19,.406,-.102],[.161,.024,.022]);ep.rotation.z=-side*.28;
 if(isBatter){ell(head,helmet,[side*.107,.034,-.005],[.024,.082,.058]);ell(head,steel,[side*.128,.031,.006],[.004,.018,.018]);}
 }
 let collar=mesh(body,new T.TorusGeometry(.11,.014,6,24),trim,[0,.479,0],[1,1,1]);collar.rotation.x=Math.PI/2;
 const badge=mesh(body,new T.PlaneGeometry(.285,.228),new T.MeshBasicMaterial({transparent:true,depthWrite:false}),[0,.166,-.173],[1,1,1]);badge.rotation.y=Math.PI;
 const print=document.createElement('canvas');print.width=256;print.height=192;let ink=print.getContext('2d');badge.material.map=new T.CanvasTexture(print);badge.material.map.colorSpace=T.SRGBColorSpace;
 let stamp='',personData={id:0};
 function identity(person){
 personData=person||personData;person=personData;
 const key=[person.id,person.name,person.number].join('|');if(key===stamp)return;stamp=key;
 const a=window.CricketMotion.athlete(Number(person.id)||0);
 const look=playerProfile(person);root.scale.set(...look.scale);skin.color.setRGB(...look.skin);crown.scale.y=.050+.038*look.hair[0];beard.visible=['full','boxed','goatee'].includes(look.beard);
 head.scale.set(1+look.face[1]*.12,1+look.face[2]*.11,1);
 if(ink.clearRect){ink.clearRect(0,0,256,192);ink.fillStyle='#fff4dd';ink.textAlign='center';ink.font='bold 35px sans-serif';ink.fillText((person.name||'').split(' ').pop().toUpperCase(),128,36,246);ink.font='bold 148px sans-serif';ink.fillText(String(person.number??(a.id%99+1)).padStart(2,'0'),128,175,235);badge.material.map.needsUpdate=true;}
 }
 identity({id:(id*19+7)%120,number:12+id});badge.visible=role!=='umpire';
 if(!isBatter){mesh(head,box,hair,[0,-.035,.096],[.049,.005,.007]);if(role!=='bowler'){ell(head,shirt,[0,.13,-.013],[.116,.073,.109]);mesh(head,box,shirt,[0,.092,.117],[.22,.018,.13]);}}
 if(isBatter){ell(head,helmet,[0,.13,-.008],[.135,.108,.139]);let brim=mesh(head,box,dark,[0,.083,.126],[.242,.023,.13]);brim.rotation.x=.08;for(let y of [-.045,-.003,.040]){let pts=[[-.124,y,.057],[-.098,y,.146],[0,y,.170],[.098,y,.146],[.124,y,.057]].map(v=>new T.Vector3(...v));let cage=new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.0055,5,false);mesh(head,cage,steel,[0,0,0],[1,1,1]);}for(let x of [-.116,.116])mesh(head,cyl,steel,[x,.005,.09],[.007,.135,.007]);}
 let arms=[],legs=[];
 for(let i of [-1,1]){let shoulder=bone(body,[i*.289,.34,0]),elbow=bone(shoulder,[0,-.27,0]),hand=group(elbow,[0,-.28,0]);skinMesh(body,armGeo,skin,shoulder,elbow);mesh(shoulder,sleeveGeo,shirt,[0,0,0],[1,1,1],true);ell(hand,isBatter?leather:skin,[0,-.033,0],[.056,.076,.049]);if(isBatter){for(let k=0;k<3;k++)mesh(hand,box,pad,[-.035+k*.035,-.043,.043],[.027,.074,.021]);mesh(hand,box,trim,[0,.012,.033],[.10,.023,.044]);}arms.push({shoulder,elbow,hand});
 let hip=bone(root,[i*.116,.87,0]),knee=bone(hip,[0,-.43,0]);let foot=group(knee,[0,-.405,0]);skinMesh(root,legGeo,trousers,hip,knee);if(isBatter){let sh=mesh(knee,padGeom,pad,[0,-.20,.067],[1,1,1],true);for(let x of [-.047,0,.047]){let r=mesh(knee,box,white,[x,-.18,.128],[.014,.31,.014]);r.rotation.x=-.03;}for(let y of [-.08,-.27])mesh(knee,box,trim,[0,y,.101],[.172,.025,.04]);}
 mesh(foot,shoeGeo,shoe,[0,-.004,0],[1,1,1],true);mesh(foot,box,rubber,[0,-.048,.06],[.169,.017,.25]);for(let k=0;k<3;k++)mesh(foot,box,white,[0,.034,.04+k*.026],[.076,.005,.007]);legs.push({hip,knee,foot});}
 let bat=null;if(isBatter){bat=group(body,[.25,.10,.23]);mesh(bat,cyl,rubber,[0,-.03,0],[.021,.30,.021],true);mesh(bat,bladeGeo,wood,[0,0,0],[1,1,1],true);mesh(bat,box,gold,[0,-.31,.036],[.078,.14,.004]);}
 const fine=[];root.traverse(obj=>{if(obj.isMesh&&!obj.isSkinnedMesh&&obj!==core&&obj!==badge&&((obj.geometry===box&&obj.scale.y<.05)||obj.parent===head&&obj.scale.x<.06))fine.push(obj)});
 return {identity,fine,root,body,arms,legs,trousers,shirt,trim,bat,head,role,detail:isBatter,get person(){return personData}};
}
const padGeom=sculpt([[-.23,.04,.026],[-.19,.081,.059],[-.08,.096,.066],[.09,.099,.067],[.19,.077,.051],[.23,.04,.02]],16);
const batter=rig(true,'blue'),partner=rig(true,'blue'),bowler=rig(false,'red','bowler'),keeper=rig(false,'red','keeper'),ump=rig(false,'blue','umpire'),fields=Array.from({length:8},()=>rig(false,'red'));
const ball=mesh(scene,new T.SphereGeometry(1,20,12),mat('#eee9d2',.48),[0,1,10],[.085,.085,.085],true);
 const seam=new T.Mesh(new T.TorusGeometry(.97,.035,5,24),seamMat);ball.add(seam);seam.rotation.x=Math.PI/2;
 const boardMat=mat('#102631'), boardFrame=mat('#b19a71');
 for(let i=0;i<16;i++){let a=i*Math.PI/8,x=Math.cos(a)*45.9,z=20+Math.sin(a)*42.2;let g=group(arena,[x,.55,z]);g.rotation.y=-a-Math.PI/2;mesh(g,box,boardMat,[0,0,0],[5.5,.78,.13]);mesh(g,box,boardFrame,[0,.42,0],[5.5,.05,.145]);}
 // Lightweight roof canopy segments and aisle structure.
 for(let i=0;i<32;i++){let a=i*Math.PI/16,x=Math.cos(a)*56,z=20+Math.sin(a)*51.5;let g=group(arena,[x,9.3,z]);g.rotation.y=-a-Math.PI/2;mesh(g,box,rim,[0,0,0],[10.3,.12,4.2]);if(i%2===0)mesh(g,box,concrete,[0,-2.8,-1.5],[.24,5.6,.24]);}
 // Batch repeated static roof beams and boards, preserving their local transforms.
 const batches=new Map();
 for(const parent of [...arena.children])if(parent.isGroup){
 parent.updateMatrix();for(const part of [...parent.children])if(part.geometry===box){
 part.updateMatrix();let batch=batches.get(part.material)||[];batch.push(parent.matrix.clone().multiply(part.matrix));batches.set(part.material,batch);parent.remove(part);}
 if(!parent.children.length)arena.remove(parent);}
 for(const [material,matrices] of batches){let instances=new T.InstancedMesh(box,material,matrices.length);matrices.forEach((m,i)=>instances.setMatrixAt(i,m));instances.receiveShadow=true;arena.add(instances)}
 const cameraGoal=new T.Vector3(),focusGoal=new T.Vector3();
const down=new T.Vector3(0,-1,0),tmpA=new T.Vector3(),tmpB=new T.Vector3(),tmpC=new T.Vector3(),tmpD=new T.Vector3();
function setArm(a,target,side){
 const origin=a.shoulder.position,v=tmpA.copy(target).sub(origin),dist=Math.min(.548,Math.max(.08,v.length()));v.normalize();
 const pole=tmpB.set(side*.75,-.36,.52);pole.addScaledVector(v,-pole.dot(v)).normalize();
 const projection=(.27*.27-.28*.28+dist*dist)/(2*dist),lift=Math.sqrt(Math.max(.001,.27*.27-projection*projection));
 const elbow=tmpC.copy(origin).addScaledVector(v,projection).addScaledVector(pole,lift),first=tmpD.copy(elbow).sub(origin).normalize();a.shoulder.quaternion.setFromUnitVectors(down,first);
 const second=tmpD.copy(target).sub(elbow).normalize().applyQuaternion(a.shoulder.quaternion.clone().invert());a.elbow.quaternion.setFromUnitVectors(down,second);
}
let activeClip='straight-drive',activeReady=0,activeDelivery='Good length',activeField='catch',activeFrame=0;
function pose(r,kind,t,dir=1,data=null){
 if(kind!=='bat'){
  applyDriver(r,data||fieldAction(kind,t));
  if(kind==='stand'){r.head.rotation.y=Math.sin(activeFrame*.0006+r.root.position.z)*.075;r.body.rotation.z=Math.sin(activeFrame*.0014+r.root.position.x)*.012}
  if(kind==='run-bat'&&r.bat){
   r.bat.position.set(-.11,-.09,.26);r.bat.rotation.set(-1.28,0,-.25);
   for(let i=0;i<2;i++){let target=new T.Vector3(0,i?.045:.135,0).applyQuaternion(r.bat.quaternion).add(r.bat.position);setArm(r.arms[i],target,i?1:-1)}
  }
  return;
 }
 t=Math.max(0,Math.min(1,t||0));let run=kind==='run'||kind==='bowl'||kind==='run-bat',phase=t*18,step=run?Math.sin(phase)*.72:0;
 r.body.position.set(0,1.15+(run?Math.abs(Math.sin(phase))*.045:0),0);r.body.rotation.set(run?.20:0,0,0);r.head.rotation.set(0,0,0);
 for(let i=0;i<2;i++){let sign=i?1:-1,a=r.arms[i],l=r.legs[i];a.shoulder.rotation.set(run?sign*step:0,0,sign*.13);a.elbow.rotation.set(run?-.95:-.12,0,0);l.hip.position.set(sign*.116,.87,0);l.hip.rotation.set(sign*step,0,0);l.knee.rotation.set(run?Math.max(0,-sign*step)*1.15:0,0,0);l.foot.rotation.set(run?-step*.15:0,0,0);}
 if(kind==='bat'||kind==='run-bat'){
  const m=window.CricketMotion?.sample(activeClip,t,activeReady)||{grip:[.25,.10,.23],blade:[-.31,.03,.10],twist:0,lean:0,step:0,back:0,drop:0,power:0};
  if(kind==='run-bat'){r.bat.position.set(.30,-.10,.12);r.bat.rotation.set(-1.0,0,-.45);return;}
  r.body.rotation.set(.10+m.lean,-.25-m.twist,.06*m.power);r.body.position.y-=.055+m.drop;r.body.position.z=m.back?-.09*m.power:m.step*.34;
  r.head.rotation.y=.25+m.twist*.36;
  r.legs[0].hip.rotation.x=-.14-m.step*1.3;r.legs[0].knee.rotation.x=.20+m.step*1.6+m.drop;r.legs[1].hip.rotation.x=.10+m.back*.16*m.power;r.legs[1].knee.rotation.x=.18+m.drop*.8;
  r.legs[0].hip.position.z=m.step*.35;r.legs[0].hip.position.y-=m.drop*.75;r.legs[1].hip.position.y-=m.drop*.75;
  r.bat.position.set(...m.grip);r.bat.rotation.set(...m.blade);
  // Keep grip within the reach spheres of both arms; prevents disconnected hands.
  for(let pass=0;pass<4;pass++)for(let i=0;i<2;i++){let offset=new T.Vector3(0,i?.045:.135,0).applyQuaternion(r.bat.quaternion),delta=r.bat.position.clone().add(offset).sub(r.arms[i].shoulder.position);let len=delta.length();if(len>.52)r.bat.position.addScaledVector(delta.normalize(),.52-len);}
  const gripBase=new T.Vector3(0,.045,0).applyQuaternion(r.bat.quaternion).add(r.bat.position),gripTop=new T.Vector3(0,.135,0).applyQuaternion(r.bat.quaternion).add(r.bat.position);
  setArm(r.arms[1],gripBase,1);setArm(r.arms[0],gripTop,-1);
 }

}
function place(r,x,z,rot,kind,t,data=null){r.root.position.set(x,.075,z);
 let near=(x-camera.position.x)**2+(z-camera.position.z)**2<(preset==='low'?144:400);
 if(r.near!==near){r.near=near;for(const detail of r.fine)detail.visible=near;}
 r.root.rotation.set(0,rot,0);
 if(kind!=='bat'){
  const next=data||fieldAction(kind,t),old=r.lastPose;
  if(old&&r.action!==kind){r.poseFrom=old;r.poseSince=activeFrame}
  // Preserve the precise release pose; blend only transitions into other actions.
  if(kind==='bowl')r.poseFrom=null;
  if(r.poseFrom){const k=clamp((activeFrame-r.poseSince)/145);data=blendAction(r.poseFrom,next,k);if(k===1)r.poseFrom=null}
  else data=next;
  r.lastPose=data;
 }else{r.lastPose=null;r.poseFrom=null}
 pose(r,kind,t,renderDirection,data);
 r.action=kind;
}
let sizeW=0,sizeH=0,lastFrame=0,avg=16.7,count=0,quality=1.65,active=true,first=true,lastNight=null,renderDirection=1,preset='auto',shadowPreset='high',goodWindows=0;
 function configure(q){preset=q;quality=q==='low'?1:q==='high'?1.8:1.5;renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality));renderer.shadowMap.enabled=q!=='low';crowd.count=q==='low'?1200:3000;sizeW=0;avg=16.7;lastFrame=0;count=0;goodWindows=0;}
 configure('auto');
let pro=null,partnerPro=null,partnerLoading=false,ready=false,fieldFactory=null;
const fieldActors=[keeper,bowler,...fields,ump];
if(typeof DecompressionStream==='function')import('./athlete/field.js?v=real30b').then(m=>m.createFieldFactory()).then(f=>{fieldFactory=f;canvas.dataset.field='ready'}).catch(e=>console.warn('Standard field model retained',e));
if(typeof DecompressionStream==='function'){
 import('./athlete/striker.js?v=real30b').then(m=>m.createStriker(scene)).then(asset=>{pro=asset;canvas.dataset.player='loaded'}).catch(e=>{canvas.dataset.player='fallback';console.warn('Standard player active',e)});
}
const edge=new T.DirectionalLight(0xffb37a,1.35);edge.position.set(-4,3,4);scene.add(edge);
const sky=new T.Mesh(new T.SphereGeometry(161,36,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{dark:{value:0}},vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 ray;uniform float dark;void main(){vec3 d=normalize(ray);float h=smoothstep(.015,.43,d.y);vec3 c=mix(vec3(1.18,.49,.214),vec3(.058,.115,.30),h);c+=vec3(2.,.86,.35)*pow(max(0.,dot(d,normalize(vec3(.3,.165,1.)))),38.);gl_FragColor=vec4(mix(c,mix(vec3(.045,.094,.21),vec3(.003,.008,.034),h),dark),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
scene.add(sky);sun.shadow.normalBias=.005;
const ribbon=document.createElement('canvas');ribbon.width=1024;ribbon.height=96;
const ink=ribbon.getContext('2d');ink.fillStyle='#102239';ink.fillRect(0,0,1024,96);ink.font='italic 900 55px sans-serif';
for(let i of [0,512]){ink.fillStyle='#ff9843';ink.fillRect(i+5,13,12,70);ink.fillText('RISE',i+324,68);ink.fillStyle='white';ink.fillText('CRICKET',i+44,68)}
ad.map=new T.CanvasTexture(ribbon);ad.map.wrapS=T.RepeatWrapping;ad.map.repeat.x=-18;ad.map.colorSpace=T.SRGBColorSpace;ad.color.set(0xffffff);

function render(f){if(!active)return false;let w=wrap.clientWidth,h=wrap.clientHeight;if(w<2||h<2)return false;let now=performance.now(),live=['delivery','aim','bowled','fielding','flight','waiting'].includes(f.state)&&!f.paused;
 if(live&&lastFrame){let dt=now-lastFrame;if(dt<90){avg=avg*.94+dt*.06;if(preset==='auto'&&++count%100===0){let prev=quality;if(avg>29){quality=Math.max(.85,quality-.15);goodWindows=0;}else if(avg<19){if(++goodWindows>=3){quality=Math.min(1.5,quality+.1);goodWindows=0;}}else goodWindows=0;if(prev!==quality){renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality));sizeW=0;}crowd.count=quality<1.01?1200:quality<1.3?2100:3000;renderer.shadowMap.enabled=quality>=1.08;}}}lastFrame=live?now:0;
 if(w!==sizeW||h!==sizeH){sizeW=w;sizeH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 if(f.night!==lastNight){lastNight=f.night;glowMaterial.opacity=f.night?.92:.36;sky.material.uniforms.dark.value=f.night?1:0;edge.color.set(f.night?'#82baff':'#ffac6e');lamp.emissive.set(f.night?'#fff6db':'#ffca94');lamp.emissiveIntensity=f.night?4:1.35;scene.background.set(f.night?'#14243c':'#8eb8d1');scene.fog.color.copy(scene.background);sun.intensity=f.night?1.3:3.1;light.intensity=f.night?1.15:1.55;fill.intensity=f.night?2.2:.55;renderer.toneMappingExposure=f.night?1.3:1.17;}
 arena.visible=!f.localGround;local.visible=f.localGround;cloth.color.set(f.innings==='bat'?(f.colour||'#174b63'):'#8c2529');other.color.set(f.innings==='bat'?'#8c2529':(f.colour||'#174b63'));
 if(f.cast){batter.identity(f.cast[0]);partner.identity(f.cast[1]);bowler.identity(f.cast[2]);if(f.cast[3])keeper.identity(f.cast[3]);fields.forEach((r,i)=>{if(f.cast[i+4])r.identity(f.cast[i+4])});}
 const batting=f.innings==='bat',kit=f.kit||['#174b63','#e7c084','#153952'];
 trousersBlue.color.set(batting?kit[2]:'#41232e');trousersRed.color.set(batting?'#41232e':kit[2]);
 homeTrim.color.set(batting?kit[1]:'#ebbd87');awayTrim.color.set(batting?'#ebbd87':kit[1]);
 // Uniform materials are shared; swap colours according to the active innings.
 let p=f.progress,swing=f.swing;renderDirection=f.aim||1;activeClip=f.motionClip||window.CricketMotion?.choose(f.shotStyle,f.aim,f.deliveryType)||'straight-drive';activeReady=f.state==='delivery'?Math.min(1,p/.73):0;activeDelivery=f.deliveryType;activeFrame=f.clock||0;
 let running=f.state==='flight'&&f.runAnimation>0,run=f.runAnimation||0,crossing=run*(f.runCount||1),travel=1-Math.abs((crossing%2)-1),batZ=running?.4+travel*19:.4,nonZ=running?19.4-travel*19:19.4;
 const direction=Math.floor(Math.max(0,crossing-.0001))%2?Math.PI:0,stop=running?smooth(((crossing%1||1)-.86)/.14):0,runData=running?walkCycle(crossing*19,1,stop,true):null;
 place(batter,running?.66:-.56+(f.aim||0)*.11,batZ,running?direction:0,running?'run-bat':'bat',running?run:swing,runData);
 let savedReady=activeReady;activeReady=0;
 place(partner,-1.66,nonZ,running?direction+Math.PI:Math.PI,running?'run-bat':'bat',running?run:0,runData);activeReady=savedReady;
 // Reuse the full-detail batting model for the non-striker when the camera is close.
 const partyNear=partner.root.position.distanceToSquared(camera.position)<160&&preset!=='low'&&quality>1.02;
 if(partyNear&&pro&&!partnerPro&&!partnerLoading){
  partnerLoading=true;import('./athlete/striker.js?v=real30b').then(m=>m.createStriker(scene)).then(m=>{partnerPro=m}).catch(e=>console.warn('Non-striker standard mesh retained',e));
 }
 if(partyNear&&partnerPro){try{partnerPro.standby(f,-1.66,nonZ,running?direction+Math.PI:Math.PI,running);partner.root.visible=false;}catch(e){partnerPro.hide();partner.root.visible=true;partnerPro=null}}
 else{partnerPro?.hide();partner.root.visible=true}
 if(pro){
  if(!ready&&(!live||f.state==='waiting'||f.state==='aim'||f.progress<.16))ready=true;
  if(ready)try{pro.show(f,travel,batZ);batter.root.visible=false;canvas.dataset.player='pro'}catch(e){pro.hide();batter.root.visible=true;ready=false;pro=null;canvas.dataset.player='fallback';console.warn('Standard rig restored',e)}
 }
 const moving=['delivery','bowled'].includes(f.state),waiting=f.state==='waiting',style=f.deliveryStyle||'fast',spin=['leg','off'].includes(style),runup=f.runup||0,left=!!f.bowlingLeft;
 const approach=spin?3.8:8.75,mark=20.25,bz=moving?mark-1.35*smooth(p/.55):waiting?mark+approach*(1-runup):f.state==='aim'?mark:mark-1.35;
 let action,actionData;
 if(f.celebrate>0){action='celebrate';actionData=fieldAction(action,f.celebrate,undefined,'wicket')}
 else if(moving){action='bowl';actionData=sampleBowling(style,.52+.48*smooth(p/.58),left)}
 else if(f.state==='aim'){action='bowl';actionData=sampleBowling(style,.52,left)}
 else if(waiting){action=runup>.70?'bowl':'run';actionData=runup>.70?sampleBowling(style,.52*smooth((runup-.70)/.30),left):walkCycle(runup*approach,spin?.72:1)}
 else action='stand';
 place(bowler,.35,bz,Math.PI,action,0,actionData);
 const keeperTarget=f.ball&&f.ball[2]<1.5?[f.ball[0],f.ball[1]-.075,f.ball[2]+1.55]:null;
 place(keeper,0,-1.55,0,'keeper',0,keeperTarget?fieldAction('catch',smooth((1.5-f.ball[2])/2),keeperTarget):fieldAction('keeper',0));place(ump,1.97,21.4,Math.PI,'stand',0);
 const spots=window.CricketPhysics?.fieldSpots(f.fieldLayout)||[[-15,25],[15,28],[-24,46],[24,46],[-9,50],[9,52],[-5,7],[10,12]];
 fields.forEach((r,i)=>{
  let [x,z]=spots[i],c=f.chase;
  if(['flight','fielding'].includes(f.state)&&c?.i===i){
   const fraction=clamp(f.state==='fielding'?f.fieldProgress:f.flightProgress),distance=Math.hypot(c.x-x,c.z-z);
   let kind=c.action,phase=clamp((fraction-.79)/.21),target=f.chaseTarget||f.ball||[c.x,1.2,c.z];
   const local=new T.Vector3(target[0]-c.x,target[1]-.075,target[2]-c.z).applyAxisAngle(new T.Vector3(0,1,0),-c.heading).toArray();
   if(fraction>.80&&f.chaseTarget){kind=f.chaseAir?'catch':f.chaseSpeed>12?'dive':f.chaseSpeed>6?'slide':'gather'}
   if(f.state==='fielding'&&f.fieldKind==='throw'&&fraction>.86){kind='throw';phase=(fraction-.86)/.14}
   let data=kind==='run'?walkCycle(distance,1,smooth((fraction-.70)/.22)):fieldAction(kind,phase,local);
   place(r,c.x,c.z,c.heading,kind,phase,data);
  }else{place(r,x,z,Math.atan2(-x,10-z),'stand',0)}
 });
 if(fieldFactory){
  const limit=preset==='low'||quality<1.04?1:2;
  const nearest=fieldActors.map(r=>({r,d:r.root.position.distanceToSquared(camera.position)-(r.action==='dive'||r.action==='catch'||r.action==='gather'||r.action==='slide'?120:0)})).filter(o=>o.d<470).sort((a,b)=>a.d-b.d).slice(0,limit).map(o=>o.r);
  for(let r of fieldActors){if(nearest.includes(r)){
   try{if(!r.human)r.human=fieldFactory(r);r.human.update();}catch(e){r.human?.restore();fieldFactory=null;console.warn('Field model fallback',e);break}
  }else r.human?.restore();}
 }
 ball.visible=!!f.ball;if(f.ball){ball.position.set(...f.ball);ball.rotation.x=p*22;ball.rotation.z=p*7;}
 let positions=[[1.45,1.92,-4.08],[13.8,7.7,-12],[2.5,3.1,29]],targets=[[.07,.60,8],[0,.8,14],[0,.9,6]];
 let desired=cameraGoal.set(...positions[f.cam]),focus=focusGoal.set(...targets[f.cam]);if(f.cam===1&&f.ball&&['flight','fielding'].includes(f.state)){focus.set(f.ball[0]*.65,Math.max(.7,f.ball[1]*.6),f.ball[2]*.73+3);desired.set(f.ball[0]*.25+13,8.5+Math.min(7,Math.abs(f.ball[2])*.16),f.ball[2]*.37-12);}let a=first?1:1-Math.exp(-Math.min(65,Math.max(1,now-(render.last||now)))/107);render.last=now;camera.position.lerp(desired,a);look.lerp(focus,a);camera.lookAt(look);first=false;
 renderer.render(scene,camera);canvas.style.display='block';el.style.visibility='hidden';return true
}
function fallback(){canvas.style.display='none';el.style.visibility='visible'}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;fallback();window.Cricket3DStatus='Software fallback';});canvas.addEventListener('webglcontextrestored',()=>{active=true;window.Cricket3DStatus='WebGL 3D'});
window.Cricket3DEngine={render, fallback, configure, get stats(){return {striker:ready,playerProfiles:20,shots:pro?.shotCount||0,fieldPlayers:fieldActors.filter(r=>r.human?.model.visible).length,fps:Math.round(1000/avg),pixelRatio:renderer.getPixelRatio(),preset,crowd:crowd.count,shadows:renderer.shadowMap.enabled}}};
window.Cricket3DStatus='WebGL 3D';
}
init();
