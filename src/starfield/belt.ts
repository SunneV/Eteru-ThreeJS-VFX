import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {mulberry32} from '../core/rng.js'

// The belt is outside both the navigation radius and the vertical flight
// lanes. Its parallax is geometric. No collision proxies or HUD contacts.
const count=208
const vertex=`
attribute vec4 center,shape;
uniform float time;
varying vec3 world,rock,vNormal;
varying float shade;
void main(){
  vec3 unit=normalize(position);
  float phase=shape.w;
  vec3 axis=normalize(shape.xyz);
  vec3 n=sin(vec3(phase)+unit.yzx*5.2+unit.zxy*2.7);
  float ridge=dot(n,vec3(.11,.14,.12));
  float chip=max(0.,dot(unit,axis)-.42);
  vec3 scale=.55+.65*abs(axis);
  rock=(unit*(.94+ridge)-axis*chip*.56)*scale;
  vec3 p=rock*center.w;
  float angle=phase+time*(.005+.012*axis.y);
  float c=cos(angle),s=sin(angle);
  vec3 turned=p*c+s*cross(axis,p)+(1.-c)*axis*dot(axis,p);
  world=center.xyz+turned;
  vNormal=normalize(turned/scale);
  shade=.74+.25*cos(phase*46.1);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const fragment=`
uniform sampler2D grain;
uniform vec3 rimLight;
varying vec3 world,rock,vNormal;
varying float shade;
void main(){
  vec3 face=normalize(cross(dFdx(world),dFdy(world)));
  vec3 eye=normalize(cameraPosition-world);
  vec2 uv=rock.xy*.17+rock.z*vec2(.09,.04);
  vec3 strata=texture2D(grain,uv*.23).rgb;
  vec3 grit=texture2D(grain,uv*1.14+.006*strata.rg).rgb;
  vec3 n=normalize(mix(face,normalize(vNormal),.36)+.33*(strata-.5)+.19*(grit-.5));
  float line=dot(n,normalize(vec3(.58,.8,.42)));
  float key=clamp(.19+line,0.,1.);
  float fresnel=1.-clamp(dot(n,eye),0.,1.);
  float edge=fresnel*fresnel;
  float rough=.53+.34*strata.b+.42*grit.b;
  float sky=max(0.,n.y*.63+.41);
  vec3 fill=vec3(.046,.068,.103)*(.42+.75*sky);
  vec3 stone=vec3(.21,.21,.23)*rough*shade*key*key;
  vec3 glint=rimLight*(.34*key+.036)*edge*(.5+.82*grit.r);
  float haze=smoothstep(114.,310.,distance(world,cameraPosition));
  vec3 color=mix(fill+stone+glint,vec3(.076,.097,.14),.66*haze);
  gl_FragColor=vec4(color,1.);
}`

// Keep the large silhouettes in the first few slots. Lower detail levels
// reduce the small stones, preserving the layout of the encounter.
function layout(centers,shapes,seed,system){
  const next=mulberry32((seed|0)^Math.imul(system+1,231741))
  const span=system===2||system===6?1.26:system===0?.97:.76
  const side=system===1||system===4?1:-1
  const groups=[]
  for(let i=0;i<18;i++){
    const angle=i===0?.43*side:i===1?-.52*side:next()*Math.PI*2
    const radius=136+next()*78
    const height=-(.22+.112*Math.cos(angle*3+system*.9)+.09*next())*radius
    groups.push({angle,radius,height,scale:span*(i===0?1.18:.57+next()*.51)})
  }
  for(let i=0;i<count;i++){
    const group=groups[i%groups.length],small=i>=groups.length
    const a=group.angle+(next()-.5)*(small?.49:.04)
    const radius=group.radius+(next()-.5)*53
    const y=Math.min(-23,group.height+(next()-.5)*(small?31:9))
    const size=(small?.31+next()**3*2.03:3.1+next()*4.55)*group.scale
    centers.setXYZW(i,radius*Math.cos(a),y,radius*Math.sin(a),size)
    shapes.setXYZW(i,next()-.5,next()-.5,next()-.5,6.283*next())
  }
  centers.needsUpdate=shapes.needsUpdate=true
}

export function asteroidBelt(scene,quality,grain){
  const geometry=new T.InstancedBufferGeometry()
  const shell=new T.IcosahedronGeometry(1,1)
  geometry.setAttribute('position',shell.attributes.position)
  const centers=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  const shapes=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  geometry.setAttribute('center',centers)
  geometry.setAttribute('shape',shapes)
  const clock={value:0},rim=new T.Color()
  const material=fxMaterial({vertex,fragment,colorspace:false,
    uniforms:{time:clock,rimLight:{value:rim},grain:{value:grain}}})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=mesh.visible=false
  mesh.name='Outer orbital debris'
  scene.add(mesh)
  let seed,index
  return (battle,light)=>{
    mesh.visible=!!battle&&quality?.level!=='low'
    if(!mesh.visible)return
    if(seed!==battle.seed||index!==battle.index){
      layout(centers,shapes,battle.seed,battle.index)
      rim.copy(light).convertLinearToSRGB()
      seed=battle.seed
      index=battle.index
    }
    geometry.instanceCount=Math.floor(count*(quality?.density??1))
    clock.value=battle.time
  }
}
