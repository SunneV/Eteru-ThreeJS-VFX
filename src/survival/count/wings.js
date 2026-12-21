import * as T from 'three'
import {bindAngelWings} from '../../combat/angelWings.js'
import {smooth} from '../../combat/math.js'
import {fxMaterial} from '../../core/material.js'

const palette=[0x360309,0xff3610,0xff8721,0xffc246,0xff5836]
const beat={start:0,ready:.05,release:3,angel:{lift:.68,hover:1.55,launch:3,flight:.75,contact:3.75},end:4.7}
const up=new T.Vector3(0,1,0)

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
        float gain=1.-smoothstep(.2,.8,instanceColor.g);
        float h=uv.y;
        plume=vec2(uv.x*2.-1.,h);
        fuel=phase;
        vec4 tip=modelMatrix*instanceMatrix*vec4(.11,.82+.21*h,0.,1.);
        float pulse=.78+.22*sin(clock*11.+phase);
        float w=h*h*.18*sin(clock*6.-h*5.+phase);
        tip.y+=h*(.48+.99*heat)*gain*pulse;
        vec4 point=viewMatrix*tip;
        point.x+=w+plume.x*gain*(.1+.08*heat)*(1.-h*.65);
        gl_Position=projectionMatrix*point;
      }`,
    fragment:`
      varying vec2 plume;
      varying float fuel;
      uniform float clock,heat;
      void main(){
        float dis=abs(plume.x+.27*sin(plume.y*9.+fuel-clock*9.));
        float a=(1.-smoothstep(.13,1.,dis))*(1.-plume.y)*smoothstep(.0,.2,plume.y);
        gl_FragColor=vec4(mix(vec3(1.7,.46,.046),vec3(1.,.032,.002),plume.y),a*(.38+.81*heat));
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
  function sync(e,arrival,time,lod){
    group.visible=!!(e&&e.hp>0)
    if(!group.visible)return
    const a=arrival?.shot??5
    const roar=arrival?.roar??0
    const extend=smooth((a-1.42)/.92)
    const flare=extend*(1-smooth((a-2.85)/1.21))
    const heat=flare+.49*roar+(e.windup>0?.27:0)+.16*e.stage
    options.wingSpan=.64+.46*flare+.054*e.stage
    const phase=1.94+.36*Math.sin(3.2*time)
    const clock=a<2.42?.71*smooth((a-1.55)/.87):.71+smooth((a-2.42)/1.33)*(phase-.71)
    back.quaternion.setFromAxisAngle(up,e.angle)
    const height=1.9+(e.lift||0)+.06*Math.sin(time*4)
    for(const sign of [-1,1]){
      const p=sign<0?back.left:back.right
      p.set(.137*sign,height,-.32).applyQuaternion(back.quaternion)
      p.x+=e.x;p.z+=e.z
    }
    const pose=wings.update(clock,beat,back,'ultimate')
    const fan=flare*(1-smooth(pose.rise/.42))
    wings.roots[0].rotateZ(-.43*fan)
    wings.roots[1].rotateZ(.43*fan)
    burn(time,heat,lod>0||!!arrival)
  }
  return {group,sync}
}
