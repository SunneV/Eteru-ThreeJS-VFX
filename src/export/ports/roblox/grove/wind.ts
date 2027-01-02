import {Vector3} from 'three'
import {clamp,detach,release,smooth} from './load.js'

const tau=Math.PI*2
const {sin,cos,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t

// Bind to a continuous lattice using the four corners of the containing
// tetrahedron. All passes share the same supports, also across mesh splits.
// Bone zero is immobile. The centre column passes through the trunk.
function influences(p,plant){
  const u=[clamp(.5+.5*p.x/plant.reach),clamp(p.y/plant.height),clamp(.5+.5*p.z/plant.reach)]
  const stride=[1,5,25],axes=[0,1,2],f=[]
  let index=1
  for(let i=0;i<3;i++){
    const bin=Math.min(3,Math.floor(4*u[i]))
    index+=bin*stride[i]
    f.push(4*u[i]-bin)
  }
  axes.sort((a,b)=>f[b]-f[a])
  const [a,b,c]=axes
  const i=index+stride[a],j=i+stride[b],k=j+stride[c]
  return [[index,1-f[a]],[i,f[a]-f[b]],[j,f[b]-f[c]],[k,f[c]]]
}

export function displacement(plant,node,pose){
  const {height:h,reach,spring,lag,legacy}=plant
  const {x,y,z,flex,thrust,trail}=node
  const {time,wind,stem,crown,flutter,x:dx,z:dz}=pose
  const onset=detach(plant,node,node.load,trail),force=release(wind)
  const shed=.36*force*smooth(onset,onset+.74,time)*(1-smooth(6.3,9.85,time))
  const snow=plant.snow*(1-shed)
  const r=Math.hypot(x,z)/reach,level=clamp(y/h),root=smooth(0,.21,level)
  const fetch=(x*dx+z*dz)/reach,phase=(6*x-3.1*y+6.8*z)/h
  const stiff=clamp(2*(1.02-spring)),tip=4.12*fetch+6.37*level+3.06*trail
  const delay=lag*(.52+.58*snow)*trail+.22*snow*root+.085*stiff*root*(1-cos(tip))
  const t=(time+10-delay)%10,wave=t*.1*tau
  const age=Math.max(0,t-5.22-.29*snow)
  const recoil=sin(age*(3.92-.85*snow))*Math.exp(-age*(1.06+.33*snow))
  const swing=smooth(1.4,2.77+.48*snow,t)*(1-smooth(4.1,6.53+.44*snow,t))
    -.62*recoil*smooth(0,.41,age)*(1-smooth(8.35,9.91,t))
  const flow=mix(mix(stem,crown,smooth(.12,.79,level)),1.25*swing,.72*snow)
  const free=flex*root*spring,roll=sin(phase+2*wave)
  const twitch=(sin(phase*2.7+wave*9)+.52*sin(wave*13-phase*4))*(1-.67*snow)
  const bend=phase*.64+wave*2-clamp(.65*trail+.32*free)*(.72+.83*snow)
  const sweep=sin(bend)*(.32+.68*swing),eddy=sin(tip-3*wave)*(.23+.77*swing)
  const inertia=free*(1-.69*snow),yielding=stiff*clamp(.65*r+.61*level)*flex*root*(1-.69*snow)
  const push=thrust*(swing+.16*sin(wave*2+phase))
  const ahead=((legacy?.074:.032)*level*level+.009*r*root)*flow+push
    +free*(.014*swing+.0033*flutter*twitch+.006*sin(wave*3+phase))
    +inertia*(.0068*sweep-.00165*flutter*twitch)+yielding*(.022*eddy+.011*sweep)
  const side=roll*(.004*level+.007*free*flutter)+.002*free*twitch
    +.0089*inertia*(.74*cos(bend)+.26*sweep)+yielding*(.017*sweep-.007*eddy)
  const lift=free*.0048*flutter*twitch*(.68-.28*snow)-.026*flow*r*root*(x*dx+z*dz)/h-.16*push
    +inertia*(.0036*sweep-.0049*swing*abs(roll))+yielding*(.012*eddy-.009*sweep)
    -(legacy?pose.droop*r*r*level/h:0)
  const carry=h*wind*spring*(1-snow*.43)/(1+.21*Math.max(0,wind-1.10))
  const since=Math.max(0,time-onset-.16)
  const rebound=sin(since*5.41)*Math.exp(-1.97*since)*smooth(0,.34,since)*(1-smooth(2,2.96,since))
  const unloading=plant.snow*root*(shed*(node.load+.007*r*r+.006*free)+.245*rebound*node.load*force)
  const delta=new Vector3(ahead*dx-side*dz,lift,ahead*dz+side*dx).multiplyScalar(carry)
  delta.y+=h*unloading
  return delta
}

export function bindWind(plant){
  const nodes=[null],used=new Map()
  function bind(v){
    const p=v.at,{height:h,socket,snow,spring}=plant
    if(v.rig.w<0||p.y<=h*.002)return []
    const root=smooth(0,.21,p.y/h),r=Math.hypot(p.x,p.z)/plant.reach
    const base=socket?.y>0?smooth(.058,.37,p.distanceTo(socket)/h):1
    const gain=base*smooth(.002,.047,p.y/h)
    const sag=v.rig.x+snow*(v.rig.y+.007*r*r+.006*v.flex*root*spring)
    p.y-=Math.min(h*root*sag*gain,Math.max(0,p.y-h*.006))
    if(plant.calm||!gain)return []
    const result=[]
    for(const [id,w] of influences(p,plant)){
      if(w<1e-5)continue
      if(!used.has(id)){
        used.set(id,nodes.length)
        nodes.push({x:0,y:0,z:0,flex:0,thrust:0,trail:0,load:0,total:0})
      }
      const bone=used.get(id),n=nodes[bone]
      n.x+=w*p.x;n.y+=w*p.y;n.z+=w*p.z;n.flex+=w*v.flex
      n.thrust+=w*v.rig.z;n.trail+=w*v.rig.w;n.load+=w*v.rig.y;n.total+=w
      result.push([bone,w*gain])
    }
    if(gain<.99999){
      result.sort((a,b)=>b[1]-a[1])
      result.length=Math.min(3,result.length)
      const total=result.reduce((sum,w)=>sum+w[1],0)
      for(const row of result)row[1]*=gain/total
      result.push([0,1-gain])
    }
    return result
  }

  function animate(spec){
    for(const node of nodes.slice(1)){
      for(const field of Object.keys(node))node[field]/=node.total
    }
    const tracks=nodes.length-1,count=spec.frames,poses=[]
    const motion=new Float32Array(tracks*3*(count+1))
    const wrap=spec.loop&&spec.start===0&&Math.abs(spec.duration-plant.cycle)<1e-6
    let peak=0
    for(let i=0;i<=count;i++){
      const pose=wrap&&i===count?poses[0]:plant.update(spec.start+spec.duration*i/count)
      poses.push(pose)
      for(let j=1;j<=tracks;j++){
        const d=displacement(plant,nodes[j],pose).multiply(plant.dimensions)
        peak=Math.max(peak,abs(d.x),abs(d.y),abs(d.z))
        d.toArray(motion,(i*tracks+j-1)*3)
      }
    }
    const step=peak/32760||1
    const data=new Uint8Array(motion.length*2),view=new DataView(data.buffer)
    motion.forEach((v,i)=>view.setInt16(i*2,Math.round(v/step),true))
    return {tracks,step,data,poses}
  }
  return {bind,animate}
}
