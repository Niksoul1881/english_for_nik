(()=>{
const st=localStorage,enc=new TextEncoder(),hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('')
const rand=n=>crypto.getRandomValues(new Uint8Array(n))
const read=(k,d)=>JSON.parse(st.getItem(k)||'null')??d
const store=(k,v)=>st.setItem(k,JSON.stringify(v))
const status=t=>{const e=document.getElementById('pair-status');if(e)e.textContent=t}
const merge=(a,b)=>Array.from(new Map([...a,...b].map(x=>[JSON.stringify(x),x])).values()).sort((a,b)=>a.at-b.at)
// Only small course positions and assessment outcomes go into the encrypted journal.
// Never serialize drafts, text fields, account information or voice blobs here.
const study48=(()=>{
 const meta='field-course-sync48'
 const direct=/^field-(?:base46-(?:check|point)|guided46-[0-7]|intro-solved)$/
 const inner=/^field-(path47|quiz46)-([1-9]|[1-6]\d|70)-([2-6])$/
 const valid=k=>direct.test(k)||inner.test(k)
 const task=/^l\d{1,2}-e\d{1,2}$/
 const ok=(k,id,x)=>{
  if(id==='_')return Number.isInteger(x)&&x>=0&&x<=(k==='field-base46-point'?115:16)
  if(k.startsWith('field-quiz46-'))return task.test(id)&&['right','wrong','self',null].includes(x)
  if(typeof x!=='boolean')return false
  if(k.startsWith('field-path47-'))return /^(base|model|intro|recall|context)-\d{1,3}$/.test(id)
  if(k==='field-intro-solved')return task.test(id)
  return /^\d{1,3}$/.test(id)
 }
 function plain(k){
  const value=read(k,null)
  if(value==null)return {}
  if(k==='field-base46-point')return {_:+value}
  if(k==='field-intro-solved')return Object.fromEntries(value.filter(id=>task.test(id)).map(id=>[id,true]))
  return inner.test(k)?{_:value.at,...value.results}:value
 }
 // Stamp every changed result independently, so answering on one device cannot
 // erase another device's work on a different question in the same lesson.
 function collect(){
  const prior=read(meta,{}),out={}
  for(const k of Object.keys(st).filter(valid)){
   const current=plain(k),entries=out[k]={}
   for(const [id,v] of Object.entries(current)){
    if(!ok(k,id,v))continue
    const old=prior[k]?.[id]
    entries[id]=old?.[1]===v?old:[old?Math.max(Date.now(),old[0]+1):prior[k]||st.getItem(meta)?Date.now():1,v]
   }
   if(k.startsWith('field-quiz46-')){
    for(const [id,old] of Object.entries(prior[k]||{})){
     if(task.test(id)&&!(id in entries))entries[id]=old[1]===null?old:[Math.max(Date.now(),old[0]+1),null]
    }
   }
  }
  if(JSON.stringify(prior)!==JSON.stringify(out))store(meta,out)
  return out
 }
 function union(local,remote,joining=false){
  const out={}
  for(const k of new Set([...Object.keys(local),...Object.keys(remote||{})])){
   if(!valid(k))continue
   const dest=out[k]={...local[k]}
   for(const [id,pair] of Object.entries(remote?.[k]||{})){
    if(!Array.isArray(pair)||!Number.isSafeInteger(pair[0])||!ok(k,id,pair[1]))continue
    if(!dest[id]||pair[0]>=dest[id][0]||joining&&id==='_')dest[id]=[pair[0],pair[1]]
   }
  }
  return out
 }
 function apply(sent,combined){
  const now=collect(),changed=[]
  for(const [k,records] of Object.entries(combined)){
   if(JSON.stringify(now[k])!==JSON.stringify(sent[k]))continue // newer edit during PUT
   const values=Object.fromEntries(Object.entries(records).filter(([,v])=>v[1]!=null).map(([id,v])=>[id,v[1]]))
   if(JSON.stringify(values)!==JSON.stringify(plain(k))){
    if(inner.test(k)){
     const {_:at=0,...results}=values, was=read(k,{})
     const draft=was.at===at&&records._?.[1]===sent[k]?._?.[1]?was.draft:undefined
     store(k,{at,results,draft})
    }else if(k==='field-base46-point')store(k,values._||1)
    else if(k==='field-intro-solved')store(k,Object.keys(values))
    else store(k,values)
    changed.push(k)
   }
   now[k]=records
  }
  store(meta,now)
  return changed
 }
 return {collect,union,apply,valid}
})()
function combineGrammar(other={}){
 const db=schoolLedger.db,out={}
 for(let k=0;k<40;k++){
  const local={mark:db.grammar[k],at:db.grammarAt?.[k]||0}
  const picked=other?.[k]&&other[k].at>=local.at?other[k]:local
  if(['Не начата','Пробел','Закрыта'].includes(picked.mark))out[k]=picked
 }
 return out
}
const phKey='field-phonetics-v1',cursorKey='field-pronounce-cursor'
function mergePhonetics(remote={},local={}){
 const merged={}
 const valid=new Set(window.fieldSounds.map(x=>x[0]))
 for(const [name,items] of [['guide',window.pronunciationGuides],['story',window.pronunciationStories]]){
  items.forEach((_,n)=>valid.add(name+n))
 }
 for(const id of valid){
  const a=remote[id]||{},b=local[id]||{}
  if(!remote[id]&&!local[id])continue
  const latest=(a.updated||0)>(b.updated||0)?a:b
  const result={updated:latest.updated||0}
  if(a.studied||b.studied)result.studied=true
  if(a.spoken||b.spoken)result.spoken=true
  // Earlier sound practice used six trials. Preserve the best ratio across versions.
  const best=[a,b].filter(x=>x.total>0).sort((x,y)=>y.correct/y.total-x.correct/x.total||y.total-x.total)[0]
  if(best){
   result.total=best.total
   result.correct=best.correct
   if(Number.isInteger(latest.lastScore))result.lastScore=latest.lastScore
  }
  merged[id]=result
 }
 return merged
}
function recentCursor(remote,local){
 const counts={sound:44,story:window.pronunciationStories.length,guide:window.pronunciationGuides.length}
 for(const c of [remote,local].filter(Boolean).sort((a,b)=>(b.at||0)-(a.at||0))){
  if(Number.isInteger(c.n)&&c.n>=0&&c.n<counts[c.kind]&&Number.isInteger(c.step)&&c.step>=0&&c.step<=3)
   return {kind:c.kind,n:c.n,step:c.step,at:c.at||0}
 }
 return null
}
let running=false,last='',timer,again=false
const msg='Сейчас нет связи с хранилищем. Данные остались на устройстве.'
async function sync(code=st.linkCode,mode='auto',name=''){
 if(window.fieldChanging||!code)return
 if(running){if(mode==='auto')again=true;return}
 if(!/^[a-f0-9]{32}$/.test(code)){status('Нужны все 32 знака кода.');return}
 if(mode==='create'&&!name){status('Введи имя или псевдоним.');return}
 running=true
 try{
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(code.match(/../g),v=>parseInt(v,16)),'AES-GCM',false,['encrypt','decrypt'])
 const id=hex(await crypto.subtle.digest('SHA-256',enc.encode('field-progress:'+code)))
 const headers={'X-Field-Id':id}
 const req=opts=>fetch(location.origin==='https://niksoul1881.github.io'?'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/api/progress':'/api/progress',{headers,cache:'no-store',signal:AbortSignal.timeout(30000),...opts})
 const r=await req({})
 if(mode==='join'&&r.status===404){status('Код не найден. Проверь код на первом устройстве.');return}
 if(!r.ok&&!(mode==='create'&&r.status===404))throw Error()
 let cloud={}
 if(r.ok){
 const bytes=new Uint8Array(await r.arrayBuffer())
 cloud=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))))
 }
 if(window.fieldChanging||mode==='auto'&&code!==st.linkCode)return
 if(mode==='join'&&st.linkGroup&&st.linkGroup!==id){status('Здесь уже есть другой аккаунт. Открой ссылку в отдельном профиле браузера, чтобы сохранить прогресс каждого.');return}
 if(mode==='create'&&st.linkGroup){status('Здесь уже есть данные аккаунта. Подключись по прежнему коду или используй отдельный профиль браузера.');return}
 if(mode==='join'&&!st.linkGroup&&(read('fullAttempts',[]).length||read('fullCoursePoint',null)||fieldReview.get().activity.length||schoolLedger.db.sessions.length||Object.keys(read(phKey,{})).length)&&!confirm('Объединить местный прогресс с аккаунтом? Продолжишь с места, сохранённого в аккаунте. Если это чужие занятия, отмени вход и открой другой профиль браузера.'))return
 const L=schoolLedger,db=L.db
 L.flush()
 const before=read('fullCoursePoint',null)
 const here=read('linkPoint',null)
 const remote=cloud.point
 const point=mode==='join'&&!st.linkGroup&&remote?remote:here&&here.at>(remote?.at||0)?here:remote||(before?{...before,at:1}:null)
 const attempts=merge(cloud.attempts||[],read('fullAttempts',[]).map(({id,correct,at})=>({id,correct,at})))
 const review=fieldReview.get()
 const activity=merge(cloud.activity||[],review.activity.map(({id,rating,mode,correct,at,first})=>({id,rating,mode,correct,at,first})))
 const cards={...cloud.cards}
 for(const a of activity){
 if(review.cards[a.id]&&review.activity.some(v=>v.at===a.at&&v.id===a.id))cards[a.id]=review.cards[a.id]
 else if(cloud.cards?.[a.id])cards[a.id]=cloud.cards[a.id]
 }
 const times={...cloud.times},baseline=st.linkGroup===id?read('linkTimes',{}):{}
 for(const s of db.sessions){
 const k=s.date+'|'+s.track+'|'+(s.block||'')
 times[k]=(times[k]||0)+s.ms
 }
 for(const [k,v] of Object.entries(baseline))times[k]=Math.max(cloud.times?.[k]||0,times[k]-v)
 const done={...cloud.done,...db.done}
 const phonetics=mergePhonetics(cloud.phonetics,read(phKey,{}))
 const cursor=recentCursor(cloud.cursor,read(cursorKey,null))
 const grammar=combineGrammar(cloud.grammar)
 const sent=study48.collect()
 const learning=study48.union(sent,cloud.learning,mode==='join'&&!st.linkGroup)
 const next={...cloud,name:cloud.name||name||"Ученик",point,attempts,activity,cards,times,done,phonetics,cursor,grammar,learning}
 if(JSON.stringify(next)!==JSON.stringify(cloud)){
 const iv=rand(12),sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(next)))
 const buf=new Uint8Array(12+sealed.byteLength);buf.set(iv);buf.set(new Uint8Array(sealed),12)
 headers['X-Revision']=r.headers.get('X-Revision')||'new'
 const write=await req({method:'PUT',body:buf})
 if(write.status===409){status('Есть новая версия. Повторяем обмен…');setTimeout(()=>sync(code,mode,name),1500);return}
 if(write.status===413){status('Хранилище не приняло журнал из-за размера. Прогресс остался здесь. Сделай резервную копию.');return}
 if(!write.ok||!write.headers.get('X-Revision'))throw Error()
 }
 if(window.fieldChanging||mode==='auto'&&code!==st.linkCode)return
 st.accountLabel=next.name
 st.linkCode=code
 const actual={}
 for(const s of db.sessions){const k=s.date+'|'+s.track+'|'+(s.block||'');actual[k]=(actual[k]||0)+s.ms}
 const applied={}
 for(const [k,v] of Object.entries(times)){
 const [date,track,block]=k.split('|')
 const missing=Math.max(0,(cloud.times?.[k]||0)-(baseline[k]||0))
 if(missing&&L.tracks[+track])L.session(+track,missing,'Другое устройство',+date,block)
 applied[k]=v
 }
 const joining=mode==='join'&&!st.linkGroup
 st.linkGroup=id;store('linkTimes',applied)
 const changed=study48.apply(sent,learning)
 const saved=read(phKey,{}),prev=read(cursorKey,null)
 const merged=mergePhonetics(phonetics,saved),latest=recentCursor(cursor,prev)
 if(JSON.stringify(merged)!==JSON.stringify(saved)||JSON.stringify(prev)!==JSON.stringify(latest)){
  store(phKey,merged)
  if(latest)store(cursorKey,latest)
  window.dispatchEvent(new Event('phonetic-merged'))
 }
 db.done={...done,...db.done}
 const combined=combineGrammar(grammar)
 db.grammarAt=db.grammarAt||{}
 for(const [k,g] of Object.entries(combined)){
  db.grammar[k]=g.mark;db.grammarAt[k]=g.at
 }
 L.save()
 store('fullAttempts',merge(attempts,read('fullAttempts',[])))
 const local=fieldReview.get()
 if(JSON.stringify(local.activity)===JSON.stringify(review.activity))store('field-review-v1',{...local,cards:{...local.cards,...cards},activity})
 if(point&&(joining||point.at>=(read('linkPoint',null)?.at||0))){
 store('fullCoursePoint',{lesson:point.lesson,block:point.block});store('linkPoint',point)
 if(before?.lesson!==point.lesson||before?.block!==point.block){
 if(document.querySelector('.dash,.statusline'))window.schoolGo(0)
 else if(document.querySelector('#school .map-grid'))window.schoolGo(1)
 }
 }
 const detail=position48()
 last='Синхронизировано в '+new Date().toLocaleTimeString('ru-RU')+(detail?' · '+detail:'')
 const resume=document.getElementById('resume48')
 if(resume)resume.textContent=detail?'Продолжить · '+detail:'К занятиям'
 if(point&&document.querySelector('#school .reader-nav')&&(point.lesson!==before?.lesson||point.block!==before?.block||changed.some(k=>k.endsWith('-'+point.lesson+'-'+point.block)))){
  if(JSON.stringify(read('fullCoursePoint',null))===JSON.stringify({lesson:point.lesson,block:point.block})){
   const box=document.querySelector('#school .reader-nav')
   let b=box.querySelector('.resume48')
   if(!b){b=document.createElement('button');b.className='resume48';box.append(b)}
   b.textContent='Обновлено · '+position48()
   b.onclick=resume48
  }
 }
 if(mode!=='auto'&&document.querySelector('#pair'))mountPair(document.querySelector('#pair'))
 if(mode==='create'&&!window.bindingPassword)document.getElementById('show-code')?.click()
 status(last)
 }catch(e){status(msg)}finally{running=false;if(again){again=false;setTimeout(()=>sync(),300)}}
}
function position48(){
 const p=read('fullCoursePoint',null)
 if(!p)return ''
 const {lesson,block}=p,section=['Коротко','Зачем','Основа и слова','Теория','На слух','Практика','Письмо и речь','Итог'][block]
 const part=read('field-path47-'+lesson+'-'+block,null)
 const quiz=read('field-quiz46-'+lesson+'-'+block,null)
 let where=''
 if(quiz&&block>=4)where=' · задание '+(quiz.at+1)
 else if(part&&block===3)where=' · шаг '+(part.at+1)
 return 'урок '+lesson+' · '+section+where
}
function resume48(){
 const p=read('fullCoursePoint',null)
 if(!p)return window.schoolGo(0)
 const url=new URL(location.href)
 for(const key of ['account','phonetics','base','level'])url.searchParams.delete(key)
 url.searchParams.set('lesson',p.lesson);url.searchParams.set('block',p.block)
 location.replace(url.href)
}
window.mountPair=el=>{
 const linked=!!st.linkCode
 el.innerHTML='<p>Один аккаунт для телефона и компьютера. У каждого ученика свой код. Передаются урок, шаг разбора, глава, номер задания, результаты попыток, карточки, грамматика, фонетика и время занятий. Тексты ответов, записи голоса и заметки остаются на устройстве. Гостевой профиль Арены и одиночное прохождение не переносятся этим кодом.</p><p>Данные шифруются на устройстве. Код даёт доступ к прогрессу. Не отправляй его другим людям.</p>'+(linked?'<button id="now">Обновить сейчас</button><button id="show-code">Показать код для второго устройства</button><input id="code" readonly hidden><button id="disconnect">Выйти из аккаунта</button>':'<label>Твоё имя или псевдоним<input id="account-name" maxlength="32" placeholder="Например, Женя" autocomplete="off"></label><button id="make" class="go">Создать мой аккаунт</button><label>Уже есть аккаунт? Введи свой секретный код<input id="code" autocomplete="off" spellcheck="false" placeholder="32 знака"></label><button id="join">Войти по коду</button>')+'<p role="status" id="pair-status"></p>'
 if(!linked){
  const hint=document.createElement('p')
  hint.className='pair-tip'
  hint.textContent='Уже занимаешься на телефоне? Открой там Аккаунт → Показать код для второго устройства. Введи его здесь, а затем добавь логин и пароль.'
  const input=el.querySelector('#code').parentNode
  el.prepend(hint,input,el.querySelector('#join'))
  el.querySelector('#join').className='go'
  el.querySelector('#make').className=''
 }
 const heading=document.createElement('h2')
 heading.textContent=linked?(st.accountLabel||'Ученик'):'Вход по коду'
 el.prepend(heading)
 if(!linked){
  const legacy=document.createElement('details')
  legacy.innerHTML='<summary>У меня есть код · войти по коду</summary>'
  const old=el.querySelector('#make')
  const more=document.createElement('details')
  more.innerHTML='<summary>Получить только код без пароля</summary>'
  more.append(el.querySelector('#account-name').parentNode,old)
  legacy.append(...Array.from(el.children).filter(x=>x.id!=='pair-status'),more)
  el.append(legacy)
 }
 const start=document.createElement('button')
 if(linked)start.id='resume48'
 start.textContent=linked&&position48()?'Продолжить · '+position48():linked?'К занятиям':'Заниматься без аккаунта'
 start.onclick=linked?resume48:()=>{const u=new URL(location.href);u.searchParams.delete('account');location.replace(u.href)}
 el.append(start)
 if(!linked&&st.linkGroup){
  el.querySelector('#make').hidden=true
  el.querySelector('#account-name').parentNode.hidden=true
 }
 const input=el.querySelector('#code')
 const bind=(id,fn)=>el.querySelector('#'+id).onclick=fn
 if(linked){
 input.style.setProperty('display','none','important')
 bind('show-code',()=>{input.hidden=false;input.style.removeProperty('display');input.value=st.linkCode;input.select()})
 bind('now',()=>{status('Обновляем…');sync()})
 bind('disconnect',async()=>{
  if(running)return status('Дождись обновления и нажми «Выйти» ещё раз.')
  try{await sync();await fieldAccounts.leave()}catch{status('Не получилось сохранить местные данные. Ты остаёшься в аккаунте.')}
 })
 status(last||'Подключено. Проверяем прогресс…')
 start.className='go'
 el.querySelector('#now').before(start)
 }else{
 bind('make',()=>{status('Создаём код…');sync(hex(rand(16)),'create',el.querySelector('#account-name').value.trim())})
 bind('join',async()=>{
  const code=input.value.trim().toLowerCase()
  if(!/^[a-f0-9]{32}$/.test(code))return status('Нужны все 32 знака кода.')
  status('Подключаем…')
  try{if(!await fieldAccounts.restore(code))await sync(code,'join')}catch{status(msg)}
 })
 }
 fieldAccounts.mount(el,{sync,status,linked})
 if(linked&&!running)sync()
 const profile=document.querySelector('#account-open')
 if(profile)profile.textContent=linked?'Профиль':'Войти'
}
let departingCode
addEventListener('pagehide',()=>{departingCode=st.linkCode})
addEventListener('pageshow',e=>{
 if(e.persisted&&departingCode!==st.linkCode){window.fieldChanging=true;location.reload()}
})
addEventListener('storage',e=>{
 if(e.key==='linkCode'&&e.newValue!==e.oldValue){
  window.fieldChanging=true
  location.reload()
 }
})
addEventListener('message',e=>{
 if(!e.source||e.source!==document.querySelector('#school iframe')?.contentWindow||!Number.isInteger(e.data?.block))return
 document.querySelector('.reader-nav .resume48')?.remove()
 store('linkPoint',{lesson:e.data.lesson,block:e.data.block,at:Date.now()})
 schedule48()
})
function schedule48(){
 if(!st.linkCode||window.fieldChanging)return
 clearTimeout(timer);timer=setTimeout(()=>sync(),400)
}
addEventListener('storage',e=>{
 if(e.storageArea!==st||!study48.valid(e.key))return
 const frame=document.querySelector('#school iframe')
 if(frame&&e.key.startsWith('field-quiz46-')){
  const [, ,lesson,block]=e.key.split('-')
  store('linkPoint',{lesson:+lesson,block:+block,at:Date.now()})
 }
 schedule48()
})
addEventListener('course-review-change',schedule48)
document.addEventListener('visibilitychange',()=>sync())
addEventListener('online',()=>sync())
for(const event of ['phonetic-progress','grammar-progress'])addEventListener(event,()=>{clearTimeout(timer);timer=setTimeout(()=>sync(),600)})
setInterval(()=>{if(!document.hidden)sync()},45000)
addEventListener('load',()=>sync())
})()
