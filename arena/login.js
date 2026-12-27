import {exchange} from '../duel/ui/combat.mjs?v=42'
import('../duel/ui/keep.mjs?v=42').catch(()=>import('../duel/ui/film.mjs?v=42')).catch(()=>{})
const $=s=>document.querySelector(s), panel=$('#panel'),under=$('#under'),arena=$('.arena')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(action,text,style='')=>'<button class="'+style+'" data-act="'+action+'">'+esc(text)+'</button>'
const title=(label,t)=>'<small>'+esc(label)+'</small><h2>'+esc(t)+'</h2>'
const emblems=['M10 9H4v4h6v9h4v-9h6V9h-6V4h-4Z','M3 16l9-10 9 10v4l-9-9-9 9Z','M4 8l5 4 3-7 3 7 5-4-2 10H6Z','M12 4L5 13l7 8 7-8Z','M4 6l16 11v5L4 11Z','M5 8h4V5h6v3h4v9H5Z']
function shield(i=0){
 return '<svg class="shield" viewBox="0 0 24 28" aria-hidden="true"><path fill="'+['#205861','#954531','#545584','#536329','#772945','#395680'][i]+'" stroke="#daaf70" d="M1 2h22v10Q23 22 12 27 1 22 1 12Z"/><path fill="#ffe2a0" d="'+emblems[i]+'"/></svg>'
}
const endpoint=location.origin==='https://niksoul1881.github.io'?'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/api/arena':'/api/arena'
const linked=localStorage.linkCode
const levels=[0,5,10,15,20,30,40,50,70]
const gear=['Оруженосец','Кольчуга','Отделка шлема','Щит с латунной кромкой','Гравировка кирасы','Меч с навершиями','Плюмаж','Солнечный щит','Цепь мастера']
const solved=new Set()
try{
 for(const a of JSON.parse(localStorage.fullAttempts||'[]'))if((a.correct===true||a.correct===null)&&/^l\d{2}-e\d{2}$/.test(a.id))solved.add(a.id)
}catch{}
const completed=Array.from({length:70},(_,n)=>n+1).filter(n=>Array.from({length:24},(_,j)=>'l'+String(n).padStart(2,'0')+'-e'+String(j+1).padStart(2,'0')).every(id=>solved.has(id))).length
const unlocked=levels.filter(v=>v<=completed).length-1
let equipped=Math.max(0,Math.min(unlocked,Number(localStorage.arenaKit??unlocked)||0))
function suit(own=equipped,enemy=0,marks=homeData?.marks||0,other=0){
 arena.dispatchEvent(new CustomEvent('kit',{detail:[own,enemy]}))
 arena.dispatchEvent(new CustomEvent('honours',{detail:[marks,other]}))
}
arena.addEventListener('ready3d',()=>{
 suit()
 if(!last&&$('#rivals'))paintRival()
 if(!last&&$('#trail'))paintQuest()
 if(!last&&$('#route-board'))dressPath()
 if(last?.players){
  const i=last.i||0
  suit(last.players[i]?.kit,last.players[1-i]?.kit,last.players[i]?.marks,last.players[1-i]?.marks)
  arena.dispatchEvent(new CustomEvent('livery',{detail:[last.players[i]?.crest||0,last.players[1-i]?.crest??1]}))
 }
})
const seed=linked||(localStorage.arenaDevice ||=crypto.randomUUID())
const credential=crypto.subtle.digest('SHA-256',new TextEncoder().encode('arena/v1/'+seed)).then(b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''))
async function api(op,args={}){
 if(localStorage.linkCode!==linked)throw Error('Профиль изменился. Обнови страницу.')
 const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+await credential,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(10000),body:JSON.stringify({op,kit:equipped,...args})})
 const v=await r.json().catch(()=>({error:'Нет ответа сервера'}))
 if(!r.ok||v.error)throw Object.assign(Error(v.error||'Ошибка соединения'),{status:r.status})
 return v
}
let me,note
const actions={}
function say(t){
 const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(note)
 note=setTimeout(()=>el.hidden=true,4500)
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const [action,value]=b.dataset.act.split(':')
 b.disabled=true
 try{await actions[action](value,b)}catch(err){say(err.message)}finally{b.disabled=false}
})
function login(){
 panel.innerHTML=soloEntry()+title('01　/　ДЛЯ БОЯ С ДРУГОМ','Твой герб')+
 '<form id="signup"><label>Игровой ник<input id="nickname" minlength="2" maxlength="18" required autocomplete="nickname" placeholder="Например, Сокол"></label><div class="crests">'+emblems.map((_,i)=>'<label><input type="radio" name="crest" value="'+i+'" '+(!i?'checked':'')+'>'+shield(i)+'</label>').join('')+
 '</div><p>Ник, герб и результаты увидят другие игроки. Не указывай полное имя.</p>'+
 (linked?'<p>Профиль привязан к твоему коду курса.</p>':'<p>Гостевой профиль останется в этом браузере. Для игры на разных устройствах сначала <a href="../?account=1">войди в курс</a>, затем вернись по приглашению.</p>')+
 '<button class="primary">Войти на арену</button></form>'
 $('#signup').onsubmit=async e=>{
  e.preventDefault();const button=$('#signup button');button.disabled=true
  try{await boot('register',{nick:$('#nickname').value,crest:Number($('[name=crest]:checked').value)})}catch(err){say(err.message);button.disabled=false}
 }
}
async function boot(op='me',params={}){
 me=(await api(op,params)).me
 if(['#solo','#campaign','#classic'].includes(location.hash))return
 if(!me)return login()
 $('#user').innerHTML=shield(me.crest)+esc(me.nick)
 await enter()
}
actions.reload=()=>location.reload()
