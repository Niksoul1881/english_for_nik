from pathlib import Path
import sys, traceback
from playwright.sync_api import sync_playwright
root=Path(__file__).parent.resolve()
public='live' in sys.argv
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if public else ['http://127.0.0.1:8039/']*2

def course(p,url,width):
 def lesson():
  return p.wait_for_selector('iframe[title="Урок"]').content_frame()
 def screenshot():
  if 'screen' in sys.argv:p.screenshot(path=str(root.parent/f'course/path47-{width}.png'))
 p.goto(url+'?v=47&lesson=2&block=2',wait_until='domcontentloaded')
 f=lesson()
 f.wait_for_selector('main [data-step=base-1]')
 assert 'Present Simple' in f.locator('main').inner_text()
 assert f.locator('.forms47').count()==1
 assert f.locator('.sample47').count()==2
 screenshot()
 f.locator('.sample47 .hear').first.click()
 f.wait_for_function('cardPlayer && cardPlayer.currentTime>0')
 f.wait_for_function('!cardPlayer')
 f.get_by_role('button',name='am',exact=True).click()
 f.wait_for_selector('.notice.wrong')
 assert f.locator('.notice.good,[data-do=continue]').count()==0
 f.get_by_role('button',name='is',exact=True).click()
 f.locator('[data-do=continue]').click()
 f.wait_for_selector('[data-step=base-2]')
 p.reload(wait_until='domcontentloaded')
 f=lesson()
 f.wait_for_selector('[data-step=base-2]')
 assert f.evaluate('localStorage.getItem("field-base46-point")') is None
 f.locator('.pathNav [data-do=back]').click()
 f.wait_for_selector('[data-step=base-1]')
 f.locator('.skip47').click()
 f.wait_for_selector('[data-step=base-2]')
 f.evaluate('''() => {
  for(const s of wordSteps47(data[1]).slice(1)){
   if(s.test)[...M.querySelectorAll('.option46')].find(x=>x.textContent===s.test[2]).click()
   else{
    for(const word of s.en.split(' '))[...M.querySelectorAll('.loose46 button')].find(b=>b.textContent===word).click()
    M.querySelector('[data-do=check]').click()
   }
   M.querySelector('[data-do=continue]').click()
  }
 }''')
 f.wait_for_selector('main .word-card')
 assert f.locator('.word-card').count()==17
 f.locator('main nav button').last.click()
 f.wait_for_selector('.strip47')
 assert f.locator('main .model').count()>=3
 f.locator('.pathNav [data-do=next]').click()
 assert 'Глава 1.' in f.locator('main h3').first.inner_text()
 assert not f.locator('.answer47 p').is_visible()
 f.locator('.answer47 summary').click()
 assert f.locator('.answer47 p').is_visible()
 p.wait_for_function("new URLSearchParams(location.search).get('block')==='3'")
 p.reload(wait_until='domcontentloaded')
 f=lesson()
 f.wait_for_selector('.answer47')
 assert 'Глава 1.' in f.locator('main h3').first.inner_text()
 p.locator('.reader-nav button').first.click()
 p.locator('#school button').filter(has_text='Продолжить · урок 2').first.click()
 f=lesson()
 f.wait_for_selector('.answer47')
 assert 'Глава 1.' in f.locator('main h3').first.inner_text()
 for _ in range(6): f.locator('.pathNav [data-do=next]').click()
 f.wait_for_selector('main audio')
 assert f.locator('main .response-note').inner_text()==''
 assert f.evaluate('JSON.parse(localStorage.fullCoursePoint).block')==4
 assert not f.evaluate('window.document.documentElement.scrollWidth>innerWidth+2')
 print('PASS lesson, audio, retry, recall, resume, chapters, listening',url,width,flush=True)

def sweep(p):
 errors=[]
 p.on("pageerror",lambda e: errors.append(str(e)))
 p.goto(urls[0]+'full-course.html',wait_until='domcontentloaded')
 total=0
 for low in range(0,70,10):
  result=p.evaluate("""async low=>{
  let tests=0
  for(let i=low;i<low+10;i++){
   const c=data[i],el=x=>M.querySelector(x)
   function require(ok,label){if(!ok)throw Error(label+' '+c.week+' '+M.textContent.slice(0,95))}
   function screen(){require(document.documentElement.scrollWidth<=innerWidth+2,'overflow')}
   for(const j of [0,1,2,3,4,5,6,7]){
    await show(i,j)
    screen()
    if(j===2||j===5){
     const steps=j===2?wordSteps47(c):contextSteps47(c)
     for(const s of steps){
      require(el('.path47')?.dataset.step===s.id,'step '+s.id)
      screen()
      if(s.test){
       const answer=x=>[...M.querySelectorAll('.pair46 button')].find(b=>b.textContent===x).click()
       answer(s.test[3])
       require(el('.notice.wrong')&&!el('[data-do=continue]'),'wrong '+s.id)
       answer(s.test[2])
      }else{
       el('[data-do=check]').click()
       require(el('.notice.wrong')&&!el('[data-do=continue]'),'empty '+s.id)
       for(const word of s.en.replace(' · ',' ').split(' '))[...M.querySelectorAll('.loose46 button')].find(b=>b.textContent===word).click()
       el('[data-do=check]').click()
      }
      require(el('.notice.good'),'correct '+s.id)
      el('[data-do=continue]').click()
     }
     if(j===2)require(M.querySelectorAll('.word-card').length===17,'words')
    }
    if(j===3){
     const count=(c.parts[3].match(/<h3>/g)||[]).length
     let solved=0
     for(let step=0;step<=count;step++){
      screen()
      require(el('progress').value===step+1,'chapter '+step)
      if(el('.answer47')){require(!el('.answer47').open,'exposed');solved++}
      el('.pathNav [data-do=next]').click()
     }
     require(solved===(i?5:6),'answers '+solved)
     require(el('audio'),'listen')
    }
    if(j===7&&i<69){
     el('nav button:last-child').click()
     require(JSON.parse(localStorage.fullCoursePoint).lesson===i+2,'next lesson')
    }
    if(![4,5,6].includes(j))continue
    let list=c.exercises.slice(j===4?0:j===5?8:20,j===4?8:j===5?20:24)
    const find=x=>M.querySelector(x)
    for(const [k,e] of list.entries()){
     find('[data-go="'+k+'"]').click()
     if(find('.response-note').innerText||find('.notice'))throw Error('leak '+e.id)
     const {keys,type,choices}=plan46(c,e,j,k)
     const form=find('form'),input=find('form textarea')
     const enter=x=>{input.value=x;input.dispatchEvent(new Event('input'))}
     if(j===4){
      if(!find('audio')||find('[data-do=reveal]'))throw Error('audio '+e.id)
      form.requestSubmit()
      if(!find('.notice.neutral'))throw Error('leak '+e.id)
      find('audio').dispatchEvent(new Event('ended'))
     }
     if(j===6){
      if(input)enter('1')
      form.requestSubmit()
      if(find('.notice.good')||!find('[data-do=self]'))throw Error('free '+e.id)
      find('[data-do=self]').click();tests++;continue
     }
     const choose=x=>[...M.querySelectorAll('.radio46 button,.loose46 button')].find(b=>b.textContent===x).click()
     if(type==='pick')[...M.querySelectorAll('.radio46 button')].find(x=>!match46(keys,x.textContent)).click()
     else if(type==='build') [...choices].reverse().forEach(choose)
     else enter('not-a-correct-answer-009')
     form.requestSubmit()
     if(!find('.notice.wrong')||!find('[data-do=reveal]'))throw Error('false '+e.id)
     find('[data-do=reveal]').click()
     if(find('.notice.good'))throw Error('unearned '+e.id)
     find('[data-do=retry]').click()
     if(type==='pick')choose(choices.find(x=>match46(keys,x)))
     else if(type==='build')choices.forEach(choose)
     else enter(keys[0])
     form.requestSubmit()
     if(!find('.notice.good'))throw Error('fail '+e.id)
     tests++
    }
    find('[data-do=result]').click()
    if(!find('.work h2').textContent.startsWith(list.length+' из '+list.length))throw Error('total '+i+'/'+j)
    localStorage.removeItem('fullAttempts')
   }
  }
  return tests
  }""",low)
  total+=result
  print('through',low+10,total,'tasks',flush=True)
 assert not errors,errors[:2]
 assert total==1680

with sync_playwright() as pw:
 for i,(url,width) in enumerate(zip(urls,[1400,360])):
  b=pw.chromium.launch(channel='msedge' if i else 'chrome',args=['--disable-webgl','--autoplay-policy=no-user-gesture-required'])
  p=b.new_page(viewport=dict(width=width,height=890))
  p.set_default_timeout(50000 if public else 10000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  try:
   if not 'sweep' in sys.argv:course(p,url,width)
   if not public and i and 'quick' not in sys.argv:sweep(b.new_page(viewport=dict(width=360,height=800)))
   assert not errors,errors[:2]
  except Exception:
   print(errors[:2],p.locator('body').inner_text()[:180])
   traceback.print_exc(limit=4)
   sys.exit(1)
  finally:b.close()
