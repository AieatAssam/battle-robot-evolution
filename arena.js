import { chassis } from './chassis.js'

const W = 1400
const H = 1000
const CX = 700
const CY = 500
const SCALE = 84
const R = 450
let background

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function makeBackground() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#293136'); bg.addColorStop(.5, '#10191d'); bg.addColorStop(1, '#182329')
  g.fillStyle = bg; g.fillRect(0, 0, W, H)

  // Brushed steel deck with quiet plate seams and a fine coordinate grid.
  for (let y = 18; y < H; y += 4) {
    g.fillStyle = `rgba(190,210,205,${y % 16 === 0 ? .025 : .009})`
    g.fillRect(0, y, W, 1)
  }
  g.strokeStyle = 'rgba(190,205,200,.055)'; g.lineWidth = 1
  for (let x = 40; x < W; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke() }
  for (let y = 20; y < H; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
  // Perimeter deck panels and fasteners.
  g.strokeStyle = 'rgba(220,225,215,.10)'; g.lineWidth = 2
  g.strokeRect(24, 24, W - 48, H - 48)
  for (const x of [74, W - 190]) {
    const steel = g.createLinearGradient(x, 0, x + 116, 0)
    steel.addColorStop(0, '#141e23')
    steel.addColorStop(.5, '#273238')
    steel.addColorStop(1, '#111a1e')
    rectangle(g, x, 105, 116, H - 210, 12, steel, '#3c4d52')
    for (const y of [132, H - 181]) {
      rectangle(g, x + 15, y, 86, 46, 6, '#0e161a', '#5a696b')
      for (let i = 0; i < 6; i++) rectangle(g, x + 24 + i * 11, y + 10, 5, 26, 2, '#34464d')
    }
    fastener(g, x + 16, 118, 4)
    fastener(g, x + 100, H - 118, 4)
  }
  for (let x = 52; x < W - 40; x += 58) for (const y of [42, H - 42]) {
    g.fillStyle = '#596064'; g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#252a2c'; g.beginPath(); g.arc(x, y, 1.2, 0, Math.PI * 2); g.fill()
  }

  // Circular ring foundation and segmented machined flange.
  const ring = (r, color, width) => { g.beginPath(); g.arc(CX, CY, r, 0, Math.PI * 2); g.strokeStyle = color; g.lineWidth = width; g.stroke() }
  g.save(); g.shadowColor = '#000'; g.shadowBlur = 24; g.shadowOffsetY = 12
  g.beginPath(); g.arc(CX, CY, R + 16, 0, Math.PI * 2); g.fillStyle = '#090c0d'; g.fill(); g.restore()
  const metal = g.createRadialGradient(CX - 130, CY - 190, 20, CX, CY, R + 20)
  metal.addColorStop(0, '#465053'); metal.addColorStop(.72, '#292f31'); metal.addColorStop(1, '#111617')
  g.beginPath(); g.arc(CX, CY, R + 20, 0, Math.PI * 2); g.fillStyle = metal; g.fill()
  ring(R + 17, '#778083', 2); ring(R + 8, '#0c1011', 5); ring(R + 2, '#6a7070', 2)

  // Yellow-black hazard band around the outside lip.
  g.save(); g.beginPath(); g.arc(CX, CY, R + 1, 0, Math.PI * 2); g.arc(CX, CY, R - 17, 0, Math.PI * 2, true); g.clip('evenodd')
  g.fillStyle = finish(g, CX - R, CY - R, CX + R, CY + R, [[0, '#f8d66b'], [.52, '#ca9f43'], [1, '#8f6931']])
  g.fillRect(CX - R - 24, CY - R - 24, 2 * (R + 24), 2 * (R + 24))
  g.strokeStyle = '#202526'; g.lineWidth = 12
  for (let k = -900; k < 900; k += 30) { g.beginPath(); g.moveTo(CX - R + k, CY - R - 40); g.lineTo(CX - R + k + 1300, CY + R + 40); g.stroke() }
  g.restore()
  ring(R - 19, '#d9b72f', 2); ring(R - 25, 'rgba(0,0,0,.75)', 2)

  // Dark competition surface.
  const floor = g.createRadialGradient(CX - 110, CY - 145, 25, CX, CY, R - 24)
  floor.addColorStop(0, '#38464b'); floor.addColorStop(.62, '#253237'); floor.addColorStop(1, '#151f23')
  g.beginPath(); g.arc(CX, CY, R - 27, 0, Math.PI * 2); g.fillStyle = floor; g.fill()
  g.save(); g.beginPath(); g.arc(CX, CY, R - 28, 0, Math.PI * 2); g.clip()
  for (let i = 0; i < 2200; i++) {
    const x = CX - R + hash(i + 901) * R * 2
    const y = CY - R + hash(i + 1802) * R * 2
    g.fillStyle = i % 3 === 0 ? 'rgba(201, 220, 221, .11)' : 'rgba(3, 8, 12, .14)'
    g.fillRect(x, y, 1 + hash(i + 2703) * 4, 1)
  }
  // Fine floor grid and sparse scuffs.
  g.strokeStyle = 'rgba(185,198,192,.075)'; g.lineWidth = 1
  for (let x = CX - R; x <= CX + R; x += 30) { g.beginPath(); g.moveTo(x, CY - R); g.lineTo(x, CY + R); g.stroke() }
  for (let y = CY - R; y <= CY + R; y += 30) { g.beginPath(); g.moveTo(CX - R, y); g.lineTo(CX + R, y); g.stroke() }
  for (let i = 0; i < 110; i++) {
    const a = hash(i + 4) * Math.PI * 2, d = Math.sqrt(hash(i + 90)) * (R - 42)
    g.strokeStyle = `rgba(205,210,200,${.025 + hash(i + 2) * .035})`; g.lineWidth = 1
    g.beginPath(); g.moveTo(CX + Math.cos(a) * d, CY + Math.sin(a) * d)
    g.lineTo(CX + Math.cos(a) * (d + 8 + hash(i + 71) * 28), CY + Math.sin(a) * (d + 8 + hash(i + 71) * 28)); g.stroke()
  }
  g.restore()

  // Painted boundaries and concentric scoring circles.
  ring(R - 33, 'rgba(226,230,220,.38)', 2)
  g.lineWidth = 5
  for (let quadrant = 0; quadrant < 4; quadrant++) {
    const angle = quadrant * Math.PI / 2
    g.beginPath()
    g.arc(CX, CY, R - 40, angle - .16, angle + .16)
    g.strokeStyle = 'rgba(223, 230, 224, .48)'
    g.stroke()
  }
  ring(360, 'rgba(196,205,199,.11)', 1); ring(270, 'rgba(196,205,199,.10)', 1)
  ring(180, 'rgba(196,205,199,.10)', 1); ring(90, 'rgba(196,205,199,.11)', 1)
  ring(5, 'rgba(240,235,215,.45)', 2)
  // Radial indexing ticks on the flange.
  for (let i = 0; i < 120; i++) {
    const a = i * Math.PI / 60, major = i % 5 === 0, r1 = R + 3, r2 = R + (major ? 14 : 8)
    g.beginPath(); g.moveTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1); g.lineTo(CX + Math.cos(a) * r2, CY + Math.sin(a) * r2)
    g.strokeStyle = major ? '#aeb4af' : 'rgba(210,215,205,.55)'; g.lineWidth = major ? 2 : 1; g.stroke()
  }
  // Center reference mark and industrial service plates.
  g.strokeStyle = 'rgba(219,223,213,.36)'; g.lineWidth = 2
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 20, CY); g.lineTo(CX + s * 47, CY); g.stroke(); g.beginPath(); g.moveTo(CX, CY + s * 20); g.lineTo(CX, CY + s * 47); g.stroke() }
  g.fillStyle = 'rgba(230,230,215,.7)'; g.font = '700 27px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.save(); g.translate(CX, CY); g.rotate(-Math.PI / 2); g.fillText('01', 0, -R + 52); g.restore()
  g.font = '700 15px monospace'; g.fillStyle = 'rgba(218,220,210,.45)'; g.fillText('RING / 01', CX, CY - R + 83)
  for (const [x, y, rot] of [[CX - R + 53, CY - 8, 0], [CX + R - 53, CY + 8, Math.PI]]) {
    g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = '#171c1e'; g.fillRect(-26, -15, 52, 30)
    g.strokeStyle = '#8b9290'; g.lineWidth = 2; g.strokeRect(-26, -15, 52, 30)
    g.fillStyle = '#d8b630'; g.fillRect(-19, -2, 38, 4)
    for (const xx of [-20, 20]) { g.fillStyle = '#b5bab5'; g.beginPath(); g.arc(xx, 0, 2, 0, 7); g.fill() }
    g.restore()
  }
  // Corner support plates.
  for (const [x, y] of [[38, 38], [W - 38, 38], [38, H - 38], [W - 38, H - 38]]) {
    g.fillStyle = '#303638'; g.fillRect(x - 13, y - 13, 26, 26); g.strokeStyle = '#626a6c'; g.strokeRect(x - 13, y - 13, 26, 26)
    g.fillStyle = '#a7ada8'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill()
  }
  return c
}

function plate(g, points, fill, edge) {
  g.beginPath()
  points.forEach(([x, y], index) => index ? g.lineTo(x, y) : g.moveTo(x, y))
  g.closePath()
  g.fillStyle = fill
  g.fill()
  if (edge) {
    g.strokeStyle = edge
    g.stroke()
  }
}

function rectangle(g, x, y, w, h, radius, fill, edge) {
  g.beginPath()
  g.roundRect(x, y, w, h, radius)
  g.fillStyle = fill
  g.fill()
  if (edge) {
    g.strokeStyle = edge
    g.stroke()
  }
}

function finish(g, x1, y1, x2, y2, stops) {
  const gradient = g.createLinearGradient(x1, y1, x2, y2)
  for (const [at, color] of stops) gradient.addColorStop(at, color)
  return gradient
}

function fastener(g, x, y, radius) {
  g.beginPath()
  g.arc(x, y, radius, 0, Math.PI * 2)
  g.fillStyle = '#101619'
  g.fill()
  g.beginPath()
  g.arc(x - .5, y - .5, radius * .62, 0, Math.PI * 2)
  g.fillStyle = '#a6b5b8'
  g.fill()
  g.fillStyle = '#535f63'
  g.fillRect(x - radius * .5, y - .6, radius, 1.25)
}

const colors = [['#43dfeb', '#117e8a'], ['#ff885a', '#a7442d']]
const treadPositions = new WeakMap()

function treadPosition(bot, previous, halfTrack) {
  let position = treadPositions.get(bot)
  if (position) return position
  const base = (previous && treadPositions.get(previous)) || [0, 0]
  const start = previous?.angle ?? 0
  const delta = (bot.angle ?? 0) - start
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
  const heading = start + turn / 2
  const advance = previous
    ? SCALE * ((bot.x - previous.x) * Math.cos(heading) + (bot.y - previous.y) * Math.sin(heading))
    : 0
  const offset = SCALE * halfTrack * turn
  position = [base[0] - advance - offset, base[1] - advance + offset]
  treadPositions.set(bot, position)
  return position
}

function drawTreads(g, position, track, width, length) {
  for (const [index, side] of [-1, 1].entries()) {
    const x = side * track - width / 2
    const top = -length
    const height = 2 * length
    const rubber = finish(g, x, 0, x + width, 0, [[0, '#0b1215'], [.30, '#3a484d'], [.67, '#252f33'], [1, '#080d0f']])
    rectangle(g, x, top, width, height, width * .38, rubber, '#738084')
    g.save()
    g.clip()
    const pitch = 7
    const phase = ((position[index] % pitch) + pitch) % pitch
    for (let y = top - pitch + phase; y < top + height; y += pitch) {
      plate(g, [[x + 1, y], [x + width / 2, y + 2], [x + width - 1, y], [x + width - 1, y + 3], [x + width / 2, y + 5], [x + 1, y + 3]], '#566467')
      g.fillStyle = '#141e22'
      g.fillRect(x + width * .38, y + 4, width * .24, 2)
    }
    g.restore()
  }
}

function drawWheels(g, track, width, length, omni, position) {
  for(const [i,side] of [-1,1].entries()){
    const x=side*track-width/2
    const radius=length*.38
    rectangle(g,x,-radius,width,2*radius,width*.38,'#11191b','#8b9899')
    g.save()
    g.clip()
    const pitch=omni?7:5
    for(let y=-radius-pitch+((position[i]%pitch)+pitch)%pitch;y<radius;y+=pitch){
      if(omni)rectangle(g,x+1,y,width-2,5,2,'#8c9b9e','#263235')
      else rectangle(g,x+1,y,width-2,2,1,'#495454')
    }
    g.restore()
  }
}

function drawChassis(g, geometry, trait, index, position, bot) {
  const w = geometry.halfWidth * SCALE
  const l = geometry.halfLength * SCALE
  const track = geometry.halfTrack * SCALE
  const outline = geometry.points.map(([ahead, side]) => [side * SCALE, -ahead * SCALE])
  const [color, dark] = colors[index % colors.length]
  const armour = clamp(trait?.armour ?? 1, .5, 1.5)
  const grip = clamp(trait?.grip ?? 1, .5, 1.5)
  const cells = 2 + Math.round((clamp(trait?.capacity ?? 1, .5, 1.5) - .5) * 2)
  const rim = 2 + 3 * armour
  const steel = finish(g, -w, -l, w, l, [[0, '#a6b6b7'], [.21, '#647679'], [.52, '#29393f'], [1, '#10191c']])
  const paint = finish(g, -w, -l, w, l, [[0, color], [.48, dark], [1, '#1a2d34']])

  g.save()
  g.translate(2, 4)
  g.shadowColor = '#030709'
  g.shadowBlur = 10
  plate(g, outline, 'rgba(0, 0, 0, .58)')
  g.restore()

  g.save()
  g.lineJoin = 'round'
  plate(g, outline, '#172329')
  g.clip()
  g.lineWidth = 2 * rim
  g.strokeStyle = steel
  g.stroke()
  g.lineWidth = 2
  g.strokeStyle = '#acb8b8'
  g.stroke()

  const beltWidth = 2 * (w - track - rim) + grip
  if((trait?.wheels??1)===1)drawTreads(g, position, track, Math.max(5,beltWidth), l*.74)
  else drawWheels(g,track,Math.max(6,beltWidth),l,trait.wheels===.5,position)

  g.lineWidth = 1
  plate(g, [[-w * .44, -l * .77], [w * .44, -l * .77], [w * .5, -l * .59], [w * .5, l * .64], [w * .34, l * .77], [-w * .34, l * .77], [-w * .5, l * .64], [-w * .5, -l * .59]], paint, '#788e93')
  rectangle(g, -w * .36, -l * .21, w * .72, l * .73, 3, '#152128', '#829597')

  // Recessed battery cartridge and its captive fasteners.
  const cellWidth = w * .44 / cells
  for (let i = 0; i < cells; i++) {
    const x = -w * .22 + i * cellWidth
    const y = -l * .09
    rectangle(g, x + 1, y, cellWidth - 1.5, l * .46, 1.4, '#303f42', '#5d7072')
    g.fillStyle = '#98a4a0'
    g.fillRect(x + 2, y, cellWidth - 3, 2)
    if (bot) {
      const lit = i < Math.ceil(cells * (bot.energy ?? 1))
      g.fillStyle = lit ? (bot.charging ? '#6ff4d3' : '#d5ee95') : '#1b2929'
      g.fillRect(x + 2, l * .27, cellWidth - 3, 2)
    }
  }

  for (const side of [-1, 1]) {
    for (const y of [-l * .83, l * .83]) fastener(g, side * w * .51, y, 2.6)
    for (const y of [-l * .15, l * .45]) fastener(g, side * w * .28, y, 1.65)
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#111e23'
      g.fillRect(side * w * .40 - 2, l * .16 + i * 3, 4, 1.5)
    }
  }

  // The sensor bar marks the forward end on both versions of the chassis.
  rectangle(g, -w * .39, -l * .61, w * .78, l * .27, 2, '#121e24', '#759598')
  for (const [slot, signal] of [1, 2, 0].entries()) {
    const x = (slot - 1) * w * .22
    const active = Boolean(bot?.signals?.[signal])
    rectangle(g, x - w * .07, -l * .55, w * .14, l * .14, 1.6, active ? '#b8f9e9' : '#344a53', active ? color : '#536c71')
  }
  g.restore()
}

export function drawPortrait(canvas, trait, index = 0) {
  const g = canvas.getContext('2d')
  g.clearRect(0, 0, canvas.width, canvas.height)
  g.save()
  g.translate(canvas.width / 2, canvas.height / 2)
  const scale = Math.min(canvas.width, canvas.height) / 120
  g.scale(scale, scale)
  drawChassis(g, chassis(trait), trait, index, [0, 0])
  g.restore()
}

function drawChargingPad(g, pair) {
  const radius = 1.4 * SCALE
  const reserve = clamp(pair?.[0]?.reserve ?? 0, 0, 1)
  const charging = pair?.some(bot => bot?.charging)
  const active = reserve > 0.005
  const glow = charging && active
  const teal = glow ? '#62e8d2' : active ? '#4ba99f' : '#687779'

  // The pad sits beneath the robots, so it reads as part of the arena floor.
  g.save()
  g.globalAlpha = active ? .78 : .42
  g.beginPath(); g.arc(CX, CY, radius, 0, Math.PI * 2)
  g.fillStyle = 'rgba(7, 20, 22, .36)'; g.fill()
  g.strokeStyle = 'rgba(102, 151, 148, .42)'; g.lineWidth = 2; g.stroke()
  // Fine concentric coil traces.
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.arc(CX, CY, 28 + i * 18, 0, Math.PI * 2)
    g.strokeStyle = `rgba(78, 190, 177, ${glow ? .30 : .19})`
    g.lineWidth = 2; g.stroke()
  }
  g.beginPath(); g.arc(CX, CY, 12, 0, Math.PI * 2)
  g.strokeStyle = 'rgba(101, 206, 192, .26)'; g.lineWidth = 2; g.stroke()

  // Segmented reserve gauge follows the pad's outer rim.
  const segments = 36
  const start = -Math.PI / 2
  for (let i = 0; i < segments; i++) {
    const a0 = start + i * Math.PI * 2 / segments
    const a1 = a0 + Math.PI * 2 / segments - .035
    g.beginPath(); g.arc(CX, CY, radius - 7, a0, a1)
    g.strokeStyle = i < Math.ceil(reserve * segments) ? teal : 'rgba(142, 161, 158, .22)'
    g.globalAlpha = i < Math.ceil(reserve * segments) ? (glow ? .9 : .68) : (active ? .55 : .7)
    g.lineWidth = 3; g.stroke()
  }
  g.globalAlpha = 1

  // Compact readout sits outside the ring and remains legible over the floor.
  const labelX = CX + radius + 19
  const labelY = CY - 9
  g.fillStyle = 'rgba(9, 18, 20, .76)'
  g.beginPath(); g.roundRect(labelX - 5, labelY - 19, 75, 39, 5); g.fill()
  g.fillStyle = active ? '#d0eee7' : '#aab4b2'
  g.font = '700 16px monospace'; g.textAlign = 'left'; g.textBaseline = 'middle'
  g.fillText(`${Math.round(reserve * 100)}%`, labelX + 2, labelY - 3)
  g.font = '600 10px monospace'
  g.fillText('RESERVE', labelX + 2, labelY + 11)
  g.restore()
}

export function draw(canvas, pair, bots, trails) {
  const g = canvas.getContext('2d')
  if (!background) background = makeBackground()
  g.drawImage(background, 0, 0, canvas.width, canvas.height)
  const sx = canvas.width / W, sy = canvas.height / H
  g.save(); g.scale(sx, sy)
  if (trails?.length) {
    const colors = ['#43dfeb', '#ff885a']
    trails.forEach((frame, i) => {
      if (!frame) return
      frame.forEach((p, j) => {
        if (!p || p.x == null || p.y == null) return
        const age = (i + 1) / trails.length
        g.beginPath(); g.arc(CX + p.x * SCALE, CY + p.y * SCALE, 2 + age * 2, 0, Math.PI * 2)
        g.fillStyle = colors[j] || colors[0]; g.globalAlpha = .07 + age * .18; g.fill()
      })
    })
    g.globalAlpha = 1
  }
  drawChargingPad(g, pair)
  pair?.forEach((bot, i) => {
    const trait = bots?.[i]
    const geometry = chassis(trait)
    // Fill in intermediate snapshots on seeks so motion also follows replay scrubbing.
    let prior
    for (const frame of trails ?? []) {
      const sample = frame?.[i]
      if (!sample) continue
      treadPosition(sample, prior, geometry.halfTrack)
      prior = sample
    }
    g.save()
    g.translate(CX + bot.x * SCALE, CY + bot.y * SCALE)
    // Rapier measures forward from +X. Chassis artwork faces up.
    g.rotate((bot.angle ?? 0) + Math.PI / 2)
    drawChassis(g, geometry, trait, i, treadPosition(bot, prior, geometry.halfTrack), bot)
    g.restore()
  })
  g.restore()
}
