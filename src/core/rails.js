import {CatmullRomCurve3,Vector3} from 'three'

// Reparameterize geometric paths once at compile time. The existing clip
// envelope still controls anticipation and deceleration; authored contact
// times and socket samples keep their independent simulation clock.
function evenPath(path,count){
  const curve=new CatmullRomCurve3(path.map(x=>new Vector3(...x)),false,'centripetal')
  if(curve.getLength()<.0001)return path
  const samples=curve.getSpacedPoints(count-1).map(x=>x.toArray())
  samples[0]=path[0].slice()
  samples[count-1]=path.at(-1).slice()
  return samples
}

export function motionRails(doc){
  const actors=doc.actors??[],shots=doc.shots??[]
  const resample=doc.stage?.params?.motionRails
  const travel=new Set(['aerial_glide_chase','aerial_inferno_dive','hex_shield_sprint','vault_leap_ascend'])
  return {
    actors:actors.map(a=>{
      if(!a.rig?.motions?.length)return a
      const motions=resample?a.rig.motions.map(m=>travel.has(m.clip)&&m.path?.length>2?{...m,path:evenPath(m.path,16)}:m):a.rig.motions
      return {...a,rig:{...a.rig,motions,motionSeconds:a.rig.motionSeconds??doc.duration}}
    }),
    // Eye and look of a shot with an aimPath keep the same steps.
    shots:resample?shots.map(s=>s.path?.length>3&&!s.aimPath&&!s.viewWidth?{...s,path:evenPath(s.path,16)}:s):shots
  }
}
