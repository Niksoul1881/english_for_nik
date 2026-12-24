// Compact UK glossary for the reading and dialogue blocks currently in use.
const lessonGloss=[
 ['this','ðɪs','этот, это','this file','этот файл'],['script','skrɪpt','скрипт','a script','скрипт'],
 ['reads','riːdz','читает','reads a file','читает файл'],['csv','ˌsiː.esˈviː','формат CSV','a CSV file','CSV-файл','C. S. V.'],
 ['file','faɪl','файл','open the file','открой файл'],['which','wɪtʃ','который, какой','which file','какой файл'],
 ['column','ˈkɒl.əm','столбец','a column','столбец'],['contains','kənˈteɪnz','содержит','contains a code','содержит код'],
 ['customer','ˈkʌs.tə.mər','клиент, покупатель','a customer','покупатель'],['id','ˌaɪˈdiː','идентификатор','customer ID','идентификатор покупателя','I. D.'],
 ['orders','ˈɔː.dəz','заказы','two orders','два заказа'],['return','rɪˈtɜːn','возврат; возвращать','return rate','доля возвратов'],
 ['rate','reɪt','показатель, доля','a return rate','доля возвратов'],['release','rɪˈliːs','выпуск','release notes','заметки к выпуску'],
 ['notes','nəʊts','заметки','release notes','заметки к выпуску'],['new','njuː','новый','a new file','новый файл'],
 ['dashboard','ˈdæʃ.bɔːd','дашборд, панель показателей','a dashboard','панель показателей'],['goes','ɡəʊz','идёт; становится','goes live','становится доступным'],
 ['live','laɪv','действующий; доступный','goes live','становится доступным','Live, as in live broadcast.'],['monday','ˈmʌn.deɪ','понедельник','on Monday','в понедельник','Monday'],
 ['utc','ˌjuː.tiːˈsiː','всемирное координированное время','at nine UTC','в девять по UTC','U. T. C.'],
 ['name','neɪm','имя','my name','моё имя'],['developer','dɪˈvel.ə.pər','разработчик','a developer','разработчик'],
 ['work','wɜːk','работать; работа','I work','я работаю'],['need','niːd','нуждаться, нужно','I need a file','мне нужен файл'],
 ['folder','ˈfəʊl.dər','папка','in a folder','в папке'],['report','rɪˈpɔːt','отчёт','a report','отчёт'],
 ['time','taɪm','время','local time','местное время'],['code','kəʊd','код','the code','код'],['percent','pəˈsent','процент','two percent','два процента'],
 ['fin','fɪn','плавник','a fin','плавник']
].map(([word,ipa,ru,example,translation,spoken])=>({id:'gloss-'+word,word,ipa,ru,example,translation,spoken:spoken||word,audio:'gloss-'+word}));

function glossEntry(token){
  const word=token.toLowerCase();
  return reviewDeck.find(x=>x.word===word)||lessonGloss.find(x=>x.word===word);
}
function buildGlossaryLinks(root){
  if(!root||root.dataset.wordLinks==='done')return;
  root.dataset.wordLinks='done';
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const textNodes=[];while(walker.nextNode())textNodes.push(walker.currentNode);
  for(const node of textNodes){
    if(node.parentElement?.closest('button,a,input,select,textarea'))continue;
    const words=[...node.data.matchAll(/[A-Za-z]+/g)].filter(m=>glossEntry(m[0]));
    if(!words.length)continue;
    const frag=document.createDocumentFragment();let pos=0;
    for(const term of words){
      frag.append(node.data.slice(pos,term.index));
      const b=document.createElement('button');b.type='button';b.className='inline-word';b.textContent=term[0];
      b.setAttribute('aria-label',term[0]+' — значение и звук');b.onclick=()=>openWord(glossEntry(term[0]),b);
      frag.append(b);pos=term.index+term[0].length;
    }
    frag.append(node.data.slice(pos));node.replaceWith(frag);
  }
}
function openWord(card,origin){
  if(!card)return;
  stopAudio();
  let modal=$('#word-dialog');
  if(!modal){
    modal=document.createElement('dialog');modal.id='word-dialog';modal.className='word-dialog';
    modal.setAttribute('aria-label','Перевод слова');document.body.append(modal);
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  modal.innerHTML=`<header><div><h2 lang="en">${esc(card.word)}</h2><p class="muted">/${esc(card.ipa)}/ · UK</p></div><button class="utility" id="word-close">Закрыть</button></header><p><strong>${esc(card.ru)}</strong></p><p><span lang="en">${esc(card.example)}</span> — ${esc(card.translation)}</p><button class="utility" id="word-play">▶ Слушать</button><button class="primary" id="word-add">В карточки</button><p class="feedback" aria-live="polite"></p>`;
  const msg=modal.querySelector('.feedback');
  $('#word-play').onclick=()=>playClip(card.audio,card.spoken||card.word,.86,msg);
  $('#word-add').onclick=()=>{
    try {fieldReview.enqueue(card);msg.textContent='Добавлено в очередь. Дневной лимит новых карточек сохраняется.';$('#word-add').disabled=true;}
    catch{msg.textContent='Браузер не смог сохранить карточку.';}
  };
  $('#word-close').onclick=()=>modal.close();
  modal.onclose=()=>{stopAudio();if(origin?.isConnected)origin.focus();};
  modal.showModal();
}
