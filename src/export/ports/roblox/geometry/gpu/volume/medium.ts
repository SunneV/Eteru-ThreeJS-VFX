import {lobes} from './mesh.js'

// Integrate the original gyroid in overlapping emission layers.
// Instances keep the scale, rotation, pigment and seed of the emitter.
export function medium(source,fragment){
  const begin=fragment.indexOf('varying vec4 dye;')
  const main=fragment.search(/void (?:main|renderEffect)\(\)/)
  const field=fragment.indexOf('float r=dot(p,p);',main)
  const end=fragment.indexOf('optical+=density;',field)
  const tone=fragment.indexOf('float opacity=',end)
  const out=fragment.indexOf('gl_FragColor=',tone)
  if([begin,main,field,end,tone,out].some(i=>i<0)||!fragment.includes('if(opacity<.001)discard;'))return null
  const vertex=`
    attribute vec4 pigment;
    attribute float medium;
    varying vec4 rbFlux;
    ${fragment.slice(begin,main)}
    void main(){
      dye=pigment;
      mode=medium;
      cell=fract(float(gl_InstanceID)*.618034)*27.;
      vec3 dir=position;
      float c=cos(cell),s=sin(cell);
      dir.xz=mat2(c,s,-s,c)*dir.xz;
      float inner=uv.x/6.;
      float outer=inner+1./6.;
      float stride=(outer-inner)*.25;
      float optical=0.,light=0.,moment=0.;
      for(int i=0;i<4;i++){
        float rad=inner+(float(i)+.5)*stride;
        vec3 p=dir*rad;
        ${fragment.slice(field,end)}
        optical+=density;
        moment+=density*rad;
      }
      // Correct the inscribed icosahedra without expanding the faint outer edge.
      float scale=uv.x==4.?1.035:uv.x==5.?1.068:1.18;
      float dist=scale*mix(mix(inner,outer,.86),moment/max(.001,optical),.19*smoothstep(.0,.52,optical));
      float tau=optical*stride*dye.a*mix(.83,1.58,inner);
      if(mode>2.5)tau*=.76;
      ${fragment.slice(tone,out).replace('if(opacity<.001)discard;','if(opacity<.001)opacity=0.;')}
      rbFlux=vec4(emission*(mode>.5&&mode<1.5?1.18:1.),opacity);
      gl_Position=modelMatrix*instanceMatrix*vec4(dir*dist,1.);
    }`
  return {geometry:lobes(source,[0,0,0,0,1,0]),vertex}
}
