"""Registration, course sync, isolation on a shared browser. Run from arena."""
from pathlib import Path
import secrets,sys,time
from playwright.sync_api import sync_playwright
live='live' in sys.argv
base='http://127.0.0.1:8039/'
desktop, mobile=('https://niksoul1881.github.io/english_for_nik/', 'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/') if live else (base,base)
store={}
def vault(r):
    req=r.request
    code=(req.url.split('/')[-1],req.headers.get('x-field-id'))
    if req.method=='PUT':
        previous=store.get(code,(None,'new'))[1]
        if req.headers.get('x-revision')!=previous:
            r.fulfill(status=409)
            return
        ver=secrets.token_hex(16)
        if code[0]=='account':assert len(req.post_data_buffer)==76 and previous=='new'
        store[code]=(req.post_data_buffer,ver)
        r.fulfill(status=200,headers={'X-Revision':ver},body='ok')
    elif code in store:
        data,ver=store[code]
        r.fulfill(status=200,headers={'X-Revision':ver},body=data)
    else:r.fulfill(status=404)
with sync_playwright() as pl:
    browser=pl.chromium.launch(channel='chrome',headless=True)
    errors=[]
    def visit(base,w):
        p=browser.new_page(viewport=dict(width=w,height=850),service_workers='block',has_touch=w<500)
        p.set_default_timeout(22000 if live else 6500)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.route('https://telegram.org/**',lambda r:r.fulfill(status=200,body=''))
        if not live:p.route('**/api/*',vault)
        p.goto(base+'?v=40',wait_until='domcontentloaded',timeout=45000)
        p.click('#account-open')
        p.wait_for_selector('#register')
        return p
    def shot(p,name):
        if 'shots' in sys.argv:p.screenshot(path='../../course/'+name+'.png')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    first,second=['qa'+secrets.token_hex(6) for _ in range(2)]
    pw=secrets.token_urlsafe(24)
    def enter(p,username,registration=False,password=pw,expected=''):
        p.click('#register' if registration else '#enter')
        p.fill('#username',username)
        p.fill('#password',password)
        if registration:p.fill('#repeat',password)
        p.click('#submit-account')
        try:
            if expected:p.wait_for_function('t=>document.querySelector("#pair-status").textContent.includes(t)',arg=expected)
            else:
                p.wait_for_function('name=>localStorage.accountLogin===name&&document.querySelector("#show-code")',arg=username)
        except Exception:
            print('auth status',p.locator('#pair-status').text_content(),errors)
            raise
        if expected:assert not p.evaluate('!!localStorage.linkCode')
    def leave(p):
        p.click('#disconnect')
        p.wait_for_selector('#register')
        assert p.evaluate('!localStorage.linkCode&&!localStorage.linkGroup&&!localStorage.fullCoursePoint&&!localStorage["field-note-1"]&&!localStorage["field-phonetics-v1"]&&!localStorage.accountLogin')
    def sync(p):
        p.click('#now')
        p.wait_for_function("document.querySelector('#pair-status')?.textContent.includes('Обновлено в')")
    a,b=visit(mobile,360),visit(desktop,1350)
    shot(a,'authm');shot(b,'authw')
    a.evaluate("""()=>{
        localStorage.fullCoursePoint=JSON.stringify({lesson:3,block:5})
        localStorage['field-note-1']='A-only'
        schoolLedger.db.grammar[2]='Пробел';schoolLedger.save()
        phoneticSave('æ',{total:6,correct:6,spoken:true})
    }""")
    enter(a,first,True)
    print('PASS registration',flush=True)
    enter(b,first,True,expected='занят')
    enter(b,first,password=pw+'x',expected='Проверь логин')
    enter(b,first)
    assert b.evaluate("JSON.parse(localStorage.fullCoursePoint).lesson===3&&!localStorage['field-note-1']&&phoneticState()['æ'].spoken&&schoolLedger.db.grammar[2]==='Пробел'")
    b.evaluate("()=>{schoolLedger.db.grammar[2]='Закрыта';schoolLedger.db.grammarAt={2:Date.now()};schoolLedger.save()}")
    sync(b);sync(a)
    assert a.evaluate("schoolLedger.db.grammar[2]==='Закрыта'")
    print('PASS duplicate login, wrong password, cross-device return and grammar',flush=True)
    leave(a)
    enter(a,second,True)
    assert a.evaluate("!localStorage.fullCoursePoint&&!localStorage['field-note-1']&&!phoneticState()['æ']&&!schoolLedger.db.grammar[2]&&!!localStorage.voiceLibrary")
    a.evaluate("localStorage['field-note-1']='B-only'")
    leave(a)
    enter(a,first)
    assert a.evaluate("localStorage['field-note-1']==='A-only'&&localStorage.voiceLibrary==='field-voice-archive'&&JSON.parse(localStorage.fullCoursePoint).lesson===3")
    a.evaluate("schoolGo(1)")
    a.get_by_role('button',name='Карта грамматики').click()
    a.wait_for_selector('.grammar-route')
    a.locator('.grammar-route button').nth(1).click()
    a.frame_locator('iframe').locator('#section').wait_for()
    a.wait_for_function("JSON.parse(localStorage.fullCoursePoint).lesson===2&&JSON.parse(localStorage.fullCoursePoint).block===5")
    assert not errors,errors
    print('PASS logout, shared browser isolation, local notes restored, shortcut to lesson 2 practice')
    browser.close()
