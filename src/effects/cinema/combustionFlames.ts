export function flameRibbons({recipe,density,mod,blast,jet,candle,torch,draw}){
  // Geometric ribbons are bent along the advective flow, keeping the bases
  // attached to the emitter at every camera angle, even during strong winds.
  const thin=candle||torch
  const height=mod?(blast?3.72:2.45):candle?2.25:torch?3.3:jet?5.8:(recipe.flameHeight??4.7)
  const spread=mod?(blast?1.38:.39):candle?.03:torch?.19:recipe.wideFlame?1.48:jet?.12:.87
  const width=mod?(blast?1.17:.54):candle?.32:torch?.57:jet?1.35:1.04
  const f=x=>Number(x).toFixed(3)
  const vent=jet?`
      pos.x=-2.94+g*extent;
      pos.y=1.52+pos.y*.09+g*g*.91;
      pos.yz+=vec2(.21*sin(g*18.-t*9.),.23*cos(g*15.-t*7.))*g*turbulence;
      vec3 along=vec3(1.,.04+g*.26,.08);
      radius*=.23+1.39*g;
    `:`
      pos.y=.024+g*extent;
      vec3 along=vec3(air.x*.042*g,1.,air.y*.042*g);
    `
  draw((thin?2.4:mod?2.8:5.7)*Math.pow(density,.57)+1,7,`
      float g=uv.y;
      float time=t*(${candle?'.49':'1.'});
      float angle=tau*fract(j*.381966+origin);
      float root=pow(i,.77);
      float lift=1.-root*.54;
      float extent=${f(height)}*lift*(.94+.08*b+.047*sin(time*4.+angle));
      float phase=angle+g*6.-time*6.7;
      pos.xz=polar(angle)*(${f(spread)}*root*(1.-.33*g));
      ${recipe.twinFlame?'pos.x+=mod(j,2.)<.5?-.79:.79;':''}
      float radius=(.64+.44*c)*${f(width)}*(.78+.54*g);
      float stride=radius*g*(.33+.36*g)*turbulence;
      pos.xz+=stride*(.64*polar(phase)+.32*polar(time*3.6+angle+g*12.));
      pos.xz+=air*extent*g*g*(${candle?'.025':'.056'});
      ${vent}
      vec3 tangent=mat3(modelViewMatrix)*along;
      vec2 side=vec2(tangent.y,-tangent.x)/max(.18*scaleOf(),length(tangent.xy));
      offset=position.x*side*radius;
      if(length(side)<.95)offset.y+=position.x*radius*(1.-length(side));
      life=vec4(1.-.18*i,g,137.*d+a*17.,.12+.87*e);
    `,`
      float x=q.x,y=age;
      float tm=t*(.84+.32*h)*${candle?'.55':'1.'};
      vec3 p=vec3(2.4*x,3.8*y-tm*3.45,s+tm*.92);
      float tease=.49+.47*turbulence;
      vec3 bend=vec3(n(p*.88),n(p*.94+8.1),n(p*.68+21.4))-.5;
      p+=bend*tease;
      float curls=field(p*1.4);
      float lace=n(p*5.7+bend*3.3);
      float fine=.5;
      if(detail<2.){
        float footprint=max(fwidth(p.x),fwidth(p.y));
        fine=mix(n(p*15.3+s),.5,smoothstep(.03,.13,footprint));
        // Secondary advection tears the outer sheet into translucent tendrils.
        vec3 micro=twist*p*4.38+vec3(lace*1.6,-tm*.81,bend.x*3.1);
        curls+=(n(micro)-.5)*.117;
        lace=mix(lace,n(micro*1.76+curls),.23);
      }
      float lean=x+(.32+.45*y)*(curls-.49)*tease+.11*bend.x;
      float root=1.-smoothstep(.0,.32,y);
      float pillar=abs(lean)*(.91+.42*y);
      float taper=.64+.11*sin(y*5.4)-.66*y-.09*root;
      float ridges=(curls-.49)*(.86+.18*y)+bend.x*.22+.052*(lace-.5);
      float body=taper-pillar+ridges*tease;
      float rim=1.-smoothstep(.018,.28,abs(body));
      float shreds=smoothstep(.47,.86,lace+fine*.12);
      float tongues=smoothstep(-.13,.22,body+.06*(fine-.5));
      float heat=.61+.34*body-.46*y+.28*(curls-.5)+.22*rim+.18*shreds-.13*root;
      heat+=.048*sin(3.1*tm+s)+.36*(1.-smoothstep(.0,.57,y))*(1.-abs(x));
      float airGap=.32+.68*smoothstep(.16,.62,curls+.08*(fine-.5)+.2*root);
      float veil=exp(-abs(body-.018)*9.4)*smoothstep(.34,.79,lace+.14*(fine-.5));
      float original=smoothstep(-.19,.15,body)*(.22+.58*airGap)+rim*shreds*.23+veil*.153;
      heat+=veil*(.12+.11*y)-.081*(1.-airGap);
      alpha=original*fade*(1.-smoothstep(.73,.995,abs(x)))*(1.-smoothstep(.66,1.,y));
      alpha*=smoothstep(.0,${blast?'.136':'.057'},y+(.11*curls-.057)*smoothstep(.0,.027,y));
      ${blast?'alpha*=1.-smoothstep(.58,2.1,evt);':''}
      col=temp(heat)*pulse(tm)*(.74+.39*tongues);
      col+=tint*veil*(.41+.34*shreds)+bright*.22*exp(-16.*abs(body+.012))*shreds;
      ${recipe.darkFlame?'col=mix(shade*.18,col*1.65,rim*rim);alpha=sat(alpha*1.58);':''}
    `,{segments:24})
  // Tiny, broken incandescent fissures in the fuel bed.
  if(!mod&&!jet&&!thin&&!recipe.twinFlame){
      draw(1,3,`
        pos=vec3(position.x*1.96,.019,position.y*1.54);
      `,`
        float d=length(q);
        if(d>1.)discard;
        vec3 p=vec3(q*9.,origin);
        float emberBed=field(p);
        float fissure=pow(1.-abs(2.*n(p*4.9+emberBed)-1.),4.);
        float bed=(emberBed+.56*fissure)*(.82+.18*n(p*1.8+t*1.21));
        alpha=(1.-smoothstep(.34,.95,d+.43*(emberBed-.5)))*.92;
        col=temp(max(.0,bed-.15))*bed*.72+shade*.027;
      `)
    }
}

export function sparkTrails({recipe,density,mod,sourceKind,dust,sparks,burst,blast,jet,storm,physical,draw}){
  // Project current and previous particle positions and extrude only in the
  // cross-motion direction. Heads remain round during slow motion or a turn.
  const column=sourceKind==='vortex'
  const smith=!mod&&sparks&&!!recipe.strikeSparks
  const ambient=mod&&!column&&!blast&&!jet
  const n=burst?570:column?815:storm?1320:dust?236:smith?692:mod?317:612
  const path=column?`
      float spin=tau*b+time*(1.9+1.6*e)+u*4.;
      float r=.36+.94*u+.51*u*u+.94*pow(c,1.3)+.58*(1.-u)*e;
      pos.xz=polar(spin)*r;
      pos.xz+=polar(spin*1.04-1.6*time)*(.13+.21*u)*turbulence;
      pos.xz+=air*u*u*(.13+.34*e);
      pos.y=.14+u*(4.88+1.26*f);
    `:jet?`
      pos=vec3(-2.87+u*6.1,1.54+u*u*1.31,0.);
      pos.yz+=polar(angle)*u*(.21+1.36*c);
      pos.xz+=air*u*u*.38;
    `:storm?`
      pos.xz=vec2(16.*(u-.5),8.*(e-.5))+air*(u-.5);
      pos.y=.17+b*b*4.73+sin(9.*u+d*9.)*.13*turbulence;
    `:blast||smith||dust?`
      float power=${dust?'1.99':smith?'3.83':'4.04'};
      float travel=(1.-exp(-u*3.79))*power;
      pos.xz=polar(angle)*travel*(.23+.82*c);
      pos.xz+=air*u*u*.22;
      pos.y=${dust?'.13':'.61'}+travel*(.32+.81*e)-power*u*u*2.08;
      ${smith?'pos.x+=.66*travel;pos.x-=1.52;pos.y+=.46;':''}
      ${recipe.elevatedDust?'pos.y+=2.66;':''}
      if(pos.y<0.)pos.y=-.17*pos.y*exp(-abs(pos.y));
    `:`

      pos.xz=polar(angle+.93*u)*(.29+pow(c,.85)*(.68+u*1.36));
      pos.xz+=.18*polar(u*8.34+time*2.4+angle)*turbulence;
      pos.xz+=air*(u*u)*(.26+.41*e);
      pos.y=.04+u*(3.52+1.66*f);
      ${ambient?'pos*=.88;':''}
    `
  draw(n*density,11,`
      float angle=tau*b,rate=.34+.41*d;
      ${smith?'rate=.95+.54*d;':''}
      ${jet?'rate+=.68;':''}
      float cycle=fract(a+t*rate),exposure=.018+.022*pow(f,2.);
      ${blast?'cycle=(evt-a*.19)/(1.11+.95*d);rate=1./(1.11+.95*d);':''}
      ${dust&&!storm?'cycle=(fract(t*.57)-a*.04)*1.58;rate=.9;':''}
      ${smith?'cycle=fract(t*1.29-a*.053)*(.92+.64*d);rate=1.29*(.92+.64*d);':''}
      float alive=smoothstep(.0,.072,cycle)*(1.-smoothstep(.59,1.,cycle));
      vec3 p0=vec3(.0);
      for(int k=0;k<2;k++){
        float lag=k==0?exposure:0.;
        float u=sat(cycle-lag*rate),time=t-lag;
        ${path}
        if(k==0)p0=pos;
      }
      vec2 delta=(mv(pos).xy-mv(p0).xy)/scaleOf();
      float speed=length(delta);
      vec2 along=speed>.0001?delta/speed:vec2(0.,1.);
      float size=(.008+.017*pow(d,4.))*(.67+.4*e);
      float trail=.5*speed*(.11+.89*c)*${dust?'.37':'1.'};
      pos=mix(p0,pos,.5);
      offset=along*position.x*(trail+size*1.75)+vec2(-along.y,along.x)*position.y*size*2.1;
      life=vec4(alive,cycle,trail/size,1.41*d);
      patchData.x=.54+.46*sin(angle*41.+t*7.+c*23.);
    `,`
      float lead=(abs(q.x)*(s+1.75)-s)*.76;
      float r=length(vec2(max(.0,lead),q.y*2.1));
      float taper=.64+.36*q.x;
      float pin=exp(-r*r*5.61);
      float trail=exp(-r*r*1.38);
      trail*=.84+.16*smoothstep(-.63,.88,q.x);
      float flicker=.54+.48*patchData.x;
      float intensity=flicker*taper*(.51+.57*h);
      alpha=fade*intensity*(pin+.49*trail);
      col=temp(.62+.39*(1.-age)+.12*q.x+.21*pin)*(1.02+.72*intensity);
      ${dust||physical?'col=mix(shade*.44,tint*.83,patchData.x);alpha*=1.24;':''}
    `,{textured:false,add:!dust&&!physical})
}
