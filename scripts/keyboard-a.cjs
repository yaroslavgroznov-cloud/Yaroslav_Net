// Native 200% Chrome zoom, temporary lab profile. Only local resources are fulfilled.
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const nodes={
 house:['net/releases/house',['en','ru','uk'],'.hero a[href="#projects"]'],
 rod:['net/releases/rod',['en','ru','uk'],'.source-note summary'],
 adam:['adam/dist',['ru','uk','en','de','pl'],'.hero a[href="#talk"]'],
 estate:['stage2/public',['ru'],'.hero a[href="/letopec/example"]']
}
const rows=[]
;(async()=>{
 const profile=fs.mkdtempSync(require('node:os').tmpdir()+'/zoom-lab-')
 fs.mkdirSync(profile+'/Default')
 fs.writeFileSync(profile+'/Default/Preferences',JSON.stringify({
  partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}
 }))
 const ctx=await chromium.launchPersistentContext(profile,{executablePath:'/usr/bin/google-chrome',
  viewport:null,reducedMotion:'reduce',serviceWorkers:'block',
  args:['--window-size=1440,950','--host-resolver-rules=MAP * ~NOTFOUND']})
 try{
 for(const [node,[root,langs,target]] of Object.entries(nodes))for(const lang of langs){
  const p=await ctx.newPage()
  const base=lang===langs[0]?'':'/'+lang
  const route=base+(node==='rod'?'/rod/':node==='adam'&&base?'':'/')
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://test.invalid')return r.abort()
   const stem=root+u.pathname
   const f=[stem,stem+'.html',stem+'/index.html'].find(x=>fs.statSync(x,{throwIfNoEntry:false})?.isFile())
   return f?r.fulfill({path:f}):r.fulfill({status:404})
  })
  await p.goto('https://test.invalid'+route)
  await p.evaluate(()=>document.fonts.ready)
  const info=await p.evaluate(()=>({lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-innerWidth,
   outer:outerWidth,inner:innerWidth,dpr:devicePixelRatio}))
  assert(info.outer===1440&&info.inner===720&&info.dpr===2)
  const client=await ctx.newCDPSession(p)
  const tree=await client.send('Accessibility.getFullAXTree')
  const headings=tree.nodes.filter(n=>n.role?.value==='heading'&&n.name?.value).length
  let count=0
  while(count<100&&!await p.locator(target).evaluate(el=>el===document.activeElement)){
   await p.keyboard.press('Tab')
   count++
  }
  const focus=await p.locator(target).evaluate(el=>{
   const s=getComputedStyle(el),r=el.getBoundingClientRect()
   return el===document.activeElement&&el.matches(':focus-visible')&&
    (s.outlineStyle!=='none'||s.boxShadow!=='none')&&r.top<innerHeight&&r.bottom>0
  })
  await p.addScriptTag({path:process.env.AXE})
  const scan=()=>p.evaluate(async()=> (await axe.run()).violations.map(v=>[v.impact,v.id,v.nodes.map(n=>n.target)]))
  const issues=await scan()
  const toggle=p.locator(node==='adam'?'.pub-nav button':'#theme-toggle').first()
  if(await toggle.count()){
   await toggle.press('Enter')
   await p.waitForTimeout(200)
   issues.push(...await scan())
  }
  rows.push({node,lang,...info,expected:lang,headings,count,focus,issues})
  console.log(node,lang,info.lang,info.overflow,headings,count,focus,issues.map(x=>x[1]))
  fs.writeFileSync('stage2/zoom.json',JSON.stringify(rows,null,2))
  await p.close()
 }
 assert(rows.every(x=>x.lang===x.expected&&x.headings&&x.focus&&!x.overflow&&!x.issues.some(v=>v[0]==='critical')))
 }finally{await ctx.close();fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
