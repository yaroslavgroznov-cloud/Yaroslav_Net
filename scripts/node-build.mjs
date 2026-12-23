// Independent entry point. Only the selected pages reach Astro's route scanner.
import {cpSync, mkdtempSync, rmSync, readdirSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve, relative} from 'node:path'
import {createHash} from 'node:crypto'
import {isRod, sverit} from './marshruty.mjs'

const node = process.argv[2]
if (!['house','rod'].includes(node)) throw Error('node scripts/node-build.mjs house|rod')
const rod = node === 'rod'
const tmp = mkdtempSync(resolve('.stage-'))
const out = resolve('releases',node)
try {
  cpSync('src',tmp+'/src',{recursive:true,filter(path){
    const page = relative('src/pages',path)
    return !page.endsWith('.astro') || page.startsWith('../') || isRod(page) === rod
  }})
  for (const f of ['package.json','astro.config.mjs','tsconfig.json']) cpSync(f,tmp+'/'+f)
  if (!rod) cpSync('public',tmp+'/public',{recursive:true,filter:p=>!p.endsWith('/robots.txt')})
  else {
    mkdirSync(tmp+'/public')
    cpSync('public/favicon.svg',tmp+'/public/favicon.svg')
  }
  execFileSync(process.execPath,[resolve('node_modules/astro/astro.js'),'build'],{
    cwd:tmp,stdio:'inherit',env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1'}
  })
  const root=tmp+'/dist'
  if (rod) {
    for(const name of ['_astro','favicon.svg','sitemap-index.xml','sitemap-0.xml']){
      const {renameSync}=await import('node:fs')
      renameSync(root+'/'+name,root+'/rod/'+name)
    }
    for(const f of readdirSync(root,{recursive:true}).filter(f=>/\.(html|css|js|xml)$/.test(f))){
      const path=root+'/'+f
      writeFileSync(path,readFileSync(path,'utf8').replaceAll('/_astro/','/rod/_astro/')
        .replaceAll('"/favicon.svg"','"/rod/favicon.svg"')
        .replaceAll('groznov.net/sitemap-','groznov.net/rod/sitemap-'))
    }
  } else writeFileSync(root+'/robots.txt',readFileSync('public/robots.txt','utf8')+'\nSitemap: https://groznov.net/rod/sitemap-index.xml\n')
  const files=readdirSync(root,{recursive:true}).sort()
  const pages=files.filter(f=>f.endsWith('.html'))
  const bedy=sverit(readdirSync('src/pages',{recursive:true}),pages,rod)
  if(bedy.length) throw Error('маршруты узла '+node+' разошлись с src/pages: '+bedy.join('; '))
  const hash=createHash('sha256')
  const {statSync}=await import('node:fs')
  for(const f of files) if(statSync(root+'/'+f).isFile()) hash.update(f+'\0').update(createHash('sha256').update(readFileSync(root+'/'+f)).digest())
  // Never erase a published release. dist is a local build directory only.
  rmSync(out,{recursive:true,force:true})
  cpSync(root,out,{recursive:true})
  console.log(node,pages.length,hash.digest('hex'))
} finally { rmSync(tmp,{recursive:true,force:true}) }
