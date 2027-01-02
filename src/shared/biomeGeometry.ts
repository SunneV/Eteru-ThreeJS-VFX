import {lcg} from '../core/rng.js'
import * as T from 'three'
import {shapes} from './biomeShapes.js'

const {sin:S,cos:C,PI,pow:P}=Math,Tau=PI*2
// Spend samples where the path bends. Preserve the same centre lines
// through LOD transitions, including each member of a mirrored pair.
const dense=new Set('spiral helix twister auger coil knot braid whip comet trident orbit tether fork tremor glass bolt fissure web'.split(' '))
const straight=new Set('lance dart stakes rain needles hanging crown veil burst pressure hail crash spit parry drill cut cross'.split(' '))

function parseCues(score,style,lod,seed){
  const film=style==='cinematic',nat=style==='natural',brush=style==='stylized',cel=style==='toon'
  const detail=[1,.77,.53,.33][lod]||1
  return score.split(' ').map(item=>{
    const [id,lo,hi,size=1,angle=0]=item.split(':')
    const [count,mode,width,path]=shapes[id]
    const b=angle*PI/180,cs=C(b),sn=S(b)
    const budget=(film?72:nat?64:brush?52:42)*(dense.has(id)?1.46:straight.has(id)?.57:1)
    const segments=Math.max(dense.has(id)?37:15,Math.round(budget*detail))
    let keep=Math.min(count,Math.max(5,Math.round(count*(.26+.74*detail))))
    if(count%2===0&&keep%2)keep++
    const pick=j=>{
      if(keep===count)return j
      const pairs=Math.floor(keep/2)
      if(j>=pairs*2)return count-1
      const slot=Math.floor(j/2)*(Math.floor(count/2)-1)/(pairs-1)
      return Math.round(slot)*2+(j%2)
    }
    function sample(u,j){
      const a=Tau*j/count
      // Shape functions return a new local point. Rotate it in place.
      const point=path(u,a,j/(count-1)*2-1,((j+13)*.61803+seed*.139)%1,j%2?-1:1,j)
      const [x,y,w]=point
      point[0]=size*(x*cs-y*sn)
      point[1]=2.46+size*(x*sn+y*cs)
      point[2]=size*w
      return point
    }
    const halfWidth=width*(brush?1.46:cel?1.62:nat?.88:1)
    return {start:lo*.01,end:hi*.01,count:keep,segments,mode,pick,width:halfWidth,sample}
  })
}

// Allocate the final GPU buffers directly. A strip has two vertices per
// point and shares its end vertices with the following segment.
function builder(vertices,quads){
  const g=new T.BufferGeometry()
  const attr=(name,n)=>{
    const a=new Float32Array(vertices*n)
    g.setAttribute(name,new T.BufferAttribute(a,n))
    return a
  }
  const p=attr('position',3),t=attr('axis',3),e=attr('profile',4),c=attr('schedule',4)
  const idx=vertices<65535?new Uint16Array(quads*6):new Uint32Array(quads*6)
  g.setIndex(new T.BufferAttribute(idx,1))
  let vi=0,ii=0
  let start,end,mode,index
  return {
    geometry:g,
    schedule(lo,hi,sweep,k){
      start=lo;end=hi;mode=sweep;index=k
    },
    vertex(point,axis,u,side,width,seed){
      const i=vi*3,j=vi*4
      p[i]=point[0];p[i+1]=point[1];p[i+2]=point[2]
      t[i]=axis[0];t[i+1]=axis[1];t[i+2]=axis[2]
      e[j]=u;e[j+1]=side;e[j+2]=width;e[j+3]=seed
      c[j]=start;c[j+1]=end;c[j+2]=mode;c[j+3]=index
      vi++
    },
    quad(){
      const i=vi-4
      idx[ii++]=i;idx[ii++]=i+1;idx[ii++]=i+2
      idx[ii++]=i+2;idx[ii++]=i+1;idx[ii++]=i+3
    }
  }
}

function strand(lines,cue,index,seed,axis){
  const {sample,segments}=cue
  const width=cue.width*(.71+.62*seed)
  let previous=sample(0,index),point=previous
  for(let i=0;i<=segments;i++){
    const f=i/segments,next=i===segments?point:sample((i+1)/segments,index)
    axis[0]=next[0]-previous[0]
    axis[1]=next[1]-previous[1]
    axis[2]=next[2]-previous[2]
    lines.vertex(point,axis,f,-1,width,seed)
    lines.vertex(point,axis,f,1,width,seed)
    if(i>0)lines.quad()
    previous=point;point=next
  }
}

function pollen(dust,cue,points,rand,axis){
  for(let i=0;i<points;i++){
    const f=rand(),j=cue.pick(Math.floor(rand()*cue.count))
    const point=cue.sample(f,j),seed=rand(),tag=rand()
    const size=.004+P(tag,4)*.025
    axis[2]=tag
    for(let p=0;p<4;p++){
      axis[0]=p%2?1:-1
      axis[1]=p>=2?1:-1
      dust.vertex(point,axis,f,seed,size,seed)
    }
    dust.quad()
  }
}

export function createBiomeGeometry(r,score){
  const film=r.style==='cinematic',nat=r.style==='natural',brush=r.style==='stylized'
  const nStars=Math.max(42,Math.round((film?1180:nat?720:brush?446:215)*(r.density||1)))
  const seed0=(r.seed||r.id)>>>0
  let rand=lcg(seed0)
  const cues=parseCues(score,r.style,r.lod|0,seed0)
  const spans=cues.reduce((n,c)=>n+c.segments*c.count,0)
  const strands=cues.reduce((n,c)=>n+c.count,0)
  const points=Math.floor(nStars/cues.length)
  const lines=builder((spans+strands)*2,spans),dust=builder(points*cues.length*4,points*cues.length)
  const axis=[0,0,0]
  for(const [k,cue] of cues.entries()){
    const {mode,start,end}=cue
    for(let j=0;j<cue.count;j++){
      const index=cue.pick(j)
      rand=lcg((seed0+Math.imul(k+1,2246822507)+Math.imul(index,2654435761))>>>0)
      const tag=j/(cue.count-1),seed=rand(),shift=tag*.16+seed*.06
      lines.schedule(start+shift*(end-start),end,mode,k)
      strand(lines,cue,index,seed,axis)
    }
    rand=lcg((seed0+Math.imul(k+13,2654435761))>>>0)
    dust.schedule(start,end,mode,k)
    pollen(dust,cue,points,rand,axis)
  }
  return {lines:lines.geometry,dust:dust.geometry}
}
