import {shells} from './mesh.js'

// The box is a ray-marching boundary, never the surface of the storm.
// Integrate the authored density at fixed azimuths. Each radial interval
// carries its own optical depth and follows the bent core in local space.
export function funnel(source,fragment){
  const main=fragment.search(/void (?:main|renderEffect)\(\)/)
  const setup=fragment.indexOf('float t=clock;',main)
  const stop=fragment.indexOf('float attenuation=-dt*scatterExt;',setup)
  const field=fragment.indexOf('vec2 lateral=p.xz-axis(h);',stop)
  const end=fragment.indexOf('float trans=exp(attenuation*matter);',field)
  if([main,setup,stop,field,end].some(i=>i<0))return null
  const wall=fragment.includes('float shell=abs(len-shield);')
  const vertex=`
    varying vec4 rbFlux;
    ${fragment.slice(0,main)}
    void main(){
      vec3 rd=vec3(position.x,0.,position.z);
      bool compact=funnel<2.;
      ${fragment.slice(setup,stop)}
      float h=uv.y+.062*uv.y*(1.-uv.y)*sin(uv.x+2.7*position.x+11.*uv.y-t);
      float base=compact?2.33*pow(.08+h,.58):radius(h);
      vec2 center=axis(h);
      float fold=sin(7.*rd.x+3.*rd.z+11.*h-t*2.)*cos(5.*rd.z-4.*h+t);
      float dr=${wall?'.43':'base*(.399+.051*fold)'};
      float low=${wall?'max(.04,base-1.075)':'0.'}+uv.x*dr;
      float stepR=dr*.25;
      float density=0.,moment=0.;
      vec3 light=vec3(0.);
      for(int n=0;n<4;n++){
        float r=low+stepR*(float(n)+.5);
        vec2 st=center+r*rd.xz;
        if(any(greaterThan(abs(st),vec2(3.2)+.11*abs(breeze))))continue;
        vec3 p=vec3(st.x,h*funnel,st.y);
        ${fragment.slice(field,end)}
        float mass=max(0.,matter)*stepR;
        light+=mass*col;
        density+=mass;
        moment+=mass*r;
      }
      float dist=mix(low+.5*dr,moment/max(.00001,density),.9*smoothstep(0.,.04,density));
      vec2 point=center+rd.xz*dist;
      gl_Position=modelMatrix*vec4(point.x,h*funnel,point.y,1.);
      rbFlux=vec4(max(light/max(.00001,density),vec3(0.)),1.-exp(-scatterExt*density*(compact?.57:.76)));
    }`
  return {geometry:shells(source,20,30,Array(5).fill(1)),vertex,importance:1.55}
}
