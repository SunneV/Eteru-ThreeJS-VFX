import * as T from 'three'
import {pathCode} from './trajectory.js'

// Build a spined lance across the flight axis. Its tip touches the target
// at the published time, and the rear of each prong owns an exhaust socket.
function darts(profile,count){
  const pos=[],tint=[],corners=[]
  function face(a,b,c,light){
    pos.push(...a,...b,...c)
    tint.push(light,light,light)
    corners.push(1,0,0,0,1,0,0,0,1)
  }
  function spike(root,tip,radius,neck=.36){
    const x=root[0]+(tip[0]-root[0])*neck
    const y=root[1]+(tip[1]-root[1])*neck
    const z=root[2]+(tip[2]-root[2])*neck
    const cross=[[x,y+radius,z],[x,y,z+radius*.79],[x,y-radius,z],[x,y,z-radius*.79]]
    for(let i=0;i<4;i++){
      const colour=[.88,.42,.18,.64][i],a=cross[i],b=cross[(i+1)%4]
      face(a,b,tip,colour)
      face(root,b,a,.21+colour*.52)
    }
  }
  const tip=[0,0,0]
  if(profile==='helix'){
    spike([-1.83,0,0],tip,.155)
    for(const sign of [-1,1]){
      const elbow=[-1.26,.59*sign,0]
      spike([-1.63,0,0],elbow,.127,.53)
      spike(elbow,[-.28,.68*sign,0],.118,.27)
      spike([-1.56,0,0],[-.99,.59*sign,0],.075)
    }
  }else if(profile==='rail'){
    spike([-2.14,0,0],tip,.167,.41)
    for(let i=0;i<4;i++){
      const y=Math.cos(i*Math.PI/2),z=Math.sin(i*Math.PI/2)
      spike([-1.95,.36*y,.36*z],[-.83,.08*y,.08*z],.085,.27)
    }
  }else if(profile==='comet'){
    spike([-1.04,0,0],tip,.22,.59)
    for(const sign of [-1,1])spike([-.9,.24*sign,0],[-.14,.051*sign,0],.083,.43)
  }else{
    spike([-.96,0,0],tip,.135,.72)
    spike([-1.33,0,0],[-1.02,0,0],.095,.69)
  }
  const g=new T.InstancedBufferGeometry()
  const lanes=new Float32Array(count*4)
  for(let i=0;i<count;i++)lanes[i*4]=i
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('edge',new T.Float32BufferAttribute(corners,3))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,1))
  g.setAttribute('lane',new T.InstancedBufferAttribute(lanes,4))
  g.instanceCount=count
  return g
}

const vertex=pathCode+`
  attribute vec3 edge;
  attribute float tint;
  varying vec3 border;
  varying vec2 coat;
  void main(){
    float t=age-lane.x*delay;
    vec3 n=directionAt(t,lane.x);
    vec3 y=wingAxis(n,seconds,lane.x);
    vec3 z=cross(n,y);
    vec3 p=spine(t,lane.x,0.);
    float release=shape==HELIX?1.-smoothstep(.0,.118,t-pierce*breach):step(t,pierce*breach);
    float activeTime=step(-travel,t)*release;
    p+=unitSize*activeTime*(position.x*n+position.y*y+position.z*z);
    border=edge;
    coat=vec2(tint,position.x);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const pixel=`
  varying vec3 border;
  varying vec2 coat;
  void main(){
    float d=min(border.x,min(border.y,border.z));
    float edgeLight=1.-smoothstep(.013,.031+.46*fwidth(d),d);
    float pulse=ridge(fract(coat.y*.69-seconds*2.)-.5,8.);
    vec3 alloy=mix(ink*.32,hue,.17+.72*coat.x);
    vec3 dye=mix(alloy,pearl,sat(.73*edgeLight+.4*pulse));
    gl_FragColor=vec4(dye,1.);
  }
`
export const hasLance=profile=>['helix','rail','comet','pulse'].includes(profile)
export const lance=(effect,profile,count,solid)=>
  effect.add('Faceted lance',darts(profile,count),vertex,pixel,7,solid)
