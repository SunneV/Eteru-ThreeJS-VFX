import * as T from 'three'

export function drawGates({gates,part,toon,paint,natural}){
  if(gates){
    part(new T.PlaneGeometry(1,1),1,`
      vec3 center=travel(0.);
      float load=(clock-start)/norm-.009*seq;
      float open=smoothstep(.0,.118,load)*(1.-smoothstep(.192,.416,dt));
      float radius=(1.34+.033*sin(clock*4.+seq))*unit*open;
      vec4 mv=modelViewMatrix*vec4(center,1.);
      mv.xy+=position.xy*2.*radius*length(modelViewMatrix[0].xyz);
      vis=open;
      gl_Position=projectionMatrix*mv;
    `,`
      float a=atan(p.y,p.x+.0001);
      float u=a/tau+.5;
      float s0=clock*1.31+vState.w*7.;
      vec2 m=vec2(cos(a+s0),sin(a+s0));
      float vort=cloud(m*4.+d*4.5+s0*.72);
      float volume=cloud(m*9.1+s0*1.62+vort*1.47+d*14.);
      float edge=d-.69+.042*(vort-.51);
      float field=1.-smoothstep(.54,.727,d);
      float rim=exp(-abs(edge)*93.);
      float flare=exp(-abs(edge)*13.);
      float rail=exp(-abs(d-.56)*145.)+exp(-abs(d-.77)*162.);
      float ticks=step(.84,fract(u*84.+s0*.74))*smoothstep(.57,.61,d)*(1.-smoothstep(.64,.67,d));
      float tooth=abs(fract(u*12.+s0*.13)-.5);
      float diamond=exp(-abs(.26*tooth+abs(d-.766)-.069)*133.);
      float swirl=exp(-abs(volume-.53)*18.)*field*smoothstep(.29,.64,d);
      float glyph=ticks*.34+rail*.45+.69*diamond;
      float heat0=rim+flare*vort*.87+glyph+swirl*.38;
      col=mix(vec3(.011,.003,.001),c0*.27,volume)+heat(.14+heat0)*heat0;
      alpha=sat(.87*field+flare*.55+glyph+.86*rim);
      ${toon?`
        float rays=abs(fract(u*8.+s0*.16)-.5);
        float prism=step(abs(d-.83+.33*rays),.041);
        float edgeInk=step(abs(d-.57),.048);
        alpha=step(d,.612)+prism;
        col=heat(.068+prism*.76+edgeInk*.72+.11*step(.25,fract(6.*d+s0)));
      `:paint?`
        float brush=grain(vec2(u*19.,d*48.+s0))*.59+vort*.41;
        float sweep=step(abs(d-.64),.034+.18*brush);
        alpha=.74*field+.83*sweep;
        col=heat(.18+.19*vort+sweep*(.29+brush*.59));
      `:natural?`
        alpha=sat(.21*field+.71*flare+.42*swirl);
        col=heat(.21+.21*vort+.36*swirl+.47*flare);
      `:''}
    `,{order:1})
  }
}

export function drawTrail({r,gates,film,detail,electric,arrow,point,density,part,toon,paint,natural}){
  // Continuous camera-facing ribbon with trailing strands. Every point samples a
  // past trajectory, preserving the pose even when stepping backwards in time.
  const trailCount=toon?2:natural?2:paint?4:Math.max(3,Math.round(4*density))
  part(new T.PlaneGeometry(1,1,r.lod>=2?28:detail?86:46,1),trailCount,`
    float knot=uv.x;
    float previous=(dt-.184)/.515-knot*${toon?'.43':natural?'.34':paint?'.632':'.52'};
    float z=progress(previous);
    vec3 loc=travel(z),dir=forward(z);
    ${arrow?'loc-=dir*unit*(.42+.96*smoothstep(.15,.83,z))*(1.-smoothstep(.62,.724,dt));':''}
    float rad=order0>0.?(.14+.09*hash(order0+seq)):.0;
    float theta=tau*order0/${trailCount}.+clock*5.+knot*10.+variant;
    float reach=sin(knot*3.141592);
    vec3 offs=vec3(.04*sin(theta*1.23),cos(theta),sin(theta));
    if(variant==17.){
      float branch=mod(order0,2.)*2.-1.;
      float fracture=hash(floor(knot*27.)+floor(clock*19.)+seq)-.5;
      loc.yz+=vec2(branch,.66*cos(theta))*reach*(.32+.22*fracture);
    }else if(variant==26.||variant==14.){
      loc.y-=reach*(.47+.28*sin(theta+seq));
      loc.z+=reach*sin(theta*.51)*.39;
    }else if(variant==12.||variant==20.||variant==29.){
      loc.yz+=unit*reach*offs.yz*(.22+.12*sin(21.*knot+seed));
    }else if(variant==0.||variant==1.){
      loc.y+=reach*(.14+.26*hash(floor(19.*knot)+seq+order0));
    }
    loc+=rad*unit*reach*offs*(.93+.26*chaos*sin(knot*14.-clock*4.));
    loc.xz+=wind*.068*knot*knot;
    loc.y+=knot*knot*.33*chaos*sin(4.5*clock+seq);
    ${electric?'loc+=reach*(hash(floor(knot*33.)+seq+floor(clock*13.))-.5)*vec3(.14,.29,.2);':''}
    vec4 mv=modelViewMatrix*vec4(loc,1.);
    vec2 side=(modelViewMatrix*vec4(dir,.0)).yx*vec2(-1.,1.);
    side/=max(.001,length(side));
    float size=unit*(order0<.5?${point?'.172':'.331'}:.061)*(1.-knot*.93);
    ${arrow?'size*=.66;':''}
    if(variant==17.)size*=1.68;
    if(variant==0.||variant==1.)size*=2.38*(.81+.38*sin(theta));
    if(variant==14.||variant==26.)size*=1.8;
    ${gates?'size*=1.55;':''}
    ${paint?'size*=1.53;':toon?'size*=1.32;':natural?'size*=.76;':''}
    mv.xy+=side*(uv.y*2.-1.)*size*length(modelViewMatrix[0].xyz);
    vis=smoothstep(-.02,.054,previous)*(1.-smoothstep(.95,1.05,previous))
      *(1.-smoothstep(.684,.91,dt))*(1.-smoothstep(.33,1.,knot));
    ${arrow?'vis*=.63;':''}
    vState.w=order0;
    gl_Position=projectionMatrix*mv;
  `,`
    float f=coord.x;
    float q=abs(p.y);
    float flame=exp(-q*6.);
    ${film?`
      float scroll=cloud(vec2(f*6.41-clock*3.7,p.y*2.7+variant));
      float eddy=cloud(vec2(f*12.7-clock*4.1,p.y*6.3+scroll*2.21*chaos));
      float dist=abs(p.y+.48*(scroll-.5)*chaos);
      float tip=exp(-dist*26.);
      float trail=exp(-dist*(3.+1.86*f));
      float incandescence=smoothstep(.21,.76,eddy)*(1.-smoothstep(.11,.96,q));
      float vein=exp(-abs(eddy-.53)*24.)*trail;
      float core=.53*trail+.42*vein+.39*tip+.51*incandescence;
      col=heat(core+.21+tip*.61);
      alpha=(core+.19*trail+tip*.69)*(.88+.21*scroll);
      if(vState.w>.5)alpha*=.61;
      if(variant==17.){
        float prong=exp(-19.*abs(dist-.31));
        col=mix(c1,c2,sat(prong+tip));alpha=(prong*.94+tip+trail*.22)*(.63+.77*scroll);
      }else if(variant==14.||variant==26.){
        col=mix(c0*.22,c1,smoothstep(.12,.87,dist));
        col+=c2*exp(-abs(dist-.58)*19.);
        alpha=(1.-smoothstep(.48,.97,dist))*smoothstep(.12,.56,eddy);
      }else if(variant==0.||variant==1.){
        col=mix(c0*.38,c1*1.32,scroll)+c2*pow(max(0.,eddy),4.);
        alpha*=.4+1.3*smoothstep(.29,.64,eddy);
      }
    `:paint?`
      float plumes=grain(vec2(f*6.6-clock*2.21,p.y*18.+variant));
      float brush=abs(p.y+(grain(vec2(f*6.-clock,p.y*.31))-.5)*.49);
      float dry=step(brush,.53+.4*plumes);
      float hot=smoothstep(.32,.68,plumes)*dry;
      col=heat(.23+.61*hot+.39*flame+.25*coord.y);
      alpha=dry*(.23+.6*plumes)+flame*.16;
    `:toon?`
      float line=step(q,.74);
      col=heat(.21+.41*step(q,.49)+.39*step(q,.16));
      alpha=line;
    `:`
      float s=cloud(vec2(f*7.-clock,p.y*2.4));
      alpha=pow(max(0.,1.-q),1.41)*s*.86;
      col=heat(.46+flame*.31+.21*s);
    `}
  `,{order:3})
}

export function drawCharge({flight,guide,guard,film,detail,density,part,toon,paint,natural}){
  // Soft charge at the source, then a short radial impulse on contact.
  part(new T.PlaneGeometry(1,1),3,`
    vec3 pos=travel(order0<.5?0.:order0<1.5?phase:1.);
    float radius=order0<.5?.71+charge:order0<1.5?.86:1.04+impact*1.95;
    radius*=unit*${natural?'.71':toon?'.64':'1.'};
    vis=order0<.5?charge:order0<1.5?life*.71:step(.699,dt)*pow(1.-impact,2.1);
    ${guide?'if(endData.w>.5&&order0>1.5)vis=0.;':''}
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    mv.xy+=position.xy*2.*radius*length(modelViewMatrix[0].xyz);
    ${guard?'if(order0>1.5)vis*=.54;':''}
    vState.x=order0;
    gl_Position=projectionMatrix*mv;
  `,`
    float halo=pow(max(.0,1.-d),3.);
    float rim=exp(-abs(d-.56)*135.);
    float flare=exp(-abs(p.y)*93.-abs(p.x)*4.);
    float spark=exp(-abs(p.x)*94.-abs(p.y)*7.);
    float pulse=exp(-d*11.);
    float contact=step(1.5,vState.x);
    float castPulse=1.-step(.5,vState.x);
    ${toon?`
      float flash=step(abs(p.x*p.y)*12.+d,.65);
      alpha=.17*halo+flash*.72+step(abs(d-.55),.026)*(contact+castPulse);
      col=heat(.87);
    `:`
      float a=atan(p.y,p.x+.00001);
      float rays=pow(grain(vec2(67.*sin(a),71.*cos(a))),5.)*contact*halo;
      float seal=rim*(.57+.39*sin(a*29.+clock*8.))*castPulse;
      alpha=(pulse*.89+halo*.37+seal*.62+rays+(.51*flare+.19*spark)*(castPulse+contact))*(1.-smoothstep(.86,1.,d));
      col=heat(.47+pulse*.78+.31*flare+.48*seal+.15*halo);
    `}
  `,{order:4,additive:!toon})
  part(new T.PlaneGeometry(1,1),1,`
    vec3 center=travel(1.);
    float rad=unit*(.06+sqrt(impact)*1.61);
    vec4 mv=modelViewMatrix*vec4(center,1.);
    if(actorTarget.w<.5&&(${guide?'false':'formation>2.5&&formation<3.5||formation>.5&&formation<1.5'})){
      center.y=.088;
      center.xz+=position.xy*rad*2.;
      mv=modelViewMatrix*vec4(center,1.);
    }else{
      mv.xy+=position.xy*rad*2.*length(modelViewMatrix[0].xyz);
    }
    vis=smoothstep(.0,.08,impact)*(1.-smoothstep(.28,1.,impact));
    ${guard?'vis*=.25;':''}
    gl_Position=projectionMatrix*mv;
  `,`
    float grain1=${detail?'cloud(p*7.+variant+clock*.7)':'grain(p*6.+clock)'};
    float off=abs(d-.77+(grain1-.5)*${toon?'.012':'.187'});
    float light=exp(-off*29.);
    col=heat(.29+.81*light+.31*grain1);
    alpha=${toon?'step(off,.04)':'(.62*light+smoothstep(.39,.73,grain1)*.34)*(1.-smoothstep(.71,.95,d))'};
  `,{order:4})
  // One draw for launch motes, trailing embers and ballistic impact fragments.
  const particleCount=Math.max(12,Math.round((film?126:paint?64:natural?76:32)*density*Math.min(1,13/flight.length)))
  part(new T.PlaneGeometry(1,1),particleCount,`
    float k=seq*211.+order0;
    float a=hash(k+17.);
    float b=hash(k+7.);
    float c=hash(k+2.);
    float d=hash(k+47.);
    float yaw=tau*a;
    vec3 axis=normalize(vec3(cos(yaw),2.*b-1.,sin(yaw)));
    vec3 source;
    vec3 velocity;
    float size=.028+.044*pow(c,2.);
    if(order0<${(particleCount*.36).toFixed(2)}){
      float f=impact;
      velocity=axis*(.84+2.35*d);
      velocity.y+=.91;
      source=travel(1.)+unit*f*velocity;
      source.y-=unit*f*f*.98;
      source.xz+=.057*f*f*wind;
      vis=step(.699,dt)*(1.-smoothstep(.0,.97,f));
      ${guide?'if(endData.w>.5)vis=0.;':''}
      size*=1.33;
    }else if(order0<${(particleCount*.5).toFixed(2)}){
      float f=sat((.227-dt)*4.);
      source=travel(0.)+unit*axis*f*(.4+1.23*d);
      velocity=-axis;
      vis=charge;
    }else{
      float trailAge=(.061+.43*a);
      float past=(dt-.184)/.515-trailAge;
      float prior=progress(past);
      source=travel(prior);
      velocity=source-travel(prior+.01);
      velocity=normalize(velocity+axis*.02);
      source+=unit*axis*(.09+trailAge*(.42+.7*d));
      source.xz+=.18*wind*trailAge;
      source.y+=trailAge*(1.27*d-.36);
      vis=smoothstep(-.025,.068,past)*(1.-smoothstep(.95,1.07,past))*(1.-smoothstep(.67,.92,dt));
      vis*=1.-trailAge*1.48;
    }
    vec4 mv=modelViewMatrix*vec4(source,1.);
    vec2 heading=(modelViewMatrix*vec4(velocity,0.)).xy;
    heading/=max(.01,length(heading));
    vec2 side=vec2(-heading.y,heading.x);
    float elongate=${toon?'1.':paint?'1.25+d*2.3':'1.+d*d*3.61'};
    mv.xy+=(position.x*side+position.y*heading*elongate)*size*unit*length(modelViewMatrix[0].xyz)*${toon?'1.63':'1.'};
    vState.x=c;
    gl_Position=projectionMatrix*mv;
  `,`
    float core=${toon?'step(abs(p.x)+abs(p.y),.82)':'exp(-4.51*p.x*p.x-3.1*p.y*p.y)'};
    alpha=core*1.19;
    col=heat(.51+.36*vState.x+.5*core);
  `,{order:7,additive:!toon})
}
