import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {CYCLE} from './species.js'

// Cutaway. When somebody stands behind the plant, the crown opens from their
// side and the trunk is sawn down to a stump; it all grows back once they have
// left. `gate` runs from 0 (whole) to 1 (stump).
const OPEN=.45,CLOSE=.75
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

const vertex=`
  varying vec3 normal_;varying float up;
  void main(){up=position.y;normal_=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const fragment=`
  uniform vec3 sun,cloth;uniform float shown;varying vec3 normal_;varying float up;
  void main(){
    if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)>shown)discard;
    vec3 c=mix(cloth,vec3(.93,.80,.70),smoothstep(1.40,1.43,up));
    c*=.42+.62*smoothstep(-.35,.75,dot(normalize(normal_),sun));
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
  }`

// A cloaked figure for the preview, 1.72 m tall.
function walker(sun){
  const profile=[[0,0],[.30,.01],[.27,.35],[.20,.86],[.235,1.16],[.20,1.34],[.085,1.42],[.075,1.45],[.115,1.52],[.125,1.60],[.09,1.69],[0,1.72]]
  const mesh=new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),
    fxMaterial({vertex,fragment,uniforms:{sun:{value:sun},cloth:{value:new T.Vector3(.36,.45,.66)},shown:{value:1}}}))
  mesh.name='Passer-by'
  return mesh
}

export function createReveal(group,plant,r,{gate,seen,sun}){
  const fixed=Math.max(0,Math.min(1,r.cutaway??0)),path=plant.extent[0]+1.6,behind=plant.wood?-1.15:-plant.extent[0]*.62
  const figure=r.walkBehind?walker(sun):null
  if(figure)group.add(figure)
  let body=null,eased=0,last=null
  // A body at [x, y, z] in the space of the plant, or null once it has left.
  group.userData.revealAt=at=>{body=at}
  return seconds=>{
    const step=last==null?0:Math.max(0,Math.min(.1,seconds-last))
    last=seconds
    if(body)seen.set(...body)
    eased=body?Math.min(1,eased+step/OPEN):Math.max(0,eased-step/CLOSE)
    let open=Math.max(fixed,eased*eased*(3-2*eased))
    if(figure){
      const t=((seconds%CYCLE)+CYCLE)%CYCLE/CYCLE,x=path*(2*t-1),hidden=plant.wood?plant.extent[0]*.92:plant.extent[0]*.8
      figure.position.set(x,Math.abs(Math.sin(t*Math.PI*18))*.035,behind)
      figure.rotation.z=Math.sin(t*Math.PI*18)*.025
      figure.material.uniforms.shown.value=smooth(t,0,.05)*(1-smooth(t,.95,1))
      open=Math.max(open,smooth(x,-hidden-.75,-hidden+.55)*(1-smooth(x,hidden-.35,hidden+1.05)))
      seen.set(x,1,behind)
      group.userData.pressAt({at:[x,.9,behind],way:[.25,0,0],radius:.95})
    }
    gate.value=open
  }
}
