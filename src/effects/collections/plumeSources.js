import {glslFloat} from './profileBatch.js'

// An open, double-walled iron flue with a crimped lip. The smoke exits
// at the actual rim and inherits the aperture of the pipe.
export function plumeVent(draw,{cap,vent,pair,detail}){
  if(cap<=0)return
  const steps=Math.max(24,Math.round(detail*64))
  draw('wylot',pair?2:1,1,`
    float theta=uv.y*tau;
    float h=uv.x;
    float sq=min(h/.75,1.);
    float lip=smoothstep(.78,.89,sq)+.46*(1.-smoothstep(.0,.053,abs(sq-.19)));
    float roll=sat((h-.75)*7.);
    float inside=smoothstep(.82,.92,h);
    float taper=1.-sq*.17+.21*lip-.195*roll;
    float radius=${glslFloat(vent)}*taper;
    float height=sq*${glslFloat(cap)}+.033*sin(roll*3.141593)-max(0.,h-.895)*2.8;
    pos=vec3(src+radius*cos(theta),height,radius*sin(theta));
    flow=vec4(1.,sq,theta,lip);
    props.x=inside;
    props.y=roll;
  `,`
    float grit=field(vec3(cos(s)*7.,u*2.7,sin(s)*7.));
    vec3 side=vec3(cos(s),.08,sin(s));
    float l=sat(dot(side,normalize(vec3(-.6,.4,.7))));
    float rivet=exp(-abs(fract(s*1.91)-.5)*15.-abs(u-.79)*48.);
    float rail=1.-smoothstep(.02,.037,abs(u-.802));
    float trim=smoothstep(.13,.41,flow.w);
    float stain=smoothstep(.91,1.,u)+.62*smoothstep(.62,1.,grit);
    vec3 steel=mix(vec3(.032,.039,.046),vec3(.225,.135,.062),grit*.6);
    col=steel*(.32+l*.76+.74*trim)*(1.-.52*stain);
    col+=vec3(.075,.085,.09)*pow(l,9.)*trim;
    col*=1.-.56*rail;col+=vec3(.26,.205,.152)*rivet;
    col+=vec3(.24,.18,.12)*sin(3.141593*props.y)*(.24+.76*l);
    col*=1.-.87*props.x;
    float opening=smoothstep(.81,1.,u)*props.x;
    col+=vec3(.69,.17,.036)*opening*pulse(t)*(.33+.38*grit);
    col+=vec3(.18,.19,.21)*pow(l,19.)*(.13+.47*trim);
    alpha=1.;
  `,{segments:steps,solid:true})
}

// Scorched rock, slag, vent openings and impact stains each have their
// own lateral extent, temperature loss and time of arrival.
export function plumeGround(draw,{hot,is,loop,pair}){
  if(!hot&&!is(4,11,15,19,21,22,23))return
  const extent=is(4)?.16:is(22)?.52:is(5,6,9,19,18)?2.63:1.55
  draw('ground',pair?2:1,2,`
    float progress=${loop?'1.':'1.-exp(-phase*18.)'};
    pos=vec3(src,.024,.0)+vec3(position.x,0.,position.y)*${glslFloat(extent)}*spread*progress;
    flow=vec4(1.,progress,pivot,0.);
  `,`
    if(dot(q,q)>1.)discard;
    vec3 p=vec3(q*6.92,s);
    float f=field(p);
    float r=length(q)+.45*(f-.53);
    float m=sampleField(p*1.65+f*.42);
    float cut=pow(sat(1.-abs(m*2.-1.)),15.);
    float coal=pow(f,2.1)*(.72+cut*1.64);
    float activity=.45+.46*sampleField(p*.91+t*.73);
    float scorch=heat*(.15+.93*magma+.45*step(1.5,substance));
    float emberFlux=sat(1.-r*.82)*activity*coal*scorch;
    col=vec3(.024,.018,.014)*f+temp(emberFlux)*emberFlux;
    ${is(9)?'col+=temp(.57+.43*cut)*cut*activity;':''}
    alpha=(1.-smoothstep(.19,.89,r))*(.49+.44*heat);
    ${is(4)?'alpha=.8*(1.-smoothstep(.35,.91,r));col=temp(.65+.2*m);':''}
  `)
}

export function plumeJets(draw,{hot,is,loop,density,stepCount,detail}){
  if(!hot&&!is(4,11,23))return
  const flameHeight=is(1)?1.55:is(2)?.87:is(6)?2.84:is(5)?.93:is(7,18)?.68:1.04
  const scatter=is(1,2)?.72:is(5,6,9)?1.94:.43
  draw('strugi',Math.max(3,Math.round((is(4)?3:9)*Math.sqrt(density)*stepCount)),7,`
    float u=uv.y;
    float seq=t*rate;
    float stir=angle+u*7.7-seq*5.7;
    float reach=1.;
    ${loop?'':'reach=(1.-exp(-phase*25.))*(1.-smoothstep(.41,.96,phase));'}
    float extent=${glslFloat(is(4)?3.94:is(11,23)?3.67:flameHeight)}*(1.-.45*i)*reach;
    pos.xz=polar(angle)*b*${glslFloat(is(4)?.01:scatter)}*(1.-u*.34);
    pos.y=.032+extent*u;
    pos.x+=src;
    if(mode==2.)pos.y*=.77+.22*cos(t*5.);
    if(mode==6.)pos.y*=1.22;
    pos.xz+=wind*(.02+.061*extent)*u*u;
    pos.xz+=polar(stir)*.16*u*swirl+polar(stir*.66)*.21*u*turb;
    rad=(.71+.28*e)*${glslFloat(is(4)?.062:is(6)?.88:.52)}*spread;
    if(style>.34)pos.xz+=polar(seq*2.-u*5.13)*u*.38;
    vec3 axis=mat3(modelViewMatrix)*vec3(wind.x*.088*u,1.,wind.y*.088*u);
    vec2 side=vec2(axis.y,-axis.x)/max(.21*zoom,length(axis.xy));
    bill=side*rad*position.x*(.59+.53*u);
    flow=vec4(reach,u,59.*a,seq);
  `,`
    vec3 p=vec3(q.x*1.67,u*4.68-flow.w*3.86,s+flow.w*.97);
    float n=field(p+vec3(sampleField(p*.84),sampleField(p+4.23),sampleField(p+12.6)));
    float x=abs(q.x+.34*(n-.5));
    float shape=.73-.62*u-x+(n-.5)*.81;
    if(style>.36)shape=.72-.71*u-abs(q.x+.23*sin(6.6*u-t*5.+s))+.11*(n-.5);
    float energy=.97-.61*u-.31*x+.48*(n-.49);
    col=heat>.5?temp(energy):mix(diffuse,pale,n*.72);
    alpha=smoothstep(-.19,.28,shape)*(.49+.38*n);
    if(style>.9)alpha=step(.02,shape);
    alpha*=smoothstep(.0,.091,u)*(1.-smoothstep(.68,1.,u))*(1.-smoothstep(.72,.99,abs(q.x)));
    ${is(4,11,23)?'alpha*=.49;':''}
  `,{segments:Math.max(14,Math.round(42*detail))})
}

function grainPath(is,cap){
  const fall=is(10,16,24), glide=is(14), spit=is(2,8,9,18,19,21,22,23)
  return fall?`
          pos.xz+=vec2((b-.5)*8.72,(c-.5)*5.82);
          pos.xz+=wind*(age0-.5)*1.71;
          pos.y+=5.82*(1.-age0);
          pos.xz+=polar(a0+ft*2.35)*.27*turb;
          ${is(24)?'pos.x=-2.71+age0*5.3;pos.y*=.56;':''}
        `:glide?`
          pos.xz+=vec2((age0-.5)*12.,(d-.5)*6.31)+wind*(age0-.5)*.73;
          pos.y+=3.56*c*c*sin(age0*3.14)+.08*cos(4.96*ft+d);
        `:spit?`
          float rise=4.*age0*(1.-age0);
          pos.xz+=polar(a0)*${glslFloat(is(9)?.71:is(22)?.81:2.63)}*spread*d*age0;
          pos.y+=p*rise;
          pos.xz+=wind*age0*age0*.21;
          ${is(9)?'pos.xz+=polar(b*tau)*1.54*c;':''}
          ${is(19)?'pos.xz+=polar(a0)*2.63*age0;pos.y*=.55;':''}
        `:`
          pos.xz+=polar(a0+ft*1.43)*d*(.44+age0*.97);
          pos.y+=${glslFloat(cap)}+4.84*age0;
          pos.xz+=wind*age0*age0*.74;
          ${is(3)?'pos.x-=3.46*age0;':''}
          ${is(15)?'pos.xz+=polar(ft*3.21+angle+age0*7.91)*(.27+.89*age0);':''}
        `
}

export function plumeGrains(draw,{atmospheric,hot,lava,is,loop,stepCount,density,cap}){
  if(is(4,12,13))return
  const count=Math.round((atmospheric?1124:hot?423:is(22)?203:287)*stepCount*density)
  draw('ziarna',count,9,`
    float rate0=(.29+.48*e)*rate;
    float u=${loop?'fract(a+t*rate0)':'sat((age-.106*d-(mode==2.&&b>.5?.34:0.))*(1.71+e*.72))'};
    float alpha=smoothstep(.0,.038,u)*(1.-smoothstep(.63,1.,u));
    float p=${glslFloat(is(8,18)?4.69:is(9)?1.37:is(22)?.54:is(2)?2.4:3.26)};
    p*=spread*(.32+.69*f);
    float depth=.0;
    vec3 prev=vec3(0.);
    for(int pass=0;pass<2;pass++){
      float lag=pass==0?.019:.0;
      float age0=max(.0,u-lag*rate0);
      float ft=t-lag;
      float a0=angle+age0*(mode==1.?4.1:.28);
      pos=vec3(src,.044,.0);
      ${grainPath(is,cap)}
      if(mode==6.)pos.y*=1.17;
      if(pass==0)prev=pos;
    }
    vec2 delta=(mat3(modelViewMatrix)*(pos-prev)).xy/zoom;
    float dist=length(delta);
    vec2 along=dist>.0001?delta/dist:vec2(0.,1.);
    float width=(.007+.019*pow(f,4.))*(1.+.82*style);
    width*=1.+magma*(.63+1.38*pow(c,2.4));
    ${is(17,19,20,24)?'width*=1.98;':''}
    float streak=.48*dist*(.28+.72*e)*(1.+magma*(2.63+3.1*pow(d,3.)));
    if(style>.39)streak*=style>.92?.54:2.21;
    pos=mix(pos,prev,.5);
    bill=along*(width*1.76+streak)*position.x+vec2(-along.y,along.x)*width*position.y;
    flow=vec4(alpha,u,a,streak/width);
  `,`
    float len=flow.w;
    float d=length(vec2(max(.0,abs(q.x)*(1.76+len)-len),q.y));
    alpha=1.-smoothstep(.13,.96,d);
    col=mix(chroma,diffuse,.38+.77*s);
    ${hot||is(21)?`
      float energy=.52+.47*s+.18*q.x-.29*u;
      col=temp(energy);
      alpha*=.72+.35*s;
      ${lava?`
        float pellet=abs(q.x-.57)+abs(q.y)*.87;
        float iron=smoothstep(.03,.93,d+.21*pellet);
        col=mix(col*1.13,col*.42,iron);
        alpha*=.67+.33*smoothstep(-.83,.11,q.x);
      `:''}
    `:''}
    if(style>.92)alpha=step(d,.68);
    ${is(7,10,16,17,20,24)?'alpha*=.79+.21*sin(s*37.+t*7.6);':''}
  `,{volume:false,add:hot&&!lava})
}
