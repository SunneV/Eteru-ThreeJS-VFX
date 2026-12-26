import * as T from 'three'

// One stratum per axis and time step. Zero correlation of the offsets
// with time keeps a bright moving edge from leaning in either direction.
const pattern=[[-3,-7],[-1,3],[3,7],[7,1],[-7,-1],[5,-5],[-5,5],[1,-3]]
const count=pattern.length

export function exposure(t,{seconds,cuts},visit){
  // The lens closes at a cut. Never dissolve two separate angles together.
  let span=seconds
  for(const at of cuts)span=Math.min(span,2*Math.abs(t-at))
  pattern.forEach(([x,y],i)=>visit(t+span*((i+.5)/count-.5),x/16,y/16,i))
}

// Only for offline, opaque film exports. Capture each subframe directly
// on the stage GPU. Average radiance before encoding a single JPEG.
export function filmShutter(batch,camera,width,height,shutter){
  const {seconds,cuts}=shutter
  if(!(seconds>0&&seconds<=.05&&Array.isArray(cuts)&&cuts.every(Number.isFinite)))throw Error('Invalid shutter')
  const {renderer}=batch.profileContext()
  const textures=pattern.map(()=>new T.FramebufferTexture(width,height))
  const material=new T.ShaderMaterial({
    uniforms:{frames:{value:textures}},
    depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D frames[${count}];
      varying vec2 coord;
      void main(){
        vec4 light=vec4(0.);
        ${textures.map((_,i)=>'light+=sRGBTransferEOTF(texture2D(frames['+i+'],coord));').join('\n')}
        gl_FragColor=sRGBTransferOETF(light/${count}.);
      }
    `
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  const screen=new T.Camera()
  function frame(t){
    try{
      exposure(t,shutter,(time,x,y,i)=>{
        camera.setViewOffset(width,height,x,y,width,height)
        batch.frame(time)
        renderer.copyFramebufferToTexture(textures[i])
      })
    }finally{camera.clearViewOffset()}
    renderer.render(quad,screen)
    return renderer.domElement
  }
  function dispose(){
    textures.forEach(texture=>texture.dispose())
    quad.geometry.dispose()
    material.dispose()
  }
  return {frame,dispose}
}
