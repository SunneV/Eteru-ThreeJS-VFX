import {particleConditions as variant} from '../particleVariants.js'

export function fountain(ctx){
  const {recipe,density,level,draw,drop,mist,pool}=ctx
  const garden=!!recipe.gardenFountain,low=!!recipe.lowFountain
  const span=garden?2.27:low?1.42:1.22
  const H=low?2.27:garden?3.77:4.59
  const jets=garden?10:17
  const geometry={uPeak:H,uSpan:span,uJets:jets}
  const jet=`
      vec3 pour(float index,float z,float dispersion,float scale,float t){
        float angle=index*tau;
        float phase=index*13.+t*1.91;
        vec2 dir=polar(angle+t*.055);
        float gain=.73+.18*cos(index*31.4)+.09*sin(phase);
        float peak=uPeak*gain*scale;
        if(index<.001)peak=uPeak+.19*cos(2.7*t);
        float reach=index<.001?.06:uSpan*(1.+.13*cos(3.*phase*.11));
        float scatter=.27*dispersion*z;
        vec2 lateral=dir*(reach*(.041+z)+scatter)+breeze*z*z*.107;
        float ch=sin(z*22.-t*9.+index*32.)*.48+.26*cos(index*77.+z*28.-t*16.);
        float distortion=.054*ch*detail;
        lateral+=vec2(distortion,.037*sin(phase-19.*z));
        if(${variant.sideFountain})lateral.x+=z*1.34;
        if(${variant.steepFountain})peak*=1.32;
        float y=.051+bell(z)*peak;
        if(${variant.steepFountain})y=z*peak*1.48;
        return vec3(lateral.x,y,lateral.y);
      }`
  pool(3.43,.9)
  draw('refractive jets',{order:4,count:jets,columns:level<2?11:7,rows:96},`
      float row=j/uJets;
      float age=v;
      p=pour(row,age,0.,1.,t);
      vec3 forward=normalize(pour(row,age+.002,0.,1.,t)-pour(row,age-.002,0.,1.,t)+1.e-6);
      vec3 side=normalize(cross(forward,vec3(.413,.021,.904)));
      vec3 up=cross(forward,side);
      float arc=u*tau;
      float w=(j<.5?.083:.048)*(1.-.41*v);
      float scatter=(N(vec2(sin(arc)*5.+row*82.,(age-t*.67)*22.))-.5)*.37;
      p+=(side*cos(arc)+up*sin(arc))*w*(1.+scatter+.56*bell(age));
      flow=vec2(u,age-t*.67);
      pInfo=vec4(row,age,scatter,1.);
    `,`
      float age=pInfo.y;
      float n=FB(flow*vec2(4.,33.));
      float fine=N(flow*vec2(18.,111.));
      vec3 normal=facet(vec3(n-.5,fine-.5,.12)*.77);
      float foam=smoothstep(.42,.79,.66*n+.25*fine+.23*age);
      col=material(normal,.24+.19*n,suds(flow*vec2(4.,54.),foam*.72),n);
      alpha*=.77*smoothstep(.0,.23,n-.5*age*age+.2);
    `,{defs:jet,geometry})
  draw('ballistic beads',{order:7,count:(garden?4400:6500)*density,columns:1,rows:1},`
      float row=floor(b*uJets)/uJets;
      float age=fract(a+t*(.46+.33*c));
      float dispersion=(f-.5)*3.;
      float scale=.93+.14*e;
      if(d<.28){row=c;dispersion*=2.6;scale=.18+.86*e;}
      p=pour(row,age,dispersion,scale,t);
      p.xz+=polar(d*tau)*(.017+.28*c*bell(age)*detail);
      vec3 next=pour(row,age+.002,dispersion,scale,t);
      vec3 prev=pour(row,age,dispersion,scale,t);
      velocity=(next-prev)*500.;
      float width=.004+.012*c*c;
      size=vec2(width,width+.006*length(velocity)*f);
      pInfo=vec4(age,d,e,life(age)*(.39+.61*e));
    `,drop,{defs:jet,geometry})
  if(!recipe.reverseGravityFountain){
    draw('jet landing',{order:8,count:1280*density,columns:1,rows:1},`
        float row=floor(b*uJets)/uJets;
        float age=fract(a+t*(1.9+.74*e));
        vec2 lateral=polar(f*tau);
        p=pour(row,1.,.0,1.,t);
        p.xz+=lateral*(.035+age*(.12+.35*d))+breeze*.033*age;
        p.y+=bell(age)*(.044+.28*c*c);
        velocity=vec3(lateral.x,1.32*(1.-2.*age),lateral.y);
        size=vec2(.004+.008*d,.007+.015*abs(1.-2.*age)*e);
        pInfo.w=.78*life(age);
      `,drop,{defs:jet,geometry})
  }
  mist(49,1.16,1.25,'p.y+=.63*bell(age);pInfo.w*=.67;')
}

export function splash(ctx){
  const {recipe,mod,density,level,detailed,stream,dimension,draw,drop,mist,pool,rings}=ctx
  const slash=!!recipe.slashSplash
  const high=!!recipe.highSplash
  const clay=!!recipe.claySplash
  const syrup=!!recipe.viscousSplash
  const lift=high?4.21:slash?1.03:recipe.lowSplash?1.84:2.73
  const dimensions={uLift:dimension(lift)}
  const path=`
      float cycle(float t){return phaseClock;}
      float ridge(float g){
        return .46+.14*sin(9.*g+1.8)+.18*cos(14.*g)+.11*sin(23.*g+3.)+.067*cos(g*31.);
      }
      vec3 arc(float g,float z,float k,float f,float t){
        float peak=uLift*(.36+.5*k+.14*sin(g*11.+2.7));
        float r=.17+(1.42+1.66*f)*z;
        // Slender lobes retain their momentum as the surrounding film drains.
        float lobe=pow(sat(.48+.48*cos(g*${high?'6.':'5.'}+.3*sin(7.*g)+azimuth)),4.);
        float broken=.11*sin(13.*g+2.)+.071*cos(17.*g+1.);
        peak*=.63+.71*lobe+.23*k+broken;
        r*=1.+.47*lobe+.34*broken+.13*sin(g*3.)+.26*bell(z);
        ${clay?'r*=1.24;peak*=1.18;':''}
        vec2 lateral=polar(g)*r+z*z*breeze*.104;
        float y=.051+bell(z)*peak;
        ${slash?'lateral.x+=2.2*z-1.; lateral.y*=.32; y+=1.38*(1.-z);':''}
        if(${variant.muddySplash})lateral+=z*vec2(.72,.19);
        if(${variant.angledSplash})lateral+=z*vec2(1.09,-.64);
        if(${variant.sideSplash})lateral.x+=.66*z;
        if(${variant.elevatedSplash})y+=1.2*(1.-z);
        return vec3(lateral.x,y,lateral.y);
      }`
  pool(3.43,slash?.46:clay?.92:.81)
  if(!mod&&!slash&&!syrup)rings(3,3.54,'age=sat((phaseClock-.31*i)*1.18);radius=.08+age*3.89;')
  draw('impact crown',{order:5,count:1,columns:198,rows:26},`
      float age=cycle(t);
      float g=u*tau;
      float burst=ridge(g);
      float z=age*(.91+.14*burst);
      p=arc(g,z,burst,.52+.2*cos(g*8.),t);
      float uplift=.091*sin(g*5.+v*9.-t*3.)+.08*(N(vec2(p.x*5.,v*7.-t*3.))-.5);
      p.y=.068+(p.y-.068)*(v+.083*bell(v))+uplift*v;
      p.xz*=.56+.51*v-.119*bell(v)+.072*sin(g*17.+v*4.);
      p.xz+=polar(g)*(.14*sin(v*1.81)+.13*cos(v*5.7+3.2*burst))*bell(age);
      p.xz+=polar(g)*.042*sin(37.*g+v*5.)*detail;
      pInfo=vec4(age,v,burst,life(age)*(1.-smoothstep(.41,.78,age)));
      flow=vec2(u*46.,v*3.-t*3.);
    `,`
      float n=FB(flow);
      float f=V(flow*2.7);
      float r=smoothstep(.86,1.,pInfo.y);
      float stress=n*.66+.34*f+.1*r-.23*pInfo.x*pInfo.y;
      float holes=smoothstep(.241,.391,stress);
      float tear=1.-smoothstep(.006,.061,abs(stress-.32));
      float rib=pow(sat(.47+.57*cos(flow.x*3.23+n*3.41)),6.);
      float froth=suds(flow*vec2(1.34,4.15)+n,.49*r+.53*tear+.19*rib+.24*smoothstep(.51,.76,n));
      vec3 normal=facet(vec3(n-.5,f-.5,(n-f))*.85);
      col=material(normal,.18+.39*rib,froth,n);
      col+=pearl()*(.13*tear+.24*r+.33*pow(sat(rib*f),3.));
      float air=smoothstep(.01,.13,1.-pInfo.y+.16*(n-.37));
      alpha*=holes*(.47+.47*air);
      ${syrup?`
        col=mix(deep*.61,tint*.86,sat(n*.64+.42*r+.31*tear));
        col+=light*.43*(.28*tear+.19*r+.73*pow(sat(rib*f),3.));
      `:`
        float sheen=pow(sat(.47+.54*sin(13.*f+flow.x*.82)),9.);
        col+=pearl()*(.28*sheen*r+.41*tear+.19*sheen*rib);
      `}
    `,{defs:path,dimensions})
  draw('fragmentation',{order:6,count:Math.round(63*density),columns:1,rows:30},`
      float g=tau*b;
      float age=cycle(t);
      float z=sat(age*(.82+.65*f)-v*(.18+.24*e));
      p=arc(g,z,d,c,t);
      vec3 dv=arc(g,z+.003,d,c,t)-p;
      vec3 tangent=normalize(cross(dv,vec3(.01,.01,1.))+.00001);
      p+=tangent*q.x*(.014+.068*e)*bell(v)*(1.12-age);
      flow=vec2(v*7.,c*57.);
      pInfo=vec4(age,v,f,life(z)*(.47+.46*d)*fadeOut(age));
    `,`
      float n=FB(flow-vec2(t*6.,0.));
      col=material(facet(vec3(n-.5,.2,.11)),.35,.2+.65*n,n);
      alpha*=sat(1.-abs(q.x)*.91)*smoothstep(.16,.58,n+.15-pInfo.x*.46);
      ${syrup?'col=mix(deep*.34,tint*.85,n)+light*.24*pow(n,5.);':''}
    `,{defs:path,dimensions})
  // A pressure-driven central jet follows the first cavity collapse.
  // Its upper rim narrows under gravity and detaches into spray.
  if(!mod&&!slash&&!syrup&&level<3)draw('cavity rebound',{order:6,count:1,columns:29,rows:25},`
      float z=sat((cycle(t)-.19)*1.51);
      float g=u*tau;
      float rise=bell(z);
      float column=uColumn*rise;
      float radius=(.16+.63*pow(1.-v,3.)+.12*v*v)*(.81+.19*sin(7.*g+v*5.-t*3.));
      float jet=N(vec2(5.*cos(g)+v*3.,v*12.-z*8.));
      p.xz=polar(g)*radius*(.37+.63*rise)+breeze*.087*v*v*z;
      p.y=.054+v*column*(.96+.12*ridge(g))+.16*v*(jet-.5);
      flow=vec2(u*19.,v*8.-z*8.);
      pInfo=vec4(z,v,jet,life(z));
    `,`
      float stream=V(flow);
      float top=smoothstep(.68,1.,pInfo.y);
      float crack=smoothstep(.12,.43,stream+.14*(1.-top)-.16*pInfo.x);
      float foam=suds(flow*1.63,.18+.41*top+.28*(1.-crack));
      col=material(facet(vec3(stream-.5,pInfo.z-.5,.04)),.34,foam,stream);
      alpha*=crack*.89;
    `,{defs:path,dimensions,geometry:{uColumn:lift*.72}})
  if(clay){
    // Soft-edged clods spin as they leave the viscous sheet. Inelastic
    // contact makes them flatten into wet spatters at the landing point.
    draw('clay flecks',{order:8,count:472*density,columns:1,rows:1},`
        float z=sat((cycle(t)-.23*a)*(.96+.76*e));
        float landed=smoothstep(.961,1.,z);
        p=arc(tau*b,z,.39+.8*d,c,t);
        velocity=arc(tau*b,z+.011,.39+.8*d,c,t)-p;
        p.xz+=vec2(.28*(f-.5),.44*(e-.5));
        p.y+=.12*bell(z)*sin(f*tau);
        float w=.017+.073*f*f;
        size=vec2(w*(1.+.87*landed),w*(1.+.62*c-.71*landed));
        velocity=mix(velocity,vec3(0.,1.,0.),landed);
        pInfo=vec4(z,d,f,smoothstep(.0,.13,z)*fadeOut(cycle(t)));
      `,`
        float theta=atan(q.y,q.x+.0001)+pInfo.x*11.+pInfo.y*6.;
        float d=length(q)-.71+.091*sin(theta*5.)+.056*cos(theta*3.);
        float aa=clamp(fwidth(d)*.68,.041,.49);
        float roll=exp(-19.*dot(q-vec2(-.19,.34),q-vec2(-.19,.34)));
        col=mix(deep*.37,tint*.91,sat(.44+.51*q.y+.27*pInfo.y))+.51*roll*light;
        alpha*=1.-smoothstep(-aa,aa,d);
      `,{defs:path,dimensions})
  }
  const emissionSeed=stream.key
  draw('separating droplets',{order:8,count:(slash?1240:3600)*density,columns:1,rows:1},`
      float age=cycle(t);
      float z=(age-a*.21)*(.91+.72*e);
      float g=b*tau;
      p=arc(g,z,d,c,t);
      velocity=(arc(g,z+.001,d,c,t)-p)*1000.;
      p+=vec3(c-.5,e-.5,f-.5)*(.051+.14*z);
      float w=.0041+.021*pow(f,4.)+.015*pow(f,22.);
      p.xz+=breeze*.053*z*z;
      size=vec2(w,w+.0036*length(velocity)*b);
      pInfo=vec4(z,c,b,life(z)*fadeOut(age)*(.49+.51*f));
    `,drop+(syrup?'col=mix(deep*.47,tint, .36+.42*pInfo.y)+light*(gleam*.53+.21*rim);':''),{defs:path,dimensions})
  // The impact locations come from the same ballistic paths and seeds.
  // All secondary capillary waves share one instanced draw.
  if(detailed&&!slash&&!mod&&!syrup){
    const afterSpray=stream.key
    stream.key=emissionSeed
    draw('droplet wakes',{order:7,count:168*density,columns:1,rows:1},`
        float z=(cycle(t)-a*.21)*(.91+.72*e);
        float flight=(z-1.)*3.7;
        if(flight<=0.||flight>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        p=arc(b*tau,1.,d,c,t);
        p.xz+=vec2(c-.5,f-.5)*.191+breeze*.053;
        p.xz+=q*(.043+.36*flight);
        p.y=.078;
        pInfo=vec4(flight,b,c,.87*life(flight)*fadeOut(cycle(t)));
      `,`
        float d=length(q)-.75;
        float ring=exp(-116.*d*d)+.38*exp(-86.*(d+.3)*(d+.3));
        col=mix(tint*.16,pearl(),sat(.54+q.y*.63))*sunColor;
        alpha*=ring;
      `,{defs:path,dimensions})
    stream.key=afterSpray
  }
  if(!slash&&!syrup)mist(32,1.4,1.31,'pInfo.w*=life(phaseClock)*smoothstep(.075,.29,phaseClock);')
}
