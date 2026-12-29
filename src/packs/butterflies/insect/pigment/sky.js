export const monarch=`
vec4 pigment(Wing w){
  float bars=.46-.68*(w.s-.37);
  float patches=outAt(.46,.51,abs(w.cell)*1.12);
  float cap=smoothstep(.71,.767,w.s+.093*sin(w.v*6.))*(1.-w.k);
  float span=outAt(.80,.84,w.s+.076*w.cell*w.cell);
  vec3 c=mix(uBody,uGlow,.14+.26*w.noise+.17*w.light);
  float vein=ink(w.cell+.41-smoothstep(.34,.88,w.s)*bars,.021)*step(.38,w.s);
  c=mix(coal,c,patches*(1.-cap)*span*(1.-vein));
  float tips=pearl(w,.876,.021)+.77*pearl(w,.928,.017);
  c+=chalk*(tips+cap*pearl(w,.755,.048));
  return vec4(c,1.);
}
`
export const jay=`
vec4 pigment(Wing w){
  float f=w.s+.023*sin(w.v*9.);
  float marks=pearl(w,.29,.12)+pearl(w,.528,.111)+pearl(w,.74,.056)+pearl(w,.91,.029);
  float lane=outAt(.073,.124,abs(f-.588))*outAt(.29,.434,abs(w.cell));
  vec3 c=mix(coal,uDeep,.31+.45*w.noise);
  vec3 beads=mix(uBody,uGlow,.24+.53*sin(w.v*11.+w.k));
  c+=beads*max(marks,.95*lane);
  c+=uGlow*.88*ink(f-.177,.012);
  c+=vec3(.817,.057,.032)*disk(w.p-vec2(.849,-1.23),.118);
  return vec4(c,1.);
}
`
export const sunset=`
vec4 pigment(Wing w){
  float arch=w.p.x+.26*w.p.y+.19*sin(3.4*w.p.y);
  float stripes=smoothstep(-.4,.15,cos(10.3*arch+.72*w.noise));
  float x=.31*w.p.x-.19*w.p.y+.17*w.light+.18*w.noise;
  vec3 metal=.54+.53*cos(6.283*(vec3(x)+vec3(.03,.318,.607)));
  vec3 c=mix(coal,mix(metal,uBody,.17),stripes);
  if(w.k>.5){
    c=mix(uDeep,mix(metal,uBody,.46),.32+.67*bell((w.s-.61)*5.2));
    c+=vec3(.54,.022,.006)*ink(w.s-.63,.071);
    c=mix(c,coal,pearl(w,.742,.051));
    c+=uGlow*.72*pearl(w,.879,.035);
  }
  c+=uGlow*ink(w.s-.949,.013);
  return vec4(c,1.);
}
`
export const birdwing=`
vec4 pigment(Wing w){
  float arc=w.s+.051*sin(6.9*w.v)+.041*w.noise;
  float leaf=smoothstep(.193,.287,w.s)*outAt(.669,.763,arc);
  float border=ink(arc-.871,.049)*outAt(.64,.83,w.v);
  float leading=outAt(.11,.18,w.v)*outAt(.82,.93,w.s);
  vec3 jade=mix(uBody,vec3(.028,.71,.937),w.light*.61);
  vec3 c=mix(coal,jade,.96*max(leading,border));
  float hind=outAt(.342,.51,abs(w.cell))*smoothstep(.107,.24,w.s);
  if(w.k>.5){
    c=mix(c,mix(jade,uGlow,.26),max(leaf,hind*.82));
    c=mix(c,coal,pearl(w,.638,.071));
    c+=uGlow*pearl(w,.834,.053);
  }else{
    c+=uGlow*.58*pearl(w,.28,.159)*outAt(.48,.73,w.v);
    c+=jade*leaf*.24;
  }
  // The gold travels along each vein from the hinge to the margin.
  float charge=smoothstep(uBirth+.01,uHit-.34,uT);
  float line=bell(w.cell*19.)*.74+border*.33;
  c+=mix(jade,uGlow,.84)*line*bell((arc-charge*1.15)*7.1);
  return vec4(c,1.);
}
`
