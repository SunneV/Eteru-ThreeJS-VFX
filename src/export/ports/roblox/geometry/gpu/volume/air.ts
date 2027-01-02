import {lobes} from './mesh.js'

// Ambient light advected by the emitter's original bent flow.
// Sample haze along the radial normal of each local ellipsoid.
export function air(source,shader){
  const vs=shader.vertexShader,fs=shader.fragmentShader
  const start=vs.indexOf('vec3 viewer=(inverse(modelViewMatrix)')
  const body=vs.indexOf('vec3 surface=center+basis*',start)
  const terminal=vs.indexOf('gl_Position=',body)
  const field=fs.indexOf('float height=dot(horizon.xyz,middle)')
  const end=fs.indexOf('gl_FragColor=',field)
  if([start,body,terminal,field,end].some(i=>i<0))return null
  const vertex=`
    varying vec4 rbFlux;
    ${vs.slice(0,start)}
      float radiusBand=(uv.x+.82)/8.;
      entry=position*radiusBand;
      ${vs.slice(body,terminal)}
      gl_Position=modelMatrix*vec4(surface,1.);
      vec3 middle=entry,ray=position;
      float d2=dot(middle,middle);
      float halfChord=sqrt(max(0.,1.-d2));
      ${fs.slice(field,end)}
      rbFlux=vec4(c,clamp(alpha*.284,0.,.39));
    }`
  return {geometry:lobes(source,Array(8).fill(0)),vertex}
}
