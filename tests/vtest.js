const{Kozel:K}=require('../engine.js'),{KozelView:V}=require('../view.js'),A=require('assert');
for(const n of[2,3,4,6])for(let i=0;i<60;i++){const g=K.newGame(Array.from({length:n},(_,i)=>'p'+i));const prev=Array(n).fill(null);
 const check=()=>{const pub=JSON.parse(JSON.stringify(V.mask(g)));const s=JSON.stringify(pub);
  for(let me=0;me<n;me++){const gi=g.who.indexOf(me),{g:v,before}=V.view(JSON.parse(s),gi<0?[]:[...g.hands[gi]],me,prev[me]);A.equal(v.seated,gi>=0);if(gi>=0&&g.phase!=='deal')A.deepEqual(v.hands[0],g.hands[gi]);if(gi<0&&g.phase!=='deal')A.equal(v.hands[0].length,g.hands[0].length);
   if(g.phase!=='deal'){const all=[...v.hands.flat(),...v.deck,...v.won.flat(),...v.plays.flatMap(x=>x.cards)];A.equal(all.length,36);A.equal(new Set(all).size,36);if(g.open!=null)A.equal(v.deck.indexOf(g.open),g.deck.indexOf(g.open));
    if(before){const b=[...before.hands.flat(),...before.deck,...before.won.flat(),...before.plays.flatMap(x=>x.cards)];A.equal(new Set(b).size,36);
      v.plays.forEach((x,j)=>{if(x.mode!=='fold'&&!prev[me].plays[j])x.cards.forEach(c=>A(before.hands[x.p].includes(c)||before.plays.some(y=>y.p===x.p&&y.cards.includes(c)),'flight'))})}
    A.equal(v.names0[0],'p'+me);A.equal(v.tot[0],g.tot[me%g.sides0]);if(gi>=0){A.equal(v.names[0],'p'+me);A.equal(v.scores[0],g.scores[gi%g.sides]);A.equal(v.sid[0],0)}if(g.turn!=null)A.equal(v.names[v.turn],g.names[g.turn]);if(g.shown)A.equal(v.names[v.shown.p],g.names[g.shown.p])}
   prev[me]=v}
  // ни одной скрытой карты в открытых данных
  const hid=new Set([...g.hands.flat(),...g.deck.filter(c=>c!==g.open)]);const op=[...(pub.seen||[]),...(pub.best||[]),...pub.plays.flatMap(x=>x.cards||[])];if(g.n<6&&g.phase!=='deal')hid.forEach(c=>{if(pub.seen&&pub.seen.includes(c))A(g.seen.includes(c))});A(!pub.hands&&!pub.deck&&!pub.won);A.equal(!!pub.wonC,g.phase==='round'||g.phase==='over');if(pub.wonC)A.equal(hid.size,0)};
 while(g.phase!=='over'){if(g.phase==='deal')K.deal(g);else if(g.phase==='trick')K.collect(g);else if(g.phase==='round')K.next(g);else{const m=K.think(g,g.turn);m.mode==='pass'?K.pass(g,g.turn):K.play(g,g.turn,m.cards,m.mode)}check()}}
console.log('view OK')
