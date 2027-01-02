import * as T from 'three'
import {mulberry32} from '../core/rng.js'
import {fxMaterial} from '../core/material.js'
import {jumpBeat,jumpDuration} from './transit.js'
import {noiseVolume} from '../core/volume.js'
import {vertex,fragment} from './jumpShaders.js'
import {disposeTree} from '../core/dispose.js'

const colors=[
  ['#51ccfc','#886ac8'],['#7ee2f4','#ff876a'],['#9ba7ff','#42d5dc'],['#ffb275','#cf638c'],
  ['#2edec1','#5092df'],['#77b8ff','#ec9a73'],['#fdb073','#569bef'],['#a499ff','#53e9eb']
]

const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)

// Integral of smoothstep. Changing speed never jumps a streak to a new depth.
function distance(t,start,end){
  const u=T.MathUtils.clamp((t-start)/(end-start),0,1)
  return (end-start)*u*u*u*(1-.5*u)+Math.max(t-end,0)
}

const laneCount=560,segments=3
function corridor(){
  // Put the wall first so the additive ribbons can ride on the same draw.
  const coords=[-1,-1,0,1,-1,0,1,1,0,-1,1,0],lanes=Array(16).fill(0)
  const indices=[0,1,2,0,2,3],random=mulberry32(7519)
  for(let i=0;i<laneCount;i++){
    const angle=random()*2*Math.PI,lag=random(),tint=random()
    const near=i%5===0
    const speed=near?1.8+random()*.8:.67+random()*.91
    const width=near?.011+random()*.021:.0035+random()*.0066
    for(let n=0;n<=segments;n++){
      const v=coords.length/3
      coords.push(angle,n/segments,-1,angle,n/segments,1)
      lanes.push(lag,speed,tint,width,lag,speed,tint,width)
      if(n)indices.push(v-2,v,v+1,v-2,v+1,v-1)
    }
  }
  const geo=new T.BufferGeometry().setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('lane',new T.Float32BufferAttribute(lanes,4))
  return geo
}

export function jump(scene,quality?){
  const time={value:0},origin={value:new T.Vector3()},bow={value:new T.Vector3()}
  const gas={value:new T.Color()},edge={value:new T.Color()}
  const clearance={value:0},stream={value:0}
  const drive={value:new T.Vector4()},gate={value:new T.Vector4()}
  const ether={value:noiseVolume({T,jumpRng:mulberry32})}
  ether.value.generateMipmaps=true
  ether.value.minFilter=T.LinearMipmapLinearFilter
  // Eco pans across one slice of the same volume. Changing quality costs
  // no new program, CPU noise generation or second full-screen pass.
  const {data,width,height}=ether.value.image
  const sheet=new T.DataTexture(data.subarray(0,width*height*4),width,height)
  sheet.minFilter=sheet.magFilter=T.LinearFilter
  sheet.wrapS=sheet.wrapT=T.RepeatWrapping
  sheet.needsUpdate=true
  const eco={value:false}
  const uniforms={time,origin,bow,gas,edge,clearance,stream,drive,gate,ether,eco,sheet:{value:sheet}}
  const material=fxMaterial({vertex,fragment,uniforms,
    colorspace:false,transparent:true,premultipliedAlpha:true,depthWrite:false})
  const front=new T.Mesh(corridor(),material)
  front.name='Slipstream'
  front.renderOrder=-501
  front.frustumCulled=false
  front.visible=false
  scene.add(front)
  let system=-1,disposed=false
  const {focus,impact,crossing,open,reveal,fade}=jumpBeat
  function update(left,player?,index=0,charge=0){
    if(disposed)return
    const t=time.value=T.MathUtils.clamp(1-left/jumpDuration,0,1)
    stream.value=t+charge/jumpDuration
    front.visible=left>0&&t<fade
    if(!front.visible)return
    const heading=player?.heading??0
    clearance.value=Math.max(3,1.65*(player?.radius??0))
    if(player?.axis)bow.value.copy(player.axis).normalize()
    else bow.value.set(Math.cos(heading),0,Math.sin(heading))
    origin.value.set(player?.x??0,player?.y??0,player?.z??0)
    const compression=smooth(0,focus,t)*(1-smooth(focus,impact,t))
    const impulse=smooth(focus,impact,t)*(1-smooth(impact,crossing+.03,t))
    const flow=smooth(.03,impact+.038,t)*(1-smooth(open+.13,fade,t))
    const travel=.17*stream.value+1.57*(distance(t,.09,crossing)-distance(t,open+.09,fade))
    drive.value.set(compression,impulse,flow,travel)
    // Keep the entire background covered while the destination is swapped.
    gate.value.set(smooth(.073,impact+.44*(crossing-impact),t),smooth(open,reveal,t),
      1-smooth(reveal-.135,reveal,t),1-smooth(open+.16,fade,t))
    const density=quality?.density??1
    eco.value=density<.5
    const lanes=Math.round(laneCount*(.3+.7*density))
    // Let the last streaks coast without shading a transparent screen.
    const first=t>=reveal?6:0
    front.geometry.setDrawRange(first,6+lanes*segments*6-first)
    if(index===system)return
    system=index
    const palette=colors[index%colors.length]
    gas.value.set(palette[0]).convertLinearToSRGB()
    edge.value.set(palette[1]).convertLinearToSRGB()
  }
  // Only the pilot belongs in front of the tunnel. Keep nearby rocks on
  // the far side of the wall while the destination becomes visible.
  function backdrop(camera){
    if(!front.visible||time.value>=reveal)return 0
    return (camera.position.distanceTo(origin.value)+clearance.value+.1)/.96*
      (1-smooth(reveal-.025,reveal,time.value))
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(front)
  }
  return {update,backdrop,dispose}
}
