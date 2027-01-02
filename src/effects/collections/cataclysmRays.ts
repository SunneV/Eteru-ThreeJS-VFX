function seedRain({random,peak,height},start,finish,param,hints){
  // Start, velocity, delay and spread consume eight draws in that order.
  for(let j=0;j<start.length;j+=4){
    start[j]=random();start[j+1]=random();start[j+2]=random()
    finish[j]=random();finish[j+1]=random();finish[j+2]=random()
    start[j+3]=random()*.98+.018
    finish[j+3]=random()**3
    param[j]=param[j+1]=param[j+2]=1
    hints[j]=peak;hints[j+1]=height
  }
}

export function createRays(batch,{quality,lod,cut,density,rain}){
  // Cylindrical particle streaks, faceted monoliths, swords and curved
  // discharges share camera-facing sections along quadratic flight paths.
  const beams=batch('Tory energii',7,172,`
    vec3 a=aStart.xyz,b=aFinish.xyz;
    vec3 c=.5*(a+b)+aHint.xyz;
    float f=uv.x,k=aParam.x;
    vec3 pos=mix(mix(a,c,f),mix(c,b,f),f);
    vec3 v=mat3(modelViewMatrix)*mix(c-a,b-c,f);
    vec2 side=normalize(vec2(-v.y,v.x)+vec2(.0001));
    float size=aStart.w;
    float pulse=max(0.,sin(f*3.14159265));
    float N=t*3.82+aParam.w;
    float amp=fluxX*size*pulse;
    float n=sin(f*13.+N)+.6*sin(f*24.-N*1.63)+.25*sin(f*41.+2.4*N);
    float curve=amp*n*(k<.5?.24:k>2.5?.54:0.);
    if(k>2.5&&k<3.5)curve+=amp*1.32*sin(f*9.+N);
    if(k>3.5)curve=0.;
    mv=modelViewMatrix*vec4(pos,1.);
    mv.xy+=unit*side*(size*position.y+curve);
    uvX.x=f;
    localX=vec3(length(b-a),size,aHint.w);
  `,`
    float f=q.x,d=abs(q.y),phi=styleX.w;
    float weight=styleX.y;
    float cap=smoothstep(.0,.06,f)*(1.-smoothstep(.93,1.,f));
    if(s<.5){
      float g=fb(vec2(f*5.-3.2*t,d*3.7)+phi);
      float y=q.y+.33*(g-.5)*fluxX;
      float w=fb(vec2(9.*f-t*6.,q.y*11.)+g*1.7);
      float plume=halo(y,4.2)*pow(g+.36,3.);
      float stripe=halo(y,22.);
      float tendril=halo(y-.31*sin(f*16.-t*4.+g*2.7),39.);
      float cloud=.29*halo(d,2.13)*w*w;
      if(modeX>1.5&&modeX<2.5){
        tendril*=.18;
        stripe*=.61;
        plume=halo(y,2.46)*pow(w+.31,3.);
      }
      float core=stripe+.69*tendril+cloud;
      #if CALDERA_DETAIL
        if(modeX>1.5){
          float fiber=n2(vec2(f*23.-t*5.,q.y*17.+phi)+w);
          float edge=y+.53*(g-.48)-.22*sin(f*15.+phi-t*3.2);
          float twist=ink(edge,.016)*(.38+.78*fiber);
          float filigree=halo(edge+.085*(fiber-.5),31.);
          plume*=.72+.57*fiber;
          core+=.33*twist+.34*filigree;
        }
      #endif
      if(modeX<1.5){
        float panel=.18+.085*sin(f*12.-t*9.+phi)+.045*sin(f*37.+t*9.);
        cloud=ink(y+.25*sin(12.*f+t*4.),.023);
        core=ink(y,panel)+.6*cloud;plume=ink(y,panel+.11);
      }
      alpha=cap*(core+.72*plume+.08*cloud);
      col=midX*(.69+plume)+lightX*core*2.33;
    }else if(s<2.5){
      bool blade=s>1.5;
      float boundary=blade?mix(.09,.194,smoothstep(.74,.77,f)):.94;
      boundary*=smoothstep(.0,blade?.118:.57,f);
      if(blade){
        boundary+=.71*max(0.,1.-abs(f-.795)*27.);
        boundary-=.126*smoothstep(.814,.86,f);
        boundary+=.097*max(0.,1.-abs(f-.966)*29.);
      }else{
        boundary*=1.-.33*f;
        boundary*=1.-smoothstep(.94,1.,f);
      }
      if(modeX<.5)boundary*=1.+.16*step(.6,f);
      float grad=fb(vec2(f*5.7,q.y*2.7)+phi);
      float ridge=blade?.0:.26*sin(phi)*boundary;
      float outline=ink(d-boundary,.018);
      float bevel=1.-smoothstep(-.012,.012+min(.18,fwidth(q.y)),q.y-ridge);
      float sharp=halo(q.y-ridge,22.);
      float split=halo(grad-.47,39.);
      float light=bevel*.34+.21*sharp+.37*split;
      col=mix(darkX*.92,midX*1.14,light)+lightX*(.83*outline+.38*sharp+.67*pow(grad,7.));
      if(blade)col+=midX*.35+lightX*.26*bevel;
      #if CALDERA_DETAIL
        if(modeX>1.5){
          float grain=n2(vec2(f*(blade?18.:38.),q.y*(blade?47.:21.))+phi);
          float spark=halo(grad-.62+grain*.14,35.);
          col*=.81+.34*grain;
          col+=lightX*(blade?sharp*.5:.19*spark);
        }
      #endif
      if(modeX<.5)col=mix(midX*.29,lightX,step(d,boundary*.46));
      float aa=clamp(.56*fwidth(d-boundary),.014,.18);
      alpha=1.-smoothstep(boundary-aa,boundary+aa,d);
    }else if(s<3.5){
      float filament=halo(q.y,8.82);
      #if CALDERA_DETAIL
        float fork=.28*sin(23.*f+phi+t*2.)*sin(f*3.14159);
        filament+=.38*ink(q.y+fork,.023)*n2(vec2(f*22.-t*3.,phi));
      #endif
      col=midX*1.1+lightX*filament*3.86;
      alpha=(filament*1.7+.23*halo(d,3.8))*cap;
    }else{
      float w=pow(max(0.,sin(3.141593*f)),.58);
      float g=fb(vec2(f*3.-t*2.,q.y*6.)+phi);
      float edge=modeX<1.5?.036:.27;
      float v=.29+.43*g;
      float crest=halo(q.y-v*w,21.);
      col=midX*(.68+g)+lightX*(.66*crest+1.65*halo(d,6.));
      alpha=cap*(1.-smoothstep(w*v-edge,w*v+edge,d))*(.36+g);
    }
    if(modeX<.5&&(s<.5||s>2.5)){
      float shape=sin(f*3.141593)*.52+step(.71,f)*.24;
      float radius=abs(q.y-.16*sign(sin(21.*f+phi)));
      vec3 cel=mix(lightX,midX,step(shape*.47,radius));
      col=mix(cel,vec3(.014,.007,.023),step(shape,radius));
      alpha=1.-smoothstep(shape+.103,shape+.12,radius);
    }
    alpha*=1.-smoothstep(.81,1.,d);
  `,{parts:(quality===2?[74,54,34,21]:[48,38,27,17])[lod],blend:!cut})
  // Small point trails resolve the relative scale of the main strikes.
  const count=Math.max(78,Math.floor(density*(cut?180:quality===2?1670:quality===1?830:440)))
  batch('Shard rain',11,count,`
    float age=phaseX,peak=aHint.x;
    float delay=aStart.w*.092;
    float a=aStart.x*6.2831853;
    float speed=aStart.y;
    float vertical=aStart.z;
    float fall=max(.0,age-peak-delay);
    float flight=sat(fall/(.213+.19*speed));
    float gather=1.-smoothstep(.0,peak+.04,age+delay*.35);
    float arc=a+gather*(1.9+3.1*speed)+flight*.46;
    float spread=(1.-exp(-4.3*flight))*(.69+4.21*speed);
    float radius=gather*(1.23+4.2*speed)+spread;
    radius+=aFinish.w*(1.-flight)*(.83+1.1*(1.-gather));
    float h=aHint.y*(1.-flight)*(1.-gather)+gather*(.23+vertical*5.8)+flight*(1.-flight)*(1.+16.*vertical*vertical);
    h+=(1.-flight)*(1.-gather)*(vertical-.18)*aFinish.w*3.;
    if(affinityX==3.)h+=.88*sin(arc*2.1)*flight;
    if(affinityX==8.)arc+=.84*sin(4.*age)*flight;
    if(affinityX==10.)h+=2.2*flight;
    vec3 p=vec3(cos(arc)*radius,max(.045,h),sin(arc)*radius*.68);
    vec3 d=vec3(cos(arc),(.5-flight)*vertical*3.4,sin(arc));
    if(flight<.0001)d=vec3(-sin(arc)*radius-cos(arc),.41-vertical,cos(arc)*radius-sin(arc));
    p.xz+=windX*.055*(gather+flight);
    mv=modelViewMatrix*vec4(p,1.);
    vec2 x=normalize((mat3(modelViewMatrix)*d).xy+.0001);
    float scale=.0035+.009*aFinish.y*aFinish.y;
    float trail=(.48+gather*1.7+(1.-flight)*4.2);
    if(modeX<.5){scale*=4.68;trail*=.87;}
    if(modeX>.5&&modeX<1.5)trail*=2.6;
    if(modeX>1.5&&modeX<2.5)trail*=.55;
    mv.xy+=scale*unit*(x*position.x*trail+vec2(-x.y,x.x)*position.y);
    styleX.z=(1.-smoothstep(.22,1.,flight))*(.38+.66*aFinish.z)*(.72+.28*sin(t*9.1+a*59.));
    localX=vec3(aFinish.xyz);
  `,`
    float r=dot(q,q);
    float core=modeX<.5?step(abs(q.x)+abs(q.y),.8):exp(-4.*r);
    col=mix(midX,lightX,localX.y)*(.74+1.65*core);
    alpha=core;
  `,{noise:false,initialize:seedRain.bind(null,rain)})
  return {beams}
}
