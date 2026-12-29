import {compile} from './compiler.mjs'
export const missions = [
  {name:'Tranquility Base', region:'Mare Tranquillitatis', start:[420,-680,-10,31,850,8400,45000,36,-14,36,-14,0]},
  {name:'Hadley Rille', region:'Montes Apenninus', start:[610,-1050,-33,39,620,9100,40500,80,-4,80,-4,0]},
  {name:'Shackleton', region:'Lunar south pole', start:[260,-435,-25,26,360,9000,39000,85,6,85,6,0]}
]
export const results = ['In flight','Soft landing','Hard landing','Missed target','Tipped over','Time limit','Guidance fault']
export const limit = 3600
export function craft(sources, source=sources.guide) {
  const record = [...sources.copy.matchAll(/05\s+([\w-]+)\s+COMP-2/gi)].map(x=>x[1].toUpperCase())
  const commands = ['THROTTLE','TILT-DEG']
  const control = compile(source,record,commands)
  const physics = compile(sources.step,record)
  const guide = control.create(), model = physics.create()
  const input = record.map(k=>guide[k]), state = record.map(k=>model[k])
  const snap = () => state.map(g=>g.value)
  const restore = frame => state.forEach((g,i)=>g.value=frame[i])
  function tick(manual) {
    if (manual) {
      state[7].value=manual[0]
      state[8].value=manual[1]
    } else {
      for (let i=0; i<state.length; i++) input[i].value=state[i].value
      guide.run()
      for (const i of [7,8]) {
        const val = input[i].value
        if (!Number.isFinite(val)) { state[11].value=6; return }
        state[i].value=val
      }
    }
    model.run()
  }
  function simulate(first, manual=null, start=0, save=true) {
    restore(first)
    const frames = [first]
    let i = start
    while (i < limit && !state[11].value) {
      tick(manual)
      ++i
      if (i===limit && !state[11].value) state[11].value=5
      if (save) frames.push(snap())
    }
    return {frames, last:snap(), steps:i}
  }
  return {control, physics, simulate}
}

// Deterministic stratified trial set. Row changes sensor initial conditions,
// column changes hardware. Replaying a cell uses its exact initial vector.
export function variant(start,n) {
  const s = start.slice(), u = (n%10 - 4.5)/4.5, v = (Math.floor(n/10)-4.5)/4.5
  s[2] += v*12
  s[3] -= v*5
  s[4] *= 1 + u*0.18
  s[5] *= 1 - u*0.08
  s[6] *= 1 + u*0.2
  return s
}
