const triangle=new Float32Array([-1,-1,0,0,0,3,-1,0,2,0,-1,3,0,0,2])
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])

// Compile the generated sources with the WebGL driver and draw one UV quad.
// No arbitrary JavaScript from an MCP client is evaluated.
export function renderShader({vertex,fragment,size,time}){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false})
  if(!gl)throw Error('WebGL2 unavailable for shader verification')
  try{
    const program=gl.createProgram()
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const buffer=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,triangle,gl.STATIC_DRAW)
    for(const [name,n,offset] of [['position',3,0],['uv',2,12]] as const){
      const index=gl.getAttribLocation(program,name)
      if(index<0)continue
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index,n,gl.FLOAT,false,20,offset)
    }
    for(const name of ['modelViewMatrix','projectionMatrix']){
      gl.uniformMatrix4fv(gl.getUniformLocation(program,name),false,identity)
    }
    gl.uniform1f(gl.getUniformLocation(program,'uTime'),time)
    gl.clearColor(.018,.034,.064,1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.drawArrays(gl.TRIANGLES,0,3)
    const error=gl.getError()
    if(error!==gl.NO_ERROR)throw Error('Shader draw failed: '+error)
    return canvas.toDataURL('image/png').split(',')[1]
  }finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
}
