import {CustomBlending,DoubleSide,Mesh,OneFactor,OneMinusSrcAlphaFactor,SphereGeometry,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {grit,gritTile} from './grit.js'

// The air itself when something very fast stops dead or goes off: a thin shell
// of pressed air that runs out on all sides, seen only where the eye looks along
// it, dented and torn into arcs on its way. What lies behind it is bent by the
// picture, see `ripple` of the film. `uniforms` holds body and glow.
const plain={pale:'vec3(.30,.33,.37)',tone:'mix(body,glow,.55)',shine:.9}
const place=grit+`
varying vec3 vAt,vEye,vTurn;
uniform vec4 uFront;
void main(){
  vec4 g=grit(position*1.3+uFront.y);
  vAt=position*(1.+(.34*(g.x-.5)+.12*(g.y-.5))*(.45+uFront.x));vTurn=normalize(position+(g.yzw-.5)*.52);
  vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vAt,1.);
}`
const shell=n=>grit+`
varying vec3 vAt,vEye,vTurn;
// How much of its life is over, its number, how strong it is.
uniform vec4 uFront;
uniform vec3 body,glow;
void main(){
  vec3 n=normalize(vTurn);
  float face=abs(dot(n,normalize(vEye-vAt))),age=uFront.x,torn=grit(n*1.5+uFront.y).x*.60+grit(n*5.+uFront.y).y*.25+grit(n*vec3(17.)+uFront.y).z*.15;
  // The path of a ray through a thin skin: long at the rim, nothing in the middle.
  float path=pow(1.-face,mix(5.,11.,torn))*smoothstep(0.,.14,face)*2.2,cover=path*smoothstep(.46,.64,torn+.06*(1.-age))*(1.-age)*(1.-age)*uFront.z*smoothstep(0.,.05,age);
  if(cover<.004)discard;
  vec3 col=mix(${n.pale},${n.tone}*2.,exp(-age*4.))*cover;
  gl_FragColor=vec4(col*${n.shine.toFixed(2)},cover*.12);
}`
// waves in their order: {at, size in metres, power, lasts: seconds}. One shell
// plays them one after the other. Returns (T, where) with where(i, place) that
// fills in where a wave starts.
export function createPressure(group,{uniforms,detail,waves,look={}}){
  const n={...plain,...look},front={value:new Vector4()}
  const air=new Mesh(new SphereGeometry(1,detail.pick(72,44,24),detail.pick(48,30,16)),fxMaterial({vertex:place,fragment:shell(n),side:DoubleSide,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
    uniforms:{...uniforms,uGrit:{value:gritTile()},uFront:front}}))
  air.name='Shell of pressed air';air.frustumCulled=false;air.renderOrder=5.5
  group.add(air)
  return (T,where)=>{
    const i=waves.findLastIndex(w=>T>w.at),wave=waves[i],age=wave?(T-wave.at)/(wave.lasts??.9):1
    air.visible=age<1
    if(!air.visible)return
    where(i,air.position)
    // Air runs out at once and grows tired.
    air.scale.setScalar(wave.size*(1-Math.exp(-age*3.4)))
    front.value.set(age,i*3.7+1,wave.power??1,0)
  }
}
