(()=>{
const st=localStorage,enc=new TextEncoder(),hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('')
const rand=n=>crypto.getRandomValues(new Uint8Array(n))
const read=(k,d)=>JSON.parse(st.getItem(k)||'null')??d
const store=(k,v)=>st.setItem(k,JSON.stringify(v))
const status=t=>{const e=document.getElementById('pair-status');if(e)e.textContent=t}
const merge=(a,b)=>Array.from(new Map([...a,...b].map(x=>[JSON.stringify(x),x])).values()).sort((a,b)=>a.at-b.at)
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
 const req=opts=>fetch(location.origin==='https://niksoul1881.github.io'?'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/api/progress':'/api/progress',{headers,cache:'no-store',signal:AbortSignal.timeout(12000),...opts})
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
 const next={name:cloud.name||name||"Ученик",point,attempts,activity,cards,times,done,phonetics,cursor,grammar}
 if(JSON.stringify(next)!==JSON.stringify(cloud)){
 const iv=rand(12),sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(next)))
 const buf=new Uint8Array(12+sealed.byteLength);buf.set(iv);buf.set(new Uint8Array(sealed),12)
 headers['X-Revision']=r.headers.get('X-Revision')||'new'
 const write=await req({method:'PUT',body:buf})
 if(write.status===409){status('Есть новая версия. Повторяем обмен…');setTimeout(()=>sync(code,mode,name),1500);return}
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
 }
 }
 last='Обновлено в '+new Date().toLocaleTimeString('ru-RU')+(point?' · урок '+point.lesson:'')
 if(mode!=='auto'&&document.querySelector('#pair'))mountPair(document.querySelector('#pair'))
 if(mode==='create'&&!window.bindingPassword)document.getElementById('show-code')?.click()
 status(last)
 }catch(e){status(msg)}finally{running=false;if(again){again=false;setTimeout(()=>sync(),300)}}
}
window.mountPair=el=>{
 const linked=!!st.linkCode
 el.innerHTML='<p>Один аккаунт для телефона и компьютера. У каждого ученика свой код. Передаются место в курсе, результаты попыток, расписание карточек, отметки по грамматике, звуки, место в фонетике и время занятий. Тексты ответов, записи голоса и заметки остаются на устройстве. Гостевой профиль Арены и одиночное прохождение не переносятся этим кодом.</p><p>Данные шифруются на устройстве. Код даёт доступ к прогрессу. Не отправляй его другим людям.</p>'+(linked?'<button id="now">Обновить сейчас</button><button id="show-code">Показать код для второго устройства</button><input id="code" readonly hidden><button id="disconnect">Выйти из аккаунта</button>':'<label>Твоё имя или псевдоним<input id="account-name" maxlength="32" placeholder="Например, Женя" autocomplete="off"></label><button id="make" class="go">Создать мой аккаунт</button><label>Уже есть аккаунт? Введи свой секретный код<input id="code" autocomplete="off" spellcheck="false" placeholder="32 знака"></label><button id="join">Войти по коду</button>')+'<p role="status" id="pair-status"></p>'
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
 start.textContent=linked?'К занятиям':'Заниматься без аккаунта'
 start.onclick=()=>{const u=new URL(location.href);u.searchParams.delete('account');location.replace(u.href)}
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
 status(last||'Подключено')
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
 if(!e.data.oral&&!e.data.attempt)store('linkPoint',{lesson:e.data.lesson,block:e.data.block,at:Date.now()})
 clearTimeout(timer);timer=setTimeout(()=>sync(),1000)
})
document.addEventListener('visibilitychange',()=>sync())
addEventListener('online',()=>sync())
for(const event of ['phonetic-progress','grammar-progress'])addEventListener(event,()=>{clearTimeout(timer);timer=setTimeout(()=>sync(),600)})
setInterval(()=>{if(!document.hidden)sync()},45000)
addEventListener('load',()=>sync())
})()
