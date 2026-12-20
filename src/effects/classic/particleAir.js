import {particleConditions as variant} from '../particleVariants.js'
export function stepsParticles({film,emit,cloud}){
  // Six alternating heel/toe stamps and corresponding wind-blown puffs.
  emit(6,`
      r=fract(t*.36-j/6.);
      float foot=mod(j,2.)-.5;
      flatOnGround=true;sz=vec2(.25,.42);angle=-1.05+foot*.25;
      p=vec3((j-2.5)*.61+foot*.22,.05,(2.5-j)*.37+foot*.5);
      alpha=fade(r)*.95;
    `,`
      float toe=length((q-vec2(0.,-.36))*vec2(1.17,1.8));
      float heel=length((q-vec2(0.,.57))*vec2(1.45,2.7));
      float sole=min(toe,heel);
      ${film?`
      float grit=n2(q*73.+k*8.)*.55+.45*n2(q*12.);
      float lugs=step(.54,fract((q.y-.32*abs(q.x)) *8.));
      float shape=edge(.79+grit*.19,sole);
      float rim=edge(.96+grit*.16,sole)-shape;
      float pressure=shape*(.55+.45*grit)*(1.-.56*lugs);
      col=palette(.17+grit*.23)*(.09+rim*.98+grit*.23)+tip*rim*.22;
      alpha*=min(1.,pressure+rim*.61);
      `:`
      float groove=step(.49,fract((q.y+abs(q.x)*.18)*3.));
      col=palette(.09+.4*groove+.34*smoothstep(.77,1.,sole)+.2*(1.-r));
      alpha*=edge(.94,sole);
      `}
    `,3,1,true);
  emit(42,`
      float boot=mod(j,6.);
      r=fract(t*.36-boot/6.-a*.033);
      float foot=mod(boot,2.)-.5;
      p=vec3((boot-2.5)*.61+foot*.22,.05+.85*r,(2.5-boot)*.37+foot*.5);
      p.xz+=polar(c*tau)*(.15+.45*r)+wind*.21*r;
      sz=vec2(.12+.18*r);angle=t*.68+b*tau;
      alpha=fade(r)*max(0.,.62-1.1*r);
    `,cloud);
}

export function dustParticles({emit,cloud},{dusty=false,fog=false}={}){
  const motion=dusty?`
      float walk=${variant.walkDust}?1.:0.;
      float phase=floor(c*4.);
      r=fract(t*(walk==1.?.59:.75)-phase*.25*walk-a*.18);
      p.xz=polar(tau*b)*(.13+(1.-pow(1.-r,3.))*(.36+1.76*d)*(1.-.52*walk));
      p.xz+=vec2(.77,-.44)*(phase-1.5)*walk;
      p.xz+=wind*.14*r*r;
      p.y=.08+r*(.4+.87*f)+.17*bell(r);
      sz=vec2(.19+.71*r)*(.65+.64*e);
      alpha=fade(r)*(1.-.52*r)*.73;
    `:fog?`
      r=fract(a+t*(.096+.072*e));
      vec2 dir=normalize(wind+vec2(.0001));
      p.xz=polar(c*tau)*sqrt(f)*(3.+e*2.)+(r-.5)*wind*.64;
      p.xz+=polar(b*tau+t*.55)*.34*turb;
      p.y=.18+b*.84+.16*sin(c*8.+t);
      if(${variant.highFog}){p.y+=3.8;if(${variant.splitFog})p.x+=sign(p.x)*2.5*(1.+sin(t));}
      sz=vec2(1.6+1.3*d,.63+.64*d);
      alpha=fade(r)*(.28+.26*e);
    `:`
      r=fract(a+t*(.18+.18*e));
      p.xz=polar(b*tau+t*.25)*(.08+.39*f+r*.59);
      p.xz+=wind*.47*r*r+polar(d*tau+r*8.-time*.72)*(.32*r+.08)*turb;
      p.y=.14+r*(3.46+1.24*c);
      if(${variant.driftingSmoke}){
        p.y=1.3+r*.78+.23*sin(t+c*tau);
        p.x+=3.86*r-1.74;
        if(${variant.forkedSmoke})p.z+=sign(f-.5)*.38;
      }
      sz=vec2(.21+r*(.68+1.08*b))*(1.-.32*extra);
      angle=t*(d-.5)+c*tau;
      alpha=fade(r)*(.86-.46*r);
    `;
  emit(dusty?66:fog?38:46,motion,cloud,4);
  if(dusty)emit(115,motion+`
      sz=vec2(.01+.036*f,.018+.058*d);
      p.y*=bell(r)*(1.+f);angle=d*tau+9.*r;alpha=fade(r);
    `,`alpha*=edge(.94,abs(q.x)+abs(q.y));`,7);
}

export function rainParticles({recipe,emit,drop,ring},{snow=false}={}){
  const hail=!!recipe.hailFall;
  const size=snow?(recipe.lightSnow?520:1110):(recipe.drizzleRain?710:1780);
  const fall=`
      float speed=${snow&&!hail?'.123+b*.108':'.94+b*.6'};
      r=fract(a+t*speed);
      p.xz=vec2((c-.5)*19.,(d-.5)*15.);
      vec2 drift=wind*.96;
      if(${variant.gustyWeather})drift+=vec2(3.8,1.);
      p.xz+=drift*(r-.5);
      p.y=9.*(1.-r)+.06;
      alpha=.54+.42*e;h=.55+.45*f;
    `;
  if(snow&&!hail) {
    emit(size,fall+`
        p.xz+=polar(t*1.78+c*tau)*(.13+.38*d)*turb;
        if(${variant.groundSnow})p.y*=.19;
        angle=a*tau+t*d;sz=vec2(.026+.056*e*e)*(mode==2.?1.45:1.);
      `,`
        float a=abs(mod(atan(q.y,q.x)+tau/12.,tau/6.)-tau/12.);
        vec2 ray=l*polar(a);
        float trunk=length(ray-vec2(min(.81,ray.x),0.))-.081;
        vec2 limb=ray-vec2(.43,0.);
        vec2 axis=vec2(.78,.626);
        float branch=length(limb-axis*clamp(dot(limb,axis),0.,.31))-.056;
        float crystal=edge(0.,min(trunk,branch));
        col=mix(col,tip,crystal);
        alpha*=mode==0.?1.-smoothstep(.23,1.,l):sat(crystal+.36*(1.-l));
      `);
  } else if(hail) {
    emit(520,fall+`
        if(r>.79)p.y=.07+bell((r-.79)/.21)*.58*e;
        else p.y=9.*(1.-r/.79)+.07;
        sz=vec2(${variant.fineFlakes}?.03+.036*e:.078+.084*e);
      `,drop);
  }else{
    emit(size,fall+`
        vec3 dir=mat3(modelViewMatrix)*vec3(-drift.x,9.,-drift.y);
        angle=-atan(dir.x,dir.y);
        sz=vec2(.008+.011*b,.089+.21*e);
        if(${variant.drizzle})sz*=.61;
        if(${variant.foregroundRain}){sz=vec2(.073,.124)*(.5+e);p.z=4.;}
      `,recipe.lensRain?drop:`
        float shaft=length(vec2(q.x,q.y-clamp(q.y,-.71,.66)))-.33*(1.18-.64*q.y);
        col=mix(col,tip,edge(.14,length(q-vec2(0.,-.59))));
        alpha*=edge(.0,shaft)*(.69-.31*q.y);
      `,7);
    emit(Math.floor(size/4),fall+`
        r=fract(a+t*speed+.42)/.42;
        alpha*=r>1.?0.:fade(r);
        p.y=.047;p.xz+=drift*(1.-fract(a+t*speed));
        sz=vec2(.07+.22*r);flatOnGround=true;
      `,ring,3);
  }
}

export function windParticles({recipe,film,emit,glow,cloud},{wind=false}={}){
  // Animated streamlines in the horizontal wind frame, with occasional curls.
  const gust=`
      vec2 dir=length(wind)>.001?normalize(wind):vec2(1.,0.);
      vec2 side=vec2(-dir.y,dir.x);
      float speed=.23+.036*length(wind)+.12*d;
      r=fract(a+speed*t);
      float u=(r-.5)*8.;
    `;
  if(wind||recipe.windLeaves){
    emit(wind?13:5,gust+`
        u+=(v-.5)*4.;
        float curl=smoothstep(-1.6,1.6,u)*tau;
        float amp=.24+.39*e;
        float thick=${film?'(.044+.089*b)':'(.014+.052*b)'}*w*bell(v);
        float puff=sin(1.48*u+6.*c+t)*.36;
        p.y=.72+b*3.1+(puff+amp*(1.-cos(curl)))*turb+thick;
        p.xz=dir*(u+sin(curl)*amp*turb)+side*((e-.5)*4.+.39*sin(u*.98+c*tau)-thick*.6);
        if(${variant.lowWind})p.y*=.37;
        if(${variant.flankingWind}){p.x=sign(e-.5)*(3.+e);p.z=u;p.y=.55+b*4.+thick;}
        sz=vec2(0.);alpha=fade(r)*(.49+.38*c)*pow(bell(v),.46);
        h=.46+.53*v;
      `,film?`
        float a=n2(vec2(q.x*4.-time*2.35,k*47.));
        float w=q.y+.46*(a-.5);
        float n=n2(vec2(q.x*4.-time*3.1,w*7.+k*23.))*.65+.35*n2(vec2(q.x*9.-time*5.1,w*19.));
        col=mix(col,tip,.2+.46*n);
        alpha*=pow(max(.0,1.-abs(q.y)),1.6)*(.09+.4*n*n)+.16*exp(-abs(w)*56.)*a;
      `:`alpha*=edge(.99,abs(q.y));col=mix(col,tip,.45+.37*q.y);`,5,60);
  }
  if(film)emit(wind?75:29,gust+`
      vec2 d2=dir*(u+.3*turb*sin(c*12.+t*2.))+side*(c-.5)*8.;
      p=vec3(d2.x,.22+(1.5+e*2.)*b+turb*.13*sin(t+u*1.7),d2.y);
      sz=vec2(1.46,.29)*(.43+.65*a);
      angle=.13*sin(3.*t+b*18.);
      h=.24+.6*e;alpha=fade(r)*.089;
    `,cloud,4)
  emit(wind?82:110,gust+`
      float spinAngle=t*(1.3+b)+c*tau;
      p.xz=dir*u+side*((e-.5)*5.2+.67*turb*cos(spinAngle));
      p.y=.37+b*4.+.4*sin(u*1.5+f*tau)*turb;
      if(${variant.risingLeaves}){
        p.xz=polar(tau*c+r*7.)*(.46+e*1.64)+wind*.17*r;
        p.y=.16+4.*r+.21*sin(spinAngle);
      }
      if(${variant.fallingLeaves})p.y=4.8*(1.-r)+.32*sin(spinAngle);
      angle=t*(1.8+c*3.)+b*tau;
      sz=vec2(.064+.084*f,.036+.05*f)*vec2(1.,.31+.69*abs(cos(spinAngle)));
      alpha=fade(r);h=b;
    `+(wind?(film?'sz*=.18;':'sz*=.29;'):(film?'sz*=.77;':'')),wind?glow:film?`
      float vein=q.y-.19*q.x*q.x;
      float xx=q.x;
      float grain=n2(q*32.+k*94.);
      float dist=abs(vein)*.92+xx*xx+grain*.11+.049*sin(xx*21.+vein);
      vec3 albedo=palette(.11+h*.53+.17*smoothstep(-.19,.06,vein));
      float grooves=fract(5.*(xx-abs(vein)*.58));
      float rib=(1.-smoothstep(.0,.13,grooves))*smoothstep(.0,.2,abs(vein));
      float spine=1.-smoothstep(.006,.065,abs(vein));
      float lit=.24+.42*grain+.21*sin(time*2.+k*11.)+.26*(1.-abs(xx));
      col=albedo*lit+tip*(rib*.11+spine*.24+.05*grain);
      if(${variant.pointedLeaves}){dist=l+.31*max(0.,q.x-3.*abs(q.y));col=palette(.33+.5*h+.17*q.x)*lit;}
      if(${variant.squareLeaves})dist=max(abs(q.x),abs(vein))+.1*grain;
      if(${variant.slenderLeaves})dist=abs(vein)*2.1+q.x*q.x;
      alpha*=edge(.94,dist);
    `:`
      float bend=q.y-.19*q.x*q.x;
      float dist=abs(bend)*.98+q.x*q.x;
      col=palette(.06+h*.71+step(0.,bend)*.2);
      if(${variant.pointedLeaves}){
        dist=l+.21*max(0.,q.x-3.*abs(q.y));col=palette(.23+.6*h+.23*q.x);
      }else if(${variant.squareLeaves})dist=max(abs(q.x),abs(bend));
      else if(${variant.slenderLeaves})dist=abs(bend)*2.1+q.x*q.x;
      else col=mix(col,tip,.55*edge(.06,abs(bend)));
      alpha*=edge(.93,dist);
    `,8);
}

export function motesParticles({recipe,film,emit,glow,star,ember},{bugs=false,stars=false}={}){
  const drift=`
      r=fract(a+t*(.16+.14*e));
      vec2 orbit=polar(c*tau+t*(.51+.7*b));
      p.xz=orbit*(.5+2.35*d)+wind*.17*(r-.5)+polar(r*11.+b*tau)*.3*turb;
      p.y=.17+r*(2.49+2.2*f);
      if(${variant.stillStars}){p.xz=polar(b*tau)*c*2.9;p.y=4.*a;r=a;}
      if(${variant.descendingMotes})p.y=4.86-p.y;
      if(${variant.compactMotes}){p.xz*=.17;p.y*=.56;}
      h=.31+.55*e;
      alpha=fade(r)*(.69+.31*sin(c*tau+t*(2.7+3.*e)));
    `;
  if(bugs){
    emit(recipe.butterflies?29:82,drift+`
        p.y=.62+2.5*d+.46*sin(t*1.92+a*tau);
        p.xz+=polar(5.*t+6.*e)*(.099+.21*turb);
        if(${variant.sinuousFlight})p.xz=vec2((r-.5)*5.,.66*sin(r*7.)+.4*c);
        if(${variant.flutteringWings}){angle=sin(a+t*3.)*.52;sz=vec2(.19*(.48+.52*abs(cos(12.*t+b*tau))),.16);}
        else sz=vec2(.09+.2*f);
      `,recipe.butterflies?`
        float wing=length((abs(q)-vec2(.48,.37))*vec2(2.42,1.87));
        ${film?`
        wing+=.058*sin(24.*q.y)+.08*n2(q*19.);
        col*=.52+.19*cos(atan(abs(q.y),abs(q.x))*53.);
        `:''}
        float body=edge(.09,abs(q.x)+q.y*q.y*.21);
        col=mix(col,base,max(body,step(.74,wing)));
        col=mix(col,tip,edge(.16,length(abs(q)-vec2(.58,.55))));
        alpha*=sat(body+edge(.97,wing));
      `:`
        float g=max(0.,1.-l);
        col=mix(col,tip,smoothstep(.48,.88,g));
        ${film?`
        float flick=.71+.29*sin(time*5.27+k*61.);
        col=col*(1.+4.*exp(-l*23.))*flick;
        alpha*=edge(.056,l)+g*g*g*.37;
        `:`alpha*=edge(.17,l)+g*g*.91;`}
      `,9);
    if(!recipe.butterflies){
      emit(28,drift+`
          p.y=.62+2.5*d+.46*sin(t*1.92+a*tau);
          sz=vec2(.42+.35*f);alpha*=.18;
        `,glow,6);
    }
  }else{
    if(film){
      emit(stars?82:234,drift+`
          angle=.23*cos(a*79.)+.072*sin(t*.4);
          sz=vec2(.066+d*d*d*.32)*(.25+.75*alpha);
          ${stars?'':'sz*=.41;'}
          if(${variant.stillStars})angle=0.;
        `,`
          float center=exp(-31.*l);
          float diffraction=exp(-abs(q.y)*155.)*.49+exp(-abs(q.x)*127.)*.26;
          float n=pow(max(0.,1.-l),4.);
          col=mix(mid,tip,smoothstep(.03,.94,center))*(1.71+center*3.);
          alpha*=edge(.045,l)+n*.16+diffraction*sqrt(n);
        `,9)
      emit(36,drift+`
          angle=.2*t;sz=vec2(.45+b*.33);alpha*=.13;
        `,glow,6)
    }else{
    emit(stars?78:184,drift+(stars?`
        angle=.28*sin(t*2.+b*tau);sz=vec2(.16+.27*d*d)*(.33+.67*alpha);
      `:`sz=vec2(.037+.086*d*d);`),stars?star:ember,8);
    if(!stars)emit(18,drift+`sz=vec2(.14+.08*d);angle=.19*sin(t*1.34+c);`,star,9);
    }
  }
}
