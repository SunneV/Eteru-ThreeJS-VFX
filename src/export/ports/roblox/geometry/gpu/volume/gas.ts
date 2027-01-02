import {shells} from './mesh.js'

// March through short radial intervals in the local gas field. The
// opacity-weighted first moment moves each surface with its own folds.
export function gas(source,fragment){
  const main=fragment.search(/void (?:main|renderEffect)\(\)/)
  const setup=fragment.indexOf('float t=seconds*velocity;',main)
  const loop=fragment.indexOf('for(int i=',setup)
  const field=fragment.indexOf('float h=p.y;',loop)
  const end=fragment.indexOf('radiance+=weight*contribution*color;',field)
  if([main,setup,loop,field,end].some(i=>i<0))return null
  const vertex=`
    varying vec4 rbFlux;
    ${fragment.slice(0,main)}
    void main(){
      ${fragment.slice(setup,loop)}
      float phaseFlow=uv.y*8.-t*3.;
      float y=uv.y+.088*uv.y*(1.-uv.y)*sin(phaseFlow*2.+4.*position.x+uv.x);
      vec2 axis=spin(.27*sin(phaseFlow+uv.x))*position.xz;
      vec2 shift=-curvingWind*uv.y*(1.-uv.y)*.69;
      vec2 breezeNoise=flow(vec3(jitter,.73*jitter,uv.y*3.81-t*1.14)*.71+vec3(t*.12,0.,0.))-.5;
      shift-=breezeNoise*breeze*(.13+.3*uv.y)*(1.-quiet);
      float bend=dot(axis,vec2(cos(phaseFlow),sin(phaseFlow)));
      float wall=1.+.114*bend+.118*sin(17.*y-4.*t+axis.y*3.);
      float low=pow(uv.x/6.,1.16)*wall;
      float high=pow((uv.x+1.)/6.,1.16)*wall;
      float ds=(high-low)*.25;
      vec3 radiance=vec3(0.);
      float optical=0.,weight=0.,moment=0.;
      for(int i=0;i<4;i++){
        float radius=low+(float(i)+.5)*ds;
        vec3 p=vec3(axis.x*radius+shift.x,y,axis.y*radius+shift.y);
        ${fragment.slice(field,end)}
        radiance+=contribution*color;
        weight+=contribution;
        optical+=density*ds;
        moment+=contribution*radius;
      }
      float dist=mix((low+high)*.5,moment/max(.00001,weight),.91*smoothstep(.0,.058,weight));
      vec3 point=vec3(axis.x*dist+shift.x,y,axis.y*dist+shift.y)*extent;
      point.xz+=gust*y*lift;
      gl_Position=modelMatrix*vec4(point,1.);
      rbFlux=vec4(tone(vec3(1.79,1.48,1.3)*radiance/max(.00001,weight)),fade*(1.-exp2(-10.2*optical)));
    }`
  return {geometry:shells(source,23,43,Array(6).fill(1)),vertex}
}
