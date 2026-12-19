const fs=require('node:fs')
const {redirects,legacy}=require('./tasks.cjs')
// Local file servers cannot read edge redirect rules. Serve a noindex fallback there.
function fallback(dir){
  for(const {from,to} of redirects){
    fs.mkdirSync(dir+from,{recursive:true})
    fs.writeFileSync(dir+from+'index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${to}">
<title>InkLift has moved</title></head><body><a href="${to}">Open InkLift</a></body></html>`)
  }
}
function rules(dir){
  fs.writeFileSync(dir+'/_redirects',redirects.flatMap(({from,to})=>[from,from.slice(0,-1)].map(path=>path+' '+to+' 301')).join('\n')+'\n')
}
function archiveGenerated(dir,phase){
  for(const id of Object.keys(legacy)){
    const file='inklift-'+id+'.json'
    if(!fs.existsSync(dir+'/'+file))continue
    const dest='dist/archive-multipage/old-tools-'+phase
    fs.mkdirSync(dest,{recursive:true})
    fs.renameSync(dir+'/'+file,dest+'/'+file)
  }
}
module.exports={fallback,rules,archiveGenerated}
