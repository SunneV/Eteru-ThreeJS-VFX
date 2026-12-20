import * as T from 'three'
import {smooth} from './poseCurve.js'
import {fxMaterial} from '../core/material.js'
import {clipPeak} from './clips.js'

const samples=48

function brushMaterial(colors,seed,ink){
  return fxMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    fragmentChunks:['hash11_empower'],
    uniforms:{
      shade:{value:new T.Color(colors[0])},hue:{value:new T.Color(colors[1])},
      hot:{value:new T.Color(colors[2])},progress:{value:0},fade:{value:0},
      grain:{value:seed%71},ink:{value:ink?1:0}
    },
    vertex:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec2 coord;
      uniform vec3 hue,shade,hot;
      uniform float progress,fade,grain,ink;
      void main(){
        float x=coord.x, y=coord.y;
        float age=max(0.,progress-x);
        float fibre=y*86.+sin(13.*x+grain)*.45+sin(x*42.+y*4.)*.24;
        float noise=hash(floor(fibre)+grain);
        float taper=smoothstep(.0,.32,x)*(1.-smoothstep(.72,1.,x));
        float wear=smoothstep(.0,.75,age)*(.8+.3*sin(6.*x+noise*5.));
        float bristles=smoothstep(.1,.45,noise+.43*taper-.83*wear);
        float rim=smoothstep(.61,.99,y);
        float core=exp(-abs(y-.963)*120.);
        float density=smoothstep(.0,.23,y-.22*(1.-taper))*(bristles+.4*rim);
        vec3 pigment=mix(shade*.5,hue,clamp(rim+noise*.36-ink*.22,0.,1.));
        pigment=mix(pigment,hue*2.5,rim);
        vec3 color=mix(pigment,hot*4.,core);
        float alpha=fade*min(1.,density+.8*core)*(1.-smoothstep(.33,1.08,age));
        if(ink<0.)alpha*=smoothstep(.76,.985,y)*.56;
        gl_FragColor=vec4(color,alpha);
      }`
  })
}

// Store the historical cross-sections once. Only the leading edge is live.
// Rewind restores that edge before setting the new draw range.
function stroke(actor,motion,index,binding,colors,seed){
  const [a,b]=motion.at,peak=clipPeak(motion.clip)
  const start=a+(b-a)*(peak-.139),end=a+(b-a)*(peak+.139)
  const geometry=new T.BufferGeometry(),indices=[]
  const pos=new T.BufferAttribute(new Float32Array((samples+1)*6),3)
  const uv=new T.BufferAttribute(new Float32Array((samples+1)*4),2)
  const base=new T.Vector3(),tip=new T.Vector3(),point=new T.Vector3()
  for(let i=0;i<=samples;i++){
    const u=i/samples,v=i*2
    actor.sampleBlade(start+(end-start)*u,base,tip)
    base.toArray(pos.array,v*3)
    tip.toArray(pos.array,v*3+3)
    uv.setXY(v,u,0)
    uv.setXY(v+1,u,1)
    if(binding.strike){
      tip.fromArray(actor.sampleSocket(binding.socket,(start+(end-start)*u)*binding.previewDuration,binding.previewDuration))
      base.copy(tip);base.y-=.11*binding.scale
      base.toArray(pos.array,v*3);tip.toArray(pos.array,v*3+3)
    }
    if(i===samples/2)point.lerpVectors(base,tip,.86)
    if(i<samples)indices.push(v,v+1,v+2,v+2,v+1,v+3)
  }
  geometry.setAttribute('position',pos).setAttribute('uv',uv).setIndex(indices)
  const original=pos.array.slice()
  const mesh=new T.Mesh(geometry,brushMaterial(colors,seed+index,binding.ink))
  mesh.frustumCulled=false
  mesh.name='Blade sweep '+(index+1)
  mesh.renderOrder=5+index
  const uniforms=mesh.material.uniforms
  let last=-1
  function update(p){
    mesh.visible=p>start&&p<end+(end-start)*.92
    if(!mesh.visible)return
    const u=(p-start)/(end-start)
    const n=Math.min(samples,Math.ceil(u*samples))
    if(last>=0){
      const offset=last*6
      for(let i=offset;i<offset+6;i++)pos.array[i]=original[i]
    }
    if(u<1){
      if(binding.strike){
        tip.setFromMatrixPosition(actor.sockets[binding.socket].matrixWorld)
        base.copy(tip);base.y-=.11*binding.scale
        base.toArray(pos.array,6*n);tip.toArray(pos.array,6*n+3)
      }else{
        base.setFromMatrixPosition(actor.sockets.weapon_base.matrixWorld).toArray(pos.array,6*n)
        tip.setFromMatrixPosition(actor.sockets.weapon_tip.matrixWorld).toArray(pos.array,6*n+3)
      }
    }
    if(last>=0||u<1)pos.needsUpdate=true
    last=u<1?n:-1
    geometry.setDrawRange(0,n*6)
    uniforms.progress.value=u
    uniforms.fade.value=smooth(0,.15,u)*(1-smooth(1,1.92,u))
  }
  function path(f,width=.76){
    const u=T.MathUtils.clamp(f,0,1)*samples
    const a=6*Math.min(samples-1,Math.floor(u)),frac=u-a/6
    const read=i=>T.MathUtils.lerp(original[i],original[i+3],width)
    return [0,1,2].map(j=>T.MathUtils.lerp(read(a+j),read(a+j+6),frac))
  }
  return {mesh,point,update,start,end,path}
}

function splash(group,colors,seed,scale){
  const count=78,scratch=new T.Object3D()
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),count)
  const palette=colors.map(c=>new T.Color(c))
  const rays=[]
  for(let i=0;i<count;i++){
    const a=2.4*i+seed,b=Math.sin(11*i+seed),r=.6+.48*Math.cos(i*13.4)
    const ray=new T.Vector3(Math.cos(a)*r,b*.73,Math.sin(a)*r)
    const rotation=new T.Quaternion().setFromEuler(new T.Euler(i*2.1,Math.atan2(-ray.z,ray.x),Math.atan2(ray.y,Math.hypot(ray.x,ray.z)),'YZX'))
    rays.push({ray,rotation})
    mesh.setColorAt(i,palette[i%3])
  }
  mesh.frustumCulled=false
  mesh.name='Impact flecks'
  group.add(mesh)
  const glint=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:palette[2].clone().multiplyScalar(5)}))
  glint.rotation.z=.51
  group.add(glint)
  let lastAge
  return (point,age)=>{
    const u=age/.41
    mesh.visible=u>=0&&u<1
    glint.visible=age>=0&&age<.115
    if(!mesh.visible)return
    mesh.position.copy(point)
    glint.position.copy(point)
    glint.scale.set(1.48,.055,.055).multiplyScalar(scale*(1-smooth(.015,.115,age)))
    if(age===lastAge)return
    lastAge=age
    const speed=scale*(1-(1-u)**3)
    for(let i=0;i<count;i++){
      const {ray,rotation}=rays[i],size=scale*(1-u)*(.008+.012*(i%4))
      scratch.position.copy(ray).multiplyScalar(speed*1.72)
      scratch.position.y-=scale*.76*u*u
      scratch.quaternion.copy(rotation)
      scratch.scale.set(size*(2.5+5*(1-u)),size*.5,size*.72)
      scratch.updateMatrix()
      mesh.setMatrixAt(i,scratch.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

export function createSweep(actor,binding,s,group){
  const colors=binding.ink?['#090616','#f31a25','#ffe4c5']:s.colors
  const seed=s.seed??s.id??1
  const strokes=binding.rig.motions.map((m,i)=>stroke(actor,m,i,binding,colors,seed))
  for(const entry of strokes)group.add(entry.mesh)
  const burst=binding.ink||binding.combo||binding.strike||binding.scenario==='counter'?splash(group,colors,seed,binding.scale):null
  // The accent runs over the blade. The selected renderer still owns its
  // material, secondary strokes, impact particles and environmental response.
  if(!binding.ink&&!binding.combo&&!binding.strike)for(const {mesh} of strokes)mesh.material.uniforms.ink.value=-1
  const {events,scale}=binding
  const scar=new T.Mesh(new T.PlaneGeometry(1,1),brushMaterial(colors,seed,true))
  scar.rotation.x=-Math.PI/2
  scar.material.uniforms.progress.value=1
  scar.renderOrder=1
  group.add(scar)
  function update(p){
    for(const entry of strokes)entry.update(p)
    const i=events.findLastIndex(t=>p>=t)
    const point=strokes[Math.max(0,i)].point
    const age=i<0?-1:(p-events[i])*s.duration
    if(burst)burst(point,age)
    const width=scale*.36
    scar.visible=binding.ink&&age>=0&&age<.78
    if(scar.visible){
      scar.position.set((binding.position[0]+point.x)/2,.016,point.z/2)
      scar.scale.set(Math.abs(point.x-binding.position[0])*1.44,width*(1-.6*age),1)
      scar.material.uniforms.fade.value=.84*(1-smooth(.12,.78,age))
    }
    return {point,age,index:Math.max(i,0)}
  }
  const scaleFactor=scale*(s.size??1)
  const paths=strokes.map(({start,end,path},i)=>({
    start,end,at:events[i],
    sample(f,width){
      const [x,y,z]=path(f,width)
      return [x/(scaleFactor*s.girth),(y-s.height)/(scaleFactor*s.stretch),z/(scaleFactor*s.girth)]
    }
  }))
  return {update,point:strokes[0].point,points:strokes.map(stroke=>stroke.point),paths}
}
