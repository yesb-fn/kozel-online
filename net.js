/* Сеть: вход, профиль, друзья, комнаты. Телефон создателя комнаты ведёт игру, остальные присылают ему ходы. */
(function(root){
const K=root.Kozel,V=root.KozelView,T=root.KOZEL_FAST||{};
const CFG={apiKey:"AIzaSyBFSBrb4xITrcomDt531Qi6qAqfJX8x5J0",authDomain:"kozel-online-81691.firebaseapp.com",databaseURL:"https://kozel-online-81691-default-rtdb.europe-west1.firebasedatabase.app",projectId:"kozel-online-81691",storageBucket:"kozel-online-81691.firebasestorage.app",messagingSenderId:"314212928736",appId:"1:314212928736:web:8c86b7bab454d88c231485"};
const TURN=T.turn||30000,AWAY=T.away||25000,GONE=T.gone||10000,HOLD=T.hold||300000,ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const N={uid:null,google:false,skew:0,connected:false,profile:null,friends:{},inbox:{f:{},i:{}},room:null,on:{}};
let db,auth,offs=[],lastAct=0;
const emit=(k,v)=>{const f=N.on[k];if(f)f(v)},ref=p=>db.ref(p),now=()=>Date.now()+N.skew,pause=t=>new Promise(r=>setTimeout(r,t)),limit=(p,t,c)=>Promise.race([p,pause(t).then(()=>{throw Object.assign(Error(c),{code:c})})]);
/* Чтение с запасом терпения: на слабом мобильном интернете ждём и пробуем ещё раз */
const get=async p=>{for(let i=0;;i++)try{return(await limit(ref(p).once('value'),12000,'db/timeout')).val()}catch(e){if(i>=2)throw e;await pause(700*(i+1))}};
const listen=(p,ev,f,list=offs)=>{const r=typeof p==='string'?ref(p):p,h=s=>f(s.val(),s.key);r.on(ev,h,()=>{});list.push(()=>r.off(ev,h))};
const key=n=>n.trim().toLowerCase().normalize('NFC').replace(/\s+/g,' ').replace(/[.#$\[\]\/\u0000-\u001f]/g,'_');
const clean=n=>String(n).replace(/\s+/g,' ').trim().slice(0,14);

/* ---------- вход и профиль ---------- */
let begun=null;
let inited=false;
function init(){if(inited)return;const fb=root.firebase;if(!fb.apps.length)fb.initializeApp(CFG);auth=fb.auth();db=fb.database();
  if(root.KOZEL_EMU){auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});db.useEmulator('127.0.0.1',root.KOZEL_EMU>1?root.KOZEL_EMU:9000)}inited=true;
  db.ref('.info/serverTimeOffset').on('value',s=>N.skew=s.val()||0);
  db.ref('.info/connected').on('value',s=>{N.connected=!!s.val();emit('conn',N.connected);if(N.connected&&N.uid)presence();if(N.room)N.room.link(N.connected)});
  /* Сменилась сеть (Wi-Fi ↔ 4G): старое соединение уже мёртвое, не ждём, пока это выяснится само */
  const nc=navigator.connection;let kind=nc&&nc.type;if(nc&&nc.addEventListener)nc.addEventListener('change',()=>{if(nc.type!==kind){kind=nc.type;if(document.visibilityState==='visible'){db.goOffline();db.goOnline()}}});
  /* Телефон вернулся из другого приложения: сразу поднимаем связь, не дожидаясь таймеров */
  /* Свернул браузер на телефоне: честно отключаемся сразу, иначе сервер ещё минуту считает нас на месте и комната «зависает» */
  const wake=()=>{if(document.visibilityState==='visible'){if(!N.connected||slept){slept=false;db.goOffline();db.goOnline()}}else if(navigator.maxTouchPoints>0){slept=true;db.goOffline()}};let slept=false;document.addEventListener('visibilitychange',wake);root.addEventListener('online',wake)}
const user=()=>new Promise(ok=>{const off=auth.onAuthStateChanged(u=>{off();ok(u)})});
function begin(){return begun||(begun=(async()=>{init();for(let i=0;;i++)try{if(!await limit(user(),8000,'auth/slow'))await limit(auth.signInAnonymously(),12000,'auth/timeout');await login();return}catch(e){if(i>=3||/api-key|operation-not-allowed|admin-restricted/.test(e.code||''))throw e;await pause(800*(i+1))}})().catch(e=>{begun=null;throw e}))}
async function login(){offs.forEach(f=>f());offs=[];const u=auth.currentUser;N.uid=u.uid;N.google=u.providerData.some(p=>p.providerId==='google.com');N.friends={};N.inbox={f:{},i:{}};
  N.profile=await get('profiles/'+N.uid);presence();
  listen('friends/'+N.uid,'value',async v=>{const ids=Object.keys(v||{});for(const i of ids)if(!N.friends[i]){N.friends[i]={uid:i,name:'…',elo:1000.1,on:false};listen('profiles/'+i,'value',p=>{if(N.friends[i]&&p){Object.assign(N.friends[i],p);emit('friends')}});listen('online/'+i,'value',o=>{if(N.friends[i]){N.friends[i].on=!!o;emit('friends')}})}
    for(const i in N.friends)if(!ids.includes(i))delete N.friends[i];emit('friends')});
  listen('inbox/'+N.uid,'value',v=>{const old=N.inbox;N.inbox={f:(v&&v.f)||{},i:(v&&v.i)||{}};for(const i in N.inbox.i){const x=N.inbox.i[i];if(now()-x.t<120000&&(!old.i[i]||old.i[i].t!==x.t))emit('invite',{uid:i,...x})}emit('friends')});
  emit('login')}
function presence(){const r=ref('online/'+N.uid);r.onDisconnect().remove();r.set(true).catch(()=>{});if(N.room)N.room.here()}
/* Ник один на всех: занимаем его в базе, старый освобождаем */
async function rename(name){name=clean(name);if(!name)return'empty';const k=key(name),old=N.profile&&N.profile.name;if(old===name)return'ok';
  if(!old||key(old)!==k){const o=await get('names/'+k);if(o&&o!==N.uid)return'taken';try{await ref('names/'+k).set(N.uid)}catch(e){return'taken'}if(old)ref('names/'+key(old)).remove().catch(()=>{})}
  const p={name,elo:(N.profile&&N.profile.elo)||1000.1};await ref('profiles/'+N.uid).set(p);N.profile=p;emit('login');return'ok'}
const setElo=e=>{if(N.profile){N.profile.elo=e;ref('profiles/'+N.uid+'/elo').set(e).catch(()=>{})}};
const loadStats=k=>get('users/'+N.uid+'/'+k).then(s=>s?JSON.parse(s):null),saveStats=(k,P)=>ref('users/'+N.uid+'/'+k).set(JSON.stringify({...P,games:P.games.slice(-100)})).catch(()=>{});
/* Привязка к Google: аккаунт тот же, но открывается с любого телефона. Если этот Google уже играл, заходим в него. */
async function google(){const pr=new root.firebase.auth.GoogleAuthProvider();try{await auth.currentUser.linkWithPopup(pr)}catch(e){if(e.code==='auth/credential-already-in-use'&&e.credential){const old=N.uid;await ref('online/'+old).remove().catch(()=>{});await auth.signInWithCredential(e.credential)}else throw e}await login()}

/* ---------- друзья ---------- */
async function addFriend(name){const id=await get('names/'+key(clean(name)));if(!id)return'none';if(id===N.uid)return'self';if(N.friends[id])return'already';if(N.inbox.f[id]){await accept(id);return'ok'}await ref(`inbox/${id}/f/${N.uid}`).set(N.profile.name);return'sent'}
const accept=id=>db.ref().update({[`friends/${N.uid}/${id}`]:true,[`friends/${id}/${N.uid}`]:true}).then(()=>ref(`inbox/${N.uid}/f/${id}`).remove()),decline=id=>ref(`inbox/${N.uid}/f/${id}`).remove(),
unfriend=id=>db.ref().update({[`friends/${N.uid}/${id}`]:null,[`friends/${id}/${N.uid}`]:null}),
invite=id=>ref(`inbox/${id}/i/${N.uid}`).set({name:N.profile.name,code:N.room.code,t:root.firebase.database.ServerValue.TIMESTAMP}),dropInvite=id=>ref(`inbox/${N.uid}/i/${id}`).remove();

/* ---------- комната ---------- */
const rnd=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/2**32};
async function create(n){for(let i=0;i<8;i++){const code=Array.from({length:4},()=>ABC[Math.floor(rnd()*ABC.length)]).join('');
  if(await get(`rooms/${code}/meta`))continue;
  const me={uid:N.uid,name:N.profile.name,elo:N.profile.elo};
  await ref('rooms/'+code).set({meta:{host:N.uid,n,st:'lobby',t:root.firebase.database.ServerValue.TIMESTAMP},seats:JSON.stringify([me,...Array(n-1).fill(null)]),who:{[N.uid]:true}});return enter(code)}throw Error('code')}
const stale=async code=>{const p=await get(`rooms/${code}/pub`).catch(()=>null);if(!p)return false;try{const x=JSON.parse(p);return x.phase==='over'||now()-(x.at||0)>(T.stale||2700000)}catch(e){return true}};
/* Смотреть чужую игру: без места за столом, только видно стол и чат */
async function spectate(code){const m=await get(`rooms/${code}/meta`);if(!m)return'none';enter(code,true);return'ok'}
async function join(code){code=String(code).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!code)return'none';const m=await get(`rooms/${code}/meta`);if(!m)return'none';
  if((await get(`rooms/${code}/who/${N.uid}`))!==true){if(m.st!=='lobby')return await stale(code)?'old':'started';const r=enter(code);await r.here();r.send({t:'join',name:N.profile.name,elo:N.profile.elo});
    /* Впускает ведущий. Если он вышел в другое приложение, заявка ждёт его в базе: не отказываем, а ждём */
    const ok=await new Promise(res=>{const p=ref(`rooms/${code}/who/${N.uid}`);const hint=setTimeout(()=>emit('waiting'),4000),tm=setTimeout(()=>done('silent'),T.join||240000);r.cancel=()=>done('cancel');const h=p.on('value',s=>{if(s.val()===true)done('ok');else if(s.val()===false)done('full')});function done(x){clearTimeout(tm);clearTimeout(hint);p.off('value',h);res(x)}});
    if(ok!=='ok'){if(ok!=='cancel')r.close();return ok}return'ok'}
  if(m.st!=='lobby'&&await stale(code)&&!Object.keys(await get(`rooms/${code}/on`)||{}).some(u=>u!==N.uid))return'old';
  enter(code);return'ok'}

function enter(code,spec=false){if(N.room){if(N.room.cancel)N.room.cancel();N.room.close()}const base='rooms/'+code+'/',offs=[];
  const R=N.room={code,meta:null,seats:[],here_:{},pub:null,hand:null,host:null,chat:[],watching:spec,watchers:{}};const mark=()=>ref(base+(R.watching?'watch/':'on/')+N.uid),markV=()=>R.watching?N.profile.name:true;let pubS=null,priv=null,claimT=0,closed=false,seen='',beat=0,last=0;
  R.here=()=>{const r=mark();r.onDisconnect().remove();return r.set(markV()).catch(()=>{})};
  /* Проверка связи каждые 7 секунд: телефон часто думает, что он в сети, хотя соединение уже умерло */
  beat=setInterval(()=>{if(!N.connected||document.visibilityState==='hidden')return;let ok=false;mark().set(markV()).then(()=>ok=true,()=>ok=true);setTimeout(()=>{if(!ok&&!closed&&N.connected&&document.visibilityState!=='hidden'){db.goOffline();db.goOnline()}},5000)},T.beat||7000);
  R.link=on=>{if(R.host)R.host.link(on)};
  R.send=a=>{lastAct=Math.max(lastAct+1,Math.floor(now()));const id=String(lastAct).padStart(14,'0');ref(base+'act/'+N.uid+'/'+id).set(JSON.stringify(a)).catch(()=>{});return id};
  R.seat=()=>R.seats.findIndex(s=>s&&s.uid===N.uid&&!s.left);R.isHost=()=>!!R.meta&&R.meta.host===N.uid;
  R.say=x=>ref(base+'chat').push({u:N.uid,x:String(x).slice(0,160),t:root.firebase.database.ServerValue.TIMESTAMP}).catch(()=>{});
  const both=()=>{if(!pubS)return;const p=pubS;if(p.phase!=='deal'&&(!priv||priv.s!==p.s||priv.h_!==p.h_)&&R.seats.some(s=>s&&s.uid===N.uid))return;const key=[p.gid,p.s,p.h_].join();if(key===seen)return;seen=key;R.gid=p.gid;R.pub=p;R.hand=p.phase==='deal'?[]:priv?priv.h:[];emit('pub',{pub:p,hand:R.hand})};
  const hostCheck=()=>{if(closed||!R.meta)return;if(R.isHost()){if(!R.host)R.host=Host(R,base)}else if(R.host){R.host.stop();R.host=null}watch()};
  R.recheck=()=>hostCheck();
  /* Создатель пропал: игру подхватывает следующий, кто на связи */
  const watch=()=>{clearTimeout(claimT);if(R.watching||!R.meta||!R.ready_||R.here_[R.meta.host]||R.isHost())return;const live=R.seats.filter(s=>s&&s.uid&&!s.left&&R.here_[s.uid]).map(s=>s.uid),i=live.indexOf(N.uid);if(i<0)return;claimT=setTimeout(()=>ref(base+'meta/host').set(N.uid).catch(()=>{}),(T.claim||2000)+i*1200)};
  listen(base+'meta','value',v=>{if(!v){if(R.meta){R.close();emit('gone')}return}const st=R.meta&&R.meta.st;R.meta=v;hostCheck();emit('room');if(v.st==='lobby'&&st&&st!=='lobby'){pubS=priv=R.pub=null;seen='';emit('lobby')}},offs);
  listen(base+'seats','value',v=>{R.seats=v?JSON.parse(v):[];watch();emit('room');both()},offs);
  listen(base+'on','value',v=>{R.here_=v||{};R.ready_=true;
    /* Сервер с опозданием закрыл моё старое соединение и стёр отметку «в сети»: ставлю обратно */
    if(!closed&&!R.watching&&N.connected&&!R.here_[N.uid]&&Date.now()-last>400){last=Date.now();R.here()}if(R.host){R.host.poke();R.host.check()}watch();emit('room')},offs);
  listen(base+'pub','value',v=>{pubS=v?JSON.parse(v):null;both()},offs);listen(base+'priv/'+N.uid,'value',v=>{priv=v?JSON.parse(v):null;both()},offs);
  listen(base+'watch','value',v=>{R.watchers=v||{};if(R.host)R.host.live();emit('room')},offs);
  listen(ref(base+'chat').limitToLast(60),'child_added',(v,k)=>{const m={id:k,...v};R.chat.push(m);emit('chat',m)},offs);
  R.close=()=>{closed=true;clearInterval(beat);clearTimeout(claimT);offs.splice(0).forEach(f=>f());if(R.host)R.host.stop();R.host=null;const r=mark();r.onDisconnect().cancel();r.remove().catch(()=>{});if(N.room===R)N.room=null};
  R.back=async()=>{const w=await get(base+'who/'+N.uid).catch(()=>null);if(closed||w===true)return;if(w===false){emit('kicked');return}R.send({t:'join',name:N.profile.name,elo:N.profile.elo})};
  R.leave=async()=>{if(R.watching){R.close();return}if(R.isHost()&&R.host)await R.host.quit();else R.send({t:'leave'});await new Promise(r=>setTimeout(r,60));R.close()};
  R.here();return R}

/* ---------- открытые комнаты и общий рейтинг ---------- */
function rooms(cb){const q=ref('live').orderByChild('t').limitToLast(40),h=s=>{const o=[];s.forEach(x=>{const v=x.val();if(v&&now()-v.t<20*60000)o.push({code:x.key,...v})});cb(o.reverse())};q.on('value',h,()=>cb(null));return()=>q.off('value',h)}
async function top(){const s=await limit(ref('profiles').orderByChild('elo').limitToLast(300).once('value'),12000,'db/timeout');const o=[];s.forEach(x=>{o.push({uid:x.key,...x.val()})});return o.reverse()}
/* ---------- ведущий ---------- */
const hostRetry=R=>R.recheck&&R.recheck();
function Host(R,base){let g=null,s=0,ack={},tm=0,dl=0,gid='',votes={},rEnd=0,away={},dead=false,ev=null,busy=0,elo=[],rated=false,paused=false,liveK='',liveT=0;const used=[];const aoff=[];
  const seats=()=>R.seats.map(x=>x&&{...x}),put=o=>{const u={};for(const k in o)u[base+k]=o[k];return db.ref().update(u)},setSeats=(a,extra={})=>{R.seats=a;setTimeout(()=>live(),50);return put({seats:JSON.stringify(a),...extra})};
  const st8=p=>g.who[p],bot=p=>{const x=R.seats[g?st8(p):p];return!x||x.bot||x.left||(x.uid!==N.uid&&!R.here_[x.uid]&&away[x.uid]&&Date.now()-away[x.uid]>=AWAY)};
  /* Карточка комнаты в списке «Сейчас играют» */
  const live=(force)=>{if(dead||!N.connected)return;const v={n:R.seats.length,st:R.meta.st,p:JSON.stringify(R.seats.map(x=>x&&x.name)),r:g?g.round:0,w:Object.keys(R.watchers||{}).length,s:JSON.stringify(g?g.tot:[])},k=JSON.stringify(v);if(!force&&k===liveK&&Date.now()-liveT<240000)return;liveK=k;liveT=Date.now();ref('live/'+R.code).set({...v,t:root.firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})};
  async function commit(anim=0){if(dead)return;if(!N.connected){paused=true;clearTimeout(tm);return}s++;plan(anim);const p={...V.mask(g),s,h_:N.uid,at:now(),gid,ack,dl,ev,elo,rated,votes:R.seats.flatMap((x,i)=>x&&votes[x.uid]?[i]:[])},u={pub:JSON.stringify(p),full:JSON.stringify({g,s,ack,gid,elo,rated})};R.seats.forEach((x,i)=>{if(x&&x.uid)u['priv/'+x.uid]=JSON.stringify({s,h_:N.uid,h:g.hands[g.who.indexOf(i)]||[]})});live();if(g.phase==='over')u['meta/st']='over';used.splice(0).forEach(x=>u[x]=null);try{await put(u)}catch(e){/* сервер отказал: ведущий уже другой */if(!dead&&/permission/i.test(e.code||e.message||'')){H.stop();if(R.host===H)R.host=null}}}
  /* Что делать дальше, если никто не пошёл */
  function plan(anim){anim*=T.k||1;clearTimeout(tm);dl=0;const ph=g.phase,go=(t,f)=>{const at=Date.now()+t;busy=at;tm=setTimeout(()=>{if(dead)return;if(!N.connected){paused=true;return}f()},t)};
    if(ph==='over')return;if(ph==='trick')return go(1500*(T.k||1),()=>{const d=g.deck.length;K.collect(g);ev=null;commit(g.phase==='play'?900+(d-g.deck.length)*110+(g.changed?2300:0):600)});
    /* Ждём всех, но не дольше минуты */
    if(ph==='round'){if(!rEnd){votes={};rEnd=Date.now()+anim+(T.round||60000)}dl=rEnd+N.skew;return go(Math.max(50,rEnd-Date.now()),nextRound)}rEnd=0;
    const p=ph==='deal'?g.dealer:g.turn;if(bot(p))return go(anim+(ph!=='deal'&&g.plays.length===1&&!bot(g.plays[0].p)?T.bot||2600:T.bot||1100),auto);
    const x=R.seats[st8(p)],off=x.uid!==N.uid&&!R.here_[x.uid],wait=ph==='deal'?T.mix||5000:off?Math.min(TURN,GONE):TURN;dl=now()+anim+wait;go(anim+wait+(ph==='deal'?300:1200),auto)}
  const allReady=()=>g.who.every((j,p)=>{const x=R.seats[j];return g.result.out.includes(p%g.sides)||bot(p)||!R.here_[x.uid]&&x.uid!==N.uid||votes[x.uid]});
  function nextRound(){rEnd=0;K.next(g);votes={};ev=null;commit(500)}
  function dealNow(){K.deal(g,rnd);ev=null;return commit(1140+240+g.n*390+(T.bot?0:1500))}
  function auto(){if(g.phase==='deal')return dealNow();const p=g.turn,x=R.seats[st8(p)],AI=root.KozelAI,m=AI?AI.play(g,p,x&&x.bot?R.meta.bl||3:3):K.think(g,p);move(p,m.cards,m.mode);commit()}
  function move(p,c,mode){const l=!g.plays.length,again=g.phase==='again';if(mode==='pass'){K.pass(g,p);ev={p,k:'pass'}}else{K.play(g,p,c,mode);ev={p,k:l?'lead':mode==='beat'?(again?'over':'beat'):'fold'}}}
  function onAct(uid,id,raw){if(dead)return;const path='act/'+uid+'/'+id;used.push(path);setTimeout(()=>{if(used.includes(path)&&!dead&&N.connected){used.splice(used.indexOf(path),1);put({[path]:null}).catch(()=>{})}},900);let a;try{a=JSON.parse(raw)}catch(e){return}if(ack[uid]&&id<=ack[uid])return;
    const arr=seats(),i=arr.findIndex(x=>x&&x.uid===uid&&!x.left),st=R.meta.st;
    if(a.t==='join'){if(i>=0)return put({['who/'+uid]:true});const j=arr.findIndex(x=>!x);if(st!=='lobby'||j<0)return put({['who/'+uid]:false}).then(()=>put({['who/'+uid]:null}));arr[j]={uid,name:clean(a.name)||'?',elo:Number(a.elo)||1000};return setSeats(arr,{['who/'+uid]:true})}
    if(i<0)return;
    if(a.t==='leave')return drop(i);
    if(a.t==='sit'){if(st==='lobby'&&arr[a.i]===null){arr[a.i]=arr[i];arr[i]=null;setSeats(arr)}return}
    if(!g||st==='lobby')return;ack[uid]=id;
    try{if(a.t==='mix'){if(g.phase==='deal'&&st8(g.dealer)===i)return dealNow()}
      else if(a.t==='next'){if(g.phase==='round'){votes[uid]=1;return allReady()?nextRound():commit()}return}
      else if(a.t==='add')K.add(g,g.who.indexOf(i),a.c);else if(a.t==='play')move(g.who.indexOf(i),Array.isArray(a.c)?a.c:[],['beat','fold','lead','pass'].includes(a.m)?a.m:'fold')}catch(e){}
    commit()}
  function drop(i,kick){const arr=seats(),u=arr[i].uid,st=R.meta.st;if(st==='play'){arr[i].left=true;R.seats=arr;setSeats(arr,{['who/'+u]:null});if(g&&['play','again','deal'].includes(g.phase)&&st8(g.phase==='deal'?g.dealer:g.turn)===i)commit()}else{arr[i]=null;setSeats(arr,{['who/'+u]:kick?false:null})}}
  const H={live:()=>live(),botLevel(l){R.meta.bl=l;put({'meta/bl':l})},/* Связь пропала: ничего не решаем вслепую. Вернулась: сначала спрашиваем сервер, ведущий ли я ещё */
    async link(on){if(dead)return;if(!on){paused=true;clearTimeout(tm);return}if(!paused)return;const me=await limit(ref(base+'meta/host').get(),8000,'db/timeout').then(x=>x.val()).catch(()=>null);if(dead||!N.connected)return;if(me!==N.uid){if(me){H.stop();if(R.host===H)R.host=null}else setTimeout(()=>H.link(N.connected),1500);return}
      paused=false;await pause(700);if(!dead&&!paused&&g&&g.phase!=='over'&&R.meta&&R.meta.st==='play')commit(300)},
    check(){if(g&&!dead&&g.phase==='round'&&rEnd&&Object.keys(votes).length&&allReady())nextRound()},stop(){dead=true;clearTimeout(tm);aoff.splice(0).forEach(f=>f())},
    poke(){R.seats.forEach(x=>{if(!x||!x.uid)return;const p0=g&&(g.phase==='deal'?g.dealer:g.turn),his=g&&!paused&&['play','again'].includes(g.phase)&&R.seats[st8(p0)]&&R.seats[st8(p0)].uid===x.uid;if(R.here_[x.uid]||x.uid===N.uid){if(away[x.uid]){delete away[x.uid];if(his)commit()}return}if(away[x.uid])return;if(his)setTimeout(()=>{if(!dead&&away[x.uid]===since)commit()},1500);const since=away[x.uid]=Date.now(),still=()=>!dead&&away[x.uid]===since;
      setTimeout(()=>{if(!still()||!g)return;const p=g.phase==='deal'?g.dealer:g.turn;if(['deal','play','again'].includes(g.phase)&&R.seats[st8(p)]&&R.seats[st8(p)].uid===x.uid)commit()},AWAY+60);
      setTimeout(()=>{if(!still()||!R.meta||R.meta.st!=='lobby')return;const i=R.seats.findIndex(y=>y&&y.uid===x.uid);if(i>=0)drop(i)},HOLD)})},
    size(n){const a=seats();const who=a.filter(Boolean);if(who.filter(x=>x.uid).length>n)return false;const keep=who.filter(x=>x.uid).concat(who.filter(x=>x.bot)).slice(0,n);while(keep.length<n)keep.push(null);R.meta.n=n;setSeats(keep,{'meta/n':n});return true},
    bot(i,name){const a=seats();if(a[i]&&a[i].bot)a[i]=null;else if(!a[i])a[i]={bot:true,name,elo:1000};setSeats(a)},kick(i){if(R.seats[i]&&R.seats[i].uid!==N.uid)drop(i,true)},
    async start(){if(R.seats.some(x=>!x))return;const e=await Promise.all(R.seats.map(x=>x.uid?get('profiles/'+x.uid+'/elo').catch(()=>null):1000));if(R.seats.some(x=>!x))return;g=K.newGame(R.seats.map(x=>x.name),rnd);gid=String(now());ack={};ev=null;elo=e.map(x=>Math.floor((Number(x)||1000)+1e-6));rated=R.seats.every(x=>x.uid);R.meta.st='play';put({'meta/st':'play'}).then(()=>commit(400))},
    lobby(){const a=seats().map(x=>x&&x.uid&&!x.left&&(R.here_[x.uid]||x.uid===N.uid)?x:x&&x.bot?x:null),u={'meta/st':'lobby',pub:null,full:null,priv:null};R.seats.forEach(x=>{if(x&&x.uid&&!a.some(y=>y&&y.uid===x.uid))u['who/'+x.uid]=null});clearTimeout(tm);g=null;u.priv=undefined;delete u.priv;R.seats.forEach(x=>{if(x&&x.uid)u['priv/'+x.uid]=null});setSeats(a,u)},
    elo(v){const a=seats(),i=a.findIndex(x=>x&&x.uid===N.uid);if(i>=0){a[i].elo=v;setSeats(a)}},
    /* Ведущий уходит: передаёт игру тому, кто на связи, или закрывает пустую комнату */
    async quit(){dead=true;clearTimeout(tm);aoff.splice(0).forEach(f=>f());const a=seats(),i=a.findIndex(x=>x&&x.uid===N.uid&&!x.left),nx=a.find(x=>x&&x.uid&&x.uid!==N.uid&&!x.left&&R.here_[x.uid]);
      if(!nx){ref('live/'+R.code).remove().catch(()=>{});return ref(base.slice(0,-1)).remove().catch(()=>{})}if(i>=0){if(R.meta.st==='play')a[i].left=true;else a[i]=null}
      const u={seats:JSON.stringify(a)};u['who/'+N.uid]=null;await put(u).catch(()=>{});await put({'meta/host':nx.uid}).catch(()=>{})}};
  (async()=>{if(R.meta.st!=='lobby'){const f=await get(base+'full').catch(()=>null);if(dead)return;if(!f){setTimeout(()=>{if(!dead&&R.host===H){H.stop();R.host=null;hostRetry(R)}},1500);return}if(f){const x=JSON.parse(f);g=K.upgrade(x.g);s=x.s;ack=x.ack||{};gid=x.gid;elo=x.elo;rated=x.rated;H.poke();if(g.phase!=='over')commit(600)}}
    if(dead)return;live(true);const seenU=new Set();listen(base+'act','child_added',add,aoff);listen(base+'act','child_changed',add,aoff);function add(v,uid){Object.keys(v||{}).sort().forEach(id=>{const k=uid+id;if(seenU.has(k))return;seenU.add(k);onAct(uid,id,v[id])})}H.poke()})();
  return H}
root.KozelNet=Object.assign(N,{begin,rename,setElo,loadStats,saveStats,signGoogle:google,addFriend,accept,decline,unfriend,invite,dropInvite,create,join,spectate,rooms,top,now,clean});
})(self);
