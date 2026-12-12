const copperLayers = ['F.Cu', 'In1.Cu', 'In2.Cu', 'B.Cu']
const edgeSetback = 0.5
const silkStroke = 0.12
const silkClearance = 0.25

const quoted = value => JSON.stringify(String(value))
const mm = value => Number(value.toFixed(4))
const point = (x, y) => `${mm(x)} ${mm(y)}`

function silkLine(x1, y1, x2, y2, pads) {
  const dx = x2 - x1
  const dy = y2 - y1
  const lengthSquared = dx * dx + dy * dy
  let spans = [[0, 1]]
  for (const { x, y, diameter } of pads) {
    const center = ((x - x1) * dx + (y - y1) * dy) / lengthSquared
    const distance = Math.hypot(x - (x1 + center * dx), y - (y1 + center * dy))
    // Enclose square pin-one pads too, including their corners.
    const radius = diameter * Math.SQRT1_2 + silkClearance + silkStroke / 2
    if (distance >= radius) continue
    const half = Math.sqrt((radius * radius - distance * distance) / lengthSquared)
    const low = center - half
    const high = center + half
    spans = spans.flatMap(([start, end]) => {
      if (high <= start || low >= end) return [[start, end]]
      return [[start, Math.min(low, end)], [Math.max(high, start), end]]
        .filter(([a, b]) => (b - a) * Math.sqrt(lengthSquared) >= 0.2)
    })
  }
  return spans.map(([start, end]) =>
    `    (fp_line (start ${point(x1 + dx * start, y1 + dy * start)}) (end ${point(x1 + dx * end, y1 + dy * end)}) (stroke (width ${silkStroke}) (type solid)) (layer "F.SilkS"))`)
}

function componentText(component, nets) {
  const { ref, value, footprint, x, y, w, h, pads } = component
  const left = -w / 2
  const right = w / 2
  const top = -h / 2
  const bottom = h / 2
  const relativePads = pads.map(pad => ({ ...pad, x: pad.x - x, y: pad.y - y }))
  const silk = [
    [left, top, left, bottom],
    [left, bottom, right, bottom],
    [right, bottom, right, top],
  ]
  if (/DIP/i.test(footprint)) {
    const notch = Math.min(w / 4, 1)
    silk.push([left, top, -notch, top], [-notch, top, -notch / 2, top + 0.65],
      [-notch / 2, top + 0.65, notch / 2, top + 0.65],
      [notch / 2, top + 0.65, notch, top], [notch, top, right, top])
  } else {
    silk.push([left, top, right, top])
  }
  const referenceY = Math.min(top - 0.9, ...relativePads.map(pad => pad.y - pad.diameter / 2 - 0.75))
  return [
    `  (footprint ${quoted(footprint)} (layer "F.Cu") (at ${point(x, y)})`,
    '    (attr through_hole)',
    `    (property "Reference" ${quoted(ref)} (at 0 ${mm(referenceY)} 0) (layer "F.SilkS") (effects (font (size 0.9 0.9) (thickness 0.13))))`,
    `    (property "Value" ${quoted(value)} (at 0 ${mm(bottom + 0.9)} 0) (layer "F.Fab") (effects (font (size 0.9 0.9) (thickness 0.13))))`,
    ...silk.flatMap(line => silkLine(...line, relativePads)),
    ...relativePads.map(({ pin, x, y, net, diameter, drill }) =>
      `    (pad ${quoted(pin)} thru_hole ${String(pin) === '1' ? 'rect' : 'circle'} (at ${point(x, y)}) (size ${point(diameter, diameter)}) (drill ${mm(drill)}) (layers "*.Cu" "*.Mask")${net == null ? '' : ` (net ${nets.get(net)} ${quoted(net)})`})`),
    '  )',
  ]
}

function planeText(net, layer, nets, width, height) {
  const left = edgeSetback
  const top = edgeSetback
  const right = width - edgeSetback
  const bottom = height - edgeSetback
  return [
    `  (zone (net ${nets.get(net)}) (net_name ${quoted(net)}) (layer ${quoted(layer)})`,
    '    (hatch edge 0.5)',
    '    (connect_pads (clearance 0.3))',
    '    (min_thickness 0.25)',
    '    (fill yes (thermal_gap 0.3) (thermal_bridge_width 0.3))',
    `    (polygon (pts (xy ${point(left, top)}) (xy ${point(right, top)}) (xy ${point(right, bottom)}) (xy ${point(left, bottom)})))`,
    '  )',
  ]
}

export function pcbText(layout, routing) {
  const { width, height, components } = layout
  const { tracks, vias } = routing
  const names = new Set([
    'GND', 'VCC',
    ...components.flatMap(({ pads }) => pads.map(({ net }) => net)),
    ...tracks.map(({ net }) => net),
    ...vias.map(({ net }) => net),
  ])
  names.delete(null)
  names.delete(undefined)
  const nets = new Map([...names].sort().map((name, index) => [name, index + 1]))
  return [
    '(kicad_pcb (version 20240108) (generator "ringlab")',
    '  (general (thickness 1.6))',
    '  (paper "A4")',
    '  (layers',
    ...copperLayers.map((layer, index) => `    (${index === 3 ? 31 : index} ${quoted(layer)} signal)`),
    '    (36 "B.SilkS" user "B.Silkscreen")',
    '    (37 "F.SilkS" user "F.Silkscreen")',
    '    (38 "B.Mask" user)',
    '    (39 "F.Mask" user)',
    '    (44 "Edge.Cuts" user)',
    '    (49 "F.Fab" user)',
    '  )',
    '  (setup (pad_to_mask_clearance 0))',
    '  (net 0 "")',
    ...[...nets].map(([net, index]) => `  (net ${index} ${quoted(net)})`),
    ...components.flatMap(component => componentText(component, nets)),
    `  (gr_rect (start 0 0) (end ${point(width, height)}) (stroke (width 0.05) (type solid)) (fill none) (layer "Edge.Cuts"))`,
    ...tracks.map(({ x1, y1, x2, y2, layer, net }) =>
      `  (segment (start ${point(x1, y1)}) (end ${point(x2, y2)}) (width 0.2) (layer ${quoted(layer)}) (net ${nets.get(net)}))`),
    ...vias.map(({ x, y, net }) =>
      `  (via (at ${point(x, y)}) (size 0.6) (drill 0.3) (layers "F.Cu" "B.Cu") (net ${nets.get(net)}))`),
    ...planeText('GND', 'In1.Cu', nets, width, height),
    ...planeText('VCC', 'In2.Cu', nets, width, height),
    ')',
    '',
  ].join('\n')
}
