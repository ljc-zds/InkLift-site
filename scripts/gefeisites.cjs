// Build only. No domain, credentials, DNS changes or publication.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const pages = require('./pages.cjs')
process.chdir(path.resolve(__dirname,'..'))
const write = (file,data) => {
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n')
}
const root='dist/gefeisites'
const {redirects}=require('./tasks.cjs')
const {archiveGenerated,fallback}=require('./redirects.cjs')
const read=file=>fs.readFileSync('public/'+file,'utf8')
const layout = `<!doctype html>
<html lang="{{ content.locale }}"><head>{{@head}}</head>
<body id="top" data-page="{{ content.editor }}"><div data-gf-tool="{{ tool.key }}">{{{ tool.html }}}</div>{{@body_end}}</body></html>`
const legal = `<!doctype html>
<html lang="en"><head>{{@head}}</head><body>
<header><div class="wrap head"><a class="brand" href="/">{{@icon}} InkLift</a></div></header>
<main class="content legal"><h1>Privacy and terms</h1>
<h2>Files stay on your device</h2>
<p>InkLift processes images and PDF pages in browser memory. Your source file, file name and finished signature stay on your device. Removing the file or closing this tab clears the editor. Check your downloads and clipboard separately if you need to remove saved copies.</p>
<p>Opening a PDF loads the PDF.js viewer. The hosted version may request library files from jsDelivr. The library provider receives normal web request information such as your IP address. Your PDF is processed on your device.</p>
<h2>How you can use InkLift</h2>
<p>Only process your own signature or handwriting you have permission to use. Never use a signature to impersonate someone. InkLift makes a picture of ink and cannot verify identity, authenticate a document or provide a signing audit trail.</p>
<h2>Prices and other websites</h2>
<p>Manual editing and individual exports are free on every page. Batch ZIP export is free during preview. A 24-hour Day Pass is planned at $2.99. There is no checkout or subscription. The AI summary button copies a generic prompt. External websites have their own privacy policies.</p>
<a class="link" href="/">Return to the signature extractor</a></main>{{@body_end}}</body></html>`
const brand={icon_svg:read('assets/mark.svg'),share_svg:fs.readFileSync('scripts/share.svg','utf8'),share_alt:'InkLift compares a signature on paper with the transparent PNG.'}
write(root+'/brand.json',brand)
write(root+'/theme/tool.html',layout)
write(root+'/theme/legal.html',legal)
write(root+'/site.json',{name:'InkLift',type:'tool',locale:'en',brief:'The homepage handles signature extraction, scanning, cropping and export. The other two tools cover PDF extraction and background removal. Every tool explains manual editing and Day Pass pricing. The comparison table lives on the homepage.',settings:{markdown_pages:true,trailing_slash:true,comments:'off'}})
write(root+'/redirects.json',{redirects:[...redirects,{from:'/llm.txt',to:'/llms.txt'},{from:'/policies.md',to:'/privacy.md'},{from:'/pricing.md',to:'/llms-full.txt'}]})
const assetMap=process.env.GFS_ASSET_MAP?JSON.parse(fs.readFileSync(process.env.GFS_ASSET_MAP,'utf8')):{}
const manifest={}
for(const name of fs.readdirSync('public/assets').filter(n=>n.endsWith('-license.txt'))){
  write(root+'/licenses/'+name,read('assets/'+name))
}
for(const name of fs.readdirSync('public/assets')){
  if(!/\.(woff2|svg|jpg|mp4)$/.test(name))continue
  const data=fs.readFileSync('public/assets/'+name)
  const hash=crypto.createHash('sha256').update(data).digest('hex').slice(0,10)
  const url=assetMap[name]||'/_a/'+name.replace(/(\.[^.]+)$/,'.'+hash+'$1')
  if(!/^\/_a\/[a-z0-9._-]+$/i.test(url))throw Error('Invalid asset URL')
  manifest[name]=url
  write(root+'/static'+url,data)
}
function assets(s){return s.replace(/\/assets\/([\w.-]+\.(?:svg|jpg|woff2|mp4))/g,(_,name)=>{
  if(!manifest[name])throw Error('Unknown asset '+name)
  return manifest[name]
})}
write(root+'/assets.json',manifest)
write(root+'/theme/style.css',assets(read('style.css').replaceAll('url(assets/','url(/assets/'))+
  '\n.legal{max-width:740px}.legal h2{font-size:25px;margin:32px 0 14px}.legal p+p{margin-top:14px}\n')
fs.cpSync('public/assets/pdfjs',root+'/static/assets/pdfjs',{recursive:true})
for(const phase of [1,2]){
  const dir=root+'/phase-'+phase
  const from=phase===1?'public/':'dist/phase-2/'
  const records=[]
  archiveGenerated(dir+'/tools',phase)
  for(const local of ['dist/preview-'+phase,'dist/engine-'+phase])fallback(local)
  const formatDocs=file=>assets(fs.readFileSync(from+file,'utf8').replaceAll('./#','/#').replaceAll('./index.html#','/#').replaceAll('./pricing.md','/#pricing').replaceAll('./policies.md','/privacy/').replaceAll('./assets/','/assets/').replace('Opening a PDF loads the bundled PDF.js reader from the same site.','The hosted PDF editor may load PDF.js from jsDelivr.'))
  const guide=formatDocs('llms-full.txt')
  const settings={llms_full_txt:guide,llms_txt_extra:formatDocs('llms.txt')}
  write(dir+'/settings.json',settings)
  write(dir+'/static/llms-full.txt',settings.llms_full_txt)
  for(const file of ['llms.txt','llm.txt','index.md','pricing.md','policies.md']){
    write(dir+'/static/'+file,formatDocs(file))
  }
  for(const page of pages){
    const html=fs.readFileSync(from+page.slug+'index.html','utf8')
    const route='/'+page.slug
    const key='inklift-'+page.id
    const markup=html.split(/<body[^>]*>/)[1].split('</body>')[0].replace(/(href|src|poster)="([^"]+)"/g,(match,attr,value)=>{
      if (/^(https?:|#)/.test(value))return match
      const url=new URL(value,'https://example.invalid'+route)
      return attr+'="'+url.pathname+url.hash+'"'
    }).replace('href="/policies.md"','href="/privacy/"')
      .replace('<a href="/index.md">index.md</a>','<a href="/#how-it-works">Guide</a>')
      .replace('<a href="/pricing.md">pricing.md</a>','<a href="/#pricing">Pricing</a>')
      .replace('<a href="/policies.md">policies.md</a>','<a href="/privacy/">Privacy</a>')
    const record={path:route,kind:'tool',tool:key,template:'tool.html',title:page.title,description:page.description,status:'draft',
      content:{editor:page.id,locale:'en',faq:page.faq.map(([q,a])=>({q,a:a.replace(/<[^>]+>/g,'')})),
        tool_jsonld:{applicationCategory:'MultimediaApplication',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}}}
    const version=require('pdfjs-dist/package.json').version
    const js=['samples.js','tool.js','pdf.js','batch.js'].map(read).join('\n;\n')
      .replace("paper.src=(toolPage==='home'?'':'../')+'assets/paper.jpg'","paper.src='/assets/paper.jpg'")
      .replace("const base=new URL('../assets/pdfjs/',document.baseURI).href",
        "const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)\n  const base=local?new URL('/assets/pdfjs/',document.baseURI).href:'https://cdn.jsdelivr.net/npm/pdfjs-dist@"+version+"/'\n  const modules=local?base:base+'build/'")
      .replaceAll("base+'pdf.","modules+'pdf.")
      .replace("fetch('../assets/sample.pdf')",page.id==='pdf'?"fetch('data:application/pdf;base64,"+fs.readFileSync('public/assets/sample.pdf').toString('base64')+"')":"fetch('../assets/sample.pdf')")
    const tool={key,title:page.h1,html:assets(markup),js:';(function(){\n'+assets(js)+'\n})();',css:'',libs:[]}
    if(tool.html.length>60000||tool.js.length>400000)throw Error('GeFeiSites tool size limit '+page.id+' '+tool.html.length)
    write(dir+'/tools/'+key+'.json',tool)
    records.push(record)
  }
  records.push({path:'/privacy/',kind:'legal',template:'legal.html',title:'Privacy and Terms | InkLift',description:'Learn how InkLift handles photos and PDFs in your browser, where your exported files go and when you can use a handwritten signature.',status:'draft',content:{}})
  write(dir+'/pages.json',records)
  console.log('Drafts',dir,records.map(r=>r.path))
}
write(root+'/README.md',fs.readFileSync('scripts/GeFeiSites.md','utf8'))
