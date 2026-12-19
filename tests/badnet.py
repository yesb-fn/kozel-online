# Прокси перед базой: задержка как на 4G и «грязные» обрывы (телефон уже переподключился, а сервер ещё держит старое соединение)
import asyncio,random,sys,json,time
conns={}  # port -> list of (client_writer, server_writer, flag)
async def pump(r,w,lat,st,port=0):
    q=asyncio.Queue()
    async def rd():
        try:
            while True:
                d=await r.read(65536);await q.put((time.time()+lat*random.uniform(.6,1.6),d))
                if not d:break
        except Exception:await q.put((0,b''))
    t=asyncio.create_task(rd());last=0
    while True:
        at,d=await q.get();last=max(last,at)
        dt=last-time.time()
        if dt>0:await asyncio.sleep(dt)
        if not d or st['dead']:break
        if port:d=d.replace(b':9000',b':%d'%port)
        try:w.write(d);await w.drain()
        except Exception:break
    t.cancel()
async def serve(port,lat):
    async def h(cr,cw):
        if port in blocked:cw.close();return
        try:sr,sw=await asyncio.open_connection('127.0.0.1',9000)
        except Exception:cw.close();return
        st={'dead':False};conns.setdefault(port,[]).append((cw,sw,st))
        a=asyncio.create_task(pump(cr,sw,lat,st));b=asyncio.create_task(pump(sr,cw,lat,st,port))
        await asyncio.wait([a,b],return_when=asyncio.FIRST_COMPLETED)
        if not st['dead']:
            for w in(cw,sw):
                try:w.close()
                except Exception:pass
    await asyncio.start_server(h,'127.0.0.1',port)
blocked=set()
async def ctl(r,w):
    c=json.loads(await r.readline());p=c['port']
    if c['do']=='dirty':   # клиент видит обрыв сразу, сервер через hold секунд
        L=conns.pop(p,[]);print('cut',p,len([1 for x in L if not x[0].is_closing()]),flush=True)
        for cw,sw,st in L:st['dead']=True;cw.transport.abort()
        async def later():
            await asyncio.sleep(c.get('hold',6))
            for cw,sw,st in L:sw.transport.abort()
        asyncio.create_task(later())
    w.write(b'ok\n');await w.drain();w.close()
async def main():
    for i in range(6):await serve(9101+i,float(sys.argv[1]))
    await asyncio.start_server(ctl,'127.0.0.1',9100);await asyncio.Event().wait()
asyncio.run(main())
