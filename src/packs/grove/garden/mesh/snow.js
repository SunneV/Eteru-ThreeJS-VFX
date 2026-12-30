import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {Vector3} from 'three'
import {clamp,ink,samplePath,stream,surface,tangent,tau,up} from './geometry.js'
import {lobe} from './canopy.js'

const sidesAt=[14,11,7,6]
const rowsAt=lod=>lod>1?2:5
const needle=s=>s.form==='needle'||s.form==='scale'
const ribs=lod=>lod>1?4:8
const cutsAt=lod=>lod>1?2:4

// Reserve even the steep shelves that may turn out to be bare. Sliding the
// snow control should never require a new set of leaves or new random draws.
export function snowAllowance({clouds,sprays},lod){
  const count=sprays.reduce((n,s)=>n+Number(needle(s)),0)
  return clouds.length*(sidesAt[lod]+1)*(rowsAt(lod)+1)+count*(ribs(lod)+1)*(cutsAt(lod)+1)
}

const bare=ink()
const x=new Vector3(1,0,0),z=new Vector3(0,0,1)

// The pole of this spherical cap is the highest point in *world* up after
// the ellipsoid has been stretched and tilted. The brim curls into the
// foliage, with an uneven line where the soft powder meets the leaves.
function cap(out,cloud,lod,random,refined){
  const {center,axis,normal}=lobe(cloud)
  const lace=refined&&(cloud.form==='bloom'||cloud.form==='berry')
  const peak=new Vector3(axis(x).y,axis(up).y,axis(z).y).normalize()
  const cross=tangent(peak),sides=sidesAt[lod],cuts=rowsAt(lod)
  const turn=random()*tau,lip=.60+.16*random(),patch=.64+.29*random()
  for(let i=0;i<=cuts;i++){
    const t=i/cuts
    for(let j=0;j<=sides;j++){
      const angle=tau*j/sides
      const lump=.066*Math.cos(angle*5+turn)+.044*Math.sin(angle*3-turn)
      const theta=t*(1.29+lump*1.41)
      const radial=cross.clone().applyAxisAngle(peak,angle).multiplyScalar(Math.sin(theta))
        .addScaledVector(peak,Math.cos(theta))
      const n=normal(radial)
      const s=.83+lump*t*1.37-.25*t**5+.075*Math.sin(angle*3+turn+.47*Math.sin(angle))*t*(1-t)
      const p=axis(radial).multiplyScalar(s).add(center)
      const bank=patch+.19*n.y-(lip+.19)*t**2.3+1.6*lump
      // Wind skims the outer arc of a flower head and exposes its edge.
      const strength=clamp(lace?bank-.12-.24*t:bank)
      const id=out.point(p,n,j/sides,t,0,0,cloud.weight+(cloud.flex??.66)*.14,strength,bare,cloud.rig)
      if(i&&j)out.stitch(id,sides+1)
    }
  }
}

// A second profile over needle boughs rounds the snow over the midrib. Leave
// openings at steep tips and under the hanging spurs.
function shelf(out,s,lod,random){
  const {path,side,width}=s
  const n=ribs(lod),guide=samplePath(path,n,side)
  const load=1-Math.abs(guide[Math.round(n*.45)].axis.y)
  if(load<.24)return
  const cuts=cutsAt(lod)
  for(const {at,t,cross} of guide){
    const w=width*(.36+.087*random())*Math.sin(t*Math.PI)**.51
    const mottled=.77+.19*random()
    for(let j=0;j<=cuts;j++){
      const side=j/cuts*2-1,span=1-side*side
      const normal=cross.clone().multiplyScalar(side).addScaledVector(up,.38+span).normalize()
      const p=at.clone().addScaledVector(cross,w*side)
      p.y+=w*.18*span
      const strength=clamp(mottled*load*(.23+span*.96))*(1-t**6)
      const id=out.point(p,normal,j/cuts,t,0,0,weightAt(s,t),strength,bare,rigAt(s,t))
      if(j&&t)out.stitch(id,cuts+1)
    }
  }
}

export function snowGeometry(plant,lod){
  const out=surface()
  for(const [i,c] of plant.clouds.entries())cap(out,c,lod,stream(plant.stream,i),plant.refined)
  for(const [i,s] of plant.sprays.entries()){
    if(needle(s))shelf(out,s,lod,stream(plant.stream,i+931))
  }
  return out.build()
}
