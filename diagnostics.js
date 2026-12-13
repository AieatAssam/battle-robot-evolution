import {temporal} from './temporal.js'
import { inputs, pinRefs, tickCircuit } from './logic.js'

const OUTPUTS = [14, 15]; // gate indices driving signals 23 and 24
const LAGS = [2, 5, 7];

const sensorFrame = (mask) => Array.from({ length: 8 }, (_, i) => Boolean(mask & (1 << i)));
const drive = (gates, frame, memory) => {
  const signals = tickCircuit(gates, [...frame, true], memory);
  return [Number(Boolean(signals[23])), Number(Boolean(signals[24]))];
};
const differs = (a, b) => a[0] !== b[0] || a[1] !== b[1];

function liveCone(gates) {
  const seen = new Set();
  const visit = i => {
    if (i < 0 || i >= gates.length || seen.has(i)) return;
    seen.add(i);
    for (const ref of pinRefs(gates[i])) if (ref >= inputs.length) visit(ref - inputs.length);
  };
  OUTPUTS.forEach(visit);
  return seen;
}

/** Deterministic behavioral diagnostics for a 16-gate robot circuit. */
export function diagnose(bot) {
  const gates = Array.isArray(bot) ? bot : bot?.gates;
  if (!Array.isArray(gates)) throw new TypeError('diagnose expects a bot or gate array');
  const live = liveCone(gates);
  const level = new Map();
  const depthOf = i => {
    if (!live.has(i)) return 0;
    if (level.has(i)) return level.get(i);
    const depth = 1 + Math.max(0, ...pinRefs(gates[i]).filter(r => r >= inputs.length).map(r => depthOf(r - inputs.length)));
    level.set(i, depth);
    return depth;
  };
  const depth = Math.max(0, ...OUTPUTS.map(depthOf));

  // Counterbalanced input contexts; each sensory channel is toggled in the
  // final frame while its history and all other current sensors stay fixed.
  const contexts = [0, 1, 2, 4, 8, 16, 32, 64, 128, 5, 18, 40, 72, 130, 85, 170];
  const sensory = Array(8).fill(0);
  for (let bit = 0; bit < 8; bit++) {
    for (const context of contexts) {
      const aMem = [], bMem = [];
      for (let t = 0; t < 3; t++) {
        const frame = sensorFrame((context * (t + 3) + t * 37) & 255);
        tickCircuit(gates, [...frame, true], aMem);
        tickCircuit(gates, [...frame, true], bMem);
      }
      const mask = context & ~(1 << bit);
      const base = drive(gates, sensorFrame(mask), aMem);
      const changed = drive(gates, sensorFrame(mask | (1 << bit)), bMem);
      sensory[bit] += Number(differs(base, changed));
    }
    sensory[bit] = Number((sensory[bit] / contexts.length).toFixed(3));
  }

  // For each lag, the two runs differ only in an earlier left/right cue;
  // intervening and final inputs are identical, ruling out elapsed-time-only
  // behavior as evidence of recall.
  const causal = LAGS.map(lag => {
    let hits = 0, trials = 0;
    for (let cue = 0; cue < 2; cue++) for (let context = 0; context < 4; context++) {
      const ma = [], mb = [];
      const pre = sensorFrame(context * 17);
      for (let i = 0; i < 2; i++) { tickCircuit(gates, [...pre, true], ma); tickCircuit(gates, [...pre, true], mb); }
      const cueA = Array(8).fill(false), cueB = Array(8).fill(false);
      cueA[cue] = true; cueB[1 - cue] = true;
      tickCircuit(gates, [...cueA, true], ma); tickCircuit(gates, [...cueB, true], mb);
      const neutral = sensorFrame(context * 29);
      for (let i = 0; i < lag; i++) { tickCircuit(gates, [...neutral, true], ma); tickCircuit(gates, [...neutral, true], mb); }
      hits += Number(differs(drive(gates, neutral, ma), drive(gates, neutral, mb)));
      trials++;
    }
    return Number((hits / trials).toFixed(3));
  });

  const counts = new Map();
  let spin = 0, total = 0;
  for (let mask = 0; mask < 256; mask++) {
    const out = drive(gates, sensorFrame(mask), []);
    const key = out.join('');
    counts.set(key, (counts.get(key) || 0) + 1);
    spin += Number(out[0] !== out[1]);
    total++;
  }
  const constant = Math.max(...counts.values()) / total;
  return {
    depth,
    sensory,
    memory: { lags: LAGS, causal, score: Number((causal.reduce((a, b) => a + b, 0) / causal.length).toFixed(3)) },
    spin: Number((spin / total).toFixed(3)),
    constant: Number(constant.toFixed(3)),
    connected: live.size,
  };
}

// Use distance along the path so a loop returning to its origin is not
// mistaken for a pivot. Integrate absolute yaw across unwrapped samples.
export function observeMotion(frames){
 const motion=new Map()
 for(const frame of frames)for(const point of frame){
  let m=motion.get(point.id)
  if(!m){m={path:0,yaw:0};motion.set(point.id,m)}
  if(m.last){
   m.path+=Math.hypot(70*(point.x-m.last.x),50*(point.y-m.last.y))
   m.yaw+=Math.abs(point.angle-m.last.angle)
  }
  m.last=point
  m.pivot=m.path<.5&&m.yaw>2*Math.PI
 }
 return motion
}

export function sampleLeaders(state,tour){
 const motion=observeMotion(tour.frames)
 return {
  round:state.round,pivots:[...motion.values()].filter(m=>m.pivot).length,
  leaders:state.pools.map(pool=>{
   const b=pool.reduce((a,b)=>a.wins>=b.wins?a:b)
   const {depth,sensory,connected,memory}=diagnose(b)
   const response=temporal(b.gates,sensory)
   return {id:b.id,wins:b.wins,depth,connected,channels:sensory.filter(Boolean).length,
    responsive:response.channels,delayed:response.delayed,interaction:response.context,surface:b.surface,
    causal:memory.score,capacity:b.capacity,power:b.power,gear:b.gear,wheels:b.wheels,
    distance:Math.round((motion.get(b.id)?.path??0)*10)/10}
  })
 }
}
