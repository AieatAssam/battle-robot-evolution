import test from 'node:test'
import assert from 'node:assert/strict'
import {board} from './hardware.js'
import {analyzeBench} from './bench-analysis.js'

test('registers split logic paths and tied NAND inputs count as separate pins', () => {
  const result = analyzeBench(board([
    {op:'AND', a:0, b:1}, {op:'DELAY', a:9}, {op:'NOT', a:10}
  ]))
  assert.equal(result.depth, 2)
  assert.equal(result.logicDelayNs, 30)
  assert.equal(result.fanOut, 2)
})

test('passive release follows the bias resistor and series resistor', () => {
  const pcb = board([])
  const result = analyzeBench(pcb)
  assert.deepEqual(result.filters.TICK, {bias:'low', chargeMs:12.4, dischargeMs:15.1})
  assert.deepEqual(result.filters.RESET_N, {bias:'high', chargeMs:68.6, dischargeMs:56.6})
  const cap = pcb.parts.find(p => p.ref.startsWith('C') && p.pins.includes('RC_IN0'))
  for (const [value, chargeMs] of [['220nF', 12.4], ['680nF', 38.5], ['1.5uF', 84.9]]) {
    cap.value = value
    assert.equal(analyzeBench(pcb).filters.IN0.chargeMs, chargeMs)
  }
})
