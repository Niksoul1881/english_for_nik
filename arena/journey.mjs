// A stage references the same lesson in the course. No campaign operation writes course or PvP state.
const chapters=[
 ['Деревенский сход','Чтобы попасть в дружину, пройди пять испытаний у деревни.',3],
 ['Дозор на тракте','Сопроводи обоз через лес до смены караула.',4],
 ['Каменный мост','Заслужи право провести обоз через мост крепости.',2],
 ['Крепостной двор','Покажи страже, как держишь щит и отвечаешь на выпад.',0],
 ['Ночная смена','Смени караульных и передай донесение до рассвета.',5],
 ['Первый турнир','Собери команду для состязания под знамёнами графа.',1],
 ['Северная застава','Верни знамя, которое осталось у переправы.',6],
 ['На службе у барона','Пройди смотр перед старшими рыцарями двора.',7],
 ['Лесная тропа','Доставь письмо через лес, опередив отряд соперника.',4],
 ['За стенами города','Проведи гонца от деревни к воротам замка.',3],
 ['Последний караул','Продержись до рассвета в составе ночного дозора.',5],
 ['Битва за переправу','Выбей соперников с моста и открой путь дружине.',2],
 ['Королевское ристалище','Добейся права представлять дружину в финале.',1],
 ['Под королевским знаменем','Выиграй решающие поединки и стань чемпионом двора.',7]
]
export const upgrades=[0,100,400,900,1700,2900,4400,6000,7000]
export function mission(level){
 const chapter=Math.floor((level-1)/5),slot=(level-1)%5
 const [title,story,base]=chapters[chapter]
 const boss=slot===4
 const tier=boss?Math.min(3,1+Math.floor(chapter/3)):Math.min(2,Math.floor((slot+chapter*.42)/2.8))
 const place=slot===2?(base+2)%8:boss&&level!==70?(base+1)%8:base
 return {level,chapter,slot,title,story,place,boss,tier,topic:topics[level-1],
  accuracy:Math.min(.94,.39+.022*chapter+.036*slot+(boss?.11:0))}
}
export function itinerary(level,audio,mode='casual'){
 const pattern={words:'wr',grammar:'g',build:'b',sound:audio?'s':'wr'}[mode]
 if(pattern)return Array.from({length:10},(_,i)=>pattern[i%pattern.length])
 const deck=level===1?'wrwfrswfrs':level%5===0?'wgsbrgwbsr':level%2?'rwsgwrbgsr':'wrsgrwgsrb'
 return [...deck].map((t,j)=>!audio&&'fs'.includes(t)?j%2?'w':'r':t)
}
export function report(book){
 const all=Array.from({length:70},(_,j)=>book[j+1]||{})
 const xp=all.reduce((a,b)=>a+(b.xp||0),0)
 const stars=all.reduce((a,b)=>a+(b.stars||0),0)
 const at=all.findIndex(b=>!b.stars)
 const wins=at===-1?70:at
 const kit=upgrades.filter(x=>x<=xp).length-1
 return {xp,stars,kit,wins,front:Math.min(70,wins+1),next:upgrades[kit+1]}
}
export function prize(book,level,s){
 const prior=book[level]||{},before=report(book)
 check(level<=before.front&&s.phase==='done','Этот бой ещё не завершён')
 const hits=s.log.filter(h=>h.ok[0]).length
 const rate=s.log.length?hits/s.log.length:0
 const clear=s.outcome===0||(s.outcome===2&&hits>=8)
 const stars=clear?1+Number(rate>=.8)+Number(rate===1):0
 // Best result per stage, so rematches and a reloaded result never duplicate XP.
 const xp=Math.max(prior.xp||0,5*hits+(clear?100+25*(stars-1):0))
 book[level]={stars:Math.max(stars,prior.stars||0),xp}
 const after=report(book)
 return {clear,stars,earned:xp-(prior.xp||0),before,after}
}
