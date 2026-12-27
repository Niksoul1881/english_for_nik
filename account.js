// A username locates an immutable, password-wrapped copy of the existing course key.
// Only this browser handles the password. Old codes remain valid on either host.
window.fieldAccounts=(()=>{
 const st=localStorage,enc=new TextEncoder(),dec=new TextDecoder()
 const hex=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('')
 const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
 const random=n=>crypto.getRandomValues(new Uint8Array(n))
 const group=code=>hash('field-progress:'+code)
 const service=location.origin==='https://niksoul1881.github.io'?'https://polevoy-angliyskiy.vocalcress1.chatgpt.site':''
 const account=(id,body)=>fetch(service+'/api/account',{
  method:body?'PUT':'GET',body,signal:AbortSignal.timeout(30000),cache:'no-store',
  headers:{'X-Field-Id':id,...(body?{'X-Revision':'new'}:{})}
 })
 async function wrapKey(password,salt){
  const k=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function wrap(id,password,code){
  const salt=random(16),iv=random(12),key=await wrapKey(password,salt)
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},key,enc.encode(code))
  const output=new Uint8Array(76)
  output.set(salt);output.set(iv,16);output.set(new Uint8Array(data),28)
  return output
 }
 async function unwrap(id,password,buf){
  const data=new Uint8Array(buf)
  if(data.length!==76)return null
  const key=await wrapKey(password,data.slice(0,16))
  try{
   const code=dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28),additionalData:enc.encode(id)},key,data.slice(28)))
   return /^[a-f0-9]{32}$/.test(code)?code:null
  }catch{return null}
 }

 // On a shared computer, retain drafts locally in an encrypted snapshot, separate from the cloud.
 // Each profile keeps its own voice database. No recording is uploaded or copied into the journal.
 const personal=k=>/^(field[-:]|answer:|l\d+(-e\d+issue|SELECT|TEXTAREA)$|fullAttempts$|fullCoursePoint$|linkPoint$|linkTimes$|voiceLibrary$|arena(?:Device|Kit|Buzz|Place|Solo1\.|Quest1\.))/.test(k)
 const snapshot=()=>Object.fromEntries(Object.keys(st).filter(personal).map(k=>[k,st.getItem(k)]))
 function replace(data){
  for(const k of Object.keys(st).filter(personal))st.removeItem(k)
  for(const [k,v] of Object.entries(data))if(personal(k)&&typeof v==='string')st.setItem(k,v)
 }
 function cache(id,value){
  return new Promise((ok,no)=>{
   const open=indexedDB.open('english-local-profiles',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('sessions')
   open.onerror=()=>no(open.error)
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('sessions',value?'readwrite':'readonly')
    const s=tx.objectStore('sessions'),op=value?s.put(value,id):s.get(id)
    tx.oncomplete=()=>{db.close();ok(op.result)}
    tx.onabort=()=>{db.close();no(tx.error)}
   }
  })
 }
 const draftKey=async code=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('local-drafts:'+code)),'AES-GCM',false,['encrypt','decrypt'])
 const freshLibrary=()=>'field-voice-'+hex(random(16))
 function reloadAccount(){
  const url=new URL(location.href)
  url.searchParams.delete('phonetics');url.searchParams.set('account','1')
  location.replace(url.href)
 }
 async function leave(){
  if(!st.linkCode||!st.linkGroup)return
  if(!confirm(st.accountLogin?'Выйти из аккаунта на этом устройстве? Для возврата понадобятся логин и пароль.':'Сохрани свой код перед выходом. Без него не получится вернуться к занятиям. Выйти?'))return
  schoolLedger.flush()
  const code=st.linkCode,iv=random(12),data=snapshot()
  data.voiceLibrary=st.voiceLibrary||'field-voice-archive'
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await draftKey(code),enc.encode(JSON.stringify(data)))
  await cache(st.linkGroup,{iv,cipher})
  if(st.linkCode!==code)return
  window.fieldChanging=true
  replace({voiceLibrary:freshLibrary()})
  for(const k of ['linkCode','linkGroup','accountLabel','accountLogin'])st.removeItem(k)
  reloadAccount()
 }
 async function restore(code,login){
  if(st.linkGroup)return false
  const id=await group(code)
  const saved=await cache(id)
  if(!saved)return false
  const data=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:saved.iv},await draftKey(code),saved.cipher)))
  const before=snapshot()
  if(st.fullCoursePoint||st.fullAttempts||st['field-phonetics-v1']||schoolLedger.db.sessions.length||Object.keys(before).some(k=>k.startsWith('field-note-')||k.startsWith('arenaQuest1.'))){
   if(!confirm('На устройстве есть занятия без входа. Заменить их сохранённым профилем? Если они нужны, нажми «Отмена» и сначала сохрани резервную копию.'))return true
  }
  window.fieldChanging=true
  try{
   replace(data)
   if(login)st.accountLogin=login
   st.linkGroup=id;st.linkCode=code
   reloadAccount()
  }catch(err){
   replace(before)
   for(const k of ['accountLogin','linkCode','linkGroup'])st.removeItem(k)
   window.fieldChanging=false
   throw err
  }
  return true
 }
 const bad='Проверь логин и пароль. Если у тебя был только код, войди по коду и добавь логин.'
 const busy='Не удалось связаться с хранилищем. Проверь интернет и повтори вход.'
 const taken='Этот логин занят. Войди с паролем или выбери другой логин.'
 function mount(el,{sync,status,linked}){
  const box=document.createElement('div')
  box.className='signin'
  const credentials='<label>Логин<input name="username" id="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="32" required placeholder="Например, alex_81"></label>'+
   '<label>Пароль<input name="password" id="password" type="password" maxlength="128" required autocomplete="current-password"></label>'
  const label=linked?'Добавить логин и пароль':'Регистрация'
  box.innerHTML=(linked?'':'<div class="auth-switch"><button type="button" id="enter">Войти</button><button type="button" id="register">Регистрация</button></div>')+
   '<form id="auth-form">'+credentials+'<div class="reg-only"><label>Повтори пароль<input id="repeat" type="password" maxlength="128" autocomplete="new-password"></label><p>Логин от 3 до 32 знаков. Подойдут буквы, цифры, точка, дефис и нижнее подчёркивание. Пароль от 12 символов. Сохрани его и резервный код.</p></div><button id="submit-account" type="submit" class="go"></button></form>'
  const q=s=>box.querySelector(s)
  let registration=linked
  function select(create){
   registration=create
   q('.reg-only').hidden=!create
   q('#repeat').required=create
   q('#repeat').disabled=!create
   q('#password').autocomplete=create?'new-password':'current-password'
   q('#submit-account').textContent=create?(linked?'Добавить вход по паролю':'Создать аккаунт'):'Войти в курс'
   if(!linked){
    q('#enter').setAttribute('aria-pressed',String(!create))
    q('#register').setAttribute('aria-pressed',String(create))
   }
  }
  select(linked)
  if(!linked){
   q('#enter').onclick=()=>select(false)
   q('#register').onclick=()=>select(true)
   const tip=document.createElement('p')
   tip.textContent='В Telegram и на компьютере войди с одним логином и паролем курса. Telegram сам по себе не подключает прогресс. Для входа по коду раскрой раздел ниже.'
   box.prepend(tip)
   el.prepend(box)
  }else if(!st.accountLogin){
   const details=document.createElement('details')
   details.innerHTML='<summary>'+label+'</summary><p>Код и весь твой прогресс сохранятся. На другом устройстве сможешь войти с паролем.</p>'
   details.append(box)
   details.open=true
   el.prepend(details)
  }else{
   const info=document.createElement('h3')
   info.textContent='Твой логин · '+st.accountLogin
   el.prepend(info)
  }
  const note=el.querySelector('#pair-status')
  if(box.isConnected)box.after(note)
  else el.prepend(note)
  q('form').onsubmit=async ev=>{
   ev.preventDefault()
   const login=q('#username').value.trim().normalize('NFC').toLowerCase()
   const password=q('#password').value,create=registration
   if(!/^[a-zа-яё0-9._-]{3,32}$/u.test(login))return status('Проверь логин. Используй 3–32 буквы или цифры без пробелов. Можно добавить . _ -')
   if(create&&(password.length<12||!password.trim()))return status('Придумай пароль длиной от 12 символов.')
   if(create&&password!==q('#repeat').value)return status('Пароли не совпадают. Введи их ещё раз.')
   if(window.fieldChanging)return
   const locked=Array.from(el.querySelectorAll('button:not(:disabled)'))
   locked.forEach(b=>b.disabled=true)
   const original=st.linkCode
   status(create?'Создаём вход…':'Проверяем данные…')
   try{
    const id=await hash('field-account-v1:'+login)
    const result=await account(id)
    if(result.status!==404&&!result.ok)throw Error()
    if(original!==st.linkCode||!box.isConnected)return
    if(create){
     if(result.ok)return status(taken)
     if(!original){
      if(st.linkGroup)return status('Войди по прежнему коду, чтобы добавить логин к своим занятиям.')
      const code=hex(random(16))
      window.bindingPassword=true
      try{await sync(code,'create',login)}finally{window.bindingPassword=false}
      if(st.linkCode!==code)return
     }
     const code=st.linkCode
     const saved=await account(id,await wrap(id,password,code))
     if(!saved.ok)return status((saved.status===409?taken:busy)+' Сохрани код. Логин ещё не привязан.')
     if(st.linkCode!==code)return
     st.accountLogin=login
     if(!el.isConnected||!el.querySelector('#pair-status'))return
     window.mountPair(el)
     status('Логин привязан. Теперь на другом устройстве выбери «Войти».')
    }else{
     if(!result.ok)return status(bad)
     const code=await unwrap(id,password,await result.arrayBuffer())
     if(!code)return status(bad)
     if(original!==st.linkCode||!box.isConnected)return
     if(await restore(code,login))return
     await sync(code,'join')
     if(st.linkCode!==code)return
     st.accountLogin=login
     window.mountPair(el)
    }
   }catch{status(busy)}
   finally{locked.forEach(b=>b.disabled=false);q('#password').value='';q('#repeat').value=''}
  }
 }
 return {mount,leave,restore}
})()
