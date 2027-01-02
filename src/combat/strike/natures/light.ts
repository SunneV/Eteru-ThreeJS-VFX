// Light is ordered. Its rays stand at even angles, long and short in turns, and
// draw a rosette of gold on the floor that comes apart into motes that rise.
export const light={
  picture:{dip:.4,flash:.2,bloom:.5,blur:.6,impact:.4,veil:.2},
  // Nothing but light: round, even, with rays standing in it.
  dome:{grain:1.5,look:`
        vec4 ray1=grit(vec3(atan(n.z,n.x)*5.1,n.y*1.3,seed));
        light=mix(uEdge*.9,uCore*1.9,smoothstep(.15,.95,face+.35*(ray1.x-.5)))*deep*(.35+.9*power);
        // As long as a beam feeds it, it is spun gold around a small white heart.
        // All of it burns white only when it goes off.
        float held=state2*step(after,0.),spun=smoothstep(.28,.72,ray1.x*.75+.25*a2.x);
        light=mix(light,(mix(uBody*.8,uEdge*1.05,spun)+uCore*1.1*smoothstep(.86,1.04,face+.22*(ray1.x-.5)))*deep,held);
        alpha=deep;
        eaten=eaten*.7+.3*face;`},
  spikes:{count:60,last:'(.42+.5*r.z)',
    aim:`
      void aim(inout vec3 dir,inout float size,inout vec3 from){
        float fold=5.+floor(fract(g_seed*.317)*5.),k=floor(g_dice.x*fold*2.);
        float a=3.14159*k/fold+g_seed,odd=mod(k,2.);
        // A broken shield has its own light: only a few needles stand up.
        if(g_dice.w<(g_kind<.5?.16*g_share*g_share:.06)){
          dir=normalize(vec3((g_dice.xy-.5)*.1,1.).xzy);
          size=g_reach*(1.1+.8*g_dice.z)*(g_kind<.5?1.:.72);
          from.xz+=(g_dice.zx-.5)*.34*g_reach;
          from.y=mix(from.y,.05,lowOf(from.y));
        }else{
          vec3 ray=g_side*cos(a)+g_up*sin(a);
          dir=normalize(ray+g_front*(g_dice.y-.5)*.34);
          size=g_reach*(odd>.5?.52:1.)*(.72+.42*g_dice.z);
        }
      }`,
    place:`
      vec3 place(float y){
        // The ray leaves its source: the tail follows the head outward.
        float far=g_size*burst(g_t,30.),near=g_size*.94*pow(clamp(g_life*1.05,0.,1.),1.5);
        return g_point+g_dir*mix(near,max(far,near+.01),y);
      }`,
    girth:'g_size*(.006+.012*g_dice.y*g_dice.y)*(1.-.5*g_life)',
    fragment:`
      float outline(float x){return pow(max(0.,1.-p.y),.55)*smoothstep(0.,.12,p.y+.03)-abs(x);}
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        float core=1.-smoothstep(0.,.9,abs(p.x));
        float bead=pow(noise(vec2(roll.x*31.,p.y*17.-life*9.)),3.);
        float fade=1.-smoothstep(.45,1.,life+.25*(eaten-.5));
        vec3 col=mix(uEdge*1.15,uCore*1.5,core*core)*(.6+1.3*bead+hot);
        return vec4(col*mask.g*fade,mask.g*fade*.55);
      }`},
  // A bright cloud, gilded from within.
  plume:{rise:1.35,spread:.9,roll:2.4,cool:2.4,dark:'vec3(.03,.018,.009)',pale:'mix(vec3(.05,.037,.024),uEdge*.4,.07)',power:1.5,lamp:1.8,cover:1.,puffs:7,cap:.9},
  crown:{shift:17.9,rise:2.1,count:26,dust:'mix(uBody*.5,uEdge,.35+.5*edge)',cover:.42},
  rubble:{count:44},
  embers:{count:190,path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      vec3 at=from+v*(1.-exp(-drag*1.4*t))/(drag*1.4);
      at.y+=1.5*t*t*(.3+r.x);
      return at;
    }`},
  scar:{mark:`
    // Curves of a rosette. Each one is drawn from the middle, never at once,
    // with a line that swells and thins like ink.
    vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
      float fold=5.+floor(fract(seedOf*.317)*5.),drawn=1.35*(1.-exp(-age*4.5)),lines=0.,fill=0.;
      float size=.86;
      for(int i=0;i<4;i++){
        float n=fold*(i==2?2.:1.),phase=seedOf+float(i)*3.14159/fold;
        float petal=abs(cos(.5*n*(a+phase)));
        float curve=size*(i==1?.34+.4*petal*petal:i==3?.2+.25*petal:.28+.66*pow(petal,1.7));
        float swell=.0015+.012*pow(noise(vec2(cos(a),sin(a))*4.+float(i)*7.+seedOf),2.);
        float line=1.-smoothstep(swell,swell+.008+fwidth(r),abs(r-curve));
        lines=max(lines,line*smoothstep(r-.05,r+.03,drawn-.12*float(i)));
        fill+=.24*smoothstep(curve,curve-.3,r)*step(r,drawn);
      }
      float spoke=pow(abs(cos(.5*fold*2.*(a+seedOf))),420.)*step(r,min(.8,drawn))*smoothstep(.12,.3,r);
      float dust=smoothstep(.1+.95*smoothstep(.35,2.7,age),.3+.95*smoothstep(.35,2.7,age),.8*grain+.45*torn+.2);
      float gold=(lines+spoke*.7)*dust;
      vec3 light=mix(uBody,uEdge,.6)*gold*(.75+2.*exp(-age*3.))+uCore*gold*exp(-age*2.2)*1.3;
      light+=mix(uBody,uEdge,.4)*fill*exp(-age*3.4)*.5*(1.-smoothstep(.5,.95,r));
      return vec4(light,(1.-smoothstep(.3,.9,r+.2*(torn-.5)))*.5*exp(-age*.5)+gold*.3);
    }`},
  flash:{look:`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      // A tall needle and a flat one, and even rays between them.
      float fold=5.+floor(fract(seed*.317)*5.);
      float ray=pow(abs(cos(a*fold*.5+seed)),60.)*exp(-r*(3.+9.*age))*1.3;
      float tall=exp(-abs(p.x)*(120.+300.*age))*exp(-abs(p.y)*1.9)*2.2;
      float flat1=exp(-abs(p.y)*(170.+300.*age))*exp(-abs(p.x)*3.)*1.3;
      float on=exp(-age*11.);
      return (uCore*(exp(-r*r*(90.+400.*age))*2.4+tall+flat1*.6)+uEdge*(ray+flat1+exp(-r*5.)*.35))*on;
    }`}
}
