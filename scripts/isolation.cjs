// Run from lab root. Loopback only. Public pages only. No auth or production endpoints.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const dirs={house:['net-before','net/releases/house'],rod:['net-old/releases/rod','net/releases/rod'],adam:['adam-before','adam/dist'],estate:['estate-before','estate-after']}
const paths={house:'/ru/',rod:'/ru/rod/',adam:'/',estate:'/'}
const version={house:1,rod:1,adam:1,estate:1}
const names=Object.keys(paths)
const signature={house:'id="projects"',rod:'value="archive"',adam:'id="talk"',estate:'href="/letopec/example"'}
let down=''
function route(site,path){
 return site==='house'&&/^\/(?:(?:ru|uk)\/)?rod(?:\/|$)/.test(path)?'rod':site
}
const servers={}
for(const site of ['house','adam','estate']){
 servers[site]=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const node=route(site,path)
  if(down===node||down==='router'){res.writeHead(503);return res.end('offline')}
  const base=dirs[node][version[node]]+path
  const f=[base,base+'.html',base+'/index.html'].find(p=>fs.statSync(p,{throwIfNoEntry:false})?.isFile())
  if(!f){res.writeHead(404);return res.end('missing')}
  res.end(fs.readFileSync(f))
 })
}
async function read(node,path=paths[node]){
 const port=servers[node==='rod'?'house':node].address().port
 return fetch('http://127.0.0.1:'+port+path)
}
async function check(node){
 const r=await read(node)
 if(node===down||down==='router'){assert.equal(r.status,503);return '503'}
 const body=await r.text()
 assert(body.includes(signature[node]),node)
 assert.equal(body.includes('Создано Домом Грозновых'),Boolean(version[node]),node)
 for(const [,url] of body.matchAll(/(?:src|href)="(\/(?:_astro|rod\/_astro|static|assets)\/[^"]+)"/g)){
  const response=await read(node,url)
  assert(response.ok&&(await response.arrayBuffer()).byteLength>0,url)
 }
 return 'ok'
}
;(async()=>{
 try{
  for(const s of Object.values(servers))await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
  for(const lang of ['','/ru','/uk']){
   for(const suffix of ['/','/rod/','/rod/pricing/','/rod/terms/','/rod/privacy/']){
    const html=await (await read('house',lang+suffix)).text()
    assert(html.includes('lang="'+(lang.slice(1)||'en')+'"'),lang+suffix)
   }
  }
  for(down of [...names,'router',''])console.log('out',down||'none',await Promise.all(names.map(check)))
  for(const node of names){
   const start=performance.now()
   version[node]=0
   await Promise.all(names.map(check))
   console.log('rollback',node,performance.now()-start,'ms')
   version[node]=1
   await check(node)
  }
 } finally {for(const server of Object.values(servers))server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
