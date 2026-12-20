'use strict';
(function(root){
 const TEAM_COUNT=10,ROUNDS=18;
 function schedule(){let order=Array.from({length:TEAM_COUNT},(_,i)=>i),rounds=[];for(let r=0;r<9;r++){let pair=[];for(let k=0;k<5;k++){let a=order[k],b=order[9-k];pair.push(r%2?[b,a]:[a,b])}rounds.push(pair);order=[order[0],order[9],...order.slice(1,9)]}return [...rounds,...rounds.map(r=>r.map(([a,b])=>[b,a]))]}
 const fixtures=schedule();
 function initial(number,team){return {version:1,number,team,phase:'league',round:0,table:Array.from({length:10},(_,team)=>({team,p:0,w:0,l:0,t:0,pts:0,for:0,against:0})),games:[],playoffs:[],champion:null}}
 function nrr(s,team){let rf=0,ra=0,bf=0,ba=0;for(let g of s.games){if(!/^R\d+$/.test(g.id))continue;if(g.a===team){rf+=g.ra;ra+=g.rb;bf+=g.ba||30;ba+=g.bb||30}else if(g.b===team){rf+=g.rb;ra+=g.ra;bf+=g.bb||30;ba+=g.ba||30}}return bf&&ba?6*(rf/bf-ra/ba):0}
 const standings=s=>s.table.map(t=>({...t,nrr:nrr(s,t.team)})).sort((a,b)=>b.pts-a.pts||b.nrr-a.nrr||b.w-a.w||a.team-b.team);
 function next(s){if(!s||s.phase==='complete')return null;if(s.phase==='league'){let pair=fixtures[s.round]?.find(x=>x.includes(s.team));return pair?{id:'R'+(s.round+1),label:'League · Round '+(s.round+1),a:pair[0],b:pair[1]}:null}let q=s.playoffs.find(p=>!p.result);return q?{id:q.id,label:q.label,a:q.a,b:q.b}:null}
 function hash(n){let x=Math.sin(n*78.233+0.193)*43758.5453;return x-Math.floor(x)}
 function simulate(s,f,ratings=[]){const seed=s.number*31+s.games.length*19+f.a*271+f.b*97;const strength=i=>Math.min(100,Math.max(55,Number(ratings[i])||77));return {ra:Math.max(8,Math.floor(36+(strength(f.a)-70)*.5+hash(seed)*39)),rb:Math.max(8,Math.floor(36+(strength(f.b)-70)*.5+hash(seed+5)*39))}}
 function record(s,f,ra,rb,played,details={}){const winner=ra===rb?null:ra>rb?f.a:f.b;const result={id:f.id,label:f.label,a:f.a,b:f.b,ra,rb,ba:Math.max(1,Math.min(30,Number(details.ba)||30)),bb:Math.max(1,Math.min(30,Number(details.bb)||30)),winner,played:!!played};s.games.push(result);return result}
 function leagueResult(s,f,ra,rb,played,details){let result=record(s,f,ra,rb,played,details),a=s.table[f.a],b=s.table[f.b];a.p++;b.p++;a.for+=ra;a.against+=rb;b.for+=rb;b.against+=ra;if(ra===rb){a.pts++;b.pts++;a.t++;b.t++}else{let win=ra>rb?a:b,lose=ra>rb?b:a;win.pts+=2;win.w++;lose.l++}return result}
 function initPlayoffs(s){let top=standings(s).slice(0,4).map(x=>x.team);s.phase='playoffs';s.playoffs=[{id:'Q1',label:'Qualifier 1',a:top[0],b:top[1],result:null},{id:'E1',label:'Eliminator',a:top[2],b:top[3],result:null}]}
 function updateBracket(s){let q=s.playoffs.find(x=>x.id==='Q1'),e=s.playoffs.find(x=>x.id==='E1'),q2=s.playoffs.find(x=>x.id==='Q2'),final=s.playoffs.find(x=>x.id==='F');if(q?.result&&e?.result&&!q2){let loser=q.result.winner===q.a?q.b:q.a;s.playoffs.push({id:'Q2',label:'Qualifier 2',a:loser,b:e.result.winner,result:null})}else if(q2?.result&&!final)s.playoffs.push({id:'F',label:'Final',a:q.result.winner,b:q2.result.winner,result:null});else if(final?.result){s.champion=final.result.winner;s.phase='complete'}}
 function advance(s,id,userRuns,oppRuns,ratings=[],played=true,details={}){
  const f=next(s);if(!f||f.id!==id||!Number.isFinite(userRuns)||!Number.isFinite(oppRuns)||userRuns<0||oppRuns<0)return false;
  const userIn=f.a===s.team||f.b===s.team;
  let ra=userIn?(f.a===s.team?userRuns:oppRuns):userRuns,rb=userIn?(f.a===s.team?oppRuns:userRuns):oppRuns;ra=Math.round(ra);rb=Math.round(rb);const rate=f.a===s.team?{ba:details.userBalls,bb:details.oppBalls}:{ba:details.oppBalls,bb:details.userBalls};
  if(s.phase==='league'){for(let [a,b] of fixtures[s.round]){const fixture={id:f.id,label:f.label,a,b};if(a===f.a&&b===f.b)leagueResult(s,fixture,ra,rb,played,rate);else{let x=simulate(s,fixture,ratings);leagueResult(s,fixture,x.ra,x.rb,false)}}s.round++;if(s.round===ROUNDS)initPlayoffs(s);return true}
  if(ra===rb)return false;let p=s.playoffs.find(x=>x.id===id);p.result=record(s,f,ra,rb,played,rate);updateBracket(s);return true;
 }
 function simNext(s,ratings=[]){let f=next(s);if(!f)return false;let x=simulate(s,f,ratings);if(s.phase==='playoffs'&&x.ra===x.rb)x.ra++;return advance(s,f.id,f.a===s.team||f.b===s.team?(f.a===s.team?x.ra:x.rb):x.ra,f.a===s.team||f.b===s.team?(f.a===s.team?x.rb:x.ra):x.rb,ratings,false)}
 function autoAI(s,ratings=[]){let limit=4;while(s.phase==='playoffs'&&limit--){let f=next(s);if(!f||[f.a,f.b].includes(s.team))break;simNext(s,ratings)}}
 function valid(s,team){return !!(s&&s.version===1&&s.team===team&&Number.isInteger(s.number)&&s.number>=1&&['league','playoffs','complete'].includes(s.phase)&&Number.isInteger(s.round)&&s.round>=0&&s.round<=18&&Array.isArray(s.table)&&s.table.length===10&&s.table.every((x,i)=>x&&x.team===i&&['p','w','l','t','pts','for','against'].every(k=>Number.isFinite(x[k])&&x[k]>=0))&&Array.isArray(s.games)&&s.games.length<=94&&Array.isArray(s.playoffs)&&s.playoffs.length<=4&&(s.phase==='league'?s.round<18:s.round===18)&&s.playoffs.every(x=>x&&['Q1','E1','Q2','F'].includes(x.id)&&Number.isInteger(x.a)&&x.a>=0&&x.a<10&&Number.isInteger(x.b)&&x.b>=0&&x.b<10&&x.a!==x.b))}
 root.RisePremierModel={schedule,initial,standings,next,simulate,advance,simNext,autoAI,valid,ROUNDS};
})(typeof globalThis!=='undefined'?globalThis:window);
