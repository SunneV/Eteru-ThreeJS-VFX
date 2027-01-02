import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {ridge as glslRidge} from '../core/glsl/math.js'
import {fxMaterial} from '../core/material.js'
import {sat} from './plan.js'

const front=new T.Vector3(0,0,1)
const vertex=`
  varying vec2 p;
  void main(){
    p=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
function surface(colors,fragment,flavor=0,solid=false){
  return fxMaterial({
    uniforms:{low:{value:colors[0]},body:{value:colors[1]},edge:{value:colors[2]},core:{value:colors[3]},
      stamp:{value:0},gain:{value:1},flavor:{value:flavor}},
    vertex,fragment:`
      uniform vec3 low,body,edge,core;
      uniform float stamp,gain,flavor;
      varying vec2 p;
      ${glslRidge}
      `+fragment,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:solid?T.NormalBlending:T.AdditiveBlending
  })
}

// A swept blade and a traveling wave have distinct geometry. Both sample
// energy from the same material profile in normalized strip coordinates.
const ribbonFragment=`
 void main(){
   float u=p.x,v=p.y;
   float n=fbm(vec2(u*6.-stamp*2.7,v*3.+stamp*.57));
   float filament=sin(27.*v+7.*n+4.*u);
   float erosion=n*.49+.16*filament;
   float bodyMask=smoothstep(.02,.66,v+erosion-.24);
   float hot=ridge(v-.953,74.);
   float thin=ridge(v-.81-.05*n,110.);
   float curl=0.;
   if(flavor<.5){
     bodyMask*=smoothstep(.05,.4,n+v*.53);
     curl=.3*ridge(v-.34-.23*n,14.);
   }else if(flavor<1.5){
     bodyMask*=.18;
     curl=ridge(filament-.94,8.)*.68+ridge(v-.55-.3*sin(u*5.+stamp),52.)*.75;
   }else if(flavor<2.5){
     bodyMask*=.38;
     curl=.52*ridge(v-.5,34.)+.5*ridge(v-.23,60.);
   }else if(flavor<3.5){
     bodyMask*=.55+.45*step(.45,fract(u*19.+v*4.));
     curl=.38*ridge(fract(17.*u+v*5.)-.49,32.);
   }else if(flavor<4.5){
     bodyMask=.74*smoothstep(.18,.32,v+.14*filament);
     curl=ridge(v-.29-.12*n,68.);
   }else{
     bodyMask*=.42;
     curl=.72*ridge(v-.42-.21*sin(u*9.+stamp),58.);
   }
   float fade=smoothstep(0.,.09,u)*(1.-smoothstep(.952,1.,u));
   vec3 col=mix(low,body,smoothstep(.18,.89,v));
   col=mix(col,edge,smoothstep(.78,.97,v));
   col+=hot*core*2.+thin*edge*.73+curl*edge;
   float alpha=clamp(bodyMask+hot+.66*thin+curl,0.,1.);
   gl_FragColor=vec4(col,alpha*fade*gain*(1.-smoothstep(.97,1.,v)));
 }`

export function strip(group,colors,flavor,segments=40){
  const pos=new T.BufferAttribute(new Float32Array(6*(segments+1)),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(4*(segments+1)),2)
  const triangles=[]
  for(let i=0;i<=segments;i++){
    const a=2*i
    uv.setXY(a,i/segments,0);uv.setXY(a+1,i/segments,1)
    if(i<segments)triangles.push(a,a+2,a+1,a+1,a+2,a+3)
  }
  const geo=new T.BufferGeometry().setAttribute('position',pos).setAttribute('uv',uv).setIndex(triangles)
  const mat=surface(colors,ribbonFragment,flavor,flavor===4)
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=5
  mesh.visible=false
  group.add(mesh)
  const a=new T.Vector3(),b=new T.Vector3()
  // Anchors can move even while paused. Check the packed values on a
  // repeated timestamp rather than skipping the sample callback entirely.
  const data=pos.array
  let lastTime
  function same(v,i){
    return data[i]===Math.fround(v.x)&&data[i+1]===Math.fround(v.y)&&data[i+2]===Math.fround(v.z)
  }
  function draw(t,alpha,sample){
    mesh.visible=alpha>.001
    if(!mesh.visible)return
    mat.uniforms.stamp.value=t
    mat.uniforms.gain.value=alpha
    let changed=t!==lastTime
    for(let i=0;i<=segments;i++){
      sample(i/segments,a,b,i)
      if(!changed){
        if(same(a,i*6)&&same(b,i*6+3))continue
        changed=true
      }
      a.toArray(data,i*6)
      b.toArray(data,i*6+3)
    }
    if(changed)pos.needsUpdate=true
    lastTime=t
  }
  return {mesh,draw}
}

const sealFragment=`
  void main(){
    vec2 v=(p-.5)*2.;
    float d=length(v);
    if(d>1.) discard;
    float a=atan(v.y,v.x)+stamp;
    float s=6.2831853/6.;
    float hex=cos(floor(.5+a/s)*s-a)*d;
    float notches=step(.73,cos(a*42.))*smoothstep(.72,.74,d)*(1.-smoothstep(.85,.87,d));
    float inner=ridge(d-.53,98.)*.65+ridge(hex-.51,92.)*.83;
    float outer=ridge(d-.92,120.)+ridge(d-.89,105.)*.52+notches*.67;
    float flare=ridge(d-.9,14.)*.28+ridge(hex-.52,10.)*.24;
    if(flavor==1.){
      inner=0.;outer=ridge(d-.86,76.)+.47*ridge(d-.68,48.);
      flare=.32*ridge(d-.87,12.);
    }
    if(flavor==2.){
      vec2 cell=v*4.;
      vec2 r=vec2(1.,1.732);
      vec2 x=mod(cell,r)-r*.5,y=mod(cell+r*.5,r)-r*.5;
      vec2 h=abs(dot(x,x)<dot(y,y)?x:y);
      float dist=max(h.x,dot(h,vec2(.5,.866)));
      inner=ridge(dist-.5,57.)*.36;
      float wave=fract(stamp*1.65);
      flare=.22+.22*ridge(d-wave,20.);
      outer+=ridge(d-.96,75.);
    }
    float light=inner+outer;
    vec3 col=mix(body,edge,clamp(light,0.,1.))+core*pow(min(1.,light),3.)*.8;
    gl_FragColor=vec4(col,clamp(light+flare,0.,1.)*gain);
  }`

export function seal(group,colors,style=0,part?){
  const mat=surface(colors,sealFragment,style)
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  if(part)mesh.userData.renderPart=part
  mesh.visible=false
  mesh.renderOrder=4
  group.add(mesh)
  return (center,normal,radius,alpha,t?,width=1)=>{
    mesh.visible=alpha>.001&&radius>.001
    if(!mesh.visible){
      if(mat.uniforms.gain.value!==0){
        mesh.position.set(0,0,0)
        mesh.scale.setScalar(1)
        mesh.quaternion.identity()
        mat.uniforms.gain.value=mat.uniforms.stamp.value=0
      }
      return
    }
    mesh.position.copy(center)
    mesh.scale.set(radius*width,radius,1)
    mesh.quaternion.setFromUnitVectors(front,normal)
    mat.uniforms.gain.value=sat(alpha)
    mat.uniforms.stamp.value=t
  }
}

export function sparks(group,capacity){
  const mat=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),mat,capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.renderOrder=8
  mesh.count=0
  group.add(mesh)
  const matrix=new T.Matrix4(),rotation=new T.Quaternion(),scale=new T.Vector3()
  const col=new T.Color(),direction=new T.Vector3()
  function emit(p,dir,radius,length,color,power=1){
    if(power<.005||radius<.0001||mesh.count>=capacity)return
    rotation.setFromUnitVectors(front,direction.copy(dir).normalize())
    matrix.compose(p,rotation,scale.set(radius,radius,length))
    mesh.setMatrixAt(mesh.count,matrix)
    mesh.setColorAt(mesh.count++,col.copy(color).multiplyScalar(power))
  }
  return {emit,clear(){mesh.count=0},flush(){
    mesh.visible=mesh.count>0
    if(!mesh.count)return
    uploadPrefix(mesh.instanceMatrix,mesh.count)
    uploadPrefix(mesh.instanceColor,mesh.count)
  }}
}
