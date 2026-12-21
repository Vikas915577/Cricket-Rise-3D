/* Cricket Rise original short-format rules. State is independent of rendering. */
(function(g){
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function innings(lineup=[],limit=5){
 const names=lineup.length?lineup.slice():Array.from({length:Math.max(2,limit+1)},(_,i)=>({id:i,name:'Batter '+(i+1)}));
 const players=names.map((p,i)=>({id:p.id??i,name:p.name||'Batter '+(i+1),rating:Number(p.rating)||null,role:p.role||'',persona:p.persona||'',runs:0,balls:0,fours:0,sixes:0,out:false}));
 return {players,striker:0,non:1,next:2,legal:0,score:0,wickets:0,extras:0,freeHit:false,partnership:0,previous:[],bowling:{}};
}
function settle(s,e){
 const noBall=!!e.noBall,wide=!!e.wide&&!noBall,illegal=wide||noBall,protectedBall=s.freeHit||noBall;
 const extra=illegal?1:0,runs=Math.max(extra,Math.floor(Number(e.runs)||0)),kind=String(e.grade||'').toUpperCase(),runOut=kind.includes('RUN OUT');
 let w=!!e.w;if(w&&protectedBall&&!runOut)w=false;if(w&&wide&&!runOut&&!kind.includes('STUMP'))w=false;
 const batRuns=wide?0:Math.max(0,runs-extra),crossings=Math.max(0,runs-extra),p=s.players[s.striker];
 if(p&&!wide){p.runs+=batRuns;if(!noBall||batRuns>0)p.balls++;if(batRuns===4)p.fours++;if(batRuns===6)p.sixes++}
 if(e.bowler){s.bowling??={};const id=String(e.bowlerId??e.bowler),f=s.bowling[id]??(s.bowling[id]={name:e.bowler,style:e.bowlerStyle||'',legal:0,runs:0,wickets:0,wides:0,noBalls:0});f.runs+=runs;if(!illegal)f.legal++;if(w&&!runOut)f.wickets++;if(wide)f.wides++;if(noBall)f.noBalls++;}
 s.score+=runs;s.extras+=wide?runs:extra;s.partnership+=runs;if(!illegal)s.legal++;
 // Completed runs count before a run-out, not on a catch/bowled dismissal.
 if(crossings%2&&(!w||runOut))[s.striker,s.non]=[s.non,s.striker];
 if(w){const end=runOut&&e.dismissedEnd==='non'?'non':'striker',out=s.players[s[end]];if(out)out.out=true;s.wickets++;s.previous.push(s.partnership);s.partnership=0;if(s.next<s.players.length)s[end]=s.next++}
 if(!illegal&&s.legal%6===0)[s.striker,s.non]=[s.non,s.striker];
 s.freeHit=noBall||s.freeHit&&illegal;
 return {runs,w,wide,noBall,legal:!illegal,extra:wide?runs:extra,batRuns,freeHit:s.freeHit};
}
function pitch(base,balls,maxBalls,inningsNo=1){let wear=clamp((balls+(inningsNo-1)*maxBalls)/Math.max(12,maxBalls*2),0,1);return {base,wear,dew:inningsNo===2?wear*.30:0}}
function fieldResult({type,progress,accuracy=.5,positionError=1,runs=1,tolerance=.09,throwEnd='striker',traceDistance=12}){
 const timing=clamp(1-Math.abs(progress-.82)/Math.max(.035,tolerance*2.5),0,1);
 const positioning=clamp(1-positionError/1.2,0,1),quality=timing*.62+positioning*.38;
 if(type==='catch')return quality>=.70?{runs:0,w:true,grade:'CATCH TAKEN',quality}:{runs:Math.max(1,runs),w:false,grade:'CATCH DROPPED',quality};
 // A close-run opportunity depends on distance, direction of throw and release.
 const close=traceDistance<23&&runs>0,correct=throwEnd===(traceDistance<12?'striker':'non');
 if(close&&correct&&quality>=.89&&accuracy>=.5)return {runs:Math.max(0,runs-1),w:true,grade:'DIRECT HIT · RUN OUT',quality};
 return quality>=.64?{runs:Math.max(0,runs-1),w:false,grade:'QUICK THROW · RUN SAVED',quality}:{runs,w:false,grade:'MISFIELD',quality};
}
function lineup(team,personal=null){
 const names=['A. Mehra','V. Nair','R. Bedi','K. Suri','D. Shah','S. Rao','N. Patel','A. Malik','R. Suri','K. Nair','D. Rao'];
 const roles=['Batter','Batter','Batter','Keeper','All-rounder','All-rounder','All-rounder','Bowler','Bowler','Bowler','Bowler'];
 const personas=['aggressive','anchor','anchor','aggressive','finisher','finisher','anchor','tail','tail','tail','tail'];
 const ratings=[77,75,78,72,73,71,67,60,56,53,49];
 let hash=Array.from(team||'Team').reduce((n,c)=>(n+c.charCodeAt(0))%11,0);
 return names.map((name,i)=>({id:team+'-'+i,name:i===0&&personal?.name?personal.name:names[(i+hash)%names.length],role:i===0&&personal?.name?personal.role||'Batter':roles[i],rating:i===0&&personal?.name?personal.rating||ratings[i]:clamp(ratings[i]+hash-5,45,90),persona:personas[i]}));
}
g.RiseMatchRules={innings,settle,pitch,fieldResult,lineup};
})(globalThis);
