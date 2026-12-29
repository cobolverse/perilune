import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png'}
const port=Number(process.env.PORT||4186)
createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  const file=path==='/'?'index.html':path.slice(1)
  const type=types[file.split('.').pop()]
  try{
    if(!type||!/^[a-z0-9-]+\.[a-z0-9]+$/.test(file))throw Error()
    const content=await readFile(new URL('../site/'+file,import.meta.url))
    res.writeHead(200,{'content-type':type,'cache-control':'no-store'});res.end(content)
  }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Flight deck at http://127.0.0.1:'+port))
