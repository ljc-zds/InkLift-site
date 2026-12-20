// Exercise every page's main action with an uploaded file, independently of the samples.
const assert=require('node:assert/strict')
const {chromium}=require('./playwright.cjs')
const sharp=require('sharp')
const fs=require('node:fs')
const pages=require('./pages.cjs')
const primary={home:'Extract Signature',remover:'Remove Background',pdf:'Extract from PDF'}
;(async()=>{
  const server=await require('./server.cjs')(process.argv[2]||'public')
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce'})
    p.setDefaultTimeout(10000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    const image={name:'test.png',mimeType:'image/png',buffer:await sharp(Buffer.from(
      '<svg width="600" height="280" xmlns="http://www.w3.org/2000/svg"><rect width="600" height="280" fill="white"/><path d="M60 160 Q185 10 135 115 T285 150 T510 135" fill="none" stroke="#222" stroke-width="6"/></svg>'
    )).png().toBuffer()}
    async function save(){
      const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#download')])
      return fs.readFileSync(await dl.path())
    }
    for(const {id,slug} of pages){
      await p.goto(server.url+slug)
      await p.waitForSelector('body[data-ready]')
      const action='#drop .gold'
      assert.equal((await p.innerText(action)).trim(),primary[id])
      const [picker]=await Promise.all([p.waitForEvent('filechooser'),p.click('#drop')])
      await picker.setFiles(id==='pdf'?'public/assets/sample.pdf':image)
      if(id==='pdf'){
        await p.waitForSelector('#sheet')
        await p.click('#nextPage')
        await p.waitForSelector('#sheet')
        const r=await p.locator('#pdfCanvas').boundingBox()
        await p.mouse.move(r.x+r.width*.06,r.y+r.height*.43)
        await p.mouse.down()
        await p.mouse.move(r.x+r.width*.49,r.y+r.height*.685)
        await p.mouse.up()
        await p.click('#useArea')
        assert.match(await p.innerText('#pageSource'),/Page 2 of 2/)
        await p.click('#pickPage')
        await p.waitForSelector('#sheet')
        assert.equal(await p.inputValue('#pageNumber'),'2')
        await p.click('#pdfClose')
      }else await p.waitForFunction(()=>document.getElementById('fileName').textContent==='test.png')
      if(id==='home'||id==='remover'){
        await p.click('[data-profile="2"]')
        const first=await p.inputValue('#cleanup')
        await p.click('[data-profile="0"]')
        assert.notEqual(await p.inputValue('#cleanup'),first)
      }
      if(id==='home'){
        const proof=()=>p.locator('#inkProof').evaluate(canvas=>canvas.toDataURL())
        const black=await proof()
        await p.click('[title="Blue"]')
        assert.notEqual(await proof(),black)
      }
      if(id==='home'){
        await p.click('#crop')
        const before=await p.innerText('#cropSize')
        await p.click('#cropLess')
        assert.notEqual(await p.innerText('#cropSize'),before)
        await p.click('#cropMore')
        assert.equal(await p.innerText('#cropSize'),before)
        await p.click('#apply')
        assert(await p.isEnabled('#download'))
      }
      if(id==='home'){
        const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#jpg')])
        const jpg=await sharp(fs.readFileSync(await dl.path())).metadata()
        assert(jpg.format==='jpeg'&&!jpg.hasAlpha)
      }
      if(id==='remover'){
        const bytes=await save()
        await p.click('#showLine')
        await p.click('[title="Lilac"]')
        assert(await p.locator('#stage.linePreview').count())
        assert(bytes.equals(await save()))
      }
      if(id==='remover'){
        await p.click('.controls [data-preset="0"]')
        assert.equal(await p.inputValue('#strength'),'98')
      }
      const result=await sharp(await save()).metadata()
      assert(result.format==='png'&&result.hasAlpha)
      console.log('PASS',primary[id])
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close();server.close()}
})()
