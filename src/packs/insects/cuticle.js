import {frame} from '../../core/choreography/variation.js'

// All texture coordinates live on the rest pose. Lacquer, fur and compound
// eyes share the sky reflection but have different specular lobes.
export const light=frame+`
vec3 umber(){return uDeep*.57+vec3(.004,.002,.001);}
vec3 honey(){return mix(uBody,uGlow,.21);}
float sky(vec3 n,vec3 v){return pow(max(0.,dot(n,normalize(vec3(.58,.42,-.75)+v))),26.);}
float backlit(vec3 n){return smoothstep(.08,.99,dot(n,vec3(.713,.35,-.602)));}
vec3 lacquer(Hit h,vec3 dye,float rough){
  vec3 n=h.normal,v=h.view;
  float edge=fresnel(n,v,2.95),key=keyed(n);
  vec3 coat=dye*(vec3(.24,.194,.23)+vec3(1.,.87,.77)*key);
  coat+=vec3(.21,.41,.69)*(.21*sky(n,v)+.29*edge*(1.-key)+.034*n.y+.03);
  coat+=uGlow*(.31*gloss(n,v,rough)+edge*(.09+.51*backlit(n)));
  return coat;
}
`

export const eyes=light+`
float facets(vec2 p){
  p=vec2(1.,1.732)*p;
  vec2 stepSize=vec2(1.,1.732);
  vec2 a=mod(p,stepSize)-.5*stepSize,b=mod(p+.5*stepSize,stepSize)-.5*stepSize;
  vec2 c=dot(a,a)<dot(b,b)?a:b;
  return 1.-smoothstep(.26,.55,max(abs(c.x),dot(abs(c),vec2(.5,.866))));
}
vec3 glass(Hit h){
  vec3 p=h.rest,n=h.normal,v=h.view;
  vec2 q=vec2(p.x-.41*abs(p.z),p.y)*vec2(48.,27.);
  float resolve=1.-smoothstep(.32,1.21,length(fwidth(q)));
  float cell=mix(.651,facets(q),resolve);
  float edge=fresnel(n,v,3.);
  vec3 ray=reflect(-v,n);
  float top=smoothstep(.03,.93,ray.y);
  float flash=gloss(n,v,180.);
  float glint=pow(max(0.,dot(ray,normalize(vec3(.65,.39,.61)))),122.);
  vec3 c=vec3(.003,.002,.008)+top*vec3(.062,.131,.171);
  c+=mix(vec3(.079,.027,.02),vec3(.009,.051,.082),top)*(.24+.54*edge);
  float horizon=exp(-19.*abs(ray.y-.16-.137*ray.x));
  float ground=smoothstep(.04,.77,-ray.y);
  c+=mix(vec3(.012,.034,.052),vec3(.062,.019,.013),ground);
  c+=vec3(.093,.127,.148)*horizon;
  c*=.43+.936*cell;
  c+=vec3(.034,.061,.071)*resolve*cell*cell*top;
  c+=uGlow*(.56*edge*keyed(n)+.14*gloss(n,v,23.));
  return c+vec3(1.34,1.36,1.21)*flash+vec3(.39,.67,.95)*glint;
}
`
