import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {systems} from './catalog.js'
import {sectorAngle} from './tactics.js'

export const planeLevel=ship=>Math.min(0,ship.y)-Math.min(ship.rise*.65,ship.radius*.4)
export const ringRadius=ship=>ship.radius*1.12+.19
export const sectorSpan=sectorAngle-.073
const slots=6*(1+Math.max(...systems.map(system=>system.foes.length)))

// Use the nearest point on a strip. A circle of tolerance around every
// vertex leaves gaps at high zoom and steals course clicks at low zoom.
export function pickSector(segments,x,y,tolerance){
  let best=tolerance*tolerance,sector=-1
  for(let i=0;i<segments.length;i++){
    const line=segments[i]
    for(let n=1;n<line.length;n++){
      const a=line[n-1],b=line[n]
      if(!a.visible||!b.visible)continue
      const dx=b.x-a.x,dy=b.y-a.y,px=x-a.x,py=y-a.y
      const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)))
      const d=(px-t*dx)**2+(py-t*dy)**2
      if(d<best){best=d;sector=i}
    }
  }
  return sector
}

// Extrude the narrow strips in screen pixels after projecting the actual
// ecliptic. Hulls can occlude the rings even as the lens changes angle.
const vertex=`
  attribute vec4 ring;
  attribute vec4 status;
  uniform vec2 screenSize;
  uniform float arc;
  varying vec2 uv0;
  varying vec4 style;
  void main(){
    float theta=status.x+position.x*arc;
    vec2 axis=vec2(cos(theta),sin(theta));
    vec4 clip=projectionMatrix*viewMatrix*vec4(ring.xyz+ring.w*vec3(axis.x,0.,axis.y),1.);
    vec4 tangent=projectionMatrix*viewMatrix*vec4(-axis.y,0.,axis.x,0.);
    vec2 along=(tangent.xy*clip.w-clip.xy*tangent.w)*screenSize;
    vec2 normal=vec2(-along.y,along.x)/max(.0001,length(along));
    float size=1.76+.45*status.w+status.z*1.03;
    clip.xy+=normal*position.y*(size+1.)*clip.w/screenSize;
    gl_Position=clip;
    uv0=vec2(position.x+.5,position.y*(size+1.));
    style=vec4(status.yzw,size);
  }`
const fragment=`
  varying vec2 uv0;
  varying vec4 style;
  uniform float opacity;
  void main(){
    float level=style.x,flash=style.y,ally=step(-.5,style.z);
    float filled=1.-smoothstep(level-.006,level+.006,uv0.x);
    vec3 col=mix(vec3(1.,.55,.34),vec3(.44,.9,1.),ally);
    if(level>1.01)col=vec3(1.,.81,.47);
    if(level<=0.)col=vec3(1.,.29,.21);
    col=mix(col,vec3(1.,.95,.87),flash*.84);
    float intensity=.15+.41*filled+.35*flash+.33*max(0.,style.z);
    float line=1.-smoothstep(max(0.,style.w-.78),style.w+1.,abs(uv0.y));
    gl_FragColor=vec4(col,line*opacity*intensity);
  }`

export function sectorRings(scene){
  const strip=new T.PlaneGeometry(1,2,34,1)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(strip.index)
  geometry.setAttribute('position',strip.attributes.position)
  function stream(key){
    const data=new T.InstancedBufferAttribute(new Float32Array(slots*4),4)
    data.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(key,data)
    return data
  }
  const rings=stream('ring'),status=stream('status')
  const screenSize={value:new T.Vector2()},opacity={value:1}
  const material=fxMaterial({vertex,fragment,uniforms:{screenSize,opacity,arc:{value:sectorSpan}},
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,colorspace:false})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.name='Shield sectors'
  mesh.renderOrder=-470
  mesh.visible=false
  scene.add(mesh)
  return function display(battle,active,width,height,hover){
    mesh.visible=active>0
    if(!mesh.visible)return
    opacity.value=active
    let index=0
    screenSize.value.set(width,height)
    for(const unit of battle.units){
      if(unit.hp<=0)continue
      const floor=planeLevel(unit),radius=ringRadius(unit)
      for(let i=0;i<6;i++){
        const fraction=unit.shields?unit.sectors[i]/unit.spec.shield:0
        rings.setXYZW(index,unit.x,floor,unit.z,radius)
        status.setXYZW(index,unit.heading+i*sectorAngle,fraction,unit.flash[i],unit.id?-1:i===hover?1:0)
        index++
      }
    }
    geometry.instanceCount=index
    rings.needsUpdate=status.needsUpdate=true
  }
}
