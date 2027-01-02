export function bindBillows({density,blast,draw}){
  // Rolling billows. Signed turbulence distorts the extinction volume first,
  // then both its pseudo-normal and the firelight occlusion come from that field.
  return function billows(type,count,move,opacity){
    const puff=type==='detonation', fog=type==='mist', dusting=type==='dust'
    draw(Math.max(4,count*Math.sqrt(density)),puff?6:4,`
      float cycle=fract(i+t*.224);
      float angle=tau*(c+origin);
      float rad=.5,fall=1.;
      vec2 skew=vec2(1.);
      ${move}
      float roll=(c-.5)*2.1*cycle*turbulence;
      float shapeNoise=.9+.26*e;
      offset=position.xy*rad*skew*shapeNoise;
      life=vec4(fall,cycle,173.*c+61.*b,roll);
      patchData=vec4(a,b,pos.y,rad*skew.y*shapeNoise);
    `,`
      if(fade<.003||dot(q,q)>1.)discard;
      float localY=patchData.z+q.y*patchData.w;
      vec2 uv=rot(h)*q;
      float phase=(.46+.33*patchData.x)*t;
      vec3 p=vec3(uv*2.74,s+phase*.57);
      p.y-=phase*.6;
      float wobble=.84+.64*turbulence;
      vec3 roll=vec3(n(p*.88),n(p*.94+15.2),n(p*.69+7.13))-.48;
      p+=roll*wobble;
      float f=field(p*1.52);
      float l=length(uv+roll.xy*.37);
      float edge=.65-l+.81*(f-.5)+.19*roll.z;
      float a=smoothstep(-.19,.47,edge)*(1.-smoothstep(.76,1.,length(q)));
      float volume=a*(.6+.77*f);
      float scatter=.0;
      if(detail<2.){
        // Two additional samples along the light vector estimate local optical
        // depth. Gradients below give the near side its smaller self-shadow.
        vec3 incident=vec3(-.25,.37,.11);
        vec3 sampleAt=p*1.52;
        float extinction=.64*n(sampleAt+incident)+.36*n(sampleAt+incident*2.7);
        float shell=1.-smoothstep(.036,.4,abs(edge));
        float wisp=n(sampleAt*3.92+roll*2.19);
        scatter=sat(.49+1.66*(f-extinction)+.53*(wisp-.5));
        volume*=.93+.26*shell*wisp+.1*scatter;
      }
      vec3 normal=normalize(vec3(q+roll.xy*.72,sqrt(max(.0,1.-dot(q,q)))));
      vec2 grad=clamp(vec2(dFdx(f),dFdy(f))*min(49.,.32/max(.001,fwidth(q.x))),-.75,.75);
      float light=sat(.49+dot(normal,vec3(-.44,.63,-.16))+dot(grad,vec2(.26,-.36))-.21*a);
      float rim=1.-abs(normal.z);
      float direct=.22+.53*light+.28*rim+.26*f;
      if(detail<2.)direct*=.68+.54*scatter+.12*rim;
      volume=1.-exp(-1.39*volume);

      alpha=volume*fade*${opacity.toFixed(3)}*(1.+.093*min(detail,3.));
      alpha*=smoothstep(-.03,.095,localY);
      ${puff?`
        float core=.81-1.53*age+1.26*(f-.51)-.76*l+.38*roll.y;
        float fire=smoothstep(-.026,.22,core);
        vec3 soot=mix(tint*.16,vec3(.029,.024,.021),ember);
        vec3 cloud=soot*direct+vec3(.083,.065,.044)*light*(.28+rim+age);
        float heat=.34+.84*core+.21*light+.46*(f-.5);
        col=mix(cloud,temp(heat)*(.69+.44*direct),fire);
        col+=tint*(.31+.69*scatter)*exp(-abs(core-.04)*11.)*1.53;
        col+=tint*.12*pow(max(0.,1.-age),3.)*rim;
      `:fog?`
        col=(tint*.67+bright*.15)*(.52+.61*direct);
        alpha*=.63+.58*f;
      `:dusting?`
        col=mix(shade,tint,.22+.38*light)*(.54+.55*direct);
        col+=bright*.081*pow(light,3.);
      `:`
        vec3 ash=mix(shade*.79+tint*.36,vec3(.025,.02,.018),ember);
        vec3 silver=mix(bright,vec3(.52,.56,.64),ember);
        col=ash*(.21+.54*direct)+silver*.23*(.08+light*light+rim*.64)*(.59+.51*f);
        col+=silver*.14*scatter*rim*(.7+light);
        float embers=ember*exp(-max(0.,localY)*.89);
        col+=tint*embers*(.19+light*.23+rim*.17)*pulse(t);
        ${blast?'col+=tint*exp(-3.48*evt)*direct;':''}
      `}
    `)
  }
}

export function smokeMotion({recipe,mod,sourceKind,smoke,mist,blast,jet,narrow,billows=undefined}){
  if(smoke||mist){
    let motion=`
      rad=(.51+cycle*1.12)*(.86+.5*d);
      pos.y=.089+5.1*cycle;
      pos.xz=polar(angle)*(.095+.45*cycle)*e;
      pos.xz+=polar(2.4*t-7.6*cycle)*.23*turbulence*cycle;
      pos.xz+=air*cycle*cycle*.56;
      fall=smoothstep(.0,.048,cycle)*(1.-smoothstep(.51,1.,cycle));
    `
    if(narrow)motion=`
      rad=(.09+.54*cycle)*(.69+.5*d);
      pos.y=.25+cycle*4.29;
      pos.xz=polar(angle)*.1*f+air*cycle*cycle*.34;
      pos.xz+=polar(2.6*t-10.4*cycle)*.25*cycle*turbulence;
      fall=smoothstep(.0,.065,cycle)*(1.-smoothstep(.46,1.,cycle));
    `
    if(mod&&sourceKind==='flame')motion+=`
      pos.y=.91+pos.y*.91;
      pos.xz*=1.34;
      rad*=1.14;
      fall*=smoothstep(.07,.31,cycle);
    `
    if(mod&&sourceKind==='projectile')motion+=`
      pos*=.72; rad*=.58;fall*=.8;
    `
    if(recipe.highSmoke)motion=`
      rad=1.84+c;
      pos=vec3((d-.5)*10.,3.41+e*1.12,(f-.5)*4.);
      pos.xz+=air*(cycle-.5)*.8;
      skew=vec2(1.37,.78);
      fall=sin(cycle*3.14159);
    `
    if(mist&&!recipe.risingMist)motion=`
      cycle=fract(a+t*(.112+.034*e));
      pos=vec3((d-.5)*9.,.23+.46*e+.37*cycle,(f-.5)*6.8);
      pos.xz+=air*(cycle-.5)*1.44;
      rad=1.05+1.6*cycle;
      skew=vec2(1.68,.46);
      fall=smoothstep(.0,.19,cycle)*(1.-smoothstep(.69,1.,cycle));
    `
    if(recipe.horizontalSmoke||jet)motion=`
      rad=(.14+1.11*cycle)*(.84+.52*d);
      pos=vec3(-2.56+cycle*5.2,1.68+cycle*.6,0.);
      pos.yz+=polar(angle)*cycle*.76*e;
      pos.xz+=air*cycle*cycle*.41;
      fall=smoothstep(.0,.09,cycle)*(1.-smoothstep(.43,1.,cycle));
    `
    if(mod&&sourceKind==='dust')motion=`
      rad=.31+cycle*.66;
      pos.xz=polar(angle)*cycle*1.64+air*cycle*.27;
      pos.y=.1+.72*cycle;
      fall=sin(cycle*3.14159);
    `
    if(blast)motion=`
      cycle=evt/period;
      float expansion=1.-exp(-cycle*7.);
      rad=.43+expansion*(.71+.91*e);
      pos.xz=polar(angle)*(.41+.91*e)*expansion+air*cycle*cycle*.59;
      pos.y=.23+expansion*(.49+1.33*f)+cycle*2.36;
      fall=smoothstep(.0,.16,cycle)*(1.-smoothstep(.4,.99,cycle));
    `
    billows(mist?'mist':'smoke',mod?13:mist?19:narrow?32:22,motion,mod?.48:mist?.34:narrow?.68:.84)
  }
}

export function dustMotion({recipe,dust,burst,blast,storm,low,billows=undefined}){
  if(dust||burst){
    billows('dust',storm?24:low?26:19,storm?`
      pos=vec3((d-.5)*11.,.11+e*e*4.,(f-.5)*5.);
      pos.x+=4.*(cycle-.5);
      pos.xz+=air*(cycle-.5)*2.;
      rad=1.19+1.54*cycle;
      skew=vec2(1.36,.71);
      fall=sin(cycle*3.14159);
    `:`
      cycle=${blast?'evt/period':'fract(t*.57)'};
      cycle=max(.0,cycle-.08*b);
      float expansion=1.-exp(-cycle*5.);
      float range=${blast?'3.47':low?'1.63':'2.52'};
      rad=(.23+expansion*.92)*(.67+.65*f);
      pos.xz=polar(angle)*range*(.4+.73*d)*expansion;
      pos.xz+=air*cycle*cycle*.28;
      pos.y=.09+cycle*(.31+.8*e);
      ${low&&!blast?`
        float eddy=sin(3.*angle+2.3*expansion);
        rad*=.58+.24*e;
        pos.y+=.32*expansion*(.6+eddy);
        pos.xz+=polar(angle)*expansion*(.63*eddy+.21*e);
        pos.x+=cycle*.67;
      `:''}
      ${recipe.fallingDust?'pos.y=4.83-4.52*cycle;':''}
      skew=vec2(1.24,.66);
      fall=smoothstep(.0,.053,cycle)*(1.-smoothstep(.24,.91,cycle));
    `,blast?.47:low?.61:.79)
  }
}
