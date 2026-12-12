import {openLab} from './browser-fixture.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.addInitScript(()=>{crypto.getRandomValues=a=>{a[0]=29;return a}})
 await openLab(page,process.argv[2])
 if(await page.locator('#pace').count())await page.selectOption('#pace','0')
 const times=[]
 for(let round=1;round<=5;round++){
  await page.waitForFunction(r=>+document.querySelector('#summary b')?.textContent>=r,round,{timeout:120000})
  times.push(Math.round(await page.evaluate(()=>performance.now())))
 }
 await page.click('#pause')
 const details=await page.evaluate(()=>({cores:navigator.hardwareConcurrency,
  status:document.querySelector('#compute')?.textContent,history:document.querySelector('#dependent').textContent}))
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({...details,times,msPerRound:(times.at(-1)-times[0])/4}))
}finally{await browser.close()}
