// Турнир уровней: node tests/arena.js A B игроков партий
const{Kozel:K}=require('../engine.js');global.Kozel=K;const{KozelAI:AI}=require('../ai.js');
const[A,B,n,G]=process.argv.slice(2).map(Number);let wa=0,wb=0,dr=0,t=0,calls=0;const tm=[];
for(let i=0;i<G;i++){const g=K.newGame(Array.from({length:n},(_,j)=>'p'+j));const lv=p=>((p+i)%g.sides0===0)?A:B; /* стороны меняются */
  while(g.phase!=='over'){if(g.phase==='deal')K.deal(g);else if(g.phase==='trick')K.collect(g);else if(g.phase==='round')K.next(g);else{const p=g.turn,s=Date.now(),m=AI.play(g,p,lv(g.who[p]));tm.push(Date.now()-s);m.mode==='pass'?K.pass(g,p):K.play(g,p,m.cards,m.mode)}}
  const win=g.place.indexOf(1),sA=(0+i)%g.sides0===0;const aSide=[...Array(g.sides0).keys()].filter(s=>lv(s)===A);if(aSide.includes(win))wa++;else wb++}
tm.sort((a,b)=>a-b);console.log(`ур.${A} против ур.${B}, ${n} игр.: ${wa}:${wb} (${Math.round(wa/G*100)}%) | ход: медиана ${tm[tm.length>>1]}мс, 95% ${tm[Math.floor(tm.length*.95)]}мс`)
