'use strict';
(()=>{
const key='cricket-rise-challenges-v1';
const challenges=[
{id:'last-over',name:'Last over thriller',detail:'18 runs · 6 balls',mode:'chase',overs:1,target:18,diff:'pro',xp:90,coins:100},
{id:'defend-nine',name:'Defend nine',detail:'Defend 9 runs · 6 balls',mode:'defend',overs:1,target:10,diff:'pro',xp:90,coins:100},
{id:'super-over',name:'Super over showdown',detail:'Bat and bowl · 1 over each',mode:'full',overs:1,diff:'pro',xp:110,coins:120},
{id:'power-chase',name:'Power chase',detail:'50 runs · 30 balls',mode:'chase',overs:5,target:50,diff:'legend',xp:140,coins:160},
{id:'bowling-clinic',name:'Bowling clinic',detail:'Defend 24 · 2 overs',mode:'defend',overs:2,target:25,diff:'legend',xp:120,coins:130}
];
let cleared=[];try{const v=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(v))cleared=[...new Set(v.filter(id=>challenges.some(c=>c.id===id)))]}catch{}
function render(){const list=document.getElementById('challengeCards');if(!list)return;document.getElementById('challengeCount').textContent=cleared.length+'/'+challenges.length+' completed';list.replaceChildren(...challenges.map(c=>{let card=make('article','challenge-card'),status=make('span','challenge-status',cleared.includes(c.id)?'Completed':'Challenge'),heading=make('h4','',c.name),detail=make('p','',c.detail),reward=make('small','',cleared.includes(c.id)?'Bonus already earned':'+'+c.xp+' XP · '+c.coins+' coins');let play=button(cleared.includes(c.id)?'Replay challenge':'Play challenge',()=>{if(crActive()&&matchContext.kind==='challenge'&&matchContext.challengeId===c.id){showView('play');setPaused(false);return}launchMatch({...c,kind:'challenge',challengeId:c.id,title:c.name,venue:'RISE ARENA',opponent:'Rival XI'})});card.append(status,heading,detail,reward,play);return card}))}
function settle(id,win){let c=challenges.find(x=>x.id===id);if(!c||!win||cleared.includes(id))return '';cleared.push(id);try{localStorage.setItem(key,JSON.stringify(cleared))}catch{}profile.xp+=c.xp;profile.coins+=c.coins;render();return ' · Challenge cleared! +'+c.xp+' XP +'+c.coins+' coins.'}
window.RiseChallenges={render,settle};render();
})();
