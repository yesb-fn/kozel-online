/* Правила «Козла»: чистые функции без интерфейса. Позже этот же файл пойдёт в онлайн-версию. */
(function(root){
const RANKS=['6','7','8','9','В','Д','К','10','Т'], PTS=[0,0,0,0,2,3,4,10,11], LIMIT=24;
const R=c=>c>>2, S=c=>c&3, pts=a=>a.reduce((s,c)=>s+PTS[R(c)],0);
const sidesOf=n=>n===2||n===4?2:3, side=(g,p)=>p%g.sides;
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function newGame(names,rnd=Math.random){const n=names.length,k=sidesOf(n);
  if(![2,3,4,6].includes(n))throw Error('players');
  return{v:1,n,names,sides:k,scores:Array(k).fill(0),carry:0,round:0,dealer:Math.floor(rnd()*n),phase:'deal',hands:names.map(()=>[]),deck:[],plays:[],won:Array(k).fill(0).map(()=>[]),tk:Array(k).fill(0),log:[],seen:[],mult:1}}
function deal(g,rnd=Math.random){
  let d=shuffle([...Array(36).keys()],rnd),t;
  g.round++;g.tk=Array(g.sides).fill(0);g.log=g.log||[];g.seen=[];g.plays=[];g.best=null;g.winner=null;g.result=null;g.out=g.names.map(()=>false);g.cnt=0;g.ask=[];g.won=g.won.map(()=>[]);g.hands=g.names.map(()=>[]);
  if(g.n===6){t=d[0];shuffle(d,rnd)}
  for(let i=0;i<6;i++)for(let k=1;k<=g.n;k++)g.hands[(g.dealer+k)%g.n].push(d.shift());
  if(g.n===6){g.open=null;g.pending=false}
  else{t=d.shift();const r=R(t);d.splice(r===8?0:r===0?d.length-1:5,0,t);g.open=t;g.pending=r!==8;g.seen.push(t)}
  g.deck=d;g.trumpCard=t;g.trump=S(t);
  g.special=R(t)===8||R(t)===0;g.mult=1+g.carry+(g.special?1:0);
  g.turn=g.lead=(g.dealer+1)%g.n;g.phase='play';return g}
const beats=(a,b,tr)=>S(a)===S(b)?R(a)>R(b):S(a)===tr;
function canBeat(cards,best,tr){if(cards.length!==best.length)return false;
  const used=[];const go=i=>i===best.length||cards.some((c,j)=>{if(used[j]||!beats(c,best[i],tr))return false;used[j]=1;const ok=go(i+1);used[j]=0;return ok});return go(0)}
const validLead=c=>c.length>0&&(c.every(x=>S(x)===S(c[0]))||c.every(x=>R(x)===R(c[0])));
function play(g,p,cards,mode){ // mode: lead | beat | fold
  if(!['play','again'].includes(g.phase)||g.turn!==p)throw Error('turn');
  const h=g.hands[p];if(new Set(cards).size!==cards.length||!cards.every(c=>h.includes(c)))throw Error('cards');
  if(!g.plays.length){if(!validLead(cards))throw Error('lead');mode='lead'}
  else if(mode==='beat'){if(g.out[p])throw Error('out');if(!canBeat(cards,g.best,g.trump))throw Error('beat')}
  else{if(g.phase==='again')throw Error('again');mode='fold';if(cards.length!==g.best.length)throw Error('count')}
  g.hands[p]=h.filter(c=>!cards.includes(c));
  g.plays.push({p,cards,mode});
  if(mode!=='fold'){g.best=cards;g.winner=p;g.seen.push(...cards)}
  else g.out[p]=true;
  if(g.phase==='again'){g.phase='play';g.cnt=0;g.ask=[]}
  if(++g.cnt<g.n){g.turn=(p+1)%g.n;return g}
  // Круг закончен: новый круг может открыть только тот, кто начинал взятку. Не перебил он, взятка закончена.
  const q=g.lead;g.ask=q!==g.winner&&!g.out[q]&&side(g,q)!==side(g,g.winner)&&options(g,q).length?[q]:[];
  return nextAsk(g)}
/* Докинуть к своему ходу, пока никто не ответил. */
const canAdd=(g,p,cards)=>g.phase==='play'&&g.plays.length===1&&g.plays[0].p===p&&cards.length>0&&cards.every(c=>g.hands[p].includes(c))&&validLead([...g.plays[0].cards,...cards]);
function add(g,p,cards){if(!canAdd(g,p,cards))throw Error('add');g.hands[p]=g.hands[p].filter(c=>!cards.includes(c));g.best=g.plays[0].cards=[...g.plays[0].cards,...cards];g.seen.push(...cards);return g}
const nextAsk=g=>{if(g.ask.length){g.phase='again';g.turn=g.ask[0]}else g.phase='trick';return g};
const options=(g,p)=>g.hands[p].length<g.best.length?[]:combos(g.hands[p],g.best.length).filter(c=>canBeat(c,g.best,g.trump));
function pass(g,p){if(g.phase!=='again'||g.turn!==p)throw Error('pass');g.ask.shift();return nextAsk(g)}
function collect(g){const w=g.winner;if(g.tk)g.tk[side(g,w)]++;g.won[side(g,w)].push(...g.plays.flatMap(x=>x.cards));g.plays=[];g.best=null;g.changed=false;g.out=g.names.map(()=>false);g.cnt=0;g.ask=[];
  for(let k=0;g.deck.length&&g.hands.some(h=>h.length<6);k++){const p=(w+k)%g.n;if(g.hands[p].length>=6)continue;
    const c=g.deck.shift();g.hands[p].push(c);
    if(c===g.open){g.open=null;if(g.pending){g.pending=false;if(g.deck.length){const t=g.deck[0];g.open=g.trumpCard=t;g.trump=S(t);g.seen.push(t);g.changed=true}}}}
  g.turn=g.lead=w;g.phase='play';
  if(g.hands.every(h=>!h.length))finish(g,w);return g}
function rate(points,dry){const n=points.length,max=Math.max(...points),tie60=points.filter(x=>x===60).length===2;
  const safe=n===3&&!dry.some(Boolean)?31:41;
  return{tie60,safe,base:points.map((x,i)=>dry[i]||(n===3&&tie60&&x===0)?6:(n===2?x>=60:x===max)?0:x>=safe?2:4)}}
function finish(g,last){const points=g.won.map(pts),r=rate(points,g.won.map(w=>!w.length));
  const add=r.base.map(b=>b*g.mult);g.scores=g.scores.map((s,i)=>s+add[i]);
  g.result={points,base:r.base,add,mult:g.mult,tie60:r.tie60,safe:r.safe};g.log=g.log||[];g.log.push({p:points,a:add,b:r.base,m:g.mult,t:g.tk||g.won.map(w=>+!!w.length)});g.carry=r.tie60?g.carry+1:0;g.dealer=last;
  const m=Math.max(...g.scores);g.phase=m>=LIMIT?'over':'round';g.losers=m>=LIMIT?g.scores.flatMap((s,i)=>s===m?[i]:[]):[]}
function next(g){g.phase='deal';g.plays=[];return g}
/* Бот видит только свои карты и то, что лежало открыто. */
function combos(h,k){const o=[];const go=(i,a)=>{if(a.length===k){o.push(a);return}for(let j=i;j<h.length;j++)go(j+1,[...a,h[j]])};go(0,[]);return o}
function think(g,p){const h=g.hands[p],tr=g.trump,sum=(a,f)=>a.reduce((s,c)=>s+f(c),0);
  const keep=c=>R(c)*.5+PTS[R(c)]*.35+(S(c)===tr?7:0);
  if(!g.plays.length){const un=[...Array(36).keys()].filter(c=>!h.includes(c)&&!g.seen.includes(c));let top=null,bs=-1e9;
    const opp=g.hands.reduce((s,x,i)=>s+(side(g,i)!==side(g,p)?x.length:0),0);
    for(let k=1;k<=h.length;k++)for(const c of combos(h,k)){if(!validLead(c))continue;
      const pb=c.reduce((q,x)=>q*Math.min(1,un.filter(u=>beats(u,x,tr)).length/Math.max(1,un.length)*opp*.75),1);
      const v=(1-pb)*(pts(c)*.8+k*6)-pb*pts(c)*1.4-(g.deck.length?sum(c,keep)*.55:sum(c,keep)*.15);
      if(v>bs){bs=v;top=c}}
    return{cards:top,mode:'lead'}}
  const k=g.best.length,all=combos(h,k),mate=side(g,g.winner)===side(g,p),last=g.phase==='play'&&g.cnt===g.n-1,again=g.phase==='again';
  const cheap=all.reduce((a,c)=>{const v=sum(c,x=>PTS[R(x)]*1.5+keep(x));return!a||v<a.v?{c,v}:a},null).c;
  if(mate){if(last||g.best.every(c=>S(c)===tr||R(c)>=7)){const f=all.reduce((a,c)=>{const v=sum(c,x=>PTS[R(x)]-(S(x)===tr?9:0));return!a||v>a.v?{c,v}:a},null).c;return{cards:f,mode:'fold'}}return{cards:cheap,mode:'fold'}}
  const b=g.out[p]?null:all.filter(c=>canBeat(c,g.best,tr)).map(c=>({c,v:sum(c,keep)})).sort((a,b)=>a.v-b.v)[0];
  if(b){const pot=pts(g.plays.filter(x=>x.mode!=='fold').flatMap(x=>x.cards));
    if(pot+pts(b.c)*(last?.8:.1)+pts(cheap)+4+(g.deck.length?0:6)+(g.won[side(g,p)].length?0:4)>b.v*.8)return{cards:b.c,mode:'beat'}}
  if(again)return{cards:[],mode:'pass'};
  return{cards:cheap,mode:'fold'}}
root.Kozel={RANKS,PTS,LIMIT,R,S,pts,side,sidesOf,newGame,deal,play,pass,add,canAdd,options,collect,next,canBeat,validLead,rate,think};
})(typeof module!=='undefined'?module.exports:self);
