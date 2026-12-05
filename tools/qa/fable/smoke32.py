import asyncio
from playwright.async_api import async_playwright
errs=[]
async def run(p, w, h, tag):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); ctx = await b.new_context(viewport={'width':w,'height':h}); pg = await ctx.new_page()
    pg.on('response', lambda r: print(tag,'404 →',r.url[-70:]) if r.status==404 else None); pg.on('console', lambda m: errs.append((tag,'console',m.text[:200])) if m.type=='error' else None); pg.on('pageerror', lambda e: errs.append((tag,'pageerror',str(e)[:400])))
    async def ev(js):
        try: return await pg.evaluate(js)
        except Exception as e: errs.append((tag,'eval',js[:70],str(e)[:200]))
    ovf="document.documentElement.scrollWidth-document.documentElement.clientWidth"
    await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(900); await ev("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(900)
    print(tag,'첫 화면: 카드', await ev("!!document.querySelector('.onb-card')"), '| 불러오기 링크', await ev("!!document.querySelector('.onb-start [data-act=import]')"), '| 넘침', await ev(ovf))
    await pg.click('.onb-go'); await pg.wait_for_timeout(700); await ev("MM.UI.closeModal()")
    print(tag,'첫 투자 시작:', await ev("(()=>{const P=MM.UI.S.P; return {캠페인:P.cfg.camp, 자본:P.cap, 가이드:P.onb?P.onb.q:null, 잠긴_메뉴:document.querySelectorAll('#side .nav.lk').length, 가이드_카드:!!document.querySelector('#onb.on')}})()"), '| 넘침', await ev(ovf))
    await ev("MM.UI.nav('business')"); print(tag,'잠긴 메뉴로 이동 시도 → 화면', await ev("MM.UI.S.view"))
    xp0=await ev("MM.UI.S.P.xp")
    for i in range(5): await pg.click('#onb [data-act=onbSkip]'); await pg.wait_for_timeout(150)
    print(tag,'5단계 건너뛰기 뒤:', await ev("(()=>{const P=MM.UI.S.P,o=P.onb; return {q:o.q, 건너뜀:(o.skip||[]).length, 열린:Object.keys(o.open).length, 잠긴:document.querySelectorAll('#side .nav.lk').length}})()"), '| 건너뛰면 보상 없음(경험치 그대로)', await ev("MM.UI.S.P.xp")==xp0)
    s1=await ev("(()=>{const G=MM.UI.S.G, a=MM.serialize(G), H=MM.restore(a); return !!H.P.onb && H.P.onb.q===G.P.onb.q})()"); print(tag,'저장·복원에 가이드 상태 보존', s1)
    await pg.click('#onb [data-act=onbFin]'); await ev("(()=>{MM.UI.S.P.onb.fin=0; MM.UI.render()})()")
    await ev("(()=>{const G=MM.UI.S.G; for(let i=0;i<70;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} G.P.pend=null; MM.UI.render()})()"); print(tag,'70일 뒤 잠긴 메뉴', await ev("[...document.querySelectorAll('#side .nav.lk')].map(e=>e.dataset.v)"), '| 감사', await ev("MM.audit(MM.UI.S.P,MM.UI.S.M).length"))
    # 가이드 끄기
    await ev("(()=>{const G=MM.newGame({seed:3,camp:'first',diff:'normal'}); MM.UI.setGame(G); MM.UI.nav('home')})()"); await pg.click('#onb [data-act=onbOff]'); await pg.click('#modal button[data-act=ok]'); await pg.wait_for_timeout(200); print(tag,'가이드 끄기 뒤 잠긴 메뉴', await ev("document.querySelectorAll('#side .nav.lk').length"), '카드', await ev("!!document.querySelector('#onb.on')"))
    # 기존 플레이어(가이드 상태 없는 저장)
    r={}
    await ev("(()=>{const G=MM.newGame({seed:23,camp:'free',diff:'sandbox',cap:3000e8,monthly:0,allOpen:true}); MM.UI.setGame(G); for(let i=0;i<30;i++){ if(G.P.pend) MM.decide(G,G.P.pend.def); MM.advance(G);} G.P.pend=null; MM.UI.render()})()")
    for v in ['home','market','research','news','portfolio','business','career','league','wealth','life','shop','office','academy']:
        await ev(f"MM.UI.nav('{v}')"); await pg.wait_for_timeout(100); r[v]=(await ev("MM.UI.S.view"))==v and (await ev(ovf))==0
    print(tag,'기존 방식 게임: 가이드 없음', await ev("!MM.UI.S.P.onb"), '| 잠긴 메뉴', await ev("document.querySelectorAll('#side .nav.lk').length"), '| 13개 메뉴 열림·넘침 없음', all(r.values()))
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p,1280,900,'pc'); await run(p,390,800,'m')
    print('오류', len(errs)); [print(' ',e) for e in errs[:8]]
asyncio.run(main())
