import sys,time,random,socket,json
from playwright.sync_api import sync_playwright as P
site,n,sec,seed=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else 1
random.seed(seed);U=f'http://127.0.0.1:{8124 if site=="old" else 8123}/index.html'
def net(port,do,**k):
    s=socket.create_connection(('127.0.0.1',9100));s.sendall((json.dumps({'port':port,'do':do,**k})+'\n').encode());s.recv(9);s.close()
HID="v=>{Object.defineProperty(document,'visibilityState',{value:v,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
MON="""()=>{const K=KozelNet,o=K.on;window.M={host:0,lost:0,away:0,me:K.uid,pubs:0};const p=o.pub,r=o.room;let h=null;
o.pub=x=>{M.pubs++;M.last=performance.now();p(x)};let hand=0;setInterval(()=>{const c=document.querySelectorAll('.c.mine').length,ph=K.room&&K.room.pub&&K.room.pub.round+':'+(K.room.pub.dc);if(ph===M.k&&c>hand&&hand>0)M.back=(M.back||0)+1;hand=c;M.k=ph},60);
o.room=()=>{const R=K.room;if(R&&R.meta){if(h&&h!==R.meta.host)M.host++;h=R.meta.host;if(R.ready_&&K.connected&&!R.here_[K.uid]&&!M.gone){M.gone=1;M.lost++}else if(R.here_[K.uid])M.gone=0}r()}}"""
ST="()=>{const q=i=>document.getElementById(i),R=KozelNet.room;if(!R)return{s:'out'};return{s:q('res').open?(q('home')?'over':'next'):['mix','pass','tip'].find(i=>q(i))||'',pub:R.pub&&R.pub.gid+':'+R.pub.s,ph:R.pub&&R.pub.phase,r:R.pub&&R.pub.round}}"
dbg={};er=[];ev=dict(dirty=0,hide=0);hid={}
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=[];cdp=[]
    for i in range(n):
        c=b.new_context(viewport={'width':375,'height':667},has_touch=True);c.add_init_script(f"self.KOZEL_EMU={9101+i};self.KOZEL_FAST={{k:.35,round:8000}};")
        c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort());g=c.new_page();g.on('pageerror',lambda e,i=i:er.append(f'{i}:{e}'));g.goto(U+('#'+code if i else ''));g.click('[data-l=ru]');g.wait_for_selector('#nn:visible',timeout=20000);g.fill('#nn',f'{site}{n}{seed}{i}')
        g.click('#nf .btn' if i else '#mk');g.wait_for_selector('#rcode:visible',timeout=30000)
        if not i:code=g.inner_text('#rcode');g.check(f'#rn{n}',force=True);g.wait_for_timeout(900)
        g.evaluate(MON);pg.append(g);cdp.append(c.new_cdp_session(g))
    pg[0].click('[data-a=start]:not([disabled])',timeout=20000);t0=time.time();nextev=t0+8;moves=0;rej=0;wait=[];lastp=None;lastt=t0;stalls=[];noreact=0
    while time.time()-t0<sec:
        now=time.time()
        for i in list(hid):
            if now>hid[i]:cdp[i].send('Page.setWebLifecycleState',{'state':'active'});pg[i].evaluate(HID,'visible');del hid[i]
        if now>nextev:
            nextev=now+random.uniform(5,9);i=random.randrange(n)
            if i not in hid:
                if random.random()<.55:net(9101+i,'dirty',hold=random.uniform(3,9));ev['dirty']+=1
                else:pg[i].evaluate(HID,'hidden');pg[i].wait_for_timeout(150);cdp[i].send('Page.setWebLifecycleState',{'state':'frozen'});hid[i]=now+random.uniform(2,22);ev['hide']+=1
        S=[g.evaluate(ST) if i not in hid else {'s':''} for i,g in enumerate(pg)]
        cur=max((x.get('pub') or '' for x in S),default='')
        if cur and cur!=lastp:
            if lastp and now-lastt>6:stalls.append(round(now-lastt,1))
            lastp,lastt=cur,now
        if now-lastt>9 and not dbg.get(lastp):
            dbg[lastp]=1;print('  СТОП %.0fs hid=%s'%(now-t0,list(hid)));
            for i,g in enumerate(pg):
                if i not in hid:print('   ',i,g.evaluate("(()=>{const N=KozelNet,R=N.room,p=R.pub||{},q=i=>document.getElementById(i).textContent;return JSON.stringify({c:N.connected,seat:R.seat(),hostSeat:R.seats.findIndex(s=>s&&s.uid===R.meta.host),isHost:!!R.host,here:R.seats.map(s=>s&&R.here_[s.uid]?1:0).join(''),ph:p.phase,turn:p.turn,dealer:p.dealer,s:p.s,left:Math.round((p.dl-N.now())/1000),ack:Object.keys(p.ack||{}).length,msg:q('msg'),act:q('act'),res:document.getElementById('res').open})})()"))
        for i,x in enumerate(S):
            if i in hid or not x['s'] or x['s']=='out':continue
            g=pg[i]
            try:
                if x['s']=='tip':g.click('#tip',timeout=400);g.click('#go' if g.locator('#go').count() else '#fold',timeout=400);moves+=1
                elif x['s']=='next':
                    if g.locator('#cont:not([disabled])').count():g.click('#cont',timeout=400)
                elif x['s']!='over':g.click('#'+x['s'],timeout=400);moves+=1
            except Exception:noreact+=1
        if all(x['s']=='over' for x in S):break
        time.sleep(.1)
    for i in hid:cdp[i].send('Page.setWebLifecycleState',{'state':'active'});pg[i].evaluate(HID,'visible')
    time.sleep(6);S=[g.evaluate(ST) for g in pg];M=[g.evaluate('M') for g in pg]
    print(site,n,'ходов',moves,'раунд',S[0].get('r'),'| обрывов',ev,'| зависаний >6с:',len(stalls),'макс',max(stalls,default=0),'сумма',round(sum(stalls)),'| смен ведущего',M[0]['host'],'| ложно «не в сети»',sum(m['lost'] for m in M),'| карта вернулась в руку',sum(m.get('back',0) for m in M),'| клик не прошёл',noreact,'| одинаковый стол:',len({x.get('pub') for x in S})==1,[x['s'] for x in S].count('out'),'вылетело | ошибки',set(er))
