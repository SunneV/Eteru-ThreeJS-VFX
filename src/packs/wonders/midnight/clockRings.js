import {gl} from '../kit.js'
import {works} from './clockTime.js'

// Light that lies in rings round the middle. seat.x: 0 energy between the two
// rings of gold, 1 what they shed into the night, 2 the bell, 3 the blow,
// 4 a ripple of every tick, 5 the spark that draws the clock.
const band=works+gl`
vec4 bandOf(float k){
  // Inner and outer edge, place before the clock, light.
  float t=now(),b=t-STRIKE,s=t-BLOW;
  if(k<.5)return vec4(2.60,2.80,.03,s<0.?1.:0.);
  if(k<1.5)return vec4(3.22,4.62+2.2*stir.y,-.12,s<0.?max(mood.x,stir.y)*smoothstep(.2,1.1,t):0.);
  // The bell keeps its strength until it has crossed the rim.
  if(k<2.5){float r=bellAt();return vec4(max(0.,r-2.0),r+.45,.46,b>0.&&b<1.1?1.-smoothstep(.38,1.1,b):0.);}
  if(k<3.5){float r=9.6*(1.-exp(-2.3*s));return vec4(max(0.,r-4.2*(1.-exp(-4.*s))),r+.8,.2,s>0.&&s<1.0?exp(-1.6*s)*(1.-s)*(1.-s):0.);}
  if(k<4.5){float r=.4+3.4*beat.y;return vec4(max(0.,r-.6),r+.12,.09,beat.x>-.5&&beat.x<11.5&&beat.y<.62?(.45+.05*beat.x)*exp(-3.*beat.y):0.);}
  return vec4(2.35,3.95,.16,t<1.15?1.-smoothstep(.75,1.15,t):0.);
}
`
export const circle=band+gl`
vec3 surface(vec2 u){
  vec4 b=bandOf(seat.x);
  if(b.w<=0.)return vec3(0.,-9.,0.);
  float a=u.x*6.2831853,r=mix(b.x,b.y,u.y);
  return hung(vec3(sin(a)*r,cos(a)*r,b.z));
}
`
export const shine=band+gl`
vec4 paint(Hit h){
  float k=h.seat.x,t=now(),turned=h.uv.x,v=h.uv.y,a=turned*6.2831853;
  vec4 b=bandOf(k);
  vec2 d=vec2(sin(a),cos(a));
  vec3 warm1=mix(body,glow,.35),col=warm1;
  float hours=turned*12.,low=floor(hours),l=0.;
  int one=int(mod(low+11.,12.)+.5),two=int(mod(low+12.,12.)+.5);
  float left=smoothstep(0.,.1,sinceTick(float(one))),right=smoothstep(0.,.1,sinceTick(float(two))),mix1=smoothstep(.2,.8,hours-low);
  vec3 tint=mix(mix(warm1,hue[one],left),mix(warm1,hue[two],right),mix1);
  if(k<.5){
    // Threads that run round, with hot knots in them.
    vec2 e=d*spun(t*.55*turn);
    float n=strata(vec3(e*2.6,t*.5)),line1=pow(max(0.,1.-abs(2.*lattice(vec3(e*7.,v*1.6+n*2.-t*.4))-1.)),5.),x=v+.55*(n-.5);
    float knot=pow(.5+.5*cos(a*3.-t*2.6*turn+n*5.),14.);
    l=(.34*exp(-pow((x-.5)*5.,2.))+line1*.7)*smoothstep(0.,.18,v)*smoothstep(1.,.82,v)*(.55+1.3*knot)*(.35+.75*mood.x);
    col=mix(tint,glow,.10+.50*knot)*(1.+.8*knot);
    l*=smoothstep(0.,.08,t-drawnAt(turned)-.06);
  }else if(k<1.5){
    // Rays that breathe, stronger over an hour whose tick has fallen.
    float ray=lattice(vec3(d*8.+vec2(t*.10),v*.7-t*.22)),fine=lattice(vec3(d*31.,v*1.2-t*.5)),near=abs(hours-floor(hours+.5));
    int k1=near<.5&&hours-low<.5?one:two;
    float since=sinceTick(float(k1)),flash=smoothstep(0.,.05,since)*exp(-3.*max(0.,since));
    l=pow(1.-v,2.6)*(.04+.44*pow(ray,2.4)*(.35+.9*fine))+pow(1.-v,1.5)*flash*exp(-near*near*22.)*(.5+.9*fine);
    // At midnight all hours shine out at once.
    float ringing=stir.y,needle=pow(lattice(vec3(d*17.,pattern)),3.)*2.2+pow(lattice(vec3(d*46.,pattern+3.)),6.)*2.;
    l+=pow(1.-v,1.35)*ringing*(exp(-near*near*30.)*.75+needle*.9);
    l*=smoothstep(0.,.03,v)*b.w*smoothstep(0.,.2,t-drawnAt(turned)-.05);
    col=mix(mix(tint,hot[k1],.35*flash),mix(tint,glow,.45),ringing);
  }else if(k<4.5){
    // A front with torn matter trailing behind it.
    // The great one of the blow is made of all colours of the year.
    float big=step(1.5,k)*step(k,3.5),n=strata(vec3(d*3.2,k*7.+t*.8)),fine=lattice(vec3(d*mix(24.,46.,big),v*2.2-t*3.)),broad=lattice(vec3(d*9.,t*1.4+k)),x=v+mix(.10,.24,big)*(n-.5)+.05*big*(broad-.5);
    float front=exp(-abs(x-.80)*mix(34.,15.,max(big,step(3.5,k))))*mix(1.,2.3*smoothstep(.35,.80,broad)*(.15+fine*fine),big),behind=smoothstep(.02,.8,x)*step(x,.80)*pow(fine,2.6)*mix(1.,.4+1.2*broad,big);
    l=(front*(.7+.5*fine)+behind*.95)*b.w*smoothstep(1.,.90,v)*smoothstep(0.,.15,v);
    // The bell is one thick wave of gold, and a sound: finer rings follow it.
    if(k<2.5){
      float m=(v-.80)*(b.y-b.x),crest=exp(-m*m*(m>0.?60.:16.))*(.80+.35*broad);
      front=crest;big=.12;
      l=(.56*crest+.34*pow(.5+.5*cos(m*11.),7.)*step(m,-.25)*smoothstep(-1.7,-.3,m)*(.4+.9*fine)+.35*behind)*b.w*smoothstep(1.,.93,v)*smoothstep(0.,.15,v);
    }
    col=k>3.5?mix(hue[int(clamp(beat.x,0.,11.))],glow,.3*front):mix(mix(k<2.5?mix(body,glow,.12):warm1,mix(hue[one],hue[two],mix1),(k<2.5?.62:.50)*big),glow,front*front*(k<2.5?.22:.15))*(k<2.5?.72+.40*front:1.+.5*front);
  }else{
    float s=t-sparkAt(turned),r=mix(b.x,b.y,v)-3.02;
    l=exp(-(s*s*2600.+r*r*60.))*smoothstep(.03,.08,t);
    if(s>0.){
      float n=strata(vec3(turned*46.,r*5.-s*7.,2.)),wide=.045+.9*s;
      l=max(l,(exp(-r*r/(wide*wide))*exp(-7.*s)*smoothstep(.25,.75,n+.5*exp(-20.*s))*1.2+exp(-r*r*190.)*exp(-3.5*s))*smoothstep(0.,.02,s));
    }
    l*=b.w*smoothstep(0.,.1,v)*smoothstep(1.,.9,v)*smoothstep(1.,.985,turned);
    col=mix(body,glow,min(1.,l))*(1.+1.4*l);
  }
  // Light has no edge where it meets the ground.
  return vec4(col*force,min(1.,l)*smoothstep(.05,1.6,h.pos.y));
}
`
