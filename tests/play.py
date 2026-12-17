import sys,time
from playwright.sync_api import sync_playwright as P
n=int(sys.argv[1]);mode=sys.argv[2] if len(sys.argv)>2 else ''
er=[];U='http://127.0.0.1:8123/index.html'
INIT="self.KOZEL_EMU=1;self.KOZEL_FAST={turn:20000,away:4000,claim:1500,round:3000,bot:200,k:.2};"
names=['Есбол','Айбек','Мадина','Тимур','Асель','Данияр']
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    cx=[];pg=[]
    def opn(i,url=U):
        g=cx[i].new_page();g.on('pageerror',lambda e,i=i:er.append(f'{i}: {e}'));g.on('console',lambda m,i=i:er.append(f'{i}c: {m.text[:200]}') if m.type=='error' and 'ERR_FAILED' not in m.text else None)
        g.goto(url);return g
    for i in range(n):
        c=b.new_context(viewport={'width':375,'height':667},has_touch=True);c.add_init_script(INIT)
        c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort());cx.append(c)
    bots=1 if mode=='bot' else 0;H=n-bots
    def login(g,i):
        g.wait_for_selector('#nn',timeout=15000);g.fill('#nn',names[i]+str(n)+mode[:1]);g.click('#nf .btn')
    a=opn(0);pg.append(a);a.click('[data-l=ru]');login(a,0);a.wait_for_selector('#mk')
    if n==3:a.wait_for_timeout(500);a.screenshot(path='o_friends.png')
    a.click('#mk');a.wait_for_selector('#rcode');code=a.inner_text('#rcode')
    a.check(f'#rn{n}',force=True);a.wait_for_timeout(500)
    for i in range(1,H):
        g=opn(i,U+'#'+code);pg.append(g);login(g,i);g.wait_for_selector('#rcode',timeout=15000)
    if bots:a.click('[data-a=bot]')
    pg[1].click('#lob [data-a=chat]');pg[1].fill('#cin','Салем, бастайық');pg[1].click('#cs');pg[1].click('#ct [data-x]')
    a.wait_for_timeout(600);a.screenshot(path=f'o_lob{n}.png');a.click('[data-a=start]')
    t0=time.time();moves=0;shots=0;over=0;done=False;reload_=0;last=time.time();seen={};hostgone=False;talked=False
    while time.time()-t0<float(sys.argv[3]) if len(sys.argv)>3 else time.time()-t0<240:
        ends=0
        for i,g in enumerate(pg):
            if g.is_closed():continue
            s=g.evaluate("""()=>{const q=i=>document.getElementById(i);if(q('res').open)return q('home')?'over':'next';for(const i of['mix','pass','tip'])if(q(i))return i;return ''}""")
            for k,q in (('rv','.rv:visible'),('el','#res[open] .note:has-text("играют дальше")'),('sp','#msg:has-text("выбыл")')):
                if k not in seen and g.locator(q).count():
                    if k=='sp':g.wait_for_timeout(500)
                    seen[k]=1;g.screenshot(path=f'n_{n}{k}.png')
            if s=='over':ends+=1;continue
            if s=='next':
                if g.locator('#cont:not([disabled])').count():
                    try:g.click('#cont',timeout=500)
                    except Exception:pass
                continue
            if not s:continue
            try:
                if s=='tip':
                    g.click('#tip',timeout=800);g.click('#go' if g.locator('#go').count() else '#fold',timeout=800)
                else:g.click('#'+s,timeout=800)
                moves+=1;last=time.time()
            except Exception as e:pass
            if moves==6 and not talked:
                talked=True;pg[1].click('#talk');pg[1].click('#phr [data-x1="#1"]');a.click('#talk');a.click('#ems button');a.wait_for_timeout(500);a.screenshot(path=f'o_play{n}.png');pg[1].screenshot(path=f'o_play{n}b.png')
            if mode=='re' and moves in(12,30) and reload_<moves:
                reload_=moves;pg[1].reload();print('reload')
            if mode=='host' and moves==14 and not hostgone:
                hostgone=True;a.close();print('host closed')
        alive=sum(not g.is_closed() for g in pg)
        if ends==alive:done=True;break
        if time.time()-last>25:er.append('STUCK');break
        time.sleep(.05)
    res=[]
    for i,g in enumerate(pg):
        if g.is_closed():continue
        res.append(g.evaluate("()=>{const F=JSON.parse(localStorage['kozel-net']||'null');return [document.querySelector('#res h2')&&document.querySelector('#res h2').textContent,F&&[F.elo,F.n],F&&F.games.length,[...document.querySelectorAll('#res tfoot td')].map(x=>x.textContent).join(' ')]}"))
    print(n,mode,list(seen),'done',done,'moves',moves,round(time.time()-t0),'s',res,set(er))
    pg[-1].screenshot(path=f'o_end{n}{mode}.png')
    if mode=='_' and done:
        a.click('#cont');a.wait_for_selector('#rcode:visible',timeout=5000);pg[1].wait_for_selector('#rcode:visible',timeout=5000);print('rematch lobby ok')
        pg[1].click('[data-a=leave]');a.wait_for_timeout(900);print('seats free',a.locator('.st.e').count())
        a.click('[data-a=leave]');a.wait_for_timeout(500)
