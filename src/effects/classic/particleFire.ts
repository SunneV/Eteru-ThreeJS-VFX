import {particleConditions as variant} from '../particleVariants.js'
export function flameParticles({recipe,mod,emit,glow,embers}){
  // A hollow flame front, torn tips, individual tongues, sparks and floor light.
  const jet=!!recipe.flameJet, candle=!!recipe.candleFlame;
  emit(1,`
      flatOnGround=true;p.y=.049;
      sz=vec2(${variant.smallFlameBase}?.84:2.08)*(1.+.037*sin(t*11.));h=.51;
      if(${variant.leftFlame})p.x=-1.52;
    `,glow,2,1,true);
  const firePath=`
      p.xz=polar(tau*c)*(.79-.59*r)*e+wind*.29*r*r;
      p.xz+=polar(2.6*t+a*tau+6.*r)*(.03+.19*r)*turb;
      p.y=.11+r*(1.85+1.93*b);
      float span=(1.-r*.78)*(.33+.47*d);
      angle=atan(-.21*wind.x*r+.19*sin(4.*r+t*3.+e*13.),1.);
      if(${variant.compactFlame}){p.xz*=.38;span*=.59;p.y*=.77;}
      if(${variant.twinFlame})p.x+=sign(f-.5)*.81;
      if(${variant.leftFlame}){
        p=vec3(r*4.58-2.2,1.43+p.x*(.21+1.45*r),p.z);
        angle-=1.571;span*=.67+1.18*r;
      }
      sz=vec2(span,span*1.98);
    `;
  emit(candle?10:29,`
      r=fract(a+t*(.74+.48*b));
    `+firePath+`
      alpha=fade(r)*.89;
    `,`
      float y=.5+.5*q.y;
      vec2 xy=vec2(q.x*1.84+k*61.,y*3.48-2.7*time);
      float n=.66*n2(xy)+.34*n2(xy*2.35+time*.33)-.5;
      float swish=.14*sin(6.*y+time*4.9+k*7.)*y;
      float width=abs(q.x+swish)+.11*y;
      float d=width+.82*q.y*q.y+.37*y+n*.52;
      float heat=sat(1.-.7*d-.5*r);
      if(mode==2.)heat=floor(heat*4.)*.33;
      col=${variant.invertHeat}?palette(1.-heat):palette(heat);
      alpha*=mode==0.?sat((1.-d)*1.62):edge(.92,d);
    `,6);
  emit(candle?6:15,`
      r=fract(a+t*(.85+.22*b));
    `+firePath+`
      p.y*=.71;p.z+=.13;sz*=.69;alpha=fade(r);
    `,`
      float x=q.x+.21*sin(time*6.+q.y*4.+k*23.);
      float dist=abs(x)*1.13+q.y*q.y*.83+.34*q.y;
      col=palette(.93-.36*r-.17*dist);
      alpha*=mode==0.?sat(1.-dist):edge(.69,dist);
    `,7);
  if(!mod&&!jet&&!candle)embers(51);
}

export function sparksParticles({recipe,mod,emit,glow,ember,embers}){
  if(mod||recipe.risingSparks)embers(mod?183:225);
  else{
    emit(220,`
        r=fract(a+t*(.84+.52*e));
        vec2 direction=polar(b*tau);
        float speed=1.38+1.69*d, elevation=1.4+1.6*c;
        p.xz=direction*r*speed+wind*.15*r*r;
        p.y=1.14*(1.-r)+bell(r)*elevation;
        if(${variant.lowSparks}){p.y*=.46;p.x+=1.36*r;}
        vec3 dir=mat3(modelViewMatrix)*vec3(direction.x*speed,elevation*(4.-8.*r)-1.14,direction.y*speed);
        angle=-atan(dir.x,dir.y);
        sz=vec2(.047+.038*f,.09+.052*length(dir.xy))*(1.-r*.68);
        h=.53+.42*b;alpha=fade(r);
      `,ember,9);
    emit(1,`
        p.y=${variant.lowSparks}?.53:1.13;
        sz=vec2(1.05,.92)*(.89+.099*cos(21.*t));h=.72;
      `,glow,8,1,true);
  }
}

export function burstParticles({emit,star,cloud}){
  const blast=`
      float pulse=fract(.67*t);
      float stepId=${variant.tripleBurst}?floor(c*3.):0.;
      r=fract(pulse-.15*stepId-.084*b);
      float reach=1.-pow(1.-r,3.);
      vec2 dir=polar(a*tau);
      float height=1.36;
      float speed=1.13+1.83*d;
      p.xz=dir*speed*reach+wind*.23*r*r;
      if(${variant.tripleBurst})p.x+=1.76*(stepId-1.);
      p.y=height*(1.-r)+bell(r)*(.22+2.54*e);
      alpha=fade(r);
    `;
  emit(178,blast+`
      vec3 velocity=mat3(modelViewMatrix)*vec3(dir.x*speed,2.4*e-.42-r*1.43,dir.y*speed);
      angle=-atan(velocity.x,velocity.y);
      sz=vec2(.063+.084*b,.17+(1.-r)*.83*f)*(1.-.63*r);
      h=.78-.43*r+.25*d;
    `,`
      float dist=abs(q.x)+abs(q.y)*.86;
      col=mix(col,tip,edge(.34,dist));
      alpha*=edge(.81,dist);
    `,8);
  emit(26,blast+`
      p.xz*=.59;p.y*=.88;sz=vec2(.29+.74*r);angle=a*tau+t;
      alpha*=1.-r;h=.81-.67*r;
    `,cloud,5);
  emit(1,`
      r=fract(.67*t);p.y=1.37;sz=vec2(.36+2.6*pow(r,.43));
      h=.88;alpha=max(0.,1.-1.4*r);angle=r*1.4;
    `,star,10,1,true);
}

export function shardsParticles({film,emit}){
  // A pair of pyramids per fragment, with distinct front/back facets and
  // gravity, followed by a small, damped bounce.
  emit(94,`
      r=fract(.64*t-.14*b);
      float az=tau*a, width=.042+.138*d*d, height=width*(1.38+1.28*f);
      ${film?'width*=.24+.78*f*f;height*=.39+.81*e*e;':''}
      vec2 dir=polar(az);
      float fall=min(r/.78,1.);
      p.xz=dir*(.26+2.41*c)*pow(r,.71)+wind*.12*r*r;
      p.y=1.2*(1.-fall)+bell(fall)*(.48+2.34*e)+.11;
      if(r>.78)p.y+=bell((r-.78)/.22)*.39*e;
      if(${variant.spiralShards}){
        r=fract(a+t*.19);
        p.xz=polar(t*1.27+tau*d)*(.33+1.69*b)+wind*.1*r;
        p.y=.28+4.18*r;
      }
      if(${variant.lateralShards}){
        height*=1.71;
        p.x=(r-.5)*5.7;p.y=1.61+(e-.5)*2.8*r;
      }
      float phi=v*tau+r*7.+c*tau;
      vec3 point=vec3(cos(phi)*width,0.,sin(phi)*width);
      if(w>0.)point=vec3(0.,height,0.);
      point.xy=spin(r*8.+az)*point.xy;
      point.yz=spin(4.*r+d*tau)*point.yz;
      p+=point;h=.24+.39*b+.2*cos(phi)+.1*w;sz=vec2(0.);
      alpha=fade(r);
    `,`
      ${film?`
      vec3 norm=normalize(cross(dFdx(vec3(q,h)),dFdy(vec3(q,h)))+vec3(.00001));
      float noise=n2(q*28.+k*79.);
      float streak=abs(sin(h*17.+time*2.41));
      float edgeF=pow(streak,34.)*pow(abs(norm.z),6.);
      col=palette(.23+.56*h)*(.16+.48*noise+.23*abs(norm.y))+tip*(.08+edgeF*1.54);
      `:`col=palette(h+.18*step(.5,q.y));`}
      if(${variant.rainbowShards})col=.53+.47*cos(k*tau+vec3(0.,2.1,4.2));
    `,7,5);
  emit(72,`
      r=fract(.64*t-.12*b);
      p.xz=polar(tau*a)*(1.+1.86*e)*r+wind*.11*r;
      p.y=1.17*(1.-r)+bell(r)*(.13+1.97*c);
      sz=vec2(.023+.05*b);h=.73+.26*f;alpha=fade(r);angle=a*tau+6.*r;
    `,`alpha*=edge(.91,abs(q.x)+abs(q.y));`,8);
}
