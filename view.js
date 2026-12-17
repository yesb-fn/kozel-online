/* Что видит игрок: открытая часть стола + его рука. Чужие карты заменены «пустышками», их настоящих значений в телефоне нет. */
(function(root){
/* Открытая часть полного состояния (её читают все за столом) */
function mask(g){const o={};for(const k of['n','names','sides','scores','carry','round','dealer','phase','open','trump','pending','special','mult','best','winner','seen','tk','log','turn','lead','out','cnt','ask','result','losers','trumpCard'])if(g[k]!==undefined)o[k]=g[k];
  o.hc=g.hands.map(h=>h.length);o.dc=g.deck.length;o.oi=g.open==null?-1:g.deck.indexOf(g.open);o.wc=g.won.map(w=>w.length);
  o.plays=g.plays.map(x=>x.mode==='fold'?{p:x.p,mode:'fold',k:x.cards.length}:{p:x.p,mode:x.mode,cards:x.cards});return o}
/* Поворачивает стол так, чтобы игрок me сидел внизу, и раскладывает пустышки */
function view(pub,hand,me,prev){const n=pub.n,m=pub.sides,P=p=>(p-me+n)%n,S=s=>((s-me)%m+m)%m,rp=a=>{const o=[];(a||[]).forEach((x,i)=>o[P(i)]=x);return o},rs=a=>{const o=[];(a||[]).forEach((x,i)=>o[S(i)]=x);return o};
  const g={...pub,names:rp(pub.names),scores:rs(pub.scores),tk:rs(pub.tk),out:rp(pub.out),dealer:P(pub.dealer),ask:(pub.ask||[]).map(P),losers:(pub.losers||[]).map(S),log:(pub.log||[]).map(x=>({...x,p:rs(x.p),a:rs(x.a),b:rs(x.b),t:rs(x.t)}))};
  for(const k of['turn','lead','winner'])if(pub[k]!=null)g[k]=P(pub[k]);
  if(pub.result)g.result={...pub.result,points:rs(pub.result.points),base:rs(pub.result.base),add:rs(pub.result.add)};
  const hc=rp(pub.hc),wc=rs(pub.wc),pl=(pub.plays||[]).map(x=>({...x,p:P(x.p)}));
  g.plays=pl;g.best=pub.best||null;g.out=g.out.length?g.out:Array(n).fill(false);
  if(pub.phase==='deal'){g.hands=Array.from({length:n},()=>[]);g.deck=[];g.won=Array.from({length:m},()=>[]);g.plays=[];return{g,before:null}}
  const known=new Set([...hand,...pl.flatMap(x=>x.cards||[])]);if(pub.open!=null)known.add(pub.open);
  /* Если карта открылась не там, где лежала её пустышка, меняем их местами до анимации: рубашки одинаковые, подмены не видно */
  let before=null;if(prev&&prev.round===pub.round&&prev.phase!=='deal'){const q=before={...prev,hands:prev.hands.map(h=>[...h]),deck:[...prev.deck],won:prev.won.map(w=>[...w]),plays:prev.plays.map(x=>({...x,cards:[...x.cards]}))};
    const zones=()=>[...q.hands,q.deck,...q.won,...q.plays.map(x=>x.cards)],shown=new Set([...prev.hands[0],...prev.plays.flatMap(x=>x.mode==='fold'?[]:x.cards)]);if(prev.open!=null)shown.add(prev.open);
    const fix=(c,ok)=>{if(shown.has(c))return;const z=zones(),a=z.find(x=>x.includes(c));if(!a||ok.includes(a))return;for(const b of ok){const i=b.findIndex(x=>!known.has(x)&&!shown.has(x));if(i>=0){const x=b[i];b[i]=c;a[a.indexOf(c)]=x;return}}};
    pl.forEach(x=>(x.cards||[]).forEach(c=>fix(c,[q.hands[x.p],...q.plays.filter(y=>y.p===x.p).map(y=>y.cards)])));hand.forEach(c=>fix(c,[q.hands[0],q.deck]));if(pub.open!=null)fix(pub.open,[q.deck])}
  const used=new Set(known),any=[...Array(36).keys()],take=(k,...pref)=>{const o=[];for(const c of[...pref.flat(),...any]){if(o.length>=k)break;if(!used.has(c)){used.add(c);o.push(c)}}return o},b=before||{hands:[],deck:[],won:[],plays:[]};
  pl.forEach((x,i)=>{if(!x.cards){const w=b.plays[i];x.cards=take(x.k,w&&w.mode==='fold'&&w.p===x.p?w.cards:[],b.hands[x.p]||[])}});
  g.won=wc.map((k,s)=>take(k,b.won[s]||[],...b.plays.map(x=>x.cards)));
  g.hands=hc.map((k,p)=>p?take(k,b.hands[p]||[],[...b.deck]):[...hand]);
  g.deck=take(pub.dc-(pub.open!=null?1:0),b.deck);if(pub.open!=null)g.deck.splice(pub.oi,0,pub.open);
  return{g,before}}
root.KozelView={mask,view};
})(typeof module!=='undefined'?module.exports:self);
