// Test player. Reads only the visible telegraph, range and available resources.
export function readStance(v){
 const f=v.field
 if(!f.shield[1])return 'thrust'
 const tired=f.breath[0],open=!f.shield[0]
 switch(v.intent){
 case 'thrust':return !open&&tired?'riposte':'guard'
 case 'step':case 'feint':return 'thrust'
 case 'press':case 'bash':return 'step'
 case 'guard':return tired>=2&&f.range!==2?'feint':'guard'
 case 'riposte':return f.range===2?'step':tired>=2?'feint':'guard'
 default:return 'thrust'
 }
}
