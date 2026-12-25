import {t} from './words.js'
import {chapter, choices, needs, play, replay, checkpoint, loss} from './rules.js'
import {paint, season, positions} from './scene.js'

const $=selector=>document.querySelector(selector)
const key='groznov.orchard.v1'
const fresh=()=>({seed:0,moves:[]})
let save=fresh()
let writable=true
try{
  const raw=localStorage.getItem(key)
  if(raw){
    const stored=JSON.parse(raw)
    replay(stored)
    save=stored
  }
}catch{ writable=false }
const text=(parent,tag,value,cls='')=>{
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=value
  parent.append(el)
  return el
}
function button(parent,label,run,detail='',cls=''){
  const b=text(parent,'button',label,cls)
  if(detail)text(b,'small',detail)
  b.onclick=run
  return b
}
function download(blob,name){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function update(next,focus=false){
  const s=replay(next)
  save=next
  if(writable){
    try{localStorage.setItem(key,JSON.stringify(save))}
    catch{writable=false}
  }
  $('#saved').textContent=writable?t.saved:t.unsaved
  render(s)
  if(focus){
    $('#panel h2').focus({preventScroll:true})
    if(matchMedia('(max-width:920px)').matches) $('#stats').scrollIntoView({block:'start'})
  }
}
function label(a,c){
  const i=Number(a.at(-1))
  if(a.startsWith('plant'))return t.site[i]
  if(a.startsWith('build'))return t.building[i]
  if(a.startsWith('teach'))return t.stat[i]
  if(a.startsWith('frame'))return t.endings[i]
  if(a==='note0')return t.public[c]
  if(a==='note1')return t.sealed
  return t[a]
}
function diff(s,next){
  return next.stats.map((n,i)=>{
    const d=n-s.stats[i]
    return d?(d>0?'+':'')+d+' '+t.stat[i]:''
  }).filter(Boolean).join(' · ')
}
function chronicle(s){
  const lines=[]
  if(s.site!==null) lines.push(t.site[s.site])
  s.years.forEach((year,i)=>{
    const c=Math.floor(i/3)
    if(i%3===0) lines.push(t.chapter[c])
    const jobs=year.work.map(job=>t[job]).join(' · ')
    lines.push(t.season[i%3]+' — '+jobs)
    if(year.work.includes('note')){
      const note=s.notes.find(n=>n.chapter===c)
      if(!note.sealed) lines.push('✦ '+t.public[c])
    }
  })
  if(s.buildings.length) lines.push(s.buildings.map(i=>t.building[i]).join(' · '))
  if(s.stage==='end')lines.push(t.scene[s.ending])
  return lines
}
const gifts=[]
async function souvenirs(s,actions){
  const canvas=document.createElement('canvas')
  canvas.width=1600
  canvas.height=800
  await paint(canvas,s)
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#26150deb'
  ctx.fillRect(0,700,1600,100)
  ctx.fillStyle='#ffe5b0'
  ctx.font='44px House, serif'
  ctx.fillText(t.title+'   ·   '+t.endings[s.ending],42,765,1100)
  ctx.font='26px House, serif'
  ctx.fillText(t.fiction,1210,760,360)
  function gift(label,blob,name,cls=''){
    if(!actions.isConnected)return
    const link=text(actions,'a',label+' ↓',cls)
    link.download=name
    link.href=URL.createObjectURL(blob)
    gifts.push(link.href)
  }
  gift(t.card,await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93)),'sad.jpg','main')
  const page=document.implementation.createHTMLDocument(t.title)
  page.documentElement.lang=document.documentElement.lang
  page.head.insertAdjacentHTML('afterbegin','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">')
  page.body.style.cssText='margin:auto;padding:1rem;max-width:48rem;background:#f8efdd;color:#422817;font:1.2rem Georgia,serif'
  const picture=text(page.body,'img','')
  picture.src=canvas.toDataURL('image/jpeg',.9)
  picture.alt=t.title
  picture.style.width='100%'
  for(const line of chronicle(s)) text(page.body,t.chapter.includes(line)?'h2':'p',line)
  text(page.body,'small',t.fiction)
  gift(t.download,new Blob(['<!doctype html>',page.documentElement.outerHTML],{type:'text/html'}),'sad.html')
}
function render(s){
  for(const url of gifts.splice(0)) URL.revokeObjectURL(url)
  const panel=$('#panel'), spots=$('#spots'),stats=$('#stats'),forecast=$('#forecast'),book=$('#book div')
  for(const el of [panel,spots,stats,forecast,book]) el.replaceChildren()
  const c=Math.min(3,chapter(s))
  const final=s.turn===12
  const winter=s.stage==='winter'
  const phase=season(s)
  const years=final?100:winter?25*c:25*c+[1,12,24][phase]
  $('#year').textContent=t.year+' '+years+' / 100  ·  '+t.season[phase]
  paint($('canvas'),s).catch(()=>$('#offline').textContent=t.online)
  s.stats.forEach((v,i)=>{
    const box=text(stats,'div',t.stat[i])
    text(box,'strong',v+' / '+(i===3?5:6))
    const meter=text(box,'meter','')
    meter.max=i===3?5:6
    meter.value=v
    meter.setAttribute('aria-label',t.stat[i])
  })
  if(!final){
    const penalty=loss(s)
    text(forecast,'b',t.weather[s.weather[s.turn]]+' · '+(penalty?'−'+penalty[1]+' '+t.stat[penalty[0]]:t.safe))
    if(s.turn<11)text(forecast,'span',t.next+' · '+t.weather[s.weather[s.turn+1]])
  }
  $('#inventory').textContent=[s.site!==null?t.site[s.site]+' · '+t.benefit[s.site]:'',
    ...s.buildings.map(i=>t.building[i]),s.skill!==null?t.skill+' +1 '+t.stat[s.skill]:'',t.book+' '+s.notes.length+'/4'].filter(Boolean).join('  •  ')
  const ready=needs(s)
  const won=ready.every(Boolean)
  text(panel,'div',['I','II','III','IV'][c]+'  ·  '+t.chapter[c],'eyebrow')
  const title=final?(s.stage==='frame'?t.frame:won?t.win:t.dinner):winter?t.season[3]:s.stage==='plant'?t.plant:t.work+'  '+s.work.length+'/2'
  text(panel,'h2',title).tabIndex=-1
  if(final){
    if(s.stage==='end'){
      text(panel,'p',t.scene[s.ending])
      if(s.notes.length===4)text(panel,'p',t.twist)
    }
    if(!won)text(panel,'p',t.missing+' · '+[...t.stat.slice(0,3).map(x=>x+' ≥ 3'),t.build,t.book+' ≥ 3'].filter((_,i)=>!ready[i]).join(', '))
  }else{
    text(panel,'p',s.stage==='plant'?t.intro:winter?t.winter:t.story[c])
    if(s.work.length)text(panel,'small',s.work.map(j=>'✓ '+t[j]).join(' · '))
  }
  const actions=text(panel,'div','')
  actions.id='actions'
  for(const a of choices(s)){
    const next=play(s,a)
    const i=Number(a.at(-1))
    const move=()=>update({seed:save.seed,moves:[...save.moves,a]},true)
    let hint=diff(s,next)
    if(a.startsWith('plant')){
      hint=t.benefit[i]
      const pin=button(spots,t.site[i],move)
      pin.style.left=positions[i]+'%'
      pin.title=hint
    }
    if(a.startsWith('build'))hint=t.effect[i]+' · '+hint
    if(a.startsWith('note'))hint=t.note
    if(a==='help') hint=t.safe
    if(a==='lamp'&&!hint)hint=t.season[season(next)]
    const b=button(actions,label(a,c),move,hint,a==='lamp'||final?'main':'')
    b.dataset.move=a
  }
  if(s.work.length)button(panel,'↶  '+t.undo,()=>update({...save,moves:save.moves.slice(0,-1)},true))
  if(s.stage==='end'){
    souvenirs(s,actions).catch(error=>{
      console.error('Souvenir',String(error))
      text(actions,'p',t.online)
    })
    const link=text(panel,'a',t.rod)
    link.href=(document.documentElement.dataset.code==='en'?'':'/'+document.documentElement.dataset.code)+'/rod'
    text(panel,'small',t.fiction)
  }
  for(const line of chronicle(s))text(book,t.chapter.includes(line)?'h3':'p',line)
  for(let i=0;i<=c;i++){
    const pos=checkpoint(save.moves,i)
    if(pos<save.moves.length)button(book,t.rewind+' '+(i+1),()=>{
      if(confirm(t.confirm))update({...save,moves:save.moves.slice(0,pos)},true)
    })
  }
  if(final)$('#book').open=true
}
$('#rules summary').textContent=t.rules
$('#rules p').textContent=t.goal+' '+t.guide
$('#book summary').textContent=t.book
$('#save').textContent=t.save
$('#save').onclick=()=>download(new Blob([JSON.stringify(save)],{type:'application/json'}),'sad.json')
$('#load').textContent=t.load
$('#load').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    if(file.size>4096)throw Error()
    const {moves,seed}=JSON.parse(await file.text())
    replay({moves,seed})
    if(!save.moves.length||confirm(t.confirm))update({moves,seed})
  }catch{alert(t.invalid)}
}
$('#again').textContent=t.again
$('#again').onclick=()=>{
  if(!save.moves.length||confirm(t.confirm)){
    $('#book').open=false
    update({seed:1+Math.floor(Math.random()*7),moves:[]})
    scrollTo(0,0)
  }
}
$('#offline').textContent=t.online
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sad-sw.js',{scope:location.pathname})
    .then(()=>navigator.serviceWorker.ready)
    .then(()=>$('#offline').textContent=t.offline)
    .catch(()=>$('#offline').textContent=t.online)
}
update(save)
