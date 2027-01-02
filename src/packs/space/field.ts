import * as T from 'three'
import {fieldBounds} from './combatBounds.js'
import {fieldDuration,spaceWeapons,weaponProfile,weaponWeight} from './catalog.js'
import {slotValues} from './targets.js'
import {cell,dimensions,lights,strips} from './light.js'
import {fieldExtent,isShot} from './timing.js'
import {shock} from './shock.js'
import {fieldSpace,hull} from './shell.js'
import {bowShield} from './patterns.js'
import {wakesOf} from './wake.js'
import {firstVeil,veil} from './veils/index.js'

// A charged trace moves along the armour and accelerates into the impact
// point during recovery. Follow its tangent for the entire length of the tail.
const trailVertex=fieldSpace+`
  attribute vec4 lane;
  uniform float lanes,variant,drift;
  varying vec4 stroke;
  vec3 traceAt(float q,float major){
    float angle=lane.z*TAU+.8*sin(seed)+q*TAU;
    float orbit=limit<2.?1.:2.8;
    float w=(.27+.6*lane.y)*orbit;
    float travel=.36*sin(3.*q*TAU+lane.y*11.);
    float spiral=.26;
    if(variant==5.||variant==10.){w=.58*orbit;travel=.74*sin(q*TAU);spiral=.82;}
    if(variant==2.||variant==7.){w=.44*orbit;travel=.63*sin(q*TAU);spiral=.66;}
    float gather=feeding*smoothstep(.22,1.3,age)*(1.-smoothstep(1.33,1.95,age));
    float arc=w*(1.+travel*spiral*drift)*(1.-.99*gather);
    angle+=2.68*gather+.74*lane.y+.31*(drift-1.)*sin(q*TAU*3.+seed);
    vec3 n=site*cos(arc)+(tangent*cos(angle)+bitangent*sin(angle))*sin(arc);
    float lift=1.008+major*.019+.03*lane.w+.024*sin(q*18.849556+lane.y*7.);
    float throwTime=ruptured*max(0.,age-stand-.19*arc-.08*lane.w);
    return n*(lift+throwTime*(.73+lane.w));
  }
  void main(){
    float u=position.x,edge=position.y;
    float major=1.-step(lanes,lane.x);
    float speed=(1.+floor(lane.y*2.99))*sign(lane.z-.5);
    float q=speed*cycle/TAU+lane.w+(u-1.)*mix(.017+.015*lane.z,.12,major);
    vec3 dir=traceAt(q,major),prev=traceAt(q-.002,major);
    vec4 eye=modelViewMatrix*vec4(centre+dir*radii,1.);
    vec2 d=(modelViewMatrix*vec4((dir-prev)*radii,0.)).xy;
    float radius=length(radii)*.58*length(modelViewMatrix[1].xyz);
    float width=radius*(.0028+.005*lane.w+.008*major)*(.13+.87*sin(2.7*u));
    eye.xy+=normalize(vec2(-d.y,d.x)+vec2(.0001))*edge*width;
    gl_Position=projectionMatrix*eye;
    float k=length(normalize(dir)-site);
    float visible=(1.-smoothstep(limit-.06,limit,k))*(1.-smoothstep(.1,.92,ruptured*(age-stand)));
    visible*=1.-smoothstep(extent*2.28,extent*2.28+.1,k);
    visible*=awake(wakeAt(normalize(dir),0.).x);
    float pulse=.55+.45*cos(lane.w*21.+cycle*4.);
    stroke=vec4(u,edge,visible*pulse,lane.y);
  }
`
const trailPixel=`
  varying vec4 stroke;
  void main(){
    float u=stroke.x;
    float f=(1.-smoothstep(.92,1.,u))*smoothstep(.0,.93,u);
    float taper=ridge(stroke.y,3.8)+.22*ridge(abs(stroke.y)-.54,16.);
    float value=f*taper*stroke.z;
    gl_FragColor=vec4(mix(hue,pearl,u*stroke.w),value*strength*1.6);
  }
`

const {smoothstep}=T.MathUtils
export function makeField(group,opts,recipe){
  const {center,radii,point,normal,mode='absorb',force=1,shockRadius=1,spall=1,period=fieldDuration}=opts
  const fx=lights(group,opts,recipe),{uniforms,seed}=fx
  const site=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3()
  const breaking=mode==='break',deploy=mode==='raise'
  const {targets}=opts
  const count=targets?.count??1,delay=targets?.delay??0
  const attack=spaceWeapons.find(entry=>entry.id===(opts.weaponId??targets?.weaponId))
  const explosive=attack&&['swarm','rocket'].includes(weaponProfile(attack.variant))
  const major=dimensions(opts,10,4)+(seed%3)
  Object.assign(uniforms,{
    centre:cell(center),radii:cell(radii),site:cell(site),tangent:cell(x),bitangent:cell(y),
    cycle:cell(0),feeding:cell(mode==='absorb'?1:0),ruptured:cell(breaking?1:0),
    extent:cell(1),lanes:cell(major),variant:cell(recipe.variant),
    explosive:cell(explosive?1:0),strikeSites:cell(slotValues(targets?.points,point)),fieldShots:cell(count),fieldDelay:cell(delay),
    drift:cell(opts.turbulence??1),amplitude:cell(force),reach:cell(shockRadius),shed:cell(spall)
  })
  const wakes=wakesOf(uniforms,{...opts,mode,force},recipe.variant)
  const own=Array.from({length:count},(_,i)=>({point:targets?.points[i]??point,age:-1,weight:attack?weaponWeight(attack.variant):1}))
  const own6=recipe.variant>=firstVeil,sleepers=own6?veil(fx,recipe.variant):[]
  const horizon=own6?null:hull(fx,recipe.variant)
  const amount=major+dimensions(opts,bowShield(recipe.variant)?110:190,34)
  if(!own6)sleepers.push(fx.add('Surface currents',strips(amount,opts.lod>=2?8:16,seed+7),trailVertex,trailPixel,9))
  if(opts.combat)fieldBounds(fx,horizon)
  const formedHit=deploy&&!!opts.impact
  const burst=isShot(mode)||formedHit?shock(fx,{targets,count,delay,size:(count>1?.73:1)*(breaking?1.24:formedHit?1.36:.94)*shockRadius*Math.sqrt(force),profile:mode}):null
  function update(elapsed,hit,lastHit=hit-(count-1)*delay,gain=1,contacts=own){
    site.subVectors(point,center).divide(radii).normalize()
    x.set(0,1,0)
    if(Math.abs(site.y)>.94)x.set(1,0,0)
    x.cross(site).normalize()
    y.crossVectors(site,x)
    const t=mode==='still'?0:elapsed,age=burst?hit:-1
    fx.time(t,age)
    uniforms.cycle.value=Math.PI*2*(t/period%1)
    uniforms.extent.value=deploy?fieldExtent(t,lastHit,formedHit):1
    if(contacts===own)for(let i=0;i<count;i++)own[i].age=age<0?-1:age-i*delay
    const awake=wakes.update(contacts,site,center,radii,t,uniforms.extent.value)
    uniforms.strength.value=breaking?1-smoothstep(hit-wakes.stand,1.16,2.06):deploy?smoothstep(uniforms.extent.value,0,.26):1
    uniforms.strength.value*=gain
    fx.group.visible=uniforms.strength.value>.0001
    for(const layer of sleepers)layer.visible=awake&&(!breaking||hit-wakes.stand<(own6?1.7:.92))
    burst?.(age,point,normal)
  }
  return {update,dispose:fx.dispose,recolor:fx.recolor}
}
