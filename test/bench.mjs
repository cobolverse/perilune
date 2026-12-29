import {readFileSync} from 'node:fs'
import {craft,missions,variant} from '../src/flight.mjs'
export const sources = {
  guide:readFileSync('cobol/guide.cob','utf8'),
  step:readFileSync('cobol/step.cob','utf8'),
  copy:readFileSync('cobol/flight.cpy','utf8')
}
const computer = craft(sources)
for (const {name,start} of missions) {
  const {frames,last,steps} = computer.simulate(start)
  console.log(name,steps,last.map(x=>x.toFixed(2)))
  console.table(frames.filter((_,i)=>i%120===0).map(row=>[0,1,2,3,9,10].map(k=>+row[k].toFixed(1))))
  const outcomes = {}
  console.time('Trials')
  for (let i=0;i<100;i++) {
    const f = computer.simulate(variant(start,i),null,0,false).last[11]
    outcomes[f]=(outcomes[f]||0)+1
  }
  console.timeEnd('Trials')
  console.log(outcomes)
}
