// One draw in score order. Limit shader permutations to the seven combinations
// of procedural disks, line art and thermal effects. Script shares the seal branch.
const DISK=1,LINE=2,HEAT=4

const maskVertexOf=(air='')=>`${air}
    void main(){
      float q=age(at1.xy),strength=dt(q);
      if(strength<.001){gl_Position=vec4(3.,3.,3.,1.);return;}
      float type=at1.z;
      float radius=at0.w*(.14+.86*(1.-pow(1.-smoothstep(.0,.64,q),3.)));
      vec3 p=at0.xyz;
      if(type==13.)radius*=.8+q;
      if(type==15.)radius=at0.w*(.14+.86*(1.-pow(1.-q,3.8)));
      if(type==2.)p.y+=.24*sin(q*TAU);
      if(type==3.)p.y+=.47*sin(q*TAU);
      p.xz+=wind*.02*q;${air&&'\n      if(type<1.5||type==3.||type>6.5&&type<10.5)p=heart(p,at1.x);'}
      vec2 uv=position.xy;
      if(type==14.){
        uv=rot(at2.y)*uv;
        p.xz+=wind*.08*q;
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      if(type==5.||at2.x>.5){
        p.xz+=rot(q*3.14*(.4+at2.y))*uv*radius;
        mv=modelViewMatrix*vec4(p,1.);
      }else mv.xy+=uv*radius*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      uv0=position.xy;
      vt=vec4(q,strength,type,at1.w);
    }`
export const maskVertex=maskVertexOf()
// A sun, a star or a pearl between two wings is their body: it goes up and down
// with every stroke.
export const ridingMask=maskVertexOf

const cases=[
  ['sun',DISK,`if(key<.5){
        float sphere=1.-smoothstep(.53,.61,d+.09*(b-.5));
        float flares=exp(-abs(d-.54+.19*(b-.5))*6.)*(.44+f);
        v=sphere*(.31+.46*b+.56*glow)+flares*.34;
        m=sphere+flares;hot=1.36*glow+flares*.44;
      }`],
  ['void',DISK,`if(key<1.5){
        float event=.34+.048*sin(t*3.);
        vec2 uv=rot(1.65/(d+.16)-t)*p;
        float disk=silk(vec2(uv.x*2.,uv.y*13.));
        float curve=exp(-8.*abs(d-event));
        m=curve+disk*glow*.91;hot=.51*band(d-event,.015);
        v=curve*(.34+.43*disk)+.21*disk;
        opaque=1.-smoothstep(event-.025,event,d);
      }`],
  ['clock',LINE,`if(key<2.5){
        float marks=band(sin(a*30.),.14)*step(.699,d)*step(d,.764);
        vec2 h=rot(t*3.73)*p,g=rot(t*.73)*p;
        float hands=band(h.x,.009)*step(.0,h.y)*step(h.y,.64)+band(g.x,.02)*step(.0,g.y)*step(g.y,.42);
        m=marks+band(d-.79,.009)+band(d-.65,.003)+hands;
        v=.36+.36*m;hot=.42*hands+.14*marks;
      }`],
  ['pearl',LINE,`if(key<3.5){
        float rim=exp(-abs(d-.52)*23.);
        v=.18+.74*glow+.56*rim;
        m=smoothstep(.0,.26,.68-d)+rim;
        hot=pow(max(0.,1.-length(p-vec2(-.21,.26))),18.)*2.;
      }`],
  ['veil',DISK,`if(key<4.5){
        m=1.9*pow(max(.0,b*1.12-.12),1.5)*(1.-d);
        v=b*.62+.25*f;
        hot=.42*pow(hash(floor(p*81.)),132.);
      }`],
  ['seal',LINE,`if(key<5.5||key>11.5&&key<12.5){
        float s=a+t*inscription.y;
        float rings=band(d-.81,.006)+band(d-.72,.003)+band(d-.57,.012)+band(d-.39,.004);
        vec2 tile=vec2(fract(s*5.73)-.5,(d-.655)*16.);
        float runes=band(abs(tile.x)+.31*abs(tile.y)-.23,.037)*step(abs(tile.y),.7);
        float star=band(d-(.3+.14*cos(s*inscription.x)),.007);
        float bars=band(sin(6.*s),.024)*step(.44,d)*step(d,.81);
        m=rings+runes+star+bars;
        if(key==12.){
          float arc=a-t*.61;
          float span=fract(arc*3.82)-.5;
          float code=floor(arc*3.82)+inscription.z;
          vec2 letter=vec2(span,(d-.897)*5.8);
          float serif=band(abs(letter.x+.22)+.38*letter.y,.049);
          float base=band(letter.y-.21*sin(code*7.),.041)*step(abs(letter.x),.24);
          float diagonal=band(letter.y+sin(7.*code)*letter.x,.044)*step(abs(letter.x),.23);
          m+=(serif+base+diagonal)*step(abs(letter.y),.29)*step(abs(letter.x),.34);
          if(lod<2.){
            float polarAngle=a+t*inscription.y*.73;
            float center=cos(polarAngle*inscription.x);
            float art=band(d-(.237+.162*center),.004)*step(.15,d);
            float orbit=exp(-abs(d-.873)*44.)*pow(max(0.,cos(polarAngle*3.)),14.);
            m+=.72*art+.51*orbit;
          }
          m+=band(d-.959,.002)+band(d-.982,.004)*step(.3,cos(arc*24.));
        }
        v=.32+.57*m;hot=m*.49;
      }`],
  ['gate',DISK,`if(key<6.5){
        float depth=1./(.23+d);
        float tunnel=pow(max(.0,sin(8.*depth+chrono*5.+.36*b)),13.);
        float r=pow(.5+.5*cos(a*9.+depth*.38-chrono*.69),6.);
        v=.17+(.42*r+.56*tunnel)*d;
        m=(.46+.34*tunnel+.32*r)*(1.-smoothstep(.54,.91,d));
        hot=.57*band(d-.72,.012);
        opaque=.63*(1.-smoothstep(.01,.67,d));
      }`],
  ['eye',DISK,`if(key<7.5){
        float lid=length(p*vec2(1.,2.52))+.26*abs(p.x*p.y);
        v=.4+.5*smoothstep(.04,.31,d)+.2*b;
        m=band(lid-.85,.019)+band(d-.27,.021)+.56*(1.-smoothstep(.18,.28,d));
        opaque=1.-smoothstep(.07,.1,abs(p.x)+p.y*p.y);
        hot=1.4*band(d-.26,.006);
      }`],
  ['heal',DISK,`if(key<8.5){
        float c=min(max(abs(p.x)-.12,abs(p.y)-.52),max(abs(p.y)-.12,abs(p.x)-.5));
        m=1.-smoothstep(.0,.027,c)+.29*exp(-abs(c)*7.);
        v=.33+.43*b+.41*glow;
        hot=band(c,.009)*1.13;
      }`],
  ['star',LINE,`if(key<9.5){
        float ray=exp(-abs(p.x*p.y)*101.)*(1.-d);
        v=.5+.46*ray;m=.4*glow+ray;hot=2.1*pow(glow,2.)+ray;
      }`],
  ['lune',DISK,`if(key<10.5){
        float moon=max(d-.71,.636-length(p-vec2(.28,.11)));
        m=1.-smoothstep(.0,.032,moon);
        v=.26+.43*b+.37*d;hot=.94*band(moon,.009);
      }`],
  ['glyph',LINE,`if(key<11.5){
        vec2 u=rot(-t*.51)*p;
        float a0=abs(max(abs(u.x),abs(u.y))-.46);
        float b0=abs(abs(p.x)+abs(p.y)-.67);
        m=band(a0,.009)+band(b0,.011)+band(d-.72,.005)+band(d-.31,.016);
        m+=step(.44,d)*step(d,.66)*band(sin(a*8.+t),.054);
        v=.36+.38*m;hot=.54*m;
      }`],
  ['script',LINE,''],
  ['detonate',HEAT,`if(key<13.5){
        vec2 fil=rot(.36*b-.19*f)*p;
        float soot=silk(fil*(11.7-q*5.2)+f*.87+vec2(0.,-q*2.6));
        float breaking=lod<2.?n(fil*34.68+vec2(soot*2.,-q*5.3)):.5;
        float d0=d+.42*(b-.5)+.21*(f-.5)+.15*(soot-.5)+.081*(breaking-.5);
        float shell=exp(-abs(d0-.71*q-.13)*13.);
        float embers=smoothstep(.35,.68,soot+.4*f-.17);
        v=.1+.68*pow(max(.0,1.-d0),1.33)+.24*embers;
        m=(1.-smoothstep(.39,.91,d0))*(.65+.5*f);
        opaque=smoothstep(.33,.86,q)*smoothstep(.43,.69,soot+.17*f)*(1.-smoothstep(.53,.89,d0));
        hot=(.37+1.17*embers)*shell+(.36+.72*(1.-q))*glow;
      }else{
        vec2 plume=vec2(p.x*3.1,p.y*1.6-t*2.);
        float heat=silk(plume+vec2(f*.26,0.));
        float tongues=silk(plume*vec2(4.,1.4)+heat*.67);
        if(lod<2.){
          float curls=n(plume*vec2(8.7,2.1)+vec2(tongues,heat)*2.8);
          tongues+=.24*(curls-.5);
          heat+=.12*(tongues-.5);
        }
        float w=abs(p.x+(heat-.5)*.81)+.42*(p.y+.39)-.33*(tongues-.5);
        m=(1.-smoothstep(.36,.64,w))*(1.-smoothstep(.66,.95,d));
        v=(.18+.48*heat+.32*tongues)*(1.-.67*w);
        hot=smoothstep(.43,.88,v)*.41*m;
        m*=.49+.54*heat;
        glow*=.19;
      }`],
] as const
export const glyphOps=Object.freeze(cases.map(([name])=>name))

const impact=`      if(key>14.5){
        float flow=silk(p*8.6+vec2(t*.67,k*87.));
        float r=d+.15*(flow-.5);
        float shock=exp(-abs(r-.76)*29.);
        float halo=exp(-abs(d-.68)*6.8);
        float dust=smoothstep(.28,.65,flow)*halo;
        float scatter=.27+.61*pow(abs(sin(a*12.+flow+t*.53)),8.);
        float hot=shock*(.47+flow)+.41*dust+scatter*band(r-.61,.014);
        vec3 col=grade(.27+.39*hot+.19*flow);
        gl_FragColor=vec4(col*(.66+.85*hot),vt.y*sat(hot+dust*.28)*(1.-smoothstep(.55,1.,q))*(1.-smoothstep(.76,1.,d)));
      }else{
`
const fields=`      vec2 st=rot(.36*t)*p;
      float b=silk(3.7*st+vec2(t*.28,jitter));
      float f=silk(17.*p+vec2(-.61*t,k*93.));
`

function fragment(active){
  const branches=cases.filter(([,family,body])=>(active&family)&&body)
    .map(([,,body])=>body).join('else ')
  return `
    void main(){
      vec2 p=uv0;
      float q=vt.x,t=chrono,d=length(p),a=atan(p.y,p.x+.00001),key=vt.z,k=vt.w;
      if(d>1.)discard;
${active&HEAT?impact:''}${active&(DISK|HEAT)?fields:''}      float v=.0,m=.0,hot=.0,opaque=.0;
      float glow=pow(1.-d,2.);
      ${branches}
      vec3 col=grade(v+.22*hot)*(.87+hot)+light*hot*.6;
      float alpha=sat(m+.14*glow+hot)*vt.y;
      if(style>2.5)alpha=smoothstep(.2,.22,alpha);
      gl_FragColor=vec4(mix(col,dark*.06,opaque),sat(alpha+opaque*vt.y));
      ${active&HEAT?'}':''}
    }`
}

const variants=[]
export function maskFragment(items){
  // at1.z of each instance is the shape key. Plumes (14) and impacts (15)
  // are emitted independently of glyphOps by the score compiler.
  let active=0
  for(let i=6;i<items.length;i+=12){
    const key=items[i]
    active|=key>=14?HEAT:cases[key][1]
  }
  return variants[active]??=fragment(active)
}
