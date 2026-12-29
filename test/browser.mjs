import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1366,height:768}})
const errors=[]
p.on('pageerror',err=>errors.push(err))
await p.goto(pathToFileURL('site/index.html').href)
await p.waitForSelector('#play:has-text("Begin descent")')
const click=selector=>p.click(selector)
const text=selector=>p.locator(selector).innerText()
const wait=()=>p.waitForTimeout(120)
async function setRange(id,v){
 await p.locator(id).evaluate((el,v)=>{el.value=v==='end'?el.max:v;el.dispatchEvent(new Event('input'))},v)
 await wait()
}
await click('#sound');await click('#sound')
await click('#play');await p.waitForTimeout(450);await click('#play')
assert.notEqual(await text('#clock'),'T+ 00:00.00')
await setRange('#timeline',400)
await click('#hand');await setRange('#power',0)
await setRange('#timeline','end')
assert.equal(await text('#outcome'),'Hard landing')
await click('#back');await click('#auto');await click('#reset')
await setRange('#timeline','end')
assert.equal(await text('#outcome'),'Soft landing')
await click('#again');await click('#reset')
await click('#manual');await click('#close')
await click('#choose');await click('#options button:nth-child(3)')
await click('[data-tab=range]')
assert.equal(await text('#rate'),'68/100')
await click('#grid button:first-child')
const expected=await text('#trialResult')
await click('#watch');await setRange('#timeline','end')
assert.equal(await text('#outcome'),expected)
await click('#choose');await click('#options button:first-child')
await click('[data-tab=code]')
const code=await p.inputValue('#program')
await p.fill('#program','invalid')
assert(await p.isDisabled('#apply'))
await p.fill('#program',code.replace('0.72','1.80'))
assert.equal(await text('#preview'),'Hard landing')
const dl=async selector=>{const [d]=await Promise.all([p.waitForEvent('download'),click(selector)]);return readFileSync(await d.path())}
assert(WebAssembly.validate(await dl('#wasm')))
assert.match((await dl('#saveSource')).toString(),/1\.80/)
await click('#apply')
await setRange('#timeline','end')
assert.equal(await text('#outcome'),'Hard landing')
assert((await dl('#download')).toString().split('\n').length>200)
await click('[data-tab=code]');await click('#restore')
await click('#apply');await click('#reset')
for(const w of [360,390,600,850,920,1366,1920]){
 await p.setViewportSize({width:w,height:800})
 for(const tab of ['deck','code','range']){
  await click('[data-tab='+tab+']')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),w+' '+tab)
 }
}
assert.deepEqual(errors,[])
console.log('Browser checks passed')
}finally{await b.close()}
