import {gl} from '../showKit.js'
import {arrivals} from './arrivals.js'

// What leads the sparks of a flag.
const heads=gl`
// A comet that sews, as a place on the flag: three rows there and back in
// arcs that swing. part: share of the time to form. which: 0 from above, 1
// from below. x across, y up, z before and behind, one height long.
vec3 sewAt(float part,float which){
  float q=3.*(part-.16)/.72,n=floor(max(0.,q)+.5),row=clamp(n-1.+smoothstep(-.34,.34,q-n),0.,2.),x=.5-.5*cos(3.14159*clamp(q,0.,3.));
  float y=which<.5?(5.5-2.*row)/6.:(.5+2.*row)/6.;
  return vec3(x*1.04-.02,y+.055*sin(q*6.1+which*2.6+.8)*smoothstep(-.2,.6,q),(which-.5)*.22*cos(q*3.14159)+.05*sin(q*8.3));
}
// How far the staff has shot up.
float drawnAt(float part){float w=2.356*max(0.,part-.07)/.56;return 1.-exp(-.8*w)*(cos(w)+.8*sin(w));}
`
// The way of one spark of a flag: out of the blow, into its place, and out of
// it again. Every place follows from the moment alone, so a tail is the same
// way a little earlier.
// seat: place on the flag, colour + 16 x what it is, room it has. trait: free
// numbers, the last is the turn of a star. own: when it comes home (0 to 1, or
// for a torn spark the second it is torn), how far it streams, seconds it
// burns before it is lit again, its size.
//   0 a field of colour  1 a star  2 the frayed edge  3 the staff  4 torn off
//   by the wind  5 dark smoke  6 a head that leads, or what it sheds
// Three ways to form that take their time: a ball that turns into ribbons, a
// winding out of the staff, two comets that sew.
const gathering=gl`
// Which of two sewing comets comes for this spark, and when.
vec2 sewn(){
  float u=clamp(seat.x,0.,1.),band=floor(clamp(seat.y,0.,.999)*6.),which=1.-mod(band,2.),n=which<.5?(5.-band)*.5:band*.5,along=mod(n,2.)<.5?u:1.-u;
  return vec2(which,when.y*(.16+.24*(n+acos(1.-2.*along)/3.14159)+.05*trait.x*trait.x));
}
// Nought while it flies in, one when it is at home and begins to burn there.
float settled(float t){
  float home1=FORM>1.5?sewn().y/when.y+.16:FORM>.5?.46+.40*clamp(seat.x,0.,1.)+.08*trait.x:.60+.31*own.x+.06*trait.x;
  return smoothstep(-.03,.17,(t-when.x)/when.y-home1);
}
float landed(float t){return 0.;}
float flying(float t){return 1.;}
float pulseAt(float u,float t){return 0.;}
`
const forming=gl`
// home: its place at this moment.
vec3 formAt(float t,vec3 home){
  // The shell opens in four waves, or all of them would burn in one spot.
  float f=when.y,s=max(0.,t-when.x-floor(trait.y*4.)*.035*f),k=kindOf(),u=clamp(seat.x,0.,1.),big=cloth.y;
  if(k>2.5&&k<3.5)return home;
  vec3 right,up,front;frame(right,up,front);
  vec3 d=ballAt(fract(trait.x*17.3+trait.y*3.7)*6.2832,trait.z*2.-1.);
  if(FORM>1.5){
    // It rides unseen in its comet until it is thrown out where it belongs,
    // showers down behind it and swings into its place.
    vec2 of=sewn();float q=max(0.,t-when.x-of.y),e=swing(q-.02*f,f*(.13+.13*trait.y));
    vec3 from=cometAt(of.y,of.x)+(d*.20+right*.10)*big*(1.-exp(-9.*q/f))-up*big*.9*q*q/(f*f);
    return mix(from,home,e);
  }
  float out1=1.-exp(-(3.4+3.4*fract(trait.z*5.7))*s/f);
  if(FORM>.5){
    // To the staff first, and from there out in a winding.
    float e=swing(s-f*(.10+.40*u+.08*trait.x),f*.42);
    vec3 row=vec3(0.,pole.y,0.)+right*pole.x+front*pole.z+up*((seat.y-.5)*cloth.y),off=home-row;
    vec3 way1=mix(heart+d*big*(.25+.35*trait.y)*out1,row+d*.05*big,smoothstep(0.,.16+.40*u+.08*trait.x,s/f));
    // Every row starts at another angle: a screw of light, not a folded flag.
    float left=1.-min(1.,e),a=turn*left*(4.6+2.4*seat.y+1.1*(trait.y-.5)),x=dot(off,right)*e*(1.-left*(.35+.35*trait.z))+.5*big*left*e*trait.z,side=cos(a)*x,near=sin(a)*x,room=.19*big;
    // Behind the staff and before the eye there is little room, so the winding
    // is flat on these sides.
    if(side<0.)side=-room*(1.-exp(side/room));
    if(near>0.)near=2.2*room*(1.-exp(-near/(2.2*room)));
    return mix(way1,row+right*side+front*near+(front*dot(off,front)+up*dot(off,up))*e,smoothstep(0.,.3,e));
  }
  // Out as a hollow ball with a small heart in it. A spark flies to the side
  // on which it is at home, so that every colour has its own part of the ball.
  // Before it stops, a row finds one way and streams in as a ribbon that turns.
  // The ball rises to where the flag will stand.
  vec3 core=mix(heart,middle(right,up,front),.8*smoothstep(0.,.45,s/f));
  d=normalize(d+(home-core)/big*1.5);
  float e=swing(s-f*(.21+.31*own.x+.06*trait.x),f*.46),turned=smoothstep(.22,.58,s/f);
  float far=big*(trait.x<.2?.14+.20*trait.y:.40+.34*trait.y),band=floor(clamp(seat.y,0.,.999)*6.),a=band*2.4+pattern+turn*(1.2*s/f+.45*trait.y),lean=sin(band*4.1+pattern);
  vec3 arm=(right*cos(a)+up*sin(a))*sqrt(1.-.5*lean*lean)+front*lean*.7;
  vec3 off=core+normalize(mix(d,arm,.88*turned)+1e-4)*far*out1*(1.+.10*turned)-home;
  float w=turn*(1.3+.9*fract(band*.618))*min(1.,e),c=cos(w),n=sin(w),x=dot(off,right),y=dot(off,up);
  return home+(right*(x*c-y*n)+up*(x*n+y*c)+front*dot(off,front))*(1.-e);
}
`
const flightOf=([form,leave],lifted,early=gathering,late=forming)=>heads+gl`
// How it forms and how it ends. They stand here as numbers, so that a card
// prepares the ways of this flag only and not all of them.
const float FORM=${form.toFixed(1)},LEAVE=${leave.toFixed(1)};
uniform vec4 ways,staff;
// The ground is where the effect stands. Under a flag that hangs in the air there is none.
float landAt(){return modelMatrix[3].y>1.?-60.:ways.z;}
uniform vec3 heart;
// ways: how it forms, how it ends, the ground, seconds a spark burns at the
// end. staff: its foot and its top over the middle of the flag, the room of
// a spark in metres.
float kindOf(){return floor(seat.z/16.);}
vec3 ballAt(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
// Nought to one with a little swing over the place, at rest at both ends.
float swing(float s,float reach){float w=2.356*max(0.,s)/reach;return 1.-exp(-.8*w)*(cos(w)+.8*sin(w));}
vec3 middle(vec3 right,vec3 up,vec3 front){return vec3(0.,pole.y,0.)+right*(pole.x+.46*cloth.x)+front*pole.z;}
// Some sparks fall to the ground and glow there, the others go out on the way.
float lasts(){return step(fract(trait.x*7.3+trait.y*2.1),LEAVE>1.5?.55:.36);}
// The moment at which this spark leaves its place.
float freeAt(){
  float k=kindOf(),l=when.w,u=seat.x,v=seat.y;
  if(k>3.5&&k<4.5)return own.x;
  if(k>2.5&&k<3.5)return when.z+l*(.10+.9*trait.y);
  if(LEAVE<.5)return when.z+l*(.80*(1.-u)+.16*trait.x)+.05*l*sin(v*9.+pattern);
  if(LEAVE<1.5)return when.z+l*(.70*length((seat.xy-.5)*vec2(1.25,.8))+.12*trait.x);
  return when.z+l*(.74*v+.22*trait.x)+.06*l*sin(u*11.+pattern);
}
float burnOf(){
  float k=kindOf(),any=fract(trait.x*7.3+trait.y);
  if(k>4.5)return .30+.25*any;
  if(k>3.5)return .55+.65*any;
  return ways.w*(k<2.5&&lasts()>.5?.88+.12*any:.28+.36*any);
}
// A seated spark is lit, streams downwind, goes out and is lit again. x: how
// far through this life it is. y: which life it is.
vec2 breathAt(float t){float q=t/own.z+trait.x*7.+trait.y*3.;return vec2(fract(q),floor(q));}
${early}// How bright the spark is in its life, set by homeAt.
float alight=1.;
// The staff is a thin jet of golden fire. Most sparks run up in it, some fall
// out of it, and at its top it ends in a crackling tuft. Metres from its line.
vec3 jetAt(float t,float back){
  float high=staff.y-staff.x,big=sqrt(cloth.y/5.66),grown=max(0.,drawnAt((t-when.x)/when.y)),q,h,age;vec3 c;
  if(trait.w<.60){
    q=t*(5.5+3.*trait.x)*big/high+trait.y*9.;c=cellular3(vec3(trait.xy*31.,floor(q)));
    h=max(0.,fract(q)-back*.42*big/high);
    alight=step(fract(q),grown)*(.45+.9*c.z)*smoothstep(1.,.93,fract(q));
    return vec3((c.xy-.5)*.075*big+vec2(.035*big*sin(h*high*2.6/big-t*11.),0.),staff.x+h*high).xzy;
  }
  float life1=trait.w<.84?.62:.34;
  q=t/life1+trait.y*9.+trait.x*3.;c=cellular3(vec3(trait.xy*53.,floor(q)));age=max(0.,fract(q)*life1-back*.10);
  if(trait.w<.84){
    h=c.x*min(1.,grown);alight=step(.1,grown)*(1.-fract(q)*fract(q))*(.35+.8*c.z)*smoothstep(0.,.08,fract(q));
    return vec3((c.y-.35)*1.5*big*age,staff.x+h*high+(1.6*c.z*age-3.9*age*age)*big,(c.z-.5)*1.1*big*age);
  }
  vec3 d=ballAt(c.x*6.2832,.25+.75*c.y);
  alight=step(.93,grown)*(1.-fract(q))*step(.32,fract(t*17.+trait.x*9.))*1.5;
  return vec3(d.x,0.,d.z)*.42*big*(1.-exp(-7.*age))*(.5+c.z)+vec3(0.,staff.y+(d.y*2.2*age-4.*age*age)*big,0.);
}
// Its place at a moment. back: a part of its life earlier, for the tail.
vec3 homeAt(float t,float back){
  vec3 right,up,front;frame(right,up,front);float k=kindOf(),deep;
  if(k>2.5&&k<3.5){vec3 j=jetAt(t,back);return vec3(0.,pole.y,0.)+right*(pole.x-.02*cloth.y+j.x)+up*j.y+front*(pole.z+j.z);}
  // The cloth is asked in one place only: every place more makes the card
  // prepare its loop once more, and a reader waits for that.
  vec2 q=seat.xy;float lift=0.;
  if(k>.5&&k<1.5)alight=1.;
  else{
  vec2 b=breathAt(t);vec3 c=cellular3(vec3(trait.xy*47.,b.y));
  float still=settled(t),x=max(0.,b.x-back),blown=gustAt(seat.x,t).y*wind.x;
  alight=mix(1.,smoothstep(0.,.05,b.x)*(1.-smoothstep(.42+.38*c.z,1.,b.x))*(.50+.85*c.z)+1.1*exp(-b.x*15.),still);
  // A spark that draws a sign burns on without a break, or no one could read it.
  alight=mix(alight,.98+.30*sin(t*(2.+4.*trait.x)+trait.y*40.),still*step(own.y,.0125)*step(k,.5));
  // Metres downwind. A gust draws the tongues out.
  float go=own.y*cloth.y*(.55+.90*c.x)*(1.+1.5*blown)*still,edge=k>1.5?sign(seat.y-.5)*step(.5,abs(seat.y-.5)):0.;
  q+=vec2((x-(k>1.5?0.:.32))*go/cloth.x,((c.y-.5)*.45+edge*(.30+.5*c.y))*x*go/cloth.y);
  q.x=max(q.x,0.);lift=(c.z-.5)*.05*cloth.y*still${lifted};
  }
  return clothAt(q,t,deep)+front*(lift+.05*cloth.y*pulseAt(seat.x,t));
}
// A comet in the world, with its way out of the blow.
vec3 cometAt(float s,float which){
  vec3 right,up,front;frame(right,up,front);
  vec3 q=sewAt(s/when.y,which);
  return mix(heart,vec3(0.,pole.y,0.)+right*(pole.x+q.x*cloth.x*.93)+up*((q.y-.5)*cloth.y)+front*(pole.z+q.z*cloth.y),smoothstep(0.,.16,s/when.y));
}
// What leads the way: two comets, or the head that draws the staff upwards.
vec3 ledAt(float s,float which){
  if(FORM>1.5&&FORM<2.5)if(which<1.5)return cometAt(s,which);
  vec3 right,up,front;frame(right,up,front);
  return mix(heart,vec3(0.,pole.y+mix(staff.x,staff.y,max(0.,drawnAt(s/when.y))),0.)+right*(pole.x-.02*cloth.y)+front*pole.z,smoothstep(0.,.07,s/when.y));
}
// How long it leads. After that it has done its work and goes out.
float leads(){return (seat.x<1.5?.90:.60)*when.y;}
// Sparks that shower down behind such a head. x of life1: how far one is
// through its life, y: how much earlier we ask, for its tail.
vec3 shedAt(float s,inout vec2 life1){
  float big=sqrt(cloth.y/5.66),span=.20+.34*trait.z,q=s/span+trait.x,born=(floor(q)-trait.x)*span,age=fract(q)*span;
  life1.x=born<0.||born>leads()?1.:fract(q);
  vec3 c=cellular3(vec3(trait.xy*61.,floor(q))),d=ballAt(c.x*6.2832,c.y*2.-1.),at=ledAt(max(0.,born),seat.x),go=(at-ledAt(max(0.,born-.02),seat.x))/.02;
  age=max(0.,age-life1.y);
  return at+(d*(.4+2.2*c.z*c.z)*big+go*.12)*(1.-exp(-5.*age))/5.-vec3(0.,2.6*big*age*age,0.);
}
${late}// s seconds after it left its place at. It is thrown, the air brakes it, and then
// it falls as fast as it weighs. On the ground it hops twice and lies still.
vec3 fallAt(float s,vec3 at){
  float k=kindOf(),big=sqrt(cloth.x/4.75),any=fract(trait.x*13.7+trait.z*3.1),hard=step(.66,any);
  vec3 right,up,front;frame(right,up,front);
  vec3 d=ballAt(fract(trait.y*17.3+trait.z*3.7)*6.2832,fract(trait.x*11.9)*2.-1.),v,from=(at-middle(right,up,front))/cloth.y;
  float drag=1.7+.9*trait.y,weight=(3.9+3.1*trait.z)*big;
  // Torn by a gust: a sheet of fire that flies off downwind.
  if(k>3.5){v=right*(3.4+4.6*any)+up*(.6+1.3*trait.y)+d*1.1;weight*=.28;}
  // From the free end: a long banner that leaves on the wind.
  else if(LEAVE<.5){v=right*(3.4+4.5*any+4.*hard)+up*1.5+d*(1.5+1.8*trait.y);drag=1.1+.5*trait.y;weight*=.80;}
  // From the middle: a round flower with bending tails.
  else if(LEAVE<1.5){v=normalize(from+d*(.22+.5*trait.y)+1e-3)*(5.6+2.0*any+4.2*hard);drag=1.9;}
  // Like a curtain: a waterfall of fire.
  else{v=d*(.8+1.6*any)+from*1.8+front*(any-.4)*2.6+up*(1.6*hard);weight*=1.15;}
  v*=big;
  vec3 fall=right*wind.w*(.5+.6*any)-vec3(0.,weight,0.);
  // When it lands: a first guess as if the air had braked it at once, and three
  // steps to the true moment.
  float held=(1.-exp(-drag*s))/drag,hit=max(0.,(at.y+(v.y+weight)/drag-landAt())/weight);
  for(int i=0;i<3;i++){float e=exp(-drag*hit);hit=max(0.,hit-(at.y-landAt()+(v.y+weight)*(1.-e)/drag-weight*hit)/min(-.2,(v.y+weight)*e-weight));}
  vec3 p=at+(v-fall)*held+fall*min(s,hit)+wander(min(s,hit)*.45*way+any,trait.y*50.)*.26*min(s,hit)*wild;
  if(s>hit){
    float q=s-hit,jump=weight*(.30+.26*any),hop=jump/4.9;
    p.y=landAt()+max(0.,q<hop?jump*q-4.9*q*q:jump*.45*(q-hop)-4.9*(q-hop)*(q-hop));
  }
  p.y=max(p.y,landAt());
  return p;
}
// back: a part of its life earlier, for a tail that lies on the cloth.
vec3 sparkAt(float t,float back){
  float go=freeAt();vec3 home=homeAt(min(t,go),back);
  return t>go?fallAt(t-go,home):formAt(t,home);
}
`
// In a fine drawing the sparks of a sign stay in the cloth: a spoke is thinner
// than the way by which the others float before and behind it.
const FINE='*min(1.,own.y*33.)'
export const flight=(ways,steady)=>ways[0]>2?flightOf(ways,steady?FINE:'',arrivals(ways[0]),''):flightOf(ways,steady?FINE:'')
