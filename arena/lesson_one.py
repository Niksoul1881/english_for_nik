"""Independent expected answers for the first stage's browser tests."""
import json
from pathlib import Path
words=json.loads(Path('../app/units/1.json').read_text('utf8'))['phrases']
labels={'at':'@','dot':'.','table':'стол','cake':'торт','vest':'майка'}
for word in words:
 word['ru']=labels.get(word['en'],word['ru'])
pairs={a:b for x in words for a,b in [(x['en'],x['ru']),(x['ru'],x['en'])]}
def target(prompt):
 return pairs[prompt]
def letter(prompt,context):
 glossary={**pairs,'о чём-то':'about','точка в адресе':'dot','знак @ в адресе':'at','чай':'tea','думать':'think','бумага':'paper'}
 word=glossary[context]
 answer=word[prompt.index('___')]
 assert word==prompt.replace('___',answer)
 return answer
