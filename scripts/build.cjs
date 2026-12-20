const fs = require('node:fs')
const path = require('node:path')
const icons = require('lucide')
process.chdir(path.resolve(__dirname, '..'))

const phase2 = process.argv.includes('--phase-2')
const out = phase2 ? 'dist/phase-2' : 'public'
const origin = new URL(process.env.SITE_URL || 'https://extractsignature.com').origin
const pages = require('./pages.cjs')
const template = fs.readFileSync('scripts/template.html', 'utf8')
const logo = fs.readFileSync('public/assets/mark.svg','utf8').replace('<svg ','<svg aria-hidden="true" ')
const drawn=new Set()
function copyTree(source, destination) {
  fs.mkdirSync(destination, {recursive:true})
  for (const entry of fs.readdirSync(source, {withFileTypes:true})) {
    const from = path.join(source, entry.name)
    const to = path.join(destination, entry.name)
    if (entry.isDirectory()) copyTree(from, to)
    else fs.copyFileSync(from, to)
  }
}
function copyPdfAsset(item) {
  const source = path.join('node_modules/pdfjs-dist', item)
  const destination = path.join(vendor, path.basename(item))
  const stat = fs.statSync(source)
  if (stat.isDirectory()) copyTree(source, destination)
  else fs.copyFileSync(source, destination)
}
function icon(id) {
  if (drawn.has(id)) return '<svg class="icon" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" viewBox="0 0 24 24"><use href="#glyph-'+id+'"/></svg>'
  if (id === 'Logo') return logo
  if (!icons[id]) throw Error('Unknown icon ' + id)
  const elements = icons[id].map(([tag, props]) =>
    '<'+tag+' '+Object.entries(props).map(([key,val])=>key+'="'+val+'"').join(' ')+'/>')
  drawn.add(id)
  return '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" stroke-width="1.85" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><g id="glyph-'+id+'">'+elements.join('')+'</g></svg>'
}

if (phase2) copyTree('public', out)
// Load these files only when a PDF is opened. Keep parser, worker and codecs in sync.
const vendor = out + '/assets/pdfjs/'
fs.mkdirSync(vendor, {recursive:true})
for (const item of ['LICENSE','build/pdf.min.mjs','build/pdf.worker.min.mjs','cmaps','standard_fonts','wasm','iccs']) {
  copyPdfAsset(item)
}

for (const page of pages) {
  const root = page.slug ? '../' : './'
  const url = origin + '/' + page.slug
  const home=page.id==='home', pdf=page.id==='pdf', remover=page.id==='remover'
  const main=home?'':'../'
  const imagesOnly=remover
  const fieldsByTask=require('./task-layout.cjs')(page)
  const fields = {
    ...page, ...fieldsByTask, root, main, home:main||'#top', pricing:'#pricing',
    batchDialog:fs.readFileSync('scripts/pages/batch.html','utf8'),
    rates:fs.readFileSync('scripts/pages/pricing.html','utf8'),
    compare:home?fs.readFileSync('scripts/pages/compare.html','utf8'):'' ,
    practice:pdf?'<button class="practice" data-practice>@FileText <span>Try sample PDF<small>2 pages · Find the signature</small></span> @ChevronRight</button>':'',
    backdrops:remover?fs.readFileSync('scripts/pages/backdrops.html','utf8'):'',
    canonical: origin ? '<link rel="canonical" href="'+url+'">' : '',
    alternate: page.slug ? '' : '<link rel="alternate" type="text/markdown" href="index.md">',
    schema: JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',name:'InkLift '+page.h1,applicationCategory:'MultimediaApplication',operatingSystem:'Web',description:page.description,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},url:origin?url:undefined}),
    upload:pdf?'Open PDF':imagesOnly?'Upload image':'Upload file',
    fileLabel:pdf?'Your PDF':imagesOnly?'Your image':'Your file',fileIcon:pdf?'@FileText':'@Image',
    accept:pdf?'application/pdf,.pdf':imagesOnly?'image/jpeg,image/png,image/webp':'image/jpeg,image/png,image/webp,application/pdf,.pdf',
    fileTypes:pdf?'PDF':imagesOnly?'JPG, PNG, WebP':'JPG, PNG, WebP, PDF',
    mobileTypes:pdf?'PDF':imagesOnly?'Images':'Images or PDF',
    drag:pdf?'Drop a PDF here':imagesOnly?'Drop or paste an image':'Drop a file or paste an image',
    changePage:'<button hidden id="changePage">@Files Change page</button>',
    pdfScripts:'<script defer src="'+root+'pdf.js"></script>',
    pdfDialog:fs.readFileSync('scripts/pages/selection.html','utf8').replace('Use selection',pdf?'Extract from PDF':'Use selection'),
    faq: page.faq.map(([q,a],i)=>'<details'+(i?'':' open')+'><summary>'+q+' @ChevronDown</summary><p>'+a+'</p></details>').join('\n'),
    examples:home?fs.readFileSync('scripts/pages/examples.html','utf8'):'',
    guide:home?fs.readFileSync('scripts/pages/guide.html','utf8'):''
  }
  drawn.clear()
  const html = template.replace(/{{(\w+)}}/g,(_,key)=>{
    if (!(key in fields)) throw Error('Unknown template field '+key)
    return fields[key]
  }).replace(/@([A-Z][A-Za-z0-9]*)/g,(_,name)=>icon(name))
  fs.mkdirSync(out+'/'+page.slug,{recursive:true})
  fs.writeFileSync(out+'/'+page.slug+'index.html', html)
}
require('./redirects.cjs').rules(out)
require('./redirects.cjs').fallback(out)
fs.writeFileSync(out+'/robots.txt','User-agent: *\nAllow: /\n'+(origin?'Sitemap: '+origin+'/sitemap.xml\n':''))
if(origin) fs.writeFileSync(out+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(p=>'<url><loc>'+origin+'/'+p.slug+'</loc></url>').join('\n')+'\n</urlset>\n')
else if (fs.existsSync(out+'/sitemap.xml')) fs.unlinkSync(out+'/sitemap.xml')
const guide = ['index.md','pricing.md','policies.md'].map(file=>fs.readFileSync(out+'/'+file,'utf8')).join('\n')
fs.writeFileSync(out+'/llms-full.txt',guide)
fs.copyFileSync(out+'/llms.txt',out+'/llm.txt')
console.log(out, pages.map(p=>'/'+p.slug))
