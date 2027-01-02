// The world on the other side of a rift or a portal. A ray leaves through the
// opening and meets things that stand at real distances, in metres: what is near
// slides past what is far, and the view widens as the lens comes to the door.
//   otherWorld(ro, rd, time, ink, tint, core)
// ro: the point of the opening, seen from its middle, y up. rd: the way on, z<0.
// `realmDepth` 0 paints the world on the far sky, 1 is true to scale.
export function realmShader(lod=0){
  const pick=(...levels)=>levels[Math.min(3,Math.max(0,lod|0))]
  return `
    uniform float realmCode,realmDepth;
    float rh(vec2 p){
      vec3 z=fract(p.xyx*vec3(.11369,.13787,.10987));
      z+=dot(z,z.yzx+19.19);
      return fract((z.x+z.y)*z.z);
    }
    float rn(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);
    }
    float rf(vec2 p){
      float a=0.,g=.53;
      for(int i=0;i<${pick(5,5,3,3)};i++){
        a+=rn(p)*g;g*=.51;
        p=mat2(1.63,-1.23,1.23,1.63)*p+1.53;
      }
      return a;
    }
    mat2 rRot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float rStar(vec2 p){
      vec2 uv=fract(p)-.5;
      float rnd=rh(floor(p));
      return smoothstep(.83,1.,rnd)*exp(-dot(uv,uv)*(89.+119.*rnd));
    }
    // Distance to a ball, or -1.
    float rBall(vec3 ro,vec3 rd,vec4 ball){
      vec3 o=ro-ball.xyz;
      float b=dot(o,rd),h=b*b-dot(o,o)+ball.w*ball.w;
      if(h<0.)return -1.;
      h=-b-sqrt(h);
      return h>0.?h:-1.;
    }
    // The sky without end: clouds of gas and stars that no step brings nearer.
    vec3 rSky(vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      vec2 far=rd.xy/(1.+abs(rd.z));
      vec2 sheet=rRot(-.47)*far;
      float gas=rf(sheet*vec2(2.6,5.4)+vec2(.02*tm,4.2));
      float streak=abs(sheet.y+.10-.26*gas);
      vec3 sky=vec3(.002,.003,.011)+ink*.065+pow(gas,3.8)*mix(tint,vec3(.49,.12,.87),.32)*1.75;
      sky+=mix(tint,core,clamp(gas*.94,0.,1.))*(.08+gas)*exp(-streak*(6.2+gas*2.7))*rf(sheet*9.);
      float stars=rStar(far*52.)+rStar(far*117.+74.2)*.7;
      return sky+mix(vec3(.8,.87,1.),core,.33)*stars*2.7;
    }
    // Dust between the opening and the far things, sheet behind sheet. It comes
    // towards the door.
    vec3 rDust(vec3 ro,vec3 rd,float before,float tm,vec3 core){
      vec3 sum=vec3(0.);
      for(int i=0;i<${pick(5,4,3,2)};i++){
        float k=float(i),z=1.2+mod(k*2.6-tm*.55,${pick('13.','10.4','7.8','5.2')}),s=(z+ro.z)/max(.05,-rd.z);
        if(s<before){
          vec2 at=(ro+rd*s).xy;
          sum+=rStar(at*(1.9+.23*k)+vec2(k*7.3,k*3.1+.03*tm))*core*smoothstep(1.2,2.4,z)*(1.-.055*z);
        }
      }
      return sum*1.2;
    }
    vec3 rPlanet(vec3 ro,vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      const vec3 sun=vec3(-.62,.44,.65);
      vec3 col=rSky(rd,tm,ink,tint,core);
      float near=1e5;
      vec4 planet=vec4(.5,1.1,-20.,4.4);
      vec3 pole=normalize(vec3(.34,.88,.33));
      float t=rBall(ro,rd,planet),miss=length(cross(planet.xyz-ro,rd))-planet.w;
      col+=core*.5*exp(-max(0.,miss)*2.4);
      if(t>0.){
        near=t;
        vec3 n=(ro+rd*t-planet.xyz)/planet.w;
        float along=dot(n,pole),lit=dot(n,sun);
        vec2 turned=vec2(atan(n.x,n.z)*1.6+tm*.05,along*6.);
        float terrain=rf(turned*vec2(1.6,2.1)),zones=.5+.5*cos(along*21.+terrain*7.);
        vec3 ground=mix(tint*.35+ink*.13,vec3(1.,.51,.19)+.2*core,.66*zones+.31*terrain);
        // The rings lay their shadow over the clouds.
        float up=-dot(n*planet.w,pole)/dot(sun,pole),r=length(n*planet.w+sun*up)/planet.w;
        float shade=up>0.?1.-.72*smoothstep(1.3,1.36,r)*(1.-smoothstep(2.2,2.3,r))*(.45+.55*rn(vec2(r*31.,5.))):1.;
        col=ground*(.02+1.3*max(0.,lit)*shade)+(.34*core+tint*.4)*pow(1.-max(0.,dot(n,-rd)),2.4)*(.2+.8*smoothstep(-.35,.4,lit));
      }
      // The rings: thousands of thin tracks in one plane, dark where the planet stands before the sun.
      float s=dot(planet.xyz-ro,pole)/dot(rd,pole);
      if(s>0.&&s<near){
        vec3 q=ro+rd*s-planet.xyz;
        float r=length(q)/planet.w,b=dot(q,sun),dark=b<0.?smoothstep(planet.w*.96,planet.w*1.03,length(q-sun*b)):1.;
        float tracks=smoothstep(1.3,1.35,r)*(1.-smoothstep(2.22,2.3,r))*(.20+.55*mix(rn(vec2(r*46.,5.)),.5,smoothstep(.2,.9,fwidth(r)*46.))+.24*mix(rn(vec2(r*171.,9.)),.5,smoothstep(.2,.9,fwidth(r)*171.)))*(.45+.75*smoothstep(.25,.75,rn(vec2(r*13.,2.))))*(1.-.86*exp(-pow((r-1.86)*34.,2.)));
        col=mix(col,(vec3(.95,.62,.38)+core*.36)*(.06+.94*dark),clamp(tracks,0.,1.));
      }
      // A moon on this side of the planet, and stones that drift past the door.
      for(int i=0;i<${pick(9,7,5,3)};i++){
        float k=float(i),a=rh(vec2(k,3.7)),b=rh(vec2(k,8.1)),c=rh(vec2(k,5.3));
        float z=3.+mod(k*2.3+tm*(.10+.1*a),13.),side=a<.5?-1.:1.;
        vec4 stone=i==0?vec4(-2.7+.4*sin(tm*.21),-1.5,-8.5,.62):vec4(side*(1.2+.36*z*(.4+b)),(c-.5)*(2.+.8*z),-z,.10+.20*b*b+.012*z);
        float u=rBall(ro,rd,stone);
        if(u>0.&&u<near){
          vec3 n=(ro+rd*u-stone.xyz)/stone.w,m=n;
          if(i>0)m.xz=rRot(tm*(.3+a)+k)*m.xz;
          vec2 face=m.xy*2.3+m.z*vec2(1.7,-1.1)+k*5.;
          float rock=rn(face)-rn(face+.13*sun.xy),holes=rf(face*1.7);
          float lit=max(0.,dot(n,sun)+rock*1.6),fade=smoothstep(3.,4.4,z)*smoothstep(16.,14.,z);
          vec3 stoneCol=mix(vec3(.16,.14,.17)+ink*.3,vec3(.62,.56,.55)+.18*core,holes)*(.03+1.25*lit)+core*.22*pow(1.-max(0.,dot(n,-rd)),3.);
          if(i==0||fade>rh(gl_FragCoord.xy*.37)){col=stoneCol;near=u;}
        }
      }
      return col+rDust(ro,rd,near,tm,core);
    }
    const vec3 rSun=vec3(-.055,.105,-.993);
    vec3 rDusk(vec3 rd,vec3 ink,vec3 tint,vec3 core,float tm){
      float high=max(0.,rd.y),sun=dot(rd,rSun);
      float cloud=rf(vec2(rd.x/(.16+high),1./(.16+high))*vec2(.7,1.5)+.012*tm);
      vec3 sky=mix(vec3(.72,.27,.08)+tint*.05,ink*.30+tint*.14+vec3(.035,.012,.055),smoothstep(0.,.42,high));
      sky=mix(sky,(vec3(.85,.31,.16)+tint*.22)*(1.-.8*smoothstep(.0,.5,high)),smoothstep(.42,.8,cloud)*.7);
      sky+=vec3(1.1,.55,.22)*(.42*pow(max(0.,sun),70.)+.12*pow(max(0.,sun),9.));
      float bars=1.-.55*smoothstep(.35,.7,rn(vec2(1.,rd.y*70.)));
      return mix(sky,vec3(1.75,1.02,.46)*bars,smoothstep(.9958,.9964,sun));
    }
    // One block of a tower: returns the distance and which side is struck.
    float rBlock(vec3 ro,vec3 inv,vec3 mid,vec3 half_,out vec3 n){
      vec3 a=(mid-ro)*inv,b=abs(inv)*half_,lo=a-b,hi=a+b;
      float s=max(max(lo.x,lo.y),lo.z),e=min(min(hi.x,hi.y),hi.z);
      n=-sign(inv)*step(lo.yzx,lo.xyz)*step(lo.zxy,lo.xyz);
      return s>e||s<0.?1e5:s;
    }
    // A city in the water: the ray walks from plot to plot. A canal leads to the sun.
    vec4 rCity(vec3 ro,vec3 rd,int most,vec3 ink,vec3 tint,vec3 core){
      const float PLOT=2.6;
      vec3 inv=1./(rd+vec3(1e-5)*(step(0.,rd)*2.-1.));
      vec2 plot=floor(ro.xz/PLOT),go=sign(rd.xz),next=((plot+.5+.5*go)*PLOT-ro.xz)*inv.xz,stride=abs(inv.xz)*PLOT;
      for(int i=0;i<most;i++){
        vec2 mid=(plot+.5)*PLOT;
        float a=rh(plot+3.3),b=rh(plot+17.1),depth=-mid.y;
        if(depth>4.&&abs(mid.x)>1.4+.02*depth&&a>.22){
          float tall=(1.8+9.5*pow(b,2.6))*(.55+.45*smoothstep(4.,16.,depth))*(1.+.55*exp(-abs(abs(mid.x)-3.9)*.5));
          float wide=.42+.42*a;
          vec3 at=vec3(mid.x,-2.9,mid.y),n,m;
          float s=rBlock(ro,inv,at+vec3(0.,tall*.5,0.),vec3(wide,tall*.5,wide),n);
          float up=rBlock(ro,inv,at+vec3(0.,tall*.72,0.),vec3(wide*.62,tall*.72,wide*.62),m);
          if(up<s){s=up;n=m;}
          float tip=rBlock(ro,inv,at+vec3(0.,tall*1.05,0.),vec3(.05+.05*a,tall*1.05,.05+.05*a),m);
          if(tip<s){s=tip;n=m;}
          if(s<1e4){
            vec3 p=ro+rd*s;
            vec2 wall=vec2(abs(n.x)>.5?p.z:p.x,p.y),pane=wall*vec2(9.1,7.3);
            float fine=1.-.75*smoothstep(8.,34.,s),lamp=step(.70+.16*a,rh(floor(pane)+plot*7.))*step(.25,rn(floor(pane)*vec2(.31,.17)+plot))*step(.22,fract(pane.x))*step(.3,fract(pane.y))*(1.-abs(n.y));
            vec3 stone=mix(ink*.12+vec3(.055,.026,.075),tint*.22+vec3(.09,.04,.08),a)*(.55+.45*rn(wall*vec2(2.,7.)));
            stone+=vec3(1.1,.5,.2)*max(0.,dot(n,normalize(vec3(sign(-mid.x)*.75,.3,-.5))))*.34;
            stone+=mix(vec3(1.5,.72,.26),core,.25*step(.8,b))*lamp*fine*1.05;
            float haze=1.-exp(-s*.030);
            return vec4(mix(stone,vec3(.62,.24,.09)+tint*.09,haze*(.45+.55*exp(-max(0.,p.y+2.3)*.22))),s);
          }
        }
        bvec2 first=bvec2(next.x<next.y,next.x>=next.y);
        if(first.x){next.x+=stride.x;plot.x+=go.x;}else{next.y+=stride.y;plot.y+=go.y;}
      }
      return vec4(0.,0.,0.,-1.);
    }
    vec3 rHarbour(vec3 ro,vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      // The water stands under the whole opening.
      ro.y=max(ro.y,-2.8);
      vec4 hit=rCity(ro,rd,${pick(30,22,14,9)},ink,tint,core);
      float sea=(-2.9-ro.y)/rd.y,near=hit.w>0.?hit.w:1e5;
      vec3 col=hit.w>0.?hit.rgb:rDusk(rd,ink,tint,core,tm);
      if(rd.y<0.&&sea>0.&&sea<near){
        // Water: small waves near the door, a calm mirror far away.
        vec3 p=ro+rd*sea;
        float calm=1./(1.+.16*sea);
        vec2 q=p.xz*vec2(1.7,.8);
        float a=rn(q*2.1+tm*.8)+.5*rn(q*5.3-tm*1.1),b=rn(q*2.1+vec2(.21,0.)+tm*.8)+.5*rn(q*5.3+vec2(.21,0.)-tm*1.1),c=rn(q*2.1+vec2(0.,.21)+tm*.8)+.5*rn(q*5.3+vec2(0.,.21)-tm*1.1);
        vec3 n=normalize(vec3((a-b)*.34*calm,1.,(a-c)*.34*calm)),back=reflect(rd,n);
        back.y=abs(back.y);
        vec4 there=rCity(p,back,${pick(16,11,7,4)},ink,tint,core);
        vec3 mirrored=there.w>0.?there.rgb:rDusk(back,ink,tint,core,tm);
        float skim=pow(1.-max(0.,-rd.y),3.);
        col=mix(ink*.05+tint*.03+vec3(.010,.006,.02),mirrored,.24+.62*skim);
        col=mix(col,vec3(.62,.24,.09)+tint*.09,(1.-exp(-sea*.018))*.5);
        near=sea;
      }
      return col+rDust(ro,rd,near,tm,mix(core,vec3(1.,.7,.4),.6))*.6;
    }
    // Light bends round the hole step by step; the disc is met as often as the ray crosses it.
    vec3 rHorizon(vec3 ro,vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      const float R=1.25;
      vec3 p=(ro-vec3(0.,.15,-13.))/R,v=rd,col=vec3(0.),pole=normalize(vec3(.22,.93,.30));
      vec3 east=normalize(cross(pole,vec3(0.,0.,1.))),north=cross(pole,east);
      p+=v*max(0.,-dot(p,v)-8.5);
      vec3 h=cross(p,v);
      float h2=dot(h,h),clear_=1.,fell=0.,d0=dot(p,pole);
      for(int i=0;i<${pick(48,36,26,18)};i++){
        float r=length(p),ds=clamp(r*${pick('.17','.21','.28','.36')},.05,1.6);
        v-=p*(1.5*h2/(r*r*r*r*r))*ds;
        vec3 q=p+v*ds;
        float d1=dot(q,pole);
        if(d0*d1<0.){
          vec3 at=mix(p,q,d0/(d0-d1));
          float w=length(at);
          if(w>2.3&&w<7.6){
            float a=atan(dot(at,north),dot(at,east)),turn=a+5.4/sqrt(w)*2.2-tm*2.6/pow(w,1.5)*2.;
            vec2 lane=vec2(cos(turn),sin(turn))*2.1;
            float gas=rf(lane+vec2(w*2.3,-w*1.7)),thin=pow(.5+.5*cos(w*9.+gas*8.),2.);
            // The side that comes towards the eye is brighter.
            float swing=1.+.62*dot(normalize(cross(pole,at)),-rd),heat=smoothstep(7.6,2.3,w);
            vec3 fire=mix(tint*.75+ink*.25,mix(core,vec3(1.,.86,.66),.35)*1.15,heat*heat*heat);
            float thick=smoothstep(2.3,2.6,w)*smoothstep(7.6,4.6,w)*(.06+1.25*gas*gas*(.35+1.1*thin));
            col+=clear_*fire*thick*swing*swing*(.45+1.15*heat);
            clear_*=1.-clamp(thick*.8,0.,.92);
          }
        }
        p=q;d0=d1;
        if(dot(p,p)<1.02){fell=1.;break;}
        if(dot(p,p)>90.&&dot(p,v)>0.)break;
      }
      if(fell<.5)col+=clear_*rSky(normalize(v),tm,ink,tint,core);
      return col+rDust(ro,rd,4.,tm,core);
    }
    // The void: a storm that turns round the way on, wall within wall, down to a cold light.
    vec3 rVoid(vec3 ro,vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      float a=max(1e-4,dot(rd.xy,rd.xy)),b=dot(ro.xy,rd.xy),end=pow(max(0.,-rd.z),90.);
      vec3 col=ink*.05+mix(tint,core,.45)*(.55*end+.10*pow(max(0.,-rd.z),9.));
      for(int i=0;i<${pick(5,4,3,2)};i++){
        float k=float(i),R=${pick('9.6-1.6*k','9.6-2.1*k','9.6-2.9*k','9.-4.4*k')};
        float s=(-b+sqrt(max(0.,b*b-a*(dot(ro.xy,ro.xy)-R*R))))/a;
        vec3 q=ro+rd*s;
        float away=exp(-max(0.,s-R)*.050),turn_=.16*q.z+tm*(.17+.05*k)+k*2.1;
        vec2 round_=rRot(turn_)*q.xy/R;
        // Two maps of the wall, blended where one of them is seen on its edge.
        float along=q.z*.21+tm*(.55+.12*k),m=smoothstep(.25,.75,abs(round_.x));
        float gas=mix(rf(vec2(round_.x*2.6+k*5.,along)),rf(vec2(round_.y*2.6+k*5.+31.,along)),m);
        float rib=1.-abs(2.*gas-1.),vein=pow(rib,26.),thick=smoothstep(.46,.80,gas);
        vec3 wall=mix(ink*.16,tint*.72,thick*thick)*(.25+1.1*thick)+mix(tint,core,.6)*vein*(.45+.9*thick);
        col=mix(col,wall*away+ink*.03,(thick*.72+vein*.5)*smoothstep(.012,.09,away));
      }
      return col+rDust(ro,rd,40.,tm*2.2,core)*1.3;
    }
    vec3 otherWorld(vec3 ro,vec3 rd,float tm,vec3 ink,vec3 tint,vec3 core){
      // Seen from behind, the world lies on the other side again.
      if(rd.z>0.){ro.z=-ro.z;rd.z=-rd.z;}
      ro*=realmDepth;rd=normalize(vec3(rd.xy,min(rd.z,-.02)));
      if(realmCode<.5)return rVoid(ro,rd,tm,ink,tint,core);
      if(realmCode<1.5)return rPlanet(ro,rd,tm,ink,tint,core);
      if(realmCode<2.5)return rHarbour(ro,rd,tm,ink,tint,core);
      return rHorizon(ro,rd,tm,ink,tint,core);
    }
  `
}
