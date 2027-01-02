import {Vector3} from 'three'
import {stone,strata} from './stone.js'
import {clamp,smooth} from './load.js'

// Preserve the pack's own cutouts and paper grain. Zero denotes a hole,
// every other byte is the value of the wash under the vertex pigment.
export function pigmentMap(layer,u){
  if(layer==='Cliff')return strata(u)
  const leaf=layer==='Foliage'
  const source=leaf?u.sheet:u.barkRelief
  if(!source||(!leaf&&layer!=='Wood'))return
  const {width,height,data}=source.image
  const pixels=new Uint8Array(width*height)
  for(let i=0;i<pixels.length;i++){
    const j=i*4,a=data[j+3]/255
    if(leaf&&a<.425)continue
    const tone=leaf?.89+.62*(data[j]/255-.72)+.16*u.grain*(data[j+1]/255-.5)-.28*(1-a)
      :.88+u.grain*(.57*(data[j+2]/255-.5)-.48*a+.18*(data[j]/255-.5))
    pixels[i]=Math.max(1,Math.round(255*clamp(tone)))
  }
  return {width,height,pixels,mask:leaf}
}

// Sample the original three-dimensional canopy light volume at the rest
// position. The wash stays attached during a gust, including at a seam.
function shadeAt(u,p,n){
  if(!u.transmission)return 1
  const {image}=u.transmission,d=u.volumeSize
  const x=Math.floor(p.x/u.voxel.x+d*.5+.5+n.x*.73+u.sun.x*.64)
  const y=Math.floor(p.y/u.voxel.y+1.5+n.y*.73+.62)
  const z=Math.floor(p.z/u.voxel.z+d*.5+.5+n.z*.73+u.sun.z*.64)
  if(x<0||x>=d||y<0||y>=d||z<0||z>=d)return 1
  const i=((z*d+y)*d+x)*4
  return .085+(.63*image.data[i]+.285*image.data[i+1])/255
}

const cold=new Vector3(.35,.47,.68),ice=new Vector3(.97,.982,1)
const limestone=new Vector3(.85,.842,.74),mineral=new Vector3(.16,.18,.242)
const granite=new Vector3(.64,.62,.56),warm=new Vector3(1,.98,.83)
function bark(c,u,v,lit){
  const {kind:k,shade,tint}=v
  if(!u.umber){
    const {x:line,y:fade,z:dry,w:turn}=u.collar,a=v.uv.x*Math.PI*2
    const lip=line+dry*(.35*Math.sin(29*a)+.15*Math.sin(51*a))+turn*Math.sin(a-.75)
    const white=tint.y<.5?1-smooth(lip-fade,lip+fade,v.at.y):0
    const litBand=.56+.62*smooth(-.23,.29,lit)+.12*smooth(.48,.78,lit)
    c.copy(u.bark).lerp(u.pale,white).multiplyScalar(litBand*(1-u.top.z*smooth(u.top.x,u.top.y,v.at.y)))
    return
  }
  const brown=u.umber,honey=u.ochre
  const tone=clamp(.24+.46*lit+shade)
  c.copy(brown).lerp(honey,tone)
  if(k===1)c.copy(mineral).lerp(limestone,clamp(.58+.67*tone))
  if(k===3||k===4)c.lerp(u.body,.48).lerp(u.light,.38*tone)
  if(k===6)c.multiplyScalar(.63)
  if(k===7)c.lerp(granite,.38)
  if(k!==1&&k!==4)c.lerp(limestone,u.paleBase*(.05+.28*clamp(1-tint.z*16)))
  if(tint.y>=1&&tint.z>.012){
    c.lerp(limestone,.42*smooth(.37,.95,lit)*smooth(.012,.046,tint.z))
  }
  c.multiplyScalar(.77+.35*smooth(-.34,.66,lit))
  if(u.sap&&u.hearth){
    const h=u.hearth,dx=h.x-v.at.x,dy=h.y-v.at.y,dz=h.z-v.at.z,d=Math.hypot(dx,dy,dz)
    const inner=Math.max(0,(dx*v.normal.x+dy*v.normal.y+dz*v.normal.z)/Math.max(.0001,d))
    const near=1/(1+(d/h.w)**2),crack=Math.sin(37.7*v.uv.x+2.48*Math.sin(10.73*v.uv.y))
    const ridge=smooth(.91,1,crack)*smooth(0,.026,tint.z)*smooth(.69,.31,v.at.y/u.height)
    c.addScaledVector(u.sap,near*(.46+.88*inner)+.19*ridge)
  }
}

function leaves(c,u,v,lit){
  const {kind:k,shade,phase,normal:n,tint}=v
  const core=v.card&&k<1.5
  const tone=core?.32+.36*lit+.85*shade+.10*phase:
    .424+.42*lit+shade+.18*n.y+.13*phase
  if(tint.x>=0){
    c.copy(tint).multiplyScalar(.31+.69*smooth(-.19,.82,tone))
    c.lerp(warm,.46*smooth(.66,1.08,tone))
  }else if(v.card&&k===3){
    c.copy(u.light).lerp(u.glow,.2+.21*u.shine)
  }else{
    c.copy(u.shade).lerp(u.body,smooth(.08,core?.65:.54,tone))
    c.lerp(u.light,smooth(core?.68:.58,core?.96:.92,tone))
    if(core)c.multiplyScalar(.89)
    if(v.card&&k===5)c.lerp(u.moss,.48)
    if(v.card&&k===6)c.multiplyScalar(.58)
    if(!v.card)c.multiplyScalar(.89+.2*(1-Math.abs(2*v.uv.x-1)))
  }
}

// Pigments are display colours in the source shaders, before the final
// conversion to linear light. Roblox vertex colours use the same byte space.
export function paint(layer,u,v,c){
  const {at:p,normal:n}=v
  const lit=n.dot(u.sun),pass=shadeAt(u,p,n)
  if(layer==='Wood')bark(c,u,v,lit)
  else if(layer==='Cliff')stone(c,u,v,lit)
  else if(layer==='Snow')c.copy(ice)
  else if(layer==='Flowers and fruit'&&v.kind>3.5&&u.sap){
    const glow=.5+.5*Math.sin(25*v.uv.x+7*v.uv.y)
    c.copy(u.sap).lerp(warm,.12+.53*glow**6).multiplyScalar(.93+.19*lit)
  }
  else leaves(c,u,v,lit)
  c.multiplyScalar(.71+.38*pass)
  const snow=layer==='Snow'?1:smooth(.38,.76,v.cover)
  if(snow){
    const a=clamp(.18+.21*lit+.12*n.y+.29*pass+.08*smooth(.36,.88,v.cover))
    c.lerp(cold,snow).lerp(ice,snow*a).multiplyScalar(1-.08*snow)
  }
  const boost=layer==='Wood'?(u.umber?1.34:1.12):v.card?(u.transmission?1.22:1):1.23
  c.multiplyScalar(boost-(boost-1.10)*snow)
  const peak=Math.max(c.x,c.y,c.z)
  if(peak>.81)c.multiplyScalar((.81+.18*(1-Math.exp(-5*(peak-.81))))/peak)
  return c.clampScalar(0,1)
}
