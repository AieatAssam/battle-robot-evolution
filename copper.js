const clearance = 0.2
const edgeClearance = 0.3
const epsilon = 1e-8
const copperLayers = ['F.Cu', 'In1.Cu', 'In2.Cu', 'B.Cu']

// Copper is an axis-aligned rectangle swept by a disk. For a round
// pad or via, the rectangle is a point. For a trace, it is a line.
function shape(x1, y1, x2, y2, radius, layers, net, label) {
  return {
    left: Math.min(x1, x2), right: Math.max(x1, x2),
    top: Math.min(y1, y2), bottom: Math.max(y1, y2),
    radius, layers, net, label,
  }
}

function gap(a, b) {
  const dx = Math.max(a.left - b.right, b.left - a.right, 0)
  const dy = Math.max(a.top - b.bottom, b.top - a.bottom, 0)
  return Math.hypot(dx, dy) - a.radius - b.radius
}

export function checkCopper(layout, routing) {
  const issues = []
  const pads = layout.components.flatMap(({ ref, pads }) => pads.map(pad => {
    const { x, y, pin, diameter, net } = pad
    const label = `${ref} pin ${pin}`
    const half = diameter / 2
    return String(pin) === '1'
      ? shape(x - half, y - half, x + half, y + half, 0, copperLayers, net, label)
      : shape(x, y, x, y, half, copperLayers, net, label)
  }))
  const traces = []
  for (const [index, { x1, y1, x2, y2, layer, net }] of routing.tracks.entries()) {
    const label = `track ${index + 1} (${net})`
    if (x1 !== x2 && y1 !== y2) {
      issues.push(`${label} is diagonal`)
      continue
    }
    traces.push(shape(x1, y1, x2, y2, 0.1, [layer], net, label))
  }
  const vias = routing.vias.map(({ x, y, net }, index) =>
    shape(x, y, x, y, 0.3, copperLayers, net, `via ${index + 1} (${net})`))
  const copper = [...pads, ...traces, ...vias]
  const parents = copper.map((_, index) => index)

  function root(index) {
    while (parents[index] !== index) {
      parents[index] = parents[parents[index]]
      index = parents[index]
    }
    return index
  }

  for (const [index, a] of copper.entries()) {
    const edge = Math.min(a.left, a.top, layout.width - a.right, layout.height - a.bottom)
    if (edge - a.radius < edgeClearance - epsilon) {
      issues.push(`Board edge clearance below 0.3 mm at ${a.label}`)
    }

    for (let previous = 0; previous < index; previous++) {
      const b = copper[previous]
      const distance = gap(a, b)
      if (distance >= clearance - epsilon || !a.layers.some(layer => b.layers.includes(layer))) continue
      if (a.net != null && a.net === b.net) {
        if (distance <= epsilon) parents[root(previous)] = root(index)
      } else {
        issues.push(`Copper clearance below 0.2 mm between ${b.label} and ${a.label}`)
      }
    }
  }

  const connected = new Map()
  for (const [index, pad] of pads.entries()) {
    if (pad.net == null || pad.net === 'GND' || pad.net === 'VCC') continue
    const group = root(index)
    if (!connected.has(pad.net)) connected.set(pad.net, group)
    else if (connected.get(pad.net) !== group) issues.push(`Open net ${pad.net} at ${pad.label}`)
  }

  return issues
}
