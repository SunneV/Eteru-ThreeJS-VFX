import {glslFloat} from './profileBatch.js'

// Polar engraving. All decorative rings, orbit marks and radial ticks
// are filtered analytically so detail survives orbital camera movement.
export function empowerSeal(draw,{family,is}){
  const sides=[6,5,3,8,8,4,6,3,12,7,9,2,16,8,5][family]
  const radius=[2.19,2.62,2.41,2.99,2.1,2.15,2.57,2.38,2.91,2.94,2.37,2.22,2.12,2.23,2.63][family]
  draw('seal',1,3,`
    float reach=.22+.78*launch;
    pos=vec3(position.x,0.,position.y)*${glslFloat(radius)}*reach;
    pos.y=.042;
    ${is(3)?'pos.yz=rot(-1.33)*pos.yz;pos.y+=2.99;':''}
    ${is(13)?'pos.yz=rot(-1.49)*pos.yz;pos.y+=2.64;':''}
    ${is(12)?'pos.yz=rot(-1.56)*pos.yz;pos.y+=2.84;':''}
  `,`
    float r=length(q);
    if(r>1.)discard;
    float a=atan(q.y,q.x);
    float sides=${glslFloat(sides)};
    float x=(a+.21*t)/tau*sides;
    float sector=(fract(x+.5)-.5)*tau/sides;
    vec2 square=rot(-sector)*vec2(r,0.);
    float ring=stroke(r-.89,.0041)+.67*stroke(r-.916,.0023)+.79*stroke(r-.734,.0046);
    float stars=stroke(square.x-.641,.0045);
    float gate=step(.24,fract((a-.34*t)/tau*sides));
    float orbit=stroke(r-.58,.0053)*gate;
    float cut=stroke(abs(square.y)+abs(square.x-.778)-.098,.0041);
    float tick=stroke(fract(x*9.+.5)-.5,.059)*step(.81,r)*step(r,.864);
    float halo=exp(-19.*abs(r-.79));
    float pulse=exp(-29.*abs(r-fract(t*.57)));
    float energy=(ring+orbit*.73+cut+tick*.56+stars*.59)*(1.-smoothstep(.93,.99,r));
    if(style==3.)energy=1.38*(stroke(r-.81,.019)+stroke(square.x-.64,.014)+cut);
    if(style==1.)energy*=.41;
    alpha=.76*energy+.26*halo+.14*pulse+.19*exp(-r*r*5.);
    alpha*=${is(3,12,13)?'.55':'.88'};
    col=ramp(.31+.61*energy)*(.68+energy*.63+release);
  `)
}

const honeycomb=`
        vec2 hex=q*vec2(18.,10.);
        vec2 cell=vec2(1.,1.732);
        vec2 a=mod(hex,cell)-.5*cell;
        vec2 b=mod(hex+.5*cell,cell)-.5*cell;
        vec2 v=abs(dot(a,a)<dot(b,b)?a:b);
        float h=max(dot(v,vec2(.5,.866)),v.x);
        float line=stroke(h-.469,.019);
        col=ramp(.31+.48*line+.36*rim+.17*energy)*(1.12+rim+release);
        alpha=.061+.57*line+.64*rim+.11*energy;
      `

const iris=`
        vec2 iris=coord.zw;
        float z=length(iris);

        float dilation=.206+.028*cos(t*2.74)+.087*exp(-abs(phase-.37)*13.);
        float sensitivity=1.+.21*smoothstep(.03,.34,phase);
        vec2 pupil=iris+vec2(.064*sin(t*1.37),.038*cos(t*1.54));
        float constrict=length(pupil*vec2(1.52,.68))*sensitivity;
        float angle=atan(pupil.y,pupil.x+.00001);
        float strands=air(vec2(angle*23.+sin(13.*angle)*.83,z*2.7-t*.27));
        float twist=air(vec2(angle*54.+1.78*strands,z*4.+sin(angle*7.)*.48));
        float pigment=.32*strands+.68*twist;
        float radial=exp(-19.*abs(z-.41-.086*strands));
        float ciliary=stroke(z-.78-.049*strands,.016);
        vec3 pigmentColor=ramp(.09+.65*pigment+.17*radial)*(.34+.68*strands+.53*twist);
        col=mix(ink*.013,pigmentColor,smoothstep(dilation-.02,dilation+.016,constrict));
        col=mix(col,ink*.12,smoothstep(.68,.88,z));
        col+=mix(mid,tip,.52)*(.37*radial+.88*ciliary+.63*rim);
        col+=tip*(1.1*stroke(z-.902,.012)+.5*stroke(constrict-dilation-.041,.012));
        vec2 gleam=iris+vec2(.31+.054*sin(t*.71),-.27);
        col+=tip*2.47*exp(-76.*dot(gleam,gleam));
        col+=tip*1.38*exp(-356.*dot(gleam-vec2(.17,.13),gleam-vec2(.17,.13)));
        alpha=.989;
      `

function vortex(detail){
  return `
        // Analytic ray intersections within the orb. Each spiral shell
        // revolves around a separate axis behind the turbulent glass.
        vec2 eye0=coord.zw;
        float chord=sqrt(max(0.,1.-dot(eye0,eye0)));
        float transmission=1.;
        vec3 light=vec3(0.);
        for(int i=0;i<${detail>.7?9:5};i++){
          float along=(float(i)+.5)/${detail>.7?'9.':'5.'};
          vec3 here=vec3(eye0,chord*(1.-2.*along));
          here.xz=rot(.68*t+seedPhase)*here.xz;
          here.xy=rot(.39*t)*here.xy;
          float d=length(here);
          float theta=atan(here.y,here.x+.0001);
          float vortex=abs(here.z+.22*sin(3.*theta+9.4*d+t*2.37)*d-.037*sin(theta*17.-t));
          float shock=exp(-23.*vortex)*smoothstep(.15,.43,d)*(1.-smoothstep(.78,.96,d));
          float stellar=exp(-64.*d*d)+.43*exp(-12.*abs(d-.19));
          light+=transmission*(tip*stellar*1.38+mid*shock*.93);
          transmission*=1.-.52*shock;
        }
        col=col*(.19+.49*rim)+light*.96+tip*stroke(length(eye0)-.89,.014);
        `
}

function glass(is,detail){
  return `
        float r=energy*.47+fine*.32+.31*rim;
        float sheet=exp(-19.*abs(energy-.52));
        float mist=air(q*vec2(8.,4.)+fine*.61+vec2(.13*t,-.26*t));
        col=ramp(r+.15*sheet)*(.27+.91*sheet+.61*rim+.37*release+.32*mist);
        col+=tip*pow(rim,2.38)*1.13;
        ${is(7)?vortex(detail):''}

        alpha=.71+.29*rim;
      `
}

export function empowerSphere(draw,{is,detail}){
  if(!is(6,7,12,14))return
  const radius=is(6)?2.09:is(12)?.82:is(14)?.47:1.04
  const height=glslFloat(is(6,14)?2.19:is(12)?2.84:2.63)
  const surface=is(6)?honeycomb:is(12)?iris:glass(is,detail)
  draw('sfera',1,5,`
    pos=position*${glslFloat(radius)}*launch*(1.+.037*sin(4.3*t));
    pos.xz=rot(t*.36)*pos.xz;
    pos.y+=${height};
    vec3 n=normalize(vec3(.000001)+normalMatrix*(pos-vec3(0.,${height},0.)));
    coord=vec4(uv,n.xy);
    life=vec4(1.,n.z,a,d);
  `,`
    float rim=pow(1.-sat(life.y),1.92);
    float energy=air(q*vec2(12.,7.)-vec2(t*.67,.21*t));
    float fine=air(q*vec2(41.,26.)+energy*3.1+t*.18);
    ${surface}
  `,{sphere:true,add:false})
}
