const {Kozel:K}=require('../engine.js'),A=require('assert');
const eq=(p,d,b)=>A.deepStrictEqual(K.rate(p,d.map(Boolean)).base,b,p+'');
eq([60,60],[0,0],[0,0]);eq([79,41],[0,0],[0,2]);eq([80,40],[0,0],[0,4]);eq([120,0],[0,1],[0,6]);eq([120,0],[0,0],[0,4]);
eq([50,39,31],[0,0,0],[0,2,2]);eq([60,30,30],[0,0,0],[0,4,4]);eq([80,40,0],[0,0,1],[0,4,6]);eq([79,41,0],[0,0,1],[0,2,6]);eq([60,60,0],[0,0,1],[0,0,6]);eq([45,45,30],[0,0,0],[0,0,4]);
const c=(r,s)=>K.RANKS.indexOf(r)*4+s;
A(K.canBeat([c('7',0),c('Т',1)],[c('6',0),c('10',1)],2));A(!K.canBeat([c('7',0),c('9',1)],[c('6',0),c('10',1)],2));A(K.canBeat([c('6',2)],[c('Т',1)],2));A(!K.canBeat([c('6',2)],[c('7',2)],2));
A(K.validLead([c('7',0),c('7',1)]));A(K.validLead([c('7',0),c('Т',0)]));A(!K.validLead([c('7',0),c('8',1)]));
for(const n of[2,3,4,6]){let rounds=0,ch=0,sp=0,seen={},six=0;for(let i=0;i<300;i++){const g=K.newGame(Array.from({length:n},(_,i)=>'p'+i));
 while(g.phase!=='over'){if(g.phase==='deal'){K.deal(g);rounds++;sp+=g.special;
   if(g.n<6){const i=g.deck.indexOf(g.open),r=K.R(g.open);A.equal(i,r===8?0:r===0?g.deck.length-2:5)}g._t=g.trump;g._r=K.R(g.trumpCard);g._c=0}
  else if(g.phase==='play'||g.phase==='again'){const m=K.think(g,g.turn);if(m.mode==='pass'){K.pass(g,g.turn);continue}if(g.phase==='again'){six++;A.equal(g.turn,g.lead)}if(g.out[g.turn])A.equal(m.mode,'fold');K.play(g,g.turn,m.cards,m.mode);if(m.mode==='lead')seen[m.cards.length]=(seen[m.cards.length]||0)+1}
  else if(g.phase==='trick'){K.collect(g);if(g.changed){ch++;g._c++;A(g.hands[g.shown.p].includes(g.shown.c));A.equal(K.S(g.shown.c),g.trump)}if(g.reveal)A.equal(g.trump,g._t);if(g._c)A.equal(g.open,null);const all=[...g.hands.flat(),...g.deck,...g.won.flat()];A.equal(new Set(all).size,36);A.equal(all.length,36);A(new Set(g.hands.map(h=>h.length)).size===1)}
  else{A.equal(g.result.points.reduce((a,b)=>a+b),120);A.equal(g._c,g.n===6||g._r===8?0:1);K.next(g)}}}
 console.log(n,'перебитий/раунд',(six/rounds).toFixed(2),'раундов/игра',(rounds/300).toFixed(1),'двойных',(sp/rounds).toFixed(2),'ходы по числу карт',JSON.stringify(seen))}
{const g=K.newGame(['a','b','c']);K.deal(g,()=>.5);g.trump=3;g.turn=g.lead=0;g.hands=[[c('6',0),c('9',0)],[c('7',0),c('К',0)],[c('6',1),c('7',1)]];
K.play(g,0,[c('6',0)]);K.play(g,1,[c('7',0)],'beat');K.play(g,2,[c('6',1)],'fold');A.equal(g.phase,'again');A.equal(g.turn,0);
K.play(g,0,[c('9',0)],'beat');A.equal(g.turn,1);K.play(g,1,[c('К',0)],'beat');A.throws(()=>K.play(g,2,[c('7',1)],'beat'));K.play(g,2,[c('7',1)],'fold');A.equal(g.phase,'trick');A.equal(g.winner,1);A.equal(g.plays.length,6)}
{const g=K.newGame(['a','b']);K.deal(g,()=>.5);g.trump=3;g.turn=g.lead=0;g.hands=[[c('6',0),c('9',0),c('6',1)],[c('7',0),c('К',0),c('8',1)]];
K.play(g,0,[c('6',0)]);A(K.canAdd(g,0,[c('6',1)]));K.add(g,0,[c('9',0)]);A(!K.canAdd(g,0,[c('6',1)]));A.equal(g.best.length,2);K.play(g,1,[c('7',0),c('К',0)],'beat');A(!K.canAdd(g,0,[c('6',1)]))}
{const mk=()=>{const g=K.newGame(['я','Айдос','Дана']);K.deal(g,()=>.5);g.trump=3;g.turn=g.lead=2;g.hands=[[c('7',0),c('Т',0)],[c('8',0),c('6',1)],[c('6',0),c('9',0)]];
K.play(g,2,[c('6',0)]);K.play(g,0,[c('7',0)],'beat');K.play(g,1,[c('8',0)],'beat');A.equal(g.phase,'again');A.equal(g.turn,2);return g};
let g=mk();K.pass(g,2);A.equal(g.phase,'trick');A.equal(g.winner,1);
g=mk();K.play(g,2,[c('9',0)],'beat');A.equal(g.phase,'play');A.equal(g.turn,0);K.play(g,0,[c('Т',0)],'beat');K.play(g,1,[c('6',1)],'fold');A.equal(g.phase,'trick');A.equal(g.winner,0);
g=mk();g.hands[2]=[c('7',1)];K.pass(g,2);A.equal(g.phase,'trick')}
console.log('OK');
{const {KozelStats:S}=require('../stats.js');A.equal(S.delta([1,2],[1000,1000],0,20),12);A.equal(S.delta([2,1],[1000,1000],0,0),-50);
const P=S.fresh();let shr=0;for(const n of[2,3,4,6])for(let i=0;i<60;i++){const g=K.newGame(Array.from({length:n},(_,i)=>'p'+i));while(g.phase!=='over'){if(g.phase==='deal')K.deal(g);else if(g.phase==='trick')K.collect(g);else if(g.phase==='round'){const a=g.n;K.next(g);if(g.n<a){shr++;A.equal(g.n,a===3?2:4);A.equal(g.sides,2);g.names.forEach((x,p)=>{A.equal(x,g.names0[g.who[p]]);A.equal(g.who[p]%g.sides0,g.sid[p%2])})}}else{const m=K.think(g,g.turn);m.mode==='pass'?K.pass(g,g.turn):K.play(g,g.turn,m.cards,m.mode)}}
A.equal(g.log.length,g.round);g.tot.forEach((s,i)=>A.equal(s,g.log.reduce((q,x)=>q+(x.a[i]||0),0)));A.equal(g.place.filter(x=>x===1).length,1);A(g.tot[g.place.indexOf(1)]<24);const G=g.gone.filter(x=>x).length;A.equal(G,g.sides0-1);const worst=Math.max(...g.place);A.equal(Math.min(...g.gone.filter(x=>x)),g.gone[g.place.indexOf(worst)]);S.record(P,g,i)}
const s=S.summary(P);A.equal(Object.values(s.base).reduce((a,b)=>a+b),s.rounds);console.log('выбываний с продолжением',shr,'| stats OK')}
