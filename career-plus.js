/* Career progression, deterministic schedule and performance bonuses. */
(function(g){
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const sponsorList=[{id:'academy',name:'Academy Gear',matches:3,objectives:2,bonus:100},{id:'city',name:'City Sports',matches:8,objectives:5,bonus:240},{id:'elite',name:'Elite Willow',matches:16,objectives:10,bonus:550}];
const teams=['Lane Lions','Park Panthers','Academy Hawks','City Strikers','District Royals','North Stars','Metro Warriors','Capital Royals','Harbor Giants','Ocean Titans','World Falcons','Legend Stars'];
function fresh(){return {contract:null,claimed:[],bestRuns:0,bestWickets:0,streak:0,longestStreak:0,seasonResults:[],totalContract:0,captain:false};}
function hydrate(v){let x=fresh();if(!v||typeof v!=='object')return x;for(let k of ['bestRuns','bestWickets','streak','longestStreak','totalContract'])if(Number.isFinite(v[k]))x[k]=clamp(Math.floor(v[k]),0,9999999);x.captain=!!v.captain;x.claimed=Array.isArray(v.claimed)?[...new Set(v.claimed.filter(id=>sponsorList.some(s=>s.id===id)))]:[];if(v.contract&&typeof v.contract.id==='string'&&Number.isFinite(v.contract.remaining)&&Number.isFinite(v.contract.bonus))x.contract={id:v.contract.id.slice(0,30),remaining:clamp(Math.floor(v.contract.remaining),0,4),bonus:clamp(Math.floor(v.contract.bonus),0,1000)};if(Array.isArray(v.seasonResults))x.seasonResults=v.seasonResults.filter(i=>i&&Number.isFinite(i.season)&&['Won','Lost','Tied'].includes(i.result)).slice(-24).map(i=>({season:clamp(Math.floor(i.season),1,99999),round:clamp(Math.floor(i.round)||1,1,8),opponent:String(i.opponent||'Opponent').slice(0,50),result:i.result,runs:clamp(Number(i.runs)||0,0,999),wickets:clamp(Number(i.wickets)||0,0,10)}));return x;}
function selection(j){return Math.round(clamp(j.form*.65+j.fitness*.35,0,100));}
function matchBoost(j){let form=clamp((j.form-70)*.00045,-.03,.016),fitness=clamp((j.fitness-85)*.00048,-.025,.008);return {timing:form+fitness,rating:Math.round((j.form-70)*.17+(j.fitness-85)*.10)};}
function schedule(j,rank,club){let season=1+Math.floor(j.matches/8),round=j.matches%8+1,offset=clamp(rank,0,6)*2,pool=teams.filter(x=>x!==club);let list=Array.from({length:8},(_,i)=>({round:i+1,opponent:pool[(offset+(season-1)*3+i*3)%pool.length],label:i===7?'Season finale':i===3?'Derby':'League fixture'}));return {season,round,list,next:list[round-1]};}
function sign(c){return {id:c.id,remaining:4,bonus:c.bonus};}
function reward(j,info){
 let x=j.plus,bonus=0,notes=[];
 if(x.contract?.remaining>0){bonus=x.contract.bonus;x.contract.remaining--;x.totalContract+=bonus;notes.push('Contract +'+bonus+' coins');if(x.contract.remaining===0)notes.push('Contract expired');}
 if(info.win)x.streak++;else x.streak=0;x.longestStreak=Math.max(x.longestStreak,x.streak);x.bestRuns=Math.max(x.bestRuns,info.runs);x.bestWickets=Math.max(x.bestWickets,info.wickets);
 x.seasonResults.push({season:info.season,round:info.round,opponent:info.opponent,result:info.win?'Won':info.tie?'Tied':'Lost',runs:info.runs,wickets:info.wickets});x.seasonResults=x.seasonResults.slice(-24);
 if(!x.captain&&j.wins>=5&&j.form>=75){x.captain=true;notes.push('Captaincy earned');bonus+=80;}
 let seasonGames=x.seasonResults.filter(z=>z.season===info.season),wins=seasonGames.filter(z=>z.result==='Won').length;
 if(info.round===8){let seasonBonus=wins>=5?180:60;bonus+=seasonBonus;notes.push('Season complete · '+wins+'/8 wins · +'+seasonBonus+' coins');}
 return {bonus,notes};
}
function sponsors(j){return sponsorList.map(s=>({...s,eligible:j.matches>=s.matches&&j.objectives>=s.objectives,claimed:j.plus.claimed.includes(s.id)}));}
function claim(j,id){let s=sponsors(j).find(x=>x.id===id);if(!s||!s.eligible||s.claimed)return 0;j.plus.claimed.push(id);return s.bonus;}
g.CricketCareer={fresh,hydrate,selection,matchBoost,schedule,sign,reward,sponsors,claim};
})(globalThis);
