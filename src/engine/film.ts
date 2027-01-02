import type {FilmFrame} from '../core/frameTypes.js'
import {lookOf} from '../core/registry.js'
import {inkDown,illustration} from './illustration.js'
import {sampleTime} from './clock.js'
import {contacts} from './events/index.js'
import {reduceLight,smoothEdges,finalGrade} from './filmShaders.js'
import {overwrite} from './overwrite.js'
import {particlePass} from './particleDepth.js'
import * as T from 'three'

// Older project files may specify the fire category or stacked flame layer
// without the element and look metadata used by current presets.
const legacyFireCategory=8
function heatStrength(s,look){
  if(look.steady||s.shieldMode==='still')return 0
  const fiery=s.element==='Fire'||look.fiery||s.fieryFilm||s.cat===legacyFireCategory||s.mods?.includes('flame')
  return (fiery?1:.22)*(s.heat??1)
}

// The depth lens, heat distortion and ink highlights also sample the
// light pyramid. A zero bloom slider alone cannot disable those passes.
function reductionLevels(a,flat,ink,eco,alpha){
  if(!alpha&&(a.fadeBlack.value>=1||a.whiteout.value>=1))return 0
  if(!ink&&a.glare.value===0&&a.hot.value===0&&(flat||eco||alpha||a.lensBlur.value===0))return 0
  return flat?1:ink?(eco?2:3):eco?2:4
}

// Light stays linear through all passes. Keep highlights above 1.0 until
// the last pass so sparks and filaments can light adjacent pixels.
export function createFilm(renderer){
  const half=renderer.extensions?.has('EXT_color_buffer_float')||renderer.extensions?.has('EXT_color_buffer_half_float')
  const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{
    type:half?T.HalfFloatType:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer,stencilBuffer:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
  })
  const frame=target(true),levels=Array.from({length:4},()=>target())
  frame.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const particles=particlePass(renderer,frame)
  const dims=new T.Vector2(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const u=value=>({value})
  const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({
    vertexShader:`varying vec2 screenUV;
      void main(){screenUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:'varying vec2 screenUV;\n'+fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending
  })
  const reduction=()=>({image:u(null),inv:u(new T.Vector2()),threshold:u(.62)})
  const down=pass(reduction(),reduceLight)
  const inkReduce=pass(reduction(),inkDown)
  const edges=pass({image:u(null),inv:u(new T.Vector2())},smoothEdges)
  let clean
  const quad=new T.Mesh(geo,down)
  quad.frustumCulled=false
  // Each compiled pass owns its mutable parameters. Only render target
  // textures are shared, so tuning one look cannot affect a different one.
  const grade=()=>({
    image:u(frame.texture),zScene:u(frame.depthTexture),impactRay:u(new T.Vector3()),ripple:u(new T.Vector4()),
    planes:u(new T.Vector3()),resolve:u(1),air:u(0),lensBlur:u(0),
    m1:u(levels[0].texture),m2:u(levels[1].texture),m3:u(levels[2].texture),m4:u(levels[3].texture),
    inv:u(new T.Vector2()),exposure:u(1),glare:u(.75),hot:u(0),phase:u(0),alphaMode:u(0),mode:u(0),
    impact:u(0),rush:u(0),hush:u(0),shaft:u(0),fringe:u(0),softness:u(0),facets:u(0),sat:u(1),grade:u(1),vignette:u(1),
    outline:u(0),bands:u(5),economy:u(0),whiteout:u(0),bloomSpike:u(0),exposureBoost:u(1),
    impactInk:u(0),inkFlip:u(0),fadeBlack:u(0)
  })
  const pen=()=>({...grade(),anchor:u(new T.Vector2(.5,.5)),accent:u(new T.Color())})
  const final=pass({...grade(),pixelCenters:u(false)},finalGrade)
  const inkPass=pass(pen(),illustration(true))
  const cartoon=pass(pen(),illustration(false))
  const point=new T.Vector3(),center=new T.Vector3()
  function projectContact(s,camera,strike){
    point.fromArray(strike).multiplyScalar((s.scale??1)*(s.size??1))
    point.x*=s.girth??1
    point.z*=s.girth??1
    point.y*=s.stretch??1
    point.y+=s.height??0
    point.project(camera)
    return point.z>=-1&&point.z<=1&&Math.abs(point.x)<1.07&&Math.abs(point.y)<1.07
  }
  function placeAccent(pen,s,camera,elapsed,impact){
    const accent=pen.accent.value,anchor=pen.anchor.value
    accent.set(s.colors?.[1]??0x8ac7ff).convertLinearToSRGB()
    anchor.set(.5,.5)
    if(impact<=.001)return
    const duration=s.duration||1
    const p=(s.repeat??s.loop)?elapsed%duration/duration:Math.min(1,elapsed/duration)
    let strike
    for(const ev of contacts(s))if(ev.at<=p&&ev.point)strike=ev.point
    strike??=s.cine?.focus
    if(!strike)return
    if(projectContact(s,camera,strike))
      anchor.set(.5+point.x*.5,.5+point.y*.5)
  }
  function reduce(prev,material,passes,flat,ink){
    quad.material=material
    const filter=material.uniforms,step=flat?4:2,spread=ink?.72:1
    // Each level overwrites a depthless target with one opaque triangle.
    const clear=renderer.autoClear
    try{
      renderer.autoClear=false
      for(let i=0;i<passes;i++){
        const level=levels[i]
        level.setSize(Math.max(1,Math.floor(prev.width/step)),Math.max(1,Math.floor(prev.height/step)))
        filter.image.value=prev.texture
        filter.inv.value.set(spread/prev.width,spread/prev.height)
        filter.threshold.value=i===0?(half?.64:.52):0
        renderer.setRenderTarget(level)
        overwrite(renderer)
        renderer.render(quad,cam)
        prev=level
      }
    }finally{renderer.autoClear=clear}
  }
  function smooth(prev){
    clean??=target()
    clean.setSize(prev.width,prev.height)
    edges.uniforms.image.value=prev.texture
    edges.uniforms.inv.value.set(1/prev.width,1/prev.height)
    quad.material=edges
    renderer.setRenderTarget(clean)
    renderer.render(quad,cam)
    return clean
  }
  // alpha: true for a picture with alpha, 'black' for the same effect over
  // black, without what a camera adds to the whole picture.
  function draw(scene,camera,t,s,alpha:boolean|'black'=false,impact=0,rush=0,post:FilmFrame={},atmosphere?){
    const black=alpha==='black'
    if(black)alpha=false
    renderer.getDrawingBufferSize(dims)
    const w=dims.x,h=dims.y
    frame.setSize(w,h)
    renderer.setRenderTarget(frame)
    particles.render(scene,camera,s.soft)
    let prev=atmosphere?.apply(frame,camera)??frame
    if(post.smooth&&!alpha&&s.quality!=='eco')prev=smooth(prev)
    const flat=s.style==='cartoon'||s.style==='toon',ink=s.style==='ink'
    const illustrated=flat||ink,eco=s.quality==='eco'
    const output=flat?cartoon:ink?inkPass:final
    const a=output.uniforms
    if(!illustrated)a.pixelCenters.value=!!post.pixelCenters
    a.image.value=prev.texture
    a.inv.value.set(1/w,1/h);a.exposure.value=(s.exposure??1)*(post.exposureBoost??1);a.glare.value=(s.bloom??.75)+(post.bloomSpike??0)
    a.whiteout.value=black?0:post.whiteout??0
    a.bloomSpike.value=post.bloomSpike??0
    a.exposureBoost.value=post.exposureBoost??1
    a.impactInk.value=black?0:post.impactInk??0
    a.inkFlip.value=post.inkFlip??0
    a.fadeBlack.value=black?0:post.fadeBlack??0
    a.economy.value=+eco
    a.planes.value.set(camera.near,camera.far,Math.max(3,Math.hypot(camera.position.x,camera.position.y-2.25,camera.position.z)))
    a.resolve.value=s.resolve??.94
    a.air.value=s.air??.65
    a.lensBlur.value=s.lensBlur??.74
    a.mode.value=ink?4:flat?3:({natural:1,stylized:2})[s.style]||0
    const look=lookOf(s)
    a.hot.value=heatStrength(s,look)
    const passes=reductionLevels(a,flat,ink,eco,alpha)
    if(passes)reduce(prev,illustrated?inkReduce:down,passes,flat,ink)
    for(let i=0;i<4;i++)a['m'+(i+1)].value=passes?levels[Math.min(i,passes-1)].texture:null
    a.impact.value=impact
    a.hush.value=alpha||black?0:post.hush??0
    a.shaft.value=black?0:post.shaft??0
    a.rush.value=rush
    a.impactRay.value.set(.5,.5,0)
    // The rays need to know where the light stands also when nothing smears.
    const smear=Math.max(post.blur??0,(post.shaft??0)>.001?.002:0)
    if(smear>.001&&post.contact&&projectContact(s,camera,post.contact))
      a.impactRay.value.set(.5+point.x*.5,.5+point.y*.5,smear)
    a.ripple.value.set(.5,.5,0,0)
    if(post.ripple?.power>.0004&&!alpha&&!black&&projectContact(s,camera,post.ripple.at)){
      // Metres of the front turn into heights of the picture at that distance.
      const far=camera.position.distanceTo(center.fromArray(post.ripple.at).multiplyScalar((s.scale??1)*(s.size??1)))
      const wide=post.ripple.radius*(s.scale??1)*(s.size??1)*camera.projectionMatrix.elements[5]/(2*Math.max(1,far))
      // Bent further than its front is wide, the picture folds: seen from afar a ring
      // would be a ball of glass. `even` keeps it a ring from any distance.
      a.ripple.value.set(.5+point.x*.5,.5+point.y*.5,wide,post.ripple.even?Math.min(post.ripple.power,.42*(.022+.085*wide)):post.ripple.power)
    }
    a.fringe.value=(s.fringe??0)+.33*impact
    a.softness.value=s.softness??0
    a.facets.value=s.facets??0
    a.sat.value=s.saturation??1
    a.grade.value=s.contrast??1
    a.outline.value=s.outline??(a.mode.value>1?1:0)
    a.bands.value=s.levels??5
    a.vignette.value=black?0:s.vignette??1
    a.phase.value=t;a.alphaMode.value=alpha?1:0
    if(illustrated){
      const seconds=sampleTime(s,Math.max(0,t*(s.energy??1)*(s.rate??1)))
      a.phase.value=seconds
      placeAccent(a,s,camera,seconds,impact)
    }
    if(look.cycle&&s.loop){
      const seconds=t*(s.energy??1)*(s.rate??1)
      a.phase.value=Math.sin(2*Math.PI*(illustrated?sampleTime(s,seconds):seconds)/s.duration)
    }
    quad.material=output
    renderer.setRenderTarget(null)
    renderer.render(quad,cam)
  }
  function dispose(){
    particles.dispose()
    clean?.dispose()
    for(const obj of [geo,frame,...levels,edges,down,inkReduce,final,cartoon,inkPass])obj.dispose()
  }
  function prepare(group,camera,scene,sample?){
    const previous=renderer.getRenderTarget()
    const clear=renderer.autoClear
    // Linked shaders can still stall on the first draw with a particular
    // vertex layout and HDR target. An optional one-pixel sample warms that
    // path after presentation, without a second framebuffer or a full clear.
    const viewport=sample&&frame.viewport.clone()
    try{
      if(sample)frame.viewport.set(0,0,1,1)
      renderer.setRenderTarget(frame)
      renderer.compile(group,camera,scene)
      if(sample){
        renderer.autoClear=false
        renderer.render(sample,camera)
      }
    }finally{
      if(sample){
        renderer.autoClear=clear
        frame.viewport.copy(viewport)
      }
      renderer.setRenderTarget(previous)
    }
  }
  // Link the selected grade alongside the stage, including the reduction
  // pass which can be absent while the opening picture fades from black.
  function preparePasses({style,soft}){
    const previous=renderer.getRenderTarget(),material=quad.material
    const flat=style==='cartoon'||style==='toon',ink=style==='ink'
    try{
      quad.material=flat||ink?inkReduce:down
      renderer.setRenderTarget(frame)
      renderer.compile(quad,cam)
      quad.material=flat?cartoon:ink?inkPass:final
      renderer.setRenderTarget(null)
      renderer.compile(quad,cam)
    }finally{
      quad.material=material
      renderer.setRenderTarget(previous)
    }
    // Exercise the real framebuffer and soft-particle depth copy, even
    // when the first transparent particles enter later in the shot.
    function upload(scene,camera){
      // The HUD can finish resizing the canvas while programs are linking.
      renderer.getDrawingBufferSize(dims)
      frame.setSize(dims.x,dims.y)
      const viewport=frame.viewport.clone()
      try{
        frame.viewport.set(0,0,48,27)
        renderer.setRenderTarget(frame)
        particles.render(scene,camera,soft)
      }finally{frame.viewport.copy(viewport)}
    }
    return {target:frame,upload}
  }
  return {draw,dispose,prepare,preparePasses}
}
