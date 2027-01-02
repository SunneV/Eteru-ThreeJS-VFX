import {maxShots} from './targets.js'

// The same spine drives the projectile, its trailing threads and the
// exhaust. A delayed fragment evaluates the old pose instead of translating a
// frozen sprite. There is no frame history to lose when scrubbing backwards.
export const pathCode=`
  attribute vec4 lane;
  uniform vec3 launch,contact,destination,side,up;
#ifdef MOVING_LAUNCHER
  uniform vec3 releases[${maxShots}],intercepts[${maxShots}];
#endif
  uniform vec3 salvoSites[${maxShots}],salvoEnds[${maxShots}];
  uniform float calibre,travel,delay,count,pierce,breach,channels,spread,weight,phaseShift,turbulence;
  uniform int shape;
  const int LASER=0,TWIN=1,ARC=2,PRISM=3,DRILL=4,HELIX=5,PLASMA=6,SOLAR=7,COMET=8;
  const int ROCKET=9,SWARM=10,VOIDSTAR=11,RAIL=12,CRESCENT=13,PULSAR=14,PULSE=15;
  bool isBeam(){return shape<=DRILL;}
  bool missile(){return shape==ROCKET||shape==SWARM;}
  float speedAt(float t){
    float u=sat(1.+t/travel);
    return missile()?mix(u,u*u*u,.42):u;
  }
  float residual(float t){
    return 1.-smoothstep(.0,.13,t-pierce*breach);
  }
  vec3 curve(vec2 q){return q.x*side+q.y*up;}
  vec3 spine(float t,float slot,float branch){
    float u=speedAt(t);
    float k=sat(t/breach)*pierce;
    vec3 strike=count>1.?salvoSites[int(slot)]:contact;
    vec3 finish=count>1.?salvoEnds[int(slot)]:destination;
    vec3 origin=launch;
#ifdef MOVING_LAUNCHER
    origin=releases[int(slot)];
    strike=mix(intercepts[int(slot)],strike,smoothstep(.0,.072,t));
#endif
    vec3 base=mix(mix(origin,strike,u),finish,k);
    float arc=sin(u*3.14159265);
    float a=slot*TAU/count+phaseShift;
    vec2 p=vec2(0.);
    if(shape==TWIN)p=polar(u*TAU*1.35+branch*TAU*.5+seconds*4.)*.52;
    if(shape==PRISM)p=polar(branch*TAU/channels+phaseShift+seconds*1.4)*1.6;
    if(shape==DRILL)p=polar(branch*TAU/channels+u*TAU*4.-seconds*8.)*.3;
    if(shape==ARC){
      float frame=floor(seconds*24.);
      vec2 j=vec2(u*16.,frame+branch*7.);
      float z=seed+branch;
      p=vec2(n2(j+z),n2(j+z*2.7))-.5;
      p+=.32*vec2(hash(floor(j)*2.+z)-.5,hash(floor(j)*2.+z*3.)-.5);
      p*=1.24+.32*branch;
    }
    if(shape==COMET)p=polar(a+u*1.45)*(1.32+.34*sin(a+1.));
    if(shape==ROCKET)p=vec2(.84*sin(a*.84+u*2.4),1.85-.34*u);
    if(shape==SWARM)p=polar(a+.5*cos(u*5.+a))*(1.71+.28*sin(a))+vec2(0.,.35);
    if(shape==VOIDSTAR)p=vec2(-.37,.46);
    if(shape==CRESCENT)p=vec2(-.6*sin(a),.8);
    if(shape==PULSE)p=vec2(0.,.28*(mod(slot,2.)-.5));
    return base+curve(p)*spread*unitSize*arc;
  }
  // A missile is anchored at the nose. Keep its motor, flames and
  // lingering exhaust on the same curved flight path behind the airframe.
  float bodyScale(){return unitSize*calibre;}
  vec3 directionAt(float t,float slot){
    vec3 a=spine(max(-travel,t-.028),slot,0.);
    vec3 b=spine(min(pierce*breach,t+.002),slot,0.);
    return normalize(b-a+.0001*(contact-launch));
  }
  vec3 wingAxis(vec3 n,float clock,float slot){
    vec3 z=normalize(cross(n,up));
    vec3 y=cross(z,n);
    float tilt=.58*sin(5.4*clock+phaseShift+slot);
    return y*cos(tilt)+z*sin(tilt);
  }
  bool twins(){return shape==HELIX||shape==SOLAR;}
  vec3 nozzle(vec3 p,float t,float slot,float fibre,float lag){
    vec3 n=directionAt(t,slot);
    vec3 wing=wingAxis(n,seconds-lag,slot);
    float arm=mod(fibre,2.)<.5?-1.:1.;
    if(twins()){
      float r=shape==HELIX?.59:.32;
      float spin=shape==HELIX?lag*18.:lag*5.2;
      vec3 axis=wing*cos(spin)+cross(n,wing)*sin(spin);
      vec3 hub=-n*(shape==HELIX?1.26:.29);
      p+=unitSize*(hub+axis*r*arm);
    }
    if(shape==RAIL)p-=unitSize*n*1.95;
    if(shape==PULSE)p-=unitSize*n*1.32;
    if(shape==COMET)p-=unitSize*n*.72;
    return p;
  }
  vec3 motor(vec3 nose,float t,float slot){
    return nose-directionAt(t,slot)*(bodyScale()*1.04);
  }
  vec2 normalTo(vec3 d){
    vec2 v=(modelViewMatrix*vec4(d,0.)).xy;
    return normalize(vec2(-v.y,v.x)+vec2(.000001));
  }
  float pixelScale(){return unitSize*length(modelViewMatrix[1].xyz);}
`

export const wakeVertex=pathCode+`
  varying vec4 beam;
  varying vec3 data;
  void main(){
    float u=position.x,edge=position.y;
    float slot=mod(lane.x,count);
    float j=floor(lane.x/count),branch=mod(j,channels),fibre=floor(j/channels);
    float t=age-slot*delay;
    float k=t+travel;
    float tail=missile()?1.02:shape==COMET?.78:shape==RAIL?1.18:shape==PULSE?.28:shape==PULSAR?min(.71,.48*travel):.68;
    float last=t-(1.-u)*tail;
    float elapsed=isBeam()?mix(-travel,clamp(t,-travel,pierce*breach),u):last;
    float ahead=step(-travel,elapsed);
    float behind=isBeam()?1.-smoothstep(.3,.72,t-pierce*breach):1.-smoothstep(.0,.12,last-pierce*breach);
    float live=ahead*behind*step(0.,k);
    if(missile())live*=1.-smoothstep(.03,.31,t-pierce*breach);
    float at=clamp(elapsed,-travel,pierce*breach);
    vec3 p=spine(at,slot,branch);
    if(missile())p=motor(p,at,slot);
    if(shape==SOLAR||shape==RAIL||shape==COMET||shape==PULSE)p=nozzle(p,at,slot,fibre,(1.-u)*tail);
    float angle=phaseShift+fibre*2.38+lane.z*2.;
    float spin=angle+u*6.+t*3.;
    float outer=(1.-u)*u*3.2;
    float width=weight*mix(.18,1.,u);
    if(missile())width*=.53+.47*u;
    bool thread=fibre>=(twins()?2.:1.);
    if(isBeam()){
      width=weight*(.88+.12*sin(17.*u+seconds*31.));
      if(shape==ARC)width*=1.-.18*branch;
      if(fibre>0.)p+=curve(polar(spin*1.7))*outer*(.053+.1*lane.y)*unitSize*turbulence;
    }else if(thread){
      float wing=missile()?.11*calibre:.42;
      if(shape==COMET||shape==PULSE)wing=.14;
      if(shape==VOIDSTAR)wing=.52;
      if(twins())wing=.18;
      if(shape==RAIL)wing=.07;
      if(shape==PULSAR)wing=.91;
      float turns=shape==VOIDSTAR?16.:7.;
      float phase=angle+turns*u*(1.+.04*lane.z)+seconds*3.;
      float drift=wing*outer*(.57+.56*lane.w)*(.36+.64*turbulence);
      if(shape==PULSAR){
        float pulse=.86+.14*cos(11.*seconds+seed);
        phase=fibre*TAU/9.+u*4.2+seconds*2.7;
        drift=pulse*(.24+.51*u)*(.81+.28*lane.w);
      }
      p+=curve(polar(phase))*drift*unitSize;
    }
    if(thread)width*=.13+.14*lane.w;
    if(twins())width*=.73;
    if(shape==PULSAR)width*=.72+.21*sin(11.*seconds-8.*u+seed)+.32*u;
    vec3 tangent=spine(min(pierce*breach,at+.013),slot,branch)-spine(max(-travel,at-.013),slot,branch);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.xy+=normalTo(tangent)*width*edge*pixelScale();
    gl_Position=projectionMatrix*eye;
    float pulse=sin(u*36.-seconds*33.+lane.z*3.)*.5+.5;
    float primary=thread?.56:1.;
    float k0=shape==ARC?1.-branch*.17:missile()?(.3+.7*u*u):1.;
    if(shape==ROCKET)k0*=.82;
    beam=vec4(u,edge,live*primary*k0,branch);
    data=vec3(pulse,isBeam()?1.:0.,thread?1.:0.);
  }
`
export const wakePixel=`
  uniform int shape;
  varying vec4 beam;
  varying vec3 data;
  void main(){
    float x=beam.x,r=abs(beam.y);
    float axis=ridge(r,data.z>0.?3.:11.);
    float halo=ridge(r,3.8);
    float stroke=axis*1.48+halo*.87;
    float taper=mix(smoothstep(0.,.9,x),.79+.22*data.x,data.y);
    if(shape==14){
      stroke*=data.z>.5?.77:.45;
      stroke+=.42*ridge(r-.37,7.)*data.x;
      taper*=1.-smoothstep(.84,1.,x);
    }
    float heat=axis*.9+data.x*.12;
    vec3 dye=mix(hue,pearl,sat(heat+.18*step(.5,data.z)));
    if(shape==3)dye=mix(dye,mix(ink,pearl,beam.w*.25),.42);
    float glow=stroke*taper*beam.z*(1.-smoothstep(.62,1.,r));
    gl_FragColor=vec4(dye,glow*strength);
  }
`
