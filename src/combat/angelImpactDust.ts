import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {fxMaterial} from '../core/material.js'
import {stream,smooth} from './plan.js'

const tau = Math.PI*2

// Cracks start at the crater lip and fork while the pressure front passes.
// Two ribbon edges per sample carry both the charred margin and hot seam.
function fractures(root,uniforms,compact){
  const vertices=[],coords=[],triangles=[]
  const random=stream(3621,11)
  function fissure(start,angle,length,width,count){
    const path=[start]
    for(let i=1;i<=count;i++){
      const turn=angle+(random()-.5)*1.5
      const step=length/count*(.55+random()*.9)
      const [x,z]=path.at(-1)
      path.push([x+step*Math.cos(turn),z+step*Math.sin(turn)])
    }
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(count,i+1)]
      const dx=b[0]-a[0],dz=b[1]-a[1]
      const w=width*(.72+random()*.5)*(1-.94*i/count)/Math.max(.0001,Math.hypot(dx,dz))
      const n=vertices.length/3,reach=Math.hypot(x,z)
      vertices.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w)
      coords.push(-1,reach,1,reach)
      if(i)triangles.push(n-2,n-1,n,n-1,n+1,n)
    }
    return path
  }
  const count=compact?10:17
  for(let i=0;i<count;i++){
    const a=tau*(i+.58*random())/count
    const path=fissure([.21*Math.cos(a),.21*Math.sin(a)],a,.38+.39*random(),.013,11)
    for(const j of [3,6])fissure(path[j],a+(j===3?-.79:.68),.14+random()*.1,.0065,5)
  }
  const geo=new T.BufferGeometry().setIndex(triangles)
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  const mat=fxMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertex:`varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`uniform float phase,front;
      uniform vec3 amber,hot;
      varying vec2 v;
      void main(){
        float exposed=1.-smoothstep(front-.07,front+.02,v.y);
        float heat=1.-smoothstep(.26,.87,phase);
        float glow=exp(-abs(v.x)*4.3)*(1.12-.63*v.y)*heat;
        float burst=exp(-abs(v.y-front+.085)*14.);
        vec3 col=vec3(.023,.013,.008)+amber*glow*1.7+hot*glow*burst*1.8;
        float fade=(1.-smoothstep(.71,1.,phase))*exposed;
        gl_FragColor=vec4(col,fade*(1.-smoothstep(.69,1.,abs(v.x))));
      }`})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Forked ground fissures'
  mesh.renderOrder=2
  mesh.position.y=.006
  root.add(mesh)
  return mesh
}

// A single instanced pass, tightly cropped around the rolling dust bank.
// Grain is evaluated in the local puff frame, independent of camera motion.
function dustBank(root,uniforms,capacity){
  const random=stream(3621,12)
  const seeds=new Float32Array(capacity*4)
  for(let i=0;i<capacity;i++)seeds.set([i*2.39996,random(),random(),random()],i*4)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3))
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  geo.setIndex([0,1,2,2,1,3])
  const mat=fxMaterial({uniforms,transparent:true,depthWrite:false,fragmentChunks:['hash21_a','noise2d'],
    vertex:`attribute vec4 seed;
      uniform float phase,reach;
      varying vec2 cloudUv;
      varying vec2 life;
      void main(){
        float t=clamp((phase-.026-.17*seed.y)/(.66+.19*seed.w),0.,1.);
        float wave=1.-pow(1.-t,4.);
        float r=reach*(.16+wave*(.31+.46*seed.z));
        float a=seed.x+.11*t;
        float size=reach*(.11+.18*seed.y)*(.24+1.12*sqrt(t));
        vec3 p=vec3(cos(a)*r,.06+size*(.07+.45*t*seed.w),sin(a)*r);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=position.xy*vec2(1.39,.86)*size;
        gl_Position=projectionMatrix*mv;
        cloudUv=position.xy*2.;
        life=vec2(t,seed.z);
      }`,
    fragment:`varying vec2 cloudUv;
      varying vec2 life;
      uniform vec3 amber;
      void main(){
        float t=life.x;
        vec2 q=cloudUv;
        float n=noise(q*3.1+life.y*39.-vec2(0.,2.8*t));
        n+=.46*noise(q*7.+life.y*21.+t);
        n+=.23*noise(q*14.+life.y*45.-t*2.);
        float density=1.-smoothstep(.18,.95,dot(q,q)+.55-.61*n);
        float alpha=density*smoothstep(.0,.11,t)*(1.-smoothstep(.27,1.,t));
        vec3 warm=mix(vec3(.092,.063,.048),vec3(.51,.37,.22),clamp(n*.7+.11*q.y,0.,1.));
        warm+=amber*exp(-7.*t)*(.35+n);
        gl_FragColor=vec4(warm,.49*alpha);
      }`})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Expanding dust bank'
  mesh.renderOrder=4
  mesh.frustumCulled=false
  root.add(mesh)
  return mesh
}

// Sample a ballistic arc, then a smaller rebound and a friction-limited slide.
// The same initial conditions reproduce every shard after a random seek.
function stones(root,uniforms,capacity){
  const random=stream(3621,13)
  const fragments=Array.from({length:capacity},(_,i)=>{
    const a=i*2.39996+random()*.43
    return {x:Math.cos(a),z:Math.sin(a),radius:.15+.21*random(),range:.21+.64*random(),
      height:.41+.59*random(),width:.55+.83*random(),tilt:random()*tau,spin:(random()-.5)*16,
      size:i%5===0?.033+.018*random():.008+.017*random()}
  })
  const geometry=new T.IcosahedronGeometry(1,0)
  const material=new T.MeshStandardMaterial({roughness:.97,flatShading:true})
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.name='Ejected basalt'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  const pose=new T.Object3D(),tone=new T.Color()
  fragments.forEach((f,i)=>mesh.setColorAt(i,tone.setRGB(.19,.132,.093).multiplyScalar(.64+.36*f.width)))
  root.add(mesh)
  return function sample(phase,reach,duration,fraction){
    mesh.visible=phase>0&&phase<.97
    if(!mesh.visible)return
    mesh.count=Math.ceil(capacity*fraction)
    material.emissive.copy(uniforms.amber.value).multiplyScalar(.28*Math.exp(-phase*8))
    for(let i=0;i<mesh.count;i++){
      const f=fragments[i]
      const t=Math.max(0,(phase-.26*f.radius)*duration)
      const flight=duration*.72*f.height
      const air=Math.min(t,flight),ground=t-air
      const bounce=Math.max(0,ground*(flight*.16-ground))
      const y=7.6*(air*(flight-air)+bounce)
      const dist=reach*(f.radius+f.range*(air+.1*(1-Math.exp(-ground*8))))
      const size=reach*f.size*smooth(t/.032)*(1-smooth((phase-.72)/.25))
      pose.position.set(f.x*dist,y+size*.28,f.z*dist)
      pose.rotation.set(f.tilt+f.spin*air,f.tilt*.34+air*4,1.3*f.tilt-f.spin*(air+.13*ground))
      pose.scale.set(size*f.width,size*.44,size*1.22)
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
    }
    uploadPrefix(mesh.instanceMatrix,mesh.count)
  }
}

export function createAngelDebris(root,uniforms,compact){
  const cracks=fractures(root,uniforms,compact)
  const budget=compact?23:51
  const dust=dustBank(root,uniforms,budget)
  const scatter=stones(root,uniforms,compact?37:94)
  return (phase,reach,duration,fraction)=>{
    cracks.visible=phase>0
    cracks.scale.set(reach,1,reach)
    dust.visible=phase>.026
    dust.geometry.instanceCount=Math.ceil(budget*fraction)
    scatter(phase,reach,duration,fraction)
  }
}
