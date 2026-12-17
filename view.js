/* Что видит игрок: открытая часть стола + его рука. Чужие карты заменены «пустышками», их настоящих значений в телефоне нет. */
(function(root){
/* Открытая часть полного состояния (её читают все за столом) */
function mask(g){const o={};for(const k of['n','names','sides','scores','carry','round','dealer','phase','open','trump','pending','special','mult','best','winner','seen','tk','log','turn','lead','out','cnt','ask','result','trumpCard','shown','reveal','changed','n0','names0','sides0','tot','who','sid','gone','place'])if(g[k]!==undefined)o[k]=g[k];
  o.hc=g.hands.map(h=>h.length);o.dc=g.deck.length;o.oi=g.open==null?-1:g.deck.indexOf(g.open);o.wc=g.won.map(w=>w.length);
  if(g.phase==='round'||g.phase==='over')o.wonC=g.won; /* раунд окончен: взятки можно показать всем */
  o.plays=g.plays.map(x=>x.mode==='fold'?{p:x.p,mode:'fold',k:x.cards.length}:{p:x.p,mode:x.mode,cards:x.cards});return o}
/* Поворачивает стол так, чтобы игрок me сидел внизу, и раскладывает пустышки */
/* seat: моё место за столом (индекс в комнате). Выбывший смотрит игру глазами зрителя, карты внизу закрыты */
function view(pub,hand,seat,prev){const at=pub.who.indexOf(seat),me=Math.max(0,at),seated=at>=0,n0=pub.n0,m0=pub.sides0,o0=Math.max(0,seat),S0=s=>((s-o0)%m0+m0)%m0,r0=a=>{const o=[];(a||[]).forEach((x,i)=>o[S0(i)]=x);return o};if(!seated)hand=null;const n=pub.n,m=pub.sides,P=p=>(p-me+n)%n,S=s=>((s-me)%m+m)%m,rp=a=>{const o=[];(a||[]).forEach((x,i)=>o[P(i)]=x);return o},rs=a=>{const o=[];(a||[]).forEach((x,i)=>o[S(i)]=x);return o};
  const g={...pub,names:rp(pub.names),scores:rs(pub.scores),tk:rs(pub.tk),out:rp(pub.out),dealer:P(pub.dealer),ask:(pub.ask||[]).map(P),seated,me,names0:pub.names0.map((_,i)=>pub.names0[(i+o0)%n0]),tot:r0(pub.tot),gone:r0(pub.gone),place:pub.place?r0(pub.place):null,sid:rs(pub.sid).map(S0),shown:pub.shown?{c:pub.shown.c,p:P(pub.shown.p)}:null,log:(pub.log||[]).map(x=>({...x,p:r0(x.p),a:r0(x.a),b:r0(x.b),t:r0(x.t)}))};
  for(const k of['turn','lead','winner'])if(pub[k]!=null)g[k]=P(pub[k]);
  if(pub.result)g.result={...pub.result,points:rs(pub.result.points),base:rs(pub.result.base),add:rs(pub.result.add),out:(pub.result.out||[]).map(S)};if(pub.wonC)g.wonC=rs(pub.wonC);
  const hc=rp(pub.hc),wc=rs(pub.wc),pl=(pub.plays||[]).map(x=>({...x,p:P(x.p)}));
  g.plays=pl;g.best=pub.best||null;g.out=g.out.length?g.out:Array(n).fill(false);
  if(pub.phase==='deal'){g.hands=Array.from({length:n},()=>[]);g.deck=[];g.won=Array.from({length:m},()=>[]);g.plays=[];return{g,before:null}}
  const known=new Set([...(hand||[]),...pl.flatMap(x=>x.cards||[])]);if(pub.open!=null)known.add(pub.open);
  /* Если карта открылась не там, где лежала её пустышка, меняем их местами до анимации: рубашки одинаковые, подмены не видно */
  let before=null;if(prev&&prev.round===pub.round&&prev.phase!=='deal'){const q=before={...prev,hands:prev.hands.map(h=>[...h]),deck:[...prev.deck],won:prev.won.map(w=>[...w]),plays:prev.plays.map(x=>({...x,cards:[...x.cards]}))};
    const zones=()=>[...q.hands,q.deck,...q.won,...q.plays.map(x=>x.cards)],shown=new Set([...(prev.seated===false?[]:prev.hands[0]),...prev.plays.flatMap(x=>x.mode==='fold'?[]:x.cards)]);if(prev.open!=null)shown.add(prev.open);
    const fix=(c,ok)=>{if(shown.has(c))return;const z=zones(),a=z.find(x=>x.includes(c));if(!a||ok.includes(a))return;for(const b of ok){const i=b.findIndex(x=>!known.has(x)&&!shown.has(x));if(i>=0){const x=b[i];b[i]=c;a[a.indexOf(c)]=x;return}}};
    pl.forEach(x=>(x.cards||[]).forEach(c=>fix(c,[q.hands[x.p],...q.plays.filter(y=>y.p===x.p).map(y=>y.cards)])));(hand||[]).forEach(c=>fix(c,[q.hands[0],q.deck]));if(pub.open!=null)fix(pub.open,[q.deck])}
  const used=new Set(known),any=[...Array(36).keys()],take=(k,...pref)=>{const o=[];for(const c of[...pref.flat(),...any]){if(o.length>=k)break;if(!used.has(c)){used.add(c);o.push(c)}}return o},b=before||{hands:[],deck:[],won:[],plays:[]};
  pl.forEach((x,i)=>{if(!x.cards){const w=b.plays[i];x.cards=take(x.k,w&&w.mode==='fold'&&w.p===x.p?w.cards:[],b.hands[x.p]||[])}});
  g.won=wc.map((k,s)=>take(k,b.won[s]||[],...b.plays.map(x=>x.cards)));
  g.hands=hc.map((k,p)=>p||!hand?take(k,b.hands[p]||[],[...b.deck]):[...hand]);
  g.deck=take(pub.dc-(pub.open!=null?1:0),b.deck);if(pub.open!=null)g.deck.splice(pub.oi,0,pub.open);
  return{g,before}}
root.KozelView={mask,view};
})(typeof module!=='undefined'?module.exports:self);
