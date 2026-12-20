import {particleConditions as variant} from '../particleVariants.js'

// The emitter plane is upstream from the trajectory, with collision
// position shared by ripples, ricochet and the first-generation splash.
export function weather(ctx,snow){
  const {recipe,mod,density,stream,hot,draw,drop,mist,pool,rings}=ctx
  const hail=!!recipe.hailFall||!!recipe.pelletRain, drip=!!recipe.dripFall
  const n=drip?1:snow?(recipe.lightSnow?4200:8400):hail?1400:recipe.drizzleRain?7400:14200
  const factor=density*(mod?.41:1)
  if(!mod&&!snow&&(!hot||drip))pool(drip?2.54:4.7,drip?.79:.58,true)
  const flow=`
      vec2 gust=breeze*.57;
      if(${variant.gustyWeather})gust+=vec2(3.2,.25);
      float speed=${snow?'.112+.132*d':hail?'.81+.43*b':drip?'1.':'1.12+.92*b'};
      float age=fract(a+t*speed);
      vec2 ground=(vec2(b,c)-.5)*vec2(22.,20.);
    `
  if(snow){
    draw('drifting flakes',{order:10,count:n*factor,columns:1,rows:1},flow+`
        p.xz=ground+gust*(age-.5)*3.1;
        p.xz+=polar(b*tau+t*(1.7+d))*(.13+.44*e)*detail;
        p.x+=.22*sin(3.7*age+b*14.+t*.73)*detail;
        p.y=.018+10.*(1.-age);
        if(${variant.groundSnow})p.y*=.18;
        velocity=vec3(gust.x*.62+cos(t*3.+c*tau),-1.6-d*1.7,gust.y*.51);
        float nearBlur=smoothstep(-4.8,-1.6,(modelViewMatrix*vec4(p,1.)).z);
        float width=.007+.022*pow(e,2.6);
        size=vec2(width,width*(1.05+.095*length(gust)))*(1.+nearBlur*4.);
        size.x*=.57+.43*abs(sin(t*(4.+f*4.)+b*tau));
        pInfo=vec4(nearBlur,e,c,life(age)*(.47+.51*e)*(1.-.59*nearBlur));
      `,`
        float r=length(q);
        float b=pInfo.x;
        float sparkle=.72+.27*sin(pInfo.y*77.+t*3.);
        col=mix(tint*.62,light,.46+pInfo.z*.44)*sparkle;
        if(${variant.darkSnow}) col*=.24;
        alpha*=(1.-smoothstep(.21*(1.-b),1.,r));
      `)
    if(!mod&&recipe.blizzardMist)mist(95,5.3,1.4,'pInfo.w*=.66;')
    return
  }
  // Rewind the seed for the impacted subset so the rain and the rebound
  // use exactly the same per-instance ground positions and time offsets.
  const impactSeed=stream.key
  if(!mod&&!drip&&!hot)draw('landing impacts',{order:3,count:760*factor,columns:1,rows:1},flow+`
      float age2=age/.43;
      if(age2>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      p.xz=ground*.59+q*(.026+.30*age2);
      p.y=.057;
      pInfo=vec4(age2,b,f,.71*life(age2));
    `,`
      float d=length(q)-.7;
      float rim=exp(-132.*d*d)+.53*exp(-136.*(d+.23)*(d+.23));
      col=mix(tint*.23,light,.71);
      alpha*=rim*(.45+.49*q.y);
    `)
  stream.key=impactSeed
  draw('wind-driven rain',{order:9,count:drip?1:n*factor,columns:1,rows:1},flow+`
      float z=age;
      if(j<floor(2200.*coverage*mix(1.,.41,extra)+.5))ground*=.59;
      p.xz=ground+gust*(age-1.)/speed;
      p.y=11.*(1.-age)+.012;
      if(extra>.5&&${variant.compactSpray}){p.xz*=.17;p.y*=.54;}
      velocity=vec3(gust.x,-11.*speed,gust.y);
      float strength=.48+.51*f;
      float w=.0044+.0048*e;
      float l=.062+.17*f;
      ${recipe.drizzleRain?'l*=.48;strength*=.62;':''}
      ${recipe.needleRain?'l*=2.6;w*=2.4;':''}
      ${hail?`
        z=min(1.,age/.73);p.y=10.*(1.-z)+.025;
        if(age>.73){
          float rebound=(age-.73)/.27;
          p.y+=bell(rebound)*(.14+.69*c);
          p.xz+=polar(a*tau)*rebound*.37;
        }
        w=(${variant.broadDroplets}?.043:.019)*(.61+f);l=w*(1.+step(.73,age)*.19);
        if(${variant.longDroplets})l*=5.;
      `:''}
      ${drip?`
        age=fract(t);
        p.xz=gust*.054*(age-1.);p.y=5.1*(1.-age*age)+.04;
        w=.054;l=.064+.1*age;
      `:''}
      size=vec2(w,l);
      pInfo=vec4(age,b,c,strength*smoothstep(.0,.08,age));
    `,hail||drip?drop:`
      float d=abs(q.x+.08*(1.-q.y*q.y));
      float w=sat(1.2-d*1.7);
      float trail=(1.-q.y*q.y)*(.63+.36*q.y);
      col=mix(tint*.54,light,.42+.45*pInfo.y);
      col=mix(col,tint*1.7+light*pInfo.z,hot);
      alpha*=w*trail*.81;
    `)
  if(!mod&&!hot){
    stream.key=impactSeed
    if(drip)rings(1,2.9,'age=fract(t);radius=.12+age*2.65;')
    draw('rebounding spray',{order:7,count:drip?156:2200*factor,columns:1,rows:1},flow+`
        float z=age/.24;
        ${drip?'z=fract(t-.12*a)/.43;ground=vec2(0.);':''}
        vec2 bounce=polar(b*32.)*(.06+c*.18);
        p.xz=ground*.59+bounce*z;
        p.y=.032+bell(z)*(.028+.19*e);
        velocity=vec3(bounce.x,.34*(.5-z),bounce.y);
        size=vec2(.006+.004*d,.014+.021*f)*${drip?'1.8':'1.'};
        pInfo.w=life(z)*.86;
      `,drop)
  }
  if(!mod&&recipe.lensRain){
    draw('lens refraction',{order:12,count:73,columns:1,rows:1},`
        float z=fract(a+t*(.086+.12*b));
        vec4 lens=vec4((vec2(b,1.-z)-.5)*vec2(2.55,1.66)+.014*polar(t*1.6+c),-2.,1.);
        p=(inverse(modelViewMatrix)*lens).xyz;
        size=vec2(.027,.041)*(.34+c);
        pInfo.w=life(z);
      `,`
        float r=length(q);
        col=light*(.28+1.3*exp(-20.*dot(q-vec2(-.12,-.52),q-vec2(-.12,-.52))));
        alpha*=.63*exp(-60.*(r-.69)*(r-.69))+.08*edge(r,.65);
      `)
  }
}
