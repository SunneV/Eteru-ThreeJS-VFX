import {needsNeighbours,vertexTable} from './normals.js'
import {Color,FloatType,NearestFilter,Points,Scene,WebGLRenderTarget} from 'three'
import {strokeMaterial} from '../strips/pigment.js'
import {lightMaterial} from './light.js'
import {lightFootprint} from './footprint.js'
import {vertexMaterial} from './shaders.js'

function carrier(object,geometry,material){
  type Carrier=Points & {isInstancedMesh?:boolean} & Partial<Pick<import('three').InstancedMesh,
    'instanceMatrix'|'instanceColor'|'morphTexture'>>
  const node:Carrier=new Points(geometry,material)
  node.frustumCulled=node.matrixAutoUpdate=node.matrixWorldAutoUpdate=false
  if(object.isInstancedMesh){
    node.isInstancedMesh=true
    node.instanceMatrix=object.instanceMatrix
    node.instanceColor=object.instanceColor
    node.morphTexture=object.morphTexture
  }
  return node
}

export function vertexReader(renderer,camera,items){
  if(!renderer?.extensions.has('EXT_color_buffer_float')||!camera)
    throw Error('Shader geometry needs a WebGL 2 renderer with float buffers and a camera')
  const scene=new Scene(),rows=[]
  let total=0
  for(const item of items){
    const {object,geometry,count,material}=item
    const n=geometry.attributes.position.count
    const adjacent=needsNeighbours(material)
    const source=item.strips?strokeMaterial(material,geometry):lightMaterial(material,item.mode)
    const mat=vertexMaterial(item.volume?source:lightFootprint(source),total,n,adjacent,item.volume)
    const points=carrier(object,vertexTable(item,adjacent),mat)
    scene.add(points)
    rows.push({points,item,adjacent})
    item.offset=total
    total+=count*n/(item.packets??1)
  }
  const w=Math.min(total,2048),h=Math.ceil(total/w)
  if(h>renderer.capabilities.maxTextureSize||total>4e6)throw Error('Too many vertices in one shader batch')
  const target=new WebGLRenderTarget(w,h,{type:FloatType,depthBuffer:false,count:2,
    magFilter:NearestFilter,minFilter:NearestFilter})
  const colors=new Float32Array(w*h*4),world=new Float32Array(w*h*4)
  const paint=rows.some(r=>r.adjacent)?target.clone():null
  for(const {points} of rows){
    points.material.uniforms.rbDimensions.value.set(w,h)
  }
  const black=new Color(0)
  function read(){
    const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),clear=renderer.getClearColor(new Color())
    try{
      camera.updateWorldMatrix(true,false)
      for(const {points,item} of rows){
        points.visible=item.visible
        if(!points.visible)continue
        const src=item.object
        points.count=item.active/(item.packets??1)
        if(points.geometry.isInstancedBufferGeometry)points.geometry.instanceCount=points.count
        points.material.uniforms.rbField.value=null
        points.matrixWorld.copy(src.matrixWorld)
        points.material.uniforms.rbToWorld.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      }
      renderer.setRenderTarget(target)
      renderer.setClearColor(black,0)
      renderer.clear()
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,w,h,world,undefined,1)
      if(paint){
        for(const {points,adjacent} of rows)if(adjacent)points.material.uniforms.rbField.value=target.textures[1]
        renderer.setRenderTarget(paint)
        renderer.clear()
        renderer.render(scene,camera)
      }
      renderer.readRenderTargetPixels(paint??target,0,0,w,h,colors,undefined,0)
      return {world,colors}
    }finally{
      renderer.setRenderTarget(old)
      renderer.setClearColor(clear,alpha)
    }
  }
  return {read,dispose(){
    for(const {points} of rows){
      points.material.dispose()
      const g=points.geometry
      for(const key in g.attributes)if(key!=='rbAdjacent')g.deleteAttribute(key)
      g.dispose()
    }
    paint?.dispose()
    target.dispose()
  }}
}
