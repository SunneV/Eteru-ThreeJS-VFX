export function geology(ctx){
  const {move,ice,cel,extra,density,batch,cloud}=ctx
  const metal=move===9
  const count=[12,19,17,28,21,32][[4,6,7,8,9,23].indexOf(move)]+extra*3
  const layout=`
      vec3 block(float i,float j,vec3 p,float seed){
        float z=phase;
        float spin=hand*tau*z;
        float angle=i*tau;
        float yaw=angle,tilt=.12*sin(j*137.);
        vec3 base=vec3(0.);
        float rim=sin(j*3.1+12.);
        float scale=.88+.16*cos(j*61.3+1.);
        ${move===4?`
          float unfold=smoothstep(.03,.44,z-i*.21);
          angle=hand*(i-.5)*3.19;
          float radius=.51+1.63*unfold;
          base=vec3(radius*sin(angle),-.08,-cos(angle)*radius+.51);
          tilt=sin(angle)*-.53;
          yaw=angle;
          p*=vec3(.39,3.8*unfold*scale*scale,.46);
          p.y-=3.9*smoothstep(.71,.99,z-i*.03);
        `:move===6?`
          float x=(i-.5)*5.82;
          float h=z-i*.37;
          float raise=1.-pow(1.-smoothstep(.0,.24,h),2.7);
          tilt=hand*(-.21+.19*rim);
          yaw=.21*rim;
          base=vec3(x,-.09,.57*sin(6.6*x)+.33*rim);
          p*=vec3(.46,3.73*(.59+.54*bell(i))*scale,.58);
          p.y-=4.76*(1.-raise+smoothstep(.65,.94,z-i*.06));
          p.y+=.13*rim*sin(32.*h)*exp(-6.*abs(h-.21));
        `:move===7?`
          float orbit=angle+spin*(.78+.22*rim);
          float d=1.94+.49*cos(angle*3.+spin);
          base=vec3(d*cos(orbit),1.81+1.19*sin(orbit)+.52*cos(3.*angle+spin),.79*d*sin(orbit));
          yaw=orbit*1.82;tilt=angle-spin*.38;
          p.y-=.5;
          p*=vec3(.39,.89,.41)*(.4+seed)*scale;
        `:move===8?`
          float lane=mod(j,7.)/6.;
          float row=floor(j/7.)/3.;
          float h=z-row*.34-.09*abs(lane-.5);
          float rush=bell(sat((h-.02)*1.69));
          float d=(lane-.5)*5.44;
          base=vec3(d,-.18,(row-.5)*3.86+1.36*(h-.25));
          tilt=(lane-.5)*.54+.26*sin(h*tau);
          yaw=.22*rim;
          p*=vec3(.63,3.72*scale*(.48+.65*bell(lane)),.72);
          p.z+=p.y*.41;
          p.y-=4.32*(1.-rush);
        `:move===9?`
          float orbit=angle+spin;
          float d=2.06+.24*sin(spin*2.+angle*3.);
          base=vec3(d*cos(orbit),2.16+1.27*sin(orbit),.94*cos(orbit*2.+spin));
          yaw=orbit;tilt=orbit-1.57;
          p.y-=.37;
          p*=vec3(.15,1.77,.093)*scale;
        `:`
          float orbit=angle+spin*.68;
          float d=1.91+.26*cos(spin+angle*3.);
          base=vec3(d*cos(orbit),2.27+d*.94*sin(orbit),.95*sin(2.*orbit+angle));
          yaw=orbit;tilt=orbit-1.57;
          p.y-=.3;
          p*=vec3(.144,.92,.17)*scale;
        `}
        p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
        p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;
        return bent(base+p);
      }
    `
  batch('stone fragments',{order:4,instances:count,columns:cel?5:8,rows:5},`
      float side=mod(floor(u*${cel?'5.':'8.'}+.5),${cel?'5.':'8.'});
      float cap=smoothstep(.7,1.,v);
      float rad=(1.-pow(v,${ice||metal?'3.':'12.'}))*(.82+.37*N(vec2(side+j*4.,v*4.)));
      float y=v;
      ${!ice&&!metal?'y=mix(v,.92+.079*cos(c*17.),step(.78,v));':''}
      ${ice?'rad*=1.-v*.44;':'rad*=.91+.26*bell(v);'}
      ${metal?'rad=step(v,.91);':''}
      float a0=tau*u+.41*b;
      vec2 xz=polar(a0)*rad;
      y+=.081*(N(vec2(j,side+v*1.3))-.5)*bell(v);
      p=block(i,j,vec3(xz.x,y,xz.y),c);
      flowCoord=vec2(u*5.+j,v*6.);
      info=vec4(u,v,c,1.);
    `,`
      vec2 m=flowCoord;
      float stone=V(m+world.xy*1.14);
      float coarse=V(m*2.7+stone*2.);
      float fine=N(m*12.61);
      float grain=.53*stone+.31*coarse+.16*fine;
      vec3 n=facet(vec3(stone-.5,fine-.5,coarse-.5)*.32);
      vec3 eye=normalize(cameraPosition-world);
      float sun=sat(dot(n,normalize(vec3(-.57,.82,.39))));
      float edgeLight=pow(1.-sat(abs(dot(n,eye))),2.);
      float spec=pow(sat(dot(normalize(vec3(-.44,.68,.59)),reflect(-eye,n))),29.);
      ${ice||metal?`
        col=palette(.14+.42*grain)*(.23+.82*sun);
        col+=hot*(spec*2.43+edgeLight*.88);
        col+=mid*pow(info.y,3.)*1.67;
        alpha*=.89;
      `:`
        float strata=sin(m.y*6.38+.34*m.x+stone*3.74);
        float fissure=1.-smoothstep(.035,.112,abs(strata));
        float warmth=smoothstep(.2,.8,sin(phase*tau-info.y*2.7)*.5+.5);
        col=mix(deep*.44,mid*.83,grain)*(.35+sun*.86);
        col+=hot*edgeLight*.17;
        col+=mid*.41*spec;
        col=mix(col,deep*.13,fissure*.72);
        col+=mix(mid,hot,warmth)*fissure*pow(coarse,4.)*2.7;
      `}
      if(style>1.5)col=palette(.13+.51*sun+.21*edgeLight);
    `,layout)
  batch('rumowisko',{order:7,instances:Math.round((ice?560:260)*density),columns:5,rows:3},`
      float age=fract(a+t*(.29+.51*b));
      float k=floor(c*${count.toFixed(1)});
      vec3 center=block((k+.5)/${count.toFixed(1)},k,vec3(.17,.61,.11),b);
      float s=(.013+.089*pow(b,3.))*lifeOf(age);
      vec2 rim=polar(u*tau+age*7.)*(s*bell(v));
      p=center+vec3(rim.x,s*q.y,rim.y);
      p.xz+=polar(d*tau)*(.39+age*.91)+drift*age*.08;
      p.y+=bell(age)*(.71+.84*c)-age*age*2.67;
      info.w=lifeOf(age);
    `,`
      vec3 n=facet(vec3(.03));
      float light=sat(.44+.51*dot(n,normalize(vec3(-.47,.73,.58))));
      col=palette(light*${ice?'.89':'.56'});
    `,layout)
  if(!ice&&!metal)batch('rock dust',{order:8,instances:103*density,columns:1,rows:1},`
      float age=fract(a+t*(.44+.36*f));
      float k=floor(c*${count.toFixed(1)});
      p=block((k+.5)/${count.toFixed(1)},k,vec3(.11,.12,.17),b);
      p.y=max(.071,p.y)+age*(.34+.63*e);
      p.xz+=polar(b*tau)*(.21+.83*age)+drift*age*.16;
      flowCoord=vec2(e,b);
      velocity.xy=polar(t*.43+tau*b);
      size=vec2(.62+.44*age);
      info.w=.37*lifeOf(age);
    `,cloud,layout)
}

export function breaker(ctx){
  const {detail,density,batch,waterShade,cloud,bead}=ctx
  const surge=`
      vec3 wave(float x,float s) {
        float rise=smoothstep(0.,.44,phase);
        float peak=rise*(1.-smoothstep(.57,.96,phase));
        float bend=.64+.35*sin(phase*tau*.91+.16*x);
        float lift=smoothstep(.1,.82,s);
        float shape=.95+.077*cos(2.42*x-.51*t)+.042*sin(5.18*x+t*1.07);
        float ridge=smoothstep(.65,1.,s);
        float chop=N(vec2(x*4.23,s*13.-1.4*t))-.5;
        float curl=sin(clamp((s-.58)*7.5,0.,3.15));
        float z=2.41-5.31*s+ridge*2.79+2.42*phase+chop*.16*ridge;
        float bank=1.-smoothstep(.48,1.02,abs(x)/3.48);
        float y=.049+3.99*shape*peak*bank*lift*(.49+.54*curl);
        y*=1.-smoothstep(.41,.89,phase)*smoothstep(.78,1.,s);
        y+=.19*lift*chop*energy+.049*sin(24.*s-t*2.7)*lift;
        z+=lift*(.23*sin(x*1.17+t)+.073*cos(x*5.25-t)+.1*bend);
        return bent(vec3(x,y,z));
      }
    `
  batch('breaking wave',{order:4,instances:1,columns:Math.round(132*detail),rows:Math.round(96*detail)},`
      p=wave(q.x*3.48,v);
      flowCoord=vec2(p.x*1.91,v*13.-t*3.98);
      info=vec4(v,q.x,u,1.);
    `,`
      float s=info.x;
      float warp=V(flowCoord*.53+1.);
      vec2 m=flowCoord+vec2(warp-.5,.11)*.69;
      float macro=V(m*2.44);
      float grain=V(m*4.6+warp*2.);
      float fine=N(m*29.3);
      float foam=sat(.84*smoothstep(.73,.97,s+(grain-.5)*.24)+.56*smoothstep(.42,.69,.45*grain+.31*macro+.24*fine)+smoothstep(.57,.78,warp+.14*(grain-.31))-.22);
      ${waterShade}
      float mask=abs(info.y)+.24*(warp-.5)+.1*(macro-.5);
      alpha*=smoothstep(.0,.16,s)*smoothstep(.0,.13,1.-s+(grain-.5)*.24)*(1.-smoothstep(.69,1.,mask));
      if(style>=2.)col=palette(foam>.54?.96:macro>.51?.63:.32);
    `,surge)
  batch('kipiel',{order:7,instances:Math.round(5600*density),columns:1,rows:1},`
      float z=fract(a+t*(.89+.73*e));
      float x=(b-.5)*5.89;
      p=wave(x,.73+.14*c);
      p.z+=z*(.13+1.1*d);
      p.xz+=z*z*drift*.18+polar(c*tau)*z*.21;
      p.y+=bell(z)*(.074+.91*d)-z*z*1.37;
      velocity=vec3(.28*drift.x*z,1.-2.*z,1.15*d);
      float w=.004+.012*f*f;
      size=vec2(w,w+.016*e);
      info=vec4(z,d,e,lifeOf(z)*(1.-smoothstep(.3,.5,abs(b-.5))));
    `,bead,surge)
  batch('wave mist',{order:8,instances:63*density,columns:1,rows:1},`
      float age=fract(a+t*.71);
      p=wave((b-.5)*5.62,.79+.13*c);
      p.y+=.17+.59*age;
      p.xz+=drift*age*.14;
      p.z+=.93*age;
      flowCoord=vec2(d,e);
      velocity.xy=polar(t*.47+tau*b);
      size=vec2(.42+.74*age);
      info.w=.42*lifeOf(age);
    `,cloud,surge)
}
