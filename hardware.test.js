import test from 'node:test'
import assert from 'node:assert/strict'
import {board,bom,netlist,vectors} from './hardware.js'
import {compile} from './lower.js'
import {makeCircuit,ops,tickCircuit} from './logic.js'

test('physical package pins reproduce expected indicator traces',()=>{
 for(const op of ops){
  const gates=makeCircuit()
  gates[2]={op,a:1,b:2,c:3}
  gates[7]={op:'TOGGLE',a:1,b:2}
  gates[8]={op:'SET_RESET',a:3,b:4}
  const pcb=board(gates)
  const nand=[],ff=[]
  for(const p of pcb.parts.filter(p=>p.ref.startsWith('U'))){
   const pin=n=>p.pins[n-1]
   assert.equal(pin(7),'GND')
   assert.equal(pin(14),'VCC')
   if(p.value==='SN74HC00N'){
    for(const [a,b,y] of [[1,2,3],[4,5,6],[9,10,8],[12,13,11]]){
     assert.ok(pin(a)&&pin(b))
     if(pin(y))nand.push([pin(a),pin(b),pin(y)])
    }
   }else if(p.value==='SN74HC74N'){
    for(const [clr,d,clk,pre,q] of [[1,2,3,4,5],[13,12,11,10,9]]){
     assert.equal(pin(pre),'VCC')
     if(pin(q)){
      assert.equal(pin(clr),'RESET_N')
      assert.equal(pin(clk),'TICK')
      ff.push([pin(d),pin(q)])
     }
    }
   }
  }
  const compiled=compile(gates),state=[],reference=[]
  const nets=new Map([['VCC',true],['GND',false]])
  for(const [,q] of ff)nets.set(q,false)
  const led=pcb.parts.filter(p=>p.value==='2.2k').map(p=>p.pins[0])
  for(const line of vectors(gates,tickCircuit).split('\r\n').slice(1)){
   const row=line.split(',').map(Number),bits=row.slice(1,9)
   bits.forEach((v,i)=>nets.set('IN'+i,!!v))
   for(const [a,b,y] of nand)nets.set(y,!(nets.get(a)&&nets.get(b)))
   assert.deepEqual(led.map(n=>Number(nets.get(n))),row.slice(-2))
   assert.deepEqual(compiled(bits,state),tickCircuit(gates,bits,reference))
   const next=ff.map(([d])=>nets.get(d))
   ff.forEach(([,q],i)=>nets.set(q,next[i]))
  }
  assert.match(netlist(pcb),/\(ref J1\)/)
  assert.equal(bom(pcb).split('\r\n').length,pcb.parts.length+1)
 }
})
