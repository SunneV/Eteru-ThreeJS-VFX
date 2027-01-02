import {particleConditions as variant} from '../particleVariants.js'

export function waves(ctx){
  const {recipe,density,draw,drop,mist,pool}=ctx
  const river=!!recipe.riverWave||!!recipe.magmaRiver
  const tsunami=!!recipe.epicWave
  const tall=river?.17:tsunami?3.5:(recipe.waveHeight??2.47)
  const W=river?2.36:3.98
  const geometry={uTall:tall,uWidth:W,uCrest:W*1.73}
  const wave=`
      vec3 sea(float x,float s,float t) {
        float height=uTall;
        float rise=smoothstep(.11,.84,s);
        float shape=.91+.065*cos(x*2.47-.53*t)+.043*sin(x*5.2+t*1.1);
        float ridge=smoothstep(.69,1.,s);
        float chop=N(vec2(x*4.3,s*13.-1.4*t))-.5;
        float curl=sin(clamp((s-.58)*7.5,0.,3.15));
        // The plunging lip crosses x=0 on phase .68. Its front travels
        // from the negative bank to the positive bank across one cycle.
        float phase=fract(phaseClock-.037*x+1.);
        float swell=.765+.235*cos(tau*(phase-.49));
        float plunge=smoothstep(.49,.68,phase)*(1.-smoothstep(.68,.95,phase));
        float bend=.07*sin(t+x*3.)+.047*cos(t*1.4-x*5.);
        float z=3.72-5.02*s+ridge*2.77+swell*.38+chop*.16*ridge;
        float falls=.18+.807*plunge;
        z+=rise*(.42*sin(tau*(phase-.38))+.62*plunge);
        float face=height*shape*swell*rise*(.56+.51*curl);
        float bank=1.-smoothstep(.46,1.04,abs(x)/uWidth);
        float y=.049+bank*face*(1.-falls*smoothstep(.81,.985,s));
        y+=.13*rise*chop*detail+.054*sin(20.*s-2.7*t)*smoothstep(.0,.3,s);
        z+=bend*rise+sin(x*1.46+t)*.36;
        ${river?`
          z=(.5-s)*7.6;
          y=.11+.035*sin(s*36.-t*3.)+.1*chop+.027*cos(x*5.+t);
          x+=.33*sin(t*.4+z*.76);
        `:''}
        vec2 shear=breeze*(.118*ridge*ridge+.017*rise);
        x+=shear.x;
        z+=shear.y;
        y+=ridge*.054*detail*sin(8.7*x-2.6*t+.6*chop);
        if(${variant.splitWave}) {x=sign(x)*(.72+abs(x)*.95); y+=1.33*exp(-abs(x)*.91);}
        return vec3(x,y,z);
      }`
  pool(4.36,.74)
  draw('breaking crest',{order:4,count:1,columns:108,rows:83},`
      p=sea(q.x*uWidth,v,t);
      flow=vec2(p.x*1.95,v*12.2-t*2.88);
      float front=fract(phaseClock-.037*p.x+1.);
      pInfo=vec4(v,q.x,smoothstep(.47,.68,front)*(1.-smoothstep(.68,.92,front)),1.);
    `,`
      float s=pInfo.x;
      float warp=FB(flow*.53+1.);
      vec2 m=flow+vec2(warp-.5,.11)*.69-breeze*t*.029;
      float n=V(m*2.4);
      float wash=V(m*4.6+warp*2.);
      float micro=N(m*29.3);
      float fine=FB(m*12.7-warp);
      vec2 ripple=vec2(n-.51,wash-.5)*.51+(fine-.5)*.18;
      vec3 normal=facet(vec3(ripple.x,(fine-.5)*.18,ripple.y));
      float white=V(m*1.84+wash);
      float line=smoothstep(.76,.97,s+(wash-.51)*.34);
      float fold=smoothstep(.61,.76,s+.22*warp);
      float broken=smoothstep(.42,.69,n*.38+wash*.38+fine*.18+micro*.06);
      float foam=sat(.87*line+.41*broken+smoothstep(.61,.79,white+(n-.45)*.26)+.24*fold-.27);
      ${river?'foam=.75*broken+smoothstep(.62,.84,white);':''}
      float ledge=abs(s-.823+.041*(n-.5)+.063*(wash-.5));
      float crest=(1.-smoothstep(.004,.053,ledge))*(.38+.51*fine);
      float sheet=suds(vec2(m.x*8.,m.y*3.67)+ripple+vec2(.18,-.21)*t,foam*.74+crest*.45+.29*pInfo.z*line);
      col=material(normal,.58-.33*n+.32*(1.-s),sheet,.37*n+.44*wash+.19*micro);
      col*=.57+.59*white;
      if(clearWater>.5){
        float depth=smoothstep(.1,.77,s);
        vec3 shallow=vec3(.024,.146,.168)*(.46+1.01*wash);
        col=mix(col,shallow,(1.-foam)*.42*depth);
        col+=pearl()*.095*pow(sat(.66+wash-.41*micro),5.)*foam;
      }
      col+=tint*.18*smoothstep(.54,.74,white)*fold;
      float mask=abs(pInfo.y)+.24*(warp-.5)+.1*(n-.5);
      alpha*=smoothstep(.0,.16,s)*smoothstep(.0,.055,1.-s+(wash-.5)*.09)*(1.-smoothstep(.64,1.,mask));
      alpha*=.89+.08*foam;
    `,{defs:wave,geometry})
  draw('wind-borne spindrift',{order:7,count:(river?1100:4100)*density,columns:1,rows:1},`
      float z=fract(a+t*(.81+.69*e));
      float x=(b-.5)*uCrest;
      float s=${river?'.08+.87*c':'.73+.13*c'};
      p=sea(x,s,t);
      p.z+=z*(.13+1.25*d);
      p.xz+=z*z*breeze*.18+polar(c*tau)*z*.21;
      p.y+=bell(z)*(.074+${river?'.16':'.85'}*d)-z*z*${river?'.06':'1.22'};
      velocity=vec3(.21*breeze.x*z,1.-2.*z,1.15*d);
      float w=.004+.012*f*f;
      size=vec2(w,w+.016*e);
      pInfo=vec4(z,d,e,life(z)*(1.-smoothstep(.3,.5,abs(b-.5))));
    `,drop,{defs:wave,geometry})
  if(!river)mist(63,1.16,1.28,`
      float x=(a-.5)*5.8;
      float front=fract(phaseClock-.037*x+1.);
      float overturn=smoothstep(.47,.68,front)*(1.-smoothstep(.68,.93,front));
      p.x+=x;p.z+=1.65+.65*overturn;
      p.y+=.13+.28*overturn;pInfo.w*=.42+.91*overturn;`)
}

export function ripple(ctx){
  const {recipe,mod,density,draw,drop,pool,rings}=ctx
  if(!mod)pool(3.48,.93)
  if(mod&&recipe.sourceKind==='rain'){
    rings(137*density,.36,'origin=vec2(c-.5,d-.5)*7.1;force=.32;')
  }else if(mod&&recipe.sourceKind==='waterfall'){
    rings(17,1.6,'origin=vec2(2.42*(c-.5),.44+.4*b);force=.32;')
  }else {
    rings(mod?3:6,mod?2.62:3.47,mod?'force=.43;':
      'age=fract(t*.61-i);radius=.069+age*3.75;force=.76;')
  }
  if(!mod&&recipe.rippleRebound){
    draw('droplet rebound',{order:7,count:465*density,columns:1,rows:1},`
        float z=fract(t*1.22-.061*b);
        vec2 off=polar(d*tau);
        p.xz=off*z*(.32+.81*b)+breeze*.014*z;
        p.y=.06+bell(z)*(.07+.51*c*c);
        velocity=vec3(off.x*.45,1.-2.*z,off.y*.45);
        size=vec2(.007+.009*e,.016+.018*f);
        pInfo.w=life(z);
      `,drop)
  }
}
