import {shells} from './mesh.js'

// Physical pools and rings keep the emitter plane. Free flashes are
// sampled on tapered, seeded bodies with no camera-facing axes.
export function accent(source,shader){
  const vs=shader.vertexShader,fs=shader.fragmentShader
  const body=vs.indexOf('vec3 surface(vec2 u)')
  const gate=vs.indexOf('float k=seat.y,b=clockAt();',body)
  const axes=vs.indexOf('vec3 toEye=normalize(eyePoint()-c)',gate)
  if([body,gate,axes].some(i=>i<0)||!fs.includes('vec4 flash(float r,'))return null
  const head=vs.slice(0,body).replace(/vec3 eyePoint\(\)\{[^}]*\}/,'')
  const vertex=head+`
    varying float rbWeight;
    void main(){
      ${vs.slice(gate,axes).replace('return c;','{gl_Position=vec4(0.);return;}').split('vec2 f=')[0]}
      float h=uv.y*2.-1.;
      vec2 dir=position.xz;
      float r=.999*uv.y;
      float theta=6.283185*trait.y;
      float width=trait.x*size;
      vec3 p;
      rbWeight=1.;
      if(k>.5&&k<2.5||k>3.5&&k<4.5){
        if(k<1.5||k>3.5){
          float rim=.9*(1.-exp(-3.2*max(0.,b)));
          r=clamp(rim+h*(.07+.14*abs(h)),.0001,.998);
        }
        vec2 f=dir*r*width;
        if(k<2.5)p=vec3(c.x+f.x,.024+.004*k,c.z-f.y);
        else{vec3 x,z;square(axis,x,z);p=c+x*f.x+z*f.y;}
      }else{
        vec3 up=normalize(vec3(cos(theta),.4+.2*cos(theta*3.),sin(theta)));
        vec3 x,z;
        square(up,x,z);
        r=.72*pow(1.-abs(h),1.85);
        float spikes=sin(9.*dir.x+5.*dir.y+theta);
        vec3 offset=(dir.x*x+dir.y*z)*r*(.94+.14*spikes);
        p=c+width*(offset+up*h*(k<.5?.076:.156));
        rbWeight=.61;
      }
      vPos=vRest=p;
      vNormal=vec3(0.,1.,0.);
      vEye=p+vec3(0.,1.,0.);
      vUv=.5+.5*dir*r;
      vSeat=seat;
      vTrait=trait;
      vPart=0.;
      vRim=vec3(1.);
      gl_Position=modelMatrix*vec4(p,1.);
    }`
  const fragment='varying float rbWeight;\n'+fs.replace('if(gl_FragColor.a<.004)','gl_FragColor.a*=rbWeight;if(gl_FragColor.a<.004)')
  if(!fragment.includes('gl_FragColor.a*=rbWeight'))return null
  return {geometry:shells(source,12,7,[1]),vertex,fragment}
}
