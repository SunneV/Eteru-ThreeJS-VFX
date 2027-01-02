import {Color} from 'three'
import {shaderMain} from './glsl/envelope.js'

// A material can be reached through several nested compositions. Keep a single
// uniform and one factor per layer, including after a cached LOD is restored.
const opacityByMaterial=new WeakMap()
function opacityState(mat){
  let state=opacityByMaterial.get(mat)
  if(state){
    // A cached material may be edited between two independent bindings.
    // Reuse the compiled wrapper while sampling the new base opacity.
    if(!state.factors.size){
      state.base=mat.opacity??1
      state.transparent=mat.transparent
    }
    return state
  }
  const opacity={value:1}
  state={opacity,base:mat.opacity??1,transparent:mat.transparent,factors:new Map()}
  if(mat.isShaderMaterial){
    const old=mat.uniforms.uLayerOpacity
    if(!old){
      const output=mat.premultipliedAlpha?'gl_FragColor':'gl_FragColor.a'
      mat.fragmentShader='uniform float uLayerOpacity;\n'+
        mat.fragmentShader.replace(shaderMain,'void drawLayerSurface()')+
        '\nvoid main(){drawLayerSurface();'+output+'*=uLayerOpacity;}'
    }
    const uniform=old?{get value(){return old.value*opacity.value}}:opacity
    mat.uniforms={...mat.uniforms,uLayerOpacity:uniform}
    mat.needsUpdate=true
  }
  opacityByMaterial.set(mat,state)
  return state
}

function applyOpacity(mat,layer,value){
  const state=opacityState(mat)
  if(value===null)state.factors.delete(layer)
  else state.factors.set(layer,value)
  let alpha=1
  for(const factor of state.factors.values())alpha*=factor
  state.opacity.value=alpha
  if(!mat.isShaderMaterial)mat.opacity=state.base*alpha
  // Opaque draws must return to the depth-sorted opaque pass after the fade.
  const blend=state.transparent||alpha<.999
  if(mat.transparent!==blend){mat.transparent=blend;mat.needsUpdate=true}
}

export function bindEnvelopeTree(rootGroup,basePalette?){
  const materials=new Set(),bindings=[]
  const slots=new WeakMap()
  let palette,lastPower=1,lastPaletteKey=''
  function bindColor(color){
    if(!color?.isColor||palette.length!==3)return
    // A cached color may already contain the animated value. Remember the
    // original palette slot through refreshes without retaining old meshes.
    const known=slots.get(color)
    if(known!==undefined){
      bindings.push({color,index:known})
      return
    }
    let best=-1,distance=.06
    for(const [index,base] of palette.entries()){
      const d=Math.hypot(color.r-base.r,color.g-base.g,color.b-base.b)
      if(d<distance){distance=d;best=index}
    }
    if(best>=0){
      slots.set(color,best)
      bindings.push({color,index:best})
    }
  }
  function dispose(){
    for(const mat of materials)applyOpacity(mat,rootGroup,null)
    materials.clear()
    bindings.length=0
  }
  function refresh(colors=basePalette){
    const previous=new Set(materials)
    materials.clear()
    bindings.length=0
    palette=(colors??[]).map(h=>new Color(h))
    lastPaletteKey=''
    rootGroup.traverse(obj=>{
      if(!obj.material)return
      for(const mat of [].concat(obj.material)){
        if(!mat||materials.has(mat))continue
        materials.add(mat)
        if(!previous.delete(mat))applyOpacity(mat,rootGroup,lastPower)
        if(mat.isShaderMaterial){
          for(const u of Object.values<import('three').IUniform>(mat.uniforms))bindColor(u?.value)
        }else bindColor(mat.color)
      }
    })
    for(const mat of previous)applyOpacity(mat,rootGroup,null)
  }
  refresh(basePalette)
  return {
    refresh,dispose,
    setAlpha(alpha){
      const a=Math.max(0,Math.min(1,alpha))
      if(a===lastPower)return
      lastPower=a
      for(const mat of materials)applyOpacity(mat,rootGroup,a)
    },
    setPalette(cols){
      if(!bindings.length||!Array.isArray(cols)||cols.length<3)return
      const key=cols.join(',')
      if(key===lastPaletteKey)return
      lastPaletteKey=key
      for(const {color,index} of bindings)color.set(cols[index])
    }
  }
}
