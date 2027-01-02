import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {sat} from '../combat/math.js'
import {createGroundMarkerSystem} from './groundMarkers.js'
import {guideAngle} from './targeting.js'
import {createGuides} from './guides.js'

// Live ground crescent indicator showing Eteru Slash's exact current angle, reach & thickness.
function createCrescentTelegraph(parent){
  const geo=new T.PlaneGeometry(2,2,1,1).rotateX(-Math.PI*0.5)
  const uniforms={
    uTime:{value:0},
    uArcRad:{value:Math.PI/3},
    uInnerRatio:{value:0.42},
    uCharge:{value:0.5},
    uFlash:{value:0},
    uColor:{value:new T.Color('#ff9e52')},
    uEdgeColor:{value:new T.Color('#ffe8a8')}
  }
  const mat=fxMaterial({
    uniforms,
    colorspace:true,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    side:T.DoubleSide,
    vertex:`
      varying vec2 vXZ;
      void main(){
        vXZ=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }
    `,
    fragment:`
      uniform float uTime,uArcRad,uInnerRatio,uCharge,uFlash;
      uniform vec3 uColor,uEdgeColor;
      varying vec2 vXZ;
      void main(){
        float r=length(vXZ);
        if(r>1.02||r<0.05)discard;
        float halfArc=clamp(uArcRad*0.5,0.12,3.14159);
        float isFull=step(3.11,halfArc);
        float ang=atan(vXZ.x,vXZ.y);
        float absAng=abs(ang);
        float sector=mix(1.0-smoothstep(halfArc-0.055,halfArc+0.015,absAng),1.0,isFull);
        if(sector<=0.001)discard;

        // Taper inner edge outward toward tips for a sleek crescent-moon shape.
        float uTip=mix(clamp(absAng/max(0.05,halfArc),0.0,1.0),0.0,isFull);
        float innerR=mix(uInnerRatio,0.92,uTip*uTip);
        float outerMask=1.0-smoothstep(0.95,1.0,r);
        float innerMask=smoothstep(innerR-0.035,innerR+0.025,r);
        float body=outerMask*innerMask*sector;

        // Luminous outer crescent rim, subtle inner arc, and 60° wedge side guidelines.
        float outerRim=smoothstep(0.91,0.965,r)*outerMask*sector;
        float innerRim=(1.0-smoothstep(0.0,0.032,abs(r-innerR)))*sector*(1.0-uTip*0.65);
        float sideLine=(1.0-isFull)*(1.0-smoothstep(0.0,0.042,abs(absAng-halfArc)))*smoothstep(0.18,0.28,r)*outerMask;

        // Subtle charge sweep filling outward as the next auto-Slash readies.
        float fillLine=smoothstep(0.0,0.05,r-innerR)*step(r,mix(innerR,0.96,uCharge))*sector;
        float pulse=0.88+0.12*sin(uTime*3.2);

        float alpha=(body*0.10+fillLine*0.07+outerRim*0.38+innerRim*0.18+sideLine*0.22)*pulse+body*uFlash*0.28;
        vec3 col=mix(uColor,uEdgeColor,clamp(outerRim*0.85+innerRim*0.5+uFlash*0.65,0.0,1.0));
        gl_FragColor=vec4(col*1.25,alpha);
      }
    `
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.position.y=0.025
  mesh.renderOrder=2
  mesh.frustumCulled=false
  parent.add(mesh)
  return {mesh,uniforms,dispose(){geo.dispose();mat.dispose();parent.remove(mesh)}}
}

export function createIndicators(parent){
  const marks=createGroundMarkerSystem(parent)
  const guides=createGuides(parent)
  const slash=createCrescentTelegraph(parent)
  const danger=[],friendly=[],heals=[]
  const enemySlots=Array.from({length:24},()=>({} as {x?:number,z?:number,shape?:string,angle?:number,radius?:number,progress?:number,arcRad?:number}))
  const healSlots=Array.from({length:16},()=>({} as {x?:number,z?:number}))

  function hazards(run,markers){
    danger.length=friendly.length=heals.length=0
    for(const h of run.hazards)(h.hostile?danger:friendly).push(h)
    let i=0
    for(const e of run.enemies){
      if(e.windup<=0||e.action==='tide'||e.zone||i>=enemySlots.length)continue
      const slot=enemySlots[i++]
      const atTarget=e.action==='dive'||e.action==='cage'||e.action==='rain'
      slot.x=atTarget?e.teleX:e.x
      slot.z=atTarget?e.teleZ:e.z
      slot.shape=atTarget||e.action==='sweep'?'circle':'cone'
      slot.angle=e.teleAngle
      slot.radius=e.teleRadius
      slot.progress=sat(1-e.windup/e.windupMax)
      slot.arcRad=e.action==='fan'?2.62:e.action==='hunt'?1.66:e.isElite?0.46:0.88
      danger.push(slot)
    }
    for(const pickup of run.pickups){
      if(!pickup.healPct||heals.length>=healSlots.length)continue
      const point=healSlots[heals.length]
      point.x=pickup.x;point.z=pickup.z
      heals.push(point)
    }
    marks.sync(run.elapsed,markers,danger,run.enemyOrbs,heals,run.healPulses,friendly)
  }

  function sync(run,markers,focus){
    const show=markers.player&&!run.cast
    const {x,z,elapsed,profiles}=run
    guides.sync(run,show,focus)
    const p=profiles.slash
    slash.mesh.visible=!!(p&&show)
    if(slash.mesh.visible){
      slash.mesh.position.set(x,0.025,z)
      slash.mesh.rotation.y=guideAngle(run,'slash')
      slash.mesh.scale.setScalar(p.range)
      const u=slash.uniforms
      u.uTime.value=elapsed
      u.uArcRad.value=p.arcRad
      u.uInnerRatio.value=p.innerRadius/p.range
      u.uCharge.value=sat(1-run.cooldowns.slash/p.cooldown)
      u.uFlash.value=run.swings.length?0.42:0
      u.uColor.value.set(p.traits.frost_edge?'#63dcff':p.traits.vortex_draw?'#ba81ff':'#ff9647')
      u.uEdgeColor.value.set('#ffe6ad')
    }
    hazards(run,markers)
  }
  function dispose(){
    for(const layer of [marks,guides,slash])layer.dispose()
  }
  return {sync,dispose}
}
