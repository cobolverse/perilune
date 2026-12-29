import test from 'node:test'
import assert from 'node:assert/strict'
import {sources} from '../tools/sources.mjs'
import {craft,missions,variant,limit} from '../src/flight.mjs'

const computer=craft(sources)
const nominal=missions[0].start
test('Both programs are real Wasm with math imports only',()=>{
  for(const binary of [computer.control,computer.physics]){
    assert(WebAssembly.validate(binary.wasm))
    assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(binary.wasm)).map(i=>i.module+'.'+i.name),['math.SIN','math.COS','math.ATAN'])
  }
})
test('Default computer lands on all three pads',()=>{
  for(const {start} of missions){
    const {last,frames}=computer.simulate(start)
    assert.equal(last[11],1)
    assert(last[0]===0&&Math.abs(last[2])<=2.5&&Math.abs(last[3])<=1)
    assert(Math.abs(last[1])<=15&&Math.abs(last[10])<=8)
    frames.slice(1).forEach((s,i)=>{
      assert(s.every(Number.isFinite))
      assert(s[4]<=frames[i][4]&&s[4]>=0)
      assert(Math.abs(s[10]-frames[i][10])<=.60000001)
    })
  }
})
test('Rewind reproduces the suffix exactly and changing thrust branches',()=>{
  const {frames}=computer.simulate(nominal)
  assert.deepEqual(computer.simulate(frames[157],null,157).frames,frames.slice(157))
  assert.equal(computer.simulate(frames[157],[0,0],157).last[11],2)
})
test('Fuel cutoff and lunar free fall',()=>{
  const s=[...nominal];s[4]=0
  const f=computer.simulate(s,[100,0]).frames[1]
  assert.equal(f[4],0);assert.equal(f[9],0)
  assert(Math.abs(f[2]-s[2]+1.62*.05)<1e-12)
})
test('Touchdown boundaries and time limit',()=>{
  const probe=(x,v,angle)=>computer.simulate([.001,x,-1,v,0,8000,45000,0,angle,0,angle,0],[0,angle]).last[11]
  assert.equal(probe(15,0,8),1)
  assert.equal(probe(15.01,0,0),3)
  assert.equal(probe(0,1.01,0),2)
  assert.equal(probe(0,0,8.1),4)
  assert.equal(computer.simulate(nominal,[100,0],limit-1).last[11],5)
})
test('Mutating the stock guidance changes real outcomes',()=>{
  const mutant=craft(sources,sources.guide.replace('0.72','1.80'))
  assert.equal(mutant.simulate(nominal).last[11],2)
  const bad=craft(sources,sources.guide.replace('0.72','-1'))
  assert.equal(bad.simulate(nominal).last[11],6)
})
test('Bad edits fail locally, sensors stay read only',()=>{
  for(const [edit,why] of [['altitude-m','read-only'],['mystery','Unknown field']]){
    assert.throws(()=>craft(sources,sources.guide.replace('compute throttle','compute '+edit)),new RegExp(why))
  }
  assert.throws(()=>craft(sources,sources.guide.replace('goback.', 'perform forever goback.')),/Line /)
})
test('Reproducible dispersion matrix',()=>{
  const counts=missions.map(({start})=>Array.from({length:100},(_,i)=>computer.simulate(variant(start,i),null,0,false).last[11]).filter(k=>k===1).length)
  assert.deepEqual(counts,[100,95,68])
})
