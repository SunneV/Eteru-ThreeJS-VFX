import {sculpt} from './reliquary.js'
import * as T from 'three'
import {relic} from './relic.js'

export function empowerCatalog(){
  const blessings=[
    ["Blessing","Sacred halos surround the character as sparks drift downward",1,5.6],
    ["Battle rage","An attack boost tears through the aura in vertical claws of energy",0,2.1],
    ["Haste","Speed trails coil around the legs and lift away from the ground",1,2.72],
    ["Sacred seal","A rotating seal strengthens defenses and sends out a wave of runes",0,3.8],
    ["Regeneration","Healing opens a bloom of translucent petals and releases health symbols",1,4.6],
    ["Weapon infusion","A luminous blade rises above the ground as energy coils around its edge",0,3.3],
    ["Enchanted armor","A protective barrier forms from interlocking hexagonal plates",1,6.2],
    ["Power orb","A charged attack gathers particles into an unstable sphere ringed by orbits",1,3.8],
    ["Ascension","An awakening unfurls wings of luminous feathers",0,4.3],
    ["Giant strength","A surge of strength lifts a crown of long crystals out of the earth",0,3.23],
    ["Resistance","A ring of moving shields protects against debuffs",1,5.28],
    ["Shadow step","Twin bands of energy twist into a helix to enhance evasion",1,3.7],
    ["Hawk sight","A great magical eye opens with a radiant iris as the senses sharpen",0,3.4],
    ["Focus","Meditation aligns concentric diamonds in a precise mandala",1,5.42],
    ["Life steal","A vampiric healing spell draws essence inward through branching veins",0,2.94]
  ]
  const materials=[
    ["Light","amber","amber light surrounds a golden core and white flashes","b55313 ffb735 fff2b4"],
    ["Fire","embers","hot reds blend into orange sparks and yellow edges","8d120b ff5115 ffd586"],
    ["Ice","frost","deep blue, glassy turquoise and snowy white glints","134589 30bded d8ffff"],
    ["Nature","jade","cool emerald light gives way to lime-colored motes","0b624d 2fdc83 e9ffa0"],
    ["Arcane","amethyst","arcane purple leaves a lilac trail with pink highlights","431186 9355f5 ffd1fc"],
    ["Blood","crimson","wine-dark shadows frame crimson light and a pink glow","690834 e51750 ffae98"],
    ["Lightning","storm","cobalt arcs break into electric blue and white discharges","1b2b86 5673ff d9ffff"],
    ["Cosmos","eclipse","indigo and vivid magenta contrast with cyan highlights","20144f d53aae 72f2fa"]
  ]
  const rows=[]
  blessings.forEach(([label,desc,sustain,span],i)=>materials.forEach(([element,tag,trait,palette],j)=>{
    const variant=i*8+j
    rows.push({id:2581+variant,kind:'empower',cat:'buffs-auras',short:label+' · '+tag,name:desc+'. '+trait[0].toUpperCase()+trait.slice(1)+'.',
      colors:palette.split(' ').map(x=>'#'+x),mods:[],size:1,energy:1,duration:+(span*[1,.84,1.08,1.17,1.09,.9,.78,1.16][j]).toFixed(2),
      loop:!!sustain,variant,scaleTag:[3,8,9].includes(i)?'epic':'medium',element,palette:tag,inspiration:'Buffs'})
  }))
  return rows
}

export function empower(group,r){
  const index=Number.isInteger(r.variant)?r.variant:r.id-2581
  const family=Math.floor(index/8),material=index%8,is=(...n)=>n.includes(family)
  const cinematic=r.style==='cinematic',natural=r.style==='natural',toon=r.style==='toon',paint=r.style==='stylized'
  const duration=Math.max(.08,r.duration||3)
  const detail=[1,.84,.59,.41][r.lod]??1
  const amount=Math.max(.15,Math.min(2.2,r.density??1))
  const number=x=>Number(x).toFixed(4)
  let stream=((r.seed??r.id)^Math.imul(index+19,16199))>>>0
  const rand=()=>((stream=Math.imul(stream,1664525)+1013904223>>>0)/4294967296)
  const val=value=>({value})
  const [ink,mid,tip]=r.colors.map(c=>val(new T.Color(c)))
  const uniforms={ink,mid,tip,wind:val(new T.Vector2()),tempo:val(0),phase:val(.4),gain:val(1),launch:val(1),
    style:val(cinematic?0:natural?1:paint?2:3),force:val(r.turbulence??1),element:val(material),seedPhase:val(rand()*6.28),release:val(0)}
  const shared=`
    uniform vec3 ink,mid,tip;
    uniform vec2 wind;
    uniform float tempo,phase,gain,launch,style,force,element,seedPhase,release;
    const float tau=6.28318530718;
    const float pi=3.14159265359;
    varying vec4 life,coord;
    float sat(float x){return clamp(x,0.,1.);}
    vec2 polar(float a){return vec2(cos(a),sin(a));}
    mat2 roll(float v){vec2 s=polar(v);return mat2(s.x,s.y,-s.y,s.x);}
    float hash(float p){return fract(sin(p*31.73+1.79)*37453.825);}
    float random2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float air(vec2 q){
      vec2 i=floor(q),p=fract(q);p=p*p*(3.-2.*p);
      return mix(mix(random2(i),random2(i+vec2(1.,0.)),p.x),
        mix(random2(i+vec2(.0,1.)),random2(i+vec2(1.)),p.x),p.y);
    }
    vec3 ramp(float x){
      float a=sat(x);
      return mix(mix(ink,mid,smoothstep(.02,.57,a)),tip,smoothstep(.53,1.08,a));
    }
  `
  function draw(label,count,order,vertex,fragment,{divisions=1,add=true,sphere=false}={}){
    const geometry=new T.InstancedBufferGeometry().copy(sphere?
      new T.SphereGeometry(1,Math.ceil(72*detail),Math.ceil(48*detail)):
      new T.PlaneGeometry(2,2,divisions,1))
    count=Math.max(1,Math.round(count))
    geometry.instanceCount=count
    const seeds=new Float32Array(count*4),samples=new Float32Array(count*4)
    for(let i=0;i<count;i++){
      seeds.set([rand(),rand(),rand(),rand()],i*4)
      samples.set([rand(),rand(),i/count,i],i*4)
    }
    geometry.setAttribute('jitter',new T.InstancedBufferAttribute(seeds,4))
    geometry.setAttribute('samples',new T.InstancedBufferAttribute(samples,4))
    const mat=new T.ShaderMaterial({
      uniforms,transparent:true,side:sphere?T.FrontSide:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      blending:add&&!toon?T.AdditiveBlending:T.NormalBlending,
      vertexShader:shared+`
        attribute vec4 jitter,samples;
        void main(){
          float t=tempo,a=jitter.x,b=jitter.y,c=jitter.z,d=jitter.w;
          float e=samples.x,f=samples.y,i=samples.z,j=samples.w;
          float u=uv.x,w=position.y;
          float delta=tau*i,point=phase;
          float zoom=length(modelViewMatrix[0].xyz);
          vec3 pos=vec3(0.);
          vec2 offset=vec2(0.);
          coord=vec4(position.xy,a,b);
          life=vec4(1.,u,w,d);
          ${vertex}
          vec4 mv=modelViewMatrix*vec4(pos,1.);
          mv.xy+=offset*zoom;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:shared+`
        float stroke(float x,float width){float aa=max(fwidth(x)*.62,.00045);return 1.-smoothstep(width-aa,width+aa,abs(x));}
        void main(){
          float t=tempo,alpha=0.;
          vec2 q=coord.xy;
          vec3 col=vec3(0.);
          ${fragment}
          alpha=sat(alpha*life.x*gain);
          if(alpha<.001)discard;
          if(style==3.){
            alpha=mix(alpha,floor(alpha*5.+.45)*.2,smoothstep(.06,.22,alpha));
            col=mix(ink,floor(col*5.+.56)*.2,.95);
          }
          if(style==1.){
            col=mix(col,vec3(dot(col,vec3(.27,.62,.11))),.23);
            col*=.67;
          }
          gl_FragColor=vec4(max(col,vec3(0.)),alpha);
          #include <colorspace_fragment>
        }`
    })
    const obj=new T.Mesh(geometry,mat)
    obj.frustumCulled=false;obj.renderOrder=order;obj.name='Wzmocnienie · '+label
    group.add(obj)
  }

  // Polar engraving. All decorative rings, orbit marks and radial ticks
  // are filtered analytically so detail survives orbital camera movement.
  const sides=[6,5,3,8,8,4,6,3,12,7,9,2,16,8,5][family]
  const radius=[2.19,2.62,2.41,2.99,2.1,2.15,2.57,2.38,2.91,2.94,2.37,2.22,2.12,2.23,2.63][family]
  draw('seal',1,3,`
    float reach=.22+.78*launch;
    pos=vec3(position.x,0.,position.y)*${number(radius)}*reach;
    pos.y=.042;
    ${is(3)?'pos.yz=roll(-1.33)*pos.yz;pos.y+=2.99;':''}
    ${is(13)?'pos.yz=roll(-1.49)*pos.yz;pos.y+=2.64;':''}
    ${is(12)?'pos.yz=roll(-1.56)*pos.yz;pos.y+=2.84;':''}
  `,`
    float r=length(q);
    if(r>1.)discard;
    float a=atan(q.y,q.x);
    float sides=${number(sides)};
    float x=(a+.21*t)/tau*sides;
    float sector=(fract(x+.5)-.5)*tau/sides;
    vec2 square=roll(-sector)*vec2(r,0.);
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

  // Each family has a complete parametric spatial curve. A second sample
  // defines the local ribbon tangent for stable perspective widths.
  const curves=[
    `float band=floor(j/3.);
      float phi=tau*x+delta+t*.48;
      p.xz=polar(phi)*(1.77-.22*band);
      p.y=.81+band*1.38+.17*sin(t*2.48+band);
      p.y+=.23*sin(phi+band*2.1);
      width=.069+.019*band;`,
    `float u0=fract(t*.61+a);
      float phi=delta+x*.84+.22*t;
      p.xz=polar(phi)*(.41+1.83*(1.-x)*(1.-x)+.18*b);
      p.y=.082+x*(3.52+1.76*d);
      p.xz+=polar(11.*x+delta+t*2.)*x*.14*force;
      width=(.42+.41*c)*pow(1.-x,.64)*(.75+.25*cos(6.52*t+delta));`,
    `float phi=delta+4.18*x+t*2.93;
      p.xz=polar(phi)*(1.93-.54*x+.18*sin(3.*phi));
      p.y=.13+2.86*x+.39*b;
      p.y+=.23*sin(phi-t*1.59);
      width=.18+.24*b;`,
    `float angle=delta+t*.21;
      p=vec3(roll(angle)*vec2(.46+1.97*x,.36*sin(x*pi)),.08*sin(x*tau));
      p.y+=2.99;
      width=.21+.08*b;`,
    null, // Regeneration uses closed petals from reliquary.js.
    `float phi=x*7.58+t*1.42+delta;
      p.xz=polar(phi)*(.46+.74*sin(x*pi));
      p.y=.16+4.62*x;
      width=.041+.052*d;`,
    `float phi=delta+x*tau+t*.37;
      p.xz=polar(phi)*2.12;
      p.y=.0;
      p.xy=roll((j-1.)*.89)*p.xy;
      p.xz=roll(t*.41)*p.xz;
      p.y+=2.19;
      width=.067;`,
    `float phi=delta+x*tau+t*1.17;
      p.xz=polar(phi)*(1.88+.23*sin(t+j));
      p.y=.0;
      p.xy=roll(j*.78+sin(t*.72)*.43)*p.xy;
      p.xz=roll(.51*t)*p.xz;
      p.y+=2.63;
      width=.053+.098*d;`,
    `float side=mod(j,2.)<.5?-1.:1.;
      float row=floor(j*.5);
      float layer=row<13.?0.:row<23.?1.:2.;
      float k=row<13.?row/12.:row<23.?(row-13.)/9.:(row-23.)/5.;
      float span=1.-.245*layer;
      float unfurl=smoothstep(.09*k,.46+.09*k,phase);
      float fall=.25+.75*unfurl;
      float edge=(1.68+2.49*pow(k,.81)+.13*d)*span;
      float plume=(.56+.61*k)*sin(x*pi);
      float arc=sin(k*pi*.89);
      float start=1.77+1.62*arc+.88*k+.24*layer;
      p.x=side*((.078+(.56+.58*k)*arc)+edge*x*fall-.52*x*x*(1.-k));
      p.y=start+plume*(.55+.28*layer)+x*(-1.38+2.43*k)*span;
      p.y-=.53*sin(pi*x)*(.56-k);
      p.y+=.46*sin(2.4*t+k*2.6+.58*layer)*x*x;
      p.z=-.49*x*x+.59*sin(k*2.31)+.17*layer+.36*cos(2.3*t)*x;
      p.z+=.45*layer*(1.-x)-.31*k;
      width=(.28+.18*k)*span*(1.-.43*x);`,
    null, null, // Crystals and curved shields are entirely sculpted.
    `float phi=tau*1.64*x+t*1.38+floor(j*.5)*pi;
      p.xz=polar(phi)*(.47+1.08*sin(pi*x)+.12*mod(j,2.));
      p.y=.096+4.68*x;
      width=.21;`,
    `float signY=mod(j,2.)<.5?-1.:1.;
      p.x=(x-.5)*4.85;
      p.y=2.84+signY*sin(pi*x)*(1.08+.17*floor(j*.5));
      p.z=.39*sin(pi*x);
      width=.12+.08*b;`,
    `float v=4.*x;
      float layer=floor(j/2.)+1.;
      p.xy=roll(t*(mod(j,2.)<.5?1.:-1.)*.61+delta)*mix(polar(floor(v)*pi*.5),polar((floor(v)+1.)*pi*.5),fract(v))*(.36+.41*layer);
      p.y+=2.64;
      p.z=.13*cos(4.*tau*x)+.19*layer;
      width=.071;`,
    `float phi=delta+x*x*6.67+t*.67;
      p.xz=polar(phi)*(2.21*(1.-x)+.46*sin(x*3.13));
      p.xz+=polar(29.*x+delta+t)*.12*(1.-x);
      p.y=.029+2.22*x+.18*sin(t*1.8*x+delta);
      width=.083+.12*d;`
  ]
  const strands=[9,14,7,16,13,3,3,5,58,12,10,4,4,8,15][family]
  sculpt(group,uniforms,family,r.lod)
  if(curves[family])draw('pasma',strands,7,`
    vec3 p=vec3(0.),prevPoint=vec3(0.);
    float width=.11;
    for(int ph=0;ph<2;ph++){
      float x=ph==0?max(0.,u-.003):min(1.,u+.003);
      p=vec3(0.);
      ${curves[family]}
      float lift=sin(pi*x);
      float drift=.024*force*p.y*p.y;
      p.xz+=wind*.017*lift*p.y;
      if(element==6.)p+=lift*vec3(sin(147.*x+j),cos(89.*x+t*17.),sin(121.*x-t*12.))*.038;
      if(element==1.)p.y+=.083*sin(14.*x-t*9.+delta)*lift;
      if(element==3.)p.xz+=.12*polar(t*1.41+4.*x+delta)*lift;
      if(style==2.)p.xz+=.24*polar(t+delta+x*4.)*lift;
      if(style==1.)p.y+=.12*sin(4.21*t+delta+6.32*x)*lift;
      p.xz*=.15+.85*launch;
      p.y*=.32+.68*launch;
      if(ph==0)prevPoint=p;
    }
    vec2 tangent=(mat3(modelViewMatrix)*(p-prevPoint)).xy;
    vec2 side=vec2(-tangent.y,tangent.x)/max(.00017,length(tangent));
    float shrink=${is(8)?'pow(max(.0,sin(pi*u)),.37)':is(0,6,7,13)?'1.':'pow(max(0.,sin(pi*u)),.63)'};
    if(style==2.)width*=1.53;
    if(style==3.)width*=1.47;
    pos=mix(p,prevPoint,.5);
    offset=side*w*width*shrink*launch;
    life=vec4(${is(0,1,2,3,6,7,11,13,14)?'.39':'1.'},u,w,a);
    coord=vec4(delta,b,c,j);
  `,`
    float u=life.y,w=life.z,h=life.w;
    float g=abs(w);
    float hair=air(vec2(u*19.7-t*1.36,w*3.4+coord.x));
    float threads=air(vec2(u*8.46+t*1.38,w*14.37+h));
    float streak=exp(-27.*abs(fract(u-t*.51-h+.5)-.5));
    float flow=w+.098*(hair-.5)+.028*sin(21.*u+t*.91);
    float edge=1.-smoothstep(.68,1.,abs(flow));
    float core=exp(-flow*flow*26.);
    float line=stroke(flow-.49+.046*threads,.031);
    float strand=stroke(flow+.38+.09*hair,.019);
    float fine=.065/(.065+fwidth(w));
    float striation=.38+.61*threads+.24*hair;
    ${is(8)?'core+=.69*exp(-abs(g-.71)*37.);':''}
    alpha=(.63*core+.34*striation+.34*streak)*edge;
    if(style==1.)alpha*=.76+.4*(hair-.53);
    if(style==2.)alpha=edge*(.38+.63*smoothstep(.36,.63,threads));
    if(style==3.)alpha=stroke(g,.84);
    else alpha+=fine*(line*.41+strand*.24)*edge;
    col=ramp(.29+.47*core+.2*hair+.26*streak)*(.79+1.31*core+.49*striation+release);
    col+=tip*(line*.47+strand*.21)*fine*(.68+.46*streak);
    if(style==3.)col=mix(mix(ink,mid,stroke(g,.67)),tip,stroke(g,.29));
    if(style==2.)col=ramp(.31+.52*threads+.32*core)*1.76;
    ${is(0,6,7,11,13)?`
    float window=.52+.48*sin(6.28318*u+coord.x*1.41+t*1.32);
    col*=.51+.31*window;
    alpha*=.77+.22*window;
    `:''}
    ${is(8)?`
    // The central shaft and barbs have different anisotropic highlights.
    // Split each vane into short groups so the tip looks like down.
    float row=floor(coord.w*.5);
    float layer=row<13.?0.:row<23.?1.:2.;
    float bend=abs(w+.06*sin(pi*u+coord.y*4.));
    float joints=u*19.-bend*(1.68-u)+.073*hair+.21*coord.y;
    float part=fract(joints)-.5;
    float gap=1.-smoothstep(.02,.031+.63*fwidth(joints),abs(part));
    float notch=smoothstep(.11,.91,bend)*gap*smoothstep(.32,.68,hair);
    float barbs=.5+.5*cos(joints*19.);
    float quill=stroke(w+.04*sin(pi*u),.031+.041*(1.-u));
    float sheen=pow(max(.0,sin(u*5.7+row*.36-t*2.39)),4.);
    float sideLight=.5+.5*sign(w);
    float outer=1.-smoothstep(.64,.99,bend+.28*notch+.071*(threads-.5));
    float gilding=stroke(bend-.72-.07*(hair-.5),.041);
    float ivory=smoothstep(.57,.98,u);
    vec3 pearl=mix(ink*.26,mid,.13+.24*sideLight+.17*threads+.087*barbs);
    pearl=mix(pearl,tip,.06+.21*sheen+.31*ivory);
    pearl*=.59+.26*hair+.39*sheen+.16*layer;
    col=pearl+tip*(1.51*quill+.96*gilding+ivory*1.07)*(.71+.5*streak+.36*sheen);
    alpha=outer*(.76+.15*sideLight+.26*sheen)*(1.-.76*notch);
    alpha+=gilding*.22;
    `:''}
  `,{divisions:Math.max(28,Math.ceil((toon?65:cinematic?124:91)*detail)),add:!is(8)})
  if(is(6,7,12,14)){
    const radius=is(6)?2.09:is(12)?.82:is(14)?.47:1.04
    draw('sfera',1,5,`
      pos=position*${number(radius)}*launch*(1.+.037*sin(4.3*t));
      pos.xz=roll(t*.36)*pos.xz;
      pos.y+=${number(is(6)?2.19:is(12)?2.84:is(14)?2.19:2.63)};
      vec3 n=normalize(vec3(.000001)+normalMatrix*(pos-vec3(0.,${number(is(6)?2.19:is(12)?2.84:is(14)?2.19:2.63)},0.)));
      coord=vec4(uv,n.xy);
      life=vec4(1.,n.z,a,d);
    `,`
      float rim=pow(1.-sat(life.y),1.92);
      float energy=air(q*vec2(12.,7.)-vec2(t*.67,.21*t));
      float fine=air(q*vec2(41.,26.)+energy*3.1+t*.18);
      ${is(6)?`
        vec2 hex=q*vec2(18.,10.);
        vec2 cell=vec2(1.,1.732);
        vec2 a=mod(hex,cell)-.5*cell;
        vec2 b=mod(hex+.5*cell,cell)-.5*cell;
        vec2 v=abs(dot(a,a)<dot(b,b)?a:b);
        float h=max(dot(v,vec2(.5,.866)),v.x);
        float line=stroke(h-.469,.019);
        col=ramp(.31+.48*line+.36*rim+.17*energy)*(1.12+rim+release);
        alpha=.061+.57*line+.64*rim+.11*energy;
      `:is(12)?`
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
      `:`
        float r=energy*.47+fine*.32+.31*rim;
        float sheet=exp(-19.*abs(energy-.52));
        float mist=air(q*vec2(8.,4.)+fine*.61+vec2(.13*t,-.26*t));
        col=ramp(r+.15*sheet)*(.27+.91*sheet+.61*rim+.37*release+.32*mist);
        col+=tip*pow(rim,2.38)*1.13;
        ${is(7)?`
        // Analytic ray intersections within the orb. Each spiral shell
        // revolves around a separate axis behind the turbulent glass.
        vec2 eye0=coord.zw;
        float chord=sqrt(max(0.,1.-dot(eye0,eye0)));
        float transmission=1.;
        vec3 light=vec3(0.);
        for(int i=0;i<${detail>.7?9:5};i++){
          float along=(float(i)+.5)/${detail>.7?'9.':'5.'};
          vec3 here=vec3(eye0,chord*(1.-2.*along));
          here.xz=roll(.68*t+seedPhase)*here.xz;
          here.xy=roll(.39*t)*here.xy;
          float d=length(here);
          float theta=atan(here.y,here.x+.0001);
          float vortex=abs(here.z+.22*sin(3.*theta+9.4*d+t*2.37)*d-.037*sin(theta*17.-t));
          float shock=exp(-23.*vortex)*smoothstep(.15,.43,d)*(1.-smoothstep(.78,.96,d));
          float stellar=exp(-64.*d*d)+.43*exp(-12.*abs(d-.19));
          light+=transmission*(tip*stellar*1.38+mid*shock*.93);
          transmission*=1.-.52*shock;
        }
        col=col*(.19+.49*rim)+light*.96+tip*stroke(length(eye0)-.89,.014);
        `:''}

        alpha=.71+.29*rim;
      `}
    `,{sphere:true,add:false})
  }
  if(is(5))relic(group,uniforms,r.lod)

  // Different latitudes of the light field turn at independent speeds. Depth
  // is preserved when the camera moves across the shaft or below the seal.
  if(!toon){
    const upper=is(0,3,5,8,12,13)
    draw('diffused light',detail>.61?23:11,4,`
      float phi=delta+tempo*(.13+.036*d);
      float radius=(.39+b*1.41)*launch;
      float y=u*(${upper?'5.57+1.34*d':'2.41+1.36*d'});
      float arc=(.16+.38*c)*sin(3.14159*u);
      vec2 axis=polar(phi+.23*sin(u*3.1+t*.47+delta)*force);
      pos.y=.045+y;
      pos.xz=axis*(radius*(1.-.33*u)+arc*.69)+wind*.0091*y*y;
      pos.xz+=polar(phi+1.57)*w*(.19+.23*u+.38*d);
      life=vec4((.41+.36*sin(t*1.69+delta)+.27*c),u,w,a);
    `,`
      float h=life.y;
      float shaft=exp(-life.z*life.z*3.97)*(1.-smoothstep(.76,1.,abs(life.z)));
      float v0=air(vec2(life.z*4.3+life.w*214.,h*1.82-t*.37));
      float vapor=air(vec2(life.z*9.3+v0*1.76,h*3.46-t*.61+life.w*27.));
      float height=pow(max(0.,sin(pi*h)),.72);
      alpha=height*shaft*(.018+.12*vapor+.12*release)*smoothstep(.13,.74,v0);
      col=mix(mid,tip,smoothstep(.35,.99,v0)*.62)*(.57+.59*vapor);
    `,{divisions:detail>.61?16:9})
  }

  // Diffuse energy column and distant ghost light, kept separate from
  // hard ribbon highlights so low-bloom exports preserve the silhouette.
  draw('light',2,4,`
    float h=.49+.51*launch;
    pos.y=j<.5?2.16*h:.21;
    offset=position.xy*(j<.5?vec2(2.07,2.4):vec2(2.34,.38))*h;
    life=vec4(1.,j,a,b);
  `,`
    float y=length(q);
    float field=pow(max(.0,1.-y),2.6);
    float flare=exp(-abs(q.y)*41.)*exp(-abs(q.x)*3.2);
    alpha=.19*field+.19*release*flare;
    if(style==3.)alpha*=.26;
    col=mid*(.76+release);
  `)

  const power=is(1,2,8,14)?638:386
  const factor=cinematic?1:natural?.82:paint?.42:.23
  draw('particles',power*amount*factor*(r.quality==='eco'?.71:1),9,`
    float u0=fract(a+t*(.24+.32*d));
    float alpha=smoothstep(.0,.11,u0)*(1.-smoothstep(.72,1.,u0));
    float h=u0;
    float radius=.51+1.61*c;
    float angle=delta+u0*3.1+t*.83;
    ${is(0,3)?'h=1.-u0;':''}
    ${is(7,14)?'radius*=1.-u0;h=.12+u0*.39;':''}
    ${is(2,11)?'angle+=u0*5.8+t*1.68;radius=1.27+.79*b;':''}
    ${is(1,8,9)?'radius*=.69+phase*.91;':''}
    pos=vec3(0.,.042+4.89*h,0.);
    pos.xz=polar(angle)*radius*launch;
    pos.xz+=wind*(.11+.4*f)*u0*u0;
    pos.xz+=polar(14.*u0+delta)*.18*force;
    float scale=.014+.052*pow(e,5.);
    scale*=style>1.5?1.71:1.;
    float tail=style<1.6?(1.+d*4.71):1.;
    ${is(4)?'if(j<24.){tail=1.;scale=.114;}':''}
    offset=roll(.28*sin(delta+t))*position.xy*vec2(1.,tail)*scale;
    life=vec4(alpha,u0,j,c);
  `,`
    float r=length(q);
    float star=abs(q.x*q.y)*31.+r;
    float glint=1.-smoothstep(.31,.9,star);
    float body=length(q-vec2(0.,clamp(q.y,-.35,.2)));
    float center=.36*exp(-r*r*4.8)+.68*exp(-body*body*8.6);
    alpha=center+.46*glint;
    if(style==3.)alpha=step(abs(q.x)+abs(q.y),.69);
    if(style==2.)alpha=glint;
    ${is(4)?'if(life.z<24.)alpha=1.-smoothstep(.12,.27,min(abs(q.x),abs(q.y)));':''}
    col=ramp(.39+.61*life.w+.13*glint)*1.84;
  `)
  return (time,wx=0,wz=0)=>{
    const progress=Math.min(1,Math.max(0,time/duration))
    const smooth=x=>x*x*(3-2*x)
    const attack=smooth(Math.min(1,progress/.27))
    const decay=smooth(Math.min(1,(1-progress)/.23))
    const speed=[1,1.31,.84,.72,.95,1.19,1.58,.63][material]
    const t=time
    uniforms.tempo.value=t*speed
    uniforms.phase.value=r.loop?.5+.5*Math.sin(t*1.54):progress
    uniforms.gain.value=r.loop?1:smooth(Math.min(1,progress/.11))*decay
    uniforms.launch.value=r.loop?1:attack*(.65+.35*decay)
    uniforms.release.value=r.loop?.28+.25*Math.sin(t*4.72):1.66*Math.exp(-Math.abs(progress-.33)*15.)
    uniforms.wind.value.set(wx,wz)
    group.visible=uniforms.gain.value>0
  }
}
