// Звук собран на месте из шума и тонов: файлов нет, без сети работает. Включает его сам гость.
let ctx=null
let on=false
export const sounding=()=>on
export function sound(value){
  on=value
  if(on){
    ctx??=new AudioContext()
    ctx.resume()
  }
}
function tone(from,to,length,volume=.12,type='sine',delay=0){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
  o.type=type
  o.frequency.setValueAtTime(from,t)
  o.frequency.exponentialRampToValueAtTime(to,t+length)
  g.gain.setValueAtTime(volume,t)
  g.gain.exponentialRampToValueAtTime(.0001,t+length)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t+length)
}
function hiss(length,frequency,volume=.2){
  const size=Math.ceil(ctx.sampleRate*length),buffer=ctx.createBuffer(1,size,ctx.sampleRate),data=buffer.getChannelData(0)
  for(let i=0;i<size;i++) data[i]=(Math.random()*2-1)*(1-i/size)**2
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
  source.buffer=buffer
  filter.type='bandpass'
  filter.frequency.value=frequency
  g.gain.value=volume
  source.connect(filter).connect(g).connect(ctx.destination)
  source.start()
}
const kinds={
  throw:()=>hiss(.16,1500,.16),
  splat:()=>{hiss(.22,600,.5);tone(170,70,.12,.12)},
  catch:()=>tone(330,660,.12,.1,'triangle'),
  gold:()=>{tone(660,990,.12,.1,'triangle');tone(990,1320,.18,.08,'triangle',.1)},
  bad:()=>tone(220,90,.28,.14,'sawtooth'),
  water:()=>hiss(.12,2600,.09),
  caw:()=>tone(620,380,.2,.05,'sawtooth'),
  work:()=>{hiss(.07,900,.3);tone(440,520,.1,.06,'triangle',.12)},
  end:()=>[392,494,587,784].forEach((f,i)=>tone(f,f,.4,.08,'triangle',i*.13)),
}
export function play(name){ if(on&&ctx) kinds[name]?.() }
