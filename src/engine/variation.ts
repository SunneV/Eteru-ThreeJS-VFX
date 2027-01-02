import {kindOf} from '../core/registry.js'
import {jumpGenerator} from '../core/rng.js'

// The published take is the identity. Derive the whole profile once per seed,
// outside the variable-length streams used for particle counts and LODs.
export function variation(s){
  // A form builds its own variation from the seed.
  if(!Number.isInteger(s.seed)||s.seed===s.id||s.form)return null
  const spec=kindOf(s.kind)
  if(spec.controls?.customVariation?.(s))return null
  const rng=jumpGenerator(s.seed,6)
  const anchored=!!(s.contacts?.length||spec.contacts||spec.preview||s.bladePaths||
    s.surfaceResponse||s.cine||s.shieldMode||s.impactAt!=null||spec.controls?.rigid)
  const density=.62+.79*rng(),turbulence=.53+1.05*rng(),thickness=.65+.8*rng()
  const scatter=.69+.65*rng(),depth=.62+.8*rng(),spin=(rng()-.5)*.84
  const width=.80+.33*rng(),height=.82+.34*rng()
  return {density,turbulence,thickness,scatter,depth,spin,width,height,anchored}
}

export function varyLayer(node,r,profile){
  if(!profile)return
  const {density,turbulence,scatter,depth,spin,width,height,anchored}=profile
  r.variationProfile=profile
  r.density=Math.min(2,Math.max(.06,r.density*density))
  r.turbulence=Math.min(2,r.turbulence*turbulence)
  if(r.volume!=null)r.volume=Math.min(2,r.volume*scatter)
  if(r.parallax!=null)r.parallax=Math.min(2,r.parallax*depth)
  // Never move a target, a projectile socket or a contact marker.
  if(!anchored){
    node.rotation.y=spin
    node.scale.set(width,height,.5+.5*depth)
  }
}
