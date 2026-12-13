import {fight} from './sim.js'
import {random} from './evolution.js'

// Only called from replay. Reconstruct the original random stream and
// intervene on one robot at a time without touching the saved population.
export function replayStudy({bots,seed,w}){
 const play=options=>fight(...bots,random({seed}),false,false,options).winner
 if(play()!==w)return null
 return [0,1].map(i=>({
  reset:play({resetHistory:i}),
  clock:play({clockHistory:i}),
  dark:play({darkHistory:i}),
  mirror:play({mirrorHistory:i})
 }))
}
