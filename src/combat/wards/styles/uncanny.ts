// Sheets that bend what lies behind them, or look back.
export const uncanny={

// The blow falls into a hole. Light bends around it, everything near streams
// in, then the hole closes on itself.
void:{pieces:`
  float field1(vec2 q){
    vec2 c=floor(q),f=q-c-.25-.5*vec2(hash(c+seed),hash(c.yx+seed+3.));
    float own=hash(c+11.);
    return (1.-smoothstep(.02,.03+.09*own*own,length(f)))*(.25+own);
  }`,
paint:`
  float wide=.26*hit0*(1.-exp(-t0*18.))*(1.-smoothstep(.55,1.15,t0))+.0001,idle1=hit0>0.&&t0<1.15?0.:1.;
  vec2 v=rel;
  float d=max(d0,.001);
  vec2 bent=p-way*wide*wide*1.5/d;
  float spin1=wide*3.2/(d+.12)+clock*.08;
  vec2 q=turn(spin1)*(bent-strikes[0].xy)+strikes[0].xy;
  float sky=field1(q*7.+seed)+.6*field1(q*13.-seed),gas=fbm(q*2.6+seed),lane=pow(1.-abs(noise(q*3.+gas*2.)*2.-1.),5.);
  float black=1.-smoothstep(wide*.80,wide*.90,d);
  float beam1=.35+.65*dot(way,normalize(vec2(.8,-.5)))*.9;
  float photon=exp(-sq((d-wide*1.02)/(.012+.08*wide)))*step(.02,wide);
  float disk=exp(-max(0.,d-wide)*7.)*sq(noise(vec2(log(d)*6.-clock*1.5,0.)+turn(log(d)*3.+clock*4.)*way*2.2))*3.*step(.02,wide);
  float edge=smoothstep(-.05,.30,lim+.4*(gas-.5)),heat=lit+wide;
  light=mix(deep,body,gas)*(lane*(.08+1.*heat)+.16*heat*gas)+mix(body,pale,.6)*sky*(.18+1.4*heat);
  light+=heated(disk*(.5+beam1),deep,body,pale)*min(1.3,disk)*(.5+beam1)*.8+mix(pale,vec3(1.),.4)*photon*(.35+1.2*max(0.,beam1));
  light*=1.-black;
  cover=edge*(.05+.72*min(1.,heat*1.3)*(.6+.4*gas))+photon*.6;
  light*=edge;
  cover=max(cover,black*step(.02,wide));`},

// A dark moon slides over the blow and holds the fire behind it. One bead of
// light breaks out at the edge as it leaves.
eclipse:{paint:`
  float come=hit0*(1.-exp(-t0*12.))*(1.-smoothstep(.9,1.7,t0));
  vec2 moon=mix(vec2(.34*sin(seed),.30*cos(seed)),strikes[0].xy,come);
  vec2 v=p-moon;
  float R=.30+.10*fract(seed*.43)+.05*come,d=length(v);
  vec2 u=v/max(d,.001);
  float ray=noise(u*5.+seed+clock*.08)*.55+noise(u*13.-clock*.13+seed)*.3+noise(u*31.+seed)*.15;
  float power=.10+1.25*lit+.7*come*exp(-max(0.,t0)*1.6),out1=max(0.,d-R);
  float corona=exp(-out1*(7.5-5.*ray*min(1.,power)))*pow(ray*1.45,3.)*step(R,d);
  float thin=exp(-out1*60.)*(.3+ray)*step(R*.995,d);
  vec2 bead=vec2(cos(seed*3.),sin(seed*3.));
  float gem=exp(-length(p-moon-bead*R)*(17.-6.*come))*come*smoothstep(.25,.5,t0)*exp(-max(0.,t0-.5)*2.4);
  float flare=max(0.,1.-abs(dot(p-moon-bead*R,vec2(-bead.y,bead.x)))*60.)*exp(-abs(dot(p-moon-bead*R,bead))*5.)*gem;
  float edge=smoothstep(0.,.25,lim),disc=1.-smoothstep(R-.012,R,d);
  float craters=fbm(v*9.+seed);
  light=heated(corona*power*1.5,deep,body,pale)*min(1.4,corona*1.5)*(.25+power)+pale*thin*(.12+power)*.9;
  light=mix(light,deep*.16*craters+body*pow(d/R,9.)*.18*power,disc)+vec3(1.)*(gem*1.3+flare);
  cover=max(disc*(.12+.85*min(1.,come+lit*2.)),min(.75,corona*.5*(.3+power)+(1.-disc)*lit*.5));
  light*=edge;cover*=edge;`},

// Lines of force from pole to pole. The blow is a third pole: for a moment
// every line has to go through it.
magnet:{paint:`
  float pole=hit0*exp(-t0*2.4)*(1.-exp(-t0*40.));
  float tilt=form.y+.10*sin(clock*.4+seed);
  vec2 ax=vec2(sin(tilt),cos(tilt))*.46;
  vec2 a1=p-ax,b1=p+ax,c1=p-strikes[0].xy;
  float psi=atan(a1.y,a1.x)-atan(b1.y,b1.x);
  float many=11.+floor(fract(seed*.7)*7.);
  // The new pole pushes the lines aside, it does not cut them.
  vec2 warp1=c1/max(dot(c1,c1),.02)*pole*.045;
  a1+=warp1;b1+=warp1;
  psi=atan(a1.y,a1.x)-atan(b1.y,b1.x);
  float along=log(max(.02,length(a1)))-log(max(.02,length(b1)));
  float u=psi*many/6.2832,f=abs(fract(u)-.5)/max(1.,1.),aa=fwidth(u);
  aa=min(aa,.5);
  float own=hash(vec2(mod(floor(u),many),seed));
  float line=(1.-smoothstep(.05,.09+aa*1.2,f))*(1.-smoothstep(.25,.5,aa));
  float filings=smoothstep(.30,.62,noise(vec2(along*13.+own*30.,floor(u)*3.7)));
  float pulse1=pow(.5+.5*sin(along*3.2-clock*(3.+3.*own)+own*20.),10.);
  float core=exp(-length(p-ax)*13.)+exp(-length(p+ax)*13.);
  float edge=smoothstep(-.02,.30,lim),heat=lit*(.5+.9*own)+pole*exp(-d0*3.);
  float glow1=exp(-f*9.)*.25;
  light=heated(heat*1.1+pulse1*.22+.03,deep,body,pale)*(line*filings*(.14+1.3*heat+.55*pulse1)+glow1*heat*.7);
  light+=heated(core*(.4+heat),deep,body,pale)*core*(.25+heat);
  float veil=fbm(vec2(along*1.3-clock*.2,psi*1.1)+seed);
  light+=mix(deep,body,veil)*lit*veil*.45;
  light*=edge;
  cover=edge*(line*filings*(.10+.5*min(1.,heat))+core*.3+.40*min(1.,lit)*veil);`},

// Eyes that sleep in the wall. The light wakes them one after another and all
// of them look at the blow.
eyes:{paint:`
  float edge=smoothstep(-.02,.15,lim),mass=fbm(p*3.+seed+clock*.05),many=form.z>.5?1.:2.7;
  light=mix(deep*.35,body*.35,mass)*(.04+.9*lit);cover=(.05+.72*min(1.,lit*1.7))*(.6+.4*mass);
  vec2 g=p*many+vec2(0.,.5*mod(floor(p.x*many+.5),2.))*step(1.5,many),c=floor(g+.5);
  float own=hash(c+seed),big=many<1.5?.42:.24+.17*own;
  vec2 at=c+(many<1.5?vec2(0.):.22*(vec2(own,hash(c+5.))-.5));
  vec2 v=g-at;
  float roll1=(own-.5)*1.1*step(1.5,many);
  v=turn(roll1)*v/big;
  vec2 home=(at-vec2(0.,.5*mod(c.x,2.))*step(1.5,many))/many;
  vec3 wake=waves(vec3(home,0.));
  float seen=clamp(wake.x*4.5,0.,1.)*step(.2,own+step(many,1.5)),blink=1.-step(.97,fract(clock*.31+own*7.));
  float open=max(seen*(.45+.55*blink),.05*step(many,1.5));
  float lid=.66*open*(1.-v.x*v.x)-abs(v.y),aa=fwidth(v.y)*1.4+.004;
  float ball=smoothstep(0.,aa,lid)*step(abs(v.x),1.);
  vec2 look=turn(roll1)*(strikes[0].xy-home)*many;
  look=look/max(.6,length(look))*.34*hit0;
  vec2 w=v-look*vec2(1.,.6);
  float r1=length(w),iris=1.-smoothstep(.40,.44,r1),pupil=1.-smoothstep(0.,.04,max(abs(w.x)*(2.2+3.*seen)-.36,abs(w.y)*1.-.34)+0.*r1);
  pupil*=step(r1,.40);
  float fibre=noise(vec2(atan(w.y,w.x)*7.,r1*3.+own*9.))*.6+noise(vec2(atan(w.y,w.x)*19.,own))*.4;
  vec3 col=mix(pale*.75,deep,.25+.55*abs(v.x));
  col=mix(col,heated(.25+.75*fibre*(.5+wake.x)+.3*smoothstep(.2,.4,r1),deep,body,pale)*1.15,iris);
  col=mix(col,vec3(0.),pupil*iris);
  col+=vec3(1.)*(1.-smoothstep(.03,.07,length(w-vec2(-.13,.15))))*.9;
  col*=.35+.65*smoothstep(0.,.35,lid);
  float line=exp(-abs(lid)*22.)*step(abs(v.x),1.06),lashes=exp(-abs(lid+.09)*11.)*pow(noise(vec2(v.x*15.,own*9.)),3.)*3.*step(lid,0.)*step(abs(v.x),.95);
  light=mix(light,col*(.25+.95*min(1.,wake.x*2.5+.2)),ball*step(.02,open));
  light+=heated(.25+wake.x,deep,body,pale)*(line*(.10+.9*seen)+lashes*seen*.5);
  cover=max(cover,ball*step(.02,open)*.93)+line*.3*seen;
  light*=edge;cover*=edge;`},

// Drawn by hand in ink of light, eight drawings a second. A blow is more
// strokes: hatching in three directions, thrown down where it lands.
ink:{pieces:`
  float hatch(vec2 q,float turn1,float many,float dark){
    float c=cos(turn1),s=sin(turn1);
    q=mat2(c,s,-s,c)*q;
    q.y+=.02*(noise(q*3.)-.5)*6.;
    float row=floor(q.y*many),own=hash(vec2(row,turn1*7.)),x=q.x*2.2+own*7.;
    float len=noise(vec2(x,row*5.3)),y=abs(fract(q.y*many)-.5);
    float press=.10+.30*dark*len;
    return (1.-smoothstep(press,press+.12,y))*smoothstep(.72-.62*dark,.80-.5*dark,len);
  }`,
paint:`
  float frame1=floor(clock*8.);
  vec2 q=p+.012*(vec2(noise(p*4.+frame1*3.1),noise(p.yx*4.-frame1*2.3))-.5);
  float rough=noise(q*5.+seed),lim2=outline(q)+.03*(rough-.5);
  float edge=smoothstep(-.02,.02,lim2),dark=min(1.,lit*1.5)*(.25+.75*exp(-d0*1.7))*(.6+.6*rough)+.05*rough;
  float s1=hatch(q,.7+way.x*.2,13.,dark),s2=hatch(q+3.,-.5,15.,max(0.,dark-.25)*1.2),s3=hatch(q+7.,1.9,17.,max(0.,dark-.5)*1.5);
  float contour=1.-smoothstep(.010,.016+fwidth(lim2),abs(lim2-.02-.02*noise(q*3.+frame1)));
  contour+=.7*(1.-smoothstep(.005,.011+fwidth(lim2),abs(lim2-.07+.05*(noise(q*2.+frame1+5.)-.5))))*step(.35,noise(q*3.+9.));
  float brick1=min(abs(fract(q.y*3.2)-.5)/3.2,abs(fract(q.x*2.+.5*mod(floor(q.y*3.2+.5),2.))-.5)/2.);
  float mortar=(1.-smoothstep(.004,.010+fwidth(brick1),brick1))*step(.28,noise(q*4.+frame1*.7))*edge;
  float burst1=hit0*exp(-t0*6.)*smoothstep(.60,.74,noise(fan*9.+seed+frame1)*.7+noise(fan*23.)*.3)*smoothstep(.05,.12,d0)*(1.-smoothstep(.3,.75,d0*(1.+rough)));
  float strokes=(s1+s2*.9+s3*.8)*edge;
  light=mix(body,pale,.55)*(contour*(.22+.9*lit)+mortar*(.10+.7*lit))+heated(.25+.6*lit,deep,body,pale)*strokes*(.12+.8*lit)*.7+pale*burst1*1.2;
  cover=edge*(.03+.5*min(1.,lit*1.4))+(contour+strokes)*.3*(.3+lit)+burst1*.5;`},

// Raw force under tension: filaments drawn from noise that lean away from the
// blow, thicken on its front and knit together again.
force:{paint:`
  vec3 h=swell(p);
  vec2 q=turn(form.y)*(p-way*gust*.22*exp(-d0*2.)+h.yz*.05);
  vec2 w=vec2(fbm(q*1.6+vec2(clock*.12,seed)),fbm(q*1.6+vec2(seed+4.,-clock*.1)))-.5;
  float fila=0.,fat=0.;
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 z=below(q,.10*k)*(2.1+1.1*k)+w*(2.4-.4*k)+k*7.;
    float n1=1.-abs(noise(z*vec2(1.,1.+form.z))*2.-1.),own=noise(z*.7+3.);
    fila+=pow(n1,26.-9.*own)*(1.-.22*k)*(.4+own);fat+=pow(n1,5.)*.3;
  }
  float edge=smoothstep(-.02,.16,lim+.16*(noise(p*7.+seed)-.5)),brim1=edge*exp(-max(0.,lim)*11.)*(.3+noise(p*9.+clock*.4));
  vec3 m=normalize(vec3(-h.yz*.8-w*.7-p*.3,1.));
  float mirror=hall(reflect(-e,m)),edgeOn=pow(1.-abs(dot(m,e)),3.),sp1=splash(p),heat=lit*(.45+.8*fat);
  light=heated(heat+fila*.12+.02,deep,body,pale)*(fila*(.13+1.35*lit)+fat*lit*.8);
  light+=mix(body,pale,.5)*mirror*mirror*(.05+.4*edgeOn+1.1*lit)+heated(min(1.2,sp1),deep,body,pale)*sp1*.8;
  light+=heated(.2+lit,deep,body,pale)*brim1*(.16+.9*lit);
  light*=edge;
  cover=edge*(.03+fila*(.07+.35*lit)+.42*min(1.,lit)*(.5+fat)+brim1*.2+min(.4,sp1*.35)+.12*edgeOn);`},

// Bars and current: what strikes the cage runs along the bars around it.
cage:{paint:`
  float edge=smoothstep(0.,.04,lim),best=0.,glowy=0.,depth1=0.;
  for(int i=0;i<2;i++){
    float k=float(i);
    vec2 q=below(p,.30*k-.05);
    float r1=min(.999,length(q)/1.02),z=sqrt(1.-r1*r1);
    if(length(q)>1.02)continue;
    float many=form.z>.5?9.:6.,lon=atan(q.x,z)*many/3.1416*(k<.5?1.:-1.)+.5,lat=asin(q.y/1.02)*(many*.55)/1.5708+.5;
    float g1=abs(fract(lon)-.5)*3.1416/many*sqrt(max(.02,1.-q.y*q.y)),g2=abs(fract(lat)-.5)*1.5708/(many*.55);
    float w1=.013,bar1=1.-smoothstep(w1,w1+fwidth(g1)*1.3,g1),bar2=1.-smoothstep(w1*.75,w1*.75+fwidth(g2)*1.3,g2);
    float round1=max(bar1*(1.-sq(g1/w1)),bar2*(1.-sq(g2/w1*1.3)));
    float id=bar1>bar2?floor(lon):floor(lat)+40.,run=bar1>bar2?q.y:q.x;
    float spark=pow(noise(vec2(run*9.+floor(clock*24.)*3.7,id*3.1+floor(clock*24.))),4.)*3.;
    float here=waves(vec3(q,0.)).x*(1.-.5*k);
    float surge=here*(.35+spark);
    vec3 iron=deep*.35+mix(body,pale,.5)*pow(max(0.,round1),3.)*(.10+.25*(1.-k));
    float on=max(bar1,bar2)*(1.-best);
    light+=(iron*(.25+min(1.,here*3.))+heated(surge*1.2,deep,body,pale)*surge)*on*(1.-.35*k);
    cover+=on*(.16+.75*min(1.,here*3.))*(1.-.3*k);
    glowy+=(exp(-g1*40.)+exp(-g2*40.))*surge*.35;
    best=max(best,max(bar1,bar2));
  }
  float hop=0.;
  for(int i=0;i<5;i++){
    float k=float(i),beat=floor(clock*22.),a1=6.2832*(k+hash(vec2(k,beat)))/5.;
    vec2 u=vec2(cos(a1),sin(a1));
    float along=dot(rel,u),acr=abs(dot(rel,vec2(-u.y,u.x))+(noise(vec2(along*9.+k*7.,beat))-.5)*.22*smoothstep(0.,.1,along));
    hop+=step(0.,along)*(1.-smoothstep(.4,.65,along))*(1.-smoothstep(.004,.010+fwidth(acr),acr));
  }
  float zap=hit0*exp(-t0*7.);
  light+=body*glowy+heated(1.,deep,body,pale)*hop*zap*1.1;
  light*=edge;cover=(cover+hop*zap*.5+.16*min(1.,lit))*edge;`}
}
