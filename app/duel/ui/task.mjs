export function button(text, onClick, className = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.className = className;
  b.addEventListener('click', onClick);
  return b;
}

export function shuffle(items, rng = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function renderBuild(host, question, onAnswer, rng) {
  const tokens = shuffle([...question.answer_tokens, ...question.distractors].map((text,id) => ({text,id})), rng);
  let selected = [], locked = false;
  const line = document.createElement('div'), bank = document.createElement('div');
  line.className = 'word-line';
  line.setAttribute('aria-label','Строка ответа');
  bank.className = 'word-bank';
  bank.setAttribute('aria-label','Банк слов');
  const submit = button('Проверить', () => {
    if (locked || !selected.length) return;
    locked = true;
    submit.disabled = true;
    host.querySelectorAll('button').forEach(b=>b.disabled=true);
    onAnswer(selected.map(t=>t.text));
  }, 'primary');
  const paint = (focusId, destination) => {
    line.replaceChildren();
    bank.replaceChildren();
    for (const token of selected) {
      const b = button(token.text, () => {
        if (locked) return;
        selected = selected.filter(t=>t.id!==token.id);
        paint(token.id, bank);
      });
      b.dataset.token = token.id;
      b.lang = 'en';
      b.setAttribute('aria-label', token.text+' — вернуть в банк');
      line.append(b);
    }
    if (!selected.length) {
      const hint = document.createElement('span');
      hint.textContent = 'Слова появятся здесь';
      line.append(hint);
    }
    for (const token of tokens.filter(t=>!selected.includes(t))) {
      const b = button(token.text, () => {
        if (locked) return;
        selected.push(token);
        paint(token.id, line);
      });
      b.dataset.token = token.id;
      b.lang = 'en';
      bank.append(b);
    }
    submit.disabled = locked || !selected.length;
    destination?.querySelector('[data-token="'+focusId+'"]')?.focus({preventScroll:true});
  };
  host.append(line, bank, submit);
  paint();
  return {hint() {
    if (locked) return;
    const first = tokens.find(t=>t.text===question.answer_tokens[0]);
    selected = first ? [first,...selected.filter(t=>t!==first)] : selected;
    paint();
  }};
}

export function renderChoices(host, question, onAnswer, rng, enabled = true) {
  const choices = document.createElement('div');
  choices.className = 'choices';
  let locked = false;
  for (const index of shuffle(question.options.map((_,i)=>i),rng)) {
    const b = button(question.options[index], () => {
      if (locked) return;
      locked = true;
      choices.querySelectorAll('button').forEach(item=>item.disabled=true);
      onAnswer(index);
    });
    b.dataset.option = index;
    b.disabled = !enabled;
    choices.append(b);
  }
  host.append(choices);
  return {
    enable(){if(!locked)choices.querySelectorAll('button').forEach(b=>b.disabled=false);},
    hint(){if(!locked)[...choices.querySelectorAll('button')].filter(b=>+b.dataset.option!==question.correct_option).slice(0,1).forEach(b=>{b.hidden=true;b.disabled=true;});}
  };
}
