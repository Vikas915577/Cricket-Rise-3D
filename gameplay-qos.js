(function(g){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function tolerance(base,bonus=0,rating=75,simple=false){
 return clamp(base+bonus+(rating-75)*.001+(simple?.012:0),.045,.16);
}
function staleInput(stamp,now,start){
 return Number.isFinite(stamp)&&stamp>=0&&stamp<=now&&now-stamp<10000&&stamp<start;
}
function stall(prev,now){const gap=now-prev;return Number.isFinite(prev)&&gap>350?gap-50:0}
function governor(){
 let tier=0,slow=0,good=0;
 return {get cap(){return [1.5,1.1,.8][tier]},get cadence(){return [15,32,40][tier]},get tier(){return tier},
 observe(ms){if(!Number.isFinite(ms))return false;
 if(ms>25){slow++;good=0}else if(ms<13){good++;slow=Math.max(0,slow-1)}else{slow=Math.max(0,slow-1);good=0}
 if(slow>=8&&tier<2){tier++;slow=good=0;return true}
 if(good>=120&&tier>0){tier--;slow=good=0;return true}return false}
 };
}
g.RiseGameplayQoS={tolerance,staleInput,stall,governor};
})(typeof window==='undefined'?globalThis:window);
