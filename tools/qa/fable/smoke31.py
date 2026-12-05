import asyncio
from playwright.async_api import async_playwright
LIB='/home/claude/mm/app/vendor/lightweight-charts/lightweight-charts.standalone.production.js'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        # (1) 완전 오프라인: 로컬 서버 밖의 요청을 모두 막는다
        ctx = await b.new_context(viewport={'width':1280,'height':900}); ext=[]; errs=[]
        async def gate(route):
            u=route.request.url
            if u.startswith('http://localhost:8766/'): await route.continue_()
            else: ext.append(u[:70]); await route.abort()
        await ctx.route('**/*', gate); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(900)
        await pg.evaluate("(()=>{localStorage.clear(); const G=MM.newGame({seed:5,camp:'free',diff:'normal',monthly:0}); MM.UI.setGame(G); for(let i=0;i<30;i++) MM.advance(G); MM.UI.nav('market')})()"); await pg.wait_for_timeout(900)
        print('(1) 오프라인: 차트 라이브러리', await pg.evaluate("typeof LightweightCharts"), '| 차트 캔버스', await pg.evaluate("document.querySelectorAll('canvas').length"), '| 글꼴 3종', await pg.evaluate("['Noto Sans KR','IBM Plex Mono','Saira Semi Condensed'].map(f=>document.fonts.check('12px \"'+f+'\"'))"), '| 밖으로 나간 요청', len(ext), ext[:2], '| 오류', len(errs))
        # (3) 저장 복구: 본 저장이 깨지고 예비 저장이 있을 때
        st = await pg.evaluate("(()=>{const G=MM.UI.S.G; MM.UI.save(true); const k=MM.UI.KEY, good=localStorage.getItem(k); localStorage.setItem(k+'-bak', MM.pack(good)); localStorage.setItem(k, good.slice(0, good.length>>1)); MM.UI.S.G=null; return {day:G.M.day}})()")
        await pg.reload(); await pg.wait_for_timeout(1500)
        print('(3) 깨진 저장 + 예비 저장:', await pg.evaluate("(()=>{const k=MM.UI.KEY; return {복구된_날: MM.UI.S.G? MM.UI.S.G.M.day:null, 원본_보관: !!localStorage.getItem(k+'-unreadable'), 저장칸: Object.keys(localStorage).filter(x=>x.startsWith(k)).map(x=>x.slice(k.length)||'(본)')}})()"), '기대한 날', st['day'])
        await pg.evaluate("MM.UI.act.import()"); await pg.wait_for_timeout(200); print('    불러오기 창의 보관본 버튼', await pg.evaluate("[...document.querySelectorAll('#modal button[data-act=impBak]')].map(e=>e.textContent)"))
        await pg.click('#modal button[data-act=impBak][data-v=bak]'); print('    예비 저장 붙여 넣기', await pg.evaluate("document.querySelector('#imp').value.slice(0,4)")); await pg.click('#modal button[data-act=doImport]'); await pg.wait_for_timeout(500); print('    불러온 뒤 날', await pg.evaluate("MM.UI.S.G.M.day"))
        # (4) 더 새 형식의 저장: 덮어쓰기 전에 보관
        await pg.evaluate("(()=>{const k=MM.UI.KEY; Object.keys(localStorage).filter(x=>x.startsWith(k)).forEach(x=>localStorage.removeItem(x)); const o=JSON.parse(MM.serialize(MM.UI.S.G)); o.fmt=99; localStorage.setItem(k, JSON.stringify(o)); MM.UI.S.G=null})()"); await pg.reload(); await pg.wait_for_timeout(1500)
        print('(4) 더 새 형식 저장:', await pg.evaluate("(()=>{const k=MM.UI.KEY, u=localStorage.getItem(k+'-unreadable'); return {게임_열림: !!MM.UI.S.G, 원본_보관: !!u && JSON.parse(u).fmt===99, 본_저장_그대로: (JSON.parse(localStorage.getItem(k)||'{}').fmt===99)}})()"), '| 오류', len(errs))
        await ctx.close()
        # (2) vendor 묶음이 없는 환경(아티팩트): 로컬 vendor는 404, CDN만 허용
        ctx = await b.new_context(viewport={'width':1280,'height':900}); used=[]
        async def gate2(route):
            u=route.request.url
            if '/vendor/' in u: await route.fulfill(status=404, body='')
            elif 'cdn.jsdelivr.net' in u: used.append('jsdelivr'); await route.fulfill(path=LIB, content_type='application/javascript')
            elif 'fonts.googleapis.com' in u: used.append('googlefonts'); await route.fulfill(status=200, content_type='text/css', body='')
            else: await route.continue_()
        await ctx.route('**/*', gate2); pg = await ctx.new_page(); await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(1500)
        print('(2) vendor 없음: 차트 라이브러리', await pg.evaluate("typeof LightweightCharts"), '| 대체 경로 사용', sorted(set(used)))
        await b.close()
asyncio.run(main())
