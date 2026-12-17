/* Рейтинг Эло и статистика: чистые функции. В онлайне те же формулы посчитают рейтинг игр с друзьями. */
(function(root){
const START=1000,BOT=1000,CAL=5,STEPS=[900,1100,1250,1400];
const exp=(a,b)=>1/(1+10**((b-a)/400)),title=e=>STEPS.filter(s=>e>=s).length;
/* scores: штраф сторон, ratings: средний рейтинг сторон, i: чья сторона */
function delta(scores,ratings,i,played){const k=played<CAL?100:played<15?40:24;let s=0;scores.forEach((x,j)=>{if(j!==i)s+=(scores[i]<x?1:scores[i]===x?.5:0)-exp(ratings[i],ratings[j])});return Math.round(k*s/(scores.length-1))}
/* Первые 5 игр калибровочные: рейтинг скрыт и меняется крупными шагами */
const rated=P=>P.n==null?P.games.filter(x=>!x.q).length:P.n,cal=P=>Math.max(0,CAL-rated(P));
/* В профиле друзьям видно одно число: целая часть рейтинг, десятые показывают калибровку (.1 значит 0 игр, .5 значит 4 игры) */
/* Тысячные доли того же числа: номер аватарки (до 49) */
const pack=P=>+(P.elo+(cal(P)?(rated(P)+1)/10:0)+(P.ava||0)/1000).toFixed(3),unpack=e=>{e=Number(e)||START+.1;const r=Math.floor(e+1e-6),m=Math.round((e-r)*1000),c=Math.floor(m/100);return{elo:r,cal:c>0,n:Math.max(0,c-1),a:m%100}};
const fresh=()=>({v:1,elo:START,peak:START,games:[]});
/* elos: рейтинг каждого места (я на месте 0), rated: менять ли рейтинг */
function record(P,g,now,elos,count=true){const S=g.sides0,place=g.place,mates=g.n0/S,e=elos?elos.map((x,i)=>i?x:P.elo):g.names0.map((_,i)=>i?BOT:P.elo),r=place.map((_,s)=>e.reduce((q,x,i)=>q+(i%S===s?x:0),0)/mates),e0=P.elo,played=rated(P),e1=count?Math.max(100,e0+delta(place,r,0,played)):e0;
  const res=place[0]===1?0:place[0]===Math.max(...place)?2:1;
  P.games.push({d:now,n:g.n0,s:[...g.tot],r:g.log,res,e0,e1,...(count?{}:{q:1})});if(count)P.n=played+1;if(P.games.length>500)P.games.shift();P.elo=e1;if(!cal(P))P.peak=played<CAL?e1:Math.max(P.peak,e1);return{e0,e1,res}}
function summary(P){const G=P.games,R=G.flatMap(x=>x.r).filter(x=>x.p[0]!=null),cnt=f=>R.filter(f).length,avg=f=>R.length?R.reduce((s,x)=>s+f(x),0)/R.length:0;let cur=0,best=0;G.forEach(x=>{cur=x.res===0?cur+1:0;best=Math.max(best,cur)});
  return{games:G.length,wins:G.filter(x=>x.res===0).length,goat:G.filter(x=>x.res===2).length,cur,best,rounds:R.length,base:Object.fromEntries([0,2,4,6].map(b=>[b,cnt(x=>x.b[0]===b)])),avg:avg(x=>x.p[0]),tricks:avg(x=>x.t[0]),top:R.reduce((m,x)=>Math.max(m,x.p[0]),0),dryTo:cnt(x=>x.t.some((t,i)=>i&&t===0)),ties:cnt(x=>x.p.filter(p=>p===60).length===2),mode:[2,3,4,6].map(n=>{const a=G.filter(x=>x.n===n);return{n,games:a.length,wins:a.filter(x=>x.res===0).length}})}}
root.KozelStats={CAL,rated,cal,pack,unpack,START,STEPS,exp,title,delta,fresh,record,summary};
})(typeof module!=='undefined'?module.exports:self);
