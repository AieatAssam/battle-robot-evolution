import {openLab} from './browser-fixture.mjs'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
const [prefix,root='dist',rounds='12',...seeds]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const seed of seeds.map(Number)){
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  await page.addInitScript(s=>{crypto.getRandomValues=a=>{a[0]=s;return a}},seed)
  const start=Number(process.env.START_ROUND??0)
  if(start){
   let raw=await readFile(process.env.FROM+'-'+seed+'-'+start+'.json','utf8')
   if(process.env.PULSED!==undefined){
    const saved=JSON.parse(raw)
    saved.pulsed=process.env.PULSED==='1'
    raw=JSON.stringify(saved)
   }
   await page.addInitScript(data=>localStorage.setItem('relay-checkpoint-2',data),raw)
  }
  await openLab(page,root)
  await page.selectOption('#pace','0')
  for(let r=start;r<=Number(rounds);r+=4){
   await page.waitForFunction(round=>JSON.parse(localStorage.getItem('relay-checkpoint-2'))?.round>=round,r,{timeout:120000})
   const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('relay-checkpoint-2')))
   if(state.origin!==seed)throw Error('Wrong seed')
   if(state.round!==r)throw Error('Missed round '+r)
   console.log(prefix,seed,r,await page.evaluate(()=>Math.round(performance.now())))
   await writeFile(prefix+'-'+seed+'-'+r+'.json',JSON.stringify(state))
  }
  await page.close()
 }
}finally{await browser.close()}
