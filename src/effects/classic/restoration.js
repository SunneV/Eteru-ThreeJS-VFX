import {skyfall} from './skyfall.js'
import {airflow} from './airflow.js'
import {current} from '../../packs/current/index.js'
import {tracks} from '../collections/tracks.js'
import {hearth} from '../../packs/kiln/hearth.js'
import {legacyAureole} from '../../packs/aureole/index.js'

// form × 10 + substrate in the anatomy atlas. Keep the original duration,
// palette and seed of a saved project, even when it predates the atlas.
const footsteps={8:22,15:5,21:2,22:3,23:16,24:150,25:12,26:18,439:0,445:50,470:22}
const wards=new Set([801,803,804,805,807,820,822,833,839,850])
export function updatedRecipe(r){
  if(r.mod)return null
  if(r.kind==='meteor'&&![443,549,717,731,953,959].includes(r.id))return skyfall
  if(r.kind==='wind')return airflow
  if(r.kind==='steps'&&footsteps[r.id]!=null)return (g,s)=>tracks(g,{...s,variant:footsteps[s.id]})
  if(r.kind==='vortex'&&[76,168,607].includes(r.id))return (g,c)=>current(g,{...c,variant:2})
  if(r.kind==='flame'&&![405,420].includes(r.id))return hearth
  if(r.kind==='shield'&&wards.has(r.id))return legacyAureole
  return null
}
