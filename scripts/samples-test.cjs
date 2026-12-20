const {chromium}=require('./playwright.cjs')
const sharp=require('sharp')
const assert=require('node:assert/strict')
const pages=require('./pages.cjs')
const sets=require('./sample-sets.cjs')
const hash=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex')
;(async()=>{
 const browser=await chromium.launch()
 const server=await require('./server.cjs')(process.argv[2]||'public')
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  p.setDefaultTimeout(12000)
  const errors=[],outputs=new Set(),tiles=[]
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  for(const {id:page,slug} of pages){
   for(const id of Object.keys(require('./tasks.cjs').groups[page]||{pdf:true})){
   await p.goto(server.url+slug)
   await p.waitForSelector('body[data-ready]')
   if(id!==page)await p.selectOption('#sampleGroup',id)
   const picker=p.locator('.samples button')
   const settings=sets[id]
   if(settings){
    assert.equal(await picker.count(),3)
    assert.equal(await picker.nth(settings[2]||0).getAttribute('aria-pressed'),'true')
   }
   const wide=await p.locator('.studio').screenshot()
   if(id!=='home'){
    const tile=await sharp(wide).extract({left:0,top:0,width:1077,height:698}).resize(540,356).png().toBuffer()
    const pos=tiles.length
    tiles.push({input:tile,left:pos%2*550,top:Math.floor(pos/2)*366})
   }
   for(let i=0;i<(settings?3:1);i++){
    if(settings){
     const b=picker.nth(i)
     await b.click()
     assert.equal(await b.getAttribute('aria-pressed'),'true')
     assert.equal(await p.innerText('#fileName'),settings[1][i][0]+' sample')
     if(id==='png')assert.equal(await p.getAttribute('#backdrops [aria-pressed=true]','title'),settings[1][i][2])
     if(id==='free')assert.equal(await p.getAttribute('.suggested','id'),['download','jpg','copy'][i])
    }
    if(id==='crop')await p.click('#apply')
    if(id==='free'&&i===1){
      const [jpeg]=await Promise.all([p.waitForEvent('download'),p.click('#jpg')])
      const info=await sharp(require('node:fs').readFileSync(await jpeg.path())).metadata()
      assert.equal(info.format,'jpeg')

    }
    assert(await p.isEnabled('#download'),id+' '+i+' empty')
    const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#download')])
    const bytes=require('node:fs').readFileSync(await dl.path())
    const digest=hash(bytes)
    assert(!outputs.has(digest),id+' duplicate '+i)
    outputs.add(digest)
    const img=sharp(bytes),meta=await img.metadata()
    assert(meta.hasAlpha&&meta.width>300&&meta.height>90)
    const alpha=await img.extractChannel('alpha').raw().toBuffer()
    assert(alpha.filter(x=>x>24).length>3000)
    if(id==='image'&&i===0)assert(meta.height<720&&meta.width<1450,'Photo shadow in export')
    if(id==='crop')assert(meta.width<[1400,920,1140][i],id+' '+i+' '+meta.width)
   }
   await p.setViewportSize({width:390,height:844})
   await p.reload()
   await p.waitForSelector('body[data-ready]')
   if(id!==page)await p.selectOption('#sampleGroup',id)
   if(id==='extractor')await p.screenshot({path:'previews/sample-mobile.png'})
   if(settings)assert(await p.locator('.samples span').evaluateAll(els=>els.every(e=>e.offsetWidth&&e.offsetWidth<=e.parentElement.clientWidth)))
   await p.setViewportSize({width:1440,height:900})
   console.log('OK',id,outputs.size)
   }
  }
  assert.equal(outputs.size,25)
  await sharp({create:{width:1090,height:1454,channels:3,background:'#faf9f6'}}).composite(tiles).png().toFile('previews/tool-samples.png')
  assert.deepEqual(errors,[])
 }finally{server.close();await browser.close()}
})()
