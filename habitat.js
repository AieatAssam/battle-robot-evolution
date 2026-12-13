import { drawPortrait } from './arena.js'

const W = 1400
const H = 1000
const TAU = 2 * Math.PI
const accents = ['#86e9e3', '#ffab7c', '#dfb9f7', '#f5de93', '#9fe996']
const portraits = new WeakMap()
let landscape

function surface(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

function ellipse(g, x, y, a, b, rotation, color) {
  g.beginPath()
  g.ellipse(x, y, a, b, rotation, 0, TAU)
  g.fillStyle = color
  g.fill()
}

function polygon(g, points, fill) {
  g.beginPath()
  g.moveTo(...points[0])
  for (const p of points.slice(1)) g.lineTo(...p)
  g.closePath()
  g.fillStyle = fill
  g.fill()
}

function canopy(g, x, y, r, random) {
  // Stacked whorls with broken tips catch the light on the northwest side.
  const hue = 92 + random() * 43
  for (let tier = 0; tier < 4; tier++) {
    const radius = r * (1 - tier * .23)
    const cy = y - tier * r * .12
    const count = 11 - tier
    const start = random() * TAU
    for (let i = 0; i < count; i++) {
      const angle = start + i * TAU / count
      const size = radius * (.78 + random() * .25)
      const at = (a, d) => [x + Math.cos(a) * d, cy + Math.sin(a) * d * .81]
      const light = 18 + tier * 3 - 6 * Math.cos(angle - .8) + random() * 4
      polygon(g, [[x, cy], at(angle - .54, size * .56), at(angle - .25, size * .64),
        at(angle - .21, size * .87), at(angle - .08, size * .78), at(angle, size),
        at(angle + .21, size * .7), at(angle + .34, size * .77), at(angle + .51, size * .47)],
      'hsl(' + hue + ' 26% ' + light + '%)')
      polygon(g, [[x, cy], at(angle - .22, size * .69), at(angle, size * .93)],
        'rgba(175,193,128,.11)')
    }
  }
}

function stone(g, x, y, r, random) {
  const corners = Array.from({length: 7}, (_, i) => {
    const a = (i + random() * .4) * TAU / 7
    return [x + r * Math.cos(a), y + r * .69 * Math.sin(a)]
  })
  ellipse(g, x + r * .26, y + r * .38, r, r * .63, .2, '#24322265')
  polygon(g, corners, '#727a67')
  polygon(g, [corners[0], corners[1], corners[2], [x - r * .15, y - r * .18]], '#535f54')
  polygon(g, [corners[3], corners[4], corners[5], [x + r * .36, y - r * .22]], '#a2a58d')
}

function makeLandscape() {
  const c = surface(W, H)
  const g = c.getContext('2d')
  let seed = 72591
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  g.fillStyle = '#697650'
  g.fillRect(0, 0, W, H)
  const wash = (x, y, r, color) => {
    const light = g.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, 'transparent')
    g.fillStyle = light
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  for (let i = 0; i < 700; i++) {
    wash(random() * W, random() * H, 12 + random() * 145,
      ['#bdba7760', '#274a3f68', '#b69d684a', '#89a35950'][i % 4])
  }
  const trails = [
    [[-75,770],[190,660,290,709,457,567],[655,393,823,529,998,373],[1152,236,1248,239,1455,222]],
    [[487,550],[581,461,550,349,587,259],[618,176,733,120,764,-36]],
    [[914,432],[981,490,1012,531,1150,596],[1251,642,1328,738,1450,745]]
  ]
  for (const [k, trail] of trails.entries()) {
    g.beginPath()
    g.moveTo(...trail[0])
    for (const segment of trail.slice(1)) g.bezierCurveTo(...segment)
    for (let j = 8; j > 0; j--) {
      g.lineWidth = (k ? 13 : 27) + j * 4
      g.strokeStyle = '#b4a17d14'
      g.stroke()
    }
  }
  for (let i = 0; i < 32000; i++) {
    const x = random() * W, y = random() * H
    g.strokeStyle = i % 3 ? '#31493736' : '#dbd59d56'
    g.lineWidth = .5 + random() * 1.2
    g.beginPath()
    g.moveTo(x - 2, y - 2)
    g.lineTo(x, y)
    g.lineTo(x + 1 + random() * 2, y - 1 - random() * 3)
    g.stroke()
  }
  const trees = []
  for (const [cx, cy, spread, count] of [[80,45,218,61],[378,-35,173,39],
    [1040,-36,175,53],[1360,102,168,58],[-32,405,130,28],[1430,458,166,41],
    [89,975,200,58],[420,1040,169,42],[1250,970,246,86],[898,918,94,12],
    [310,270,74,10],[1050,611,61,7]]) {
    for (let i = 0; i < count; i++) {
      const a = random() * TAU, d = Math.sqrt(random()) * spread
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .78
      const r = 13 + random() * 30
      trees.push({x, y, r})
      ellipse(g, x + r * .34, y + r * .4, r * 1.05, r * .75, .58, '#1d332c45')
    }
  }
  for (let i = 0; i < 65; i++) {
    const x = random() * W, y = random() * H
    const r = 4 + random() * 12
    stone(g, x, y, r, random)
    stone(g, x + r * 1.45, y + r * .6, r * .36, random)
  }
  trees.sort((a,b) => a.y - b.y)
  for (const t of trees) canopy(g, t.x, t.y, t.r, random)
  return c
}

function floorTrace(g,grid,frame){
  const levels=grid?.frames[frame]
  if(!levels)return
  const {left,top,cols,w,h}=grid
  g.save()
  for(let i=0;i<levels.length;i++){
    const x=left+(i%cols)*w,y=top+Math.floor(i/cols)*h
    const remaining=levels[i]/255
    if(remaining===1){
      g.fillStyle='#ccf8cc55'
      g.fillRect(x+w/2-1.5,y+h/2-1.5,3,3)
      continue
    }
    g.fillStyle='#0d252ca3'
    g.beginPath()
    g.roundRect(x+2,y+2,w-4,h-4,7)
    g.fill()
    g.fillStyle='#c0ebdb45'
    g.fillRect(x+10,y+h-10,w-20,3)
    g.fillStyle='#8cf2cf'
    g.fillRect(x+10,y+h-10,(w-20)*remaining,3)
  }
  g.restore()
}

export function drawHabitat(canvas, robots, sites, time = 0, frame = 0) {
  landscape ??= makeLandscape()
  const g = canvas.getContext('2d')
  g.save()
  g.scale(canvas.width / W, canvas.height / H)
  g.drawImage(landscape, 0, 0)
  for (const site of sites) {
    floorTrace(g,site.floor,frame)
    const x = site.x * W, y = site.y * H
    ellipse(g, x + 3, y + 5, 25, 23, 0, '#26352f60')
    ellipse(g, x, y, 23, 23, 0, '#344d46')
    g.strokeStyle = '#b6c9a1'
    g.lineWidth = 2
    g.stroke()
    for (let i = 0; i < 4; i++) {
      g.beginPath()
      g.arc(x, y, 17, i * TAU / 4, (i + .8) * TAU / 4)
      g.strokeStyle = '#9ac6a2'
      g.stroke()
    }
    g.globalAlpha = .86 + .14 * Math.sin(time / 750)
    polygon(g, [[x+3,y-11],[x-7,y+2],[x-1,y+2],[x-3,y+11],[x+8,y-3],[x+2,y-3]], '#dcf2bd')
    g.globalAlpha = 1
  }
  g.font = 'bold 16px ui-monospace, monospace'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const {x, y, angle, bot, group} of robots) {
    const index = Math.abs(Math.trunc(Number(group) || 0)) % accents.length
    let portrait = portraits.get(bot)
    if (!portrait || portrait.index !== index) {
      const sprite = surface(120, 120)
      drawPortrait(sprite, bot, index)
      portrait = {sprite, index}
      portraits.set(bot, portrait)
    }
    const px = x * W, py = y * H
    g.save()
    g.translate(px, py)
    g.rotate(angle + Math.PI / 2)
    g.drawImage(portrait.sprite, -32, -32, 64, 64)
    g.restore()
    const label = '#' + bot.id
    const width = g.measureText(label).width + 15
    const labelX = Math.min(W - width / 2, Math.max(width / 2, px))
    const labelY = Math.min(H - 12, py + 30)
    g.fillStyle = '#172a24e6'
    g.beginPath()
    g.roundRect(labelX - width / 2, labelY - 11, width, 22, 5)
    g.fill()
    g.fillStyle = accents[index]
    g.fillText(label, labelX, labelY + 1)
  }
  g.restore()
}
