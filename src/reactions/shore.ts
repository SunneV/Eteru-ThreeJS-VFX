import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedPlane} from '../core/geometry/index.js'
import {lcg} from '../core/rng.js'
import {headAt} from '../packs/bolide/motion.js'
import {shoreSectors,shoreOffset} from './shoreMask.js'

const U=value=>({value})
const bank=`
  uniform float age,offset,fade;
  uniform vec2 momentum;
  uniform vec3 hot;
  float waterDepth(vec2 p){
    return offset-p.x+.074*sin(6.*p.y)+.045*sin(15.*p.y);
  }
  float wet(vec2 p){return smoothstep(-.09,.09,waterDepth(p));}
`

// A pool under a meteor of fire is molten, not blue: dark where water would be
// deep, hot only where it would foam. Water has no dye at all.
const dye=`
  uniform vec3 deepTone,paleTone;
  vec3 dye(vec3 c){
    float y=dot(c,vec3(.25,.45,.3)),k=y/(y+.6);
    vec3 warm=mix(deepTone*1.1,paleTone*1.8,smoothstep(.36,.74,k));
    return mix(deepTone*.05,warm,smoothstep(.05,.5,k))*(.4+k);
  }
`

function draw(root,label,geometry,{uniforms,vertex,fragment},order){
  fragment=uniforms.deepTone?dye+fragment:fragment.replace(/\bdye\((\w+)\)/g,'$1')
  const material=fxMaterial({
    uniforms,chunks:['hash21_a','noise2d','tau'],
    vertex:bank+vertex,fragment:bank+fragment,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.name=label
  mesh.renderOrder=order
  root.add(mesh)
  return mesh
}

// A wet band on the ground, with a luminous pressure front, a dark cooling
// seam and concentric backwash. All coordinates are local to the impact site.
function ground(root,uniforms,torn){
  const molten=!!uniforms.deepTone
  return draw(root,'Tidal boundary',new T.PlaneGeometry(4.6,4.6),{uniforms,vertex:`
    varying vec2 ground;
    void main(){
      ground=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(ground.x,0.,ground.y,1.);
    }`,fragment:`
    varying vec2 ground;
    void main(){
      float r=length(ground),d=waterDepth(ground);
      if(r>2.3||d<${torn?'-.75':'-.21'})discard;
      float time=max(age,0.);
      float rings=r*23.-time*19.;
      float grain=noise(ground*vec2(12.,37.)+vec2(age*.19,age*1.22));
      float ripple=noise(ground*vec2(6.,16.)+grain*.19-age*.24);
      float depth=d+.021*sin(ground.y*29.-age*3.2)+.066*(grain-.5);
      float power=smoothstep(.0,.075,age)*(1.-smoothstep(.59,1.98,age));
      float distanceToWave=r-(2.22-2.22*exp(-2.66*time))+.049*ripple;
      float crest=exp(-19.*abs(distanceToWave))*power;
      float wash=exp(-44.*abs(distanceToWave+.16))*power;
      float foam=smoothstep(.22,.75,grain+.24*sin(rings));
      float lip=exp(-18.*abs(depth));
      float reflections=smoothstep(.67,.99,ripple+.22*grain+.073*sin(rings));
      vec3 water=mix(vec3(.004,.016,.047),vec3(.041,.276,.371),clamp(.65*ripple+.31*power,0.,1.));
      vec3 ice=vec3(.69,1.08,1.39);
      water+=ice*(.085*reflections+lip*(.13+.54*foam)+crest*(.64+.65*foam)+wash*.33);
      water+=hot*exp(-2.3*r-3.1*abs(age))*(.51+1.49*reflections);
      float scorch=exp(-8.*abs(depth+.042))*step(0.,age)*exp(-time*1.23);
      float front=smoothstep(-.088,.036,depth);
      vec3 rock=vec3(.01,.014,.021)+hot*(.26+grain)*scorch;
      vec3 col=mix(rock,dye(water),front);
      float alpha=max(.98*front,smoothstep(-.21,-.055,d)*power);${molten?`
      // Melt has no waterline. It thins out, a black skin grows over it from
      // the rim, and light is left in the seams until they close as well.
      float skin1=noise(ground*5.+3.7),skin2=noise(ground*13.+skin1*2.);
      float seam=abs(skin1-.5+.35*(skin2-.5)),cold=clamp(time*.5+.5*r-.35,0.,1.);
      float open1=1.-smoothstep(.0,mix(.3,.012,cold),seam);
      col=mix(vec3(.012,.009,.011)*(.6+skin2),dye(water)*(1.2-.5*cold),open1);
      float body1=smoothstep(-.6,.35,d+1.1*(skin1-.5)+.4*(skin2-.5))*(1.-smoothstep(1.15,2.05,r+.9*(skin2-.5)));
      alpha=.96*body1*smoothstep(0.,.05,age)*(1.-smoothstep(1.5,3.4,time+1.2*skin1));`:torn?`
      // Water thrown on dry ground has no drawn border. It runs out in tongues,
      // shines where it is thin, and the ground drinks it.
      float skin1=noise(ground*3.4+5.1),skin2=noise(ground*11.+skin1*2.);
      float body1=d+1.25*(skin1-.5)+.35*(skin2-.5)-.32*max(0.,time-.35);
      float rim1=1.3*(skin1-.5)+.5*(skin2-.5)+.34*max(0.,time-.35);
      float held=smoothstep(-.12,.2,body1)*(1.-smoothstep(1.5,2.05,r+rim1));
      col=water*(.35+.65*held)+ice*.22*held*(1.-held)*4.*(.4+foam)*exp(-time*.8);
      alpha=.94*held*smoothstep(0.,.05,age);`:''}
      gl_FragColor=vec4(col,alpha*fade*(1.-smoothstep(1.77,2.29,r)));
    }`},6)
}

// All angular flutes use the same analytic reach. The crest rises vertically
// before bending downrange; the dry side never emits a curtain.
function curtain(root,uniforms,sectors,compact,torn){
  const data=sectors.flatMap(s=>[s.angle,s.wet])
  const base=instancedPlane({count:sectors.length,segX:compact?13:14,segY:compact?6:14,attributes:{sector:[data,2]}})
  return draw(root,'Shore crown',base,{uniforms,vertex:`
    attribute vec2 sector;
    uniform float span;
    varying vec3 water;
    varying vec3 viewPoint;
    varying float energy;
    void main(){
      float v=uv.y,a=sector.x+span*(uv.x-.5);
      vec2 dir=vec2(cos(a),sin(a));
      float momentumGain=.92+.22*dot(dir,momentum);
      float k=.5+.5*sin(a*6.+.61*sin(a*13.));
      float flute=.55+.43*k+.128*sin(a*17.)+.052*sin(61.*a);
      float h=max(0.,age-.012);
      float lift=clamp(h*(3.92-3.45*h),0.,1.);
      float reach=1.-exp(-h*3.22);
      float lip=.78*pow(v,3.)*lift;
      float r=.37+.73*reach+.11*v*reach+lip*flute-.14*sin(v*4.)*lift;
      float roll=a+.12*sin(4.*a+v*4.)*v*lift;
      vec2 edge=vec2(cos(roll),sin(roll))*r+momentum*(.21*lift*v*v);
      float y=sin(v*1.87)*lift*flute*momentumGain*.96;
      vec3 p=vec3(edge.x,y,edge.y);
      vec4 view=modelViewMatrix*vec4(p,1.);
      viewPoint=view.xyz;
      water=vec3(a,v,k);
      energy=wet(dir*.77)*(.67+.33*sector.y)*smoothstep(.014,.09,age)*(1.-smoothstep(.48,1.12,h));
      gl_Position=projectionMatrix*view;
    }`,fragment:`
    varying vec3 water;
    varying vec3 viewPoint;
    varying float energy;
    void main(){
      if(energy<.012)discard;
      float u=water.x,v=water.y;
      vec2 p=vec2(sin(u),cos(u));
      float n=noise(p*27.+v*3.-age*4.);
      float f=noise(p*84.+v*12.+.73*n);
      float lace=n*.68+.41*f;
      float open=smoothstep(.17,.48,lace+.49-v*v*.66);
      float froth=smoothstep(.62,1.05,.44*lace+.74*v);${torn?`
      // A sheet of water this thin is torn into strings before it falls.
      float strings=noise(vec2(u*9.+n,v*2.4-age*5.));
      open*=smoothstep(-.16,.12,.62*strings+.38*lace-1.25*age*(.35+v)+.1);`:''}
      float rim=exp(-26.*abs(v-.92+.11*n));
      vec3 normal=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
      float edge=pow(1.-clamp(abs(dot(normal,normalize(-viewPoint))),0.,1.),2.);
      float glint=pow(abs(dot(normal,normalize(vec3(.72,.19,.68)))),9.);
      float bubbles=smoothstep(.62,.95,noise(p*114.+v*38.-age*2.));
      vec3 col=mix(vec3(.005,.042,.109),vec3(.036,.4,.52),.61*edge+.47*n);
      col+=hot*(.035+.15*glint)*exp(-1.85*age);
      col+=vec3(.52,1.02,1.16)*(froth*.69+glint*.42+rim*.98+bubbles*.32);
      gl_FragColor=vec4(dye(col),clamp(energy*open*(.6+.39*froth+.31*edge+.18*lace),0.,1.));
    }`},7)
}

// Droplets travel on ballistic arcs. Steam follows a slower expanding plume
// at the wet edge. In compact mode the white lip already carries this cue.
function spray(root,uniforms,seed){
  const rng=lcg(seed^813),count=530,data=[]
  for(let i=0;i<count;i++)data.push(rng()*2*Math.PI,rng(),rng(),i%23===0?1:0)
  return draw(root,'Salt spray and steam',instancedPlane({count,attributes:{drop:[data,4]}}),{uniforms,vertex:`
    attribute vec4 drop;
    varying vec2 q;
    varying vec3 value;
    void main(){
      float a=drop.x,steam=drop.w,h=max(0.,age-.13*drop.y-.069*steam);
      vec2 dir=vec2(cos(a),sin(a));
      float wetness=wet(dir*.77);
      float r=.54+h*(1.11+1.96*drop.z);
      float y=h*(2.14+2.35*drop.y-4.1*h);
      float power=step(.02,y)*(1.-smoothstep(.49,1.19,h));
      float size=.004+.012*drop.z*drop.z;
      if(steam>.5){
        y=h*(.45+.53*drop.z);
        r=.29+drop.y*.58+h*.23;
        size=.23+h*.25;
        power=smoothstep(.03,.34,h)*(1.-smoothstep(.52,1.83,h))*.29;
      }
      vec2 edge=dir*r+momentum*h*(.42+.37*drop.y);
      vec4 eye=modelViewMatrix*vec4(edge.x,max(0.,y),edge.y,1.);
      eye.xy+=position.xy*vec2(1.,mix(1.48,.93,steam))*size*length(modelViewMatrix[0].xyz);
      q=position.xy;
      value=vec3(power*wetness,steam,a);
      gl_Position=projectionMatrix*eye;
    }`,fragment:`
    varying vec2 q;
    varying vec3 value;
    void main(){
      if(value.x<.006)discard;
      float d=length(q);
      vec3 col=vec3(.59,1.21,1.57)+hot*.42;
      float alpha=1.-smoothstep(.36,1.,d);
      if(value.y>.5){
        float n=noise(3.2*q+vec2(value.z,-age*1.66));
        float flow=noise(q*7.+2.*n+value.z);
        float cloud=.74*n+.26*flow;
        alpha=1.-smoothstep(.12,1.,d+.66*(.52-cloud));
        col=mix(vec3(.08,.14,.21),vec3(.83,.94,1.),cloud)+hot*(.54*exp(-age*2.7));
      }
      gl_FragColor=vec4(dye(col),alpha*value.x*fade);
    }`},8)
}

function site(group,{shore,compact,seed,origin,axis,radius,hot,dyes=undefined,torn=undefined}){
  const root=new T.Group()
  root.name='Shoreline impact'
  root.position.set(origin.x,.094,origin.z)
  root.scale.setScalar(radius)
  group.add(root)
  const sectors=shoreSectors(shore,compact)
  const uniforms={age:U(0),offset:U(shoreOffset(shore)),fade:U(1),hot:U(hot),momentum:U(axis.normalize()),span:U(2*Math.PI/sectors.length),
    ...(dyes&&{deepTone:U(dyes[0]),paleTone:U(dyes[1])})}
  ground(root,uniforms,torn)
  const sheet=curtain(root,uniforms,sectors,compact,torn)
  const mist=compact?null:spray(root,uniforms,seed)
  return (age,opacity)=>{
    root.visible=opacity>.001
    sheet.visible=age>.012&&age<1.14
    if(mist)mist.visible=age>0&&age<2.1
    uniforms.age.value=age
    uniforms.fade.value=opacity
  }
}

export function shoreSolo(group,r){
  const shore=r.shore??0
  if(shore<=-1)return ()=>{}
  const strike=r.cine.hit*r.duration
  const [x,,z]=headAt(r,r.cine.hit-.01)
  const tick=site(group,{
    shore,compact:r.lod>=2,seed:r.seed,origin:new T.Vector3(),axis:new T.Vector2(-x,-z),
    radius:r.cine.radius*3.12,hot:new T.Color(r.colors[1])
  })
  return t=>{
    const opacity=T.MathUtils.smoothstep(t/r.duration,.31,.52)*(1-T.MathUtils.smoothstep(t/r.duration,.91,1))
    tick(t-strike,opacity)
  }
}

// Only what burns or drips melts the ground. The others land in real water.
const melts=['fire','light','eclipse']

export function shoreCombat(group,plan,cast,colors,skin){
  const {compact,shore=0}=plan.config
  if(shore<=-1)return ()=>{}
  const events=plan.events.filter(e=>!e.index&&!e.groupWard)
  if(!events.length)return ()=>{}
  // Repeated strikes in this fight have a common landing site and use the
  // same pool. Select by absolute strike time so backward seeks clear foam.
  const e=events[0]
  const axis=new T.Vector2(e.landing.x-e.origin.x,e.landing.z-e.origin.z)
  const tick=site(group,{
    shore,compact,seed:e.seed,origin:e.landing,axis,radius:2.44*(.81+.19*plan.config.force/100),hot:colors[1],
    dyes:melts.includes(skin)?[colors[1],colors[2]]:null,torn:true
  })
  return t=>{
    let i=events.length-1
    while(i>0&&events[i].launch>t)i--
    const active=events[i]
    axis.set(active.landing.x-active.origin.x,active.landing.z-active.origin.z).normalize()
    tick(t-active.strike,T.MathUtils.smoothstep(t,e.launch-.45,e.launch))
  }
}
