import assert from 'node:assert/strict'
import {test} from 'node:test'
import {start,play,choices,replay,checkpoint,needs,loss} from '../public/garden/rules.js'

const spring='plant2 craft lamp build0 meet lamp note0 craft lamp'.split(' ')
test('first generation matches the approved scenario',()=>{
  const s=replay({seed:0,moves:spring})
  assert.deepEqual(s.stats,[2,3,3,2])
  assert.equal(s.stage,'winter')
  assert.equal(checkpoint(spring,1),9)
  assert.equal(s.notes.length,1)
  assert.deepEqual(loss(s),[3,2])
  assert.throws(()=>play(s,'craft'))
  assert.throws(()=>replay({seed:0,moves:['plant1','craft','craft']}))
  assert.throws(()=>replay({seed:9,moves:[]}))
})
test('reach reunion at every site in all weather schedules',()=>{
  for(let site=0;site<3;site++)for(let seed=0;seed<8;seed++){
    let s=start(seed)
    const moves=[]
    while(s.stage!=='end'){
      const options=choices(s)
      const best=['plant'+site,'lamp','teach0','note1','build0','build1','build2',
        ...['tend','craft','meet'].sort((a,b)=>{
          const list=['tend','craft','meet']
          return s.stats[list.indexOf(a)]-s.stats[list.indexOf(b)]
        })].find(a=>options.includes(a))??options[0]
      moves.push(best)
      s=play(s,best)
    }
    assert.deepEqual(replay({seed,moves}),s)
    assert.equal(s.years.length,12)
    assert(needs(s).every(Boolean),JSON.stringify([seed,site,s.stats,s.notes]))
  }
})
test('a quiet supper is still a complete game',()=>{
  let s=start()
  while(s.stage!=='end') s=play(s,choices(s)[0])
  assert(!needs(s).every(Boolean))
  assert.equal(s.notes.length,0)
  assert.deepEqual(choices(s),[])
})
