// Stand only. Three synthetic origins. All outbound browser traffic is intercepted.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const origins={house:'https://house.invalid',rod:'https://house.invalid',adam:'https://adam.invalid',estate:'https://estate.invalid'}
const routes={house:'/ru/',rod:'/ru/rod/',adam:'/',estate:'/'}
const roots={house:'net/releases/house',rod:'net/releases/rod',adam:'adam/dist',estate:'stage2/public'}
const names=Object.keys(routes)
let down='',sends=0
async function handle(route){
 const req=route.request(),url=new URL(req.url()),p=url.pathname
 const node=url.origin===origins.house?(/^\/(?:(ru|uk)\/)?rod(?:\/|$)/.test(p)?'rod':'house'):names.find(n=>origins[n]===url.origin)
 if(!node)return route.abort()
 if(node===down && ['house','rod'].includes(node))return route.fulfill({status:503,body:'Offline'})
 if(node==='estate' && p!=='/' && p!=='/letopec/example' && !p.startsWith('/static/')){
  if(down==='estate')return route.fulfill({status:503,body:'Offline'})
  const headers=await req.allHeaders()
  return new Promise((resolve,reject)=>{
   const proxy=http.request({socketPath:process.env.ESTATE_SOCKET,path:p+url.search,method:req.method(),
    headers:{host:url.host,'content-type':headers['content-type']||'','accept':'text/html',cookie:headers.cookie||'','sec-fetch-site':'same-origin'}},r=>{
     const chunks=[]
     r.on('data',c=>chunks.push(c))
     r.on('end',()=>{
      const h={}
      for(const [key,value] of Object.entries(r.headers)){
       if(!['connection','transfer-encoding','content-length'].includes(key))h[key]=Array.isArray(value)?value.join('\n'):value
      }
      route.fulfill({status:r.statusCode,headers:h,body:Buffer.concat(chunks)}).then(resolve,reject)
     })
   })
   proxy.on('error',reject)
   proxy.end(req.postDataBuffer())
  })
 }
 if(node==='adam' && p.startsWith('/adam/')){
  if(down==='adam')return route.fulfill({status:503,json:{detail:'offline'}})
  if(p==='/adam/active')return route.fulfill({json:{conversation_id:'lab',messages:[]}})
  if(p==='/adam/rooms')return route.fulfill({json:{rooms:[]}})
  if(p==='/adam/chat/stream'){
   sends++
   return route.fulfill({contentType:'text/event-stream',body:'data: {"type":"delta","text":"Синтетический ответ"}\n\ndata: {"type":"done"}\n\n'})
  }
 }
 let file=p
 if(node==='adam'&&p==='/chat')file='/index.html'
 if(node==='estate'&&p==='/letopec/example'){
  const kind=url.searchParams.get('kind')||'decision_log'
  if(!['decision_log','research_brief','weekly_ops'].includes(kind))return route.fulfill({status:404})
  file='/'+kind+'.html'
 }
 const base=path.resolve(roots[node]), f=path.resolve(base,'.'+file)
 const hit=[f,f+'.html',f+'/index.html'].find(x=>x.startsWith(base+'/')&&fs.statSync(x,{throwIfNoEntry:false})?.isFile())
 return hit?route.fulfill({path:hit}):route.fulfill({status:404,body:'missing'})
}
async function step(ctx,node){
 const p=await ctx.newPage()
 p.setDefaultTimeout(6000)
 const response=await p.goto(origins[node]+routes[node])
 if(node===down && ['house','rod'].includes(node)){
  assert.equal(response.status(),503);await p.close();return '503'
 }
 assert(await p.locator('h1').first().isVisible())
 if(node==='house'){
  await p.locator('.hero a[href="#projects"]').press('Enter')
  assert.equal(await p.locator('#projects h3 a').count(),8)
  assert(p.url().endsWith('#projects'))
 }
 if(node==='rod'){
  await p.locator('.source-note summary').press('Enter')
  assert(await p.locator('.source-note p').first().isVisible())
  await p.locator('input[value=archive]').check({force:true})
  assert(await p.locator('.panel-archive').first().isVisible())
 }
 if(node==='adam'){
  await p.locator('.hero a[href="#talk"]').press('Enter')
  assert(p.url().endsWith('#talk'))
  await p.goto(origins.adam+'/chat')
  if(down==='adam'){
   await p.locator('[role=alert]').first().waitFor()
   await p.close();return 'demo + visible error'
  }
  const area=p.locator('.comp textarea')
  await area.fill('Синтетический ход')
  await area.press('Control+Enter')
  await p.getByText('Синтетический ответ',{exact:true}).first().waitFor()
 }
 if(node==='estate'){
  await p.locator('.hero a[href="/letopec/example"]').press('Enter')
  await p.getByText('Вымышленная запись',{exact:false}).first().waitFor()
  const form=await p.goto(origins.estate+'/letopec')
  if(down==='estate'){
   assert.equal(form.status(),503);await p.close();return 'example + 503'
  }
  await p.locator('input[name=title]').fill('Проверка доступа')
  await p.locator('textarea[name=prompt]').fill('Вымышленные основания')
  await p.locator('button[type=submit]').press('Enter')
  await p.getByText('Запись видна только вам.').waitFor()
  const record=p.url(),share=record.replace('/records/','/share/')
  const reader=await ctx.browser().newContext({serviceWorkers:'block'})
  await reader.route('**/*',handle)
  const guest=await reader.newPage()
  assert.equal((await guest.goto(share)).status(),404)
  await p.getByText('Открыть доступ по ссылке',{exact:true}).press('Enter')
  await p.locator('#share-address').waitFor()
  await guest.goto(share)
  await guest.getByText('Вымышленные основания',{exact:false}).first().waitFor()
  await p.getByText('Закрыть доступ по ссылке',{exact:true}).press('Enter')
  await p.getByText('Запись видна только вам.').waitFor()
  assert.equal((await guest.goto(share)).status(),404)
  assert.equal((await guest.goto(record+'/json')).status(),401)
  await p.waitForURL(record)
  const result=await p.evaluate(async()=>Promise.all(['/json','/markdown'].map(async s=>{
   const r=await fetch(location.pathname+s)
   return [r.status,(await r.text()).includes('Вымышленные основания')]
  })))
  assert.deepEqual(result,[[200,true],[200,true]])
  await reader.close()
 }
 await p.close()
 return 'OK'
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
  for(down of [...names,'']){
   const ctx=await b.newContext({locale:'ru-RU',serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce'})
   await ctx.route('**/*',handle)
   const row=[]
   for(const node of names){
    console.log('checking',down||'recovery',node)
    row.push(await step(ctx,node))
   }
   console.log('RESULT',down||'recovery',JSON.stringify(row))
   await ctx.close()
  }
  assert.equal(sends,4)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
