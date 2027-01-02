import {dice} from '../../core/formKit/index.js'

// Metres of the stage in one metre of the dragon: 19 m long, 38 m from tip to
// tip, so that a tree reaches to its knee.
export const SCALE=1.35
// What the seed decides: from which side it comes, how wide it turns, and all
// its lightning.
export const plan=seed=>{
  const roll=dice(seed)
  return {roll,seed,side:roll.sign(),wide:[.86,1,1.14][roll.int(0,2)],pattern:roll.range(0,40),size:1,path:1,direction:1}
}
