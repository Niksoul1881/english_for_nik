(()=>{
const st=localStorage,enc=new TextEncoder(),hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('')
const rand=n=>crypto.getRandomValues(new Uint8Array(n))
const read=(k,d)=>JSON.parse(st.getItem(k)||'null')??d
const store=(k,v)=>st.setItem(k,JSON.stringify(v))
const status=t=>{const e=document.getElementById('pair-status');if(e)e.textContent=t}
const merge=(a,b)=>Array.from(new Map([...a,...b].map(x=>[JSON.stringify(x),x])).values()).sort((a,b)=>a.at-b.at)
let running=false,last='',timer
const msg='Сейчас нет связи с хранилищем. Данные остались на устройстве.'
async function sync(code=st.linkCode,mode='auto',name=''){
 if(!code||running)return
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
 if(mode==='auto'&&code!==st.linkCode)return
 if(mode==='join'&&st.linkGroup&&st.linkGroup!==id){status('Здесь уже есть другой аккаунт. Открой ссылку в отдельном профиле браузера, чтобы сохранить прогресс каждого.');return}
 if(mode==='create'&&st.linkGroup){status('Здесь уже есть данные аккаунта. Подключись по прежнему коду или используй отдельный профиль браузера.');return}
 if(mode==='join'&&!st.linkGroup&&(read('fullAttempts',[]).length||read('fullCoursePoint',null)||fieldReview.get().activity.length||schoolLedger.db.sessions.length)&&!confirm('Добавить местный прогресс в аккаунт? Если это чужие занятия, отмени вход и открой другой профиль браузера.'))return
 const L=schoolLedger,db=L.db
 L.flush()
 const before=read('fullCoursePoint',null)
 const here=read('linkPoint',null)
 const remote=cloud.point
 const point=here&&here.at>(remote?.at||0)?here:remote||(before?{...before,at:1}:null)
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
 const next={name:cloud.name||name||"Ученик",point,attempts,activity,cards,times,done}
 if(JSON.stringify(next)!==JSON.stringify(cloud)){
 const iv=rand(12),sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(next)))
 const buf=new Uint8Array(12+sealed.byteLength);buf.set(iv);buf.set(new Uint8Array(sealed),12)
 headers['X-Revision']=r.headers.get('X-Revision')||'new'
 const write=await req({method:'PUT',body:buf})
 if(write.status===409){status('Есть новая версия. Повторяем обмен…');setTimeout(()=>sync(code,mode,name),1500);return}
 if(!write.ok||!write.headers.get('X-Revision'))throw Error()
 }
 if(mode==='auto'&&code!==st.linkCode)return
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
 st.linkGroup=id;store('linkTimes',applied)
 db.done={...done,...db.done};L.save()
 store('fullAttempts',merge(attempts,read('fullAttempts',[])))
 const local=fieldReview.get()
 if(JSON.stringify(local.activity)===JSON.stringify(review.activity))store('field-review-v1',{...local,cards:{...local.cards,...cards},activity})
 if(point&&point.at>=(read('linkPoint',null)?.at||0)){
 store('fullCoursePoint',{lesson:point.lesson,block:point.block});store('linkPoint',point)
 if(before?.lesson!==point.lesson||before?.block!==point.block){
 if(document.querySelector('.dash,.statusline'))window.schoolGo(0)
 }
 }
 last='Обновлено в '+new Date().toLocaleTimeString('ru-RU')+(point?' · урок '+point.lesson:'')
 if(mode!=='auto'&&document.querySelector('#pair'))mountPair(document.querySelector('#pair'))
 if(mode==='create')document.getElementById('show-code')?.click()
 status(last)
 }catch(e){status(msg)}finally{running=false}
}
window.mountPair=el=>{
 const linked=!!st.linkCode
 el.innerHTML='<p>Один аккаунт для телефона и компьютера. У каждого ученика свой код. Передаются место в курсе, результаты попыток, расписание карточек и время занятий. Тексты, записи голоса и заметки остаются здесь.</p><p>Данные шифруются на устройстве. Код даёт доступ к прогрессу. Не отправляй его другим людям.</p>'+(linked?'<button id="now">Обновить сейчас</button><button id="show-code">Показать код для второго устройства</button><input id="code" readonly hidden><button id="disconnect">Отключить на этом устройстве</button>':'<label>Твоё имя или псевдоним<input id="account-name" maxlength="32" placeholder="Например, Женя" autocomplete="off"></label><button id="make" class="go">Создать мой аккаунт</button><label>Уже есть аккаунт? Введи свой секретный код<input id="code" autocomplete="off" spellcheck="false" placeholder="32 знака"></label><button id="join">Войти по коду</button>')+'<p role="status" id="pair-status"></p>'
 const heading=document.createElement('h2')
 heading.textContent=linked?(st.accountLabel||'Ученик'):'Вход или регистрация'
 el.prepend(heading)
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
 bind('disconnect',()=>{if(!confirm('Сохрани код, чтобы подключиться снова. Локальные данные останутся. Отключить?'))return;delete st.linkCode;mountPair(el)})
 status(last||'Подключено')
 }else{
 bind('make',()=>{status('Создаём код…');sync(hex(rand(16)),'create',el.querySelector('#account-name').value.trim())})
 bind('join',()=>{status('Подключаем…');sync(input.value.trim().toLowerCase(),'join')})
 }
}
addEventListener('message',e=>{
 if(!e.source||e.source!==document.querySelector('#school iframe')?.contentWindow||!Number.isInteger(e.data?.block))return
 if(!e.data.oral&&!e.data.attempt)store('linkPoint',{lesson:e.data.lesson,block:e.data.block,at:Date.now()})
 clearTimeout(timer);timer=setTimeout(()=>sync(),1000)
})
document.addEventListener('visibilitychange',()=>sync())
addEventListener('online',()=>sync())
setInterval(()=>{if(!document.hidden)sync()},45000)
addEventListener('load',()=>sync())
})()
