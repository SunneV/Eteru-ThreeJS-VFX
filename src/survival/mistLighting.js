import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {uploadPrefix} from '../combat/uploads.js'
import {createMistSplat} from './mistSources.js'

const limits=[24,48,96]
const vertex=`
  uniform float layers,span;
  uniform vec2 uOrigin;
  attribute vec4 bounds,radiance;
  varying vec2 offset;
  varying vec4 emission;
  void main(){
    offset=uv*2.-1.;
    emission=radiance;
    vec2 p=(bounds.xy-uOrigin+offset*bounds.z)/span;
    gl_Position=vec4(p.x*2.,(p.y+.5+bounds.w)*2./layers-1.,0.,1.);
  }`
const fragment=`
  uniform float cells;
  varying vec2 offset;
  varying vec4 emission;
  void main(){
    if(floor(gl_FragCoord.y/cells)!=emission.w)discard;
    float d=dot(offset,offset);
    float falloff=max(0.,1.-d);
    gl_FragColor=vec4(emission.rgb*(falloff*falloff)/(1.+d),0.);
  }`

// Add all lights in a single draw. Their color travels through the same
// depth-limited volume integral as the mist, never over the HUD or in air
// that an impact just cleared. No light lives beyond its display frame.
export function createMistLighting(heights,uniforms,target){
  const geometry=createMistSplat(limits[2]*heights.length,['bounds','radiance'])
  const {bounds,radiance}=geometry.attributes
  const material=fxMaterial({
    uniforms,vertex,fragment,colorspace:false,depthTest:false,depthWrite:false,
    transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendEquation:T.AddEquation
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  const color=new T.Color()
  const enabled={value:0}
  let count=0,limit=limits[2]

  function emitLight(x,y,z,radius,hexColor,intensity=1){
    if(count>=limit||radius<=0||intensity<=0||!Number.isFinite(x+y+z+radius+intensity))return
    const r=Math.min(uniforms.span.value*.5,radius)
    if(y-r>heights[heights.length-1]||y+r<heights[0])return
    if(hexColor==null)return
    color.set(hexColor)
    if(!Number.isFinite(color.r+color.g+color.b))return
    count++
    for(let i=0;i<heights.length;i++){
      const d=(y-heights[i])/r
      const area=1-d*d
      if(area<=0)continue
      const weight=area*area*Math.min(4,intensity)
      const k=geometry.instanceCount++
      bounds.setXYZW(k,x,z,r*Math.sqrt(area),i)
      radiance.setXYZW(k,weight*color.r,weight*color.g,weight*color.b,i)
    }
  }

  function flush(renderer,camera){
    enabled.value=geometry.instanceCount>0?1:0
    if(enabled.value){
      uploadPrefix(bounds,geometry.instanceCount)
      uploadPrefix(radiance,geometry.instanceCount)
      renderer.setRenderTarget(target)
      renderer.clear(true,false,false)
      renderer.render(mesh,camera)
    }
    count=geometry.instanceCount=0
  }

  function reset(){
    count=geometry.instanceCount=enabled.value=0
  }
  return {
    uniforms:{mistLights:{value:target.texture},lightsOn:enabled},emitLight,flush,reset,
    setLod(level){limit=limits[level]},
    get pending(){return count>0||enabled.value>0},
    dispose(){geometry.dispose();material.dispose()}
  }
}
