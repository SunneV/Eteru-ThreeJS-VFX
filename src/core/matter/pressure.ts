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
  // It does not run as fast on every side: lobes, and folds between them.
  vec4 g=grit(position*.85+uFront.y),h=grit(position*2.9-uFront.y);
  vAt=position*(1.+((uFront.w>.5?.45:.95)*(g.x-.5)+.26*(h.x-.5))*(.35+1.1*uFront.x));vTurn=normalize(position+(g.yzw-.5)*.9+(h.yzw-.5)*.75);
  vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vAt,1.);
}`
const shell=n=>grit+`
varying vec3 vAt,vEye,vTurn;
// How much of its life is over, its number, how strong it is, if it runs over
// the ground.
uniform vec4 uFront;
uniform vec3 body,glow;
void main(){
  vec3 n=normalize(vTurn);
  float face=abs(dot(n,normalize(vEye-vAt))),age=uFront.x,torn=grit(n*1.2+uFront.y).x*.55+grit(n*4.3+uFront.y+age*.6).y*.30+grit(n*vec3(15.)+uFront.y).z*.15;
  // The path of a ray through a thin skin: long at the rim, nothing in the middle.
  // It is a mist that hangs together for a moment and tears into rags.
  float path=pow(1.-face,mix(2.6,5.5,torn))*smoothstep(0.,.42,face)*1.5,rags=smoothstep(.50+.10*age,.72,torn),cover=path*rags*(1.-age)*(1.-age)*uFront.z*smoothstep(0.,.05,age);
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
    air.visible=age<1&&wave.power!==0
    if(!air.visible)return
    where(i,air.position)
    // Air runs out at once and grows tired.
    air.scale.setScalar(wave.size*(1-Math.exp(-age*3.4)))
    front.value.set(age,i*3.7+1,wave.power??1,air.position.y<4?1:0)
  }
}
