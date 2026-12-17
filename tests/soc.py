import time
from playwright.sync_api import sync_playwright as P
U='http://127.0.0.1:8123/index.html';er=[]
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=[]
    for i,nm in enumerate(['Ерке','Болат']):
        c=b.new_context(viewport={'width':360,'height':640},has_touch=True);c.add_init_script("self.KOZEL_EMU=1;self.KOZEL_FAST={turn:3000,away:3000,claim:1000,round:2500,bot:200,k:.2};")
        c.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort());g=c.new_page();g.on('pageerror',lambda e,i=i:er.append(f'{i}: {e}'));g.goto(U);g.click('[data-l=kk]');
        g.wait_for_selector('#nn:visible')
        g.wait_for_timeout(600);g.screenshot(path='s_new.png')
        if i:g.fill('#nn','ЕРКЕ');g.click('#nf .btn');g.wait_for_timeout(700);print('taken:',g.inner_text('#ne'))
        g.fill('#nn',nm);g.click('#nf .btn');g.wait_for_selector('#prof:visible');g.wait_for_timeout(500);pg.append(g)
    a,c=pg
    c.fill('#code','ZZZZ');c.click('#jf .btn');c.wait_for_timeout(700);print('no room:',c.inner_text('#fe'))
    c.fill('#fa','ерке');c.click('#af .btn');c.wait_for_timeout(700);print('add:',c.inner_text('#ae'))
    a.wait_for_selector('[data-a=acc]');a.evaluate('start.scrollTop=9999');a.wait_for_timeout(200);a.screenshot(path='s_req.png');a.click('[data-a=acc]');a.wait_for_timeout(900);a.screenshot(path='s_fr.png');c.wait_for_timeout(300);print('friend rows',a.locator('[data-a=del]').count(),c.locator('[data-a=del]').count())
    a.click('#mk');a.wait_for_selector('#rcode');a.check('#rn6',force=True);a.wait_for_timeout(500);a.click('[data-a=inv]')
    c.wait_for_selector('#ban:visible');c.screenshot(path='s_inv.png');c.click('#ban .sm >> nth=0');c.wait_for_selector('#rcode:visible')
    for _ in range(4):a.click('#sl .e [data-a=bot]');a.wait_for_timeout(250)
    a.screenshot(path='s_lob6.png');a.click('[data-a=start]')
    t=time.time();c.wait_for_timeout(9000);c.screenshot(path='s_p6.png')  # никто не ходит: таймер ходит сам
    print('auto-play moved:',c.evaluate("document.querySelectorAll('.seat').length"),a.evaluate("document.querySelectorAll('.c.mine').length"))
    c.click('#quit');c.wait_for_timeout(300);c.click('#leave');c.wait_for_timeout(800);print('leaver:',c.inner_text('#elo'),'| games',c.evaluate("JSON.parse(localStorage['kozel-net']).games.length"))
    a.wait_for_timeout(1500);a.screenshot(path='s_left.png');print('label:',[x for x in a.locator('.pt').all_inner_texts()])
    a.click('#quit');a.wait_for_timeout(300);a.click('#leave');a.wait_for_timeout(800);print('visible',a.locator('#mBots:visible').count());print(er)
from PIL import Image
F=['s_new','s_req','s_fr','s_inv','s_lob6','s_p6','s_left'];o=Image.new('RGB',(360*7,640))
for i,f in enumerate(F):o.paste(Image.open(f+'.png'),(i*360,0))
o.save('s_all.png')
