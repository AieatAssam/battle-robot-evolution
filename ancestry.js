import './ancestry.css'

const views = new WeakMap()
const svgNS = 'http://www.w3.org/2000/svg'

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function lineage(events) {
  const previous = new Map()
  const links = []
  for (const event of events) {
    for (const [slot, robot] of event.parents.entries()) {
      const origin = previous.get(robot)
      if (origin) links.push({ ...origin, to: event, robot, slot })
    }
    const donor = previous.get(event.donor)
    if (donor) {
      links.push({ ...donor, to: event, robot: event.donor, kind: 'graft', slot: 2 })
    }
    for (const robot of event.parents) previous.set(robot, { from: event, kind: 'rival' })
    if (event.winner != null) previous.set(event.winner, { from: event, kind: 'survivor' })
    for (const robot of event.children) previous.set(robot, { from: event, kind: 'child' })
  }
  return links
}

function branchEvents(events, robot) {
  const family = new Set([robot])
  const found = new Set()
  // Walk forward through descendants, including recorded contributions.
  for (const event of events) {
    if (event.parents.some(id => family.has(id)) || family.has(event.donor)) found.add(event.id)
    if (family.has(event.winner) || family.has(event.donor)) {
      for (const child of event.children) family.add(child)
    }
  }
  const ancestors = new Set([robot])
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]
    if (event.children.some(child => ancestors.has(child))) {
      found.add(event.id)
      if (event.winner != null) ancestors.add(event.winner)
      if (event.donor != null) ancestors.add(event.donor)
    }
    if (event.parents.some(id => ancestors.has(id))) found.add(event.id)
  }
  return found
}

const cardWidth = 176
const cardHeight = 84
const laneWidth = 208
const rowHeight = 144
const rulerWidth = 54
const headingHeight = 30

function layout(events) {
  const rows = new Map()
  const needed = new Map()
  const positions = new Map()
  for (const event of events) {
    if (!rows.has(event.round)) rows.set(event.round, new Map())
    const islands = rows.get(event.round)
    const index = islands.get(event.island) || 0
    islands.set(event.island, index + 1)
    needed.set(event.island, Math.max(needed.get(event.island) || 0, index + 1))
    positions.set(event.id, { index })
  }
  const rounds = [...rows.keys()].sort((a, b) => b - a)
  const rowIndex = new Map(rounds.map((round, i) => [round, i]))
  let lanes = 0
  const groups = new Map()
  for (const island of [...needed.keys()].sort((a, b) => a - b)) {
    groups.set(island, { start: lanes, size: needed.get(island) })
    lanes += needed.get(island)
  }
  for (const event of events) {
    const pos = positions.get(event.id)
    pos.x = rulerWidth + (groups.get(event.island).start + pos.index) * laneWidth + 8
    pos.y = headingHeight + rowIndex.get(event.round) * rowHeight + 24
  }
  return { positions, rounds, groups, width: rulerWidth + lanes * laneWidth }
}

function wirePath(a, b, link) {
  const offset = { survivor: 40, child: 120, rival: 84, graft: 148 }
  const start = a.x + offset[link.kind]
  const end = b.x + [44, 122, 148][link.slot]
  if (a.y === b.y) {
    return `M ${start} ${a.y} v -12 H ${end} V ${b.y}`
  }
  const bottom = b.y + cardHeight
  if (a.y - b.y === rowHeight) {
    const mid = (a.y + bottom) / 2
    return `M ${start} ${a.y} C ${start} ${mid}, ${end} ${mid}, ${end} ${bottom}`
  }
  // Route skipped rounds through the gutter to keep the intervening cards clear.
  const gutter = a.x + cardWidth + 5 + (Math.abs(link.robot) % 4) * 4
  return `M ${start} ${a.y} v -14 H ${gutter} V ${bottom + 14} H ${end} V ${bottom}`
}

function draw(view, reset = false) {
  const { events, select, scroll, board, count } = view
  const active = document.activeElement?.dataset.conflict
  let top = reset ? 0 : scroll.scrollTop
  const left = reset ? 0 : scroll.scrollLeft
  const oldRow = Math.floor(top / rowHeight)
  const anchor = top > 0 && view.rounds ? view.rounds[oldRow] : null
  const branch = select.value ? branchEvents(events, Number(select.value)) : null
  const visible = events.filter(event => !branch || branch.has(event.id))
  count.textContent = visible.length + (visible.length === 1 ? ' conflict' : ' conflicts')
  board.replaceChildren()
  const {positions, rounds, groups, width} = layout(visible)
  view.rounds = rounds
  if (anchor != null && rounds.includes(anchor)) top += (rounds.indexOf(anchor) - oldRow) * rowHeight
  const height = headingHeight + rounds.length * rowHeight
  board.style.height = visible.length ? height + 'px' : 'auto'
  board.style.minWidth = visible.length ? width + 'px' : ''
  if (!visible.length) {
    board.append(element('p', 'ancestry-empty', 'Completed conflicts will appear here.'))
    return
  }
  const heading = element('div', 'ancestry-heading')
  heading.append(element('span', 'ancestry-corner', 'Round'))
  for (const [island, group] of groups) {
    const label = element('span', '', 'Island ' + (island + 1))
    label.style.width = group.size * laneWidth + 'px'
    heading.append(label)
  }
  board.append(heading)
  for (const [i, round] of rounds.entries()) {
    const ruler = element('div', 'ancestry-ruler')
    ruler.style.top = headingHeight + i * rowHeight + 'px'
    ruler.append(element('span', '', String(round)))
    board.append(ruler)
  }
  const lines = document.createElementNS(svgNS, 'svg')
  lines.setAttribute('aria-hidden', 'true')
  lines.setAttribute('width', width)
  lines.setAttribute('height', height)
  board.append(lines)
  for (const link of view.links) {
    const a = positions.get(link.from.id), b = positions.get(link.to.id)
    if (!a || !b) continue
    const path = document.createElementNS(svgNS, 'path')
    path.setAttribute('d', wirePath(a, b, link))
    path.setAttribute('class', 'ancestry-wire ' + link.kind)
    lines.append(path)
  }
  for (const event of visible.slice().reverse()) {
    const {x, y} = positions.get(event.id)
    const button = element('button', 'ancestry-conflict')
    button.type = 'button'
    button.dataset.conflict = event.id
    button.setAttribute('aria-pressed', String(event.id === view.selected))
    button.style.left = x + 'px'
    button.style.top = y + 'px'
    button.append(element('span', 'ancestry-match', '#' + event.parents.join(' × #')))
    const outcome = event.winner == null ? 'New founders' : '#' + event.winner + ' survives'
    button.append(element('span', 'ancestry-outcome', outcome))
    if (event.children.length) button.append(element('span', 'ancestry-child', '↳ #' + event.children.join(', #')))
    if (event.donor != null) button.append(element('span', 'ancestry-graft', 'Graft from #' + event.donor))
    button.setAttribute('aria-label', 'Round ' + event.round + ', island ' + (event.island + 1) + ', ' + Array.from(button.children, child => child.textContent).join(', '))
    button.addEventListener('click', () => view.pick(event))
    board.append(button)
    if (active === String(event.id)) button.focus({ preventScroll: true })
  }
  scroll.scrollTo(left, top)
}

export function renderAncestry(container, events, onPick, selectedId) {
  let view = views.get(container)
  if (!view || !container.contains(view.scroll)) {
    const root = element('div', 'ancestry')
    const toolbar = element('div', 'ancestry-tools')
    const label = element('label', '', 'Branch')
    const select = element('select')
    const count = element('span', 'ancestry-count')
    label.append(select)
    toolbar.append(label, count)
    const legend = element('div', 'ancestry-legend')
    for (const [type, name] of [['survivor','Survivor'],['child','Descendant'],['graft','Graft']]) {
      legend.append(element('span', type, name))
    }
    const scroll = element('div', 'ancestry-scroll')
    scroll.setAttribute('aria-label', 'Conflict ancestry, newest first')
    scroll.tabIndex = 0
    const board = element('div', 'ancestry-board')
    scroll.append(board)
    root.append(toolbar, legend, scroll)
    container.replaceChildren(root)
    view = { select, count, scroll, board }
    views.set(container, view)
    select.addEventListener('change', () => draw(view, true))
  }
  view.pick = onPick
  const branch = view.select.value
  view.events = events.slice()
  view.selected = selectedId
  view.links = lineage(events)
  const robots = new Set()
  for (const event of events) {
    for (const robot of [...event.parents, ...event.children, event.donor]) if (robot != null) robots.add(robot)
  }
  view.select.replaceChildren(new Option('All branches', ''))
  for (const robot of [...robots].sort((a, b) => a - b)) view.select.add(new Option('Robot #' + robot, String(robot)))
  view.select.value = robots.has(Number(branch)) ? branch : ''
  draw(view)
}
