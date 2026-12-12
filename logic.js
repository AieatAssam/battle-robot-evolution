// Boolean logic primitives for the virtual sumo robot. Signal indices 0..8
// are the named inputs; gate i writes signal 9+i.
export const inputs = ['left', 'right', 'near', 'edgeL', 'edgeR', 'low', 'contact', 'charging', 'true'];

export const ops = [
  'AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR', 'NOT', 'BUF',
  'MUX', 'MAJ', 'IMPLIES', 'NIMPLIES', 'SET_RESET', 'TOGGLE',
  'DELAY', 'RISING', 'FALLING', 'PULSE', 'LATCH', 'SAMPLE', 'CONSENSUS', 'JK',
  'PARITY3', 'AOI21', 'OAI21', 'D_ENABLE_CLEAR', 'T_CLEAR',
];

const pick = (rng, n) => Math.min(n - 1, Math.floor(Math.max(0, Number(rng()) || 0) * n));
const gate = (op, a, b = 0) => ({ op, a, b });

// Indices: sensors 0..8; gate signals 9..24. The first gates form a
// reliable reactive policy: avoid edge, then turn toward detected opponent.
export function makeCircuit(rng = Math.random) {
  const seed = [
    gate('NOT', 3),                 // 9: safe from left edge
    gate('NOT', 4),                 // 10: safe from right edge
    gate('AND', 0, 2),             // 11: opponent left and near
    gate('AND', 1, 2),             // 12: opponent right and near
    gate('AND', 6, 2),             // 13: contact while close
    gate('OR', 11, 13),            // 14: left attack intent
    gate('OR', 12, 13),            // 15: right attack intent
    gate('OR', 0, 6),              // 16: left target/contact
    gate('OR', 1, 6),              // 17: right target/contact
    gate('AND', 16, 2),            // 18: close left target
    gate('AND', 17, 2),            // 19: close right target
    gate('OR', 14, 18),            // 20: left pursuit
    gate('OR', 15, 19),            // 21: right pursuit
    gate('BUF', 20),               // 22: left intent
    gate('AND', 10, 21),            // 23: left output drives toward right target
    gate('AND', 9, 20),             // 24: right output drives toward left target
  ];
  return seed;
}

const registered = new Set(['SET_RESET', 'TOGGLE', 'DELAY', 'LATCH', 'SAMPLE', 'CONSENSUS', 'JK', 'D_ENABLE_CLEAR', 'T_CLEAR']);
const edgeDetectors = new Set(['RISING', 'FALLING', 'PULSE']);
const unary = new Set(['NOT', 'BUF', 'TOGGLE', 'DELAY', ...edgeDetectors]);
const ternary = new Set(['MUX', 'MAJ', 'PARITY3', 'AOI21', 'OAI21', 'D_ENABLE_CLEAR']);
export const thirdPin = (g) => g.c ?? (g.op === 'MAJ' ? 8 : g.b);
export const usesMemory = op => registered.has(op) || edgeDetectors.has(op);
export const pinRefs = (g) => {
  if (unary.has(g.op)) return [g.a];
  if (ternary.has(g.op)) return [g.a, g.b, thirdPin(g)];
  return [g.a, g.b];
};

const val = (signals, i) => Boolean(signals[i] ?? false);

export function tickCircuit(gates, booleanSensors, memoryArray = []) {
  const signals = inputs.map((_, i) => Boolean(booleanSensors?.[i]));
  signals[8] = true;
  const nextMemory = [];
  gates.forEach((g, i) => {
    const a = val(signals, g.a), b = val(signals, g.b);
    const c = val(signals, thirdPin(g));
    const old = Boolean(memoryArray[i]);
    let out, next = a;
    switch (g.op) {
      case 'AND': out = a && b; break;
      case 'OR': out = a || b; break;
      case 'XOR': out = a !== b; break;
      case 'NAND': out = !(a && b); break;
      case 'NOR': out = !(a || b); break;
      case 'XNOR': out = a === b; break;
      case 'NOT': out = !a; break;
      case 'BUF': out = a; break;
      case 'MUX': out = a ? b : c; break;
      case 'MAJ': out = (Number(a) + Number(b) + Number(c) >= 2); break;
      case 'PARITY3': out = (a !== b) !== c; break;
      case 'AOI21': out = !((a && b) || c); break;
      case 'OAI21': out = !((a || b) && c); break;
      case 'D_ENABLE_CLEAR': next = !c && (b ? a : old); break;
      case 'T_CLEAR': next = !b && (old !== a); break;
      case 'IMPLIES': out = !a || b; break;
      case 'NIMPLIES': out = a && !b; break;
      case 'CONSENSUS': next = a === b ? a : old; break;
      case 'JK': next = old ? !b : a; break;
      case 'SET_RESET': next = a || (old && !b); break;
      case 'TOGGLE': next = old !== a; break;
      case 'DELAY': next = a; break;
      case 'RISING': out = a && !old; break;
      case 'FALLING': out = !a && old; break;
      case 'PULSE': out = a !== old; break;
      case 'LATCH': next = a ? b : old; break;
      case 'SAMPLE': next = b ? a : old; break;
      default: out = false;
    }
    signals[inputs.length + i] = registered.has(g.op) ? old : Boolean(out);
    nextMemory[i] = next;
  });
  // The returned signals describe the cycle before the shared sampling edge.
  nextMemory.forEach((value, i) => { memoryArray[i] = value; });
  return signals;
}

export function mutateCircuit(gates, rng = Math.random) {
  if (!Array.isArray(gates) || gates.length !== 16) throw new RangeError('A circuit must contain exactly 16 gates');
  const i = pick(rng, gates.length);
  const g = gates[i];
  const max = inputs.length + i;
  const edit = pick(rng, pinRefs(g).length + 1);
  if (edit === 0) {
    g.op = ops[pick(rng, ops.length)];
    if (pinRefs(g).length === 3 && g.c == null) g.c = pick(rng, max);
  } else {
    g[['a', 'b', 'c'][edit - 1]] = pick(rng, max);
  }
  return gates;
}

export function bench(gates) {
  const width = 176, height = 48, stepY = 70, stepX = 230, top = 48;
  const level = [], rows = [];
  gates.forEach((g, i) => {
    const deps = pinRefs(g);
    level[i] = 1 + Math.max(0, ...deps.filter(d => d >= inputs.length).map(d => level[d - inputs.length] || 0));
    (rows[level[i]] ??= []).push(i);
  });
  const positions = new Map();
  inputs.forEach((_, i) => positions.set(i, { x: 32, y: top + i * stepY + height / 2 }));
  gates.forEach((_, i) => {
    const col = level[i], row = rows[col].indexOf(i);
    positions.set(inputs.length + i, { x: 32 + col * stepX, y: top + row * stepY + height / 2 });
  });
  const maxCol = Math.max(0, ...level.filter(Number.isFinite)), maxRows = Math.max(inputs.length, ...Array.from(rows, r => r?.length || 0));
  const svgHeight = top + maxRows * stepY + 32, svgWidth = 32 + (maxCol + 1) * stepX + width + 32;
  const refs = gates.map(pinRefs);
  const pinOffset = (count, pin) => (2 * pin - count + 1) * 8;
  const wires = gates.map((g, i) => refs[i].map((ref, pin) => {
    const src = positions.get(ref) || positions.get(0), dst = positions.get(inputs.length + i);
    const sy = src.y, dy = dst.y + pinOffset(refs[i].length, pin), sx = src.x + (ref < inputs.length ? 126 : width);
    const ex = dst.x, bend = sx + Math.max(28, (ex - sx) / 2);
    return `<path d="M${sx} ${sy} H${bend} V${dy} H${ex}" fill="none" stroke="#718096" stroke-width="1.5"/>`;
  }).join('')).join('');
  const inputNodes = inputs.map((name, i) => { const p = positions.get(i), y = p.y - 14; return `<g><rect x="32" y="${y}" width="126" height="28" rx="5" fill="#e8eef8" stroke="#8492a6"/><text x="42" y="${p.y + 4}">${i}: ${name}</text><circle cx="158" cy="${p.y}" r="3" fill="#334155"/></g>`; }).join('');
  const gateNodes = gates.map((g, i) => { const p = positions.get(inputs.length + i), y = p.y - height / 2; const pins = refs[i].map((_, pin) => `<circle cx="${p.x}" cy="${p.y + pinOffset(refs[i].length, pin)}" r="3" fill="#334155"/>`).join(''); return `<g><rect x="${p.x}" y="${y}" width="${width}" height="${height}" rx="7" fill="#e8f4ed" stroke="#547"/><text x="${p.x + width / 2}" y="${p.y + 5}" text-anchor="middle">${inputs.length + i}: ${g.op}</text><text x="${p.x + width / 2}" y="${p.y + 21}" text-anchor="middle" font-size="11">${refs[i].map(r => `${r}`).join(', ')}</text>${pins}<circle cx="${p.x + width}" cy="${p.y}" r="3" fill="#334155"/></g>`; }).join('');
  const outputLabel = gates.length ? `Gate outputs are signals ${inputs.length}–${inputs.length + gates.length - 1}` : 'No gate outputs';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth} ${svgHeight}" role="img" aria-label="Virtual sumo logic circuit"><style>text{font:13px sans-serif;fill:#172033}</style><text x="32" y="24">Inputs (signal indices)</text><text x="${32 + stepX}" y="24">Gates (signal indices)</text>${wires}${inputNodes}${gateNodes}<text x="32" y="${svgHeight - 8}" font-size="12">${outputLabel}</text></svg>`;
}

export function verilog(gates) {
  const portInputs = inputs.filter(n => n !== 'true');
  const lines = ['// Virtual simulation model only; no hardware interface.',
    `module virtual_sumo(tick, ${portInputs.join(', ')}, drive_left, drive_right);`,
    "input tick;", ...portInputs.map(n => `input ${n};`), 'output drive_left, drive_right;',
    `wire [${inputs.length + gates.length - 1}:0] s;`, `reg [${gates.length - 1}:0] state;`,
    "initial state = 0;", ...inputs.map((n,i)=>`assign s[${i}] = ${n === 'true' ? "1'b1" : n};`)];
  gates.forEach((g,i) => {
    const idx = inputs.length + i;
    const ref = (n) => Number.isInteger(n) && n >= 0 && n < idx ? `s[${n}]` : "1'b0";
    const [a, b, c] = pinRefs(g).map(ref);
    const q = `state[${i}]`;
    let rhs;
    switch (g.op) {
      case 'AND': rhs=`(${a} & ${b})`; break; case 'OR': rhs=`(${a} | ${b})`; break;
      case 'XOR': rhs=`(${a} ^ ${b})`; break; case 'NAND': rhs=`~(${a} & ${b})`; break;
      case 'NOR': rhs=`~(${a} | ${b})`; break; case 'XNOR': rhs=`~(${a} ^ ${b})`; break;
      case 'NOT': rhs=`~${a}`; break; case 'BUF': rhs=a; break;
      case 'MUX': rhs=`(${a} ? ${b} : ${c})`; break;
      case 'MAJ': rhs=`((${a}&${b})|(${a}&${c})|(${b}&${c}))`; break;
      case 'PARITY3': rhs=`(${a} ^ ${b} ^ ${c})`; break;
      case 'AOI21': rhs=`~((${a} & ${b}) | ${c})`; break;
      case 'OAI21': rhs=`~((${a} | ${b}) & ${c})`; break;
      case 'D_ENABLE_CLEAR': rhs=`(~${c} & (${b} ? ${a} : ${q}))`; break;
      case 'T_CLEAR': rhs=`(~${b} & (${q} ^ ${a}))`; break;
      case 'IMPLIES': rhs=`(~${a} | ${b})`; break; case 'NIMPLIES': rhs=`(${a} & ~${b})`; break;
      case 'CONSENSUS': rhs=`((${a} & ${b}) | (${q} & (${a} | ${b})))`; break;
      case 'JK': rhs=`(${q} ? ~${b} : ${a})`; break;
      case 'SET_RESET': rhs=`(${a} | (${q} & ~${b}))`; break;
      case 'TOGGLE': rhs=`(${q} ^ ${a})`; break; case 'DELAY': rhs=a; break;
      case 'PULSE': rhs=`(${a} ^ ${q})`; break;
      case 'RISING': rhs=`(${a} & ~${q})`; break;
      case 'FALLING': rhs=`(~${a} & ${q})`; break;
      case 'LATCH': rhs=`(${a} ? ${b} : ${q})`; break;
      case 'SAMPLE': rhs=`(${b} ? ${a} : ${q})`; break;
      default: rhs="1'b0";
    }
    const isRegistered = registered.has(g.op);
    lines.push(`assign s[${idx}] = ${isRegistered ? q : rhs};`);
    if (isRegistered || edgeDetectors.has(g.op)) {
      lines.push(`always @(posedge tick) state[${i}] <= ${isRegistered ? rhs : a};`);
    }
  });
  lines.push(`assign drive_left = s[${inputs.length + gates.length - 2}];`, `assign drive_right = s[${inputs.length + gates.length - 1}];`, 'endmodule');
  return lines.join('\n');
}
