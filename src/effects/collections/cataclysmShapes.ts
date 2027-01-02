// Shared instanced surfaces and light crowns.
function sealSurface(batch){
  return batch('Seals',3,92,`
    vec3 n=normalize(aFinish.xyz);
    vec3 x=normalize(cross(abs(n.y)>.96?vec3(0.,0.,1.):vec3(0.,1.,0.),n));
    vec3 y=cross(n,x);
    vec2 p=rot(aParam.w)*position.xy*aStart.w;
    mv=modelViewMatrix*vec4(aStart.xyz+x*p.x+y*p.y,1.);
  `,`
    float r=length(q);
    if(r>1.) discard;
    float a=atan(q.y,q.x+.00001);
    float d=r-.825;
    if(modeX<.5){
      float point=.52+.48*cos(floor(a*8./tau+.5)*3.14159);
      float y=abs(fract(a*8./tau+.5)-.5);
      float graphic=step(abs(r-.74),.033)+step(.68,r)*step(r,.93-y*.61)*point;
      graphic+=step(abs(r-.55),.014)+step(abs(d),.008);
      if(s>1.5)graphic=step(.3,r)*step(r,.92-.64*y);
      col=mix(midX,lightX,step(.753,r));
      alpha=.84*graphic*step(r,.95);
    }else if(modeX<1.5){
      vec2 paint=rot(5.*r-t*.63)*q;
      float grain=fb(paint*6.8+vec2(startX,-t*.47));
      float brush=.78+.22*sin(a*3.+t*.84);
      float stroke=ink(d+(grain-.48)*.17*brush,.062*brush);
      float trace=ink(d+.131+(grain-.52)*.11,.018*brush);
      float edge=ink(d+.215-.068*sin(a*4.-1.4*t),.013);
      col=mix(midX,lightX,smoothstep(.71,.91,r))*(.77+.36*grain);
      alpha=stroke+.76*trace+edge*.79;
      if(s>1.5)alpha=pow(max(0.,1.-r),2.);
    }else{
    float k=styleX.y;
    if(s<.5){
      float count=10.+2.*mod(affinityX,4.);
      float phi=fract(a*count/tau+.5)-.5;
      float theta=(abs(phi)-.5)*tau/count;
      float teeth=step(.24,fract(a*count*3./tau));
      float radial=r*cos(theta);
      float seg=ink(d,.004)+ink(r-.781,.003)+ink(r-.708,.0025);
      seg+=ink(radial-.76,.003)+ink(radial-.49,.003);
      seg+=teeth*ink(r-.799,.006);
      float ring=ink(length(vec2(phi*.31,r-.643))-.048,.0035);
      float ray=ink(phi*.25,.003)*(step(.54,r)-step(.725,r));
      float mark=ink(abs(phi)*.33+abs(r-.635)-.091,.004);
      float center=ink(r-.28,.004)+ink(r*cos((abs(fract(a*3./tau+.5)-.5))*tau/3.)-.226,.003)*step(r,.5);
      float light=.92*seg+.74*mark+.56*ring+.71*ray+.67*center;
      float veil=halo(d,11.)+halo(r-.635,12.)*.64;
      col=midX*(.62+veil)+lightX*light*1.56;
      alpha=.11*veil+.74*light;
    }else if(s<1.5){
      float u=fb(rot(r*1.13-t*.43)*q*6.+t*.41);
      float f=fb(q*21.+u*1.83);
      d+=fluxX*(u-.5)*.084;
      float stripe=halo(d,77.)+.39*halo(d+(f-.5)*.073,48.);
      float foam=sat(.49+1.4*(f-.47))*halo(d,10.);
      #if CALDERA_DETAIL
        float shear=n2(q*58.+f*1.77+vec2(.73*t,u));
        float curl=d+.064+.086*(f-.5)+.011*(shear-.5);
        float echo=ink(curl,.0035)+.25*halo(curl,38.);
        stripe+=echo*(.23+.46*shear);
        foam*=.6+.77*shear;
      #endif
      col=midX*(.89+foam)+lightX*stripe*1.8;
      alpha=(.19*foam+stripe*.95+.11*max(0.,-d))*smoothstep(.0,.45,r);
    }else if(s<2.5){
      float n=fb(q*8.+startX);
      float f=fb(q*29.+n);
      float v=sin(a*11.+3.7*n+f*1.38);
      float cut=halo(v,24.)+halo(sin(a*23.+6.2*f),64.)*.32;
      float rift=halo(d+.17*(f-.5),54.)+.43*halo(d+.08+n*.22,67.);
      col=darkX*.46+midX*1.49*(cut+rift)+lightX*1.4*cut;
      alpha=(.28*n+cut+rift)*(1.-smoothstep(.67,.99,r));
    }else{
      float w=fb(q*4.2-t*.31);
      float glint=exp(-r*r*5.);
      col=mix(midX,lightX,glint*.64);
      alpha=glint*(.62+.44*w);
    }
    }
    alpha*=1.-smoothstep(.9,1.,r);
  `)
}

export function createShapes(batch){
  const glyphs=sealSurface(batch)
  const globe=batch('Cores',5,42,`
    mv.xy+=unit*position.xy*aStart.w*1.44;
    uvX*=1.44;
    localX=vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z)/max(.001,unit);
  `,`
    float r=length(q);
    if(r>1.44)discard;
    float z=sqrt(max(0.,1.-r*r));
    vec2 p=rot(.36*t+styleX.w)*q;
    float c=fb(p*3.+vec2(startX-t*.3,z*1.47+localX.x));
    float l=fb(10.*p+vec2(z*2.7,c*1.67)-t*.41);
    float d=r-1.+.11*(c-.5)*fluxX;
    float edge=halo(d,21.);
    float zone=1.-smoothstep(-.03,.026,d);
    float white=halo(d+.062*(l-.47),71.);
    #if CALDERA_DETAIL
      vec2 uv=rot(t*.18+1.47*z)*p;
      float mist=n2(uv*16.+vec2(c*3.1,l*2.7));
      float lace=d+.04*(l-.47)+.095*(mist-.28);
      white+=.57*ink(lace,.0047)+.42*halo(lace,39.);
      edge*=.73+.52*mist;
    #endif
    vec2 f=rot(z*3.1+2.*c-t*.7)*p;
    float g=fb(f*9.+vec2(1.6*l,t*.85));
    float threads=halo(g+.46*c-.68,32.);
    vec3 coat=midX*.89*edge+lightX*(.66*white+.63*threads*edge);
    if(s<.5){
      col=darkX*.4+midX*(.43+.64*c+.67*g*g)+lightX*(2.71*exp(-r*4.7)+.75*threads)*z;
    }else if(s<1.5){
      vec3 n=normalize(vec3(q,z)+vec3(l,c,g)*.26-.13);
      float diffuse=max(0.,dot(n,normalize(vec3(-.72,.42,.3))));
      float fissure=halo(l+.36*c-.67,98.)+.33*halo(c-.53,61.);
      col=vec3(.11,.097,.083)*(.18+.82*diffuse)*(.41+g)+darkX*.08;
      col+=((1.05+styleX.y)*midX+(.15+.54*styleX.y)*lightX)*fissure;
      coat*=.65;
    }else{
      float ripples=halo(sin(27.*r+12.*c+t),4.);
      col=darkX*.031+midX*(.17*ripples*edge);
      coat+=midX*.47*halo(d,6.);
    }
    alpha=zone+sat(edge*1.5+white)*(1.-smoothstep(1.,1.41,r));
    col+=coat;
    if(modeX<.5){
      float sky=dot(vec3(p,z),vec3(-.64,.72,.24));
      vec3 cel=mix(darkX*.29,midX,step(-.16,sky));
      cel=mix(cel,lightX,step(.66,sky));
      if(s>1.5)cel=mix(darkX*.18,midX*.47,step(.6,sky));
      col=mix(cel,vec3(.006,.007,.013),step(.931,r));
      col=mix(col,lightX,step(.994,r));
      alpha=1.-smoothstep(1.02,1.04,r);
    }else if(modeX<1.5){
      float angle=atan(p.y,p.x+.0001)+r*2.7;
      float brush=sin(angle*4.+c*4.+l*.87);
      float hull=r-1.+.084*(l-.59)+.08*brush;
      float light=.48+.68*dot(vec3(p,z),vec3(-.64,.51,.2))+.18*brush;
      col=mix(darkX*.47,midX,sat(light));
      if(s>1.5)col*=.24;
      col+=lightX*(.79*ink(hull,.032)+.47*ink(brush+.13,.103));
      col+=midX*.76*ink(hull+.11,.026);
      alpha=1.-smoothstep(-.01,.04,hull);
    }else if(modeX<2.5){
      float fine=fb(p*35.+c*2.+l*.81);
      float crag=fb(p*63.+vec2(l,c)+fine*.83);
      vec3 n=normalize(vec3(q,z)+vec3(fine,crag,c)*.32-.16);
      float daylight=sat(dot(n,normalize(vec3(-.68,.7,.34))));
      vec3 soot=mix(vec3(.016,.017,.021),darkX*.39+vec3(.137,.136,.128),daylight);
      vec3 stone=soot*(.12+1.23*crag+fine*.71);
      col=col*(s<.5?.71:.46)+stone*zone*(s>1.5?.15:1.);
      alpha=max(zone,alpha*.83);
    }
  `,{blend:false})
  const flash=batch('Light crowns',10,144,`
    mv.xy+=unit*position.xy*aStart.w;
  `,`
    float r=length(q);
    float core=exp(-31.*r*r);
    float veil=exp(-r*3.6)*(1.-smoothstep(.75,1.,r));
    float streak=styleX.w*exp(-abs(q.y)*121.-abs(q.x)*4.7);
    col=mix(midX,lightX,sat(core+streak))*(.36+1.86*core+1.92*streak);
    alpha=.42*veil+.67*core+streak;
    #if CALDERA_DETAIL
      if(s<3.&&modeX>1.5){
        vec2 axis=q/max(.001,r);
        float corona=n2(axis*13.+startX);
        float glint=pow(corona,5.)*veil;
        col+=lightX*glint*.81;alpha+=.67*glint;
      }
    #endif
    if(s>3.){
      float a=fb(q*3.7+startX-vec2(.18*t,t*.76));
      float b=fb(q*8.+a*1.6-vec2(.24*t,.16*t));
      col=mix(vec3(.062,.065,.067),midX*.39,sat(a+b-.36));
      alpha=smoothstep(.27,.94,a+.44*b)*(1.-smoothstep(.16,1.04,r));
    }
    if(modeX<.5){
      float spikes=length(q)*.91+sqrt(abs(q.x*q.y))*3.6;
      alpha=step(spikes,.63);
      col=mix(lightX,midX,step(.42,spikes));
    }else if(modeX<1.5)alpha*=.76;
    else if(modeX<2.5&&s<3.)alpha*=.48;
  `,{noise:true})
  return {glyphs,globe,flash}
}
