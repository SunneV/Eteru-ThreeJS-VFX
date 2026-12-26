import * as T from 'three'
import {cell} from './light.js'
import {cutOff} from './patterns.js'

// A veiled field sleeps until something lands on it. Each contact is one
// wake: a white-hot point, a front that runs over the shell along great
// circles, the lit pattern behind it, then an ebb that starts at the far
// side. Wakes add up, so a second hit lights the whole shield again.
export const maxWakes=6
const {asin,max,min,sin,PI}=Math
const smooth=x=>{const u=max(0,min(1,x));return u*u*(3-2*u)}
// Behaviours that exist to show the field itself keep part of it lit.
const steady={powered:.74,still:.86}

export const wakeSpace=`
  uniform vec4 wakes[${maxWakes}];
  uniform float wakeForce[${maxWakes}];
  uniform float bare,rouse,linger,reachArc;
  float wakeArc(vec3 dir,vec3 at){return 6.2831853*asin(min(1.,.5*length(dir-at)))/reachArc;}
  // x the lit pattern, y the crest of the front, z the contact itself.
  vec3 wakeAt(vec3 dir,float rag){
    vec3 sum=vec3(0.);
    for(int i=0;i<${maxWakes};i++){
      float s=wakes[i].w,live=wakeForce[i];
      if(s<0.)break;
      float arc=wakeArc(dir,wakes[i].xyz),far=clamp(arc*.3183,0.,1.);
      float front=s*(1.+.7*ruptured)*(13.5-4.6*smoothstep(0.,.4,s))+rag*.5*smoothstep(0.,.12,s);
      float lit=smoothstep(0.,.42,front-arc);
      float ebb=1.-smoothstep(0.,.44,s-.44-linger-.37*(1.-far)+rag*.12);
      sum.x+=live*lit*mix(ebb,1.,ruptured)*mix(1.18,.84,far);
      float d=arc-front;
      sum.y+=live*(exp(-85.*d*d)+.4*exp(-9.*d*d)*step(d,0.))*exp(-1.5*s)*(1.-.45*far);
      sum.z+=live*(exp(-64.*arc*arc)*exp(-6.*s)*2.2+exp(-9.*arc*arc)*exp(-5.5*s)*.3);
    }
    return vec3(sum.x,min(sum.y,1.1),1.7*(1.-exp(-.8*sum.z)));
  }
  float awake(float lit){return bare+(1.-bare)*min(1.3,lit+rouse);}
`
// What is left of a sleeping field: a breath of light on the silhouette and
// a faint glint of its own pattern that wanders over the shell now and then.
export const veiled=`
    float rag=.62*noiseCell+.8*n2(coord*2.7+seed)-.71;
    vec3 wake=wakeAt(dir,rag);
    float drift1=dot(dir,normalize(vec3(sin(cycle),.55*cos(cycle*2.),cos(cycle))))-1.5*cos(cycle+seed);
    float glint=ridge(drift1,30.)*(trace+.7*pin+.15*plate);
    float hold=1.-bare;
    f=mix(f,min(f,1.6)*.55+.42*trace+.3*pin,hold)*awake(wake.x);
    f+=hold*(.012*rim+.06*rim*rim+.12*glint);
    if(layer<.5)f+=hold*(wake.y*(.2+1.25*trace+.62*plate+pin)+wake.z);`

export function wakesOf(uniforms,{veil=1,linger=0,mode,force=1},variant){
  const limit=cutOff(variant),bow=limit<2,bare=(1-max(0,min(1,veil)))**1.6
  const list=Array.from({length:maxWakes},()=>new T.Vector4(0,0,1,-1)),force6=new Array(maxWakes).fill(0)
  const dir=new T.Vector3()
  // The field stands in full before it comes apart, the longer the better
  // it was hidden.
  const stand=mode==='break'?.2*(1-bare):0
  Object.assign(uniforms,{wakes:cell(list),wakeForce:cell(force6),bare:cell(bare),rouse:cell(0),
    linger:cell(linger),reachArc:cell(bow?2*asin(limit/2):PI),stand:cell(stand)})
  // contacts: [{point, age, weight}] in the space of the field. Those that
  // have landed come first, so the shader may stop at the first empty slot.
  function update(contacts,site,center,radii,elapsed,extent){
    let level=0
    for(let i=0;i<maxWakes;i++){
      const contact=contacts[i]
      // Clear the whole slot, or a seek back keeps the direction of the hit.
      if(!contact||contact.age<0){list[i].set(0,0,1,-1);force6[i]=0;continue}
      const {point,age,weight=1}=contact
      if(bow)dir.copy(site)
      else dir.subVectors(point,center).divide(radii).normalize()
      // A heavy round keeps the field awake for longer.
      const span=.72+.34*weight*force
      list[i].set(dir.x,dir.y,dir.z,age<.4?age:.4+(age-.4)/span)
      force6[i]=min(1.35,.5+.5*weight*force)
      level=max(level,1-smooth((list[i].w-.44-linger)/.85))
    }
    const build=mode==='raise'?max(1-smooth((elapsed-.9)/.85),1-smooth((extent-.58)/.42)):0
    uniforms.rouse.value=max(build,(steady[mode]??0)*(1+.05*sin(elapsed*1.7)))
    return bare>0||uniforms.rouse.value>0||level>0
  }
  return {update,stand,bare}
}
