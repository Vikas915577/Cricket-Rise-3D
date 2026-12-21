/* Career chapter and franchise-player contracts; independent of manager auction. */
(function(g){
'use strict';
const chapters=[
 {id:'academy',name:'Academy debut',desc:'Earn a place in the academy XI by chasing a small total.',team:'Academy Hawks',opp:'Lane Lions',venue:'CITY GULLY',mode:'chase',overs:1,target:12,diff:'rookie',goal:'win',value:1,coins:65},
 {id:'district',name:'District selection',desc:'Defend 14 runs against the district selectors’ favourites.',team:'Academy Hawks',opp:'District Royals',venue:'DISTRICT PARK',mode:'defend',overs:1,target:15,diff:'rookie',goal:'win',value:1,coins:90},
 {id:'domestic',name:'Domestic breakthrough',desc:'A two-over all-round performance can earn a professional contract.',team:'Metro Warriors',opp:'North Stars',venue:'CAPITAL GROUND',mode:'full',overs:2,diff:'pro',goal:'win',value:1,coins:130},
 {id:'franchise',name:'Franchise trials',desc:'Prove your batting against a professional attack.',team:'Rising XI',opp:'Bengaluru Blaze',venue:'RISE ARENA',mode:'chase',overs:2,target:29,diff:'pro',goal:'win',value:1,coins:170},
 {id:'international',name:'International debut',desc:'Win on the world stage after completing a franchise contract.',team:'World Falcons',opp:'Ocean Titans',venue:'WORLD ARENA',mode:'full',overs:2,diff:'legend',goal:'win',value:1,coins:240},
 {id:'legend',name:'Legend final',desc:'The final five-over championship tests every skill.',team:'World Falcons',opp:'Legend Stars',venue:'LEGENDS ARENA',mode:'full',overs:5,diff:'legend',goal:'win',value:1,coins:400}
];
const teams=['Mumbai Storm','Chennai Guardians','Bengaluru Blaze','Delhi Falcons','Kolkata Phantoms','Punjab Warriors','Gujarat Thunder','Hyderabad Phoenix','Lucknow Legends','Rajasthan Hawks'];
const fresh=()=>({completed:[],attempts:{},contract:null,contracts:0,earned:0,franchiseRuns:0,franchiseWickets:0,history:[]});
const int=(n,max=1e7)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
function hydrate(v){const s=fresh();if(!v||typeof v!=='object')return s;s.completed=chapters.filter(c=>Array.isArray(v.completed)&&v.completed.includes(c.id)).map(c=>c.id);for(const c of chapters)s.attempts[c.id]=int(v.attempts?.[c.id]);for(const k of ['contracts','earned','franchiseRuns','franchiseWickets'])s[k]=int(v[k]);const c=v.contract;if(c&&teams.includes(c.team)&&['batter','bowler','allrounder'].includes(c.role)&&[60,85,110].includes(c.pay))s.contract={team:c.team,role:c.role,pay:c.pay,played:int(c.played,4),wins:int(c.wins,4)};s.history=Array.isArray(v.history)?v.history.filter(h=>h&&teams.includes(h.team)&&['Won','Lost','Tied'].includes(h.result)).slice(-20).map(h=>({team:h.team,result:h.result,runs:int(h.runs,999),wickets:int(h.wickets,10),pay:int(h.pay,500)})):[];return s}
function next(s){return chapters.find(c=>!s.completed.includes(c.id))}
function available(s,c){return next(s)?.id===c.id&&(c.id!=='international'||s.contracts>=1)}
function offers(s,j){if(!s.completed.includes('franchise'))return [];let i=(s.contracts*3)%teams.length;return [0,1,2].map((v)=>({team:teams[(i+v)%teams.length],role:['batter','bowler','allrounder'][v],pay:[60,85,110][v],min:[0,48,65][v]})).map(o=>({...o,eligible:(j.form*.65+j.fitness*.35)>=o.min}))}
function sign(s,j,team){if(s.contract&&s.contract.played<4)return false;const o=offers(s,j).find(x=>x.team===team&&x.eligible);if(!o)return false;s.contract={team:o.team,role:o.role,pay:o.pay,played:0,wins:0};return true}
function settle(s,ctx,win,tie,runs,wickets){if(ctx.storyChapter){const c=chapters.find(x=>x.id===ctx.storyChapter);if(!c||!available(s,c))return {coins:0,note:''};s.attempts[c.id]=(s.attempts[c.id]||0)+1;if(!win)return {coins:0,note:'Chapter not cleared. Replay the trial.'};s.completed.push(c.id);return {coins:c.coins,note:'Chapter cleared: '+c.name+' · +'+c.coins+' coins'}}
const c=s.contract;if(!ctx.storyContract||!c||c.played>=4||ctx.storyContract!==c.team||ctx.storyRound!==c.played+1)return {coins:0,note:''};c.played++;if(win)c.wins++;let bonus=c.pay+(win?25:0);if(c.played===4){s.contracts++;if(c.wins>=3)bonus+=100}s.earned+=bonus;s.franchiseRuns+=int(runs);s.franchiseWickets+=int(wickets);s.history.push({team:c.team,result:win?'Won':tie?'Tied':'Lost',runs:int(runs),wickets:int(wickets),pay:bonus});s.history=s.history.slice(-20);return {coins:bonus,note:'Franchise salary +'+bonus+' coins'+(c.played===4?' · Contract completed':'')}}
const api={chapters,teams,fresh,hydrate,next,available,offers,sign,settle};g.RiseStoryModel=api;
if(g.CricketCareer){const C=g.CricketCareer,oldFresh=C.fresh,oldHydrate=C.hydrate;C.fresh=()=>({...oldFresh(),story:fresh()});C.hydrate=v=>({...oldHydrate(v),story:hydrate(v?.story)})}
})(globalThis);
