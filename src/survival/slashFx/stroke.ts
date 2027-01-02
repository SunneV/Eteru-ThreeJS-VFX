import * as T from 'three'
import {smooth} from '../../combat/math.js'
import {strip} from '../../combat/surfaces.js'
import {bladeRise,edgeHeight,swingBearing} from '../swings.js'
import {shavings} from './shavings.js'

const resolution=56
const taper=Float32Array.from({length:resolution+1},(_,i)=>Math.sin(Math.PI*i/resolution)**.56)

// The outside contour coincides with the hit arc. The inner edge tilts
// back towards the grip, so the blade still has depth seen from above.
export function stroke(parent,blade,emit){
  const root=new T.Group()
  root.visible=false
  parent.add(root)
  const {colors}=blade
  const body=strip(root,colors,0,resolution)
  const bevel=strip(root,colors,2,resolution)
  const wisp=strip(root,colors,5,resolution/2)
  body.mesh.name='Cutting edge'
  bevel.mesh.name='Blade bevel'
  wisp.mesh.name='Trailing filament'
  const trace=Array.from(taper,()=>({base:new T.Vector3(),tip:new T.Vector3()}))
  const scatter=shavings(emit,blade,trace)
  const normal=new T.Vector3()
  let width,phase,level,offset
  function fill(u,a,b,i){
    const sample=trace[i]
    b.copy(sample.tip)
    a.lerpVectors(b,sample.base,width*taper[i])
  }
  function lip(u,a,b,i){
    const sample=trace[i]
    const rim=taper[i]*offset
    b.copy(sample.tip).addScaledVector(normal,rim*.37)
    a.copy(sample.tip).addScaledVector(normal,-rim*.63)
  }
  function filament(u,a,b,i){
    const {base,tip}=trace[i*2]
    const v=taper[i*2]
    const slip=.13+.12*Math.sin(5.2*u-phase*7)
    b.lerpVectors(tip,base,slip*v).addScaledVector(normal,offset*v*(1.3+.6*level))
    a.lerpVectors(b,base,(.072+level*.045)*v)
  }

  function sample(swing,progress,fade,lod,mirror=false){
    root.visible=true
    const {pattern,profile,angle,age}=swing
    const {range,innerRadius,evolved}=profile
    const vertical=mirror&&pattern.overhead
    const fan=!mirror&&pattern.overhead
    phase=age/profile.swingDuration
    level=blade.level
    const sign=mirror?-1:1
    const turn=sign*pattern.sign
    const drop=smooth((phase-.67)/.33)
    const start=Math.min(progress,drop*.8)
    const tilt=pattern.tilt
    const rise=bladeRise(swing)
    const pulse=.82+.18*smooth(progress/.26)
    width=blade.width*pulse*(1-.63*drop)
    offset=(.095+.062*profile.sizeMult+.03*level)*pulse*(vertical?2.45:1)
    body.mesh.material.uniforms.flavor.value=blade.style
    normal.set(0,1,0)
    if(vertical)normal.set(Math.cos(angle),0,-Math.sin(angle))
    else if(!fan)normal.set(-Math.cos(angle)*turn*Math.sin(tilt),Math.cos(tilt),Math.sin(angle)*turn*Math.sin(tilt))
    for(let i=0;i<=resolution;i++){
      const {tip,base}=trace[i]
      const f=start+(progress-start)*i/resolution
      const dir=vertical?angle:angle+sign*(swingBearing(swing,f)-angle)
      const x=Math.sin(dir),z=Math.cos(dir)
      let r=range,y
      if(vertical){
        const theta=Math.PI*.5*f
        r*=.13+.87*Math.sin(theta)
        y=.065+Math.cos(theta)*Math.min(range+1.12,5.75)
      }else y=edgeHeight(swing,rise,f,progress)
      tip.set(x*r,y,z*r)
      const pivot=vertical?.24:innerRadius/range
      base.set(tip.x*pivot,1.08+(y-1.08)*pivot,tip.z*pivot)
    }
    const gain=fade*blade.energy*(fan?.6:1)*(pattern.cross?.84:1)*(1-level*.19)
    const t=phase*.6+age*.5
    body.draw(t,gain,fill)
    bevel.draw(t,lod>0?gain*.76:0,lip)
    wisp.draw(t+.37,lod>1||lod>0&&evolved?gain*(evolved?.85:.53):0,filament)
    scatter(swing,start,progress,drop,turn,fade,lod,vertical,fan)
  }
  return {root,sample,head:trace[resolution].tip}
}
