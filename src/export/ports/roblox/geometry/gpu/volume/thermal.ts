import {shells} from './mesh.js'

// Preserve the advected centreline. The original curtain's across-axis
// becomes a local cross section with a second orthogonal noise direction.
export function thermal(source,shader,count){
  const vs=shader.vertexShader,fs=shader.fragmentShader
  const start=vs.indexOf('vec3 tangent=mat3(modelViewMatrix)*along;')
  const life=vs.indexOf('life=vec4(1.-.18*i',start)
  const finish=vs.indexOf('if(life.x<.0009)',life)
  if([start,life,finish].some(i=>i<0)||!vs.includes('float phase=')||!fs.includes('s+tm*.92'))return null
  const vertex=vs.slice(0,start).replace(/vec4 mv\(vec3 p\)\{[^}]*\}|float scaleOf\(\)\{[^}]*\}/g,'')+`
      vec3 rbAxis=normalize(along);
      vec3 rbSide=normalize(cross(rbAxis,vec3(0.,0.,1.)));
      vec2 rbRing=rot(angle+phase*.09)*position.xz;
      float rbFold=sin(phase*3.+8.*rbRing.x)*cos(10.*phase-6.*rbRing.y);
      pos+=radius*(1.14+.15*rbFold)*(rbSide*rbRing.x+cross(rbSide,rbAxis)*rbRing.y*.66);
      uv0=rbRing;
      ${vs.slice(life,finish)}
      if(life.x<.0009){gl_Position=vec4(0.);return;}
      gl_Position=modelMatrix*vec4(pos,1.);
    }`
  const fragment=fs.replace('s+tm*.92','s+tm*.92+2.4*q.y')
    .replace('float pillar=abs(lean)','float pillar=length(vec2(lean,q.y+.12*bend.y))')
    .replaceAll('abs(x)','length(q)')
    .replace('col=temp(heat)','col=temp(heat-.01)*vec3(1.17,.98,.9)')
    .replace('sat(alpha))','1.-exp(-1.1*sat(alpha)))')
  const levels=Math.min(36,Math.max(12,Math.floor(4900/(24*count))))
  return {geometry:shells(source,8,levels,[.13,.365,.68]),vertex,fragment}
}
