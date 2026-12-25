const photos = ['spring','summer','autumn','winter']
const trees = ['bloom','leaf','apple','bare']
const images = new Map()
export const positions = [23,49,79]
function asset(name){
  if(!images.has(name)){
    const img = new Image()
    img.src='/garden/'+name+'.webp'
    images.set(name,img)
  }
  return images.get(name)
}
export function season(s){
  if(s.stage==='winter') return 3
  if(s.turn===12) return 2
  return s.turn%3
}
export async function paint(canvas,s){
  const n=season(s)
  const bg=asset(photos[n])
  const tree=asset(trees[n])
  const ctx=canvas.getContext('2d')
  const revision=String(Number(canvas.dataset.version||0)+1)
  canvas.dataset.version=revision
  await Promise.all([bg.decode(),tree.decode()])
  if(canvas.dataset.version!==revision) return
  ctx.drawImage(bg,0,0,1600,800)
  if(s.site===null) return
  const x=positions[s.site]*16
  const height=125+Math.min(4,s.turn/3)*94+s.stats[0]*15
  const y=[705,645,687][s.site]
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,.23)
  const shadow=ctx.createRadialGradient(0,0,0,0,0,height*.57)
  shadow.addColorStop(0,'#25190ac9')
  shadow.addColorStop(1,'#29180300')
  ctx.fillStyle=shadow
  ctx.fillRect(-height,-height,height*2,height*2)
  ctx.restore()
  ctx.drawImage(tree,x-height/2,y-height,height,height)
}
