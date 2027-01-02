import {rigAt} from '../../structure/load.js'
import {weightAt} from '../../structure/joints.js'
import {clamp,ink,samplePath,tau,up} from '../../mesh/geometry.js'

const twig=ink('#7a6331'),stalk=ink('#758444')

// Alternate small cups around the arch. The base of every cup shares a
// knot with the stem, even in the outer third where the larger heads stop.
export function raceme({out,rgb,random,lod,s,share,density,fullness: _fullness=1}){
  const golden=s.raceme==='forsythia',low=lod>1
  const size=golden?.329:.234,petals=golden?4:5
  const n=Math.max(low?3:4,Math.round(s.count*share*(.78+.22*density)*.84))
  const guide=samplePath(s.path,n,s.side),phase=tau*random()
  for(const [i,{at,axis,t,cross}] of guide.entries()){
    const weight=weightAt(s,t),rig=rigAt(s,t)
    const span=s.width*(.032-.019*t)
    const normal=cross.clone().cross(axis)
    for(const dir of [-1,1]){
      const root=at.clone().addScaledVector(cross,span*dir)
      const id=out.point(root,normal,(dir+1)*.5,t,0,-.08,weight,.14,golden?twig:stalk,rig)
      if(dir===1&&i)out.stitch(id,2)
    }
  }
  for(const [i,{at,axis,t,cross}] of guide.entries()){
    if(!i)continue
    const weight=weightAt(s,t),rig=rigAt(s,t)
    const flower=cross.clone().applyAxisAngle(axis,i*2.39996+phase+random()*.33)
      .addScaledVector(axis,.23+.49*t).addScaledVector(up,golden?.07:.31).normalize()
    const radial=flower.clone().cross(axis).normalize()
    const r=s.width*size*(.84+.49*random())*(1-.28*t*t)*(low?1.32:1)
    const tone=.23*(random()-.5),frost=clamp(.17+.37*flower.y)
    const pupil=out.point(at,flower,.5,0,5,tone-.23,weight,frost,rgb,rig)
    for(let j=0;j<petals;j++){
      const outward=radial.clone().applyAxisAngle(flower,j*tau/petals)
      const rim=flower.clone().cross(outward)
      const normal=flower.clone().addScaledVector(outward,golden?-.51:-.24).normalize()
      const lip=at.clone().addScaledVector(flower,(golden?.79:.46)*r)
      const width=r*(golden?.437:.396),bend=weight+.13*(s.flex??.83)
      const end=(d,length)=>out.point(lip.clone().addScaledVector(outward,r*length)
        .addScaledVector(rim,d*width),normal,(d+1)*.5,length,5,tone+.063*length,bend,frost,rgb,rig)
      const a=end(-1,.71),b=end(1,.71)
      out.triangle(pupil,a,b)
      if(!low)out.triangle(a,b,end(0,1.08))
    }
  }
}
