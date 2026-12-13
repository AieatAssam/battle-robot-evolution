import {openLab} from './browser-fixture.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:760},deviceScaleFactor:2})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{crypto.getRandomValues=a=>{a[0]=29;return a}})
 await openLab(page)
 await page.selectOption("#pace","-1")
 const tap=s=>page.locator(s).tap()
 await page.waitForSelector('#ancestry button[data-conflict]')
 await tap('#pause')
 assert.equal(await page.locator('#inventory div').count(),9)
 await tap('#fieldNotes summary')
 assert.equal(await page.locator('#leaders div').count(),4)
 assert.match(await page.locator('#movement').innerText(),/pivoted/)
 assert.match(await page.locator('#leaders').innerText(),/delayed only/)
 assert.match(await page.locator('#leaders').innerText(),/Ground softness/)
 await tap('#fieldNotes summary')
 await page.screenshot({path:'/private/tmp/woodland.png',scale:'css'})
 await tap('#ancestry button[data-conflict]:first-of-type')
 await page.waitForSelector('#probe button')
 await tap('#pause')
 if(await page.locator('#legs span').count()){
  assert.equal(await page.locator('#legs span').count(),6)
  assert.equal(await page.locator('#trialWins').innerText(),(await page.locator('.legW').count())+'/6 wins')
 }
 await tap('#memoryLab summary')
 await tap('#study')
 await page.waitForSelector('#studyResults p')
 assert.equal(await page.locator('#studyResults p').count(),2)
 await tap('#archive summary')
 await tap('#probe button:first-child')
 await page.selectOption('#bot',{index:1})
 assert.match(await page.locator('#timing').textContent(),/NAND stages.*fan-out/)
 assert.match(await page.locator('#conditioned').textContent(),/Raw.*\nFiltered/)
 for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024]]){
  await page.setViewportSize({width,height})
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
  await tap('#fresh')
  assert.ok(await page.locator('#setup').isVisible())
  await tap('#cancel')
  console.log('fit',width,height)
 }
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>scrollTo(0,0))
 await page.screenshot({path:'/private/tmp/relay-phone.png',scale:'css'})
 const portraits=page.locator('#portraits canvas')
 assert.equal(await portraits.count(),3)
 assert.ok(await portraits.evaluateAll(nodes=>nodes.every(c=>c.getContext('2d').getImageData(120,120,1,1).data[3]>0)))
 await page.locator('#lineage').screenshot({path:'/private/tmp/relay-bodies.png',scale:'css'})
 await tap('#layout')
 await page.waitForSelector('#getBoard',{timeout:15000})
 assert.equal(await page.locator('#checks .pass').count(),3)
 for(const id of ['diagram','hdl','pcb','bom','vectors','getBoard','save']){
  const [file]=await Promise.all([page.waitForEvent('download'),tap('#'+id)])
  assert.equal(await file.failure(),null)
 }
 await tap('#again')
 await page.waitForFunction(()=>+document.querySelector('#seek').value>0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
