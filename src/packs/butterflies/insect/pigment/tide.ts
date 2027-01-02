export const morpho=`
vec4 pigment(Wing w){
  float filaments=.5+.5*cos(w.p.y*91.+18.*w.noise);
  float sweep=bell((w.light+.23*w.s-.432+.081*sin(1.7*uT)) * 5.);
  float blue=.29+.38*w.noise+.17*filaments+.36*sweep;
  vec3 c=mix(uDeep,uBody,blue);
  c=mix(c,uGlow,.35*sweep+.41*bell((w.s-.66)*4.2));
  float black=smoothstep(.842,.919,w.s+.023*sin(w.v*22.));
  c=mix(c,coal,black);
  c+=chalk*.86*pearl(w,.956,.014);
  c+=uBody*.87*ink(w.s-.833-.09*w.cell*w.cell,.017);
  vec3 back=mix(vec3(.09,.025,.019),uGlow,.27*w.noise);
  back=eyeSpot(back,(w.p-mix(vec2(2.27,1.22),vec2(1.93,-.817),w.k))/.25,uBody,chalk);
  return vec4(mix(c,back,.94*w.back),1.);
}
`
export const glasswing=`
vec4 pigment(Wing w){
  float r=w.s+.037*sin(16.*w.v)+.041*w.noise;
  float edge=smoothstep(.829,.86,r)+outAt(.139,.17,r)+outAt(.066,.14,w.v)+smoothstep(.85,.96,w.v);
  float lace=ink(abs(w.cell)-.5,.052)+ink(r-.713,.014);
  float rim=clamp(edge+.81*lace,0.,1.);
  vec3 frameColor=mix(coal,vec3(.41,.133,.035),w.noise);
  vec3 glass=mix(uBody,uGlow,.21+.37*w.light)+vec3(.15,.16,.29)*w.noise;
  vec3 c=mix(glass,frameColor,rim);
  c+=chalk*disk((w.p-vec2(2.72,1.41))*vec2(.51,1.34),.141)*(1.-w.k);
  c+=uGlow*.82*pearl(w,.916,.029);
  return vec4(c,clamp(.19+.73*rim+.39*w.light,.0,1.));
}
`

export const frost=`
vec4 pigment(Wing w){
  vec3 c=mix(uBody*.69,vec3(.93,.99,1.),w.noise);
  float marble=smoothstep(.49,.69,w.noise+.19*abs(w.cell));
  c=mix(c,uDeep*.81,.38*marble*w.k);
  float cap=w.s+.097*sin(w.v*5.)+.046*w.noise;
  float warm=smoothstep(.659,.736,cap)*outAt(.38,.72,w.v)*(1.-w.k);
  c=mix(c,mix(vec3(1.,.139,.012),uGlow,.6*w.noise),warm);
  c=mix(c,coal,smoothstep(.948,.989,w.s));
  vec2 spot=mix(vec2(1.68,.874),vec2(1.36,-.77),w.k);
  c=mix(c,uDeep,disk(w.p-spot,.142-.022*w.k));
  c+=uBody*.82*pearl(w,.894,.032);
  return vec4(c,1.);
}
`

export const swordtail=`
vec4 pigment(Wing w){
  float stripe=w.p.x+.23*w.p.y+.11*sin(4.14*w.p.y);
  float dark=ink(fract(.93*stripe)-.5,.123+.052*sin(w.p.y*3.1));
  float rim=smoothstep(.749,.826,w.s);
  vec3 c=mix(uBody,chalk,.13+.68*w.noise);
  c=mix(c,coal,max(rim,dark));
  c+=uBody*pearl(w,.868,.05)+uGlow*.91*ink(w.s-.954,.01);
  float tip=smoothstep(.99,1.46,-w.p.y);
  c+=vec3(.024,.23,.69)*tip*(.58+.42*cos(w.v*69.));
  vec2 eye=(w.p-vec2(1.219,-1.041))/.23;
  if(w.k>.5)c=eyeSpot(c,eye,vec3(1.,.112,.022),uGlow);
  return vec4(c,1.);
}
`
