import {honeybee} from './bee/score.js'
import {ladybird} from './ladybird/score.js'
import {hornet} from './hornet/score.js'
import {grasshopper} from './grasshopper/score.js'
import {scores as apids} from './apids/scores.js'
import {scores as beetles} from './beetles/scores.js'
import {scores as wasps} from './wasps/scores.js'
import {scores as veils} from './veils/scores.js'
import {scores as mimics} from './mimics/scores.js'
import {scores as silks} from './silks/scores.js'
import {scores as burrows} from './burrows/scores.js'
import {scores as spinners} from './spinners/scores.js'
import {scores as brooks} from './brooks/scores.js'

export const records=[
  {id:5189,...honeybee},
  {id:5190,...ladybird},
  {id:5191,...hornet},
  grasshopper,
  ...apids,...beetles,...wasps,...veils,
  ...mimics,...silks,...burrows,...spinners,...brooks
].sort((a,b)=>a.id-b.id)
