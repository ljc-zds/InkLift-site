// Rebuild the two-page practice file with the editor's fictional ink strokes.
const {chromium}=require('./playwright.cjs')
const fs=require('node:fs')
;(async()=>{
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage()
    const font=fs.readFileSync(__dirname+'/../public/assets/saint.woff2','base64')
    await page.addScriptTag({path:__dirname+'/../public/samples.js'})
    const ink=await page.evaluate(async data=>{
      const face=new FontFace('Saint','url(data:font/woff2;base64,'+data+')')
      document.fonts.add(await face.load())
      return pdfSample().toDataURL()
    },font)
    await page.setContent(`<style>
      @page{size:720px 450px;margin:0}body{margin:0;font:16px Arial;color:#252422}
      section{padding:40px 60px}header{display:flex;justify-content:space-between;border-bottom:2px solid;padding-bottom:16px}
      h1{font: bold 36px Georgia;margin:24px 0 10px}p{line-height:1.5;margin:0}
      b{border-bottom:6px solid #ffbe0a}img{display:block;width:265px;margin:12px 0}
      footer{border-top:1px solid;padding-top:10px;color:#595854;font-size:14px}
      </style>
      <section style="break-after:page"><header><b>Studio North</b>InkLift sample &nbsp; / &nbsp; 1 of 2</header>
      <h1>Project handover</h1><p>Use the page arrows to find the signature on page 2.</p>
      <p style="background:#fff6d8;padding:22px;margin:25px 0">Drag a box around the handwriting. Keep the thin printed line outside the box, then choose Use selection.</p>
      <footer>Practice document with fictional handwriting</footer></section>
      <section><header><b>Studio North</b>InkLift sample &nbsp; / &nbsp; 2 of 2</header>
      <h1>Project approval</h1><p>The final drawings and the project files have been received.</p>
      <img src="${ink}" alt="Fictional signature of Clara Hayes">
      <footer>Approved by &nbsp; / &nbsp; Studio North</footer></section>`)
    await page.pdf({preferCSSPageSize:true,printBackground:true,path:__dirname+'/../public/assets/sample.pdf'})
  }finally{await browser.close()}
})()
