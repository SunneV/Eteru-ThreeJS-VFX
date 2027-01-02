// Sheets made of what cannot be held: fire, water, air, sand, storm, cloud,
// northern light and darkness. Each closes its wound in its own way.
export const wild={

// A blow tears a hole into the sheet, the flames are blown outward and lick
// back over the lip, higher than before.
fire:`
  vec2 q=p-way*gust*.34*exp(-d0*1.6);
  float up1=clock*(1.4+.4*form.z)+seed;
  vec2 w=vec2(fbm(q*2.1+vec2(seed,-up1)),fbm(q*2.1+vec2(seed+7.,-up1*1.2)))-.5;
  float f=fbm(vec2(q.x*3.4,q.y*1.8-up1*1.5)+w*1.7),fine=fbm(vec2(q.x*10.,q.y*4.2-up1*3.6)+w*3.);
  float hole=.30*gust+.05*hit0*exp(-t0*3.);
  float open=smoothstep(hole*.7,hole*1.25+.02,d0+.18*(fine-.5));
  float edge=smoothstep(-.02,.40,lim+.6*(f-.5));
  float fuel=.05+1.15*lit+.4*exp(-d0*d0*6.)*hit0*exp(-t0*2.);
  float low=.60-.36*min(1.,fuel),flame=smoothstep(low,low+.20,f*.7+fine*.38)*edge*open;
  float lip=exp(-sq((d0-hole*1.12)*12.))*gust*2.2*fine*edge;
  float h=flame*(.12+.62*lit*(.25+1.3*fine)+.28*fine*fuel)+lip*.8;
  light=heated(h,deep,body,pale)*min(1.,flame*(.30+.65*min(1.,fuel))+lip*.8);
  float soot=smoothstep(.40,.72,fbm(q*2.7+vec2(3.,-up1*.7)))*edge*open*(1.-flame)*min(1.,lit*2.2);
  light+=deep*soot*.10;
  cover=min(.9,flame*(.12+.8*min(1.,fuel))+lip*.6)+soot*.55;`,

// It dents, throws up a lip and closes. Strands run the way the wall runs.
water:`
  vec2 rag=vec2(fbm(p*3.1+seed),fbm(p.yx*3.1-seed))-.5;
  vec3 h=swell(p+rag*.30)*(.45+1.1*noise(fan*2.3+seed));
  vec2 q=turn(form.y)*(p+h.yz*.05),lane=vec2(q.x*(2.4+2.*form.z),q.y*.9+clock*1.5);
  float bent=fbm(lane*.6+seed)*1.4,flow=fbm(lane+vec2(bent,0.));
  float e1=fbm(lane+vec2(bent+.10,0.)),e2=fbm(lane+vec2(bent,.10));
  float busy=.5+1.6*min(1.,lit);
  vec3 m=normalize(vec3(-h.yz*1.1+vec2(flow-e1,flow-e2)*3.4*busy-p*.35,1.));
  float mirror=hall(reflect(-e,m)),edgeOn=pow(1.-abs(dot(e,m)),3.);
  vec2 deepq=below(q*2.6+m.xy*.9,.25)+vec2(0.,clock*.5);
  float net=pow(1.-abs(noise(deepq*2.+seed)*2.-1.),8.)+.5*pow(1.-abs(noise(deepq*4.3)*2.-1.),10.);
  float in1=smoothstep(0.,.05,lim+.05*(flow-.5)),crest=exp(-max(0.,lim)*13.)*in1;
  float torn=noise(lane*4.)*.6+noise(lane*11.)*.4,lip=smoothstep(.16,.5,h.x);
  float foam=smoothstep(.52,.86,torn*.6+(lip+crest*(.25+lit))*.62)*min(1.,lip+crest);
  float gape=1.-.75*gust*exp(-d0*d0*40.);
  light=mix(deep*.6,body,.2+.6*flow)*(.03+.55*lit+.22*edgeOn);
  light+=mix(body,pale,.7)*mirror*mirror*(.07+.5*edgeOn+1.1*min(1.,abs(h.x)*1.5+.8*lit));
  light+=mix(body,pale,.5)*net*(.02+.9*lit)+pale*foam*(.30+.7*lit)+pale*lip*gust*.45*torn;
  cover=(.03+.14*edgeOn+.50*min(1.,lit)*(.5+.5*flow)+.3*mirror*mirror*lit+.75*foam+.3*min(1.,abs(h.x)))*gape;
  light*=in1;cover*=in1;`,

// Air has no wall. The strands part around the blow as around a stone in a
// river, whip together behind it, and only dust shows where they run.
gale:`
  mat2 m2=turn(form.y);
  float R=.48*gust+.10*hit0*exp(-t0*3.);
  vec2 z=m2*rel,z0=m2*strikes[0].xy;
  float r2=max(dot(z,z),R*R+.0001),lane=z.y*(1.-R*R/r2)+z0.y,run=z.x*(1.+R*R/r2)+z0.x;
  if(form.z>1.5){lane=length(p)*(1.-R*R/r2)+.04;run=atan(p.y,p.x)*.9;}
  lane+=.10*sin(run*2.4+clock*1.6+seed)+.05*sin(run*5.1-clock*2.3);
  float speed=clock*(3.2+3.*min(1.,lit));
  float broad=form.z>1.5?noise(vec2(cos(run/.9-clock*1.6),sin(run/.9-clock*1.6))*1.7+lane*2.):noise(vec2(run*.8-speed*.5,lane*3.+seed));
  float one=form.z>1.5?noise(vec2(cos(run/.9-clock*2.6),sin(run/.9-clock*2.6))*2.6+vec2(0.,lane*15.)):noise(vec2(run*.7-speed*.8,lane*15.+seed));
  float two=form.z>1.5?noise(vec2(cos(run/.9-clock*3.4),sin(run/.9-clock*3.4))*4.+vec2(lane*37.,0.)):noise(vec2(run*1.3-speed,lane*39.));
  float strand=pow(one,2.6)*1.7*(.35+.9*two)*smoothstep(.28,.62,broad),hair=pow(two,7.)*broad*1.9;
  float edge=smoothstep(-.02,.32,lim+.4*(broad-.5));
  float squeeze=exp(-sq((sqrt(r2)-R*1.15)*7.))*gust*.7,calm=smoothstep(R*.62,R*1.05,length(z));
  float heat=lit*(.35+strand)+squeeze*strand*1.6;
  vec2 mote=vec2(run*22.-speed*9.,lane*70.),in0=fract(mote)-.5;
  float dust=step(.982,hash(floor(mote)))*(1.-smoothstep(.06,.20,dot(in0,in0)))*broad*1.3;
  light=mix(body,pale,.35+.5*strand)*(strand*(.08+.95*heat)+hair*(.05+.7*lit))+pale*(squeeze*strand*.8+dust*(.05+.9*lit));
  light+=deep*lit*broad*.5;
  edge*=calm;
  light*=edge;
  cover=edge*(strand*(.07+.55*min(1.,heat))+hair*.2*lit+broad*broad*.34*min(1.,lit*1.5)+dust*.5*lit);`,

// Every grain falls. Where the blow lands they fuse to dark glass with roots,
// which crumbles back into sand.
sand:`
  vec2 q=turn(form.y)*p;
  float fall=clock*(.35+.5*form.z),warp=fbm(q*1.8+vec2(seed,fall));
  float dune=fbm(vec2(q.x*2.2+warp,q.y*4.6+fall*2.6)),ridge1=pow(1.-abs(noise(vec2(q.x*3.+warp*2.,q.y*13.+fall*7.))*2.-1.),3.);
  vec2 g=vec2(q.x*170.,q.y*115.+fall*170.),in0=fract(g)-.5;
  float grain=hash(floor(g)),bead1=1.-smoothstep(.10,.34,dot(in0,in0)),fine1=clamp(fwidth(g.x)*1.2,0.,1.);
  grain=mix(grain*(.35+.9*bead1),.5,fine1*.6);
  float spark=step(.988,hash(floor(g*.5)+3.))*bead1;
  float heap=smoothstep(.30,.62,dune+.22*lit);
  float edge=smoothstep(-.03,.30,lim+.55*(dune-.5)+.12*(grain-.5));
  float roots=noise(fan*4.+seed)*.6+noise(fan*11.+d0*3.)*.4;
  float fuse=hit0*exp(-max(0.,t0-.16)*2.2)*(1.-smoothstep(.12+.42*roots*(1.-exp(-t0*24.)),.17+.46*roots*(1.-exp(-t0*24.)),d0));
  float crumble=step(grain,1.05-t0*.9);
  fuse*=hit0>0.?crumble:0.;
  float veins=pow(1.-abs(noise(fan*9.+d0*5.+seed)*2.-1.),6.);
  vec3 m=normalize(vec3(way*(roots-.4)*1.6-p*.3+vec2(ridge1-.3,dune-.5)*.8,1.));
  float mirror=hall(reflect(-e,m)),shade=.45+.55*ridge1;
  vec3 dry=mix(deep,body,.25+.75*dune)*shade*(.55+.7*grain);
  float whole=min(1.,lit*2.4);
  light=dry*heap*(.12+1.1*whole)+pale*spark*(.10+.8*whole)*heap;
  light=mix(light,deep*.35+pale*mirror*mirror*1.3+heated(exp(-t0*4.)*1.3-d0*.8,deep,body,pale)*(.3+veins*1.4)*exp(-max(0.,t0)*3.),fuse);
  cover=heap*(.16+.72*whole)*(.45+.55*grain)+fuse*.9;
  light*=edge;cover*=edge;`,

// Lightning jumps from the blow to the rim and looks for a new way twenty
// times a second. The cloud behind it shows only while it burns.
storm:`
  float beat=floor(clock*21.),flash=0.,core=0.,edge=smoothstep(-.02,.25,lim);
  vec2 from=hit0>0.&&t0<.75?strikes[0].xy:vec2(sin(beat*2.4+seed),cos(beat*1.7))*.5;
  float len=length(p-from),power=hit0*exp(-t0*3.6)+.07*step(.82,hash(vec2(beat,seed)));
  for(int i=0;i<9;i++){
    float k=float(i);
    if(k>=5.+form.z*4.)break;
    float own=hash(vec2(k*3.7,beat*step(.04,t0))+seed),at=6.2832*(k+own*.8)/(5.+form.z*4.)+seed;
    // Off a blade they leave along the whole edge.
    vec2 v=p-from-blows[0].xy*blows[0].w*(hash(vec2(k,beat+seed))*2.-1.)*hit0;
    float turn1=atan(v.y,v.x);
    len=length(v);
    float jag=(noise(vec2(len*5.+k*9.,beat*1.7+k))-.5)*.9+(noise(vec2(len*17.,beat*2.3+k*5.))-.5)*.35;
    float gap1=abs(mod(turn1-at-jag*smoothstep(0.,.25,len)+3.1416,6.2832)-3.1416)*len;
    float reach=(.45+1.1*own)*(1.-exp(-max(0.,t0)*60.));
    if(hit0<.5)reach=.55*own;
    float on=(1.-smoothstep(reach*.8,reach,len))*step(.25,hash(vec2(beat,k+3.)))*(1.-.5*len/max(reach,.01));
    float wide=.004+.012*own*(1.-len*.6);
    core+=on*(1.-smoothstep(wide*.4,wide+fwidth(gap1)*.7,gap1));
    flash+=on*exp(-gap1*26.)*.42;
  }
  vec2 q=below(p,.22);
  float mass=fbm(q*2.3+vec2(clock*.22,seed)),lump=fbm(q*5.+vec2(-clock*.3,seed)+mass);
  float inner=(lit*.9+power*.4)*exp(-len*1.1);
  light=heated(core*power*1.5,deep,body,pale)*min(1.,core)*edge*min(1.,power*2.5)+body*flash*power*edge*1.1;
  light+=mix(deep,body,lump)*inner*sq(mass*1.5)*edge*.9;
  float skin2=pow(1.-abs(noise(p*3.4+vec2(seed,clock*.7))*2.-1.),14.)*edge;
  light+=body*skin2*(.10+.5*lit);
  cover=edge*(min(1.,core*power*2.)*.8+smoothstep(.35,.75,mass)*min(.62,lit*1.1)+skin2*.08);`,

// The blow punches through. A rolled lip of cloud runs outward, the middle
// fills again from the sides.
cloud:`
  float punch=.44*hit0*(1.-exp(-t0*16.))*exp(-t0*1.7);
  vec2 q=p-way*punch*exp(-d0*1.3)*.9;
  q=turn(form.y)*q;
  float a1=fbm(q*2.+vec2(clock*.16,seed)),dens=fbm(q*3.1+a1*1.4+vec2(-clock*.12,seed)),fluff=fbm(q*8.+a1*2.);
  float edge=smoothstep(-.05,.45,lim+.7*(a1-.5));
  float body1=smoothstep(.30,.78,dens*.75+fluff*.3+.16*min(1.,lit))*edge;
  float open=smoothstep(punch*.75,punch*1.2+.02,d0+.2*(fluff-.5));
  float roll1=exp(-sq((d0-punch*1.15)*7.))*step(.01,punch);
  // Lit from the wound and from above: thick parts keep the light out.
  float lamp1=exp(-d0*2.4)*hit0*exp(-t0*4.),over=fbm((q+vec2(.05,.09))*3.1+a1*1.4+vec2(-clock*.12,seed));
  float shade=clamp(.55+(dens-over)*4.5,0.,1.3);
  light=(mix(deep,body,.35+.5*shade)*(.35+.6*shade)+pale*shade*shade*.35)*body1*open*(.16+.9*min(1.,lit*1.6));
  light+=heated(lamp1*1.5,deep,body,pale)*lamp1*(.4+fluff)*open+pale*roll1*body1*(.25+fluff)*.6;
  cover=body1*open*(.12+.72*min(1.,lit*1.8+roll1*.5));`,

// Folded light. A blow swings the folds, the swing runs to both ends.
aurora:`
  float jolt=hit0*exp(-t0*2.1)*.16;
  for(int i=0;i<4;i++){
    float k=float(i);
    vec2 q=below(p,.13*k-.1);
    float dx=q.x-strikes[0].x,late=max(0.,t0-abs(dx)*.32);
    q.x+=jolt*sin(late*17.-abs(dx)*4.)*smoothstep(0.,.05,late)*(1.2-q.y*.3);
    float c=q.x*(1.7+.5*k)+.55*sin(q.y*1.3+clock*.5+k*2.)+fbm(vec2(q.x*1.1+k*5.,clock*.17+seed))*1.8;
    float fold=pow(1.-abs(fract(c*.5+k*.31)*2.-1.),4.),rays=noise(vec2(c*13.,clock*.8+k*7.))*.6+noise(vec2(c*41.,k))*.4;
    float foot=-.72+.42*noise(vec2(c*1.1,k+seed)),tall=q.y-foot;
    float up1=smoothstep(0.,.05,tall)*exp(-max(0.,tall)*(1.7-.7*min(1.,lit)-.5*rays));
    float glow1=fold*(.25+1.2*rays*rays)*up1*(.16+1.9*lit)*(1.-.15*k);
    vec3 tint=mix(body,mix(deep*1.3,pale,.25+.5*sin(k*1.9)*.5),smoothstep(.15,1.2,tall));
    light+=tint*glow1+pale*glow1*exp(-tall*9.)*.8*smoothstep(0.,.05,tall);
    cover+=glow1*.22;
  }
  float edge=smoothstep(-.02,.2,lim);
  light+=heated(lampy*1.3,deep,body,pale)*lampy*.7;
  light*=edge;cover=(cover+lampy*.3)*edge;`,

// Darkness does not flash. It is drawn to the blow from all sides, closes over
// it, and only its torn rim shows any colour.
shadow:`
  float pull=hit0*(1.-exp(-t0*26.))*exp(-t0*1.8);
  vec2 q=p+way*pull*.55*exp(-d0*1.5);
  float a1=fbm(q*2.2+vec2(clock*.14,seed)),mass=fbm(q*3.+a1*1.9-vec2(clock*.2,clock*.1));
  float arms=noise(fan*5.+vec2(seed,log(d0+.05)*1.7+clock*1.3))*.62+noise(fan*13.+log(d0+.05)*3.+clock*2.)*.38;
  float reachy=smoothstep(.50,.74,arms+.25*pull)*pull*(1.-smoothstep(.5,1.15,d0));
  float edge=smoothstep(-.10,.42,lim+.85*(a1-.5));
  float dark=clamp(smoothstep(.28,.62,mass+.34*min(1.,lit*1.5))*edge*(.16+1.1*min(1.,lit*2.6))+reachy,0.,1.);
  float maw=min(1.,pull*1.9)*(1.-smoothstep(.10+.10*arms,.17+.16*arms,d0));
  dark=max(dark,maw);
  float brim1=smoothstep(.05,.45,dark)*(1.-smoothstep(.45,.95,dark));
  float vein=pow(1.-abs(noise(q*4.+a1*3.)*2.-1.),9.)*edge;
  light=mix(deep,body,.65)*brim1*(.10+.85*lit)*(.4+arms)+body*vein*(.03+.65*lit*(1.-maw));
  light+=mix(body,pale,.6)*exp(-sq((d0-.19-.14*arms)*17.))*pull*(.3+1.6*arms*arms);
  cover=dark*.93;`
}
