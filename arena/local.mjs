import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {resolve,extname,sep} from 'node:path'
export function memory(){
 const db=new DatabaseSync(':memory:')
 return {prepare(sql){
  const stmt={get:(...p)=>db.prepare(sql).get(...p),run:(...p)=>db.prepare(sql).run(...p),all:(...p)=>db.prepare(sql).all(...p)}
  return {p:[],bind(...p){this.p=p;return this},async first(){return stmt.get(...this.p)},async run(){return {meta:stmt.run(...this.p)}},async all(){return {results:stmt.all(...this.p)}}}
 },batch:async list=>Promise.all(list.map(x=>x.run()))}
}
if(process.argv.includes('--serve')){
 const DB=memory(),root=resolve('../app'),port=8039
 const load=()=>import('data:text/javascript;base64,'+readFileSync('test-worker.mjs').toString('base64'))
 createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1:'+port)
   if(url.pathname==='/api/arena'){
    const worker=(await load()).default
    const chunks=[]
    for await(const c of req)chunks.push(c)
    const r=await worker.fetch(new Request(url,{headers:req.headers,method:req.method,body:Buffer.concat(chunks)}),{DB})
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return
   }
   const f=resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''))
   if(!f.startsWith(root+sep))throw Error()
   const data=readFileSync(f)
   res.setHeader('content-type',({'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.png':'image/png','.mp3':'audio/mpeg','.svg':'image/svg+xml','.webp':'image/webp'})[extname(f)]||'application/octet-stream')
   res.end(data)
  }catch{res.writeHead(404);res.end()}
 }).listen(port,'127.0.0.1',()=>console.log('Local Arena',port))
}
