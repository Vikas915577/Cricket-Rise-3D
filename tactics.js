/* Original match intelligence: no predetermined runs, selects cricket decisions.
   Ball outcome remains the responsibility of the existing physics simulation. */
(function(g){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const levels={rookie:{skill:54,read:.35,spread:.19},pro:{skill:70,read:.67,spread:.14},legend:{skill:85,read:.9,spread:.10}};
function context(o={}){
 let balls=Math.max(0,o.balls||0),maxBalls=Math.max(1,o.maxBalls||12),left=Math.max(1,maxBalls-balls),wickets=Math.max(0,o.wickets||0),maxWickets=o.maxWickets||3;
 let target=Number.isFinite(o.target)?o.target:null,need=target===null?0:Math.max(0,target-(o.score||0)),rr=target===null?7:need*6/left;
 const stage=left<=Math.max(3,Math.ceil(maxBalls*.25))?'death':balls<Math.ceil(maxBalls*.32)?'powerplay':'middle';
 let pressure=clamp((rr-6)/12+(stage==='death'?.12:0),0,1),risk=clamp(wickets/maxWickets,0,1);
 return {balls,maxBalls,left,wickets,maxWickets,target,need,rr,stage,pressure,risk,score:o.score||0,pitch:o.pitch||'balanced',difficulty:o.difficulty||'pro'};
}
function memory(){return {shots:[],bowls:[],conceded:[],scored:[],lastPlan:null};}
function observe(m,v){let list=v.innings==='bat'?m.scored:m.conceded;list.push({runs:v.runs,w:!!v.w,wide:!!v.wide});if(list.length>12)list.shift();if(v.innings==='bat'&&!v.wide){m.shots.push({style:v.style||'drive',aim:v.aim||0,runs:v.runs,w:!!v.w});if(m.shots.length>8)m.shots.shift();}}
function count(list,fn){return list.reduce((n,x)=>n+(fn(x)?1:0),0)}
function choose(a,random){return a[Math.min(a.length-1,Math.floor(random()*a.length))]}
function weighted(list,r){let total=list.reduce((n,v)=>n+Math.max(.01,v.weight),0),x=r()*total;for(let v of list){x-=Math.max(.01,v.weight);if(x<=0)return v.value}return list.at(-1).value;}
function bowlPlan(o,m,random=Math.random){
 const c=context(o),level=levels[c.difficulty]||levels.pro,shots=m.shots.slice(-5),lofts=count(shots,x=>x.style==='loft'),off=count(shots,x=>x.aim<-.25),leg=count(shots,x=>x.aim>.25),boundaries=count(shots,x=>x.runs>=4);
 let field=c.stage==='powerplay'?'close':'balanced',reason='Build pressure',line=0,kind='good';
 if(c.stage==='death'||boundaries>=2||lofts>=3){field='boundary';reason='Protect the rope'}
 if(c.risk>.65&&c.pressure<.4){field='close';reason='Attack the new batter'}
 if(shots.length>=3&&lofts>=3&&random()<level.read){kind=choose(['yorker','slower','short'],random);reason='Counter repeated lofts'}
 else if(c.stage==='death'){kind=weighted([{value:'yorker',weight:5},{value:'slower',weight:2},{value:'full',weight:1}],random);reason='Death-over variation'}
 else if(c.pitch==='dry'){kind=weighted([{value:'spin',weight:5},{value:'good',weight:2},{value:'full',weight:1}],random);reason='Use the dry surface'}
 else if(c.pitch==='green'&&c.stage==='powerplay'){kind=weighted([{value:'swing',weight:5},{value:'good',weight:2},{value:'full',weight:1}],random);reason='New-ball swing'}
 else kind=weighted([{value:'good',weight:3},{value:'full',weight:2},{value:'short',weight:1.5},{value:'swing',weight:2},{value:'spin',weight:1.4}],random);
 if(off>=3&&random()<level.read){line=.40;reason+=' · leg stump'}else if(leg>=3&&random()<level.read){line=-.57;reason+=' · outside off'}else line=(random()-.5)*1.12;
 // Avoid consecutive identical deliveries when possible.
 if(m.lastPlan?.kind===kind&&m.lastPlan.repeat>=2)kind=kind==='spin'?'slower':'spin';
 const variants={good:{kind:'Good length',speed:136,land:6.9,bounce:.59,seam:.18},full:{kind:'Full delivery',speed:143,land:3.5,bounce:.73,seam:.09},short:{kind:'Short ball',speed:130,land:10.8,bounce:.38,seam:.06},swing:{kind:'Swing',speed:132,land:6.4,bounce:.60,seam:.42},spin:{kind:'Spin',speed:88,land:7.4,bounce:.57,seam:.53},yorker:{kind:'Full delivery',speed:141,land:1.55,bounce:.91,seam:.13},slower:{kind:'Good length',speed:112,land:6.1,bounce:.62,seam:.12}};
 let d={...variants[kind],line:clamp(line+(random()-.5)*(1-level.read)*.38,-.85,.82),label:kind==='yorker'?'Yorker':kind==='slower'?'Slower ball':variants[kind].kind};
 m.lastPlan={kind,repeat:m.lastPlan?.kind===kind?(m.lastPlan.repeat||1)+1:1};
 return {delivery:d,field,reason,stage:c.stage};
}
function battingPlan(o,m,random=Math.random){
 const c=context(o),level=levels[c.difficulty]||levels.pro,d=o.delivery||{},accuracy=clamp(o.accuracy||0,0,1),type=o.type||'pace',signature=type+':'+(o.length||'good')+':'+(o.line||'middle');
 const repeat=count(m.bowls.slice(-4),x=>x.signature===signature),reading=repeat*level.read*.055;
 m.bowls.push({signature,type});if(m.bowls.length>8)m.bowls.shift();
 const fatigue=clamp(c.balls/c.maxBalls*.06,0,.06);
 const persona=o.batter?.persona|| (o.batter?.role==='Bowler'?'tail':o.batter?.role==='All-rounder'?'finisher':'anchor'),trait=persona==='aggressive'?.17:persona==='finisher'?(c.stage==='death'?.23:-.035):persona==='tail'?-.15:-.075,baseRating=Number(o.batter?.rating)||level.skill;
 let aggression=clamp(.25+c.pressure*.50-c.risk*.32+reading+(1-accuracy)*.22+(c.stage==='death'?.12:0)+trait,.06,.94);
 const last=m.conceded.slice(-3),lost=count(last,x=>x.w);
 if(lost>=1&&c.pressure<.65)aggression*=.65;
 let style=weighted([{value:'loft',weight:aggression},{value:'drive',weight:persona==='anchor'?1.15:.75},{value:'defence',weight:Math.max(.025,.7-aggression-c.pressure*.42)}],random);
 if(c.stage==='death'&&c.need>c.left*3)style=random()<.8?'loft':'drive';
 const dirs=[-1.5,-.75,0,.75,1.5];
 // Direction prefers open channels and delivery line, not an observed future outcome.
 let aim=weighted(dirs.map(a=>({value:a,weight:1+(Math.sign(a)===Math.sign(d.line||0)?.6:0)+(o.fieldLayout==='boundary'&&Math.abs(a)<1?.55:0)+(o.fieldLayout==='close'&&Math.abs(a)>1?.7:0)})),random);
 const error=(random()-.5)*Math.max(.08,level.spread+accuracy*.13-reading+fatigue)+(style==='loft'&&accuracy>.75?(random()-.5)*.035:0);
 const progress=clamp(.82+error,.55,1),skill=clamp(level.skill*.56+baseRating*.44+repeat*2-c.risk*4-fatigue*25,40,96);
 return {style,aim,progress,skill,power:style==='loft'?1.08+aggression*.12:style==='defence'?.85:1,foot:d.land>9?'back':'front',reason:repeat>=2?'Batter anticipating repeated delivery':c.pressure>.65?'Batter attacking required rate':lost?'Batter rebuilding after a wicket':persona==='aggressive'?'Aggressive opener seeking boundaries':persona==='anchor'?'Anchor rotating strike':persona==='finisher'?'Finisher looking for gaps':'Tail-ender protecting wicket',aggression,stage:c.stage};
}
function summary(o,m){let c=context(o),recent=(o.innings==='bat'?m.scored:m.conceded).slice(-6),total=recent.reduce((n,x)=>n+x.runs,0),dots=count(recent,x=>x.runs===0&&!x.w),wk=count(recent,x=>x.w),bounds=count(recent,x=>x.runs>=4);return {stage:c.stage==='powerplay'?'Powerplay':c.stage==='death'?'Closing overs':'Middle overs',pressure:c.target===null?'Set a total':c.pressure>.65?'High pressure':c.pressure>.3?'Building pressure':'Controlled',recentRuns:total,dots,wickets:wk,boundaries:bounds,required:c.target===null?null:c.rr};}
g.CricketTactics={memory,context,observe,bowlPlan,battingPlan,summary};
})(globalThis);
