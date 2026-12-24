const stages=(()=>{
const L=schoolLedger,{db,save}=L
const names=['Диагностика','Выжить · A1 → A2','Говорить · A2 → B1','Работать · B1 → B2']
const criteria=[[],['Заказ','Звонок по записи','Диктовка данных','Врач или аптека','Дорога','Понимаю медленную речь с повтором'],['Три минуты понятной речи на знакомую тему','Понял суть видео на 2–3 минуты без замедления','Написал 5–6 предложений'],['Провёл 20-минутное пробное интервью о работе','Понял рабочий созвон','Пересказал технический текст']]
const skills=['Чтение','Письмо','Слух','Речь']
const tasksDone=()=>criteria[1].slice(0,5).filter((_,i)=>db.tasks[i]?.status==='Получилось').length
function finish(n,checks,voice,note,weak){
 if(n!==db.stage||!n||db.complete)return false
 let pass=checks.length===criteria[n].length&&checks.every(Boolean)&&!!voice
 if(n===1)pass=pass&&tasksDone()===5
 const a={stage:n,checks,voice,note,weak,pass,at:Date.now()}
 db.tests.push(a)
 if(pass){if(n<3)db.stage++;else db.complete=true}
 save();return pass
}
function diagnostic(d){
 if(db.stage!==0||!d.voice||!d.listened||!d.writing?.trim()||!d.reading?.trim()||!d.ear?.trim()||!d.ef?.trim()||skills.some(x=>!d[x]))return false
 db.diagnostic={...d,at:Date.now()};db.stage=1;save();return true
}
let mic,stream,preview
function release(){if(mic?.state==='recording')mic.stop();stream?.getTracks().forEach(t=>t.stop());if(preview)URL.revokeObjectURL(preview)}
async function record(button,done){
 if(mic?.state==='recording'){mic.stop();return}
 let message=button.nextElementSibling
 try{
 release()
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Нужен браузер с микрофоном. Можно выбрать файл записи.')
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(!button.isConnected){release();return}
 const rec=mic=new MediaRecorder(stream),at=Date.now(),chunks=[],input=stream
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onstop=async()=>{input.getTracks().forEach(t=>t.stop());button.textContent='Записать ещё раз'
 try{await storeVoice(new Blob(chunks,{type:rec.mimeType}),Date.now()-at,message,done)}catch(e){L.warn(e)}}
 rec.start();button.textContent='Остановить запись';message.textContent='Идёт запись'
 }catch(e){release();message.textContent=e.message}
}
async function storeVoice(blob,ms,message,done){
 if(!blob.size||!blob.type.startsWith('audio/'))throw Error('Выбери непустой аудиофайл')
 const id=crypto.randomUUID()
 await fieldVoice.save({id,at:Date.now(),kind:'extra',slot:null,blob,ms})
 message.textContent='Запись сохранена'
 if(preview)URL.revokeObjectURL(preview)
 const player=document.createElement('audio');player.controls=true;player.src=preview=URL.createObjectURL(blob);message.append(player)
 done(id)
}
const widget='<button type="button" class="record">Записать голос</button><div role="status"></div><label>Или загрузить запись<input type="file" accept="audio/*" class="voicefile"></label>'
function connect(el,done){
 const b=el.querySelector('.record')
 b.onclick=()=>record(b,done)
 el.querySelector('.voicefile').onchange=async e=>{const f=e.target.files[0];if(f)try{await storeVoice(f,0,b.nextElementSibling,done)}catch(err){L.warn(err)}}
}
return {names,criteria,skills,finish,diagnostic,tasksDone,widget,connect,release}
})()
