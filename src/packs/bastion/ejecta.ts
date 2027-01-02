import {impactSite as locate} from '../../shared/ejecta.js'
export {ejecta} from '../../shared/ejecta.js'

// An absorbed blow lands on the same triangle as an ordinary impact.
export const impactSite=(mesh,r)=>locate(mesh,r.shieldMode==='absorb'?{...r,shieldMode:'impact'}:r)
