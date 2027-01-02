import {DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat} from 'three'
import {routes} from './routes.js'
import {launchAt} from './beats.js'
import {railRows,bakeVeins,sampleTrack,rate} from './unfurl.js'

const saturate=n=>Math.min(1,Math.max(0,n))
const eased=u=>u*u*(3-2*u)

function keys({record,own},outline){
  const [start,bank,glide]=routes[record.form]
  const {birth,origin,hit,height,shed,home}=record
  const side=own.direction,xScale=side*own.path
  const heightGain=.12*(own.layout-1)
  const pose=(t,[x,z,yaw,roll],y,pitch)=>[t,x*xScale,y,z,side*yaw,pitch,roll*side]
  const turn=outline.turn
  const launch=launchAt(record,own),rise=height-origin
  const [x,z,yaw,roll]=start
  // The source opens first. The wing clears the rim before its broad
  // sweep, then hangs on the updraft before banking into the recovery.
  return [
    pose(birth,[0,0,yaw*.43,roll*.12],origin,-.083),
    pose(birth+.31,[.044*x,.13+.045*z,.32*yaw,roll*.17],origin+rise*.352,-.13),
    pose(birth+.53,[.11*x,.23+.045*z,.51*yaw,roll*.21],origin+rise*.404,-.37),
    pose(launch-.15,[.25*x,.34+.074*z,.64*yaw,.24*roll],origin+rise*.57,-.56),
    pose(launch,[.36*x,.39+.11*z,yaw*.42,roll*.2],origin+rise*.669,-.34),
    pose(launch+.32,[x*.8,.32+.44*z,.71*yaw,.77*roll],height+.036+heightGain,-.043),
    pose(launch+.59,start,height-.08+heightGain,.12),
    pose(launch+1.13,bank,height+.09+heightGain,.21*own.size),
    pose(hit-.33,[.24*bank[0],-.39,.31*bank[2],.03],height-.22,-.28),
    pose(hit,[0,0,.03,.016],height,-.046),
    pose(hit+.47,[.2*glide[0],.46,.17*glide[2],-.085],height+.21,-.055),
    pose(shed,glide,height-.12+heightGain,-.15),
    pose(home-.47,[-glide[0],-.47,.53+turn,-.27],height+.4,.33)
  ]
}

// Tangents use actual durations so that rising, banking and settling share
// one continuous velocity. Bake once for the lit model and all past positions
// sampled by the particles. Row zero stores position, row one orientation.
export function route(scene,outline,flight){
  const {record,duration,own}=scene,{birth,hit}=record
  const launch=launchAt(record,own)
  const path=keys(scene,outline),n=Math.ceil(duration*rate)+1
  const track=flight.uniforms.flapMap.value.image
  const data=new Uint16Array(n*4*railRows),xyz=new Float32Array(n*3)
  let i=0
  for(let f=0;f<n;f++){
    const t=f/rate
    while(i+2<path.length&&t>path[i+1][0])i++
    const a=path[i],b=path[i+1],prev=path[i-1]??a,next=path[i+2]??b
    const scale=eased(saturate((t-birth+.016)/.291))*(.792+.208*eased(saturate((t-birth-.181)/(launch-birth+.32))))
    data[4*f+3]=DataUtils.toHalfFloat(scale)
    // Row eight is the response of the thorax to the four integrated
    // hinges. Keep direct contact at birth and hit, and carry the same
    // translation to the stage light, legs and released scales.
    const recoil=1-Math.exp(-(((t-hit)*6)**2))-Math.exp(-(((t-birth)*5)**2))
    const lift=1.16+.89*Math.exp(-(((t-launch-.166)*3.2)**2))
    const span=b[0]-a[0],x=saturate((t-a[0])/span),blend=eased(x)
    for(let k=1;k<=6;k++){
      const m=(b[k]-prev[k])/(b[0]-prev[0])
      const p=(next[k]-a[k])/(next[0]-a[0])
      let value=a[k]+(b[k]-a[k])*blend+span*x*(1-x)*((1-x)*m-x*p)
      if(k<=2){
        value+=sampleTrack(track,t,duration,8,2-k)*scale*recoil*(k===2?lift:1)
      }
      // The abdomen settles briefly as the membranes fill and load it.
      if(k===2)value-=.083*Math.exp(-(((t-birth-.517)*9.4)**2))
      if(k<4)xyz[f*3+k-1]=value
      data[4*f+(k<4?k-1:4*n+k-4)]=DataUtils.toHalfFloat(value)
    }
  }
  bakeVeins(scene,outline,launch,track,n,data)
  const map=new DataTexture(data,n,railRows,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=LinearFilter
  map.needsUpdate=true
  function follow(t,point){
    const j=Math.min(n-2,Math.max(0,Math.floor(t*rate))),x=saturate(t*rate-j)
    for(let k=0;k<3;k++){
      const a=xyz[3*j+k]
      point[k]=a+(xyz[3*j+3+k]-a)*x
    }
  }
  return {map,follow}
}
