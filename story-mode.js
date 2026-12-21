/* Feature isolated from existing career/auction/graphics implementation. */
(function(){
'use strict';
const S=window.RiseStoryModel;if(!S||!document.querySelector('.cr-career-tabs'))return;
const $s=id=>document.getElementById(id),story=()=>profile.journey.plus.story??(profile.journey.plus.story=S.fresh());
const makeEl=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
const btn=(text,action,disabled=false)=>{const b=makeEl('button',text,'cr-cta');b.type='button';b.disabled=disabled;b.onclick=action;return b};
const card=(title,desc)=>{const a=makeEl('article','','cr-panel story-card');a.append(makeEl('h3',title),makeEl('p',desc));return a};
const tabs=document.querySelector('.cr-career-tabs'),view=$s('careerView');
const section=makeEl('div','','cr-tab-panel');section.dataset.cpanel='story';section.hidden=true;
const tab=makeEl('button','Story & franchise');tab.type='button';tab.dataset.ctab='story';tab.setAttribute('aria-pressed','false');tab.onclick=()=>{crCareerTab('story');render();window.scrollTo(0,0)};tabs.append(tab);view.append(section);
const style=makeEl('style');style.textContent='.story-chapters{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:10px}.story-card{display:flex;flex-direction:column;gap:8px;margin:0!important;padding:16px!important}.story-card h3,.story-card p{margin:0!important}.story-card p{line-height:1.45;font-size:14px}.story-card button{margin-top:auto;min-height:44px}.story-card small{color:#c7d7e5;font-size:13px}.story-section{display:grid;gap:12px;margin-bottom:16px}.story-banner{border-left:3px solid #f8d76c}.story-card[data-done=true]{border-color:#608768!important}.story-card:has(button:disabled){opacity:.82}';document.head.append(style);
function launch(c){
 if(crActive()){showView('play');setPaused(false);return}
 if(profile.journey.fitness<35)return;
 const f=crFixture();const context={...f,title:'Story · '+c.name,team:c.team,opponent:c.opp,venue:c.venue,mode:c.mode,overs:c.overs,target:c.target,diff:c.diff,storyChapter:c.id,crRole:c.mode==='chase'?'batter':c.mode==='defend'?'bowler':'allrounder',crRank:c.name,crObjective:{type:'win',value:1,text:'Win '+c.name,xp:35,coins:30}};
 launchMatch(context);
}
function launchContract(){
 const s=story(),c=s.contract;if(!c||c.played>=4||profile.journey.fitness<35)return;if(crActive()){showView('play');setPaused(false);return}
 const idx=S.teams.indexOf(c.team),opp=S.teams[(idx+c.played+1)%S.teams.length],mode=c.role==='batter'?'chase':c.role==='bowler'?'defend':'full';
 launchMatch({...crFixture(),title:'Franchise player · '+c.team+' · Match '+(c.played+1)+'/4',team:c.team,opponent:opp,venue:'RISE ARENA',mode,overs:2,target:mode==='full'?undefined:mode==='chase'?25:24,diff:'pro',crRole:c.role,crRank:'Franchise player',storyContract:c.team,storyRound:c.played+1,crObjective:{type:'win',value:1,text:'Win franchise fixture',xp:35,coins:30}});
}
function render(){
 const s=story(),j=profile.journey,n=S.next(s);section.replaceChildren();
 const top=card('Road to legend',s.completed.length+' / '+S.chapters.length+' chapters cleared · '+(n?'Next: '+n.name:'Every chapter completed!'));top.classList.add('story-banner');if(j.fitness<35){top.append(makeEl('small','Fitness below 35. Rest before playing.'),btn('Rest day',()=>{crRest();render()},crActive()))}section.append(top);
 const sg=makeEl('div','','story-section'),grid=makeEl('div','','story-chapters');sg.append(makeEl('h3','Playable story chapters'),grid);
 for(const c of S.chapters){const done=s.completed.includes(c.id),open=S.available(s,c),a=card(c.name,c.desc);a.dataset.done=String(done);a.append(makeEl('small',c.overs+' over'+(c.overs===1?'':'s')+' · '+c.diff+' · Reward '+c.coins+' coins'),makeEl('small',done?'Cleared':c.id==='international'&&n?.id===c.id?'Finish one franchise player contract first':open?'Ready · '+(s.attempts[c.id]||0)+' attempts':'Complete the previous chapter'));a.append(btn(done?'Cleared':open?(crActive()?'Resume match':'Play chapter'):'Locked',()=>launch(c),!open||j.fitness<35));grid.append(a)}section.append(sg);
 const fg=makeEl('div','','story-section');fg.append(makeEl('h3','Franchise player career'));
 if(!s.completed.includes('franchise'))fg.append(card('Scout interest','Win Franchise trials to unlock offers. This is your personal playing career, separate from the existing team-manager auction.'));
 else{const c=s.contract;if(c&&c.played<4){const a=card(c.team,'Signed as '+CR_ROLES[c.role]+' · '+c.played+'/4 fixtures · '+c.wins+' wins · '+c.pay+' coins per match');a.append(btn(crActive()?'Resume match':'Play contract fixture',launchContract,j.fitness<35));fg.append(a)}
 else{const ogrid=makeEl('div','','story-chapters');for(const o of S.offers(s,j)){const a=card(o.team,CR_ROLES[o.role]+' · '+o.pay+' coins per match · four fixtures');a.append(makeEl('small',o.eligible?'Available offer':'Improve form and fitness to reach '+o.min+' selection'),btn('Sign offer',()=>{if(S.sign(s,j,o.team)){saveCareer();render()}},!o.eligible||crActive()));ogrid.append(a)}fg.append(ogrid)}
 const stats=card('Contract record',s.contracts+' completed · '+s.earned+' coins earned · '+s.franchiseRuns+' runs · '+s.franchiseWickets+' wickets');for(const h of s.history.slice(-5).reverse())stats.append(makeEl('small',h.team+' · '+h.result+' · '+h.runs+' R / '+h.wickets+' W · +'+h.pay+' coins'));fg.append(stats)}
 fg.append(btn('Manage league franchise / auction',()=>showView('auction')));section.append(fg);
}
const originalReward=crReward;crReward=function(win,tie,runs,wickets){const note=originalReward(win,tie,runs,wickets);if(matchContext.kind!=='career')return note;const result=S.settle(story(),matchContext,win,tie,runs,wickets);profile.coins+=result.coins;return note+(result.note?' · '+result.note:'')};
const originalRender=renderAll;renderAll=function(){originalRender();render()};render();
})();
