import {shells} from './mesh.js'

// Rings, cracks and contact glows occupy a plane defined by the
// emitter normal. Keep every angular loop closed after simplification.
const steps=32
export function sealSurface(_,limit){
  const vertices=[],indices=[]
  const bands=limit>=64?[0,1,2,3,4,5,6,7]:limit>=36?[0,2,3,5,6,7]:[0,3,6,7]
  const n=Math.min(steps,Math.floor(limit/bands.length))
  if(n<3)return {vertices,indices}
  for(const band of bands){
    const base=vertices.length
    for(let i=0;i<n;i++){
      vertices.push(band*steps+Math.floor(i*steps/n))
      const a=base+i,b=base+(i+1)%n
      if(base)indices.push(a-n,a,b-n,b-n,a,b)
    }
  }
  return {vertices,indices}
}

export function seal(g,shader){
  const vs=shader.vertexShader
  const head=vs.search(/void (?:main|renderEffect)\(\)/)
  const frame=vs.indexOf('vec3 n=normalize(aFinish.xyz);',head)
  const end=vs.indexOf('vec2 p=rot(aParam.w)*position.xy*aStart.w;',frame)
  if([head,frame,end].some(i=>i<0))return null
  const vertex=`
    ${vs.slice(0,head)}
    void main(){
      if(aStart.w<=0.||aParam.z<=0.){gl_Position=vec4(0.);return;}
      ${vs.slice(frame,end)}
      float j=floor(uv.y*7.+.5);
      float r=j<.5?.012:j<1.5?.28:j<2.5?.49:j<3.5?.635:j<4.5?.708:j<5.5?.781:j<6.5?.825:.999;
      if(aParam.x>.5&&aParam.x<1.5)r=j<.5?.03:j<1.5?.48:j<2.5?.66:j<3.5?.73:j<4.5?.778:j<5.5?.805:j<6.5?.825:.945;
      uvX=rot(-j*.36*tau/${steps}.)*position.xz*r;
      styleX=aParam;
      localX=vec3(0.);
      vec2 p=rot(aParam.w)*uvX;
      float lip=.011*max(0.,1.-abs(.825-r)*14.);
      gl_Position=modelMatrix*vec4(aStart.xyz+(x*p.x+y*p.y+n*lip)*aStart.w,1.);
    }`
  return {geometry:shells(g,steps,8,[1]),vertex,fragment:shader.fragmentShader,surface:sealSurface,importance:.73}
}
