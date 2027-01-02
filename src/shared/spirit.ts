import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {gestureWindows} from './spiritTechniques.js'
import {spiritBrush} from './spirit/brush.js'
import {flightCode,scoreFlights} from './spirit/flights.js'
import {gestures} from './spirit/gestures.js'
import {fineInk,plainInk,sparks,wingedInk} from './spirit/shaders.js'

// Curse, Breath and authored motifs share this positional interface.
function extensionTools({stroke,line,ellipse,radial,polygon,burst,flash,random,jitter}){
  return {
    stroke:(curve,width=.2,tone,lag,segments,drift,glint)=>stroke(curve,width,tone,lag,{segments,drift,glint}),
    line,
    ellipse:(rx,ry,z,width=.088,tone,lag,x,y,tilt,phi)=>ellipse(rx,ry,z,width,tone,{lag,x,y,tilt,phi}),
    radial,polygon,burst,flash,random,jitter
  }
}

function paint(brush,windows,extras,flights){
  let api
  for(const beat of windows){
    brush.select(beat.start,beat.span,beat.rotation,flights.of(beat))
    const shape=beat.shape
    if(typeof shape==='string'&&Object.hasOwn(gestures,shape)){
      gestures[shape](brush.tools,shape)
      continue
    }
    api??=extensionTools(brush.tools)
    if(!extras||!extras(shape,{...api}))throw new Error('Unknown spirit gesture '+shape)
  }
  return api
}

function motifTools(brush,{stroke,ellipse,radial,burst,flash,random,jitter}){
  const {particle,spin}=brush.tools
  return {
    stroke,ellipse,radial,burst,flash,
    particle:(pos,vel,at,life,width,style,color=1)=>particle(pos,vel,at,life,width,{style,color}),
    spin,random,jitter,window:(start,span)=>brush.select(start,span,0)
  }
}

function draw(group,uniforms,batch,shaders,order){
  if(!batch.index.length)return
  const material=fxMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    chunks:['sat','hash21_c','fog','rot'],...shaders
  })
  const part=new T.Mesh(batch.finish(),material)
  part.name='Spirit · '+order
  part.frustumCulled=false;part.renderOrder=order;group.add(part)
}

// Tessellate a gesture once. The shaders grow each stroke from tip to tail,
// while the sparks inherit the tangent and time of the emitting sample.
export function spirit(group,r,extras,{windows,motif,domain=false,water=false,main=false}:{
  windows?:ReturnType<typeof gestureWindows>,domain?:boolean,water?:boolean,main?:boolean,
  motif?:(group:unknown,recipe:unknown,uniforms:object,tools:unknown)=>void
}={}){
  const cine=r.style==='cinematic',real=r.style==='natural',cel=r.style==='toon'
  const mood=domain?1:water?2:0
  const palette=r.colors.map(c=>new T.Color(c)),u=value=>({value})
  const mode=cel?3:cine?0:real?1:2
  const uniforms={lo:u(palette[0]),mid:u(palette[1]),hi:u(palette[2]),age:u(0),time:u(0),wind:u(new T.Vector2()),power:u(r.turbulence??1),mode:u(mode),theme:u(mood)}
  const budget=[1,.82,.59,.39][r.lod]??1
  const detail=Math.max(.34,budget*(cel?.91:1)*(r.quality==='ultra'?1.12:1))
  windows||=gestureWindows(r)
  // Wings hang on masses worked out beforehand.
  const flights=scoreFlights(r,windows),winged=flights.list.length>0
  const brush=spiritBrush(r,{detail,domain,water,main,winged})
  const api=paint(brush,windows,extras,flights)
  if(main&&motif){
    brush.unrotate()
    motif(group,r,uniforms,motifTools(brush,api??extensionTools(brush.tools)))
  }

  const fine=budget>.6
  if(winged)draw(group,{...uniforms,...flights.uniforms},brush.lines,wingedInk(fine,flightCode(flights.list,r.lod<2)),7)
  else draw(group,uniforms,brush.lines,fine?fineInk:plainInk,7)
  draw(group,uniforms,brush.sparks,sparks,9)
  return (time,wx,wz)=>{
    uniforms.time.value=time
    uniforms.age.value=time/r.duration
    uniforms.wind.value.set(wx,wz)
  }
}
