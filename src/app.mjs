const $=id=>document.getElementById(id)
const all=selector=>[...document.querySelectorAll(selector)]
const pad=n=>String(n).padStart(2,'0')
const clock=t=>pad(Math.floor(t/1200))+':'+pad(Math.floor(t/20)%60)
const fixed=(n,d=1)=>(Math.abs(n)<0.5*10**-d?0:n).toFixed(d)
const row=(label,value)=>'<span>'+label+'</span><b>'+value+'</b>'
const tone=k=>k===1?good:k===3?'#ffbc67':'#fd8180'
function setButton(id,symbol,label=''){
  $(id).innerHTML=icon(symbol)+label
}
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
const flight={mission:0,index:0,visible:true,manual:null,trial:null}
let draft=sources.guide,active=craft(sources),candidate=active
let tab='deck',running=false,speed=1,acc=0,changed=true,keys=new Set()
let file='guide',tests=[],choice=0,lastTime=performance.now()
const channels=[
  ['alt','Altitude',0,'m'],['vertical','Vertical speed',2,'m/s'],
  ['lateral','Lateral speed',3,'m/s'],['burn','Throttle',9,'%'],['fuel','Fuel',4,'kg']
]
for(const [i,[symbol,title,key,unit]] of channels.entries()){
  $('telemetry').insertAdjacentHTML('beforeend','<div class="metric" style="--tint:'+colors[i]+'"><label>'+icon(symbol)+title+'</label><div class="value"><strong id="n'+key+'"></strong><span>'+unit+'</span></div><canvas id="graph'+key+'"></canvas></div>')
}
function download(filename,data,type){
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}))
  link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
$('download').onclick=()=>{
  const rows=['seconds,'+active.control.fields.slice(-12).join(',')+',phase']
  flight.frames.forEach((f,i)=>rows.push([(i/20).toFixed(2),...f,i<=flight.index?'history':'forecast'].join(',')))
  download('perilune-'+(flight.mission+1)+'.csv',rows.join('\r\n'),'text/csv')
}
function play(on) {
  running=on
  if(on) lastTime=performance.now()
  acc=0;changed=true
  if(!on) keys.clear()
}
function restart(m=flight.mission,n=flight.trial) {
  const {name,start}=missions[m]
  play(false)
  Object.assign(flight,{mission:m,trial:n,start:n===null?start:variant(start,n),index:0,manual:null})
  flight.frames=active.simulate(flight.start).frames
  display()
  $('missionNumber').textContent='MISSION 0'+(m+1)+(n===null?'':'  /  TRIAL '+pad(n+1))
  $('missionName').textContent=name
  mode()
}
function branch(){
  const i=flight.index
  const route=active.simulate(flight.frames[i],flight.manual,i)
  flight.frames=flight.frames.slice(0,i).concat(route.frames)
  display()
  changed=true
}
function mode(){
  const hand=!!flight.manual
  $('auto').classList.toggle('active',!hand);$('hand').classList.toggle('active',hand)
  $('controls').hidden=!hand
  for (const [i,id] of ['power','tilt'].entries()) {
    if(!hand)break
    $(id).value=flight.manual[i]
    $(id).style.setProperty('--fill',100*($(id).value-$(id).min)/($(id).max-$(id).min)+'%')
    $(i?'degrees':'thrust').textContent=fixed(flight.manual[i])+(i?'°':'%')
  }
}
$('auto').onclick=()=>{
  flight.manual=null;mode();branch()
}
$('hand').onclick=()=>{
  if(flight.manual)return
  const frame=flight.frames[flight.index]
  flight.manual=[frame[9],frame[10]];mode();branch()
}
function adjust(){
  if(!flight.manual)return
  flight.manual=[+$('power').value,+$('tilt').value]
  mode();branch()
}
$('power').oninput=$('tilt').oninput=adjust
$('level').onclick=()=>{$('tilt').value=0;adjust()}
function seek(index) {
  play(false)
  flight.index=index
  if(flight.manual) {
    const s=flight.frames[index]
    flight.manual=[Math.max(0,Math.min(100,s[7])),Math.max(-40,Math.min(40,s[8]))];mode()
  }
}
$('timeline').oninput=()=>seek(+$('timeline').value)
$('play').onclick=()=>{
  if(flight.index===flight.frames.length-1)seek(0)
  play(!running)
}
$('reset').onclick=()=>restart()
$('again').onclick=()=>{restart();play(true)}
$('back').onclick=()=>seek(Math.max(0,flight.index-200))
$('predict').onclick=()=>{
  flight.visible=!flight.visible;$('predict').setAttribute('aria-pressed',flight.visible)
}
$('speed').onclick=()=>{
  speed=speed===4?.5:speed*2;$('speed').textContent=speed+'×'
}
$('full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else if($('instrument').requestFullscreen)await $('instrument').requestFullscreen()
}
if(!$('instrument').requestFullscreen)$('full').hidden=true
function menu(open){
  $('options').hidden=!open;$('choose').setAttribute('aria-expanded',open)
}
$('choose').onclick=()=>menu($('options').hidden)
missions.forEach((m,i)=>{
  const button=document.createElement('button')
  button.innerHTML='<b>0'+(i+1)+'</b><span>'+m.name+'<small>'+m.region+' · '+m.start[0]+' m</small></span>'
  button.onclick=()=>{menu(false);restart(i,null)}
  $('options').append(button)
})
document.addEventListener('click',e=>{if(!e.target.closest('.chooser'))menu(false)})
$('manual').onclick=()=>{play(false);$('help').showModal()}
$('close').onclick=()=>$('help').close()
window.onkeydown=e=>{
  if(e.key==='Escape')menu(false)
  if(tab!=='deck'||$('help').open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Space'&&!e.repeat){
    if(e.target.closest('button') && e.target.matches(':focus-visible') && e.target.id!=='play')return
    e.preventDefault();$('play').click()
  }
  if(flight.manual && ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
    if(e.target.id==='timeline')return
    e.preventDefault();keys.add(e.code)
  }
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
document.onvisibilitychange=()=>{if(document.hidden)play(false)}
function controls(dt){
  if(!keys.size||!flight.manual)return
  const held=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
  $('power').value=flight.manual[0]+(held('W','Up')-held('S','Down'))*38*dt
  $('tilt').value=flight.manual[1]+(held('D','Right')-held('A','Left'))*32*dt
  adjust()
}
// Synthesized engine noise, gated by actual combustion.
let audioCtx,gain,sound=false
setButton('sound','mute')
$('sound').onclick=()=>{
  if(!audioCtx){
    audioCtx=new AudioContext()
    const buffer=audioCtx.createBuffer(1,audioCtx.sampleRate*3,audioCtx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=430
    src.buffer=buffer;src.loop=true;gain=audioCtx.createGain();gain.gain.value=0
    src.connect(filter).connect(gain).connect(audioCtx.destination);src.start()
  }
  audioCtx.resume()
  sound=!sound;setButton('sound',sound?'volume':'mute')
  $('sound').setAttribute('aria-label',sound?'Mute sound':'Enable sound')
  changed=true
}
function display(){
  const {index,frames}=flight
  const s=frames[index],flag=s[11],end=frames.length-1
  $('timeline').max=end;$('timeline').value=index
  $('timeline').style.setProperty('--fill',100*index/end+'%')
  $('clock').textContent='T+ '+clock(index)+'.'+pad(index%20*5)
  $('duration').textContent=clock(end)
  $('status').innerHTML='<i></i>'+(flag?'END':running?'IN FLIGHT':index?'PAUSED':'READY')
  $('status').style.color=flag?tone(flag):running||!index?good:amber
  setButton('play',running?'pause':'play',running?'Pause':flag?'Replay':index?'Resume':'Begin descent')
  for(const [i,[,,key]] of channels.entries()){
    $('n'+key).textContent=fixed(s[key],key===4?0:1)
    chart($('graph'+key),frames,index,key,colors[i],i>=3)
  }
  $('message').hidden=!flag
  if(flag){
    $('summary').textContent='T+ '+clock(index)+'  /  '+(flag===1?'MISSION COMPLETE':'FLIGHT STOPPED')
    $('summary').style.color=tone(flag)
    $('outcome').textContent=results[flag]
    $('reason').textContent=flag===6?'Non-finite actuator command. Check Guidance.':
      'Vertical '+fixed(s[2],2)+' m/s  ·  Lateral '+fixed(s[3],2)+' m/s\nOffset '+fixed(s[1])+' m  ·  Tilt '+fixed(s[10])+'°'
  }
}
function animate(t){
  const dt=Math.min(.15,Math.max(0,(t-lastTime)/1000));lastTime=t
  if(tab==='deck'){
    controls(dt)
    if(running){
      acc+=dt*20*speed
      const steps=Math.floor(acc);acc-=steps
      flight.index=Math.min(flight.index+steps,flight.frames.length-1)
      if(flight.index===flight.frames.length-1)play(false)
      if(steps)changed=true
    }
    if(changed)display()
    drawScene($('sky'),flight,t/1000)
  }
  if(changed&&gain)gain.gain.setTargetAtTime(sound&&running?flight.frames[flight.index][9]*.004:0,audioCtx.currentTime,.05)
  changed=false
  requestAnimationFrame(animate)
}

function changeTab(next){
  play(false);menu(false)
  tab=next
  for(const el of all('[data-tab]')){
    $(el.dataset.tab).hidden=el.dataset.tab!==next
    el.classList.toggle('selected',el.dataset.tab===next)
  }
  if(next==='code')check()
  if(next==='range')runTrials()
  window.scrollTo(0,0)
}
all('[data-tab]').forEach(el=>el.onclick=()=>changeTab(el.dataset.tab))
function numberLines(){
  highlight()
  $('numbers').textContent=$('program').value.split('\n').map((_,i)=>i+1).join('\n')
}
function openFile(id){
  file=id
  for(const el of all('[data-file]'))el.classList.toggle('selected',el.dataset.file===id)
  $('program').readOnly=id!=='guide'
  $('editable').textContent=id==='guide'?'EDITABLE':'READ ONLY'
  $('program').value=id==='guide'?draft:sources[id]
  $('program').scrollTop=0;$('program').scrollLeft=0;numberLines()
}
all('[data-file]').forEach(el=>el.onclick=()=>openFile(el.dataset.file))
$('program').onscroll=syncEditor
$('program').oninput=()=>{
  if(file!=='guide')return
  draft=$('program').value;numberLines();check()
}
function stats(s){
  return row('Vertical',fixed(s[2],2)+' m/s')+row('Lateral',fixed(s[3],2)+' m/s')+
    row('Pad offset',fixed(s[1],2)+' m')+row('Final tilt',fixed(s[10])+'°')+row('Fuel left',fixed(s[4])+' kg')
}
function check(){
  syncEditor()
  try{
    candidate=craft(sources,draft)
    const {frames,last}=candidate.simulate(flight.start)
    $('compiler').textContent='✓  Compiled   ·   guidance.wasm   ·   '+candidate.control.wasm.length+' bytes   ·   '+missions[flight.mission].name
    $('compiler').style.color=good
    $('preview').textContent=results[last[11]]
    $('preview').style.color=tone(last[11])
    chart($('plot'),frames,frames.length-1,0,tone(last[11]))
    $('metrics').innerHTML=stats(last)
  }catch(err){
    candidate=null
    $('compiler').textContent=err.message
    $('compiler').style.color='#ff8878'
    $('preview').textContent='Compile error';$('preview').style.color='#ff8878'
    $('metrics').innerHTML='';$('plot').width=$('plot').width
  }
  $('apply').disabled=$('wasm').disabled=!candidate
}
$('restore').onclick=()=>{draft=sources.guide;openFile('guide');check()}
$('saveSource').onclick=()=>download('guide.cob',draft,'text/plain')
$('wasm').onclick=()=>download('guidance.wasm',candidate.control.wasm,'application/wasm')
$('apply').onclick=()=>{
  active=candidate;restart();changeTab('deck');play(true)
}
function selectTest(i){
  choice=i
  const {last,start}=tests[i]
  all('#grid button').forEach((b,j)=>b.classList.toggle('current',j===choice))
  $('trial').textContent='TRIAL '+pad(i+1)
  $('trialResult').textContent=results[last[11]]
  $('trialResult').style.color=tone(last[11])
  $('info').innerHTML=row('Engine',fixed(start[6]/1000)+' kN')+row('Start descent',fixed(start[2])+' m/s')+stats(last)
}
function runTrials(){
  const m=missions[flight.mission]
  $('rangeTitle').textContent=m.name
  $('grid').replaceChildren()
  if(!candidate){
    $('rate').textContent='—';$('counts').textContent='Fix the compile error in Guidance first.'
    $('watch').disabled=true;$('info').innerHTML='';$('trial').textContent='';$('trialResult').textContent='No flight data'
    return
  }
  $('watch').disabled=false
  const totals=Array(results.length).fill(0)
  tests=Array.from({length:100},(_,i)=>{
    const start=variant(m.start,i), {last}=candidate.simulate(start,null,0,false)
    const flag=last[11];totals[flag]++
    const button=document.createElement('button')
    button.textContent=pad(i+1);button.title='Trial '+(i+1)+' · '+results[flag]
    button.setAttribute('aria-label',button.title)
    button.style.setProperty('--tone',tone(flag));button.onclick=()=>selectTest(i)
    $('grid').append(button)
    return {start,last}
  })
  $('rate').textContent=totals[1]+'/100'
  $('counts').innerHTML=totals.map((n,k)=>n?row('<i style="background:'+tone(k)+'"></i>'+results[k],n):'').join('')
  selectTest(Math.max(0,tests.findIndex(t=>t.last[11]!==1)))
}
$('watch').onclick=()=>{
  active=candidate;restart(flight.mission,choice);changeTab('deck');play(true)
}
$('run').onclick=()=>{
  $('run').disabled=true;$('run').textContent='Running…'
  setTimeout(()=>{runTrials();setButton('run','play','Run 100 flights');$('run').disabled=false},80)
}
window.onresize=()=>{changed=true;if(tab==='code')check()}
document.fonts.ready.then(()=>{changed=true})
openFile('guide')
restart(0,null)
requestAnimationFrame(animate)
