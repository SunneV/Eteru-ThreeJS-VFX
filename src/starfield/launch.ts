import * as T from 'three'
import {pathCode,wakeVertex} from '../packs/space/trajectory.js'
import {laserOptics} from './laserOptics.js'
import {fitMuzzle,massGauge} from './fireOptics.js'
import {railOptics} from './railOptics.js'
import {headVertex} from '../packs/space/payload.js'

// The hull, both nozzles, delayed wake samples and smoke must all bend
// together. Wrap the catalog spine once, before its tangent is evaluated.
// The warp is zero at both ends. Contact and sub-shot times stay unchanged.
const guided=pathCode.replace(/\bvec3\s+spine\s*\(/,`
  uniform vec4 departure;
  vec3 catalogSpine(float t,float slot,float branch);
  vec3 spine(float t,float slot,float branch){
    float q=sat(1.+t/travel);
    float coast=missile()?.22:.54;
    float u=q*(1.-coast*(1.-q));
    bool fixedTrack=t>=0.;
    #ifdef ROCK_PATH
      fixedTrack=fixedTrack||routed;
    #endif
    float clock=fixedTrack?t:(u-1.)*travel;
    vec3 p=catalogSpine(clock,slot,branch);
    if(fixedTrack)return p;
    float arch=q*(1.-q);
    float bend=arch*(1.17+4.91*(1.-q));
    float rack=smoothstep(3.35,5.25,length(departure.xyz));
    bend*=1.+.49*rack*(1.-smoothstep(.0,.32,q));
    float high=arch*(4.7-1.6*q);
    if(count>1.){
      bend*=1.+.167*cos(slot*2.39+phaseShift)*smoothstep(.08,.31,q);
      high*=1.+.3*sin(slot*2.39+phaseShift);
    }
    p+=departure.xyz*bend;
    p.y+=departure.w*high;
    return p;
  }
  vec3 catalogSpine(`)

// Suppress the hot trail during cold ejection, including delayed shots.
const trail=`
  #define main catalogWake
  ${wakeVertex.replace(pathCode,guided)}
  #undef main
  void main(){
    catalogWake();
    float fired=age-mod(lane.x,count)*delay+travel;
    float ignition=smoothstep(.03,.14,fired);
    float motor=missile()?smoothstep(.76,1.,beam.x):0.;
    float thrust=motor*(.81+.34*sin(78.*beam.x-seconds*17.));
    beam.z*=.09+(.91+thrust)*ignition;
  }
`

// The ejector gives one short kick per tube. The bright plume forms
// behind the moving payload only after the motor has cleared its rack.
const ignition=`
  varying vec2 uv0;
  varying vec3 data;
  void main(){
    float slot=lane.x;
    float t=age-slot*delay;
    float elapsed=t+travel;
    float q=elapsed/min(.24,travel*.32);
    float start=smoothstep(.22,.71,q);
    float spark=exp(-19.*sq(q-.77));
    vec3 p=spine(t,slot,0.);
    if(missile())p=motor(p,t,slot);
    float size=(missile()?calibre*1.04:1.04)*(.54+.46*start+.31*spark);
    float light=step(0.,q)*residual(t)*(.26+.79*start+.56*spark);
    if(shape==PULSE||shape==COMET){
      size=shape==PULSE?.62:.72;
      light=step(0.,q)*residual(t);
    }
    uv0=vec2(2.*position.x-1.,position.y);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.xy+=uv0*size*pixelScale();
    gl_Position=projectionMatrix*eye;
    data=vec3(light,0.,start);
  }
`

// Each pool entry has one immutable recipe. A compile-time profile lets
// the driver discard unrelated branches of the shared trajectory shader.
// Apply after the launch and optics overrides, leaving studio materials live.
export function specializeRound(mesh){
  const material=mesh.material
  const shape=material?.uniforms?.shape?.value
  if(!Number.isInteger(shape))return
  const uniform='uniform int shape;',constant='const int shape='+shape+';'
  // A single round never indexes another shot. Constant offsets avoid
  // indexing six moving targets for every tangent sample on software GPUs.
  let vertex=material.vertexShader
  if(material.uniforms.count?.value===1&&vertex.includes('delay,count,pierce')){
    vertex=vertex.replaceAll('[int(slot)]','[0]').replace('delay,count,pierce','delay,pierce')
      .replace(uniform,'const float count=1.;\n'+uniform)
  }
  material.vertexShader=vertex.replace(uniform,constant)
  material.fragmentShader=material.fragmentShader.replace(uniform,constant)
}

// Change only the firing material of this live battery. All contact
// shaders, meshes, clocks and palettes come from the studio recipe.
export function launchControl(group,profile){
  const head=group.getObjectByName('Muzzle and payload')
  const u=head.material.uniforms
  const impulse={pulse:1.21,comet:1.17,rail:2.06,laser:1.31,twin:1.14,arc:1.32}
  u.weight.value*=impulse[profile]??1
  const guidedRound=['solar','swarm','rocket'].includes(profile)
  const volley=profile==='pulse'||profile==='comet'
  if(profile==='twin'||profile==='laser')laserOptics(group,profile==='twin')
  else{
    fitMuzzle(head,guidedRound||volley?pathCode+ignition:headVertex)
    u.bore.value=massGauge(group.scale.x)
    if(profile==='rail')railOptics(group,u.bore)
    if(volley)u.spread.value*=profile==='pulse'?1.42:1.16
    if(profile==='crescent'){
      // Open the arc while keeping the twist close to the firing line.
      u.unitSize.value*=1.43
      u.spread.value*=.81
      const tips=group.getObjectByName('Wingtip filaments').material
      tips.vertexShader=tips.vertexShader.replace('(.015+.043*lane.z)','(.051+.076*lane.z)')
      tips.fragmentShader=tips.fragmentShader.replace('ridge(wake.y,4.)','1.65*ridge(wake.y,2.52)')
    }
  }
  if(!guidedRound)return null
  const departure=new T.Vector4(),direction=new T.Vector3(),flank=new T.Vector3()
  const envelope=new T.Frustum()
  let padding=0
  group.traverse(mesh=>{
    const shader=mesh.material
    if(!shader?.vertexShader?.includes(pathCode))return
    const vertex=shader.vertexShader
    if(vertex.includes(wakeVertex))shader.vertexShader=vertex.replace(wakeVertex,trail)
    else shader.vertexShader=vertex.replace(pathCode,guided)
    shader.uniforms.departure={value:departure}
    // The catalog culls against a straight chord. Expand its six planes
    // by the launch swing plus the largest difference in forward travel.
    const check=mesh.intersectsFrustum
    if(check)mesh.intersectsFrustum=frustum=>{
      if(check(frustum))return true
      envelope.copy(frustum)
      for(const plane of envelope.planes)plane.constant+=padding
      return check(envelope)
    }
  })
  const calibre=u.calibre.value,width=u.weight.value
  return (event,gun,socket,target)=>{
    const {from,miss,wing,serial}=event
    if(miss)direction.set(miss.x,miss.y??0,miss.z)
    else direction.copy(target.group.position)
    const range=direction.distanceTo(from)
    const drop=T.MathUtils.clamp(gun.group.position.y-direction.y,0,6)
    flank.set(0,0,1).applyQuaternion(gun.group.quaternion)
    const cross=direction.sub(gun.group.position).normalize().dot(flank)
    const side=Math.abs(cross)>.28?Math.sign(cross):Math.sign(socket.z)||(serial%2?1:-1)
    const span=gun.radii.z-Math.abs(socket.z)
    const rise=gun.radii.y-socket.y
    // A ventral rack still has the whole breadth of its own ship to
    // clear at point blank range. Outboard tubes can take a shorter arc.
    const hidden=T.MathUtils.smoothstep(-socket.y,-.13,.46)*T.MathUtils.smoothstep(span,2.2,4.7)
    const free=T.MathUtils.clamp(.49+.018*(range-target.radii.x),.54,1)
    const arc=T.MathUtils.lerp(free,1,hidden)
    const swing=arc*(1-.46*Math.abs(cross))
    const bank=wing?.73:swing*T.MathUtils.clamp(.81*span+1.24-.6*socket.y,1.9,6.14)
    const lift=wing?.48:arc*T.MathUtils.clamp(.56*rise+.79,1,3.8)+.39*drop*hidden
    const scale=group.scale.x
    flank.multiplyScalar(side*bank/scale)
    departure.set(flank.x,flank.y,flank.z,lift/scale)
    padding=bank*1.2+lift+.15*range
    u.calibre.value=calibre*(wing?1.13:1.54)
    u.weight.value=width*(calibre<1?(wing?1.35:2.05):.81)
  }
}
