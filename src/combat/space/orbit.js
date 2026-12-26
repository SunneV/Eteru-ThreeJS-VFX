import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../math.js'
import {panorama,orbitalLight,celestialBody} from './panorama.js'

const skyVertex=`
varying vec3 ray;
void main(){
  ray=position;
  vec3 dir=mat3(viewMatrix)*ray;
  gl_Position=(projectionMatrix*vec4(dir,1.)).xyww;
}`

const skyFragment=`
varying vec3 ray;
uniform float time,seed;
${orbitalLight}
${celestialBody}
float stars(vec2 uv,float z){
  vec2 cell=floor(uv);
  float pick=hash(cell+seed);
  vec2 offset=vec2(hash(cell+15.),hash(cell-8.));
  float d=distance(fract(uv),.08+.84*offset);
  float pulse=.9+.1*sin(time*1.6+pick*217.);
  return pulse*step(.928,pick)*pow(pick,22.)*exp(-d*d*z);
}
void main(){
  vec3 v=normalize(ray);
  vec2 q=vec2(atan(v.x,-v.z),asin(v.y));
  // Coarse clouds steer the dust lane. Keep the centre of the frame
  // dark enough for the fine contours of incoming fire to read.
  vec2 p=q*vec2(3.55,5.3)+vec2(seed,time*.006);
  float cloud=fbm(p+noise(p*1.83)*1.57);
  float plume=.67*noise(3.2*p+cloud*2.1)+.33*noise(p*7.4-cloud*2.);
  float offset=galactic.z*(q.y+galactic.y-galactic.x*q.x)+.89*(cloud-.5);
  float belt=exp(-offset*offset);
  vec3 color=vec3(.00052,.0011,.0036)+vec3(.0006,.0023,.0051)*plume;
  vec3 gas=mix(tintA,tintB,smoothstep(.19,.91,cloud));
  float mist=max(0.,cloud+.47*plume-.38);
  color+=mix(gas,vec3(.046,.068,.093),.48)*belt*mist*mist*.29;
  color+=vec3(.016,.038,.071)*pow(plume,5.)*belt;
  float distant=stars(q*168.,78.);
  float near=stars(q*59.,470.);
  color+=vec3(.23,.35,.55)*distant+vec3(1.,.89,.8)*near*1.67;
  vec3 globe=orbitLight(color,v);
  gl_FragColor=vec4(mix(globe,vec3(dot(globe,vec3(.24,.62,.14))),.13)*.75,1.);
}`

// Depth-independent sky and a nearer point layer. Stars move with the view,
// flecks of ice move with respect to the ships.
export function orbit(group,seed,compact,planet=panorama(seed)){
  const rand=stream(seed,19)
  const time={value:0}
  const sky=new T.Mesh(new T.SphereGeometry(1,24,16),fxMaterial({
    vertex:skyVertex,fragment:skyFragment,side:T.BackSide,depthTest:false,depthWrite:false,
    uniforms:{time,seed:{value:rand()*24},...planet.uniforms},fragmentChunks:['hash21_a','noise2d','fbm3']
  }))
  sky.renderOrder=-300
  sky.frustumCulled=false
  sky.name='Terminator'
  sky.userData.world=planet.name
  group.add(sky)
  const pos=[]
  for(let i=0;i<(compact?180:490);i++)pos.push(rand()*72-36,rand()*28-12,rand()*47-34)
  const dust=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const motes=new T.Points(dust,fxMaterial({
    uniforms:{time},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertex:`uniform float time;
    varying float power;
    void main(){
      vec4 p=modelViewMatrix*vec4(position+vec3(time*.29,time*.16,0.),1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(46./max(1.,-p.z),1.,4.);
      power=.32*smoothstep(4.,14.,-p.z);
    }`,fragment:`varying float power;
    void main(){
      vec2 d=gl_PointCoord-.5;
      gl_FragColor=vec4(vec3(.55,.74,.96)*power*exp(-12.*dot(d,d)),1.);
    }`
  }))
  motes.name='Drifting ice'
  group.add(motes)
  return t=>{time.value=t}
}
