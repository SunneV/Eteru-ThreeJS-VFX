import {species} from '../../species.js'
import {mulberry32} from '../../../../core/rng.js'

// The four impressions share the footprint of the original 512 px cluster.
// Work in a local 256 px square with a dry margin for texture filtering.
const tau=2*Math.PI
const golden=2.39996323
const oval=0,oak=1,conifer=2,petal=3

export function impression(plant,form){
  if(form==='bloom'||form==='berry')return petal
  if(form==='needle'||form==='scale')return conifer
  if(plant.garden.group==='ancients'||plant.key==='oak'||plant.key==='cragOak')return oak
  return oval
}

function shape(type){
  const edge=[]
  for(let i=0;i<=26;i++){
    const t=i/26
    const width=Math.sin(t*Math.PI)**(type===petal?.51:type===oak?.62:.87)
    const lobes=type===oak?.83+.21*Math.cos((t*3.35+.12)*tau):1
    edge.push([t-.38,.51*width*lobes*(.75+.48*t)])
  }
  return edge.concat(edge.slice(1,-1).reverse().map(([x,y])=>[x,-y*(1.05-.14*x)]))
}

function spray(p,type,{stamp}){
  const r=mulberry32(13051+type*117)
  const needle=type===conifer
  const aspect=[.36,.40,.122,.48][type]
  const outline=shape(type).map(([x,y])=>[x,y*aspect])
  const cx=128+256*(type%2),cy=type<2?384:128
  function dab(x,y,a,len,v){
    stamp(p,cx+x,cy+y,a,len,outline,(u,w)=>{
      const ridge=1-Math.min(1,Math.abs(w)*15)
      const light=(w>0?21:-21)+25*ridge+23*u-124*u*u
      return [Math.max(108,Math.min(255,v+light)),.96]
    })
  }
  // Alternate dark and light pools. Opposed leaf pairs trail the bent
  // axis of each twig. Staggering their tips breaks up a circular stamp.
  for(let j=0;j<86;j++){
    const a=golden*j,d=Math.sqrt(r())*51
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.89
    dab(x,y,a+(r()-.53)*2.1,17+12*r(),163+r()*81-y*.27)
  }
  const arms=needle?22:21
  for(let i=0;i<arms;i++){
    const a=golden*i+(r()-.5)*.33,reach=41+r()*50
    const sweep=(r()-.5)*.63,lift=156+r()*86
    const pairs=needle?6:3
    for(let j=0;j<pairs;j++){
      const t=(j+1)/pairs,angle=a+t*sweep
      const d=reach*(.36+.62*t),size=(needle?34:27)*(.76+.42*r())*(1.38-.63*t)
      const x=d*Math.cos(angle),y=d*Math.sin(angle)*.86
      for(const side of [-1,1]){
        const theta=angle+sweep+side*(needle?.39+.25*r():.55+.58*r())
        dab(x+Math.cos(theta)*size*.36,y+Math.sin(theta)*size*.36,theta,size,lift+26*r()-y*.31)
      }
      if(t===1)dab(1.07*x,1.07*y,angle+.6*sweep,1.12*size,224-y*.23)
    }
  }
}

function paintSprays(plate,tools){
  for(const type of [oval,oak,conifer,petal])spray(plate,type,tools)
}

const {brush,wisp}=species[0].sheet
export const gardenSheet={brush,wisp,paintSprays}
