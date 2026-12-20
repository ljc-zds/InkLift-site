process.chdir(require('node:path').resolve(__dirname, '..'))
const {chromium}=require('./playwright.cjs'),sharp=require('sharp'),assert=require('node:assert/strict'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({headless:true})
const server=await require('./server.cjs')()
try{
const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
p.setDefaultTimeout(6000)
const errors=[],external=[]
p.on('pageerror',err=>errors.push(err.message))
p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(server.url))external.push(r.url())})
const click=q=>p.locator(q).first().click()
await p.goto(server.url)
await p.waitForFunction(()=>document.body.dataset.ready)
const refs=await p.evaluate(()=>Array.from(document.querySelectorAll('a[href],link[href],script[src]'),n=>n.getAttribute('href')||n.getAttribute('src')))
for(const ref of refs){
 if(ref.startsWith('#'))assert.equal(await p.locator(ref).count(),1,ref)
 else if(!ref.startsWith('http'))assert.ok(fs.statSync('public/'+ref.split('#')[0]+(ref.endsWith('/')?'index.html':'')).size>0)
}
console.log('OK links',refs.length)
for(let i=0;i<3;i++){
 await click('[data-example="'+i+'"]')
 assert.equal(await p.getAttribute('[data-sample="'+i+'"]','aria-pressed'),'true')
 assert(await p.isEnabled('#download'))
}
await p.focus('#split')
await p.keyboard.press('ArrowRight')
assert.equal(await p.getAttribute('#split','aria-valuenow'),'52')
const stageBox=await p.locator('#stage').boundingBox()
for(const [value,hiddenTag] of [[0,'.originalTag'],[100,'.resultTag'],[50,null]]){
 const handle=await p.locator('#split span').boundingBox()
 const y=handle.y+handle.height/2
 assert(handle.x>=stageBox.x&&handle.x+handle.width<=stageBox.x+stageBox.width)
 await p.mouse.move(handle.x+handle.width/2,y)
 await p.mouse.down()
 await p.mouse.move(stageBox.x+stageBox.width*value/100,y,{steps:5})
 await p.mouse.up()
 assert.equal(await p.getAttribute('#split','aria-valuenow'),String(value))
 if(hiddenTag)assert(await p.isHidden(hiddenTag))
}
for(const [key,value] of [['Home','0'],['End','100']]){
 await p.locator('#split').press(key)
 assert.equal(await p.getAttribute('#split','aria-valuenow'),value)
}
await click('#expand');await p.keyboard.press('Escape')
assert.equal(await p.locator('.wide').count(),0)
await click('#more');assert.equal(await p.textContent('#actual'),'125%')
await click('#less');assert.equal(await p.textContent('#actual'),'100%')
await click('#rotate');assert.equal(await p.evaluate(()=>working.width),940)
await click('#crop');assert(!(await p.isEnabled('#download')))
await click('#apply');assert.deepEqual(await p.evaluate(()=>[working.width,working.height]),[752,960])
await click('#reset')
assert.equal(await p.evaluate(()=>working.width),1600)
await click('#theme')
assert(await p.locator('html.night').count())
await click('#theme');await click('#tryScan');await click('#apply');assert.equal(await p.evaluate(()=>working.width),740)
await click('details:nth-child(2) summary');assert.equal(await p.locator('details[open]').count(),2)
await click('.cta a')
console.log('OK examples, compare, expand, zoom, rotate, crop, reset, theme, FAQ')
const buffer=Buffer.from(await p.evaluate(()=>{
 const canvas=document.createElement('canvas');canvas.width=950;canvas.height=500
 const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,950,500)
 g.addColorStop(0,'#aaa9a0');g.addColorStop(.6,'#f7f2e6');g.addColorStop(1,'#e9e5db')
 ctx.fillStyle=g;ctx.fillRect(0,0,950,500)
 ctx.strokeStyle='#202342';ctx.lineWidth=7;ctx.lineCap='round'
 ctx.stroke(new Path2D('M120 320 Q260 20 220 220 T290 210 C260 130 210 370 390 208 C280 430 510 120 530 190 Q440 440 830 203'))
 ctx.lineWidth=2;ctx.stroke(new Path2D('M215 380 Q350 310 715 310'))
 return canvas.toDataURL().split(',')[1]
}),'base64')
const file=(data,type)=>({name:'example.'+type,mimeType:'image/'+type,buffer:data})
const choose=p.waitForEvent('filechooser')
await click('#start')
await (await choose).setFiles(file(buffer,'png'))
await p.waitForFunction(()=>document.getElementById('fileName').textContent==='example.png')
assert.equal(await p.textContent('#fileName'),'example.png')
await click('[title="Blue"]')
async function save(id){
 const result=p.waitForEvent('download')
 await click(id)
 const dl=await result
 return fs.readFileSync(await dl.path())
}
const pic=await save('#download')
const {data,info}=await sharp(pic).raw().toBuffer({resolveWithObject:true})
let clear=0,blue=0
for(let k=3;k<data.length;k+=4){
 if(data[k]===0)clear++
 if(data[k]===255&&data[k-1]===231)blue++
}
console.log('PNG',info.width,info.height,'transparent',clear,'blue',blue)
assert(info.width<900&&info.width>710&&info.height<450&&info.channels===4&&blue>2000&&clear>info.width*info.height*.8)
await click('#trim')
const jpg=await save('#jpg')
const j=await sharp(jpg).metadata()
assert(j.width===950&&j.height===500&&j.format==='jpeg'&&!j.hasAlpha)
assert((await sharp(jpg).raw().toBuffer())[0]>250)
await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{async write(items){const b=await items[0].getType('image/png');window.copied=b.type==='image/png'&&b.size>1000}}})})
await click('#copy')
await p.waitForFunction(()=>window.copied)
console.log('OK transparent PNG, white JPG, PNG clipboard payload (mock clipboard)')
for(const [kind,type] of [['drop','jpeg'],['paste','webp']]){
 const base64=(await sharp(buffer).toFormat(type).toBuffer()).toString('base64')
 await p.evaluate(({kind,type,base64})=>{
 const dt=new DataTransfer()
 dt.items.add(new File([Uint8Array.from(atob(base64),v=>v.charCodeAt(0))],type,{type:'image/'+type}))
 window.dispatchEvent(kind==='drop'?new DragEvent('drop',{dataTransfer:dt}):new ClipboardEvent('paste',{clipboardData:dt}))
 },{kind,type,base64})
 await p.waitForFunction(t=>document.getElementById('fileName').textContent===t,type)
 assert(await p.isEnabled('#download'))
}
await p.setInputFiles('#upload',file(Buffer.from('not an image'),'png'))
await p.waitForFunction(()=>document.getElementById('toast').textContent.includes('could not be opened'))
await p.setInputFiles('#upload',file(Buffer.alloc(20*1024*1024+1),'png'))
assert.match(await p.textContent('#toast'),/20 MB/)
await p.setInputFiles('#upload',file(await sharp({create:{width:240,height:140,channels:3,background:'white'}}).png().toBuffer(),'png'))
await p.waitForSelector('#noInk')
assert(!(await p.isEnabled('#download')))
await p.setViewportSize({width:390,height:844})
await click('#clear')
await click('#menu');await click('#nav a[href="#faq"]')
assert.equal(await p.getAttribute('#menu','aria-expanded'),'false')
await click('.cta a')
assert.equal(new URL(p.url()).hash,'#tool')
console.log('OK drop, paste, invalid files, oversize, blank, mobile menu and CTA')
assert.deepEqual(errors,[]);assert.deepEqual(external,[])
await require('./routes.cjs')(browser,server);console.log('PASS, no page errors or third-party requests')
}finally{server.close();await browser.close()}
})()
