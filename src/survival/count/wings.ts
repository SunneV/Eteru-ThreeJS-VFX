import type {RenderNode} from '../../core/renderNode.js'
import * as T from 'three'
import {bindAngelWings} from '../../combat/angelWings.js'
import {smooth} from '../../combat/math.js'
import {fxMaterial} from '../../core/material.js'

const palette=[0x360309,0xff3610,0xff8721,0xffc246,0xff5836]
const beat={start:0,ready:.05,release:3,angel:{lift:.68,hover:1.55,launch:3,flight:.75,contact:3.75},end:4.7}

// The jets share the actual transforms of the outer vanes. Only the fire
// rises in world space, even at the bottom of a downward wing stroke.
function jets(wings){
  const u={clock:{value:0},heat:{value:0}}
  const geometry=new T.PlaneGeometry(1,1,2,6)
  const material=fxMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertex:`
      uniform float clock,heat;
      varying vec2 plume;
      varying float fuel;
      void main(){
        float phase=instanceColor.b*23.4;
        float gain=(1.-smoothstep(.14,.78,instanceColor.g))*(.36+.64*instanceColor.r);
        float h=uv.y;
        plume=vec2(uv.x*2.-1.,h);
        fuel=phase;
        vec4 tip=modelMatrix*instanceMatrix*vec4(.11,.82+.21*h,0.,1.);
        float pulse=.84+.15*sin(clock*11.+phase)+.12*sin(clock*6.-phase);
        float w=h*h*(.13*sin(clock*6.-h*5.+phase)+.074*sin(clock*13.-h*9.+phase));
        tip.y+=h*(.61+.82*heat)*gain*pulse;
        tip.xz+=h*h*.098*vec2(sin(phase-clock*4.),cos(phase-clock*5.));
        vec4 point=viewMatrix*tip;
        point.x+=w+plume.x*gain*(.17+.08*heat)*(1.-h*.7);
        gl_Position=projectionMatrix*point;
      }`,
    fragment:`
      varying vec2 plume;
      varying float fuel;
      uniform float clock,heat;
      void main(){
        float h=plume.y;
        float d=abs(plume.x+.25*sin(h*9.+fuel-clock*9.)+.11*sin(h*17.+fuel-clock*14.));
        float a=(1.-smoothstep(.04,.94,d))*(1.-h)*smoothstep(.0,.13,h);
        float hot=(1.-smoothstep(.01,.38,d))*(1.-smoothstep(.07,.82,h));
        vec3 fire=mix(vec3(1.,.026,.004),vec3(2.4,.61,.038),hot);
        gl_FragColor=vec4(fire,a*(.55+.8*heat));
      }`
  })
  material.forceSinglePass=true
  const fire=wings.roots.map(root=>{
    const mesh=root.children[0]
    mesh.material.defines={...mesh.material.defines,BURNING_VANES:1}
    const flame=new T.InstancedMesh(geometry,material,mesh.count)
    flame.name='Crimson flight fire'
    flame.instanceMatrix=mesh.instanceMatrix
    flame.instanceColor=mesh.instanceColor
    flame.frustumCulled=false
    flame.renderOrder=6
    mesh.add(flame)
    return flame
  })
  return (time,heat,lit)=>{
    u.clock.value=time
    u.heat.value=heat
    for(const f of fire)f.visible=lit
  }
}

export function createCountWings(parent){
  const group=new T.Group()
  group.name='Crimson pinions'
  group.visible=false
  parent.add(group)
  const options={wingSpan:1,wingPitch:19}
  const wings=bindAngelWings(group,palette.map(c=>new T.Color(c)),true,options)
  const burn=jets(wings)
  const back={left:new T.Vector3(),right:new T.Vector3(),quaternion:new T.Quaternion()}
  let owner,torso
  function sync(e,arrival,time,lod,actor){
    group.visible=!!(e&&e.hp>0&&actor)
    if(!group.visible)return
    if(owner!==actor){
      owner=actor
      torso=actor.getObjectByName('dummy_torso_pivot')
    }
    const a=arrival?.shot??5,gesture=actor.userData.countGesture
    const extend=smooth((a-1.42)/.92)
    const flare=extend*(1-smooth((a-2.85)/1.21))
    const heat=flare+.57*gesture.energy+.16*e.stage
    const [rise,sweep,reach]=gesture.wing
    const idle=Math.sin(3.2*time)
    options.wingSpan=.64+.34*flare+.054*e.stage+reach
    options.wingPitch=18+7*idle-9*gesture.cut
    const phase=1.64+.086*idle
    const clock=a<2.39?.71*smooth((a-1.49)/.9):.71+smooth((a-2.39)/1.36)*(phase-.71)
    // Anchor the flight skeleton to the moving shoulder line. Rotations
    // are local to the torso so a downstroke follows the same body twist.
    torso.getWorldQuaternion(back.quaternion)
    back.left.set(.098,.78,-.13).applyMatrix4(torso.matrixWorld)
    back.right.set(-.098,.78,-.13).applyMatrix4(torso.matrixWorld)
    const pose=wings.update(clock,beat,back,'ultimate')
    const fan=flare*(1-smooth(pose.rise/.42))
    const lift=rise-.48*fan+.048*idle+.17*Math.sin(Math.PI*pose.rise)
    for(let i=0;i<2;i++){
      const side=i?-1:1,root=wings.roots[i]
      root.rotateY(side*sweep)
      root.rotateZ(side*lift)
    }
    // Time on the fire must keep advancing even when the pose holds.
    ;(wings.roots[0].children[0] as RenderNode).material.uniforms.uT.value=time
    burn(time,heat,lod>0||!!arrival)
  }
  return {group,sync}
}
