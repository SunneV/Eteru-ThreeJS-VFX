// Sheets that somebody drew, wove or cut: stars, threads, panes, script, time.
export const crafted={

// The night comes to the blow: stars leave their place, stretch, crowd around
// it, and the lines between them light up as they return.
stars:{pieces:`
  vec2 star(vec2 c){return c+.25+.5*vec2(hash(c+seed),hash(c.yx*1.7+seed+9.));}
  float link(vec2 q,vec2 a,vec2 b){vec2 v=b-a,u=q-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}`,
paint:`
  float pull=hit0*(1.-exp(-t0*20.))*exp(-t0*2.3),edge=smoothstep(-.02,.28,lim+.2*(noise(p*5.+seed)-.5));
  for(int i=0;i<3;i++){
    float k=float(i),many=3.2+2.6*k;
    vec2 q=below(p,.16*k);
    // Look further out: what stood there has moved in.
    q+=way*pull*.62*exp(-d0*1.1)*(1.-.2*k);
    q=turn(.05*clock/(1.+k)+k)*q*many;
    vec2 c=floor(q),s=star(c),v=q-s;
    float own=hash(c+k*7.+seed),big=.018+.075*own*own*own;
    float near=length(v),beam1=max(0.,1.-abs(v.x)*(7.+30.*(1.-own)))*max(0.,1.-abs(v.y)*70.)+max(0.,1.-abs(v.y)*(7.+30.*(1.-own)))*max(0.,1.-abs(v.x)*70.);
    float dot1=1.-smoothstep(big*.5,big,near),blink=.6+.4*sin(clock*(2.+5.*own)+own*40.);
    float heat=(.20+1.5*lit)*blink;
    light+=mix(body,pale,own)*(dot1*heat*1.5+beam1*step(.5,own)*heat*.8);
    if(k<.5){
      float w=9.;
      if(own>.32)w=min(w,link(q,s,star(c+vec2(1.,0.))));
      if(hash(c+vec2(-1.,0.)+seed)>.32)w=min(w,link(q,star(c-vec2(1.,0.)),s));
      if(own<.55)w=min(w,link(q,s,star(c+vec2(0.,1.))));
      if(hash(c+vec2(0.,-1.)+seed)<.55)w=min(w,link(q,star(c-vec2(0.,1.)),s));
      float line=1.-smoothstep(.006,.012+fwidth(w),w),far=smoothstep(.02,.12,near);
      light+=heated(lit*1.1,deep,body,pale)*line*far*(.03+1.2*lit);
      cover+=line*.3*lit;
    }
    cover+=dot1*.5*heat;
  }
  float dusty=fbm(p*2.4+way*pull*.5+seed),lane=smoothstep(.42,.75,dusty);
  light+=mix(deep,body,.3)*lane*(.04+.75*lit);
  light*=edge;cover=(cover+(.05+.66*min(1.,lit*1.5))*(.55+.45*dusty))*edge;`},

// Threads under tension. They follow the blow, the nearest snap, their ends
// spring back and tremble.
web:{paint:`
  float shake=hit0*exp(-t0*3.4),pull=.26*shake*cos(t0*21.)*exp(-d0*d0*5.);
  vec2 q=p+way*pull;
  float gone=hit0*smoothstep(.03,.07,t0)*(1.-smoothstep(1.1,1.9,t0));
  float line=0.,knot=0.,strain1=exp(-d0*3.)*shake;
  float many=form.z>.5?0.:11.+floor(fract(seed*.37)*8.);
  if(many>.5){
    float r1=length(q),a1=atan(q.y,q.x)/6.2832*many,c=floor(a1),f=a1-c;
    float lean=.5+.3*(hash(vec2(c,seed))-.5),spoke=abs(f-lean)*6.2832/many*r1;
    line=1.-smoothstep(.002,.0045+fwidth(spoke),spoke);
    // Between two spokes the thread hangs: straight, a little slack.
    float chord=r1*(1.-.10*sin(f*3.1416))*(7.+3.*fract(seed*.71))+f*.35+.5*hash(vec2(c,seed+2.));
    float cell=floor(chord),gap1=abs(fract(chord)-.5)/9.;
    float there=step(.16,hash(vec2(cell,c)+seed));
    float th=(1.-smoothstep(.001,.003+fwidth(gap1),gap1))*there*step(.09,r1);
    line=max(line,th*.8);knot=th*exp(-spoke*60.);
  }else{
    // Woven: warp and weft go over and under each other.
    vec2 g=turn(.785+.2*sin(seed))*q*11.,c=floor(g),f=fract(g)-.5;
    float over=mod(c.x+c.y,2.);
    float w1=abs(f.x+.10*sin(g.y*3.1416)),w2=abs(f.y+.10*sin(g.x*3.1416));
    float t1=1.-smoothstep(.11,.17+fwidth(g.x),w1),t2=1.-smoothstep(.11,.17+fwidth(g.y),w2);
    line=max(t1*(over>.5?1.:.45),t2*(over>.5?.45:1.))*(.45+.55*noise(g*vec2(1.,3.)));knot=t1*t2*.4;
  }
  float torn=noise(fan*8.+seed)*.6+noise(q*21.)*.4,hole=.34*gone;
  float broken=smoothstep(hole*(.5+torn),hole*(.55+torn)+.02,d0+.001);
  float ember=exp(-sq((d0-hole*(.55+torn))*22.))*gone*exp(-t0*3.);
  float edge=smoothstep(0.,.05,lim),heat=lit+strain1*1.1+ember*1.2;
  float dew=pow(noise(q*31.+seed),9.)*2.4;
  light=heated(heat+.10,deep,body,pale)*line*(.16+1.25*heat)+pale*(knot*(.10+.8*heat)+dew*line*.6);
  light+=heated(lampy,deep,body,pale)*lampy*.5;
  light*=edge*broken;
  cover=edge*broken*(line*(.18+.6*min(1.,heat))+.30*min(1.,lit)*(1.-line));`},

// Lead and glass. The blow lights the panes one after another, each in its
// own colour, and one or two stay cracked.
stained:{paint:`
  vec2 q=p*(form.z>.5?1.:3.1),near=vec2(9.),id=vec2(0.);
  float a1=atan(p.y,p.x),r1=length(p),lead,own;
  if(form.z>.5){
    float ring=floor(r1*3.4),many=ring<.5?1.:floor(5.+fract(seed*.37)*4.)*(ring<1.5?1.:2.);
    float s=a1/6.2832*many+ring*.5,c=floor(s),f=fract(s)-.5;
    float side=(.5-abs(f))*6.2832/many*r1,flat1=min(fract(r1*3.4),1.-fract(r1*3.4))/3.4;
    lead=ring<.5?flat1:min(side,flat1+.05*(1.-cos(f*6.28))*.5);
    id=vec2(mod(c,many),ring);near=vec2(cos((c+.5-ring*.5)/many*6.2832),sin((c+.5-ring*.5)/many*6.2832))*(ring+.5)/3.4*step(.5,ring);
  }else{
    vec2 c=floor(q),best=vec2(0.);
    float d1=9.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
      vec2 g=c+vec2(float(x),float(y)),s=g+.5+.42*(vec2(hash(g+seed),hash(g.yx+seed*2.+5.))*2.-1.);
      float d=dot(q-s,q-s);
      if(d<d1){d1=d;best=s;id=g;}
    }
    lead=9.;
    for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){
      vec2 g=c+vec2(float(x),float(y)),s=g+.5+.42*(vec2(hash(g+seed),hash(g.yx+seed*2.+5.))*2.-1.),v=s-best;
      if(dot(v,v)>.001)lead=min(lead,dot((s+best)*.5-q,normalize(v)));
    }
    lead/=3.1;near=best/3.1;
  }
  own=hash(id+seed);
  vec3 pane=waves(vec3(near,0.));
  float on=pane.x*(.55+.9*own),late=min(1.,on*1.8);
  vec3 tint=own<.36?body:own<.62?mix(deep,body,.35)*1.3:own<.82?mix(body,pale,.65):mix(deep*1.6,vec3(body.b,body.r,body.g),.45);
  float wide=.012+.010*noise(p*5.+seed),bar=1.-smoothstep(wide,wide+fwidth(lead)*1.3,lead);
  float wavy=fbm(p*7.+id*3.),seedy=pow(noise(p*37.+id),12.);
  vec3 m=normalize(vec3((wavy-.5)*.5-p.x*.2+(own-.5)*.3,(fbm(p*7.+id*3.+9.)-.5)*.5+(hash(id+4.)-.5)*.3,1.));
  float mirror=hall(reflect(-e,m)),edge=smoothstep(0.,.025,lim);
  float crack=(own>.72?1.:0.)*(1.-smoothstep(.002,.006+fwidth(p.x),abs(dot(p-near,vec2(cos(own*40.),sin(own*40.)))+.018*(noise(p*17.)-.5))))*step(.05,pane.x+.02*step(pane.z,3.))*(1.-smoothstep(.35,.75,d0));
  light=tint*(.05+1.35*on*(.45+.8*wavy))*(.6+.4*smoothstep(0.,.10,lead))+pale*(mirror*mirror*(.10+.7*late)+seedy*late*.6+crack*.5*(late+.2));
  float metal1=hall(reflect(-e,normalize(vec3((lead-wide*.5)*60.*(own-.5),.3,1.))));
  light=mix(light,deep*.10+mix(body,pale,.6)*metal1*(.05+.45*pane.x),bar);
  light+=tint*lampy*.35*(1.-bar);
  cover=mix(.05+.70*late,.10+.86*min(1.,on*2.6),bar);
  light*=edge*mix(1.,.8,bar);cover*=edge;`},

// A skin thinner than light. Its colours are its thickness: a blow makes them
// run, the whole skin sways, slow and wide.
bubble:{paint:`
  float slow1=0.;
  vec2 lean=vec2(0.);
  for(int i=0;i<3;i++){
    float t=strikes[i].w;
    if(t<0.||t>2.5)continue;
    vec2 v=p-strikes[i].xy;
    float d=length(v),s=sin(d*8.5-t*19.)*exp(-t*1.9)*smoothstep(d*.17,d*.17+.05,t);
    slow1+=s*.55;lean+=v/max(d,.01)*cos(d*8.5-t*19.)*exp(-t*1.9)*smoothstep(d*.17,d*.17+.05,t)*.5;
  }
  float r1=length(p),edgeOn=pow(min(1.,r1),4.),swirl=fbm(p*1.7+vec2(fbm(p*2.3+clock*.12+seed),clock*.09)*1.6);
  float thick=swirl*2.3+p.y*.55+slow1*.8+edgeOn*1.1+seed;
  vec3 bands=.5+.5*cos(6.2832*(thick*1.25+vec3(0.,.31,.62)));
  vec3 tint=mix(mix(body,pale,.4),bands*mix(body,vec3(1.),.45)*1.35,.62);
  vec3 m=normalize(vec3(p*.95-lean*.5,.75+.3*(1.-r1)));
  float mirror=hall(reflect(-e,m)),in1=smoothstep(0.,.018,lim),rim1=in1*exp(-max(0.,lim)*17.);
  light=tint*(.05+.36*edgeOn+.95*lit)+mix(tint,pale,.6)*mirror*mirror*(.20+1.1*lit+.6*abs(slow1))+tint*rim1*(.25+.9*lit);
  float sp1=lampy;
  light+=mix(tint,pale,.5)*sp1*.9;
  cover=.03+.13*edgeOn+.40*lit+.3*mirror*mirror*lit+rim1*.25+min(.4,sp1*.3);
  light*=in1;cover*=in1;`},

// Rings of hours turn against each other. Around the blow time stands still:
// the rings shear, wait, and race to catch up.
hours:{paint:`
  float still=hit0*min(t0,.42)*(1.-smoothstep(.42,1.05,t0))*exp(-d0*1.5);
  vec2 q=below(p,.06);
  float r1=length(q),a1=atan(q.y,q.x);
  vec3 sum=vec3(0.);
  for(int i=0;i<6;i++){
    float k=float(i),own=hash(vec2(k,seed)),mid=.17+.155*k+.03*(own-.5),wide=.035+.035*own;
    if(abs(r1-mid)>wide+.03)continue;
    float way1=mod(k,2.)<.5?1.:-1.,a2=a1-way1*(.5+1.3*own)*(clock-still*2.6)-k,many=floor(12.*(1.+floor(own*3.)));
    float u=a2/6.2832*many,f=fract(u)-.5,c=mod(floor(u),many),v=(r1-mid)/wide,x=f*6.2832*r1/many;
    float mark1=0.;
    if(own<.36)mark1=(1.-smoothstep(.003,.007+fwidth(x),abs(x)))*step(abs(v),mod(c,5.)<.5?1.:.45);
    else if(own<.7){
      // Numerals: one, two or three staves, some crossed.
      float n1=1.+mod(c,3.);
      for(int j=0;j<3;j++)if(float(j)<n1)mark1=max(mark1,1.-smoothstep(.004,.008+fwidth(x),abs(x-(float(j)-.5*(n1-1.))*.018)));
      if(mod(c,4.)>2.5)mark1=1.-smoothstep(.005,.009+fwidth(x),abs(abs(x)-.012*(v+1.)));
      mark1*=step(abs(v),.8);
    }else mark1=(1.-smoothstep(0.,.10,abs(v)-.5-.32*step(0.,f*.8+.1*sin(v))))*step(.2,noise(vec2(c,k)));
    float hoop=1.-smoothstep(.0015,.004+fwidth(r1),abs(abs(r1-mid)-wide-.006));
    sum.x+=mark1*(.5+.5*own)+hoop*.55*noise(vec2(a1*2.,k)*2.);
  }
  float hand=1e3;
  for(int i=0;i<3;i++){
    float a2=-(clock-still*2.6-float(i)*.05)*(1.6)+seed;
    vec2 w=vec2(cos(a2),sin(a2));
    float along=dot(q,w),acr=abs(dot(q,vec2(-w.y,w.x)));
    hand=min(hand,max(acr-.022*(1.-along),max(-along-.12,along-.86))+float(i)*.02);
  }
  float point1=1.-smoothstep(0.,.008,hand),edge=smoothstep(0.,.05,lim);
  float heat=lit+still*1.2*exp(-d0*2.),dusty=fbm(q*4.+seed);
  light=heated(heat*.85+.08,deep,body,pale)*min(1.,sum.x)*(.14+.95*heat)+heated(.3+heat,deep,body,pale)*point1*(.25+heat);
  light+=deep*lit*dusty*.8+body*lampy*.8;
  light*=edge;
  cover=edge*(min(1.,sum.x)*(.15+.5*min(1.,heat))+point1*.6+.46*min(1.,lit)*(.5+dusty*.5));`},

// Living tissue: vessels lead to the wound, pump, and close it.
blood:{paint:`
  float beat=pow(.5+.5*sin(clock*7.5-d0*5.),6.),heal=hit0*exp(-t0*1.3),grow1=1.-exp(-max(0.,t0)*13.);
  vec2 w=vec2(fbm(p*3.+seed),fbm(p*3.+seed+8.))-.5,q=p+w*.42;
  vec2 v=q-strikes[0].xy;
  float len=length(v),big=0.,small=0.;
  vec2 u=v/max(len,.001);
  big=pow(1.-abs(noise(u*3.3+seed+log(len+.06)*.7)*2.-1.),7.);
  small=pow(1.-abs(noise(q*8.+u*2.)*2.-1.),9.);
  float in2=1.-smoothstep(grow1*1.1,grow1*1.1+.12,len);
  float tube1=clamp(big*1.2+small*.6,0.,1.),swell1=beat*heal;
  float skin2=fbm(p*5.+w*2.),drip=lim+.24*(noise(vec2(p.x*9.,seed))-.5)*step(p.y,0.)+.16*(skin2-.5);
  float edge=smoothstep(-.02,.10,drip);
  float clot=hit0*smoothstep(.34*grow1,.10*grow1,len+.18*(skin2-.5))*(1.-smoothstep(.7,1.6,t0));
  vec3 m=normalize(vec3(-(vec2(noise(p*6.+w),noise(p.yx*6.+w))-.5)*1.7*(.3+clot)-p*.3+u*tube1*.5,1.));
  float mirror=hall(reflect(-e,m));
  float heat=lit*(.35+.9*tube1)+swell1*tube1*.55;
  light=mix(deep*.55,body,.15+.5*skin2)*(.04+.6*lit)+heated(heat*.85,deep,body,pale)*tube1*in2*(.12+heat);
  light+=body*tube1*.06+mix(body,pale,.75)*mirror*mirror*(.04+.75*lit+1.1*clot)+mix(deep,body,.5)*clot*.5;
  cover=.06+.66*min(1.,lit*1.4)*(.6+.4*skin2)+tube1*.16+clot*.8;
  light*=edge;cover*=edge;`},

// Sound made visible: standing waves, and dust that lies where they rest.
// For the bell the note falls; for silence the blow is what goes out.
hush:{paint:`
  float hushed=form.z>.5?hit0*exp(-t0*1.2)*(1.-smoothstep(.75*(1.-exp(-t0*6.)),.95*(1.-exp(-t0*6.))+.05,d0)):0.;
  float r1=length(p),a1=atan(p.y,p.x),step1=hit0>0.?floor(min(3.,t0*6.)):3.;
  float n1=3.+floor(fract(seed*.31+step1*.37)*6.),k1=11.-2.2*step1+4.*fract(seed*.17);
  float ring1=hit0*exp(-t0*1.9)*cos(t0*62.);
  float f=cos(a1*n1+seed)*sin(r1*k1)+cos(a1*(n1-1.)*2.)*cos(r1*k1*.62+.7)*.7;
  vec3 h=swell(p);
  float node=abs(f)/1.2,grain=noise(p*70.+seed),lay=1.-smoothstep(.03,.12+.16*grain,node+.10*abs(ring1));
  vec3 m=normalize(vec3(-h.yz*.6-p*.22+ring1*.22*vec2(cos(a1*n1),sin(r1*k1)),1.));
  float mirror=hall(reflect(-e,m)),edge=smoothstep(0.,.03,lim);
  float rim1=exp(-max(0.,lim)*21.),heat=lit*(1.-hushed);
  light=heated(heat*1.1+.07,deep,body,pale)*lay*(.10+1.2*heat)*(.5+.8*grain)+mix(body,pale,.6)*mirror*mirror*(.04+.9*heat);
  light+=body*rim1*(.12+.9*heat)+body*lampy*(1.-hushed);
  float quiet=exp(-sq((d0-.85*(1.-exp(-max(0.,t0)*6.)))*13.))*hit0*exp(-t0*2.)*form.z;
  light+=mix(body,pale,.4)*quiet*(.2+.6*grain);
  cover=lay*(.12+.5*heat)*grain+.32*min(1.,heat)+rim1*.2+hushed*.62;
  light*=edge;cover*=edge;`}
}
