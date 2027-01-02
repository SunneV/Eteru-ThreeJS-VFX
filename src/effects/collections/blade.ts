import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {buildGeometry} from '../../core/geometry/index.js'
import * as T from 'three'
import {contactVolume,voxelNoise} from './spatial.js'
import {playBlade} from './bladeScore.js'
import {bladeImpacts,bladeParticles} from './bladeImpacts.js'
import {bladeSpace,bladeLines,bladeCuts} from './bladeStrokes.js'
import {bladeEdge,bladeShards,bladeParticles as particleShader} from './bladeShaders.js'
import {uniform,mountProfile} from './profileBatch.js'

function bladePasses(group,uniforms,{lines,chips,sprites,lodFactor}){
  function draw(name,order,attributes,indices,shader){
    if(!indices.length)return
    const geometry=buildGeometry(attributes,indices)
    const material=fxMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      chunks:['sat','hash21_f','rot'],vertex:shader.vertex,fragment:shader.fragment})
    mountProfile(group,geometry,material,name,order)
  }
  draw('Ostrze i smugi',7,{
    position:[lines.p,3],tangent3:[lines.dir,3],uv:[lines.uv,2],span:[lines.span,4],info:[lines.info,4]
  },lines.i,bladeEdge(lodFactor))
  draw('Shards',8,{
    position:[chips.p,3],launch:[chips.v,3],timing:[chips.s,4],corner:[chips.b,3]
  },chips.i,bladeShards)
  draw('Recoil, debris and pressure wave',6,{
    position:[sprites.p,3],velocity:[sprites.vel,3],uv:[sprites.uv,2],span:[sprites.span,4],info:[sprites.info,4]
  },sprites.i,particleShader)
}

// The score consumes a single random stream. The contact volume reads the
// next 256 x 256 draws only after all strokes and impacts have been built.
function buildBlade(group,r,uniforms,{family,accent,mode,arcFlash,spirit,turb}){
  const real=mode===0,film=mode===1,paint=mode===2,ink=mode===3
  const rnd=lcg(r.seed??r.id??0)
  const random=(a,b)=>a+(b-a)*rnd()
  const density=(r.density??1)*(r.quality==='eco'?.49:r.quality==='ultra'?1.35:1)
  const lodFactor=[1,.82,.59,.405][r.lod]??1
  const context={...bladeSpace(r,accent,real),rnd,random,density,lodFactor,accent,arcFlash,spirit,turb,real,film,paint,ink}
  const particles=bladeParticles(context)
  const {trace,lines}=bladeLines(context)
  const {hit,charge,contacts}=bladeImpacts(context,particles,trace)
  const cuts=bladeCuts(context,particles,trace)
  playBlade(family,{hit,charge,trace,...cuts})
  bladePasses(group,uniforms,{lines,chips:particles.chips,sprites:particles.sprites,lodFactor})
  return contactVolume(group,r,contacts,voxelNoise(rnd))
}

// Motion score and palette are independent. Variant n selects one of 32
// physical paths, one accent choreography, its timing and its material.
export function blade(group,r){
  const variant=r.variant??((r.id||1981)-1981),family=Math.floor(variant/10),accent=variant%10
  const arcFlash=family>=16,spirit=family>=25,black=spirit&&accent===9
  const mode=['natural','cinematic','stylized','toon'].indexOf(r.style)
  const duration=r.duration||2,turb=r.turbulence??1
  const color=r.colors.map(c=>new T.Color(c))
  const uniforms={
    shade:uniform(color[0]),hue:uniform(color[1]),hot:uniform(color[2]),clock:uniform(0),tempo:uniform(duration),
    breeze:uniform(new T.Vector2()),blast:uniform(turb),mode:uniform(Math.max(0,mode)),
    arcFlash:uniform(arcFlash?1:0),eclipse:uniform(black?1:0),variant:uniform(accent)
  }
  const impact=buildBlade(group,r,uniforms,{family,accent,mode,arcFlash,spirit,turb})
  return (time,wx=0,wz=0)=>{
    const phase=time/duration
    impact?.(phase,wx,wz)
    group.visible=time>=0&&time<duration
    uniforms.clock.value=Math.max(0,Math.min(phase,1))
    uniforms.breeze.value.set(wx,wz)
  }
}
