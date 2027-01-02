import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {disposeTree} from '../engine/engine.js'
import {STUDIO_FLOOR_Y} from '../engine/soundstage.js'
import {smooth,stream} from './plan.js'
import {sparks} from './surfaces.js'
import {createAngelDebris} from './angelImpactDust.js'

const tiers={
  quick:   {reach:2.35,height:2.05,duration:.78,budget:.32,light:.68},
  normal:  {reach:3.37,height:3.58,duration:.96,budget:.51,light:.83},
  heavy:   {reach:4.96,height:5.72,duration:1.15,budget:.74,light:1.03},
  ultimate:{reach:6.74,height:8.38,duration:1.32,budget:1,light:1.22}
}

const groundShader=`
  uniform float phase,warning,front,gain;
  uniform vec3 amber,gold,hot;
  varying vec2 surface;
  void main(){
    float r=length(surface);
    vec2 dir=surface/max(.01,r);
    float a=atan(dir.y,dir.x);
    float ray=pow(max(0.,cos(12.*a)),19.);
    float filigree=cos(6.*a+warning*.7);
    float grain=sin(23.*a+9.*phase)*.5+sin(43.*a-18.*phase)*.3+sin(79.*a+23.*phase)*.2;
    float width=max(.004,fwidth(r)*1.32);
    float ring=exp(-abs(r-.966-.012*grain)/(width+.009));
    float echo=exp(-abs(r-.877-.014*filigree)/(width+.005));
    float petal=exp(-abs(r-.76-.061*filigree)/(width+.005));
    float plume=smoothstep(.55,.88,r)*(1.-smoothstep(.88,.96,r));
    float spokes=ray*plume*(.8+.32*grain);
    float crest=plume*(.36+.32*grain)*front;
    float light=ring+.49*echo+(.17+.62*warning)*petal+spokes+.57*crest;
    vec3 col=mix(amber,gold,clamp(light,0.,1.))+hot*1.12*ring;
    gl_FragColor=vec4(col,min(1.,light)*gain);
  }`
const columnShader=`
  uniform vec3 amber,gold,hot;
  uniform float phase,pillar;
  varying vec2 surface;
  void main(){
    float a=surface.x*6.2831853;
    float y=surface.y;
    float stroke=pow(max(0.,cos(a*13.+y*1.8-4.*phase)),19.);
    float fold=.52+.22*sin(8.*a+y*6.)+.21*cos(19.*a+phase*14.);
    float cut=1.-smoothstep(.21+.26*fold,.70+.28*fold,y);
    float fall=exp(-y*4.5);
    float lobe=(.29*fold+.68*stroke+1.23*fall)*cut;
    vec3 col=mix(amber,hot,min(1.,.13+fall+stroke*.37));
    gl_FragColor=vec4(col*(1.+1.3*fall),clamp(lobe*pillar,0.,1.));
  }`
const flareShader=`
  uniform float flash;
  uniform vec3 amber,hot;
  varying vec2 surface;
  void main(){
    vec2 q=abs(surface);
    float r=length(q);
    float center=exp(-r*r*35.);
    float beam=exp(-q.y*115.)*exp(-q.x*3.1)+exp(-q.x*97.)*exp(-q.y*4.7);
    float diffraction=exp(-abs(q.x-q.y)*74.)*exp(-r*6.);
    float core=2.2*center+.73*beam+.62*diffraction;
    vec3 col=mix(amber,hot,min(1.,1.36*core));
    gl_FragColor=vec4(col*(1.+core),min(1.,flash*(core+.46*exp(-r*4.9))));
  }`

function luminous(group,uniforms,name,geometry,{fragment,coordinate,view=false}){
  const material=fxMaterial({uniforms,fragment,transparent:true,side:T.DoubleSide,
    blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,
    vertex:`varying vec2 surface;
      void main(){
        surface=${coordinate};
        ${view ? `
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
        gl_Position=projectionMatrix*mv;` :
        'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'}
      }`})
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.renderOrder=view?8:6
  group.add(mesh)
  return mesh
}

function radiance(root,u,compact){
  const wave=luminous(root,u,'Gilded pressure front',new T.RingGeometry(.54,1.07,compact?64:112),{fragment:groundShader,coordinate:'position.xy'})
  wave.rotation.x=-Math.PI*.5
  const crownGain={value:0}
  const crown=luminous(root,{...u,gain:crownGain},'Ascending coronet',
    new T.RingGeometry(.54,1.07,compact?40:76),{fragment:groundShader,coordinate:'position.xy'})
  const core=luminous(root,u,'Solar column',new T.CylinderGeometry(.28,.92,1,compact?20:36,1,true).translate(0,.5,0),
    {fragment:columnShader,coordinate:'uv'})
  core.material.side=T.FrontSide
  const flare=luminous(root,u,'White contact',new T.PlaneGeometry(2,2),{fragment:flareShader,coordinate:'position.xy',view:true})
  return function sample(phase,reach,height,light,elevation,guard){
    const pre=phase<0,warm=pre?smooth(1+phase/.42):0
    const t=Math.max(0,phase),front=1-(1-Math.min(1,t/.68))**3
    u.front.value=front
    u.warning.value=warm
    u.gain.value=light*(pre?.69*warm:(1-smooth((t-.18)/.5)))
    wave.visible=u.gain.value>.003
    wave.scale.setScalar(reach*(pre?.26-.10*warm:.12+.88*front))
    wave.position.y=.045+.072*front
    const ringTime=smooth((t-.035)/.43)
    crownGain.value=light*(pre?.34*warm:.49*smooth(t/.042)*(1-smooth((t-.045)/.12)))
    crown.visible=crownGain.value>.003
    crown.scale.setScalar(reach*(pre?.087+.03*warm:.12+.29*ringTime))
    crown.position.y=pre?.3+warm*.21:elevation+.43*height*ringTime
    crown.rotation.set(-1.32+.17*ringTime,0,.17+t*.62)
    // Let the sword and caster read through the column just after contact.
    u.pillar.value=guard||pre?0:light*(.15+.93*Math.exp(-t*13))*(1-smooth((t-.13)/.31))
    core.visible=u.pillar.value>.003
    const width=reach*(.038+.037*smooth(t/.063))*(1-smooth((t-.115)/.34))
    core.scale.set(width,height*Math.max(.003,smooth(t/.38))*(1-.18*smooth(t/.47)),width)
    u.flash.value=pre?0:light*Math.exp(-17*t)*(1-smooth((t-.055)/.17))
    flare.visible=u.flash.value>.003
    flare.position.y=elevation
    const size=reach*(.36+.09*smooth(t/.09))
    flare.scale.set(size,size*.79,1)
  }
}

// A fixed stream for every lance and spark keeps the first compact samples
// identical to the full take. No particle integrates a previous frame.
function rays(root,uniforms,compact){
  const capacity=compact?75:183
  const batch=sparks(root,capacity)
  const rand=stream(3621,14),p=new T.Vector3(),v=new T.Vector3()
  const samples=Array.from({length:capacity},(_,i)=>{
    // The longer rays form their own evenly distributed crown.
    const a=2.39996*(i%7===0?i/7:i)+rand()*.24
    return {x:Math.cos(a),z:Math.sin(a),delay:rand()*.097,r:rand(),h:rand(),size:rand()}
  })
  return (phase,reach,height,light,budget,elevation,guard)=>{
    batch.clear()
    const n=Math.floor(budget*capacity)
    for(let i=0;i<n;i++){
      const s=samples[i]
      const spear=i%7===0&&!guard
      // The ground wave must reach a lance before it can erupt.
      const t=phase-(spear?.022+.075*s.r+.52*s.delay:s.delay)
      const u=t/(spear?.46:.39+.38*s.h)
      if(u<=0||u>=1)continue
      const arc=4*u*(1-u),fade=smooth(u/.15)*(1-smooth((u-.43)/.57))
      const r=reach*(spear?.13+.28*s.r:.09+(.29+.78*s.r)*(1-(1-u)**2))
      const y=spear ? height*(.11+.28*s.h)*arc : elevation*(1-u)+height*(.046+.19*s.h)*arc
      p.set(s.x*r,y,s.z*r)
      v.set(s.x*(spear?.18:1),spear?1:(.26+s.h)*(1-2*u),s.z*(spear?.18:1))
      const length=spear?height*(.044+.124*s.size)*fade:(.037+.036*s.r)*reach*(1-u)**2+.013
      const radius=(spear?.032:.011)*(.6+s.size)*fade
      const tint=spear?uniforms.amber.value:i%3===0?uniforms.hot.value:uniforms.gold.value
      batch.emit(p,v,radius,length,tint,light*(spear?1.64:2.1)*fade)
    }
    batch.flush()
  }
}

export function createAngelImpact(group,colors,compact=false){
  const root=new T.Group(),earth=new T.Group()
  root.name='Angelic Strike impact'
  earth.name='Ground breakup'
  root.visible=false
  group.add(root)
  root.add(earth)
  const u={phase:{value:0},front:{value:0},warning:{value:0},reach:{value:0},gain:{value:0},
    pillar:{value:0},flash:{value:0},amber:{value:new T.Color()},gold:{value:new T.Color()},hot:{value:new T.Color()}}
  const glow=radiance(root,u,compact),debris=createAngelDebris(earth,u,compact),emit=rays(root,u,compact)
  let parked=false
  function update(age,point,power,blocked=false,missed=false){
    const tier=tiers[power]??tiers.normal
    const guard=blocked||missed,phase=age/tier.duration
    root.visible=!!point&&phase>-.42&&phase<(guard?.55:1)
    // Park the inactive burst in one reproducible pose. A reverse seek
    // must not retain the last contact's uniforms or debris transforms.
    if(!root.visible){
      if(parked)return
      parked=true
      root.position.set(0,0,0)
      u.phase.value=u.reach.value=0
      u.amber.value.set(0);u.gold.value.set(0);u.hot.value.set(0)
      earth.visible=false
      glow(0,0,0,0,0,true)
      debris(0,0,tier.duration,0)
      emit(0,0,0,0,0,0,true)
      return
    }
    parked=false
    root.position.set(point.x,STUDIO_FLOOR_Y+.033,point.z)
    const reach=tier.reach*(missed?.22:blocked?.46:1)
    const light=tier.light*(missed?.17:blocked?.45:1)*(guard?1-smooth((phase-.38)/.17):1)
    const elevation=Math.max(.24,point.y-root.position.y)
    const height=guard?Math.min(1.7,tier.height*.41):tier.height
    const budget=tier.budget*(missed?.13:blocked?.33:1)
    u.amber.value.setHex(0xff9a27).lerp(colors[1],.46)
    u.gold.value.setHex(0xffda73).lerp(colors[2],.42)
    u.hot.value.setHex(0xfffbe6).lerp(colors[3],.22)
    u.phase.value=phase
    u.reach.value=reach
    glow(phase,reach,height,light,elevation,guard)
    earth.visible=!guard&&phase>0
    debris(earth.visible?phase:0,reach,tier.duration,budget)
    emit(phase,reach,height,light,budget,elevation,guard)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {update,dispose}
}
