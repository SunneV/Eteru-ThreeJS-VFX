import * as T from 'three'
import {lcg} from '../core/rng.js'

// The waterline and the electrical graph share a signed field, in grid cells.
// The caster-facing lip of the pool sits at (4,16), just under the contact.
const N=32,start=16*N+4,limit=N*N
const clamp=T.MathUtils.clamp
export function rainField(layout,seed){
  const wet=new Float32Array(limit)
  const phase=(seed%1231)*.063
  const gap=layout==='split',channel=layout==='strip'
  for(let i=0;i<limit;i++){
    const x=i%N-16,z=(i>>5)-16
    const noise=.78*Math.sin(x*1.14+z*.44+phase)+.58*Math.cos(z*1.5-x*.71)+.47*Math.sin(x*2+z*2.08)
    let d=14.6-Math.hypot(x,z*1.24)
    if(channel)d=Math.min(d,4.7-Math.abs(z-3.1*Math.sin(x*.26)))
    if(gap)d=Math.min(d,Math.abs(x)-2.9)
    if(layout==='island')d=Math.min(d,Math.hypot(x*1.05,z)-5.6)
    wet[i]=layout==='dry'?0:clamp(.5+(d+noise)*.34,0,1)
  }
  return wet
}

// Prefer deeper water. If the opposite shore is disconnected, terminate at
// the closest reachable edge. Never bridge two dry diagonal neighbours.
export function routeThroughWater(wet){
  if(wet[start]<.5)return []
  const cost=new Float32Array(limit).fill(Infinity),previous=new Int32Array(limit).fill(-1)
  const queue=new Set([start])
  cost[start]=0
  let end=start,best=Infinity
  for(let iter=0;iter<limit&&queue.size;iter++){
    let i=-1
    for(const k of queue)if(i<0||cost[k]<cost[i])i=k
    queue.delete(i)
    const x=i%N,z=i>>5,distance=Math.hypot(28-x,16-z)
    if(distance<best){best=distance;end=i}
    if(!distance)break
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      if(x+dx<0||x+dx>=N||z+dz<0||z+dz>=N)continue
      const k=i+dx+dz*N
      if(wet[k]<.5||wet[i+dx]<.5||wet[i+dz*N]<.5)continue
      const next=cost[i]+(dz&&dx?1.414:1)*(1+5*(1-wet[k]))
      if(next>=cost[k])continue
      previous[k]=i
      cost[k]=next
      queue.add(k)
    }
  }
  const route=[]
  for(let i=end;i>=0&&route.length<limit;i=previous[i])route.push([i%N,i>>5])
  return route.reverse()
}

function channels(route,wet,seed,compact){
  const rng=lcg(seed^989)
  const main=route.map(([x,z],i)=>{
    const swing=i&&i<route.length-1?.69:0
    return [x+swing*(rng()-.5),z+swing*(rng()-.5),i/(route.length-1),1]
  })
  const paths=[main]
  for(let i=0;i<(compact?1:10);i++){
    const k=clamp(Math.round((.23+(i*.38196)%.62)*(main.length-1)),0,main.length-1)
    const branch=[main[k]]
    const a=1.13+Math.PI*i+.45*Math.sin(k)
    for(let j=1;j<=7;j++){
      const b=a+1.6*(rng()-.5)
      const [x,z,u]=branch.at(-1),px=x+Math.cos(b),pz=z+Math.sin(b)
      if((wet[Math.round(pz)*N+Math.round(px)]??0)<.58)break
      branch.push([px,pz,u+.024,.73-j*.068])
    }
    paths.push(branch)
  }
  return paths
}

// Precompute distance, propagation time and thickness once. A single filtered
// sample in the floor shader covers both the discharge and its reflected glow.
export function conductionMap(layout,seed,compact){
  const wet=rainField(layout,seed),route=routeThroughWater(wet)
  const size=compact?128:256,step=size/N
  const data=new Uint8Array(size*size*4)
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const u=clamp(x/step-.5,0,30.99),v=clamp(z/step-.5,0,30.99),k=(v|0)*N+(u|0)
    const a=u%1,b=v%1
    const value=(wet[k]*(1-a)+wet[k+1]*a)*(1-b)+(wet[k+N]*(1-a)+wet[k+N+1]*a)*b
    data[(z*size+x)*4]=Math.round(255*value)
  }
  if(route.length>1)for(const path of channels(route,wet,seed,compact)){
    for(let j=1;j<path.length;j++){
      const [x,z,s]=path[j-1],[u,v,e,w]=path[j]
      const dx=u-x,dz=v-z
      for(let y0=Math.floor((z-3)*step);y0<=(z+4)*step;y0++){
        for(let x0=Math.floor((x-3)*step);x0<=(x+4)*step;x0++){
          if(y0<0||x0<0||x0>=size||y0>=size)continue
          const a=(x0+.5)/step-.5-x,b=(y0+.5)/step-.5-z
          const t=clamp((a*dx+b*dz)/Math.max(.001,dx*dx+dz*dz),0,1)
          const strength=Math.round(255*(1-Math.hypot(a-dx*t,b-dz*t)/2.3))
          const at=(y0*size+x0)*4
          if(strength<=data[at+1])continue
          data[at+1]=strength
          data[at+2]=Math.min(255,Math.round((s+(e-s)*t)*225))
          data[at+3]=Math.round(w*255)
        }
      }
    }
  }
  const tex=new T.DataTexture(data,size,size)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return {tex,route}
}
