// The wet tip circles back up its last stroke before running through the eye.
// The bristles lag behind the reservoir. Each keeps its own trail as it dries.
export const path=`
vec3 circleOf(float s,float v){
  float a=-.25*turn+s*(5.74-.28*brush_layout);
  float load=.097+.39*bell((s-.39)*5.)+.064*sin(23.*s+brush_pattern);
  float radius=1.88+v*load*brush_size+.09*sin(3.*a+brush_pattern);
  float squash=.82+.17*brush_layout;
  vec3 p=vec3(brush_direction*radius*cos(a)*squash,2.1+radius*sin(a),.28*sin(2.*a)+v*.06);
  p.x+=.50*(brush_path-1.)*p.y-.69*brush_direction*smoothstep(0.,.26,s);
  p.xz=spun((brush_path-1.)*1.6)*p.xz;
  return p;
}
vec3 cleave(float s,float v){
  vec3 top=circleOf(.706,0.);
  vec3 p=mix(top,vec3(0.,.09,0.),s);
  float pressure=sin(3.14159*s);
  p.x+=brush_direction*.91*sin(turn*s)*brush_path;
  p.z+=.83*pressure+.14*v;
  vec2 slope=vec2(brush_direction,.37+.39*cos(turn*s));
  float grip=.12+.39*bell((s-.52)*5.1)+.14*bell((s-.84)*11.);
  p.xy+=slope*v*grip*brush_size;
  return p;
}
float around(float t){return smoothstep(.16,1.56,t);}
float descend(float t){
  float u=unit((t-(uHit-.35))/.35);
  return u*u*(1.8-.8*u);
}
vec3 tip(float t){
  float sweep=around(t)-.294*smoothstep(1.54,1.87,t);
  return t<uHit-.35?circleOf(sweep,0.):cleave(descend(t),0.);
}
`
export const stroke=path+`
vec3 surface(vec2 uv){
  float clock=uT-trait.y,plunge=seat.x;
  float head=mix(around(clock),descend(clock),plunge);
  float s=uv.x*head,v=2.*uv.y-1.;
  float load=sin(3.14159*s);
  float pressure=mix(.43+.61*bell((s-.39)*4.),.48+.92*load,plunge);
  float hair=trait.x;
  float bend=sin(s*16.+trait.z*12.)+.56*sin(s*28.+trait.z*6.);
  float stiffness=.13+.87*trait.w;
  float shear=pressure*(.054+.11*stiffness)*bend;
  float offset=seat.y*(.59+.54*pressure)+shear*(.071+abs(seat.y));
  float lid=.07+.93*sqrt(max(0.,live(-.02,.16,.85,1.01,uv.x)));
  float width=seat.z*(1.+hair*(.86*pressure-.21+.35*bend));
  float z=(v*width+offset)*lid;
  vec3 p=plunge<.5?circleOf(s,z):cleave(s,z);
  float after=pickUp(uT-uHit-.015,1.31);
  float drag=lattice(vec3(s*9.31,trait.z,z));
  p.y-=after*(.39+1.47*abs(z))*drag+after*after*.93;
  p.xz+=after*(.23*p.xz+.08*breeze)+after*vec2(.31*brush_direction,.12)*drag;
  return p;
}
`
export const dryBrush=path+`
vec4 paint(Hit h){
  if(h.pos.y<.024)discard;
  float v=h.uv.y*2.-1.,t=uT-h.trait.y,cut=h.seat.x;
  float end=mix(around(t),descend(t),cut),s=h.uv.x*end;
  float id=h.trait.w+brush_pattern;
  float fibre=strata(vec3(s*11.,v*9.+2.5*sin(6.*s),id));
  float streak=lattice(vec3(s*7.,v*39.+fibre*2.,id));
  float tines=lattice(vec3(s*3.1,v*17.+fibre*1.41,id));
  float grain=lattice(vec3(s*194.,v*32.,id));
  float dry=.31*fibre+.29*streak+.13*grain+.27*tines;
  float head=bell((s-end)*16.)*outAt(1.56,1.77,t)+cut*bell((s-end)*9.);
  float taper=.71+.16*live(-.05,.1,.84,1.12,s)+.12*head;
  float edge=taper-abs(v)+1.04*(dry-.5);
  float age=smoothstep(uHit+.12,uHit+1.57,t+.49*(1.-s)+.12*fibre);
  float left=min(edge,dry+.03-.86*age-.21*abs(v));
  float split=smoothstep(.04,.31,tines+.32*grain+.15*head);
  float pressure=bell((s-.39-.11*cut)*4.7);
  float canal=lattice(vec3(s*5.,v*48.+.81*sin(9.*s),id));
  float gap=smoothstep(.52,.8,canal+.17*(1.-pressure))*h.trait.x;
  float coverage=smoothstep(-.075,.035,left)*smoothstep(0.,.05,end)*split*(1.-.93*gap);
  float scar=bell((t-uHit-.055)*6.)+.41*bell((s-1.+.95*pickUp(t-uHit,4.1))*8.);
  float rim=bell(15.*(edge-.11));
  float hair=smoothstep(.63,.81,dry+.06*head);
  float warm=bell((s-.37-.09*sin(2.*t))*6.);
  float cutEdge=smoothstep(.22,.85,v+fibre-.5);
  vec3 black=uDeep*(.32+.94*fibre);
  vec3 rust=uBody*(.53+.16*streak+.37*tines+head+scar*.83);
  vec3 paper=uGlow*(.52+.47*grain+head);
  float fibres=smoothstep(.24,.7,.76*tines+.24*streak);
  float load=.14*cutEdge+.42*cut+rim*.41+.34*head+.18*scar+.18*warm;
  vec3 inkColor=mix(black,rust,unit(load*(.57+.61*fibres)));
  inkColor=mix(inkColor,paper,unit(hair+.17*rim+.15*head+.097*h.trait.x));
  float gleam=bell((v-.41+.095*sin(s*11.)+.13*(fibre-.5))*23.);
  float meniscus=bell(22.*(canal-.66))*(.2+.63*pressure)*tines;
  inkColor+=uGlow*.49*meniscus+uBody*(.19*gleam+.22*pressure*tines);
  inkColor+=uGlow*(.71+1.12*scar)*gleam*(.22+.78*tines)+uBody*hair*.33;
  return vec4(inkColor*(.74+.3*uPower),coverage*h.seat.w*outAt(.84,1.,age));
}
`

// A reservoir of pigment rides the end of the brush. The drop flattens on contact.
export const bead=path+`
vec3 surface(vec2 uv){
  float a=turn*uv.x,v=uv.y*3.14159;
  float size=(.18+.043*sin(8.*uT)+.094*smoothstep(1.62,1.88,uT))*live(.01,.27,uHit,uHit+.079,uT);
  vec3 tipAt=tip(uT),d=tipAt-tip(uT-.018);
  float speed=length(d),drive=smoothstep(.02,.38,speed);
  vec3 forward=normalize(d+vec3(.0,.001,.001));
  vec3 right=normalize(cross(forward,vec3(.0,.0,1.)));
  vec3 side=cos(a)*right+sin(a)*cross(right,forward);
  float back=.5-.5*cos(v);
  float radius=sin(v)*(1.+drive*(.25-.91*back));
  float edge=.13*drive*bell((back-.23)*6.)*sin(a*4.+uT*17.);
  vec3 p=side*radius*(1.+edge)+forward*(cos(v)-1.96*drive*back*back);
  float crush=smoothstep(uHit-.04,uHit+.02,uT);
  p.y*=1.-.89*crush;
  p.xz*=1.+1.16*crush;
  return tipAt+p*size;
}
`
export const glossInk=`
vec4 paint(Hit h){
  float spec=gloss(h.normal,h.view,23.),edge=fresnel(h.normal,h.view,3.);
  float split=bell((uT-uHit+.012)*14.);
  vec3 color=mix(uDeep*.5,uBody*1.4,unit(edge+.74*keyed(h.normal)+split));
  return vec4(color+uGlow*(spec*3.+edge*.7+.27*split),1.);
}
`
// A pool left by a slower bristle hangs from the underside of the stroke.
// The filament necks down, the heavy end falls and spreads on the floor.
export const drip=path+`
vec3 surface(vec2 uv){
  float painted=smoothstep(seat.x,seat.x+.067,around(uT));
  if(painted<.001)return vec3(0.);
  vec3 from=circleOf(seat.x,seat.y);
  float age=uT-seat.w;
  float full=smoothstep(-.64,.0,age);
  float radius=seat.z*painted*(.38+.62*full);
  float hang=.11+(.27+.67*trait.y)*full*full;
  float fall=sqrt(max(.0,(from.y-hang-.032)/6.7));
  float air=clamp(age,.0,fall);
  float landing=pickUp(age-fall,22.);
  vec3 centre=from+vec3(.29*brush_direction*air,-hang-6.7*air*air,.16*air);
  float a=turn*uv.x;
  vec3 side=vec3(cos(a),0.,sin(a));
  float v=uv.y;
  if(v<.5){
    float u=2.*v;
    vec3 along=mix(from,centre,u);
    float taper=.17+.73*pow(abs(2.*u-1.),3.);
    float pinch=outAt(-.15,.011,age+.083*bell((u-.39)*4.));
    return along+side*radius*taper*pinch;
  }
  float k=2.*v-1.,phase=k*3.14159;
  float squash=(1.-.94*landing)*(1.26+.54*full);
  float width=sin(phase)*(.52+.92*k);
  vec3 edge=side*width;
  edge.y=cos(phase)*squash;
  edge.x*=1.+1.53*landing;
  edge.z*=1.+.71*landing;
  centre+=edge*radius;
  centre.y=max(.028,centre.y);
  return centre;
}
`
export const glossDrip=`
vec4 paint(Hit h){
  float wet=outAt(.0,1.1,uT-h.seat.w);
  float thread=outAt(.42,.54,h.uv.y);
  float edge=fresnel(h.normal,h.view,3.);
  float light=gloss(h.normal,h.view,21.);
  float dark=step(.49,h.trait.x);
  vec3 dye=mix(uBody,uDeep*.36,dark*.79);
  vec3 film=dye*(.37+.68*keyed(h.normal))+uBody*edge*.46;
  film+=uGlow*(.39*edge+2.4*light)*(.22+.78*wet);
  float alpha=mix(outAt(2.94,uDuration-.14,uT+.42*h.trait.w),outAt(-.043,.0,uT-h.seat.w),thread);
  return vec4(film*(.69+.38*uPower),alpha);
}
`
