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
  // Three depths: a glowing sheet, gas in front of it and dark dust in
  // front of both. Each slides at its own rate when the camera travels.
  vec2 slide=cameraPosition.xy*.0021;
  vec2 p=q*vec2(1.75,2.5)+vec2(seed,time*.004);
  float cloud=fbm(p*1.15+noise(p*.8)*1.9+slide);
  float plume=fbm(p*2.7-cloud*2.2+slide*1.9+7.);
  float dust=fbm(p*1.6+plume*1.3+slide*3.+31.);
  float offset=galactic.z*.55*(q.y+galactic.y-galactic.x*q.x)+.8*(cloud-.5);
  float belt=exp(-offset*offset);
  // The battle is seen against the brightest part of the cloud.
  vec2 g=(q-galactic.xy*vec2(.3,-.35))*vec2(1.05,1.75);
  float dawn=exp(-1.5*dot(g,g));
  // Two more clearings wait where the lens looks over a flagship's shoulder.
  vec2 w=vec2(abs(q.x)-1.22,q.y+.12+.14*sin(q.x*2.));
  dawn+=.82*exp(-2.6*dot(w,w));
  vec3 gas=mix(tintA,tintB,smoothstep(.3,.68,plume+.22*q.x));
  vec3 pale=mix(gas,vec3(dot(gas,vec3(.5,.4,.3)))*vec3(1.05,.95,.9),.35);
  float sheet=smoothstep(.22,.8,cloud)*(.18+.82*belt);
  vec3 color=vec3(.0012,.002,.006)+gas*.035;
  float fine=noise(p*17.+plume*5.);
  color+=gas*sheet*(.05+1.25*plume*plume*plume+.2*plume*fine);
  color+=pale*dawn*(.1+1.75*cloud*plume*(.72+.5*fine));
  float curtain=smoothstep(.43,.69,dust);
  color*=1.-.74*curtain;
  color+=pale*exp(-abs(dust-.45)*21.)*(.05+.42*dawn)*plume*(.6+.8*fine);
  float distant=stars(q*168.,78.);
  float near=stars(q*59.,470.);
  color+=(vec3(.23,.35,.55)*distant+vec3(1.,.89,.8)*near*1.67)*(1.-.75*curtain);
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
