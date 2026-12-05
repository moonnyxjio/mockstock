import asyncio
from playwright.async_api import async_playwright
errs=[]
async def run(p, w, h, tag):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); ctx = await b.new_context(viewport={'width':w,'height':h}); pg = await ctx.new_page()
    pg.on('console', lambda m: errs.append((tag,'console',m.text[:200])) if m.type=='error' and 'favicon' not in m.location.get('url','') else None); pg.on('pageerror', lambda e: errs.append((tag,'pageerror',str(e)[:400])))
    async def ev(js):
        try: return await pg.evaluate(js)
        except Exception as e: errs.append((tag,'eval',js[:70],str(e)[:200]))
    ovf="document.documentElement.scrollWidth-document.documentElement.clientWidth"
    await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(900); await ev("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(900)
    print(tag,'첫 화면(온보딩)에 데일리 패널 없음', await ev("!document.querySelector('[data-act=dlyStart]')"))
    await ev("(()=>{const G=MM.newGame({seed:77,camp:'free',diff:'hard',monthly:0}); MM.UI.setGame(G); for(let i=0;i<40;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} G.P.pend=null; MM.UI.nav('home'); MM.UI.save(true)})()"); await pg.wait_for_timeout(300)
    main=await ev("({day:MM.UI.S.M.day, xp:MM.UI.S.P.xp, seed:MM.UI.S.M.seed})"); print(tag,'원래 게임', main, '| HOME 데일리 패널', await ev("!!document.querySelector('[data-act=dlyStart]')"), '| 넘침', await ev(ovf))
    await ev("(()=>{const G=MM.UI.S.G; for(let i=0;i<3;i++) MM.advance(G)})()")   # 저장 안 된 진행 3일
    await pg.click('[data-act=dlyStart]'); await pg.wait_for_timeout(500); await ev("MM.UI.closeModal()")
    print(tag,'데일리 시작:', await ev("(()=>{const P=MM.UI.S.P,k=MM.UI.KEY, m=JSON.parse(MM.unpack(localStorage.getItem(k))); return {daily:P.cfg.daily===MM.DAILY.today(), 공식:!!P.cfg.official, 가이드없음:!P.onb, 원래게임_저장된_날:m.day, 데일리_저장칸:!!localStorage.getItem(MM.DAILY.SAVE)}})()"), '(떠날 때 날', main['day']+3, ')')
    await ev("MM.UI.save(true)"); print(tag,'데일리 중 저장해도 원래 게임 칸은 그대로', await ev("JSON.parse(MM.unpack(localStorage.getItem(MM.UI.KEY))).seed")==main['seed'])
    await ev("(()=>{const G=MM.UI.S.G; for(let i=0;i<200 && !G.P.result;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.UI.advance(21); } })()"); await pg.wait_for_timeout(1500)
    print(tag,'완주:', await ev("(()=>{const P=MM.UI.S.P, r=MM.DAILY.rec(), d=r.days[P.cfg.daily]; return {지난_날:MM.UI.S.M.day-P.startDay, result:!!P.result, 기록:!!d, 수익률:d?+(d.ret*100).toFixed(1):null, 칭호:d?d.title:null, 결과창:!!document.querySelector('#dly-img'), 이미지:((document.querySelector('#dly-img')||{}).src||'').slice(0,14)}})()"), '| 창 넘침', await ev("(()=>{const d=document.querySelector('#modal .dlg'); return d? d.scrollWidth-d.clientWidth : null})()"))
    await pg.click('#modal [data-act=dlyBack]'); await pg.wait_for_timeout(600)
    back=await ev("({day:MM.UI.S.M.day, xp:MM.UI.S.P.xp, daily:!!MM.UI.S.P.cfg.daily})"); print(tag,'원래 게임으로:', back, '| 경험치 보상', (back['xp'] or 0)-(main['xp'] or 0), '| 받은 표시', await ev("Object.values(MM.DAILY.rec().days)[0]"))
    print(tag,'다시 받기 시도 →', await ev("MM.DAILY.claim()"), '| 보상 버튼', await ev("!!document.querySelector('[data-act=dlyClaim]')"))
    await pg.click('[data-act=dlyStart]'); await pg.wait_for_timeout(300); print(tag,'같은 날 다시 → 연습 안내', await ev("/연습/.test((document.querySelector('#modal')||{}).innerText||'')")); await ev("MM.UI.closeModal()")
    await pg.reload(); await pg.wait_for_timeout(1200); print(tag,'새로고침 뒤 원래 게임', await ev("MM.UI.S.G? {seed:MM.UI.S.M.seed===%d, day:MM.UI.S.M.day, daily:!!MM.UI.S.P.cfg.daily}:null" % main['seed']), '| 넘침', await ev(ovf))
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,1280,900,'pc'); await run(p,390,800,'m')
    print('오류', len(errs)); [print(' ',e) for e in errs[:8]]
asyncio.run(main())
