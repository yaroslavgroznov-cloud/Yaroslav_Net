// Четыре забавы двора. Партию они не решают: удача приносит одну доску за поколение.
import {W,H,rnd,pick,metre} from './live.js'
export const goals=[[150,350,650],[150,350,600],[150,350,600],[150,350,600]]
const TIME=50
function base(kit,hud,finish){
  const g={score:0,combo:0,lives:5,left:TIME,paused:false,note:[],
    add(points,x,y){
      g.combo++
      const gain=points*Math.min(5,1+Math.floor(g.combo/4))
      g.score+=gain
      g.note.push({x,y,t:.9,text:'+'+gain})
    },
    miss(){ g.combo=0 },
    hurt(){ g.lives--; g.combo=0; kit.ring('bad') },
    tick(dt){
      if(g.paused||g.ended) return false
      g.left-=dt
      if(g.left<=0||g.lives<=0){ g.ended=true; kit.ring('end'); finish(g.score) }
      for(const p of g.note){ p.t-=dt; p.y-=60*dt }
      g.note=g.note.filter(p=>p.t>0)
      hud(g)
      return !g.ended
    },
    pause(){ g.paused=true; hud(g) },
    level:()=>1+(TIME-g.left)/TIME,
    over(){
      const {ctx}=kit
      ctx.save()
      ctx.font='600 38px House, Georgia, serif'
      ctx.textAlign='center'
      ctx.lineWidth=6
      ctx.strokeStyle='#2a1206'
      ctx.fillStyle='#ffe3a0'
      for(const p of g.note){ ctx.globalAlpha=Math.min(1,p.t*2); ctx.strokeText(p.text,p.x,p.y); ctx.fillText(p.text,p.x,p.y) }
      ctx.restore()
    }}
  return g
}
function aim(kit,r=26){
  const {ctx,pointer:p}=kit
  ctx.save()
  ctx.strokeStyle='#fff'
  ctx.shadowColor='#000'
  ctx.shadowBlur=5
  ctx.lineWidth=3
  ctx.beginPath()
  ctx.arc(p.x,p.y,r,0,7)
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ ctx.moveTo(p.x+a*r*.6,p.y+b*r*.6); ctx.lineTo(p.x+a*r*1.45,p.y+b*r*1.45) }
  ctx.stroke()
  ctx.restore()
}
const hit=(b,p,m=0)=>b&&p.x>b.x-m&&p.x<b.x+b.w+m&&p.y>b.y-m&&p.y<b.y+b.h+m

// Весна. Дети прячутся, выглядывают на миг; щёлкни, пока видно. Курицу не трогать.
function seek(kit,hud,finish){
  const g=base(kit,hud,finish),{ctx,pointer}=kit
  // окно видимости [x,y,w,h], опора фигуры, рост, сторона выезда
  const holes=[
    {clip:[396,300,240,420],x:440,y:650,h:225,dx:-150},
    {clip:[546,238,66,72],x:580,y:430,h:190,dy:120},
    {clip:[718,238,60,72],x:748,y:430,h:190,dy:120},
    {clip:[380,200,190,212],x:520,y:520,h:210,dy:150,flip:true},
    {clip:[1332,250,100,230],x:1362,y:478,h:150,dx:-90},
    {clip:[1200,100,228,400],x:1405,y:478,h:150,dx:90,flip:true},
    {clip:[0,0,W,H],x:180,y:960,h:380,dy:330},
    {clip:[0,0,W,H],x:1330,y:960,h:380,dy:330,flip:true},
    {clip:[0,0,W,H],x:820,y:980,h:380,dy:340},
  ]
  const list=[]
  let wait=.4
  g.update=dt=>{
    if(!g.tick(dt)) return
    if((wait-=dt)<0&&list.length<3){
      const open=holes.filter(h=>!list.some(p=>p.hole===h))
      const hole=pick(open)
      list.push({hole,kind:Math.random()<.17?'kura':pick(['dev1','mal1','dev1','mal1','kot0']),t:0,stay:1.75/g.level(),found:0})
      wait=rnd(.35,.95)/g.level()
    }
    for(const p of [...list]){
      p.t+=dt
      if(p.found) p.found+=dt
      if(p.t>p.stay+.5||p.found>.45){
        if(!p.found&&p.kind!=='kura') g.miss()
        list.splice(list.indexOf(p),1)
      }
    }
  }
  const out=p=>Math.min(1,p.t/.22,Math.max(0,(p.stay+.5-p.t)/.25))
  g.draw=()=>{
    for(const p of list){
      const h=p.hole,k=1-out(p),small=/kura|kot/.test(p.kind)
      ctx.save()
      ctx.beginPath()
      ctx.rect(...h.clip)
      ctx.clip()
      const y=h.y-(small&&h.dy?h.h*.42:0)
      p.box=kit.sprite(p.kind,h.x+(h.dx||0)*k,y+(h.dy||0)*k-(p.found?Math.sin(p.found*7)*26:0),small?h.h*.52:h.h,{flip:!!h.flip})
      const [cx,cy,cw,ch]=h.clip,b=p.box,x=Math.max(b.x,cx),t=Math.max(b.y,cy)
      p.box={x,y:t,w:Math.max(0,Math.min(b.x+b.w,cx+cw)-x),h:Math.max(0,Math.min(b.y+b.h,cy+ch)-t)}
      ctx.restore()
    }
    aim(kit,20)
  }
  g.down=()=>{
    if(g.paused){ g.paused=false; return }
    const p=[...list].reverse().find(p=>!p.found&&out(p)>.25&&hit(p.box,pointer,14))
    if(!p){ g.miss(); kit.burst(pointer.x,pointer.y,'grass',5); return }
    p.found=.01
    if(p.kind==='kura'){ g.hurt(); return }
    g.add(p.kind==='kot0'?20:10,pointer.x,pointer.y-30)
    kit.burst(pointer.x,pointer.y,'petal',14)
    kit.ring('catch')
  }
  return g
}
// Лето. Струёй из ведра отгони галок от яблони. Хозяйку не облей.
function birds(kit,hud,finish,tree){
  const g=base(kit,hud,finish),{ctx,pointer}=kit
  const flock=[],water=[]
  let wait=.3,drip=0,mother=null,next=9
  g.update=dt=>{
    if(!g.tick(dt)) return
    if((wait-=dt)<0){
      const left=Math.random()<.5
      flock.push({x:left?-80:W+80,y:rnd(60,430),gx:rnd(660,940),gy:rnd(190,420),v:rnd(190,260)*g.level(),wet:0,a:rnd(0,7),state:'come'})
      wait=rnd(.7,1.35)/g.level()
    }
    if((next-=dt)<0&&!mother){ mother={x:-90,wet:0}; next=rnd(9,14) }
    if(mother){ mother.x+=150*dt; mother.step=(mother.x+100)/52; if(mother.x>W+90) mother=null }
    if(pointer.down&&(drip-=dt)<0){
      drip=.028
      const d=Math.hypot(pointer.x-800,pointer.y-760),time=.16+d/2600
      water.push({x0:800+rnd(-6,6),y0:745,x1:pointer.x+rnd(-20,20),y1:pointer.y+rnd(-20,20),t:0,time,arc:40})
      if(Math.random()<.25) kit.ring('water')
    }
    for(const w of [...water]){
      w.t+=dt
      if(w.t<w.time) continue
      water.splice(water.indexOf(w),1)
      kit.burst(w.x1,w.y1,'water',2)
      for(const b of flock) if(b.state!=='flee'&&Math.hypot(b.x-w.x1,b.y-w.y1)<64&&(b.wet+=1)>=4){
        g.add(b.state==='carry'?20:10,b.x,b.y-40)
        if(b.state==='carry') kit.burst(b.x,b.y,'spark',8)
        b.state='flee'
        kit.ring('caw')
      }
      if(mother&&!mother.wet&&Math.abs(mother.x-w.x1)<60&&w.y1>440&&w.y1<740){ mother.wet=1; g.hurt() }
    }
    for(const b of [...flock]){
      b.a+=dt*(b.state==='flee'?22:12)
      const away=b.state!=='come',tx=away?(b.x<800?-200:W+200):b.gx,ty=away?-60:b.gy
      const d=Math.hypot(tx-b.x,ty-b.y),v=b.v*(b.state==='flee'?2.2:1)
      b.dir=tx>b.x?1:-1
      b.x+=(tx-b.x)/d*Math.min(d,v*dt)
      b.y+=(ty-b.y)/d*Math.min(d,v*dt)+Math.sin(b.a*.5)*22*dt
      if(!away&&d<14){ b.state='carry'; kit.ring('caw') }
      if(away&&(b.x<-110||b.x>W+110||b.y<-50)){
        if(b.state==='carry') g.hurt()
        flock.splice(flock.indexOf(b),1)
      }
    }
  }
  g.draw=()=>{
    kit.shade(800,690,300)
    ctx.drawImage(tree,500,95,600,600)
    if(mother){
      kit.shade(mother.x,700,150)
      kit.sprite('mama'+(mother.wet?1:Math.floor(mother.step)%2),mother.x,702,300)
      if(mother.wet){ mother.wet-=.01; if(Math.random()<.4) kit.burst(mother.x+rnd(-40,40),rnd(440,600),'water',1) }
    }
    for(const b of flock){
      const wing=Math.sin(b.a)>0?'gal0':'gal1'
      kit.sprite(wing,b.x,b.y,wing==='gal0'?112:88,{flip:b.dir<0,centre:true})
      if(b.state==='carry') kit.sprite('yabloko',b.x+b.dir*46,b.y+24,30,{centre:true})
    }
    ctx.save()
    ctx.fillStyle='#d3edffd5'
    for(const w of water){
      const p=kit.flight(w)
      ctx.beginPath()
      ctx.arc(p.x,p.y,9-5*w.t/w.time,0,7)
      ctx.fill()
    }
    ctx.restore()
    kit.sprite('vedro',800,815,150,{flip:pointer.x<800,angle:(pointer.x-800)/2600})
    aim(kit)
  }
  g.down=()=>{ g.paused=false }
  return g
}
// Осень. Корзина ходит за мышью: красное яблоко, золотое втрое, осиное гнездо мимо.
function apples(kit,hud,finish,tree){
  const g=base(kit,hud,finish),{ctx,pointer}=kit
  const falling=[]
  let wait=.5,x=800,shake=0,full=0
  g.update=dt=>{
    if(!g.tick(dt)) return
    x+=(Math.min(1500,Math.max(100,pointer.x))-x)*Math.min(1,dt*16)
    shake=Math.max(0,shake-dt)
    if((wait-=dt)<0){
      const r=Math.random(),a=rnd(0,Math.PI*2),k=Math.sqrt(Math.random())
      falling.push({kind:r<.13?'osy':r<.24?'zoloto':'yabloko',x:800+Math.cos(a)*k*560,y:250+Math.sin(a)*k*150,vy:0,hang:.55,spin:rnd(-3,3),angle:0,drift:rnd(-60,60)})
      wait=rnd(.42,.95)/g.level()
    }
    for(const f of [...falling]){
      if((f.hang-=dt)>0) continue
      f.vy+=(f.kind==='zoloto'?620:430)*g.level()*dt
      f.y+=f.vy*dt
      f.x+=f.drift*dt
      f.angle+=f.spin*dt
      if(f.y>650&&f.y<735&&Math.abs(f.x-x)<98){
        falling.splice(falling.indexOf(f),1)
        if(f.kind==='osy'){ g.hurt(); shake=.6 }
        else{ g.add(f.kind==='zoloto'?30:10,x,630); full=Math.min(9,full+1); kit.ring(f.kind==='zoloto'?'gold':'catch'); if(f.kind==='zoloto') kit.burst(x,660,'spark',14) }
      }else if(f.y>785){
        falling.splice(falling.indexOf(f),1)
        if(f.kind!=='osy'){ g.miss(); kit.burst(f.x,775,'leaf',7) }
      }
    }
  }
  g.draw=()=>{
    kit.shade(800,700,520)
    ctx.drawImage(tree,150,-55,1300,790)
    const low=falling.filter(f=>f.y<=690)
    for(const f of low){
      const nudge=f.hang>0?Math.sin(f.hang*50)*4:0
      kit.sprite(f.kind,f.x+nudge,f.y,f.kind==='osy'?104:62,{centre:true,angle:f.kind==='osy'?nudge*.03:f.angle})
    }
    const wobble=shake?Math.sin(shake*50)*.08:0
    kit.shade(x,782,250)
    for(let i=0;i<full;i++) kit.sprite(i%4===3?'zoloto':'yabloko',x-72+(i%5)*36,692-Math.floor(i/5)*20,50,{centre:true})
    kit.sprite('korzina',x,790,136,{angle:wobble})
    for(const f of falling.filter(f=>f.y>690)) kit.sprite(f.kind,f.x,f.y,62,{centre:true,angle:f.angle})
    if(shake) kit.sprite('osy',x,600,90,{centre:true,alpha:shake})
  }
  g.down=()=>{ g.paused=false }
  return g
}
// Зима. Снежки: целься и бросай, летящий снежок сбей или укройся.
function snow(kit,hud,finish){
  const g=base(kit,hud,finish),{ctx,pointer}=kit
  const forts=[{x:560,y:610},{x:1230,y:600},{x:890,y:560},{x:330,y:735},{x:1010,y:745}].map((f,i)=>({...f,state:'down',t:.6+i*1.1,rise:0,kind:'zmal'}))
  const mine=[],theirs=[],splats=[],bonus=[]
  let reload=0,man=0,gold=12
  g.ammo=6
  g.shield=false
  g.update=dt=>{
    if(!g.tick(dt)) return
    if(g.ammo<6&&(reload+=dt)>(g.shield?.22:.5)){ g.ammo++; reload=0 }
    man=Math.max(0,man-dt)
    if((gold-=dt)<0){ bonus.push({x:-40,y:300,t:0}); gold=rnd(12,17) }
    for(const b of [...bonus]){ b.t+=dt; b.x+=430*dt; b.y=330-Math.sin(b.t*1.5)*180; if(b.x>W+60) bonus.splice(bonus.indexOf(b),1) }
    for(const f of forts){
      f.t-=dt
      const up=f.state!=='down'
      f.rise+=((up?1:0)-f.rise)*Math.min(1,dt*11)
      if(f.t>0) continue
      if(f.state==='down'){ f.state='up'; f.kind=pick(['zmal','zdev','zmal','zdev','zded']); f.t=rnd(.35,.8)/g.level() }
      else if(f.state==='up'){ f.state='aim'; f.t=.9/g.level() }
      else if(f.state==='aim'){
        theirs.push({x0:f.x-50,y0:f.y-230,x1:rnd(560,1040),y1:rnd(420,600),t:0,time:1.7/g.level(),arc:120})
        kit.ring('throw')
        f.state='rest'
        f.t=.35
      }else{ f.state='down'; f.t=rnd(1.3,3.4)/g.level() }
    }
    for(const b of [...theirs]){
      b.t+=dt
      if(b.t<b.time) continue
      theirs.splice(theirs.indexOf(b),1)
      if(g.shield){ kit.burst(b.x1,640,'snow',20); kit.ring('splat'); continue }
      g.hurt()
      splats.push({x:b.x1,y:b.y1,t:2.4,seed:Array.from({length:22},()=>{const d=rnd(50,210);return [rnd(0,7),d,Math.max(5,52-d*.22+rnd(-6,6))]})})
    }
    for(const b of [...mine]){
      b.t+=dt
      if(b.t<b.time) continue
      mine.splice(mine.indexOf(b),1)
      const p={x:b.x1,y:b.y1}
      const gift=bonus.find(o=>Math.hypot(o.x-p.x,o.y-p.y)<62)
      const f=[...forts].sort((a,c)=>c.y-a.y).find(f=>f.state!=='down'&&f.state!=='hit'&&hit(f.box,p,6)&&p.y<f.y-70)
      kit.burst(p.x,p.y,'snow',16)
      kit.ring('splat')
      if(gift){ bonus.splice(bonus.indexOf(gift),1); g.left+=5; g.add(20,p.x,p.y); kit.ring('gold'); kit.burst(p.x,p.y,'spark',16) }
      else if(f){ g.add((f.kind==='zded'?20:10)+(f.state==='aim'?5:0),f.x,f.y-250); f.state='hit'; f.t=.65 }
      else if(!man&&Math.hypot(1384-p.x,440-p.y)<75){ man=1.2; g.add(5,1384,330) }
      else g.miss()
    }
    for(const p of splats) p.t-=dt
    while(splats[0]?.t<=0) splats.shift()
  }
  g.draw=()=>{
    kit.shade(1384,500,120)
    kit.sprite('snegovik',1384,505,190,{angle:man?Math.sin(man*22)*man*.12:0})
    for(const f of [...forts].sort((a,b)=>a.y-b.y)){
      const h=metre(f.y)*1.36*(f.kind==='zded'?1.18:1)
      if(f.rise>.04){
        ctx.save()
        ctx.beginPath()
        ctx.rect(f.x-260,f.y-600,520,590)
        ctx.clip()
        const frame=f.state==='hit'?3:f.state==='aim'||f.state==='rest'?1:0
        f.box=kit.sprite(f.kind+frame,f.x,f.y-34+(1-f.rise)*h*.95,h)
        ctx.restore()
      }else f.box=null
      kit.sprite('stena',f.x,f.y+16,metre(f.y)*.74,{flip:f.x>900})
    }
    for(const b of bonus) kit.sprite('zoloto',b.x,b.y,64,{centre:true,angle:b.t*3})
    for(const b of mine){ const p=kit.flight(b),k=b.t/b.time; kit.snowball(p.x,p.y,44-28*k) }
    for(const b of theirs){
      const p=kit.flight(b),k=b.t/b.time
      b.at={x:p.x,y:p.y,r:12+88*k*k}
      kit.snowball(p.x,p.y,b.at.r)
    }
    if(g.shield) for(const [x,k] of [[260,1],[800,0],[1340,1]]) kit.sprite('stena',x,H+70,430,{flip:!!k})
    else{
      for(let i=0;i<g.ammo;i++) kit.snowball(690+i*44,H-32,18)
      aim(kit)
    }
  }
  const over=g.over
  g.over=()=>{
    ctx.save()
    for(const p of splats){
      ctx.globalAlpha=Math.min(.93,p.t)
      ctx.fillStyle='#f6faff'
      ctx.shadowColor='#6d8fc4'
      ctx.shadowBlur=16
      ctx.beginPath()
      ctx.arc(p.x,p.y+(2.4-p.t)*16,68,0,7)
      for(const [a,d,r] of p.seed){ const x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d*.8+(2.4-p.t)*(14+d*.12); ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,7) }
      ctx.fill()
    }
    ctx.restore()
    over()
  }
  g.cover=v=>{ g.shield=v; g.paused=false }
  g.down=()=>{
    if(g.paused){ g.paused=false; return }
    if(g.shield||g.ammo<1) return
    g.ammo--
    kit.ring('throw')
    const p={x:pointer.x,y:pointer.y}
    const shot=theirs.find(b=>b.at&&Math.hypot(b.at.x-p.x,b.at.y-p.y)<b.at.r+34)
    if(shot){
      theirs.splice(theirs.indexOf(shot),1)
      kit.burst(shot.at.x,shot.at.y,'snow',26)
      kit.ring('splat')
      g.add(15,p.x,p.y)
      return
    }
    mine.push({x0:800+rnd(-60,60),y0:H+30,x1:p.x,y1:p.y,t:0,time:.34,arc:60})
  }
  return g
}
export const games=[seek,birds,apples,snow]
