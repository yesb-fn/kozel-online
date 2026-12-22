/* Боты по уровням. Сильные боты не подглядывают: они знают только свои карты и то, что открыто,
   а остальное много раз «раздают» случайно и для каждого своего хода разыгрывают раунд до конца. */
(function(root){
const K=root.Kozel||require('./engine.js').Kozel,{R,S,PTS,side,canBeat,validLead}=K;
const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
const clone=g=>({...g,hands:g.hands.map(h=>[...h]),deck:[...g.deck],won:g.won.map(w=>[...w]),plays:g.plays.map(x=>({...x,cards:[...x.cards]})),best:g.best&&[...g.best],seen:[...g.seen],out:[...g.out],ask:[...g.ask],tk:[...g.tk],scores:[...g.scores],tot:[...g.tot],log:[],hid:[...(g.hid||[])],gone:[...g.gone],result:null});
function combos(h,k){const o=[];const go=(i,a)=>{if(a.length===k){o.push(a);return}for(let j=i;j<h.length;j++)go(j+1,[...a,h[j]])};go(0,[]);return o}
/* Скрытые от бота карты: чужие руки, закрытая колода, чужие закрытые сбросы */
function hidden(g,p){const known=new Set([...g.hands[p],...g.seen,...(g.hid||[]).filter(x=>x[0]===p).map(x=>x[1])]);if(g.open!=null)known.add(g.open);
  if(g.shown&&g.shown.p!==p&&g.hands[g.shown.p].includes(g.shown.c))known.add(g.shown.c);return[...Array(36).keys()].filter(c=>!known.has(c))}
function sample(g,p,U,rnd){const P=[...U];for(let i=P.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[P[i],P[j]]=[P[j],P[i]]}const m=new Map(U.map((c,i)=>[c,P[i]])),f=c=>m.has(c)?m.get(c):c,d=clone(g);
  d.hands=d.hands.map(h=>h.map(f));d.deck=d.deck.map(f);d.won=d.won.map(w=>w.map(f));d.plays.forEach(x=>x.cards=x.cards.map(f));d.hid=d.hid.map(([q,c])=>[q,f(c)]);return d}
function apply(d,p,m){if(m.mode==='pass')K.pass(d,p);else K.play(d,p,m.cards,m.mode)}
/* Доиграть раунд до конца быстрыми ходами */
function rollout(d,pol){let n=0;while(n++<400){const ph=d.phase;if(ph==='trick'){K.collect(d);continue}if(ph!=='play'&&ph!=='again')break;const q=d.turn;apply(d,q,pol(d,q))}return d}
/* Чем хорош итог раунда для стороны: штраф важнее всего, очки помогают отличать почти равные ходы */
function value(d,p){const r=d.result;if(!r)return 0;const s=side(d,p),mine=r.add[s];let v=-10*mine+.12*r.points[s];
  if(d.sides===3){r.add.forEach((a,i)=>{if(i!==s)v+=2*a})}else v+=4*r.add[1-s];
  /* Близко к 24: проиграть партию дороже, чем просто получить штраф */
  if(d.scores[s]>=K.LIMIT)v-=40;return v}
/* Ходы, которые стоит проверять */
function moves(g,p){const h=g.hands[p],tr=g.trump,o=[];
  if(!g.plays.length){for(let k=1;k<=h.length;k++)for(const c of combos(h,k))if(validLead(c))o.push({cards:c,mode:'lead'});
    if(o.length>26){const score=m=>m.cards.length*3-m.cards.reduce((s,c)=>s+PTS[R(c)]*.2+(S(c)===tr?3:0),0);o.sort((a,b)=>score(b)-score(a));o.length=26}return o}
  const k=g.best.length;if(h.length<k)return[{cards:[],mode:'pass'}];const all=combos(h,k);
  if(!g.out[p]){const b=all.filter(c=>canBeat(c,g.best,tr));b.sort((x,y)=>x.reduce((s,c)=>s+R(c)+(S(c)===tr?9:0),0)-y.reduce((s,c)=>s+R(c)+(S(c)===tr?9:0),0));b.slice(0,10).forEach(c=>o.push({cards:c,mode:'beat'}))}
  if(g.phase==='again')o.push({cards:[],mode:'pass'});
  else{const v=c=>c.reduce((s,x)=>s+PTS[R(x)]*4+R(x)+(S(x)===tr?20:0),0),f=[...all].sort((x,y)=>v(x)-v(y)),pick=[...f.slice(0,5),...f.slice(-2).filter(c=>!c.some(x=>S(x)===tr))];
    const seen=new Set();pick.forEach(c=>{const k=c.join();if(!seen.has(k)){seen.add(k);o.push({cards:c,mode:'fold'})}})}
  return o}
/* Перебор с «раздачами»: lvl задаёт сколько времени думать */
function search(g,p,ms,cap=600,rnd=Math.random){const ms0=moves(g,p);if(ms0.length===1)return ms0[0];const U=hidden(g,p),sum=ms0.map(()=>0);let n=0;const t=now();
  while(n<Math.min(6,cap)||(now()-t<ms&&n<cap)){const d0=sample(g,p,U,rnd);ms0.forEach((m,i)=>{const d=clone(d0);try{apply(d,p,m);rollout(d,K.think);sum[i]+=value(d,p)}catch(e){sum[i]-=1e3}});n++}
  let b=0;sum.forEach((v,i)=>{if(v>sum[b])b=i});return ms0[b]}
const rnd1=()=>Math.random();
/* Уровни как в шахматах */
const LV=[
 {elo:300,f:(g,p)=>{const m=moves(g,p);return m[Math.floor(rnd1()*m.length)]}},
 {elo:600,f:(g,p)=>rnd1()<.4?LV[0].f(g,p):K.think(g,p)},
 {elo:850,f:(g,p)=>K.think(g,p)},
 {elo:1350,f:(g,p)=>search(g,p,250,16)},
 {elo:1550,f:(g,p)=>search(g,p,1200,70)}];
/* Сколько «раздач» успевает перебрать этот телефон за секунду */
function speed(){const g=K.newGame(['a','b','c','d']);K.deal(g);const t=now();let n=0;while(now()-t<300){search(g,0,0,1);n++}return Math.round(n*(1000/300)*6)}
function play(g,p,lvl=3){const L=LV[Math.max(1,Math.min(5,lvl|0))-1];return L.f(g,p)}
root.KozelAI={speed,play,search,LV,hidden,moves};
})(typeof module!=='undefined'?module.exports:self);
