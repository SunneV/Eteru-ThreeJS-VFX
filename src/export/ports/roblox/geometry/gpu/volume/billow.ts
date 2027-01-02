import {lobes} from './mesh.js'

// Carry the seeded billow centre, skew, spin and source lifetime into
// a radial extinction field. A third noise axis replaces the sprite normal.
export function billow(source,shader){
  const vs=shader.vertexShader,fs=shader.fragmentShader
  const stop=vs.indexOf('if(life.x<.0009)')
  const grad=fs.indexOf('vec2 grad=clamp(vec2(dFdx(f)')
  const light=fs.indexOf('float light=sat(.49+',grad)
  if([stop,grad,light].some(i=>i<0)||!vs.includes('offset=position.xy*rad*skew*shapeNoise;'))return null
  const field='varying vec3 rbPuff;\n'
  const vertex=field+vs.slice(0,stop).replace(/vec4 mv\(vec3 p\)\{[^}]*\}|float scaleOf\(\)\{[^}]*\}/g,'')+`
      if(life.x<.0009){gl_Position=vec4(0.);return;}
      rbPuff=position*((uv.x+.81)/5.);
      rbPuff.xz=rot(angle+cycle*.67)*rbPuff.xz;
      rbPuff.xy=rot(roll+2.1*d)*rbPuff.xy;
      uv0=rbPuff.xy;
      float fold=sin(4.1*rbPuff.x+cycle*4.+11.*a)*cos(5.2*rbPuff.z+7.*d);
      vec3 delta=(1.16+.26*fold)*rbPuff*vec3(skew,sqrt(skew.x*skew.y));
      gl_Position=modelMatrix*vec4(pos+delta*rad*shapeNoise,1.);
    }`
  const fragment=field+(fs.slice(0,grad)+'vec2 grad=.54*roll.xy;\n'+fs.slice(light))
    .replace('vec3(q+roll.xy*.72,sqrt(max(.0,1.-dot(q,q))))','rbPuff+roll*.72')
    .replaceAll('dot(q,q)','dot(rbPuff,rbPuff)')
    .replace('s+phase*.57','s+phase*.57+2.74*rbPuff.z')
    .replace('length(uv+roll.xy*.37)','length(vec3(uv,rbPuff.z)+roll*.37)')
    .replace('length(q)','length(rbPuff)')
    .replace('sat(alpha))','1.-exp(-.31*sat(alpha)))')
  return {geometry:lobes(source,[0,0,0,1,0]),vertex,fragment}
}
