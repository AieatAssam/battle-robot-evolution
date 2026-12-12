import {test} from 'node:test'
import assert from 'node:assert/strict'
import {totalMass,impactLoss,interference} from './damage.js'
test('touches and separating contacts are harmless, energetic impacts scale with speed',()=>{
 for(const speed of [-3,0,.4,.65])assert.equal(impactLoss(speed,1,1),0)
 assert.ok(impactLoss(3,1,1)>impactLoss(2,1,1))
 assert.ok(impactLoss(3,1,1)>impactLoss(3,1,1,1.5))
 assert.ok(impactLoss(3,1,1)<impactLoss(3,1,3))
})
test('protection adds mass and insulation shortens temporary faults',()=>{
 assert.ok(totalMass({mass:1,armour:1.5,insulation:1.5})>1)
 assert.ok(interference(1.5)<interference(.5))
})
