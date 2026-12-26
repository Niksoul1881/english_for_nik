"""Run from arena with python ../test-phonetics.py [live]. No stored pupil profiles."""
from pathlib import Path
import sys, time
from playwright.sync_api import sync_playwright
live='live' in sys.argv
base='http://127.0.0.1:8039/'
desktop, mobile=('https://niksoul1881.github.io/english_for_nik/', 'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/') if live else (base,base)
store={}
def vault(r):
    req=r.request
    code=req.headers.get('x-field-id')
    if req.method=='PUT':
        previous=store.get(code,(None,'new'))[1]
        if req.headers.get('x-revision')!=previous:
            r.fulfill(status=409)
            return
        ver=str(time.time_ns())
        store[code]=(req.post_data_buffer,ver)
        r.fulfill(status=200,headers={'X-Revision':ver},body='ok')
    elif code in store:
        data,ver=store[code]
        r.fulfill(status=200,headers={'X-Revision':ver},body=data)
    else:
        r.fulfill(status=404)
with sync_playwright() as pl:
    browser=pl.chromium.launch(channel='chrome',headless=True,args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    errors=[]
    def visit(base,w):
        p=browser.new_page(viewport=dict(width=w,height=850),permissions=['microphone'],service_workers='block',has_touch=w<500)
        p.set_default_timeout(12000 if live else 4500)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        if live:
            p.on('response',lambda r:print(w,r.request.method,r.url.split('/api/')[-1].split('?')[0],r.status,flush=True) if '/api/' in r.url else None)
            p.on('requestfailed',lambda r:print(w,r.method,r.failure,flush=True) if '/api/' in r.url else None)
        p.route('https://telegram.org/**',lambda r:r.fulfill(status=200,body=''))
        if not live:p.route('**/api/*',vault)
        p.add_init_script('window.plays=[]; const original=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){window.plays.push(this);return original.call(this)}')
        p.goto(base+'?phonetics=1&v=40',wait_until='domcontentloaded',timeout=45000)
        if errors:print(errors)
        print('opened',w,p.title(),p.locator('#school').count(),flush=True)
        p.wait_for_selector('#ph-studio .ph-cell',timeout=18000 if live else 3000)
        return p
    def shot(p,name):
        if 'shots' in sys.argv:p.screenshot(path='../../course/'+name+'.png')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    a,b=visit(mobile,360),visit(desktop,1350)
    shot(a,'phsmall');shot(b,'phwide')
    if 'first' in sys.argv:sys.exit()

    def section(p,n):p.locator('[data-section="'+str(n)+'"]').click()
    for i,n in enumerate([12,8,24]):
        a.locator('.ph-tabs button').nth(i).click()
        assert a.locator('.ph-cell').count()==n
    for j in [1,3,4,5,6,7]:
        section(a,j)
        assert a.locator('.ph-line').count()=={1:5,3:4,4:3,5:3,6:3,7:4}[j]
    section(a,2)
    assert a.locator('[data-letter]').count()==26
    a.click('[data-letter="Z"]')
    a.wait_for_function('plays.length&&plays.at(-1).ended')
    assert a.evaluate("plays.at(-1).src.includes('letter-z.mp3')")
    a.click('.ph-feature .ph-go')
    a.locator('.ph-quiz button').first.click()
    assert a.locator('.ph-answer.no').count()
    a.click('.ph-quiz button')
    a.locator('.ph-quiz button').nth(1).click()
    assert a.locator('.ph-answer.yes').count()
    a.click('.ph-back')
    section(a,7)
    a.locator('.ph-line').first.click()
    assert not a.locator('.ph-script').count() and a.locator('.ph-quiz button').first.is_disabled()
    a.click('.ph-listen')
    a.wait_for_function('plays.at(-1).currentTime>0')
    a.wait_for_function('plays.at(-1).ended',timeout=65000)
    a.locator('.ph-quiz button').first.click()
    assert a.locator('.ph-script').count()>0
    a.click('.ph-back')
    section(a,0)
    a.locator('.ph-tabs button').first.click()
    a.click('[data-sound="2"]')
    b.click('[data-sound="2"]')
    shot(b,'phcat');shot(a,'phcatm')
    a.locator('.ph-word').first.click()
    a.wait_for_function("plays.at(-1).src.includes('bank-1-3-3')&&plays.at(-1).ended")
    a.click('.ph-go')
    assert a.locator('.ph-pair').count()==3
    a.click('.ph-go')
    cat={'bank-1-3-3':'cat','bank-1-3-2':'cut','bank-1-2-0':'bad','bank-1-2-1':'bed','bank-1-2-4':'pan','bank-1-2-5':'pen'}
    for n in range(3):
        assert a.locator('.ph-options button').first.is_disabled()
        assert not a.locator('.ph-model,.ph-ru,.ph-answer').count()
        a.click('.ph-round .ph-listen')
        a.wait_for_selector('.ph-options button:enabled')
        answer=cat[a.evaluate("plays.at(-1).src.split('/').pop().split('.')[0]")]
        a.locator('.ph-options').get_by_text(answer,exact=True).click()
        assert a.locator('.ph-answer.yes').count()
        a.click('.ph-round .ph-go')
    assert '3 из 3' in a.inner_text('.ph-round')
    a.click('.ph-round .ph-go')
    a.click('.ph-rec')
    a.wait_for_selector('.ph-rec.on')
    a.wait_for_timeout(600)
    a.click('.ph-rec')
    a.wait_for_selector('.ph-record audio:visible')
    a.eval_on_selector('.ph-record audio','x=>x.play()')
    a.wait_for_function("plays.at(-1).src.startsWith('blob:')&&plays.at(-1).ended")
    a.click('.ph-slab .ph-go')
    a.click('.ph-back')
    assert a.locator('.ph-count strong').inner_text()=='1'
    for w in [320,390,800,1024]:
        a.set_viewport_size(dict(width=w,height=810))
        shot(a,'ph'+str(w))
    print('PASS 44 sounds, alphabet, guide, dialogue, 3 hidden rounds, self-recording',flush=True)
    # Ensure existing activity on both devices is merged when joining from a PC.
    for p,url,k in [(a,mobile,1),(b,desktop,2)]:
        p.evaluate("""k=>{
            const point={lesson:1,block:k};
            localStorage.fullCoursePoint=JSON.stringify(point)
            localStorage.linkPoint=JSON.stringify({...point,at:Date.now()})
            localStorage.fullAttempts=JSON.stringify([{id:'qa-'+k,correct:true,at:Date.now()}])
            localStorage['field-note-1']='local-'+k
            schoolLedger.session(0,60000,'test',Date.now(),'A');schoolLedger.save()
            if(k===2)phoneticSave('æ',{correct:1,total:3,updated:Date.now()})
        }""",k)
        p.goto(url+'?account=1&v=40',wait_until='domcontentloaded',timeout=45000)
    for p in (a,b):p.locator('#pair details').first.locator('summary').first.click()
    a.locator('#pair details details summary').click()
    a.fill('#account-name','Test')
    a.click('#make')
    try:
        a.wait_for_selector('#show-code',timeout=25000)
    except Exception:
        print('legacy',a.locator('#pair-status').all_text_contents(),a.evaluate('[!!localStorage.linkCode,!!localStorage.linkGroup]'),errors,flush=True)
        raise
    code=a.input_value('#code')
    import secrets
    who='ctp'+secrets.token_hex(7)
    pw=secrets.token_urlsafe(24)
    a.fill('#username',who)
    a.fill('#password',pw)
    a.fill('#repeat',pw)
    a.click('#submit-account')
    a.wait_for_function('name=>localStorage.accountLogin===name',arg=who,timeout=25000)
    assert a.evaluate("localStorage.linkCode") == code
    assert len(code)==32
    b.fill('#code',code)
    b.click('#join')
    b.wait_for_selector('#show-code',timeout=25000)
    def exchange(p):
        p.click('#now')
        p.wait_for_function("document.querySelector('#pair-status')?.textContent.includes('Обновлено в')",timeout=25000)
    exchange(a)
    for p,k in [(b,2),(a,1)]:
        assert p.evaluate("JSON.parse(localStorage.fullCoursePoint).block===1")
        assert p.evaluate("JSON.parse(localStorage.fullAttempts).length===2")
        assert p.evaluate("phoneticState()['æ'].correct===3&&phoneticState()['æ'].spoken&&phoneticState().guide0.studied")
        assert p.evaluate("JSON.parse(localStorage['field-pronounce-cursor']).n===3")
        assert p.evaluate("localStorage['field-note-1']")=='local-'+str(k)
        assert p.evaluate("schoolLedger.db.sessions.filter(x=>x.block==='A').reduce((n,x)=>n+x.ms,0)")==120000
    b.evaluate('schoolGo(1)')
    b.locator('#school .go').first.click()
    b.frame_locator('#school iframe').locator('#section').wait_for()
    assert b.frame_locator('#school iframe').locator('#section').input_value()=='1'
    shot(b,'phreader')
    b.locator('.reader-nav button').nth(1).click()
    b.click('.ph-back')
    b.frame_locator('#school iframe').locator('#section').select_option('3')
    b.wait_for_function("JSON.parse(localStorage.linkPoint).block===3")
    b.wait_for_timeout(1700)
    b.locator('.reader-nav button').last.click()
    exchange(b);exchange(a)
    assert a.evaluate("JSON.parse(localStorage.fullCoursePoint).block===3")
    assert a.evaluate("schoolLedger.db.sessions.filter(x=>x.block==='A').reduce((n,x)=>n+x.ms,0)")==120000
    assert not errors,errors
    print('PASS progress in both directions, join keeps both histories, notes private, lesson return, no double time')
    browser.close()
