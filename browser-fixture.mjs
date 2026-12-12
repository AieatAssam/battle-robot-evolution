import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

// A real loopback origin also serves nested worker requests in Chrome.
export async function openLab(page,root='dist'){
 const types={'.css':'text/css','.js':'text/javascript','.html':'text/html'}
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const file=path==='/'?'/index.html':path
  if(!/^\/[a-zA-Z0-9._/-]+$/.test(file)||file.includes('..'))return res.writeHead(400).end()
  try{
   const data=await readFile(root+file)
   res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'}).end(data)
  }catch{res.writeHead(404).end()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 page.on('close',()=>server.close())
 await page.goto('http://127.0.0.1:'+server.address().port+'/')
}
