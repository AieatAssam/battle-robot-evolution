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
