// Render the local draft fields for functional checks without a remote site.
const fs = require('node:fs')
const {chromium}=require('./playwright.cjs')
const serve=require('./server.cjs')
const root='dist/gefeisites'
const read=name=>fs.readFileSync(root+'/'+name,'utf8')
const json=name=>JSON.parse(read(name))
function render(phase){
  const dir='phase-'+phase
  const out='dist/preview-'+phase
  fs.cpSync(root+'/static',out,{recursive:true})
  fs.cpSync(root+'/'+dir+'/static',out,{recursive:true})
  fs.writeFileSync(out+'/style.css',read('theme/style.css'))
  for(const record of json(dir+'/pages.json')){
    const tool=record.tool?json(dir+'/tools/'+record.tool+'.json'):{}
    const fields={
      'content.locale':record.content.locale,
      'content.editor':record.content.editor,
      '@icon':'',
      'tool.key':tool.key,'tool.html':tool.html,
      '@head':'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+record.title+'</title><link rel="stylesheet" href="/style.css">',
      '@body_end':!record.tool?'':'<script src="/'+tool.key+'.js"></script>'
    }
    const html=read('theme/'+record.template).replace(/{{{?\s*([@a-z_.]+)\s*}}}?/g,(_,key)=>{
      if(!(key in fields))throw Error(key)
      return fields[key]
    })
    fs.mkdirSync(out+record.path,{recursive:true})
    fs.writeFileSync(out+record.path+'index.html',html)
    if(record.tool)fs.writeFileSync(out+'/'+tool.key+'.js',tool.js)
  }
  return out
}
;(async()=>{
  const browser=await chromium.launch({headless:true})
  const server=await serve(render(1))
  try{
    await require('./routes.cjs')(browser,server,render(2))
    console.log('PASS local GeFeiSites template simulation')
  }finally{server.close();await browser.close()}
})()
