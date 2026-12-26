export function streamPath({r,move,gale}){
  const motion=[
    // Coiling water emerging from two sides.
    `float a=ang+.74*spin+hand*(u*6.51+.65*sin(u*4.2-spin));
      float r=2.22-1.28*u+.41*sin(6.6*u-spin);
      p=vec3(r*cos(a),.16+u*4.33,r*.75*sin(a));`,
    // Held loop accelerates into a forward lash.
    `float strike=smoothstep(.17,.61,h);float x=2.*u-1.;
      float a=hand*6.1*u+spin+ang;
      p=vec3(mix(-1.3+1.67*cos(a),x*3.13,strike),.24+u*2.7+sin(a)*(1.-.77*strike)+.37*sin(7.*u+spin*2.),1.41*sin(a)*(.92-.64*strike));
      p.y+=bell(u)*sin(2.44*h)*1.3-2.15*smoothstep(.66,1.,h)*u;`,
    `p=vec3((u-.5)*5.,.04,0.);`,
    // Elliptical satellite paths through a floating water body.
    `float a=u*tau+ang+.37*spin*hand;
      float tilt=.44+sin(ang+.24*spin)*.72;
      float r=1.99+.22*cos(a*3.+spin);
      p=vec3(1.17*r*cos(a),2.52+r*sin(a)*cos(tilt),r*sin(a)*sin(tilt));
      p.xz=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*p.xz;`,
    `float a=ang+u*5.7*hand+spin*.57;float rad=1.07+u*1.43;
      p=vec3(cos(a)*rad,.21+u*2.76+sin(4.5*u+h)*.46,rad*sin(a)*.64);`,
    `float x=(u-.5)*4.46;
      p=vec3(x*cos(ang)+.56*sin(4.*u+spin+ang),.05+bell(u)*(3.45+.84*sin(ang+spin)),x*sin(ang)*.71+.47*cos(u*5.+spin));`,
    '','','','',
    `float a=ang+${gale?'sign(hand)*(spin-.54*sin(spin))':'spin*.43'}+hand*(u*4.26+sin(3.13*u+spin)*.6);float r=2.17+.52*sin(u*3.76+spin);
      p=vec3(cos(a)*r,.12+u*4.33+.14*sin(3.*a),.68*r*sin(a));`,
    `float a=u*3.8-1.9+spin*.26-.63;
      float signX=mod(k,2.)<.5?1.:-1.;
      p=vec3(signX*3.11*sin(a),.57+u*2.84+signX*.83*cos(a)+.21*cos(ang),1.46*cos(a)+.36*sin(ang));`,
    `float a=ang+hand*u*4.47+spin*.3;float r=2.64*smoothstep(.0,.58,h)+.13;
      p=vec3(r*sin(u*3.14)*cos(a),2.28-r*.82*cos(u*3.14),r*.79*sin(u*3.14)*sin(a));`,
    `float a=ang+hand*u*7.89-spin;float r=1.09+u*.88+.12*cos(3.*a+spin);
      p=vec3(r*1.18*cos(a)+.97*(u-.5),2.31+r*sin(a)+.24*cos(u*4.+spin),4.1*(u-.5));`,
    `float a=ang+hand*1.13*u+.34*spin;float r=.17+u*2.87;
      p=vec3(cos(a)*r,.13+bell(u)*(2.68+.54*cos(ang*3.+spin))+.63*(1.-u),r*.72*sin(a));`,
    `float a=hand*6.06*u+ang-spin*.84;
      p=vec3(2.37*cos(a)*sin(4.65*u+spin*.32),.13+u*4.37+.41*cos(a),1.47*sin(a));`,
    `float a=ang+.36*spin+hand*u;
      float y=.11+u*(3.46+.76*cos(ang));
      float fork=floor(t*10.)+k*7.;
      vec2 noise=vec2(N(vec2(u*19.,fork)),N(vec2(u*36.,fork+44.)))-.5;
      vec2 arc=polar(a)*(.42+u*2.44)+noise*vec2(.73,.64);
      p=vec3(arc.x,y+.46*noise.y,arc.y*.69);`,
    `float a=ang+.85*sin(4.2*u+ang)+.11*spin;
      float r=.19+pow(u,1.72)*(1.79+.67*sin(ang*7.))+.18*sin(9.*u+ang);
      p=vec3(cos(a)*r,.06+u*(3.73+.71*cos(ang*3.))+.54*sin(3.1*u),r*.77*sin(a));`,
    `float a=ang+hand*u*3.87+.34*spin+.23*sin(2.*spin+u*4.);
      float r=.44+u*(1.71+.46*cos(ang*5.));
      p=vec3(cos(a)*r,.14+u*(3.47+.71*cos(ang+spin))+.36*sin(u*7.+ang),r*.79*sin(a));`,
    `float signX=mod(k,2.)<.5?1.:-1.;
      float spread=smoothstep(.0,.48,h);float layer=1.-k/flowCount;
      p=vec3(signX*u*(1.16+1.86*spread),.62+u*(.87+3.26*layer)+1.11*bell(u),.44*cos(ang+u*4.)+.64*bell(u));`,
    `float a=ang+spin*.68+hand*7.7*u;float r=2.81*(1.-u)+.09;
      p=vec3(r*cos(a),2.38+.76*sin(a)+1.47*cos(ang)*(1.-u),1.96*u-1.32+r*sin(a)*.42);`,
    `float a=ang+.42*spin+hand*tau*u;float r=1.42+.8*(.5+.5*cos(ang+spin));
      p=vec3(1.28*r*cos(a),2.46+r*(.61*sin(a)+.29*cos(a)),r*sin(a)*cos(ang));`,
    `float a=ang+u*tau+spin*.29;float r=1.36+.77*cos(a*5.+ang+spin);
      r*=.27+.73*smoothstep(.0,.5,h);
      p=vec3(r*cos(a),2.54+r*sin(a),.82*sin(a*3.+ang));`,
    `float a=ang+hand*u*tau+.48*spin;float r=1.83+.24*sin(u*5.+spin+ang);
      p=vec3(r*cos(a),2.31+r*.94*sin(a),.95*sin(2.*a+ang));`
  ][move]
  const path=`
    vec3 pointOn(float u,float k){
      float h=phase;
      float ang=k*tau/flowCount;
      float spin=h*tau;
      if(variation==6.)spin-=k*.48;
      if(variation==8.)${gale?'spin+=.24*sin(spin);':'spin*=1.24;'}
      vec3 p=vec3(0.);
      ${motion}
      p.xz+=vec2(.041*sin(u*17.+spin+ang),.052*cos(u*26.-spin+ang))*energy;
      p.y=max(.023,p.y);
      return bent(p);
    }
    vec3 onTrack(float u,float k,float theta,float dist) {
      vec3 p=pointOn(u,k);
      vec3 dir=normalize(pointOn(u+.001,k)-p+vec3(.000001));
      vec3 side=normalize(cross(dir,vec3(.106,.098,.984))+.00001);
      vec3 up=cross(dir,side);
      return p+(side*cos(theta)+up*sin(theta))*dist;
    }
    float trim(float u,float k){
      ${r.loop?'return 1.;':`float start=k/flowCount*(variation==6.?.22:.11);
      float reveal=smoothstep(.0,.43,phase-start);
      float tail=smoothstep(.62,1.,phase);
      return (1.-smoothstep(reveal-.084,reveal+.02,u))*smoothstep(tail-.09,tail+.025,u);`}
    }
  `
  return path
}
