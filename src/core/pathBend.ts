import {DataTexture,Euler,FloatType,Matrix4,Quaternion,RGBAFormat,Vector3} from 'three'
import {rawMotionPoint} from './creativeMotion.js'
import {pathRotation,tangentAt} from './pathFrame.js'
import {shaderMain} from './glsl/envelope.js'

const samples=128
const unit=new Vector3(1,1,1)

// Resample by metres. Every longitudinal slice needs the same amount of
// texture space even if the user's control points were very unevenly spaced.
export function bendTable(motion){
  const point=s=>rawMotionPoint(motion,[0,0,0],s)
  const steps=Math.max(samples,16*(motion.points.length-1))
  const distances=new Float64Array(steps+1)
  let prev=new Vector3(...point(0))
  for(let i=1;i<=steps;i++){
    const p=new Vector3(...point(i/steps))
    distances[i]=distances[i-1]+p.distanceTo(prev)
    prev=p
  }
  const length=Math.max(distances[steps],.0001)
  const data=new Float32Array(samples*3*4)
  const rotation=s=>new Euler(...pathRotation({...motion,frontAxis:'+Z'},point,s,tangentAt(point,s),0) as import('three').EulerTuple)
  const put=(row,i,p)=>p.toArray(data,(row*samples+i)*4)
  for(let i=0,j=1;i<samples;i++){
    const d=length*i/(samples-1)
    while(j<steps&&distances[j]<d)j++
    const f=(d-distances[j-1])/Math.max(1e-8,distances[j]-distances[j-1])
    const t=Math.min(1,(j-1+f)/steps)
    const basis=rotation(t)
    put(0,i,new Vector3(...point(t)))
    put(1,i,new Vector3(1,0,0).applyEuler(basis))
    put(2,i,new Vector3(0,1,0).applyEuler(basis))
  }
  return {length,data,rotation,distance(s){
    const u=s*steps,i=Math.min(steps-1,Math.floor(u))
    return distances[i]+(distances[i+1]-distances[i])*(u-i)
  }}
}

// Run after the emitter's vertex program, including procedural displacement,
// instances and animated beam length. Each vertex is unpacked in the moving
// tangent frame and reprojected at its own distance on the curve.
const bendShader=`
uniform sampler2D uBendPath;
uniform mat4 uBendLocal;
uniform mat4 uBendClip;
uniform vec3 uBendOffset;
uniform vec3 uBendDistance;
vec3 curveSample(float row, float a, float b, float weight){
  return mix(texture2D(uBendPath,vec2(a,row)).xyz,texture2D(uBendPath,vec2(b,row)).xyz,weight);
}
void main(){
  unbentVertex();
  vec4 p=uBendLocal*gl_Position;
  if(abs(p.w)<.00001)return;
  p.xyz/=p.w;
  float along=p.z;
  if(uBendDistance.z>.0001 && along<0.)along*=min(1.,uBendDistance.x/uBendDistance.z);
  float t=clamp((uBendDistance.x+along)/uBendDistance.y,0.,1.)*${samples-1}.0;
  float a=(floor(t)+.5)/${samples}.0, b=a+1./${samples}.0, w=fract(t);
  vec3 center=curveSample(1./6.,a,b,w);
  vec3 right=curveSample(.5,a,b,w);
  vec3 up=curveSample(5./6.,a,b,w);
  gl_Position=uBendClip*vec4(center+uBendOffset+p.x*right+p.y*up,1.);
}`

export function bendEmitter(node,motion){
  const texture=new DataTexture(null,samples,3,RGBAFormat,FloatType)
  // The curve owns this texture across material and detail-level changes.
  texture.userData.shared=true
  const local=new Matrix4(),clip=new Matrix4(),basis=new Matrix4()
  const offset=new Vector3(),distance=new Vector3(),pivot=new Vector3(),q=new Quaternion()
  const uniforms={uBendPath:{value:texture},uBendLocal:{value:local},uBendClip:{value:clip},
    uBendOffset:{value:offset},uBendDistance:{value:distance}}
  const bound=new WeakSet()
  let table,signature
  function prepare(m){
    const key=JSON.stringify(m.points)
    if(key===signature)return
    signature=key
    table=bendTable(m)
    texture.image.data=table.data
    texture.needsUpdate=true
  }
  prepare(motion)
  const meshes=new WeakSet()
  function bind(obj){
    if(!obj.geometry||!obj.material||meshes.has(obj))return
    meshes.add(obj)
    obj.frustumCulled=false
    const render=obj.onBeforeRender
    obj.onBeforeRender=function(renderer,scene,camera,...args){
      render.call(this,renderer,scene,camera,...args)
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(node.parent.matrixWorld)
      local.multiplyMatrices(clip,basis).invert()
    }
    for(const mat of [].concat(obj.material)){
      if(bound.has(mat)||mat.isRawShaderMaterial)continue
      bound.add(mat)
      const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
      mat.customProgramCacheKey=()=>key+'|spline-bend-1'
      mat.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer)
        if(!shaderMain.test(shader.vertexShader))return
        Object.assign(shader.uniforms,uniforms)
        shader.vertexShader=shader.vertexShader.replace(shaderMain,'void unbentVertex()')+bendShader
      }
      mat.needsUpdate=true
    }
  }
  node.traverse(bind)
  return {
    refresh(){node.traverse(bind)},
    update(m,pose,trailLength){
      prepare(m)
      const s=pose.pathPhase
      basis.compose(node.position,q.setFromEuler(table.rotation(s)),unit)
      offset.copy(node.position).sub(pivot.fromArray(pose.position))
      distance.set(table.distance(s),table.length,trailLength*Math.abs(node.scale.z))
    },
    dispose(){texture.dispose()}
  }
}
