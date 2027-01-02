export const luna=`
vec4 pigment(Wing w){
  float frost=.26+.26*w.noise+.18*bell((w.s-.45)*4.);
  vec3 c=mix(uBody,uGlow,frost);
  float leading=1.-smoothstep(.067,.093,w.v);
  c=mix(c,vec3(.276,.05,.106),leading*(1.-w.k));
  c=mix(c,uDeep*.48,smoothstep(.88,.96,w.s)*.75);
  float trail=smoothstep(1.19,2.38,-w.p.y);
  c+=mix(vec3(.067,.64,.96),uGlow,w.noise)*trail*(.51+.33*ink(w.v-.68,.012));
  vec2 spot=mix(vec2(1.61,.94),vec2(1.33,-.591),w.k);
  float d=length((w.p-spot)*vec2(.88,1.14));
  c=mix(c,vec3(.26,.061,.16),outAt(.292,.321,d));
  c+=uGlow*.74*ink(d-.234,.026);
  c=mix(c,vec3(.93,.42,.04),ink(d-.179,.042));
  c=mix(c,uGlow,outAt(.104,.137,d));
  return vec4(c,mix(.37,.84,smoothstep(.129,.151,d)));
}
`

export const comet=`
vec4 pigment(Wing w){
  float r=w.s+.049*sin(w.v*13.)+.016*w.noise;
  vec3 c=mix(uBody,uGlow,.73*w.noise);
  float arc=ink(r-.813,.027)+.55*ink(r-.737,.011);
  float borders=max(1.-smoothstep(.04,.087,w.v),smoothstep(.89,.97,r));
  c=mix(c,uDeep,clamp(borders+.83*arc,0.,1.));
  c+=vec3(.98,.11,.016)*pearl(w,.876,.041);
  vec2 spot=mix(vec2(1.88,.92),vec2(1.42,-.49),w.k);
  c=eyeSpot(c,(w.p-spot)/.385,vec3(.874,.057,.024),chalk);
  float trail=smoothstep(.84,2.26,-w.p.y);
  vec3 flame=mix(uDeep,uBody,.45+.37*cos(56.*w.v-1.6*w.p.y));
  flame+=uGlow*.89*bell((w.p.y+2.7)*6.);
  return vec4(mix(c,flame,trail),1.);
}
`

export const owl=`
vec4 pigment(Wing w){
  vec2 p=w.p;
  float bar=p.x-.69*p.y-1.41-.19*sin(4.*p.y);
  float bark=.51+.36*sin(34.*bar+8.*w.noise);
  vec3 c=mix(uDeep,uBody,.13+.52*w.noise+.23*bark);
  c=mix(c,uGlow*.74,.73*ink(bar-.24,.135));
  c+=uGlow*.43*pearl(w,.92,.031);
  if(w.k>.5){
    vec2 iris=(p-vec2(1.943,-.761))/vec2(.895,.843);
    c=eyeSpot(c,iris,vec3(.68,.21,.019),uGlow);
    c=mix(c,coal,.91*disk(iris-vec2(.022,.037),.482));
    c+=uGlow*disk(iris-vec2(.24,.23),.071);
    c+=uGlow*.76*ink(length(iris)-.56,.026);
    c+=vec3(1.,.51,.079)*.97*bell((uT-uHit-.18)*8.)*bell((length(iris)-.67)*8.);
  }else{
    c=eyeSpot(c,(w.p-vec2(2.42,.97))/.32,vec3(.17,.317,.72),chalk);
  }
  return vec4(c,1.);
}
`

// A translucent triangular window in each panel. The hooked outer ends
// carry a second false eye and an ivory highlight along the leading edge.
export const atlas=`
vec4 pigment(Wing w){
  vec2 p=w.p;
  float band=w.s+.046*sin(w.v*11.)+.047*w.noise;
  vec3 c=mix(uDeep,uBody,.17+.72*w.noise+.16*sin(p.y*8.));
  c=mix(c,uDeep*.32,ink(band-.708,.064));
  c+=chalk*.73*ink(band-.752,.018)+uGlow*ink(band-.806,.018);
  c+=uGlow*.58*pearl(w,.924,.059);
  vec2 centre=mix(vec2(1.65,.751),vec2(1.34,-.668),w.k);
  vec2 q=spun(-.26+.54*w.k)*(p-centre);
  float d=max(abs(q.y)+.41*q.x-.259,-q.x-.38);
  c=mix(c,uDeep*.23,outAt(.0,.11,d));
  c+=uGlow*.75*ink(d,.021);
  if(w.k<.5)c=eyeSpot(c,(w.p-vec2(3.21,1.42))/.149,vec3(.57,.059,.047),chalk);
  return vec4(c,mix(.22,1.,smoothstep(-.022,.0,d)));
}
`
