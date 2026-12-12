import { start, random } from './evolution.js';
import { fight, init } from './sim.js';
import { makeCircuit } from './logic.js';

await init();
const founders = start(919).pools[1].map(b => structuredClone(b));
const chassis = () => ({ mass: 1, power: 1, capacity: 1, grip: 1, armour: 1, insulation: 1 });
const base = () => ({ ...chassis(), gates: makeCircuit(() => 0) });
function fixed(name, left, right, power = 0.5) {
  const b = { ...base(), name, power };
  b.gates[14] = { op: left ? 'BUF' : 'NOT', a: 8, b: 0 };
  b.gates[15] = { op: right ? 'BUF' : 'NOT', a: 8, b: 0 };
  return b;
}
const policies = {
  constantSpin: fixed('constantSpin', true, false),
  straight: fixed('straight', true, true),
  reverse: fixed('reverse', false, false),
  founder: { ...founders[0], ...chassis(), power: 0.5 },
  pairedRecall: (() => {
    const b = { ...base(), name: 'pairedRecall' };
    // Recall an opponent to the left/right independently; outputs remain pursuit/attack gates.
    b.gates[7] = { op: 'SET_RESET', a: 0, b: 1 };
    b.gates[8] = { op: 'SET_RESET', a: 1, b: 0 };
    return b;
  })(),
};
const rivals = founders.map((b, i) => ({ ...b, ...chassis(), power: 1, name: `founder${i}` }));
const summary = {};
function run(label, a, b, seed) {
  const legs = [fight(a, b, random({ seed })), fight(b, a, random({ seed }))];
  for (const [i, o] of legs.entries()) {
    const winner = o.winner === null ? null : (i === 0 ? o.winner : 1 - o.winner);
    const row = summary[label] ??= { wins: 0, draws: 0, losses: 0, energyCollected: 0, bouts: 0 };
    row[winner === null ? 'draws' : winner === 0 ? 'wins' : 'losses']++;
    row.energyCollected += o.stats[i].received;
    row.bouts++;
  }
}
for (const power of [1,.5]){
  for (const [name, policy] of Object.entries(policies)){
    for (let i=0;i<rivals.length;i++)
      run(name+' @ '+power,{...policy,power},{...rivals[i],power},7100+i*9887);
  }
}
for (let i=0;i<rivals.length;i++)
  run('lowPowerSpin vs fullPower',policies.constantSpin,rivals[i],7100+i*9887);
for (const row of Object.values(summary)) row.energyCollected /= row.bouts;
console.log(JSON.stringify(summary,null,2));
