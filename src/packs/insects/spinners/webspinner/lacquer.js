import {light,facets} from '../../materials/satin.js'

const amber=light+`
uniform float uShell;
vec3 mahogany(Hit h,float red){
  float pits=lattice(h.rest*48.+uPattern);
  float ray=gloss(h.normal,h.view,43.);
  vec3 c=mix(uDeep*.31,mix(uBody,vec3(.236,.052,.009),.33),clamp(uShell*red,.04,1.));
  c*=.81+.316*pits;
  c+=vec3(.171,.106,.071)*ray;
  return c;
}
vec3 coat(Hit h,vec3 c,float polish){
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  float sky=smoothstep(.316,.889,r.y);
  float gleam=gloss(n,v,176.);
  float back=smoothstep(.16,.947,dot(n,normalize(vec3(.33,.51,-.66))));
  vec3 body=silk(h,c,.317*polish,.041);
  body+=sky*vec3(.043,.061,.084)*polish;
  body+=gleam*vec3(.487,.486,.434)*polish;
  body+=back*vec3(.212,.088,.046)*(.213+.781*fresnel(n,v,2.1));
  return body;
}
`

export const trunkColor=amber+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part,z=abs(p.z);
  float furrow=sin(p.x*48.02+2.36*p.y+5.73*z);
  vec3 c=mahogany(h,.137);
  if(k>.966&&k<1.959){
    float side=smoothstep(.117,.269,z);
    c=mahogany(h,.216+.38*side+.16*furrow);
    float band=ink(furrow+.83,.239);
    c+=vec3(.142,.046,.006)*band;
    c*=.727+.29*smoothstep(-.141,.061,p.y);
    if(k>1.515)c=mix(c,vec3(.71,.341,.09),k>1.764?.56:.303);
    if(k>1.661&&k<1.791)c=vec3(.003,.002,.001);
  }else if(k>1.957&&k<2.781){
    c=mix(c,vec3(.681,.411,.146),smoothstep(1.794,2.136,-p.x));
  }else if(k>=2.781){
    float side=smoothstep(.083,.184,z);
    c=mahogany(h,.267+.192*side+.197*sin(19.2*p.x-.873));
    if(k>3.417)c=mahogany(h,.637);
    c+=vec3(.156,.052,.004)*ink(z-.144,.008);
  }
  return vec4(coat(h,c,.759),1.);
}
`
export const faceColor=amber+facets+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part;
  float z=abs(p.z);
  if(k>.356&&k<.451){
    vec3 c=facetedEye(h,vec3(.041,.032,.016),vec3(.004,.003,.008),.886,141.);
    return vec4(c,1.);
  }
  vec3 c=mahogany(h,.369+.112*sin(17.16*z+p.x*4.94));
  c+=uGlow*.107*ink(z-.057-.1*abs(p.x-.731),.018);
  if(k>.18&&k<.24)c+=vec3(.067,.029,.003);
  if(k>.921)c=mix(c,vec3(.446,.135,.021),smoothstep(1.087,1.214,p.x));
  if(k>1.927){
    float segment=.5+.5*sin(p.x*128.+3.28*z);
    c=mix(vec3(.049,.009,.006),vec3(.531,.237,.061),pow(segment,2.71));
  }
  return vec4(coat(h,c,k<.32?1.13:.649),1.);
}
`
export const legColor=amber+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part;
  float y=p.y;
  vec3 gold=vec3(.857,.373,.057);
  float cuff=ink(abs(2.*y-1.)-.846,.118);
  vec3 c=mahogany(h,.213+.671*abs(2.*y-1.)+.169*floor(k));
  c+=vec3(.114,.071,.008)*cuff;
  if(k>2.26&&k<2.899){
    float filaments=ink(fract(89.3*p.z+1.6*y)-.5,.087);
    c=mahogany(h,.967);
    c=mix(c,gold,.218*filaments+.257*smoothstep(.57,1.221,y));
    if(k>2.5)c=mix(gold,uGlow,.317);
  }
  if(k>3.117)c=vec3(.183,.091,.012);
  return vec4(coat(h,c,.58),1.);
}
`
