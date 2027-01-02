import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {screenHits} from './screenHits.js'

const vertex=`
  attribute vec4 wake;
  attribute vec3 tangent;
  varying vec2 uv0;
  varying vec3 hue;
  varying float gain,fieldAge;
  void main(){
    vec3 mv=(modelViewMatrix*vec4(position,1.)).xyz;
    vec3 lateral=cross(mat3(modelViewMatrix)*tangent,mv);
    float closeup=smoothstep(.72,3.8,-mv.z);
    mv+=lateral*(wake.y*abs(wake.z)*closeup/max(.0001,length(lateral)));
    hue=mix(vec3(.067,.51,.91),vec3(.96,.248,.041),step(0.,wake.w));
    hue=mix(hue,vec3(1.,.92,.76),.22*step(wake.z,0.));
    gain=abs(wake.w)*closeup;
    uv0=wake.xy;
    fieldAge=wake.z-2.;
    if(fieldAge>=0.){
      mv=(modelViewMatrix*vec4(position,1.)).xyz;
      hue=tangent;
    }
    gl_Position=projectionMatrix*vec4(mv,1.);
  }`
const fragment=`
  varying vec2 uv0;
  varying vec3 hue;
  varying float gain,fieldAge;
  void main(){
    float u=uv0.x,v=uv0.y;
    if(fieldAge>=0.){
      float a=fieldAge;
      float echo=exp(-34.*abs(u-.29-.55*a));
      float taper=(1.-smoothstep(.59,1.,u))*(1.-a)*(1.-a);
      float facets=.92+.08*cos(v*75.398);
      vec3 light=hue*(.44*facets+1.12*echo)+vec3(.39*echo);
      gl_FragColor=vec4(light*gain*taper,1.);
      return;
    }
    float core=exp(-19.*v*v-2.8*u);
    float haze=exp(-4.3*v*v-.56*u);
    gl_FragColor=vec4((hue*(.88*haze+1.86*core)+vec3(.86*core))*gain*(1.-u),1.);
  }`

// Paired engine wakes, shells and all local impact strokes share one mesh.
// Only the live prefix of the artillery buffer is submitted to the GPU.
export function screenTrails(parent,pilots,events,compact,rate){
  const steps=compact?6:11
  const hits=screenHits(events,rate,compact)
  const stride=2*(steps+1),jets=pilots.length*stride*2
  const vertices=jets+4*hits.capacity
  const indices=[]
  const geo=new T.BufferGeometry()
  function buffer(name,components){
    const attr=new T.BufferAttribute(new Float32Array(vertices*components),components)
    attr.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,attr)
    return attr
  }
  const pos=buffer('position',3),tangent=buffer('tangent',3),wake=buffer('wake',4)
  function quad(k){
    indices.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  for(let i=0;i<jets;i+=stride){
    for(let j=0;j<steps;j++)quad(i+j*2)
  }
  const fixed=indices.length
  for(let i=jets;i<vertices;i+=4)quad(i)
  geo.setIndex(indices)
  const material=fxMaterial({vertex,fragment,blending:T.AdditiveBlending,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true})
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  mesh.name='Wingtip tracers and jet trails'
  mesh.renderOrder=10
  parent.add(mesh)
  const p=new T.Vector3(),q=new T.Quaternion(),dir=new T.Vector3()
  const point=new T.Vector3()
  function rail(i,at,heading,u,width,energy){
    pos.setXYZ(i,at.x,at.y,at.z).setXYZ(i+1,at.x,at.y,at.z)
    tangent.setXYZ(i,heading.x,heading.y,heading.z).setXYZ(i+1,heading.x,heading.y,heading.z)
    wake.setXYZW(i,u,-1,width,energy).setXYZW(i+1,u,1,width,energy)
  }
  let end=jets
  function line(a,b,width,energy,start=0,finish=1){
    dir.subVectors(b,a)
    rail(end,a,dir,start,width,energy)
    rail(end+2,b,dir,finish,width,energy)
    end+=4
  }
  function polygonVertex(i,v,r,s,tint,age){
    pos.setXYZ(i,v.x,v.y,v.z)
    tangent.setXYZ(i,tint.r,tint.g,tint.b)
    wake.setXYZW(i,r,s,age+2,1)
  }
  function face(a,b,c,d,inner,outer,turn,tint,age){
    polygonVertex(end,a,inner,turn,tint,age)
    polygonVertex(end+1,b,inner,turn,tint,age)
    polygonVertex(end+2,c,outer,turn,tint,age)
    polygonVertex(end+3,d,outer,turn,tint,age)
    end+=4
  }
  return function update(t){
    const previous=end
    end=jets
    for(let i=0;i<pilots.length;i++){
      const flyer=pilots[i],base=2*stride*i
      const color=flyer.left?-1:1,drive=flyer.throttle(t)
      for(let j=0;j<=steps;j++){
        const u=j/steps,time=t-.173*u/rate
        const power=flyer.throttle(time)
        flyer.sample(Math.max(flyer.launch,time),p,q)
        dir.set(-1,0,0).applyQuaternion(q)
        for(let wing=0;wing<2;wing++){
          point.set(-.549-.65*u*drive,0,(wing?1:-1)*.178).multiplyScalar(flyer.scale).applyQuaternion(q).add(p)
          const width=(.163-.083*u)*flyer.scale*power
          rail(base+stride*wing+j*2,point,dir,u,width,color*power)
        }
      }
    }
    hits.draw(t,line,face)
    mesh.visible=end>0
    geo.setDrawRange(0,fixed+(end-jets)*1.5)
    for(const attr of [pos,tangent,wake]){
      if(previous>end)attr.array.fill(0,end*attr.itemSize,previous*attr.itemSize)
      attr.needsUpdate=true
    }
  }
}
