import {writeFileSync,readFileSync} from 'node:fs'
import {missions,variant,craft} from '../src/flight.mjs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {sources} from './sources.mjs'

// Generate an independent COBOL caller for the same initial vectors.
const trials = missions.flatMap(({start})=>[start,variant(start,0),variant(start,99)])
let driver = `identification division.
program-id. reference-test.
data division.
working-storage section.
copy flight.
01 dt-count pic 9(5).
procedure division.\n`
const keys = [...sources.copy.matchAll(/05\s+([\w-]+)\s+COMP-2/gi)].map(m=>m[1])
for (const trial of trials) {
  trial.forEach((v,i)=>driver+='move '+(+v.toFixed(8))+' to '+keys[i]+'\n')
  driver+=`perform varying dt-count from 1 by 1 until dt-count > 3600
    call "guidance" using flight-data
    call "dynamics" using flight-data
    display altitude-m " " offset-m " " vertical-v " " lateral-v
            " " fuel-kg " " burn-pct " " angle-deg " " ground-flag
    if ground-flag > 0 exit perform end-if
end-perform\n`
}
writeFileSync('build/check.cob',driver+'stop run.\n')
const cmd='cobc -free -I cobol -x build/check.cob cobol/guide.cob cobol/step.cob -o build/check && ./build/check > build/native.txt'
if(process.platform==='win32') execFileSync('wsl.exe',['--','bash','-lc',cmd])
else execFileSync('sh',['-c',cmd])
const all=readFileSync('build/native.txt','utf8').trim().split(/\r?\n/)
const sim=craft(sources)
let line=0, max=0
for (const start of trials) {
  const run=sim.simulate(start)
  for (const frame of run.frames.slice(1)) {
    const row=all[line++].trim().split(/\s+/).map(Number)
    for(const [i,k] of [0,1,2,3,4,9,10,11].entries()){
      const diff=Math.abs(frame[k]-row[i])
      assert(diff<0.00001,'Frame '+line+' '+keys[k]+' differs: '+frame[k]+' vs '+row[i])
      max=Math.max(max,diff)
    }
  }
}
assert.equal(line,all.length)
console.log(trials.length+' native comparisons, '+line+' steps, max absolute difference '+max)
