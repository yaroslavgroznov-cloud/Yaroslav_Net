// Живой двор: люди, звери, погода и мышь. Правила партии лежат в rules.js и отсюда не меняются.
import frames from './people.js'
import {asset,backdrop,drawTree,season,treeBox,treeName} from './scene.js'
import {play as ring} from './sound.js'

export const W=1600,H=800
const calm=matchMedia('(prefers-reduced-motion:reduce)')
export const rnd=(a,b)=>a+Math.random()*(b-a)
export const pick=list=>list[Math.floor(Math.random()*list.length)]
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
// Точек на метр по глубине двора: снято с калитки и колодца на картине.
export const metre=y=>115+(y-460)*.47
const tall={baba:1.58,ded:1.72,mama:1.66,papa:1.78,dev:1.24,mal:1.32,zdev:1.24,zmal:1.32,zded:1.74,zmama:1.66,zpapa:1.8,pes:.66,kot:.4,kura:.42,snegovik:1.45}
const keepers=['dev','mal','mama','papa']
const icons={plant:'🌱',tend:'🌳',craft:'🔨',meet:'🤝',rest:'🪵',help:'❗',build0:'🛢',build1:'🏠',build2:'🪑',note0:'✎',note1:'✉',lamp:'🏮'}
// Где на картине лежит каждое дело: значок и место, к которому подходит хранитель.
const spots={craft:[930,372,930,500],meet:[1384,300,1330,500],rest:[1068,372,1060,500],help:[1240,560,1200,600],
  build0:[462,470,520,520],build1:[1180,455,1150,520],build2:[1015,615,1000,690],note0:[560,330,570,500],note1:[640,440,640,510],lamp:[745,250,740,500]}
export function spot(action,s){
  if(action==='tend'){
    const b=treeBox(s)
    return {x:b.x,y:b.y-b.height*.62,walk:[b.x+(b.x>1200?-90:90),b.y+12],icon:icons.tend}
  }
  const p=spots[action]
  return p&&{x:p[0],y:p[1],walk:[p[2],p[3]],icon:icons[action]}
}

export function yard(canvas,{say,onfail}){
  const ctx=canvas.getContext('2d')
  const pointer={x:800,y:400,vx:0,down:false,inside:false}
  const cam={x:0,y:0}
  let s=null,dark=false,n=0,actors=[],bits=[],balls=[],game=null,keeper=null,arrive=null,last=0,clock=0,raf=0,wind=0
  let day={},dusk={},ready=false

  function tint(img,w,h,snowy=n===3){
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    const x=c.getContext('2d')
    x.drawImage(img,0,0,w,h)
    x.globalCompositeOperation='source-atop'
    x.fillStyle='#0b1440'
    x.globalAlpha=snowy?.17:.33
    x.fillRect(0,0,w,h)
    return c
  }
  // На снегу ночью светлее: лунный тон у зимних фигур свой.
  const nights=new Map()
  function night(turn,img){
    const k=turn===3
    if(!nights.has(k)) nights.set(k,tint(img,img.naturalWidth,img.naturalHeight,k))
    return nights.get(k)
  }
  const people=()=>dark?dusk.people:day.people
  function sprite(name,x,y,height,{flip=false,angle=0,alpha=1,centre=false,target=ctx}={}){
    const f=frames[name]
    const k=height/f[3]
    target.save()
    target.globalAlpha*=alpha
    target.translate(x,y)
    if(angle) target.rotate(angle)
    if(flip) target.scale(-1,1)
    target.drawImage(people(),f[0],f[1],f[2],f[3],-f[2]*k/2,centre?-height/2:-height,f[2]*k,height)
    target.restore()
    return {x:x-f[2]*k/2,y:centre?y-height/2:y-height,w:f[2]*k,h:height}
  }
  function shade(x,y,w){
    ctx.save()
    ctx.fillStyle=n===3&&!dark?'#31508a45':'#180d0655'
    ctx.beginPath()
    ctx.ellipse(x,y,w*.55,w*.13,0,0,7)
    ctx.fill()
    ctx.restore()
  }
  function burst(x,y,kind,count=12){
    if(calm.matches) count=Math.min(count,4)
    const colour={snow:'#fff',leaf:'#d9691d',petal:'#ffdfe6',grass:'#a7b758',water:'#c5e6ff',chip:'#d8a765',spark:'#ffd880'}[kind]
    for(let i=0;i<count;i++) bits.push({x,y,vx:rnd(-190,190),vy:rnd(-290,-60),life:rnd(.35,.9),size:rnd(3,8),colour,g:kind==='spark'?80:620})
  }

  // Люди и звери двора
  function actor(kind,x,y,extra={}){
    return {kind,x,y,tx:x,ty:y,face:1,wait:rnd(.5,4),speed:rnd(62,88),step:0,pose:0,poseT:0,hop:0,...extra}
  }
  const child=a=>/dev|mal/.test(a.kind)
  function free(x,y){
    const b=treeBox(s)
    if(b&&Math.abs(x-b.x)<95&&Math.abs(y-b.y)<38) return false
    if(s.buildings.includes(2)&&Math.abs(x-1015)<215&&y>520&&y<655) return false
    return true
  }
  function place(){
    for(let i=0;i<30;i++){
      const y=rnd(505,752),x=rnd(y<660?455:120,1500)
      if(free(x,y)) return [x,y]
    }
    return [1000,700]
  }
  function cast(){
    const c=Math.min(3,Math.floor(s.turn/3)),winter=n===3
    const lead=(winter?'z':'')+keepers[c]
    const others=(winter?['zded','zmal','zdev','zmama','zpapa']:['baba','mal','ded','mama','dev','papa']).filter(k=>k!==lead)
    const crowd=s.turn===12&&s.stage==='end'?others.length:clamp(1+s.stats[2],2,winter?4:5)
    const old=new Map(actors.map(a=>[a.kind,a]))
    const get=(kind,extra)=>{
      const known=old.get(kind)
      return known?Object.assign(known,extra):actor(kind,...place(),extra)
    }
    const before=keeper
    keeper=get(lead,{lead:true,speed:330})
    if(before&&before!==keeper&&!old.has(lead)) Object.assign(keeper,{x:before.x,y:before.y,tx:before.x,ty:before.y})
    actors=[keeper,...others.slice(0,crowd).map(k=>get(k,{lead:false,speed:child({kind:k})?96:70})),
      get('pes',{speed:250}),get('kot',{speed:110}),...(winter?[]:[get('kura',{speed:46})])]
    if(winter) actors.push(actor('snegovik',640,560,{still:true}))
  }
  const box=a=>{
    const f=frames[pose(a)],h=tall[a.kind]*metre(a.y),w=f[2]*h/f[3]
    return {x:a.x-w/2,y:a.y-h,w,h}
  }
  const inside=(b,p,m=0)=>p.x>b.x-m&&p.x<b.x+b.w+m&&p.y>b.y-m&&p.y<b.y+b.h+m
  const moving=a=>Math.hypot(a.tx-a.x,a.ty-a.y)>5
  function pose(a){
    if(/^z(dev|mal|ded)$/.test(a.kind)) return a.kind+a.pose
    if(a.kind==='kot') return moving(a)?'kot1':'kot0'
    if(a.kind==='pes') return 'pes'+(moving(a)?Math.floor(a.step*2)%2:1)
    if(frames[a.kind]) return a.kind
    return a.kind+(moving(a)?Math.floor(a.step)%2:1)
  }
  function fling(a,target){
    a.pose=2
    a.poseT=.7
    a.next=()=>{
      a.pose=1
      a.poseT=.45
      a.next=()=>{
        const b=box(target),from=box(a)
        balls.push({x0:from.x,y0:from.y+from.h*.15,x1:target.x,y1:b.y+b.h*.45,t:0,time:.55,size:14,target})
        ring('throw')
      }
    }
  }
  function struck(a){
    if(a.kind==='snegovik') a.hop=.5
    else if(/^z(dev|mal|ded)$/.test(a.kind)){ a.pose=3; a.poseT=1; a.next=null }
    else a.hop=.4
    a.tx=a.x
    a.ty=a.y
    a.wait=1.5
  }
  function live(dt){
    for(const a of actors){
      a.hop=Math.max(0,a.hop-dt)
      if(a.poseT>0&&(a.poseT-=dt)<=0){
        a.pose=0
        const f=a.next
        a.next=null
        f?.()
      }
      if(a.still||a.pose) continue
      const d=Math.hypot(a.tx-a.x,a.ty-a.y)
      if(d>5){
        const v=Math.min(d,a.speed*metre(a.y)/160*dt)
        a.x+=(a.tx-a.x)/d*v
        a.y+=(a.ty-a.y)/d*v
        if(Math.abs(a.tx-a.x)>3) a.face=a.tx>a.x?1:-1
        a.step+=v/(metre(a.y)*(a.kind==='pes'?.5:.36))
      }else if(a.lead){
        if(arrive){ const f=arrive; arrive=null; f() }
      }else if((a.wait-=dt)<0){
        a.wait=rnd(2,7)
        const rivals=actors.filter(b=>b!==a&&/^z(dev|mal|ded)$|snegovik/.test(b.kind)&&!b.pose)
        if(n===3&&/^z(dev|mal|ded)$/.test(a.kind)&&Math.random()<.6&&rivals.length) fling(a,pick(rivals))
        else if(a.kind==='kot'&&pointer.inside&&pointer.y>500&&free(pointer.x,pointer.y)){
          a.tx=clamp(pointer.x,60,1540)
          a.ty=clamp(pointer.y,505,752)
        }else [a.tx,a.ty]=place()
      }
    }
  }
  function drawActor(a){
    const h=tall[a.kind]*metre(a.y),go=moving(a)
    const glide=go&&/^z/.test(a.kind)
    const lift=a.hop?Math.sin(a.hop*12)*10:go?Math.abs(Math.sin(a.step*Math.PI))*h*.018:0
    const angle=a.kind==='snegovik'?Math.sin(a.hop*24)*a.hop*.2:glide?Math.sin(a.step*Math.PI)*.05:0
    const hot=pointer.inside&&!game&&a===hovered
    shade(a.x,a.y,h*(a.kind==='pes'?1:.42))
    if(a.lead){
      ctx.save()
      ctx.strokeStyle='#ffd980d0'
      ctx.lineWidth=3
      ctx.beginPath()
      ctx.ellipse(a.x,a.y,h*.27,h*.07,0,0,7)
      ctx.stroke()
      ctx.restore()
    }
    ctx.save()
    if(hot){ ctx.shadowColor='#ffe49a'; ctx.shadowBlur=22 }
    const peck=a.kind==='kura'&&!go?Math.max(0,Math.sin(clock*5))*.12:0
    sprite(pose(a),a.x,a.y-Math.abs(lift),h*(a.pose===2?.77:1),{flip:a.face<0&&a.kind!=='snegovik',angle:angle+peck})
    ctx.restore()
  }

  // Погода: частицы идут за ветром, ветер — за мышью
  function air(dt){
    const event=s&&!game&&s.turn<12&&s.stage!=='winter'?s.weather[s.turn]:0
    wind+=((event===3?260:18)+clamp(pointer.vx,-700,700)*.35-wind)*dt*2
    pointer.vx*=1-Math.min(1,dt*3)
    if(calm.matches) return
    const quota=[26,dark?30:14,34,95][n]+(event===3?50:0)
    if(drift.length<quota) drift.push({x:rnd(-60,W+60),y:rnd(-30,H),z:rnd(.4,1),a:rnd(0,7),fresh:true})
    for(const p of drift){
      p.a+=dt*2
      if(n===1){
        p.x+=Math.cos(p.a*.6)*22*dt+wind*.25*dt
        p.y+=Math.sin(p.a*.9)*20*dt
      }else{
        p.x+=(wind+Math.sin(p.a)*28)*p.z*dt
        p.y+=(n===3?68:52)*p.z*dt
      }
      if(p.y>H+20||p.x<-90||p.x>W+90){ p.y=n===1?rnd(300,760):-20; p.x=rnd(-60,W+60) }
    }
    if(event===2) for(let i=0;i<3;i++) rain.push({x:rnd(-100,W+100),y:-30})
    for(const r of rain){ r.y+=1250*dt; r.x+=wind*dt }
    rain=rain.filter(r=>r.y<H)
  }
  let drift=[],rain=[]
  function drawAir(){
    ctx.save()
    for(const p of drift){
      const z=p.z
      if(n===1){
        if(dark){
          ctx.globalAlpha=.35+.65*Math.abs(Math.sin(p.a*1.4))
          ctx.fillStyle='#e9ff8f'
          ctx.shadowColor='#d8ff60'
          ctx.shadowBlur=14
        }else{ ctx.globalAlpha=.55; ctx.fillStyle='#fff4c4' }
        ctx.beginPath()
        ctx.arc(p.x,p.y,2.6*z,0,7)
        ctx.fill()
        continue
      }
      ctx.globalAlpha=.55+z*.4
      ctx.fillStyle=n===3?'#fff':n===0?'#ffe9ef':['#c94a1c','#e79a24','#a8281a'][Math.floor(p.a*0+p.z*30)%3]
      ctx.save()
      ctx.translate(p.x,p.y)
      ctx.rotate(p.a)
      ctx.beginPath()
      if(n===3) ctx.arc(0,0,4.4*z,0,7)
      else ctx.ellipse(0,0,(n===2?11:7)*z,(n===2?6:4)*z*Math.abs(Math.cos(p.a*.8))+1,0,0,7)
      ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha=.45
    ctx.strokeStyle='#dcecff'
    ctx.lineWidth=2
    ctx.beginPath()
    for(const r of rain){ ctx.moveTo(r.x,r.y); ctx.lineTo(r.x-wind*.02,r.y-26) }
    ctx.stroke()
    ctx.restore()
  }
  function flight(b,size){
    const t=Math.min(1,b.t/b.time)
    return {x:b.x0+(b.x1-b.x0)*t,y:b.y0+(b.y1-b.y0)*t-Math.sin(t*Math.PI)*(b.arc??70),r:size??b.size}
  }
  function snowball(x,y,r){
    ctx.save()
    const g=ctx.createRadialGradient(x-r*.3,y-r*.35,r*.1,x,y,r)
    g.addColorStop(0,'#fff')
    g.addColorStop(1,dark?'#9db5de':'#c3d8f3')
    ctx.fillStyle=g
    ctx.beginPath()
    ctx.arc(x,y,r,0,7)
    ctx.fill()
    ctx.restore()
  }
  let hovered=null
  function frame(now){
    raf=requestAnimationFrame(frame)
    const dt=Math.min(.05,(now-last)/1000||0)
    last=now
    clock+=dt
    if(!ready||!s) return
    const store=dark?dusk:day
    const goal=calm.matches||!pointer.inside?[0,0]:[(pointer.x/W-.5)*-22,(pointer.y/H-.5)*-11]
    cam.x+=(goal[0]-cam.x)*dt*4
    cam.y+=(goal[1]-cam.y)*dt*4
    air(dt)
    if(game) game.update(dt)
    else live(dt)
    ctx.setTransform(1,0,0,1,0,0)
    ctx.drawImage(store.bg,-14+cam.x*.45,-7+cam.y*.45,W+28,H+14)
    ctx.setTransform(1.016,0,0,1.016,cam.x-13,cam.y-6)
    if(game) game.draw()
    else{
      const tree=treeBox(s),things=actors.map(a=>[a.y,()=>drawActor(a)])
      if(tree) things.push([tree.y,()=>{
        if(s.turn<3){ shade(tree.x,tree.y,70); sprite('sazhenec',tree.x,tree.y+6,150+s.stats[0]*16,{angle:Math.sin(clock*1.3)*.012}) }
        else drawTree(ctx,store.tree,tree,Math.sin(clock*.9)*.006+wind*.00004)
      }])
      if(s.buildings.includes(0)) things.push([505,()=>{shade(462,505,100);sprite('bochka',462,508,132)}])
      if(s.buildings.includes(1)) things.push([500,()=>{shade(1180,496,220);sprite('naves',1180,500,215)}])
      if(s.buildings.includes(2)) things.push([640,()=>{shade(1015,632,330);sprite(s.stage==='end'||s.stage==='frame'?'pir':'stol',1015,645,n===3?175:s.stage==='end'?215:180)}])
      things.sort((a,b)=>a[0]-b[0]).forEach(t=>t[1]())
      if(pointer.inside){
        hovered=[...actors].sort((a,b)=>b.y-a.y).find(a=>inside(box(a),pointer))||null
        canvas.style.cursor=hovered?'pointer':'default'
      }
    }
    for(const b of balls){
      b.t+=dt
      const p=flight(b)
      snowball(p.x,p.y,p.r)
      if(b.t>=b.time){
        burst(b.x1,b.y1,'snow',14)
        ring('splat')
        if(b.target) struck(b.target)
        b.done?.()
      }
    }
    balls=balls.filter(b=>b.t<b.time)
    for(const p of bits){
      p.life-=dt
      p.vy+=p.g*dt
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      ctx.globalAlpha=clamp(p.life*2.5,0,1)
      ctx.fillStyle=p.colour
      ctx.beginPath()
      ctx.arc(p.x,p.y,p.size,0,7)
      ctx.fill()
    }
    ctx.globalAlpha=1
    bits=bits.filter(p=>p.life>0)
    drawAir()
    game?.over?.()
    if(talk){
      const b=box(talk.a)
      say(talk.text,(b.x+b.w/2)/W*100,(b.y-8)/H*100)
      if((talk.t-=dt)<0){ talk=null; say('') }
    }
  }
  let talk=null
  function speak(a,text,t=3){ if(text) talk={a,text,t} }

  // Мышь, палец и клавиши
  function locate(e){
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H
    pointer.vx+=(x-pointer.x)*(e.pointerType==='mouse'?1.6:.6)
    pointer.x=(x-cam.x+13)/1.016
    pointer.y=(y-cam.y+6)/1.016
    pointer.inside=true
  }
  canvas.addEventListener('pointermove',locate)
  canvas.addEventListener('pointerleave',()=>{ if(!pointer.down) pointer.inside=false })
  canvas.addEventListener('pointerdown',e=>{
    locate(e)
    pointer.down=true
    if(game){
      canvas.setPointerCapture(e.pointerId)
      e.preventDefault()
      e.button===2?game.cover?.(true):game.down?.()
      return
    }
    if(!s||e.button) return
    const a=[...actors].sort((p,q)=>q.y-p.y).find(a=>inside(box(a),pointer,6))
    if(a) touch(a)
    else if(pointer.x<400&&pointer.y>420&&pointer.y<640){ burst(250,440,n===3?'snow':'water',22); ring('water') }
    else{
      const y=clamp(pointer.y,505,752),x=clamp(pointer.x,y<660?455:80,1530)
      burst(pointer.x,pointer.y,['petal','grass','leaf','snow'][n],9)
      if(!arrive){ keeper.tx=x; keeper.ty=y }
      const dog=actors.find(q=>q.kind==='pes')
      dog.tx=clamp(x+rnd(-120,120),80,1530)
      dog.ty=clamp(y+rnd(-20,40),505,752)
      dog.wait=5
    }
  })
  addEventListener('pointerup',e=>{ pointer.down=false; if(game) e.button===2?game.cover?.(false):game.up?.() })
  canvas.addEventListener('contextmenu',e=>{ if(game) e.preventDefault() })
  addEventListener('keydown',e=>{
    if(!game||e.target.closest('button,input,summary,a')&&(e.key==='Enter'||e.key===' ')) return
    const d={ArrowLeft:[-46,0],ArrowRight:[46,0],ArrowUp:[0,-36],ArrowDown:[0,36]}[e.key]
    if(d){ pointer.x=clamp(pointer.x+d[0],20,1580); pointer.y=clamp(pointer.y+d[1],20,780); pointer.inside=true }
    else if(e.key==='Enter'){ if(!e.repeat){ pointer.down=true; game.down?.() } }
    else if(e.key===' ') game.cover?.(true)
    else return
    e.preventDefault()
  })
  addEventListener('keyup',e=>{
    if(!game) return
    if(e.key===' ') game.cover?.(false)
    if(e.key==='Enter'){ pointer.down=false; game.up?.() }
  })
  let lines={}
  function touch(a){
    const name=a.kind.replace(/^z/,'')
    if(n===3&&!/pes|kot/.test(a.kind)){
      const b=box(a)
      balls.push({x0:800,y0:860,x1:a.x,y1:b.y+b.h*.42,t:0,time:.42,size:20,target:a,done:()=>speak(a,lines.hit,2)})
      ring('throw')
      return
    }
    a.tx=a.x
    a.ty=a.y
    a.wait=4
    a.hop=.5
    a.face=keeper.x>a.x?1:-1
    burst(a.x,box(a).y,'spark',7)
    ring(name==='pes'||name==='kot'?'catch':'work')
    speak(a,lines[name],3.4)
  }

  async function show(state,isDark){
    const first=!s
    const turn=season(state),changed=turn!==n||isDark!==dark||first
    s=state
    if(changed){
      const bg=asset(backdrop(turn,isDark)),tree=asset(treeName(turn)),folk=asset('people')
      try{ await Promise.all([bg.decode(),tree.decode(),folk.decode()]) }
      catch(error){ onfail(error); return }
      if(s!==state) return
      const pack={bg,tree:isDark?tint(tree,800,800,turn===3):tree,people:isDark?night(turn,folk):folk}
      isDark?dusk=pack:day=pack
      if(turn!==n){ drift=[]; rain=[]; balls=[]; talk=null; say('') }
      n=turn
      dark=isDark
      ready=true
    }
    cast()
    if(first) [keeper.x,keeper.y]=[keeper.tx,keeper.ty]=[720,640]
  }
  // Хранитель подходит к месту дела; сам ход записывает play.js.
  function go(action){
    if(calm.matches||!ready||!keeper) return Promise.resolve()
    const p=action.startsWith('plant')?{walk:[[368,512],[784,640],[1264,690]][Number(action.at(-1))]}:spot(action,s)
    if(!p) return Promise.resolve()
    return new Promise(resolve=>{
      const done=()=>{
        clearTimeout(timer)
        arrive=null
        burst(keeper.x+keeper.face*40,keeper.y-40,action==='tend'||action.startsWith('plant')?'grass':action==='lamp'?'spark':'chip',16)
        ring('work')
        keeper.hop=.4
        setTimeout(resolve,240)
      }
      const timer=setTimeout(done,1500)
      ;[keeper.tx,keeper.ty]=[clamp(p.walk[0],80,1520),p.walk[1]]
      keeper.speed=Math.max(330,Math.hypot(keeper.tx-keeper.x,keeper.ty-keeper.y)/1.1)
      arrive=done
    })
  }
  document.addEventListener('visibilitychange',()=>{ last=performance.now(); if(document.hidden) game?.pause?.() })
  raf=requestAnimationFrame(frame)
  return {show,go,speak:l=>{lines=l},
    // Набор для забав: games.js рисует теми же руками, что и двор.
    kit:{ctx,pointer,sprite,shade,burst,snowball,flight,ring,calm,dark:()=>dark,asset,},
    async stage(turn,make){
      if(!make){ game=null; bits=[]; balls=[]; canvas.style.cursor='default'; canvas.style.touchAction=''; const k=s; s=null; n=-1; await show(k,dark); return }
      const keep=s
      await Promise.all([asset(backdrop(turn,dark)).decode(),asset(treeName(turn)).decode(),asset('people').decode()])
      const bg=asset(backdrop(turn,dark)),tree=asset(treeName(turn))
      ;(dark?dusk:day).bg=bg
      ;(dark?dusk:day).tree=dark?tint(tree,800,800,turn===3):tree
      if(dark) dusk.people=night(turn,asset('people'))
      n=turn; drift=[]; rain=[]; balls=[]; bits=[]; talk=null; say(''); s=keep
      canvas.style.touchAction='none'
      canvas.style.cursor='crosshair'
      game=make((dark?dusk:day).tree)
    }}
}
