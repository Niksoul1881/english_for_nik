const schoolLedger=(()=>{
const K='field-school-v2', tracks=['Звуки и чтение','Слух','Речь','Слова','Грамматика','Чтение','Письмо','Проверки и разбор ошибок'],plan=[30,90,80,50,40,35,25,25]
function warn(e){let el=document.getElementById('storage-alert');if(!el){el=document.createElement('div');el.id='storage-alert';el.role='alert';document.body.prepend(el)}el.textContent='Не удалось сохранить данные. Сделай резервную копию. '+e.message}
const original=Storage.prototype.setItem
Storage.prototype.setItem=function(k,v){try{return original.call(this,k,v)}catch(e){warn(e);throw e}}
const read=(key,d)=>JSON.parse(localStorage.getItem(key)||'null')??d
const day=(t=Date.now())=>{const d=new Date(t);d.setHours(0,0,0,0);return +d}
const add=(t,n)=>{let d=new Date(t);d.setDate(d.getDate()+n);return +d}
const week=t=>add(day(t),-((new Date(t).getDay()+6)%7))
const fresh=()=>({version:2,created:Date.now(),settings:{country:'',accent:'UK',minutes:120},sessions:[],stage:0,tests:[],tasks:{},meetings:[],videos:[],grammar:{},done:{},diagnostic:{},reminders:[],next:'Как попросить повторить?',backup:0})
let db=fresh(),blocked=false
try{let stored=read(K,null);if(stored){if(stored.version!==2||!Array.isArray(stored.sessions))throw Error('Повреждён журнал');db=stored}}catch(e){blocked=true;warn(e)}
function save(){if(blocked)throw Error('Журнал защищён от перезаписи');localStorage.setItem(K,JSON.stringify(db))}
function session(track,ms,source,at=Date.now(),block=''){
 if(!Number.isFinite(ms)||ms<=0||!tracks[track])return
 const date=day(at),id=[date,track,source,block].join(':')
 let s=db.sessions.find(x=>x.id===id)
 if(!s){s={id,date,week:week(date),track,source,block,ms:0};db.sessions.push(s)}
 s.ms+=ms
}
if(!blocked&&!localStorage.getItem(K)){
 const old=read('field-study-time-v1',{})
 for(const [k,v] of Object.entries(old))if(Number.isFinite(+k))session(5,v,'Прежние часы без трека',+k)
 db.sessions.forEach(x=>x.track=-1)
 save()
}
let mode=null,started=0,last=0,restoring=false
function flush(now=Date.now()){
 if(!mode||!started||restoring||window.fieldChanging)return
 const end=Math.min(now,last+180000)
 let cursor=started
 while(cursor<end){
 const stop=Math.min(end,add(day(cursor),1))
 const b=db.active
 session(mode.track,stop-cursor,mode.source,cursor,b?.date===day(cursor)?b.id:'')
 cursor=stop
 }
 if(end>started)save()
 started=now>=last+180000?0:now
}
function touch(){if(!mode||document.hidden)return;let now=Date.now();if(now>last+180000)flush(now);last=now;if(!started)started=now}
function scope(track,source){flush();mode=tracks[track]?{track,source}:null;started=0;touch()}
function bind(doc){for(const k of ['pointerdown','keydown','input','touchstart','scroll','play'])doc.addEventListener(k,touch,{passive:true,capture:true})}
bind(document)
document.addEventListener('visibilitychange',()=>{flush();started=0;if(!document.hidden)touch()})
window.addEventListener('pagehide',()=>{flush();started=0})
window.addEventListener('pageshow',touch)
setInterval(()=>flush(),5000)
function sum(from=0,to=Infinity,track=null,block=null){return db.sessions.reduce((n,s)=>n+(s.date>=from&&s.date<to&&(track===null||s.track===track)&&(block===null||s.block===block)?s.ms:0),0)}
const format=ms=>{let m=Math.floor(ms/60000);return Math.floor(m/60)+' ч '+m%60+' мин'}
function forecast(){
 let now=Date.now(),from=add(day(now),-27),days=Math.max(1,Math.min(28,Math.round((day(now)-day(db.created))/86400000)+1))
 let pace=sum(from,now)/3600000/days
 return [['A2',190],['B1',375],['B2',550]].map(([label,h])=>[label,sum()>=h*36e5?'часы набраны':pace>=.01?new Date(add(now,Math.ceil((h-sum()/36e5)/pace))).toLocaleDateString('ru-RU'):'мало данных'])
}
function records(write){return new Promise((ok,no)=>{
 const req=indexedDB.open(localStorage.voiceLibrary||'field-voice-archive',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('records',{keyPath:'id'})
 req.onerror=()=>no(req.error)
 req.onsuccess=()=>{const conn=req.result,tx=conn.transaction('records',write?'readwrite':'readonly'),store=tx.objectStore('records')
 let result
 tx.oncomplete=()=>{conn.close();ok(result)}
 tx.onabort=()=>{conn.close();no(tx.error||Error('Не удалось восстановить записи'))}
 try{if(write){store.clear();for(const r of write)store.add(r)}else store.getAll().onsuccess=e=>result=e.target.result}catch(e){tx.abort();no(e)}
 }
})}
const encode=blob=>new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(reader.error);reader.readAsDataURL(blob)})
const owned=k=>/^(field[-:]|fullAttempts$|fullCoursePoint$|answer:|l\d+(-e\d+issue|SELECT|TEXTAREA)$)/.test(k)
function snapshot(){return Object.fromEntries(Object.keys(localStorage).filter(owned).map(k=>[k,localStorage.getItem(k)]))}
async function backup(){
 flush()
 const store=snapshot(),voices=[]
 for(const r of await records())voices.push({...r,blob:await encode(r.blob)})
 return JSON.stringify({format:'field-backup-2',created:Date.now(),store,voices})
}
async function restore(text){
 const b=JSON.parse(text)
 if(b.format!=='field-backup-2'||!Array.isArray(b.voices)||!b.store?.[K])throw Error('Выбери полную копию курса')
 const next=JSON.parse(b.store[K])
 if(next.version!==2||!Array.isArray(next.sessions)||!next.settings||!Array.isArray(next.tests)||!next.tasks||!Number.isInteger(next.stage)||next.stage<0||next.stage>3)throw Error('Неверные данные журнала')
 for(let [k,v] of Object.entries(b.store))if(!owned(k)||typeof v!=='string')throw Error('Посторонние данные')
 const voices=b.voices.map(r=>{
 if(!r.id||!/^data:(audio|video|application)\/[\w.+-]+[^,]*;base64,/i.test(r.blob))throw Error('Повреждена запись')
 const [prefix,data]=r.blob.split(',')
 return {...r,blob:new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:prefix.slice(5,-7)})}
 })
 flush();restoring=true
 const before=snapshot()
 function replace(values){for(const k of Object.keys(snapshot()))localStorage.removeItem(k);for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)}
 try{replace(b.store);await records(voices);location.reload()}catch(e){replace(before);restoring=false;throw e}
}
return {db,save,read,day,add,week,session,scope,touch,flush,bind,sum,tracks,plan,forecast,format,backup,restore,records,warn}
})()
