import {particleConditions as variant} from '../particleVariants.js'

// The headrace opens between two wet, fractured buttresses. These share
// a depth buffer with the scene so falling water can pass behind ledges.
function escarpment(ctx,width,height){
  const {level,draw}=ctx
  draw('basalt and river stones',{order:0,count:[80,64,49,32][level],columns:26,rows:18},`
      const float W=uWidth,H=uHeight;
      float side=mod(j,2.)<.5?-1.:1.;
      vec3 center,extent;
      if(j<1.){
        center=vec3(0.,H*.44,-1.92);
        extent=vec3(W*1.14,H*.54,1.21);
      }else if(j<9.){
        float row=floor((j-1.)*.5);
        float h=H*(1.019-.173*row+.117*c-.084*sin(a*7.+row));
        center=vec3(side*(W*(.89+.12*a)+.46+.47*row),h*.43,-1.45+.53*row);
        extent=vec3(.59+.33*d,h*.58,1.18+.41*e);
      }else if(j<19.){
        center=vec3((a-.5)*W*1.9,H*(.14+.59*b),-.72);
        extent=vec3(.48+.45*c,.32+.77*d,.23+.41*e);
        if(${variant.splitFalls}&&j<13.){
          center=vec3(side*.81,2.23,-.33);extent=vec3(1.13,.77,1.11);
        }
      }else if(j<31.){
        float offset=floor((j-19.)*.5)*.51;
        center=vec3(side*(W+.83+1.33*a),.12+.36*d,-.48+offset);
        extent=vec3(.58+c*.69,.47+b*.86,.57+e*.72);
      }else{
        float bank=a*2.7;
        center=vec3(side*(W+.14+bank),.14*e,1.34+.5*bank+2.01*(b-.5));
        extent=vec3(.14+c*.53,.12+b*.31,.22+d*.36);
      }
      float angle=tau*u,latitude=q.y*1.570796;
      vec3 local=vec3(cos(angle)*cos(latitude),sin(latitude),sin(angle)*cos(latitude));
      // Rounded edges on slate strata, independent of the time sample.
      local=sign(local)*pow(abs(local),vec3(.56+.19*c,.49,.59));
      float splits=V(local.xy*vec2(2.4,4.)+local.z+vec2(j*21.1,a));
      float flake=N(local.yx*vec2(19.,3.7)+local.z+f*62.);
      local*=.97+.19*(splits-.5)+.058*(flake-.5);
      local.x+=local.y*(.24*d-.12);
      local.y+=local.x*(.13*e-.08);
      p=center+local*extent;
      pInfo=vec4(local.y,j,splits,1.);
    `,`
      vec3 normal=facet(vec3(0.));
      vec2 uv=vec2(vWorld.x+vWorld.z*.53,vWorld.y-.17*vWorld.x+.14*vWorld.z);
      uv+=.16*vec2(FB(uv*1.73+8.1),FB(uv*1.92+74.9));
      float rock=V(uv*vec2(3.2,5.9)+pInfo.y*2.1);
      float strata=FB(uv*vec2(6.7,22.4)+rock*1.2);
      float grit=N(uv*vec2(31.,46.));
      float chisel=smoothstep(.22,.74,rock*.56+grit*.17+strata*.27);
      float up=sat(normal.y*.78+.32);
      float moss=smoothstep(.53,.81,rock+.32*up-.09*abs(vWorld.y))*(1.-hot);
      float direct=sat(dot(normal,normalize(vec3(-.64,.57,.53))));
      float ao=smoothstep(-.06,.86,vWorld.y)*(.63+.37*sat(pInfo.x+.37));
      vec3 slate=mix(vec3(.016,.023,.032),vec3(.15,.16,.17),chisel*(.43+.4*strata));
      slate=mix(slate,vec3(.031,.047,.029),moss);
      vec3 eye=normalize(cameraPosition-vWorld);
      vec3 halfV=normalize(eye+vec3(-.47,.72,.54));
      float sheen=pow(sat(dot(normal,halfV)),19.)*strata*.15;
      float shadow=.49+.47*smoothstep(.22,.91,pInfo.z);
      float wet=sat(1.4-abs(vWorld.x)*.34);
      col=(slate*(.29+direct*.6+.56*up)+sheen*wet)*sunColor*(.29+.79*ao)*shadow;
      col+=wet*tint*.014*(.34+strata)+hot*wet*tint*.18;
      col+=pearl()*.013*smoothstep(.49,.91,grit)*up*up*(.21+strata);
      col+=hot*mix(tint,light,.41)*.32*wet*exp(-48.*abs(strata+.37*rock-.94));
    `,{solid:true,geometry:{uWidth:width,uHeight:height}})
}

export function cascade(ctx){
  const {recipe,mod,density,level,dimension,draw,drop,mist,pool}=ctx
  const width=recipe.cascadeWidth??1.88
  const height=recipe.shortCascade?3.82:4.83
  const narrow=width<.48
  const mountain=!mod&&!!recipe.mountainFalls
  if(mountain)escarpment(ctx,width,height)
  const geometry={uWidth:width,uHeight:height}
  const source=`
      vec3 sheet(float u,float f,float offset,float t){
        float x=u*uWidth;
        float edgeNoise=.07*sin(x*7.+t*.75)+.034*sin(x*16.-t);
        float y=uHeight*(1.-f*f)+edgeNoise*(1.-f);
        float dist=f*(.93+.26*sin(x*4.8+.42*t))+.19*f*f;
        float speed=sin(x*15.+t*.42)+.48*cos(28.*x+.9*t);
        vec2 lateral=vec2(x,-.61+dist+speed*.039+offset);
        lateral+=f*f*(vec2(.09*sin(x*4.+t),speed*.085)*detail+breeze*.068);
        ${mountain?`
          // A shallow headrace turns into an accelerating fall. Most flow
          // enters at the centre, then splits around protruding shale.
          float lip=smoothstep(.0,.24,f);
          float forks=.67*sin(x*3.47)+.32*sin(x*6.37+1.64);
          float shift=-.29+.25*forks;
          lateral.x=x*(.88+.27*f*f)+shift*(1.-.84*f)+.17*forks*f;
          lateral.x+=breeze.x*.052*f*f+.037*speed*f*detail;
          lateral.y=-1.42+1.41*lip+1.03*f+.27*forks+.11*speed+offset;
          lateral.y+=breeze.y*.056*f*f+detail*.082*sin(x*9.+f*12.-t*3.);
          y=uHeight*(1.-f*f)+(.17*forks+edgeNoise)*(1.-f);
          if(${variant.splitFalls}){
            lateral.y+=.36*smoothstep(.45,.65,f);
            lateral.x+=.38* sin(2.91*x)*smoothstep(.52,.78,f);
          }
        `:''}
        if(${variant.archedFalls})lateral=polar(u*3.14159)*(1.3+dist*.43+offset);
        return vec3(lateral.x,y,lateral.y);
      }`
  pool(Math.max(width+1.85,2.85),.84)
  draw('turbulent curtain',{order:5,count:level===3?1:2,columns:narrow?26:96,rows:54},`
      float x=q.x;
      float z=1.-v;
      p=sheet(x,z,j*.085,t);
      vec2 m=vec2(x*uWidth*4.+j*4.,(z-t*.75)*4.);
      float bulge=V(m);
      p.z+=(bulge-.5)*(.17+.18*z);
      p.x+=(FB(m+19.)-.5)*.11*z;
      p.y+=.065*(bulge-.5);
      flow=vec2(x*uWidth,z);
      pInfo=vec4(u,z,j,1.);
    `,`
      float z=pInfo.y;
      float x=flow.x+6.8*pInfo.z;
      float now=z-t*.80;
      vec2 base=vec2(x*4.4,now*2.7);
      float chop=FB(base+vec2(.0,.27*t));
      float warp=(FB(base*.62)-.5)*(.108+.254*z*z)*detail;
      float stream=x+warp;
      float lush=V(vec2(stream*8.6,now*2.3));
      float threads=FB(vec2(stream*37.,now*3.8));
      float silk=N(vec2(stream*117.,now*6.));
      float column=V(vec2(stream*3.6,.47*t+z*2.));
      float current=FB(vec2(stream*10.,now*11.));
      float foam=smoothstep(.22,.77,.44*threads+.14*silk+.24*lush+.18*current+.27*z*z*z-.16);
      float reflectance=.47*threads+.23*silk+.3*lush;
      vec3 normal=facet(vec3((threads-.5)*1.6,(silk-.5)*.3,(chop-.5)*.6));
      float impact=smoothstep(.77,1.,z+warp*.18);
      float net=suds(vec2(stream*12.,now*19.),foam*.76+impact*.31);
      col=material(normal,1.-column,net,reflectance);
      col*=.52+.71*chop+.39*lush;
      col+=pearl()*.25*pow(sat(threads+.09*silk),4.);
      float outline=abs(q.x)+.28*(lush-.46)+z*.15*(chop-.5);
      float band=smoothstep(.21,.57,column*.68+.32*threads);
      alpha*=band*(1.-smoothstep(.76,1.,outline))*smoothstep(.0,.155,z+warp*.37);
      alpha*=.81+.16*foam;
      ${mountain?`
        float split=abs(q.x+.12*sin(5.*q.x+.22*t)-.066*warp);
        float lip=.22+.12*sin(q.x*4.+.3)+.082*(chop-.5);
        float core=(1.-smoothstep(.53,.91,split-.27*z*z+.14*(lush-.5)));
        float inlet=smoothstep(.015,.19,z+lip*.22+warp*.13);
        float cleft=sin(flow.x*8.15+1.7*warp)+.59*cos(flow.x*12.3+.39*t);
        float thin=smoothstep(-1.28,-.43,cleft+.55*(lush-.5)+z*z*.64);
        float wisps=smoothstep(.27,.73,lush*.49+threads*.31+chop*.2);
        float plume=smoothstep(.48,.97,z+.35*(current-.54));
        float crown=(1.-smoothstep(.02,.17,abs(z-lip)))*wisps;
        float scatter=.27*wisps+.23*crown+.27*plume+.095*silk;
        alpha*=inlet*core*(.075+.92*thin)*(.79+.33*plume);
        col*=vec3(.87,.86,.81)*(.65+.53*wisps);
        col+=pearl()*scatter*mix(.12,.43,smoothstep(.25,.68,column))*(1.-hot);
      `:''}
    `,{defs:source,geometry})
  draw('accelerating spray',{order:6,count:(narrow?970:3900)*density,columns:1,rows:1},`
      float z=fract(a+t*(.72+.29*c));
      float x=(b-.5)*2.;
      p=sheet(x,z,.13+(d-.5)*(.28+z*z*.81),t);
      p.x+=.45*(e-.5)*z*z;
      p.y+=.086*(b-.5);
      float radius=(.003+.011*f*f);
      velocity=vec3(.18*breeze.x*z,-.24-8.*z,1.+.18*breeze.y);
      size=vec2(radius,.021+.11*z*(.37+f));
      pInfo=vec4(z,c,b,life(z)*(.22+.58*e));
      ${mountain?`
        float jet=(.46+.54*smoothstep(-1.24,.33,sin(x*8.15)+.43*cos(x*12.3)));
        pInfo.w*=jet*(1.-smoothstep(.6,.98,abs(x)-z*z*.19))*smoothstep(.05,.34,z);
        size.y*=.59;
      `:''}
    `,`
      float w=exp(-4.3*q.x*q.x)*max(0.,1.-q.y*q.y);
      col=mix(pearl()*.62,light,.53+.27*pInfo.y);
      alpha*=w;
    `,{defs:source,geometry})
  draw('impact jets',{order:7,count:(narrow?800:2050)*density,columns:1,rows:1},`
      float age=fract(a+t*(.96+.83*d));
      vec2 dir0=polar(b*tau*7.);
      float depth=(.61+2.*f)*age;
      p=sheet(c*1.98-.99,1.,.04,t);
      p.xz+=dir0*depth*.68+age*age*breeze*.1;
      p.y=.077+bell(age)*(.14+.94*e*e);
      velocity=vec3(dir0.x,(1.-2.*age)*e*4.,dir0.y);
      size=vec2(.005+.013*b*b,.009+.04*abs(1.-2.*age)*e);
      pInfo.w=.92*life(age);
    `,drop,{defs:source,geometry})
  if(mountain){
    // A low, spreading bank of foam sits exactly where each stream lands.
    draw('foam undercut',{order:6,count:1,columns:71,rows:27},`
        p=sheet(q.x,1.,.04,t);
        p.z+=q.y*1.19;
        vec2 p0=vec2(p.x*3.2,p.z*4.8-t*2.2);
        float billow=V(p0);
        p.y=.078+bell(v)*bell(u)*(.14+.53*billow);
        flow=p0;
      `,`
        float fluff=V(flow*1.36);
        float fleck=FB(flow*4.72+fluff);
        float mask=length(q*vec2(.93,1.03))+.16*(fleck-.5);
        col=mix(material(facet(vec3(fluff-.5,.02,fleck-.5)),.31,.54,fluff),pearl(),.38*fleck);
        alpha*=smoothstep(.17,.71,.55*fluff+.45*fleck)*(1.-smoothstep(.54,.96,mask));
      `,{defs:source,geometry})
    mist(36,.69,1.73,'p.z+=1.46;p.x+=(a-.5)*uSpread;pInfo.w*=.51;',{uSpread:dimension(width*1.49)})
    mist(24,.37,1.14,'p.z+=.79;p.x+=(a-.5)*uSpread;p.y+=1.17+1.31*d;pInfo.w*=.23;',{uSpread:dimension(width*1.81)})
    mist(17,.53,.54,'p.y+=uLevel-.25;p.x+=(a-.5)*uSpread;pInfo.w*=.21;',{uLevel:dimension(height),uSpread:dimension(width*1.24)})
  }
  mist(narrow?21:53,.87,1.3,'p.z+=.59;p.x+=(a-.5)*uSpread;',{uSpread:dimension(width*1.6)})
}
