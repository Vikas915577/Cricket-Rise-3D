/* Stable player specializations and short-format over rotation. */
(function(g){
'use strict';
const profiles={
 fast:{label:'Fast bowler',type:'pace',range:[108,150],shots:[['bouncer','Bouncer',.12,1,0],['yorker','Yorker',.92,2,0],['slower','Slower ball',.45,0,0]]},
 swing:{label:'Swing bowler',type:'swing',range:[105,142],shots:[['in','Inswing',.42,1,75],['out','Outswing',.42,1,-75],['full','Full swing',.65,2,-45]]},
 leg:{label:'Leg spinner',type:'spin',range:[65,98],shots:[['leg','Leg break',.42,1,-75],['googly','Googly',.42,1,75],['flipper','Flipper',.67,2,-15]]},
 off:{label:'Off spinner',type:'spin',range:[65,98],shots:[['off','Off break',.42,1,75],['arm','Arm ball',.56,2,5],['carrom','Carrom ball',.42,1,-60]]}
};
const styles=Object.keys(profiles),hash=s=>Array.from(String(s)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
function style(p){if(profiles[p?.bowlStyle])return p.bowlStyle;const n=String(p?.name||'').toLowerCase();if(/rashid|chahal|bishnoi|zampa|hasarang|kuldeep|noor|mayank markande/.test(n))return 'leg';if(/jadeja|axar|narine|ashwin|varun|washington|shahbaz|krunal|theekshana|moeen|maxwell/.test(n))return 'off';if(/bhuvnesh|boul+t|shamee|shami|chaharr|chahar|starcc|starc|sandeep|arshdeep|nataraj/.test(n))return 'swing';if(/bumrah|cummins|rabaa?da|archer|ferguson|nortje|umesh|siraj|hardik|russell|stoinis/.test(n))return 'fast';return styles[hash(n||p?.id||'bowler')%styles.length]}
function pool(lineup=[],team='Rising XI',personal=null){
 let list=lineup.filter(p=>['Bowler','All-rounder'].includes(p.role)).map(p=>({...p,bowlStyle:style(p)}));
 // A fifth bowling option can be a genuine part-timer, never the keeper.
 if(lineup.length&&list.length<5)for(const p of lineup.filter(p=>p.role==='Batter')){if(list.length>=5)break;list.push({...p,bowlStyle:style(p),role:'Part-time bowler',rating:Math.min(68,p.rating||65)})}
 if(!list.length){const names=['A. Malik','R. Suri','K. Nair','D. Rao','S. Bedi'];list=names.map((name,i)=>({id:team+'-'+i,name,rating:74-i,role:'Bowler',bowlStyle:styles[i%4]}));if(personal)list[0]={id:'personal',name:personal.name,rating:personal.rating||74,role:'All-rounder',bowlStyle:style(personal)}}
 return list
}
function overBowler(list,balls){return list[Math.floor(Math.max(0,balls)/6)%list.length]}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function clampDelivery(d,key){const p=profiles[key]||profiles.fast;return {...d,speed:clamp(Math.round(d.speed),...p.range),bowlingStyle:key}}
function aiDelivery(d,key,repeat=0,random=Math.random){
 const p=profiles[key]||profiles.fast;
 if(key==='fast'){if(d.speed<105||d.kind==='Swing'||d.kind==='Spin'){d={...d,kind:'Good length',label:'Hard length',speed:137,seam:.12}}}
 else if(key==='swing'){const inswing=random()<.5;d={...d,kind:'Swing',label:inswing?'Inswing':'Outswing',speed:132+Math.round((random()-.5)*12),seam:(inswing?1:-1)*.48}}
 else{const v=p.shots[Math.min(2,Math.floor(random()*3))];d={...d,kind:'Spin',label:v[1],speed:82+Math.round(random()*12),land:6.9,bounce:.57,seam:v[4]/100*.8}}
 return clampDelivery(d,key)
}
function preset(key,index){return (profiles[key]||profiles.fast).shots[index]||profiles.fast.shots[0]}
const api={profiles,style,pool,overBowler,clampDelivery,aiDelivery,preset};g.RiseBowlerRoles=api;
})(globalThis);
