// Local, same-origin fixtures for the canvas photo and PDF module worker.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.mp4':'video/mp4','.jpg':'image/jpeg','.wasm':'application/wasm'}
module.exports=async function serve(folder='public'){
  const root=path.resolve(folder)
  const server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost')
    const file=path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''))
    if (!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
      res.writeHead(404).end()
      return
    }
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'})
    fs.createReadStream(file).pipe(res)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>server.close()}
}
