import {glslFloat} from './profileBatch.js'

// Smoke and spray trajectories use absolute age. Event-driven variants
// keep each particle's launch delay as the effect clock advances.
function motion({loop,atmospheric,is,family,path}){
  const stamp=loop?`
    float u=fract(i+t*rate*${glslFloat(family===4?.168:atmospheric?.13:is(2,8,15)?.286:.211)});
    float fade=smoothstep(.0,.049,u)*(1.-smoothstep(.56,1.,u));
    if(mode==2.)fade*=.42+.71*smoothstep(-.28,.34,cos(u*28.-t*6.));
    float reach=u;
  `:`
    float start=(.012+.103*a)+(mode==2.&&b>.53?.33:0.);
    float u=sat((age-start)/(1.-start));
    float fade=smoothstep(.0,.049,u)*(1.-smoothstep(.41,1.,u));
    float reach=1.-exp(-u*7.*rate);
  `
  return `
    ${stamp}
    vec2 stretch=vec2(1.);
    float spin=(d-.51)*2.9*u*swirl;
    ${path}
    ${loop?'':'pos.xz+=wind*u*u*.55;'}
    pos.x+=src;
    float eddy=.18+sizeFactor*.088;
    pos.xz+=polar(angle+u*8.-time*.33)*eddy*u*swirl;
    if(mode==1.)pos.xz+=polar(t*1.9-10.*u)*u*.91*swirl;
    if(mode==3.)pos.y+=.21*source*u;
    if(mode==4.){pos.y*=.71;stretch.x*=1.36;stretch.y*=.87;}
    if(mode==6.)pos.y*=1.17;
    if(mode==7.)pos.xz+=polar(t*3.1+u*11.)*swirl*u*.44;
    if(style>.34&&style<.9){
      stretch*=vec2(.81,1.41);
      spin+=.46*sin(u*6.-t);
      pos.xz+=polar(7.64*u-t*2.)*u*.42;
    }
    if(style>.92){spin=0.;stretch=mix(stretch,vec2(1.),.53);}
    rad*=spread*(.88+.23*f);
    pos.y=max(.023,pos.y);
    bill=position.xy*stretch*rad;
    flow=vec4(fade*op,u,c*31.+f*17.,spin);
    props=vec4(a,pos.y,rad*stretch.y,b);
  `
}

function extinction({detail,eco}){
  return `
    float d=dot(q,q);
    if(flow.x<.002||d>1.)discard;
    vec2 z=rot(flow.w)*q;
    float y=props.y+q.y*props.z;
    vec3 p=vec3(z*2.17,s+t*.36);p.y-=t*.51;
    vec3 curl=vec3(sampleField(p*.76),sampleField(p*.89+17.),sampleField(p*.77+9.))-.5;
    p+=curl*(.79+.72*turb);
    float n=field(p*1.38);
    float l=length(z+.31*curl.xy);
    float f=.62-l+(n-.48)*.87+curl.z*.19;
    ${detail>.6?`
    float fray=sampleField(p*8.46+curl*2.7+t*.18);
    f+=(fray-.5)*.136;
    `:'float fray=n;'}
    float extinction=smoothstep(-.19,.47,f)*(1.-smoothstep(.71,.99,sqrt(d)));
    vec3 normal=normalize(vec3(q+curl.xy*.58,sqrt(max(.0,1.-d))));
    ${detail>.75&&!eco?`
    // Use the light-facing optical thickness across three neighbouring
    // slabs. The shell catches light at the top and shades its own lee side.
    vec3 light=vec3(-.57,.79,.19);
    vec3 litPoint=p*1.38+curl*.28;
    float first=sampleField(litPoint+light*.43);
    float second=sampleField(litPoint+light*1.17);
    float deepShadow=(first*.64+second*.36)-n;
    float shadow=exp(-max(.0,deepShadow+.17)*2.87);
    float gradientLight=clamp(2.1*(n-first)+.93*(first-second),-.62,.52);
    normal=normalize(normal+light*gradientLight);
    extinction*=.76+.24*shadow+.16*fray;
    `:'float shadow=.71;'}`
}

function lighting({is,opacity,cap}){
  return `
    vec2 gradient=clamp(vec2(dFdx(n),dFdy(n))*min(29.,.28/max(.002,fwidth(q.x))),-.64,.64);
    float sun=sat(.49+dot(normal,vec3(-.52,.62,-.126))+dot(gradient,vec2(.21,-.37))-.21*extinction);
    float rim=1.-abs(normal.z);
    if(style>.34&&style<.9){
      float stroke=.62-length(z+vec2(.29*sin(z.y*4.+s),.0))+.38*(n-.5);
      extinction=smoothstep(-.046,.14,stroke)*(.66+.33*n);
      sun=mix(sun,smoothstep(.28,.65,sun),.72);
    }
    if(style>.92){
      float detail=.062*sin(atan(q.y,q.x)*5.+s);
      l=length(z)+detail*.54;
      float edgeWidth=max(.006,.68*fwidth(l));
      extinction=1.-smoothstep(.685-edgeWidth,.685+edgeWidth,l);
      sun=.19+.56*step(.23,-q.x+q.y+.12*n)+.18*step(.25,q.y);
      rim=step(.61,l);
    }
    vec3 ash=mix(chroma,diffuse,.28+.36*n);
    vec3 base=mix(ash,vec3(.035,.025,.021),heat*(.48+.38*magma));
    col=base*(.21+.72*sun+.42*shadow)+pale*.127*(rim*.72+sun*sun+.13);
    if(style<.34){
      vec3 sky=mix(vec3(.39,.54,.73),pale,.59);
      col+=sky*(.03+.086*sun)*(.17+.86*shadow);
      float penumbra=(1.-sun)*extinction;
      col*=1.-.27*penumbra;
      col+=pale*sun*sun*(.14+.15*rim)*shadow;
    }
    // Forward scattering is strongest through the thinner sunlit fringe.
    float fringe=smoothstep(.09,.47,extinction)*(1.-smoothstep(.57,.98,extinction));
    col+=pale*fringe*sun*sun*(.048+.12*fray);
    col*=.93+.13*fray;
    col+=mix(diffuse,vec3(.96,.24,.046),heat)*heat*(.11+.42*sun)*exp(-max(.0,y)*.84)*pulse(t);
    ${is(18)?'col+=temp(.52+n*.34)*exp(-u*9.68)*(.56+.58*sun);':''}
    ${is(3,12,16,20,23)?'col+=diffuse*(.15+.34*sun);':''}
    if(style>.92)col=mix(col,chroma*.37,rim);
    if(style>.05&&style<.34)col=mix(col,vec3(dot(col,vec3(.26,.64,.10))),.34);
    alpha=extinction*(.71+.53*n)*${glslFloat(opacity)}*smoothstep(-.05,.092,y);
    if(style>.92)alpha=extinction*.83*smoothstep(-.05,.079,y);
    ${cap>0?`
      float throat=smoothstep(.0,.57,u);
      float vent=smoothstep(${glslFloat(cap-.061)},${glslFloat(cap+.087)},y);
      col+=vec3(.44,.108,.023)*(.16+.48*fray)*(1.-throat)*vent*pulse(t);
      alpha*=vent;
    `:''}
  `
}

export function plumeVolume(draw,context){
  const {count,density,stepCount,pair,profile}=context
  const howMany=Math.round(count*Math.sqrt(density)*stepCount*(pair?1.38:1)*(profile===7?1.18:1))
  draw('plumes',howMany,5,motion(context),extinction(context)+lighting(context))
}
