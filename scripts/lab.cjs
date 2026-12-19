// Run from parent of net, adam, estate-{before,after}. No external requests.
const {chromium}=require('playwright'), fs=require('node:fs'), z=require('node:zlib'), assert=require('node:assert/strict')
const pages={house:'/ru/',rod:'/ru/rod/',adam:'/',estate:'/'}
const dirs={house:'net/releases/house',rod:'net/releases/rod',adam:'adam/dist',estate:'estate-after'}
const mime={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',json:'application/json'}
const out=process.env.OUT||'lab'
fs.mkdirSync(out,{recursive:true})
const json=(file,data)=>fs.writeFileSync(out+'/'+file+'.json',JSON.stringify(data,null,2))
const all=[]
async function test(browser,node,phase,width,i){
 const mobile=width<768
 const context=await browser.newContext({serviceWorkers:'block',locale:'ru-RU',viewport:{width,height:mobile?844:900}})
 const page=await context.newPage()
 const root=phase==='before'?(node==='estate'?'estate-before':node==='adam'?'adam-before':'net-before'):dirs[node]
 const data={node,phase,width,i,bytes:0,js:0,missing:[],errors:[]}
 page.on('pageerror',e=>data.errors.push(e.message))
 await page.route('**/*',async r=>{
   const url=new URL(r.request().url())
   if(url.origin!=='https://web.invalid')return r.abort()
   const path=root+url.pathname
   const f=[path,path+'index.html',path+'.html',path+'/index.html'].find(p=>fs.statSync(p,{throwIfNoEntry:false})?.isFile())
   if(!f){data.missing.push(url.pathname);return r.fulfill({status:404,body:'missing'})}
   const ext=f.split('.').pop(),body=fs.readFileSync(f)
   const size=/^(html|css|js|json|svg)$/.test(ext)?z.gzipSync(body,{level:9}).length:body.length
   data.bytes+=size
   if(ext==='js')data.js+=size
   return r.fulfill({contentType:mime[ext]||'application/octet-stream',body})
 })
 await page.addInitScript(()=>{
   window.lab={lcp:null,cls:0}
   new PerformanceObserver(l=>{for(const x of l.getEntries())window.lab.lcp=x.startTime}).observe({type:'largest-contentful-paint',buffered:true})
   new PerformanceObserver(l=>{for(const x of l.getEntries())if(!x.hadRecentInput)window.lab.cls+=x.value}).observe({type:'layout-shift',buffered:true})
 })
 await page.goto('https://web.invalid'+pages[node])
 await page.evaluate(()=>document.fonts.ready)
 await page.waitForTimeout(400)
 Object.assign(data,await page.evaluate(()=>({...window.lab,title:document.querySelector('h1')?.innerText,overflow:document.documentElement.scrollWidth-innerWidth,lang:document.documentElement.lang})))
 assert(data.title)
 if(i===0 && phase==='after'){
   const name=out+'/'+node+'-'+width
   await page.screenshot({path:name+'-A.png'})
   if(process.env.AXE){
     await page.addScriptTag({path:process.env.AXE})
     const result=await page.evaluate(async()=> (await axe.run()).violations.map(v=>[v.impact,v.id,v.nodes.map(n=>n.target)]))
     json(node+'-'+width+'-axe',result)
   }
   await page.addStyleTag({content:fs.readFileSync('net/scripts/plate.css','utf8')})
   await page.screenshot({path:name+'-B.png'})
   if(node==='rod'){await page.locator('.source-note summary').press('Enter');assert(await page.locator('.source-note p').first().isVisible())}
   if(node==='house')assert.equal(await page.locator('#projects h3 a').count(),8)
   if(node==='estate')assert(await page.locator('a[href="/letopec/example"]').count())
   if(node==='adam')assert(await page.locator('#talk').count())
 }
 all.push(data);json('raw',all)
 await context.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--disable-background-networking']})
 try{
 for(const node of Object.keys(pages)){
  if(process.env.NODE_ONLY && node!==process.env.NODE_ONLY)continue
  for(const width of [390,1440,320,768]){
   const full=[390,1440].includes(width)
   for(const phase of full?['before','after']:['after']){
    for(let i=0;i<(full?9:1);i++)await test(b,node,phase,width,i)
    const rows=all.filter(r=>r.node===node&&r.phase===phase&&r.width===width)
    const q=(k,p)=>rows.some(r=>r[k]==null)?null:rows.map(r=>r[k]).sort((a,b)=>a-b)[Math.ceil(rows.length*p)-1]
    console.log(node,width,phase,...['lcp','cls','bytes','js','overflow'].map(k=>[q(k,.5),q(k,.75)]),rows[0].missing,rows[0].errors)
   }
  }
 }
 assert(all.filter(r=>r.phase==='after').every(r=>!r.overflow&&!r.missing.length&&!r.errors.length))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
