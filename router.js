const STEP = 0.635;
const TRACE_RADIUS = 0.1;
const VIA_RADIUS = 0.3;
const CLEARANCE = 0.2;
const LAYERS = ['F.Cu', 'B.Cu'];
const EPSILON = 1e-8;

class MinHeap {
  entries = [];

  push(entry) {
    let index = this.entries.length;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.entries[parent].priority <= entry.priority) break;
      this.entries[index] = this.entries[parent];
      index = parent;
    }
    this.entries[index] = entry;
  }

  pop() {
    const first = this.entries[0];
    const last = this.entries.pop();
    if (this.entries.length === 0) return first;

    let index = 0;
    while (2 * index + 1 < this.entries.length) {
      let child = 2 * index + 1;
      if (child + 1 < this.entries.length &&
          this.entries[child + 1].priority < this.entries[child].priority) child++;
      if (last.priority <= this.entries[child].priority) break;
      this.entries[index] = this.entries[child];
      index = child;
    }
    this.entries[index] = last;
    return first;
  }
}

/**
 * Route grid-aligned through-hole signal pads using 0.2 mm traces and 0.6 mm vias.
 * Coordinates and board dimensions are in mm, measured from the top left.
 */
export function route(pads, width, height, priority = new Set()) {
  const tracks = [];
  const vias = [];
  const unrouted = [];
  const columns = Math.floor((width + EPSILON) / STEP) + 1;
  const rows = Math.floor((height + EPSILON) / STEP) + 1;
  const size = columns * rows;
  const netIds = new Map();
  const groups = new Map();
  const padCopper = new Int32Array(size);
  const padViaKeepout = new Uint8Array(size);
  const traceCopper = new Int32Array(2 * size);
  const viaCopper = new Int32Array(size);
  const viaSpacing = new Int32Array(size);
  const traceEdge = new Uint8Array(size);
  const viaEdge = new Uint8Array(size);
  const distances = new Float64Array(2 * size);
  const visited = new Uint32Array(2 * size);
  const parents = new Int32Array(2 * size);
  const closed = new Uint32Array(2 * size);
  let searchId = 0;

  function markOwner(grid, location, owner) {
    if (grid[location] === 0) grid[location] = owner;
    else if (grid[location] !== owner) grid[location] = -1;
  }

  function forCircle(x, y, radius, visit) {
    const limit = Math.ceil(radius / STEP);
    const gridX = Math.round(x / STEP);
    const gridY = Math.round(y / STEP);
    for (let row = Math.max(0, gridY - limit); row <= Math.min(rows - 1, gridY + limit); row++) {
      for (let column = Math.max(0, gridX - limit); column <= Math.min(columns - 1, gridX + limit); column++) {
        if (Math.hypot(column * STEP - x, row * STEP - y) < radius - EPSILON) {
          visit(row * columns + column);
        }
      }
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * STEP;
      const y = row * STEP;
      const edge = Math.min(x, y, width - x, height - y);
      const location = row * columns + column;
      traceEdge[location] = edge < CLEARANCE + TRACE_RADIUS - EPSILON;
      viaEdge[location] = edge < CLEARANCE + VIA_RADIUS - EPSILON;
    }
  }

  for (const { x, y, net, diameter } of pads) {
    if (net != null && !netIds.has(net)) netIds.set(net, netIds.size + 1);
    const owner = netIds.get(net) ?? -1;
    forCircle(x, y, diameter / 2 + CLEARANCE + TRACE_RADIUS, location => {
      markOwner(padCopper, location, owner);
    });
    forCircle(x, y, diameter / 2 + CLEARANCE + VIA_RADIUS, location => {
      padViaKeepout[location] = 1;
    });

    if (net == null || net === 'GND' || net === 'VCC') continue;
    if (!groups.has(net)) groups.set(net, []);
    const column = Math.round(x / STEP);
    const row = Math.round(y / STEP);
    groups.get(net).push(column >= 0 && column < columns && row >= 0 && row < rows
      ? row * columns + column
      : -1);
  }

  function blocked(owner, copper) {
    return copper !== 0 && copper !== owner;
  }

  function traceAllowed(state, owner) {
    const location = state % size;
    return !traceEdge[location] && !blocked(owner, padCopper[location]) &&
      !blocked(owner, traceCopper[state]) && !blocked(owner, viaCopper[location]);
  }

  function viaAllowed(location, owner) {
    return !viaEdge[location] && !padViaKeepout[location] &&
      !blocked(owner, viaSpacing[location]) &&
      !blocked(owner, traceCopper[location]) &&
      !blocked(owner, traceCopper[location + size]);
  }

  function findPath(starts, goals, owner) {
    if (goals.size === 0) return null;
    const search = ++searchId;
    const queue = new MinHeap();
    const goalPoints = [...goals.keys()].map(goal => [goal % columns, Math.floor(goal / columns)]);

    function add(state, distance, parent) {
      if (closed[state] === search ||
          (visited[state] === search && distance >= distances[state])) return;
      const location = state % size;
      const x = location % columns;
      const y = Math.floor(location / columns);
      let remaining = Infinity;
      for (const [goalX, goalY] of goalPoints) {
        remaining = Math.min(remaining, Math.abs(x - goalX) + Math.abs(y - goalY));
      }
      visited[state] = search;
      distances[state] = distance;
      parents[state] = parent;
      queue.push({ state, distance, priority: distance + remaining * 1.25 });
    }

    for (const start of starts) {
      if (traceAllowed(start, owner)) add(start, 0, -1);
    }

    while (queue.entries.length) {
      const { state, distance } = queue.pop();
      if (closed[state] === search || distance !== distances[state]) continue;
      closed[state] = search;
      const location = state % size;
      if (goals.has(location)) {
        const path = [];
        for (let cursor = state; cursor >= 0; cursor = parents[cursor]) path.push(cursor);
        return path.reverse();
      }
      const x = location % columns;
      const y = Math.floor(location / columns);
      const front = state < size;
      const horizontal = distance + (front ? 1 : 1.15);
      const vertical = distance + (front ? 1.15 : 1);
      if (x > 0 && traceAllowed(state - 1, owner)) add(state - 1, horizontal, state);
      if (x + 1 < columns && traceAllowed(state + 1, owner)) add(state + 1, horizontal, state);
      if (y > 0 && traceAllowed(state - columns, owner)) add(state - columns, vertical, state);
      if (y + 1 < rows && traceAllowed(state + columns, owner)) add(state + columns, vertical, state);
      const otherLayer = front ? state + size : state - size;
      if (traceAllowed(otherLayer, owner) && viaAllowed(location, owner)) {
        add(otherLayer, distance + 9, state);
      }
    }
    return null;
  }

  function point(state) {
    const location = state % size;
    return [location % columns * STEP, Math.floor(location / columns) * STEP];
  }

  function savePath(path, net, owner) {
    let segmentStart = path[0];
    let direction = 0;

    function flush(end) {
      if (segmentStart === end) return;
      const [x1, y1] = point(segmentStart);
      const [x2, y2] = point(end);
      tracks.push({ x1, y1, x2, y2, layer: LAYERS[Math.floor(segmentStart / size)], net });
    }

    for (let index = 0; index < path.length; index++) {
      const state = path[index];
      markOwner(traceCopper, state, owner);
      if (index === 0) continue;
      const previous = path[index - 1];
      const step = state - previous;
      if (step !== direction) {
        flush(previous);
        segmentStart = previous;
      }
      if (Math.floor(state / size) !== Math.floor(previous / size)) {
        const location = state % size;
        if (viaCopper[location] === 0) {
          const [x, y] = point(state);
          vias.push({ x, y, net });
          markOwner(viaCopper, location, owner);
          forCircle(x, y, 2 * VIA_RADIUS + CLEARANCE, neighbor => {
            markOwner(viaSpacing, neighbor, owner);
          });
        }
        segmentStart = state;
        direction = 0;
      } else {
        direction = step;
      }
    }
    flush(path.at(-1));
  }

  function gridDistance(a, b) {
    return Math.abs(a % columns - b % columns) +
      Math.abs(Math.floor(a / columns) - Math.floor(b / columns));
  }

  // Short local connections get the first choice of routing channels.
  const ordered = [...groups].filter(([, locations]) => locations.length > 1);
  function span(locations) {
    return locations.reduce((sum, location) => sum + gridDistance(locations[0], location), 0);
  }
  ordered.sort((a, b) => Number(priority.has(b[0])) - Number(priority.has(a[0])) || span(a[1]) - span(b[1]));

  for (const [net, locations] of ordered) {
    const owner = netIds.get(net);
    const connected = new Set();
    const waiting = new Set(locations.slice(1));
    const first = locations[0];
    if (first >= 0) {
      connected.add(first);
      connected.add(first + size);
    }
    while (waiting.size > 0) {
      const path = findPath(connected, waiting, owner);
      if (path === null) {
        unrouted.push(net);
        break;
      }
      savePath(path, net, owner);
      const joined = path.at(-1) % size;
      waiting.delete(joined);
      connected.add(joined);
      connected.add(joined + size);
      for (const state of path) connected.add(state);
    }
  }

  return { tracks, vias, unrouted };
}
