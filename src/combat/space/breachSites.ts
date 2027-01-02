import {Vector3,Vector4,MathUtils} from 'three'
import {weaponProfile} from '../../packs/space/catalog.js'
import {hullHP,weaponOf} from './plan.js'

const {clamp}=MathUtils
const fleetLimit=6,liveLimit=10
const variants={
  laser:'beam',twin:'beam',prism:'beam',crescent:'beam',drill:'rail',rail:'rail',
  arc:'ion',helix:'ion',solar:'torpedo',rocket:'torpedo',swarm:'torpedo',
  comet:'broadside',void:'ion',pulsar:'torpedo'
}
// Magnification and crosswise confinement of the influence ellipse.
// Confinement keeps a narrow laser cut from hiding a neighbouring bore.
const profiles={
  pulse:[0,.8,.25],beam:[1,1.08,8.4],rail:[2,.99,1.48],torpedo:[3,1.22,0],
  ion:[4,1.16,.11],broadside:[5,1.1,1.47],collision:[6,1.15,3.8]
}
const vectors=()=>({value:Array.from({length:liveLimit},()=>new Vector4())})

function site(hit,packet,seed){
  const point=packet.anchors[hit.index]
  const profile=packet.salvo?weaponProfile(weaponOf(packet.salvo.weaponId).variant):null
  const fallback=variants[profile]??'pulse'
  const source=packet.sites?.[hit.index]
  const ray=source?point.clone().sub(source).normalize():null
  const phase=seed+hit.battery*1949+hit.index*719
  return {hit,point,fallback,ray,phase}
}

// Attack directions are in hull space. Grazing hits etch along their
// projected travel. A normal hit still needs a stable in-plane direction.
function orient(n,axis,hit,site,radii,seed){
  const shot=hit.direction??site.ray
  if(hit.normal)n.copy(hit.normal)
  else n.set(0,0,0)
  if(!(n.lengthSq()>1e-8)){
    n.copy(site.point).divide(radii).divide(radii)
    if(!(n.lengthSq()>1e-8))n.set(0,1,0)
  }
  n.normalize()
  if(shot)axis.copy(shot).addScaledVector(n,-n.dot(shot))
  else axis.set(0,0,0)
  if(!(axis.lengthSq()>.006)){
    if(Math.abs(n.y)<.85)axis.set(n.z,0,-n.x)
    else axis.set(n.y,-n.x,0)
    axis.applyAxisAngle(n,seed*6.28318530718)
  }
  axis.normalize()
}

// The live register can wrap while an older torpedo salvo is still
// arriving. Keep a chronological view without sorting the caller's data.
function chronological(sites){
  for(let i=1;i<sites.length;i++){
    const current=sites[i]
    let j=i
    while(j>0&&sites[j-1].hit.contact>current.hit.contact){
      sites[j]=sites[j-1]
      j--
    }
    sites[j]=current
  }
}

export function breachSites(){
  const count={value:0},scorchSize={value:1}
  const parameters={
    breaches:vectors(),breachFace:vectors(),breachAxis:vectors(),breachState:vectors(),
    woundCount:count,scorchSize
  }
  const wounds=parameters.breaches.value
  let limit=fleetLimit
  function prepare(plan,unit,packets,radii){
    const live=!!unit.livePose||unit.hullRatio!=null
    limit=live?liveLimit:fleetLimit
    const {rate=1,config}=plan
    const mass=Math.sqrt((unit.capacity??hullHP)/hullHP)
    const span=Math.max(radii.x,radii.y,radii.z)
    const force=Math.sqrt((config.force??100)/100)
    scorchSize.value=clamp((.177+.059*mass+.062*span)*force,.285,.984)
    const sites=unit.damage.map(h=>site(h,packets[h.battery],config.seed??0))
    const gap=((.29+.17*mass)*force)**2*.09
    const axis=new Vector3(),n=new Vector3(),test=new Vector3()

    function duplicate(point){
      for(let j=0;j<count.value;j++){
        if(test.copy(wounds[j]).distanceToSquared(point)<gap)return true
      }
      return false
    }
    return t=>{
      count.value=0
      if(t>=unit.destroyed)return
      if(live)chronological(sites)
      const harm=1-clamp(unit.hullRatio??1,0,1)
      for(let i=sites.length-1;i>=0&&count.value<limit;i--){
        const ref=sites[i],{hit,point}=ref
        if(!(hit.contact<=t)||(!live&&duplicate(point)))continue
        const age=(t-hit.contact)*rate
        const [type,scale,narrow]=profiles[hit.weapon]??profiles[ref.fallback]
        const seed=(Math.imul(hit.seed??ref.phase,2654435761)>>>0)/4294967296
        const intensity=clamp(hit.intensity??1,0,1)
        const extent=hit.extent??(.75+.48*Math.sqrt(Math.max(0,hit.damage??24)/32))
        const size=scorchSize.value*scale*clamp(extent,.6,2.3)*(.91+.17*seed)
        orient(n,axis,hit,ref,radii,seed)
        // The flare cools rapidly. Receding fire tracks actual engineering
        // repairs rather than elapsed time, leaving a welded dark scar.
        const flash=Math.exp(-age*3.4)*clamp(hit.power??1,.65,1.7)
        const shiver=.91+.09*Math.sin(age*7.7+seed*57)
        const heat=intensity*(.63+.44*harm+.38*flash)*shiver
        const j=count.value++
        wounds[j].set(point.x,point.y,point.z,age)
        parameters.breachFace.value[j].set(n.x,n.y,n.z,1/size)
        parameters.breachAxis.value[j].set(axis.x,axis.y,axis.z,type+.012+.97*seed)
        parameters.breachState.value[j].set(intensity,heat,flash*intensity,narrow)
      }
    }
  }
  return {parameters,prepare,limit:()=>limit}
}
