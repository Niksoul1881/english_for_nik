from pathlib import Path
src=Path(__file__).parent.resolve()
read=lambda p:p.read_text('utf8').splitlines()
cards=[line.split('|') for f in sorted(src.glob('foundation-*.txt')) for line in read(f)]
applied=[line.split('|') for line in read(src/'transfer.txt')]
assert len(cards)==115 and len(applied)==80
levels='A1 A2.1 A2.2 B1.1 B1.2 B1.3 B1.4 B2.1'.split()
out="""# Грамматика и применение

[Общая программа на год](PROGRAM-70.md) · [Начать с первой темы](https://niksoul1881.github.io/english_for_nik/?v=46&base=1)

## Основы · 115 тем

Порядок разделов и номера сверены с [оглавлением Essential Grammar in Use, четвёртое издание](https://assets.cambridge.org/97811074/80551/toc/9781107480551_toc.pdf). Разборы краткие и авторские. В каждой теме есть два образца с переводом и звуком, выбор формы и восстановление первого образца. В третьем столбце указан урок с близкой ситуацией. Это связь по смыслу, часть тем в основном курсе встречается только в примерах.

| Тема | Что разбираем | Урок |
|---|---|---|
"""
for i,r in enumerate(cards,1):
 out+=f'| {i} | [{r[1]}](https://niksoul1881.github.io/english_for_nik/?v=46&base={i}) | {int(r[0]):02} |\n'
out+="""
## Применение · 80 коротких проверок

По предоставленным программам общего английского Яндекс Практикума выделены восемь ступеней от A1 до B2.1. В нашей тренировке по одному заданию на выбранный навык каждого модуля, включая повторение. При адаптации сохранены знакомые ситуации нашего курса. Другие области лексики, например искусство и природа, этими заданиями полностью не охвачены. В предоставленном файле B2 описана только первая ступень B2.1. Сходство отдельных упражнений с задачами уровня не позволяет подтвердить его автоматически.

"""
for k,level in enumerate(levels):
 out+=f'\n### [{level} · открыть](https://niksoul1881.github.io/english_for_nik/?v=46&level={level})\n\n| Модуль | Что проверяем | Связанный урок |\n|---|---|---|\n'
 for i,r in enumerate(applied[k*10:k*10+10],1):
  out+=f'| {i} | {r[1]} | {int(r[0]):02} |\n'
(src.parents[1]/'materials/GRAMMAR-INDEX.md').write_bytes(out.encode())
