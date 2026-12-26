// A save is a replayable list of choices. No private family information.
export const chapter = s => Math.floor(s.turn / 3)
export const needs = s => [s.stats[0]>=3, s.stats[1]>=3, s.stats[2]>=3, s.buildings.length>0, s.notes.length>=3]
export function start(seed=0) {
  const weather = [0,1,0, 2,0,3, 4,5,1, 3,1,0]
  for(let i=1;i<=3;i++) if(seed & (1<<(i-1))){
    const j=i*3
    ;[weather[j],weather[j+1]]=[weather[j+1],weather[j]]
  }
  return {turn:0,stage:'plant',stats:[1,1,1,2],site:null,work:[],buildings:[],
    notes:[],fun:[],skill:null,weather,years:[],ending:null}
}
export function loss(s){
  const event=s.weather[s.turn]
  if(s.work.includes('help') || !event) return null
  if(event===1 && (s.site===0 || s.buildings.includes(0))) return null
  if(event===3 && s.buildings.includes(1)) return null
  if(event===4 && s.site===1) return null
  const index=[null,0,3,1,0,2][event]
  return [index,Math.min(s.stats[index],event===2?2:1)]
}
export function choices(s){
  const three=[0,1,2]
  // «fun» — доска за удачную забаву, одна на поколение. Кнопки нет: ход записывает сама забава.
  const fun=s.turn<12 && s.stats[3]<5 && !s.fun.includes(chapter(s)) ? ['fun'] : []
  if(s.stage==='plant') return three.map(i=>'plant'+i)
  if(s.stage==='winter') return [...three.map(i=>'teach'+i),...fun]
  if(s.stage==='frame') return three.filter(i=>s.stats[i]===Math.max(...s.stats.slice(0,3))).map(i=>'frame'+i)
  if(s.stage==='end') return []
  if(s.work.length===2) return ['lamp',...fun]
  const options=['tend','craft','meet','rest']
  if(loss(s)) options.push('help')
  if(s.stats[3]>=2) for(const i of three) if(!s.buildings.includes(i)) options.push('build'+i)
  if(s.stats[2]>=2 && !s.notes.some(n=>n.chapter===chapter(s))) options.push('note0','note1')
  return [...options.filter(a=>!s.work.includes(a.replace(/\d$/,''))),...fun]
}
export function play(state,action){
  if(!choices(state).includes(action)) throw Error('Invalid move')
  const s=structuredClone(state)
  const change=(i,d)=>s.stats[i]=Math.min(i===3?5:6,Math.max(0,s.stats[i]+d))
  const index=Number(action.at(-1))
  const job=action.replace(/\d$/,'')
  if(job==='plant'){
    s.site=index
    s.stage='work'
    s.work.push('plant')
    change(0,1)
  }else if(job==='teach'){
    s.skill=index
    s.stage='work'
  }else if(job==='fun'){
    s.fun.push(chapter(s))
    change(3,1)
  }else if(job==='frame'){
    s.ending=index
    s.stage='end'
  }else if(job==='lamp'){
    const penalty=loss(s)
    if(penalty) change(penalty[0],-penalty[1])
    s.years.push({work:s.work,penalty})
    s.work=[]
    s.turn++
    if(s.turn%3===0){
      for(let i=0;i<3;i++) if(s.stats[i]>3) change(i,-1)
      if(s.site===2) change(2,1)
      s.stage=s.turn===12?'frame':'winter'
    }
  }else{
    s.work.push(job)
    const i=['tend','craft','meet'].indexOf(job)
    if(i>=0){
      change(i,1+Number(i===s.skill)+Number(i===2&&s.buildings.includes(2)))
      if(i===s.skill) s.skill=null
    }
    if(job==='craft'||job==='rest'||(job==='meet'&&s.stats[0]>=3)) change(3,1)
    if(job==='build'){change(3,-2);s.buildings.push(index)}
    if(job==='note') s.notes.push({chapter:chapter(s),sealed:index===1})
  }
  return s
}
export function replay(save){
  if(!Number.isInteger(save?.seed)||save.seed<0||save.seed>7||!Array.isArray(save.moves)||save.moves.length>44) throw Error('Invalid save')
  return save.moves.reduce(play,start(save.seed))
}
export function checkpoint(moves,generation){
  if(!generation) return 0
  let lamps=0
  return moves.findIndex(a=>a==='lamp' && ++lamps===generation*3)+1
}
