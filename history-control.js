import {observe} from './sampling.js'
// Measurement only. Drive from the true current observation and the stored
// state, but commit the next state from a reflected bearing. A free-running
// oscillator keeps its phase. Filtering, other channels and clock are intact.
export function reflectWrites(evaluate){
 return (sensors,memory)=>{
  const output=evaluate(sensors,memory.slice())
  const reflected=sensors.slice()
  reflected[0]=sensors[1]
  reflected[1]=sensors[0]
  evaluate(reflected,memory)
  return output
 }
}

// Replay-only intervention. Suppress optical information on register writes
// while preserving actual present inputs, elapsed ticks and non-optical cues.
export function darkWrites(evaluate,mode){
 return (sensors,memory)=>{
  const output=evaluate(sensors,memory.slice())
  evaluate(observe(sensors.slice(),5,0,mode),memory)
  return output
 }
}

// With no environmental history, a free-running clock still advances.
// The real filtered observation is used to generate this tick's outputs.
export function clockWrites(evaluate){
 const neutral=[false,false,false,false,false,false,false,false,true]
 return (sensors,memory)=>{
  const output=evaluate(sensors,memory.slice())
  evaluate(neutral,memory)
  return output
 }
}
