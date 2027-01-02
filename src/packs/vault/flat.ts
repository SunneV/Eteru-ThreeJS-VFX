// 2D fallback of the vault: the royal prism has its own drawing, every other
// relic is projected from its 3D renderer (one projection per stage).
import {vaultProjection} from './projection.js'
import {drawRoyalPrism} from './royalPrismFlat.js'

export function drawVault(ctx,s,t,wx,wz,kit){
  if(s.markStyle==='vault-prism')return drawRoyalPrism(ctx,s,t,wx,wz)
  let project=kit.state.get('vault')
  if(!project)kit.state.set('vault',project=vaultProjection())
  project(ctx,s,t,wx,wz)
}
