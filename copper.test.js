import test from 'node:test'
import assert from 'node:assert/strict'
import { checkCopper } from './copper.js'
import { design } from './pcb.js'
import { makeCircuit } from './logic.js'

test('founder PCB passes signal continuity and copper clearance checks', () => {
  const { layout, routing } = design(makeCircuit())
  assert.deepEqual(checkCopper(layout, routing), [])
  assert.ok(checkCopper(layout, { ...routing, tracks: [] }).some(issue => issue.startsWith('Open net ')))
})

test('a via joins opposite-layer traces that meet in the middle of a segment', () => {
  const layout = {
    width: 10, height: 10,
    components: [{ ref: 'J1', pads: [
      { pin: 1, x: 2, y: 5, diameter: 1.6, net: 'A' },
      { pin: 2, x: 5, y: 8, diameter: 1.6, net: 'A' },
    ] }],
  }
  const tracks = [
    { x1: 2, y1: 5, x2: 8, y2: 5, layer: 'F.Cu', net: 'A' },
    { x1: 5, y1: 5, x2: 5, y2: 8, layer: 'B.Cu', net: 'A' },
  ]
  const vias = [{ x: 5, y: 5, net: 'A' }]
  assert.deepEqual(checkCopper(layout, { tracks, vias }), [])
  assert.deepEqual(checkCopper(layout, { tracks, vias: [] }), ['Open net A at J1 pin 2'])
})

test('square pad corners and via radii count toward clearance', () => {
  const layout = {
    width: 10, height: 10,
    components: [{ ref: 'J1', pads: [
      { pin: 1, x: 2, y: 2, diameter: 1.6, net: 'GND' },
      { pin: 2, x: 8, y: 8, diameter: 1.6, net: 'GND' },
    ] }],
  }
  const tracks = [{ x1: 3, y1: 3, x2: 4, y2: 3, layer: 'B.Cu', net: 'A' }]
  const vias = [{ x: 0.5, y: 5, net: 'A' }]
  assert.deepEqual(checkCopper(layout, { tracks, vias }), [
    'Copper clearance below 0.2 mm between J1 pin 1 and track 1 (A)',
    'Board edge clearance below 0.3 mm at via 1 (A)',
  ])
})
