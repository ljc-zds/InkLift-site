const {chromium}=require('./playwright.cjs')
const serve=require('./server.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
  const browser=await chromium.launch({headless:true})
  const one=await serve('dist/engine-1'),two=await serve('dist/engine-2')
  try{
    const p=await browser.newPage({reducedMotion:'reduce'})
    p.on('pageerror',err=>console.log(err.message))
    p.on('console',msg=>{if(msg.type()==='error')console.log(msg.text().slice(0,125))})
    for (const [name,server,slug] of require('./pages.cjs').map(page=>[page.id,two,page.slug])){
      await p.goto(server.url+slug)
      await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:8000})
      const meta=await p.evaluate(()=>[document.querySelector('meta[name="robots"]').content,document.querySelectorAll('h1').length,document.title])
      assert(meta[0].includes('noindex')&&meta[1]===1)
      console.log(name,meta)
      for(const [width,height] of [[1440,900],[390,844],[320,700]]){
        await p.setViewportSize({width,height})
        await p.waitForTimeout(160)
        assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
        await p.screenshot({path:'previews/engine-'+name+'-'+width+'.png'})
      }
      const full=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:.5,reducedMotion:'reduce'})
      await full.goto(p.url())
      await full.waitForFunction(()=>document.body.dataset.ready)
      await full.screenshot({path:'previews/engine-'+name+'-full.png',fullPage:true})
      await full.close()
    }
    await require('./routes.cjs')(browser,one,'dist/engine-2')
    for (const i of [1,2])assert.deepEqual(JSON.parse(fs.readFileSync('dist/engine-check-'+i+'.json')),[])
  }finally{one.close();two.close();await browser.close()}
})()
