import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {ways,works} from './clockTime.js'

// The elements of the year. A tick frees one: it bursts out of its numeral
// (kind 1 of a copy) and winds through the air into the heart (kind 0). What
// it is made of decides its shape: tongues, forks, silk, grains or crystals.
const strands=[5,6,4,4,4]
const jagged=gl`
float jag(float x,float id){float i=floor(x),f=x-i;return mix(cellular(vec3(i,id,3.3)),cellular(vec3(i+1.,id,3.3)),f)-.5;}
`
const run=works+ways+jagged+gl`
// seat: which tick, own angle round the way, distance from it, kind.
// trait: own number, width, part of the way it takes, free.
vec3 wayOf(float v){
  float k=seat.x,t=stir.z,air=sin(3.1416*v);
  vec4 m=manner[int(k+.5)];
  vec3 p=streamAt(k,v),go=normalize(streamAt(k,min(1.,v+.02))-streamAt(k,max(0.,v-.02))+1e-5),x=normalize(cross(go,vec3(.2,.1,1.))+1e-5),y=cross(x,go);
  float a=seat.y+v*mix(5.5,9.,trait.x)*turn-t*(.5+.4*m.w),far=seat.z*m.y*(.18+.82*air)*(1.+.8*exp(-2.*max(0.,sinceTick(k))));
  if(m.x>.5&&m.x<1.5){
    // Lightning looks for a new way many times a second.
    float beat1=floor(t*13.+trait.x*7.),id=trait.x*50.+beat1*3.7;
    return p+(x*(jag(v*7.,id)+.45*jag(v*19.,id+5.)+.2*jag(v*47.,id+9.))+y*(jag(v*7.,id+2.)+.45*jag(v*19.,id+7.)))*(.20+1.1*seat.z)*min(1.,air*2.4);
  }
  p+=(x*cos(a)+y*sin(a))*far;
  return p+wander(v*(.9+m.z)-t*.22*m.w,trait.x*40.+k)*wild*.13*m.z*air;
}
vec3 surface(vec2 u){
  float k=seat.x,since=sinceTick(k);
  int i=int(k+.5);
  if(since<0.||now()>BLOW)return vec3(0.,-9.,0.);
  if(seat.w>.5){
    if(since>.75)return vec3(0.,-9.,0.);
    vec3 c=hung(streamAt(k,.02)+vec3(0.,0.,.12)),toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
    // Every tick bursts a little wider than the one before, but none covers
    // the hours beside it.
    vec2 f=(u-.5)*2.*(.72+.02*k)*manner[i].y;
    return c+toEye*.3+right*f.x+up*f.y;
  }
  float head=headOf(k),tail=tailOf(k);
  if(tail>=.995)return vec3(0.,-9.,0.);
  float v=mix(tail,head,u.y);
  vec3 p=hung(wayOf(v)),go=hung(wayOf(min(1.,v+.012)))-hung(wayOf(max(0.,v-.012))),toEye=eyePoint()-p,side=normalize(cross(go,toEye)+1e-5);
  // Wide while it is new, a thread as long as it stays.
  vec4 m=manner[i];
  float calm=1.-exp(-1.5*since),wide=(m.x<.5?.23:m.x<1.5?.13:m.x<2.5?.15:m.x<3.5?.16:.12)*m.y*trait.y*mix(1.75,.60,calm);
  if(m.x>1.5&&m.x<2.5)wide*=.40+.60*abs(cos(seat.y+v*7.+stir.z*.8));
  wide*=mix(1.,.45,smoothstep(.55,1.,v))*smoothstep(0.,.05,v+.02);
  return p+side*(u.x-.5)*2.*max(wide,.0032*length(toEye));
}
`
const matter=works+ways+gl`
vec4 burst(vec2 p,int i,float s,float id){
  // A short flower of its own matter opens over the numeral.
  float r=length(p),a=atan(p.y,p.x),b=s/.75,open1=1.-exp(-7.*b),out1=(1.-b)*(1.-b),l=0.;
  vec2 d=p/max(r,1e-4);
  float kind=manner[i].x;
  if(kind<.5){float n=strata(vec3(d*1.9,r*2.6-s*6.+id)),reach=open1*(.30+1.0*n);l=smoothstep(reach,reach*.25,r)*(.45+1.1*n);}
  else if(kind<1.5){for(int j=0;j<6;j++){float to=(float(j)+.7*cellular(vec3(float(j),id,floor(s*17.))))*1.0472,off=(mod(a-to+3.1416,6.2832)-3.1416)*r+.20*r*(lattice(vec3(r*9.,float(j)*7.+id,floor(s*17.)))-.5)*2.;l+=smoothstep(open1*(.5+.5*cellular(vec3(float(j),id,4.))),0.,r)*.012/(abs(off)+.007);}}
  else if(kind<2.5){float n=lattice(vec3(d*3.,id)),q=r-open1*(.62+.25*n),drops=pow(lattice(vec3(d*11.,r*5.-s*7.+id)),4.);l=exp(-abs(q)*22.)*(.6+n)+step(q,0.)*exp(q*4.)*drops*3.4;}
  else if(kind<3.5){float g=lattice(vec3(p*26./(.35+open1),id)),n=lattice(vec3(d*6.,id));l=smoothstep(.62,.85,g+.12*n)*smoothstep(open1*(.55+.5*n),open1*.2,r)*1.7;}
  else{float c=abs(cos(a*3.+id)),fine=abs(cos(a*6.+id*3.));l=smoothstep(open1*(.35+.60*pow(c,14.)),0.,r)*(pow(c,46.)*1.3+.6*pow(fine,90.)+.10)+exp(-abs(r-open1*.6)*30.)*.35;}
  l=l*out1*.85+exp(-r*r*40.)*1.3*exp(-7.*s)+exp(-r*5.)*.22*out1;
  return vec4(mix(hue[i],hot[i],smoothstep(.6,1.6,l))*(1.+.35*l),.62*min(1.,l)*smoothstep(1.,.72,r)*smoothstep(0.,.02,s));
}
vec4 paint(Hit h){
  float k=h.seat.x,since=sinceTick(k),t=stir.z,id=h.trait.x*30.+k*7.;
  int i=int(k+.5);
  if(h.seat.w>.5)return burst((h.uv-.5)*2.,i,since,id);
  vec4 m=manner[i];
  float head=headOf(k),tail=tailOf(k),v=mix(tail,head,h.uv.y),x=h.uv.x*2.-1.,edge=abs(x),new1=exp(-2.*since),go=v*3.6-t*(.9*m.w)-since*.3,l=0.,core1=0.;
  if(m.x<.5){
    // Tongues that lick backwards and tear.
    float n=strata(vec3(x*.9+id,go*1.25,id)),fine=lattice(vec3(x*3.2+n*2.4,go*4.6,id+3.)),side=edge+1.25*m.z*(n-.5);
    l=smoothstep(.95,.15,side)*(.22+.95*fine*fine)*smoothstep(.22,.55,n+.25*new1);
    core1=exp(-pow((x+1.1*(n-.5))*3.4,2.))*smoothstep(.35,.7,n);
    l+=.55*core1;
  }else if(m.x<1.5){
    float beat1=cellular(vec3(floor(t*13.+h.trait.x*7.),id,1.)),on=step(.35-.35*new1,beat1);
    core1=.055/(edge+.05)*smoothstep(1.,.45,edge);
    l=(core1*.8+.14*(1.-edge)*(1.-edge))*(.20+.95*on)*(.75+.5*beat1);
  }else if(m.x<2.5){
    // Silk: bright seams, light that slides along it, thin in the middle.
    float n=strata(vec3(x*1.1+id,go*.8,id)),seam=exp(-pow((edge-.78)*8.,2.)),line1=pow(max(0.,1.-abs(2.*lattice(vec3(x*2.6+n*2.,go*.9,id+5.))-1.)),6.),slide=pow(.5+.5*sin(go*3.2+x*1.5+n*4.),7.);
    core1=slide*(1.-edge);
    l=(seam*.42+line1*.55+.13+.75*slide*(1.-edge*edge))*smoothstep(1.,.82,edge)*mix(1.,smoothstep(.30,.60,n),m.z);
  }else if(m.x<3.5){
    // Grains, dense in the middle, each one with its own glint.
    vec2 q=vec2(x*4.+id,go*17.),c=floor(q);vec3 r=cellular3(vec3(c,id));
    float d=length((fract(q)-.2-.6*r.xy)*vec2(1.,.8)),g=smoothstep(.34,.05,d)*step(.25+.55*edge,r.z)*(.4+.9*pow(.5+.5*sin(t*(4.+7.*r.x)+r.y*40.),3.));
    core1=g*r.z;
    l=g*1.05+.16*exp(-edge*edge*7.)*(.5+lattice(vec3(x*2.,go*3.,id)));
    l*=smoothstep(1.,.75,edge);
  }else{
    // Crystals: slanted facets that catch the light in turn.
    float w=go*5.+x*.9*(mod(floor(go*5.),2.)*2.-1.),c=floor(w),e=fract(w);vec3 r=cellular3(vec3(c,id,2.));
    float wide=.35+.65*r.x,body1=smoothstep(wide,wide-.12,edge+.35*abs(e-.5)),face=.18+.9*pow(.5+.5*sin(t*1.9+r.y*40.+x*2.),6.),line1=exp(-abs(edge+.35*abs(e-.5)-wide+.08)*16.);
    core1=face*r.z;
    l=body1*(face*.75+.10)+line1*.55*smoothstep(1.,.86,edge);
  }
  // The front of a new stream burns, then the light calms down.
  float front=exp(-(1.-h.uv.y)*9.)*(1.-smoothstep(.45,.75,since))+exp(-h.uv.y*7.)*mood.z*1.2;
  float light=.62*(l*(.10+.08*exp(-.5*since)+.62*new1)+front*(1.-edge)*(1.-edge)*.5)*smoothstep(0.,.03,h.uv.y)*smoothstep(1.,.95,h.uv.y)*smoothstep(0.,.05,since);
  // Before the bright heart they thin out, so that it keeps its shape, and
  // where the eye looks through them at a hand they give way to it.
  vec3 q=(h.pos-vec3(0.,HIGH,0.)-shift)*stand/size,to=h.view*stand;
  float by=toHands(q.xy-to.xy*(q.z-.17)/max(.3,to.z));
  light*=mix(1.,.45,smoothstep(.72,1.,v))*mix(.06,1.,smoothstep(.05,.30,by))*max(stir.x,.75*smoothstep(0.,.3,mood.z));
  vec3 col=mix(hue[i],hot[i],clamp(core1*core1*.6+front*.5,0.,1.))*(.95+.5*core1+.6*front);
  return vec4(col*force,min(1.,light));
}
`

// The heart: a small sun in which the elements boil. At the blow the same
// light tears open and becomes the flash.
const opened=gl`float wideAt(float s){return 7.4*(1.-exp(-9.*s))+1.;}
`
const orb=works+ways+opened+gl`
vec3 surface(vec2 u){
  float s=now()-BLOW;
  if(core.y<=0.||s>1.1)return vec3(0.,-9.,0.);
  // It lies on the dial, under the hands. The flash looks at the eye.
  if(s<0.)return hung(HEART+vec3((u-.5)*2.*core.x*4.2,0.));
  vec3 c=hung(HEART),toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  vec2 f=(u-.5)*2.*wideAt(s)*size;
  return c+toEye*1.2+right*f.x+up*f.y;
}
`
const sun=works+opened+gl`
vec3 blended(float x){
  // Which of the elements in it comes up at a place.
  float n=max(1.,core.z),q=clamp(x,0.,.999)*n;
  int a=int(min(q,11.)),b=int(min(floor(q)+1.,max(0.,ceil(n)-1.)));
  return core.z<.5?mix(body,glow,.3):mix(hue[a],hue[b],smoothstep(.55,1.,fract(q)));
}
vec4 paint(Hit h){
  vec2 p=(h.uv-.5)*2.;
  float t=now(),s=t-BLOW,r=length(p),a=atan(p.y,p.x);
  if(r>1.)discard;
  vec2 d=p/max(r,1e-4);
  vec3 warm1=mix(body,glow,.35);
  if(s>=0.){
    // A white core for a moment, then a hollow ring of torn fire runs out of
    // it and leaves the middle dark for what flies through it. Beams and
    // needles stand behind. Each colour of the year melts into the next.
    float m=r*wideAt(s),out1=1.-s/1.1,broad=lattice(vec3(d*2.6,pattern)),fine=lattice(vec3(d*13.,pattern+3.)),hair1=lattice(vec3(d*47.,pattern+7.));
    vec3 tint=yearly(a/6.2831853+.16*(broad-.5)+pattern);
    float run=.30+4.6*(1.-exp(-5.2*s)),n=strata(vec3(d*2.3,m*.9-s*7.+pattern)),lick=lattice(vec3(d*11.,m*2.1-s*13.)),streak=.55*lattice(vec3(d*10.,pattern+11.))+.45*lattice(vec3(d*33.,pattern+13.)),x=(m-run*(.62+.75*pow(streak,1.5)))/(.35+1.9*s)+.9*(n-.5);
    float torn=lattice(vec3(d*27.,m*2.6-s*17.+5.)),fire1=smoothstep(.55,.05,x)*smoothstep(-1.5,-.05,x)*(.10+1.9*lick*lick*torn+.8*pow(torn,3.))*smoothstep(2.0*s-.15,2.0*s+.25,.65*torn+.45*lick)*exp(-3.4*s)*1.5,seam=exp(-x*x*22.)*exp(-5.*s)*smoothstep(.42,.66,streak);
    float beam=pow(broad,2.4)*1.2+1.1*pow(fine,3.2)+.9*pow(hair1,6.),reach=(1.-exp(-9.*s))*(.16+.80*beam),ray=smoothstep(reach,reach*.05,r)*(.25+beam)*smoothstep(run*.35,run*1.1,m+.35*n)*exp(-3.8*s);
    float core1=exp(-m*m*mix(4.5,30.,min(1.,s*9.)))*exp(-22.*s)*1.7;
    float l=ray*.95+fire1+.8*seam+core1;
    // Fire of gold, only its tips burn in the colours of the year.
    vec3 flame=mix(mix(vec3(1.,.30,.05),body,smoothstep(.10,.55,lick*torn*2.)),tint,.80*smoothstep(-.75,.15,x));
    vec3 col=(mix(warm1,tint,.80)*ray*.95+flame*fire1+mix(flame,glow,.40)*1.4*seam+mix(body,glow,.8)*1.6*core1)/max(l,1e-3);
    return vec4(col*(1.+.45*min(1.6,l))*force,min(1.,l)*out1*smoothstep(1.,.72,r)*smoothstep(.05,1.4,h.pos.y));
  }
  float q=r*4.2,boil=t*.55;
  vec3 col=vec3(0.);
  float seen=0.;
  // Its fire outside: tongues that follow the turning of the streams.
  float swirl=a-turn*(1.1*q-t*1.4),n=strata(vec3(cos(swirl)*1.6,sin(swirl)*1.6,q*1.1-t*1.5)),lick=lattice(vec3(cos(swirl)*5.,sin(swirl)*5.,q*1.5-t*2.6));
  float out1=max(0.,q-1.),flame=exp(-out1*mix(3.2,1.1,n))*smoothstep(.22,.62,n+.35*exp(-out1*3.))*(.50+.9*lick),halo=exp(-out1*2.2)*.16+.05*exp(-out1*.8);
  float quiet=(1.-.45*mood.z*(1.-mood.w))*(1.-.55*stir.w);
  vec3 tint=blended(lattice(vec3(d*2.2,t*.4+pattern)));
  col+=mix(tint,warm1,.30+.45*mood.z)*(.8+.6*flame);seen=max(seen,min(1.,(flame*.95+halo)*core.y*quiet));
  if(q<1.12){
    float depth=sqrt(max(0.,1.-q*q));
    // Boiling gold, and in it the colours that came with the streams.
    vec3 face=vec3(p*4.2,depth);face.xz=spun(t*.5*turn)*face.xz;face.xy=spun(.4)*face.xy;
    float slow=strata(face*1.4+vec3(0.,boil,pattern)),grain=strata(face*4.2+4.2*(slow-.5)+vec3(boil*1.4,0.,pattern+5.)),vein=pow(max(0.,1.-abs(2.*lattice(face*3.1+2.6*(grain-.5)+vec3(4.,-boil,pattern))-1.)),5.);
    vec3 own=blended(clamp((slow-.5)*1.5+.5,0.,1.)),surface1=mix(vec3(.50,.05,.004),body*.95,smoothstep(.36,.60,grain));
    surface1=mix(surface1,own*.95,.80*smoothstep(.46,.60,lattice(face*1.7+1.2*(grain-.5)+vec3(0.,t*.35,pattern+2.))));
    surface1+=mix(own,mix(body,glow,.7),.6)*(.95*vein+.8*smoothstep(.60,.78,grain))+mix(own,body,.4)*pow(1.-depth,2.)*.7+warm1*(1.-min(1.,core.z*.25))*.9;
    surface1=mix(surface1,mix(body,glow,.55)*(1.1+1.6*depth*depth),.85*mood.w);
    float cover=smoothstep(1.04,.86,q+.12*(n-.5));
    col=mix(col,surface1,cover);seen=mix(seen,1.,cover);
  }
  // Fine beams leave it on every tick.
  float beams=pow(lattice(vec3(d*13.,t*.4)),4.)*exp(-out1*1.1)*(.22+1.3*exp(-5.*beat.y)+1.6*mood.w*(1.-stir.w))*smoothstep(.9,1.2,q);
  col+=glow*beams;seen=max(seen,min(1.,beams*1.3));
  return vec4(col*force,seen*smoothstep(1.,.70,r)*smoothstep(0.,.3,core.y));
}
`
export function streams(group,{w,base,own}){
  const {detail,roll}=w,rows=own.order.flatMap((_,k)=>{
    const n=detail.pick(1,.75,.5)*strands[base.uniforms.manner.value[k*4]]
    return Array.from({length:Math.max(2,Math.round(n))},(_,i,all=Math.max(2,Math.round(n)))=>[[k,i/all*6.2832,(i%2?.10:.19)*roll.range(.8,1.3),0],[roll.next(),roll.range(.7,1.25),1,roll.next()]])
  }).concat(own.order.map((_,k)=>[[k,0,0,1],[roll.next(),1,1,0]]))
  surface(group,{name:'Streams of the elements',columns:detail.pick(3,2,2),rows:detail.pick(76,44,24),...base,copies:copiesOf(rows.length,i=>rows[i]),shape:w.H+run,paint:w.H+matter,transparent:true,blending:AdditiveBlending,order:6})
  surface(group,{name:'Heart',columns:1,rows:1,...base,shape:w.H+orb,paint:w.H+sun,transparent:true,order:7})
}
