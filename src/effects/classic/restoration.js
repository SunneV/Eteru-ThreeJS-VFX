import {skyfall} from './skyfall.js'
import {airflow} from './airflow.js'
import {current} from '../../shared/current/index.js'
import {tracks} from '../collections/tracks.js'
import {hearth} from '../../shared/kiln/hearth.js'
import {legacyAureole} from '../../shared/aureole/index.js'

// form × 10 + substrate in the anatomy atlas. Keep the original duration,
// palette and seed of a saved project, even when it predates the atlas.
export function updatedRecipe(r){
  if(r.mod)return null
  if(r.kind==='meteor'&&!r.classicMeteor)return skyfall
  if(r.kind==='wind')return airflow
  if(r.kind==='steps'&&r.trackVariant!=null)return (g,s)=>tracks(g,{...s,variant:s.trackVariant})
  if(r.kind==='vortex'&&r.waterVortex)return (g,c)=>current(g,{...c,variant:2})
  if(r.kind==='flame'&&!r.classicFlame)return (g,s)=>hearth(g,s,true)
  if(r.kind==='shield'&&r.aureoleWard)return legacyAureole
  return null
}
