"""Compile the course, not its optional review shelf, as the source of lesson navigation."""
import json
from pathlib import Path

def course_path(src):
    def lines(name):
        return (src/name).read_text('utf8').splitlines()

    cards=[s.split('|') for f in sorted(src.glob('foundation-*.txt')) for s in lines(f)]
    transfer=[s.split('|') for s in lines('transfer.txt')]
    links=lines('connections.txt')
    route=lines('route.txt')
    assert len(route)==len(links)==len(set(links))==70
    assert len(cards)==115 and len(transfer)==80
    path=[]
    used=[[],[]]
    for lesson,(row,lead) in enumerate(zip(route,links),1):
        n,*parts=row.split('|')
        assert len(parts)==2 and int(n)==lesson and lead.strip()
        page=[lead]
        for k,raw in enumerate(parts):
            ids=list(map(int,raw.split(','))) if raw else []
            bank=[cards,transfer][k]
            used[k].extend(ids)
            page.append([[i,*bank[i-1][1:]] for i in ids])
        path.append(page)
    for k,count in enumerate((115,80)):
        assert sorted(used[k])==list(range(1,count+1)),('missing or duplicate grammar checks',k)
    assert [i for i in used[0] if i<=9]==list(range(1,10))
    assert all(any(card[0]==n for row in path[:5] for card in row[1]) for n in range(1,10))
    return '\n'+(src/'integrated.js').read_text('utf8').replace('__PATH47__',json.dumps(path,ensure_ascii=False,separators=(',',':')))
