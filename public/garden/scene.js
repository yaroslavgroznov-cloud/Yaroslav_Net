const photos = ['spring','summer','autumn','winter']
const night = ['spring-n','summer-n','autumn-n','winter']
const day = ['spring','summer','autumn','winter-d']
const trees = ['bloom','leaf','apple','bare']
const images = new Map()
export const positions = [23,49,79]
export function asset(name){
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
export const backdrop = (n,dark) => (dark?night:day)[n]
export const treeName = n => trees[n]
export function treeBox(s){
  if(s.site===null) return null
  const x=positions[s.site]*16
  const height=125+Math.min(4,s.turn/3)*94+s.stats[0]*15
  return {x,y:[705,645,687][s.site],height}
}
export function drawTree(ctx,tree,{x,y,height},sway=0){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,.23)
  const shadow=ctx.createRadialGradient(0,0,0,0,0,height*.57)
  shadow.addColorStop(0,'#25190ac9')
  shadow.addColorStop(1,'#29180300')
  ctx.fillStyle=shadow
  ctx.fillRect(-height,-height,height*2,height*2)
  ctx.restore()
  ctx.save()
  ctx.translate(x,y)
  ctx.transform(1,0,sway,1,0,0)
  ctx.drawImage(tree,-height/2,-height,height,height)
  ctx.restore()
}
// The keepsake postcard: the yard as it stands, without people or particles.
export async function paint(canvas,s){
  const n=season(s)
  const bg=asset(photos[n])
  const tree=asset(trees[n])
  await Promise.all([bg.decode(),tree.decode()])
  const ctx=canvas.getContext('2d')
  ctx.drawImage(bg,0,0,1600,800)
  const box=treeBox(s)
  if(box) drawTree(ctx,tree,box)
}
