// Nominal educational model. The lowered NAND list is in topological order.
const nandDelayNs = 15
const risingThreshold = 0.7
const fallingThreshold = 0.3

function magnitude(part) {
  const match = /^(\d+(?:\.\d+)?)\s*([knuµpM]?)(?:F|Ω)?(?:\s|$)/.exec(part.value)
  if (!match) throw new Error('Unsupported component value on ' + part.ref)
  const scale = {'':1, k:1e3, M:1e6, u:1e-6, µ:1e-6, n:1e-9, p:1e-12}
  return Number(match[1]) * scale[match[2]]
}

function filterTimes(parts, name) {
  const raw = 'RAW_' + name
  const rc = 'RC_' + name
  const between = (prefix, a, b) => parts.find(p =>
    p.ref.startsWith(prefix) && p.pins.includes(a) && p.pins.includes(b))
  const pullUp = between('R', raw, 'VCC')
  const pull = pullUp ?? between('R', raw, 'GND')
  const bias = pullUp ? 'high' : 'low'
  const series = magnitude(between('R', raw, rc))
  const capacitance = magnitude(between('C', rc, 'GND'))
  const released = series + magnitude(pull)
  const crossingMs = (resistance, fractionRemaining) =>
    Math.round(-1e4 * resistance * capacitance * Math.log(fractionRemaining)) / 10
  return {
    bias,
    chargeMs: crossingMs(pullUp ? released : series, 1 - risingThreshold),
    dischargeMs: crossingMs(pullUp ? series : released, fallingThreshold)
  }
}

export function analyzeBench({network, parts}) {
  const stages = new Map()
  const loads = new Map()
  let depth = 0
  let fanOut = 0
  let fanOutNet = null
  function countInput(net) {
    if (net === 'VCC' || net === 'GND') return
    const pins = (loads.get(net) ?? 0) + 1
    loads.set(net, pins)
    if (pins > fanOut) {
      fanOut = pins
      fanOutNet = net
    }
  }
  for (const {a, b, y} of network.nands) {
    const stage = 1 + Math.max(stages.get(a) ?? 0, stages.get(b) ?? 0)
    stages.set(y, stage)
    depth = Math.max(depth, stage)
    countInput(a)
    countInput(b)
  }
  for (const {d} of network.ffs) countInput(d)
  const ports = [...network.signals.slice(0, 8), 'TICK', 'RESET_N']
  return {
    depth, fanOut, fanOutNet, logicDelayNs: depth * nandDelayNs,
    filters: Object.fromEntries(ports.map(name => [name, filterTimes(parts, name)])),
    assumptions: 'Logic delay assumes 15 ns per NAND stage between register boundaries and excludes register, input-buffer and wiring delays. Fan-out counts NAND and flip-flop data-input pins on each signal. RC times assume nominal parts, an ideal contact to the opposite rail, a fully settled starting voltage and Schmitt thresholds of 0.7 VCC rising and 0.3 VCC falling.'
  }
}
