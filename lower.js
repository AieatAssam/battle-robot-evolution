import { thirdPin } from './logic.js';

// Lower a logic bench to two-input NANDs and flip-flops with a shared
// rising edge. Flip-flop outputs start false and hold through evaluation.
export function lower(gates) {
  const nands = [];
  const ffs = [];
  const signals = ['IN0', 'IN1', 'IN2', 'IN3', 'IN4', 'IN5', 'IN6', 'IN7', 'VCC'];
  const nandByInputs = new Map();
  let nextNet = 1;
  const net = () => `N${nextNet++}`;

  const nand = (a, b) => {
    const key = a <= b ? `${a}:${b}` : `${b}:${a}`;
    if (!nandByInputs.has(key)) {
      const y = net();
      nandByInputs.set(key, y);
      nands.push({ a, b, y });
    }
    return nandByInputs.get(key);
  };
  const not = (a) => nand(a, a);
  const and = (a, b) => not(nand(a, b));
  const or = (a, b) => nand(not(a), not(b));
  const xor = (a, b) => {
    const shared = nand(a, b);
    return nand(nand(a, shared), nand(b, shared));
  };
  const mux = (select, high, low) => {
    if (high === low) return high;
    return nand(nand(select, high), nand(not(select), low));
  };
  const majority = (a, b, c) => nand(nand(a, b), nand(or(a, b), c));
  const ref = (i) => signals[i] ?? not('VCC');

  for (const gate of gates) {
    const a = ref(gate.a);
    const b = () => ref(gate.b);
    const c = () => ref(thirdPin(gate));
    let d, q, out;
    const old = () => (q ??= net());
    switch (gate.op) {
      case 'AND': out = and(a, b()); break;
      case 'OR': out = or(a, b()); break;
      case 'XOR': out = xor(a, b()); break;
      case 'NAND': out = nand(a, b()); break;
      case 'NOR': out = not(or(a, b())); break;
      case 'XNOR': out = not(xor(a, b())); break;
      case 'NOT': out = not(a); break;
      case 'BUF': out = a; break;
      case 'MUX': out = mux(a, b(), c()); break;
      case 'MAJ': out = majority(a, b(), c()); break;
      case 'PARITY3': out = xor(xor(a, b()), c()); break;
      case 'AOI21': out = and(nand(a, b()), not(c())); break;
      case 'OAI21': out = nand(or(a, b()), c()); break;
      case 'D_ENABLE_CLEAR': d = and(not(c()), mux(b(), a, old())); break;
      case 'T_CLEAR': d = and(not(b()), xor(old(), a)); break;
      case 'IMPLIES': out = nand(a, not(b())); break;
      case 'NIMPLIES': out = and(a, not(b())); break;
      case 'CONSENSUS': d = majority(a, b(), old()); break;
      case 'JK': d = mux(old(), not(b()), a); break;
      case 'SET_RESET': d = or(a, and(old(), not(b()))); break;
      case 'TOGGLE': d = xor(old(), a); break;
      case 'DELAY': d = a; break;
      case 'RISING': d = a; out = and(a, not(old())); break;
      case 'FALLING': d = a; out = and(not(a), old()); break;
      case 'PULSE': d = a; out = xor(a, old()); break;
      case 'LATCH': d = mux(a, b(), old()); break;
      case 'SAMPLE': d = mux(b(), a, old()); break;
      default: out = not('VCC');
    }
    if (d !== undefined) ffs.push({ d, q: old() });
    signals.push(out ?? q);
  }
  return { nands, ffs, signals };
}

// Compile once per bout. Numeric wire IDs avoid per-tick string map lookups.
export function compile(gates) {
  const {nands,ffs,signals}=lower(gates)
  const ids=new Map()
  function id(name){
    if(!ids.has(name))ids.set(name,ids.size)
    return ids.get(name)
  }
  const outputs=signals.map(id)
  const cells=ffs.map(({q,d})=>[id(q),id(d)])
  const logic=nands.map(({a,b,y})=>[id(a),id(b),id(y)])
  const wires=new Array(ids.size).fill(false)
  return (sensors,memory)=>{
    for(let i=0;i<8;i++)wires[i]=!!sensors[i]
    wires[8]=true
    for(let i=0;i<cells.length;i++)wires[cells[i][0]]=!!memory[i]
    for(let i=0;i<logic.length;i++){
      const gate=logic[i]
      wires[gate[2]]=!(wires[gate[0]]&&wires[gate[1]])
    }
    for(let i=0;i<cells.length;i++)memory[i]=wires[cells[i][1]]
    return outputs.map(i=>wires[i])
  }
}
