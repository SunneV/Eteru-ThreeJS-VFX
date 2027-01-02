import type {
  BufferGeometry, InstancedBufferGeometry, InstancedMesh, Material, MeshStandardMaterial,
  Object3D, ShaderMaterial, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute,
  InstancedBufferAttribute, MeshToonMaterial, MeshBasicMaterial
} from 'three'

/** Shared event exposed by textures, meshes, materials and geometries. */
export interface DisposeSource {
  addEventListener(event:'dispose',listener:()=>void):void
}

// A scene traversal can visit groups, lights and renderables. These capabilities
// are optional. Inspect the flags or the attribute before using it on a new node.
// Array-backed and interleaved attributes share accessors, but have different
// upload handles. Custom instanced shaders also expose a divisor on the buffer.
type InterleavedData=InterleavedBuffer & {readonly isInstancedInterleavedBuffer?:boolean}
type InstanceFlags=Partial<Pick<InstancedBufferAttribute,'isInstancedBufferAttribute'|'meshPerAttribute'>>
export type RenderAttribute=InstanceFlags & (
  | BufferAttribute & {data?:InterleavedData}
  | InterleavedBufferAttribute & {data:InterleavedData} &
    Partial<Pick<BufferAttribute,'version'|'usage'|'clearUpdateRanges'|'addUpdateRange'|'updateRanges'>>
)
type RenderGeometry=BufferGeometry<Record<string,RenderAttribute>> &
  Partial<Pick<InstancedBufferGeometry,'instanceCount'|'isInstancedBufferGeometry'>> &
  {parameters?:{radius?:number,radialSegments?:number,tubularSegments?:number}}
type SurfaceMaterial=Material &
  Partial<Pick<MeshBasicMaterial,'isMeshBasicMaterial'>> &
  Partial<Pick<MeshToonMaterial,'gradientMap'>> &
  Partial<Pick<ShaderMaterial,'uniforms'|'vertexShader'|'fragmentShader'|'defines'|'isShaderMaterial'|'lights'>> &
  Partial<Pick<MeshStandardMaterial,'color'|'emissive'|'map'|'roughness'|'metalness'|'emissiveIntensity'|'emissiveMap'>>
export interface RenderNode extends Object3D, Partial<Pick<InstancedMesh,
  'isInstancedMesh'|'instanceMatrix'|'instanceColor'|'getMatrixAt'|'setMatrixAt'|'getColorAt'|'count'>> {
  geometry?:RenderGeometry
  isBone?:boolean
  material?:SurfaceMaterial
  intensity?:number
  isMesh?:boolean
  isLine?:boolean
  isSprite?:boolean
  isPoints?:boolean
  isPointLight?:boolean
}
