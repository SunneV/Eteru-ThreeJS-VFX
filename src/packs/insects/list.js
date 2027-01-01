import {honeybee} from './bee/score.js'
import {ladybird} from './ladybird/score.js'
import {hornet} from './hornet/score.js'
import {grasshopper} from './grasshopper/score.js'
import {scores as apids} from './apids/scores.js'
import {scores as beetles} from './beetles/scores.js'
import {scores as wasps} from './wasps/scores.js'
import {scores as veils} from './veils/scores.js'

export const records=[
  {id:5189,...honeybee},
  {id:5190,...ladybird},
  {id:5191,...hornet},
  grasshopper,
  ...apids,...beetles,...wasps,...veils
].sort((a,b)=>a.id-b.id)
