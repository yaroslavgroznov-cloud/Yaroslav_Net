// Local compressed HTTP, actual Chrome network throttling; separate fresh contexts, no outside DNS.
const {chromium}=require('playwright')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),z=require('node:zlib')
const assert=require('node:assert/strict')
const routes={house:'/ru/',rod:'/ru/rod/',adam:'/',estate:'/'}
const roots={house:'net/releases/house',rod:'net/releases/rod',adam:'adam/dist',estate:'stage2/public'}
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',png:'image/png',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',woff2:'font/woff2',jpg:'image/jpeg',json:'application/json',webmanifest:'application/manifest+json'}
const rows=[]
async function run(b,node){
 const root=path.resolve(roots[node])
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const base=path.resolve(root,'.'+url.pathname)
  const f=[base,base+'/index.html',base+'.html'].find(p=>p.startsWith(root+'/')&&fs.statSync(p,{throwIfNoEntry:false})?.isFile())
  if(!f){res.writeHead(404);return res.end()}
  const ext=f.split('.').pop(),gzip=/^(html|css|js|svg|json)$/.test(ext),buf=fs.readFileSync(f)
  res.setHeader('Content-Type',mime[ext]||'application/octet-stream')
  if(gzip)res.setHeader('Content-Encoding','gzip')
  res.end(gzip?z.gzipSync(buf,{level:9}):buf)
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 try{
 for(let i=0;i<9;i++){
  const ctx=await b.newContext({locale:'ru-RU',viewport:{width:390,height:844},deviceScaleFactor:1,serviceWorkers:'block'})
  const p=await ctx.newPage()
  const c=await ctx.newCDPSession(p)
  await c.send('Network.enable')
  await c.send('Network.setCacheDisabled',{cacheDisabled:true})
  await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:100000,connectionType:'cellular3g'})
  await p.addInitScript(()=>{
    window.lab={lcp:null,cls:0}
    new PerformanceObserver(l=>{for(const e of l.getEntries()){lab.lcp=e.startTime;lab.element=e.element?.tagName}}).observe({type:'largest-contentful-paint',buffered:true})
    new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)lab.cls+=e.value}).observe({type:'layout-shift',buffered:true})
  })
  await p.goto('http://127.0.0.1:'+server.address().port+routes[node])
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(650)
  const data=await p.evaluate(()=>({...window.lab,lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-innerWidth,
    bytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,r)=>n+r.encodedBodySize,0)}))
  assert(data.lcp&&data.lang==='ru'&&!data.overflow)
  rows.push({node,i,...data})
  fs.writeFileSync('stage2/mobile.json',JSON.stringify(rows,null,2))
  await ctx.close()
 }
 for(const k of ['lcp','cls','bytes']){
  const v=rows.filter(x=>x.node===node).map(x=>x[k]).sort((a,b)=>a-b)
  console.log(node,k,v[4],v[6])
 }
 }finally{server.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
 try{for(const n of Object.keys(routes))await run(b,n)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
