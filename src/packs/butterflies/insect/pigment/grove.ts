// Vanessa's broken scarlet diagonal continues as a border on the hindwing.
export const admiral=`
vec4 pigment(Wing w){
  float x=w.p.x,y=w.p.y;
  vec3 c=mix(coal,vec3(.086,.045,.089),w.noise);
  float road=w.k>.5?w.s-.81:x+.66*y-2.23+.085*cos(y*6.);
  float width=mix(.312,.136,w.k);
  float crimson=1.-smoothstep(width-.041,width+.019,abs(road));
  c=mix(c,mix(uBody,vec3(1.,.165,.028),w.s*.64),crimson);
  if(w.k<.5){
    float spots=disk((w.p-vec2(2.42,1.39))*vec2(.71,1.),.21);
    spots+=disk(w.p-vec2(2.82,1.25),.095)+disk(w.p-vec2(2.71,1.62),.086);
    spots+=disk(w.p-vec2(2.22,1.69),.082)+disk(w.p-vec2(2.72,.91),.067);
    c=mix(c,chalk,spots);
  }else{
    c=mix(c,coal,pearl(w,.81,.052));
    c+=vec3(.091,.48,.96)*pearl(w,.73,.021);
  }
  c+=uGlow*.86*pearl(w,.943,.017);
  return vec4(c,1.);
}
`
export const malachite=`
vec4 pigment(Wing w){
  float r=w.s+.049*sin(w.v*16.)+.068*w.noise;
  float bar=smoothstep(.57,.61,r)*outAt(.72,.76,r);
  float tiles=outAt(.27,.384,abs(w.cell));
  float lime=tiles*(outAt(.38,.46,r)+smoothstep(.765,.822,r)*outAt(.88,.915,r));
  vec3 c=mix(coal,uDeep,w.noise);
  c=mix(c,mix(uBody,uGlow,.36*w.noise+.3*w.light),max(bar,lime));
  c+=uGlow*(.72*pearl(w,.947,.021)+.77*pearl(w,.499,.041));
  c+=uBody*.57*ink(r-.939,.007);
  return vec4(c,1.);
}
`

export const peacock=`
vec4 pigment(Wing w){
  vec3 c=mix(uDeep*.31,uBody,.22+.71*bell((w.s-.59)*3.3));
  vec2 centre=mix(vec2(2.08,1.18),vec2(1.43,-.91),w.k);
  vec2 q=(w.p-centre)/mix(vec2(.716,.563),vec2(.625,.547),w.k);
  c=mix(c,coal,smoothstep(.83,.94,w.s));
  c+=uGlow*.51*pearl(w,.896,.032);
  c+=vec3(.09,.38,.96)*.67*ink(w.s-.84-.06*abs(w.cell),.019);
  float iris=bell((uT-uHit-.123*w.k)*9.);
  vec3 blue=mix(vec3(.061,.34,1.42),vec3(.5,.086,.78),w.k);
  c=eyeSpot(c,q,blue*(1.02+.56*iris),uGlow);
  c+=iris*vec3(.56,.93,1.)*bell((length(q)-.63)*9.)*.45;
  c+=vec3(.046,.64,.98)*ink(length(q)-1.12,.047);
  return vec4(c,1.);
}
`
export const oakleaf=`
vec4 pigment(Wing w){
  float mid=w.p.y-w.p.x*.54;
  if(w.k>.5)mid=w.p.x+w.p.y*.43;
  float rib=ink(mid,.026);
  float fork=ink(fract((w.p.x+w.k*w.p.y)*3.81-.93*abs(mid))-.5,.023);
  vec3 leaf=mix(vec3(.18,.036,.007),uGlow,.11+.46*w.noise);
  leaf*=1.-.33*fork-.65*rib;
  leaf+=uGlow*ink(mid-.041,.009);
  float arch=w.p.x+.8*w.p.y-2.74;
  vec3 blue=mix(uDeep,vec3(.017,.19,.863),.13+w.s*.71+w.light*.38);
  blue=mix(blue,mix(uBody,uGlow,.4),outAt(.46,.51,abs(arch))*(1.-w.k));
  blue=mix(blue,coal,smoothstep(.81,.939,w.s));
  blue+=uGlow*disk(w.p-vec2(2.84,1.16),.076);
  return vec4(mix(blue,leaf,w.back),1.);
}
`
