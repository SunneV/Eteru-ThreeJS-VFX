// Span stations line up exactly over the hamuli. The rear surface spends
// its extra columns on the basal lobe, then shares each forewing station
// shifted by a third of the grid. All column counts must divide by three.
const base=`
uniform vec4 uHinge,uWing,uRest,uPair;
float station(float u,float hind){
  float t=min(1.,u/.653);
  float inset=1.-(1.-t)*(1.-t)*(1.+.67*t);
  float r=u-hind*inset/3.;
  return r+uWing.z*r*(1.-r);
}
`

// A vespid plaits the posterior panel under the anterior one, then draws
// the narrow package alongside the gaster. The hindwing slides underneath.
const vespid=`
  float plait=smoothstep(.041,.673,closed);
  float crease=.498+.093*(1.-s);
  float flap=width*max(0.,across-crease);
  float angle=plait*(2.966-.074*side*uEffort.z);
  float tucked=smoothstep(.039,.836,under)*hind*smoothstep(.0,.117,s);
  x+=flap*(1.-cos(angle));
  y-=flap*sin(angle);
  x=mix(x,edge-width*(.4715+.269*(v-.5)*tip),tucked);
  // The sliding hindwing must clear the descending free margin at the
  // deepest part of the fold, not only in the two stable positions.
  float envelope=width*(1.-crease)*sin(angle);
  y=mix(y,-.068-.078*width*arch-envelope,tucked);
  float yaw=1.-smoothstep(.056,.976,closed);
  float lean=.113;
`

// Bees use two overlapping, unpleated blades. The shorter one lags on
// release, with its anal lobe nesting below the forewing at rest.
const bee=`
  float tucked=hind*smoothstep(.041,.932,under)*smoothstep(.0,.117,s);
  x=mix(x,edge-width*(.5625+.633*(v-.5)*tip),tucked);
  // A small gap under the forewing closes precisely at the first
  // shared station. Do this before torsion so it survives a steep bank.
  y-=.023*hind*arch*(1.-smoothstep(.471,.663,u));
  y-=tucked*(.041+.026*arch);
  float yaw=1.-closed;
  float lean=-.433;
`

const beeCover=`
  float tail=max(0.,-p.x-.32);
  float drape=closed*smoothstep(.038,.474,s);
  p.y-=drape*tail*clamp(.77*uJoints.x,-.12,.191);
  p.z+=drape*(.089*arch+.073);
  // Preserve the gap over the moving tergites while she bends to feed.
  vec2 qBack=vec2((p.x+.908)/.829,(p.z-uSteer*side*tail)/(.419*uRest.w));
  float back=.099+.436*uRest.w*sqrt(max(.0,1.-dot(qBack,qBack)))-tail*uJoints.x;
  p.y+=smoothstep(.114,.334,s)*max(0.,back-p.y);
  vec2 flank=vec2((p.x+.89)/.793,(p.y-.022+tail*uJoints.x)/(.456*uRest.w));
  float wall=.052+uSteer*side*tail+.417*uRest.w*sqrt(max(.0,1.-dot(flank,flank)));
  p.z+=(1.-closed)*smoothstep(.036,.183,s)*max(0.,wall-p.z);
`
const flank=`
  float tail=max(0.,-p.x-.409);
  float cover=closed*smoothstep(.012,.253,s);
  p.z+=cover*(.058*arch+.058);
  p.y-=cover*.057*tail;
  vec2 flank=vec2((p.x+1.265)/1.057,(p.y+.018+uJoints.z*tail)/(.546*uRest.w));
  float wall=.082-uTools.x*side*tail+.496*uRest.w*sqrt(max(.0,1.-dot(flank,flank)));
  p.z+=smoothstep(.042,.253,s)*max(0.,wall-p.z);
`

export function foil(wasp,watched=false){
  const rig=wasp?(watched?'uniform vec4 uWatch;':''):'uniform vec3 uFlex;uniform float uSteer;'
  return base+rig+`
vec3 wingPoint(vec2 q,float side,float hind){
  float u=clamp(q.x,0.,1.),v=q.y;
  float s=station(u,hind),arch=sin(3.141593*s);
  float closed=uPair.x,under=uPair.y,brake=uPair.z;
  float root=hind*(1.-smoothstep(.0,.244,s));
  float arc=sqrt(max(.0,1.-s*s*s*s*s*s));
  float tip=sqrt(max(0.,1.-u*u*u*u));
  float width=uWing.y*sin(min(1.,1.61*s)*1.570796)*arc;
  float edge=.169*s+.077*arch-.326*(1.-arc);
  float lobe=hind*v*tip;
  float across=mix(v,1.+(.16+.356*smoothstep(.151,.492,s))*lobe,hind);
  float bank=${wasp?'uEffort.z':'uEffort.w'};
  float drive=${wasp?'uEffort.w':'uEffort.y*uFlex.z'};
  // Vary the two stroke arcs through a bank while keeping the marginal
  // hooks on the same station, even where the hind blade joins the spar.
  float work=drive*(1.-closed)*(1.-.094*bank*side);
  float lag=${wasp?'uEffort.y':'uFlex.x'}*s*s+.35*uPair.w*s*across;
  ${wasp?'':'lag+=.327*uFlex.y*s*s*across;'}
  float phase=uEffort.x+lag+bank*side*.152;
  float beat=sin(phase-.164*cos(phase));
  ${watched?'beat=mix(beat,beat*(.7+.3*beat*beat),uWatch.w);':''}
  // The distal trailing edge changes incidence after the leading spar.
  float stream=sin(phase-.527-1.42*s-.616*across);
  float sail=sin(3.141593*across)*width;
  float x=edge-width*across;
  float y=sail*(.061+.079*work*stream+.047*brake);
  y-=lobe*width*(.073+.119*work*cos(phase-.68));
  ${wasp?vespid:bee}
  float roll=work*(.58*cos(phase)+.132*sin(phase*2.)+.119*s*stream);
  float torsion=mix(lean,roll*(.44+.56*s),yaw);
  float lift=.421+.537*beat*min(1.245,work)+.082*brake+.091*bank*side;
  float pitch=mix(.0,lift,yaw);
  float sweep=mix(uRest.x,.253+uRest.z*work*cos(phase)+.051*bank*side,yaw);
  vec3 p=vec3(x,y,uWing.x*s);
  p.xy=spun(torsion)*p.xy;
  p.y+=arch*(.139*work*cos(phase)+closed*uRest.y);
  p.yz=spun(-pitch)*p.yz;
  p.xz=spun(sweep)*p.xz;
  p.x-=root*uHinge.w;
  p.y-=root*.033;
  p.z-=root*.016;
  p.x+=uWing.w*arch*arch*(1.-closed);
  p+=uHinge.xyz;
  ${wasp?flank:beeCover}
  p.z*=side;
  return p;
}
vec3 surface(vec2 q){
  vec3 p=world(wingPoint(q,seat.x,seat.y));
  return ${wasp?'mirrorPoint(p)':'p'};
}
`
}
