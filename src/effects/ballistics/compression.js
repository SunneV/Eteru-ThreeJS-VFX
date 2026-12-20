import * as T from 'three'
import {hasTarget,shotPlan} from './plan.js'
import {clamp,localLoss} from '../../core/ballistics.js'

// Compute interference from the launch chart only once. Simultaneous hits
// should amplify a local blast without saturating its entire shield. Missing
// contacts never contribute to force, even on a seek behind the barrier.
export function impulseChart(s,flight){
  const guard=hasTarget(s),paths=guard?shotPlan(s):null
  return flight.map(p=>{
    const rest=guard?clamp(1-localLoss(paths,s,p.hit,p.uv[0],p.uv[1]),0,1):1
    let pressure=0
    for(const o of flight){
      if(o.passes||o===p||Math.abs(o.hit-p.hit)>=.288)continue
      const u=(o.hit-p.hit)/.177
      const x=o.uv[0]-p.uv[0],y=o.uv[1]-p.uv[1]
      pressure+=Math.exp(-u*u-.44*(x*x+y*y))
    }
    const breach=guard&&!p.passes&&rest<=0
    const force=(breach?1.52:1)/Math.sqrt(1+.77*pressure)
    return {gain:p.passes?0:force,breach,rest}
  })
}

const launchHelix=(launch,gates) => `// A converging helix is released into the first third of the actual
      // flight curve. The launch glow dies behind the advancing arrow.
      float growth=smoothstep(.014,.22,dt);
      float open=smoothstep(.185,.34,dt);
      float flight=phase*(1.-u);
      vec3 dir=forward(flight);
      vec3 side=normalize(cross(dir,abs(dir.y)>.92?vec3(.0,.0,1.):vec3(.0,1.,.0)));
      vec3 vertical=cross(dir,side);
      float a=tau*(i/${launch}.+1.48*u+.5*growth)+seq;
      float radius=(.138+.866*u)*unit*(1.12-.66*growth+.32*open);
      vec3 radial=cos(a)*side+sin(a)*vertical;
      point=travel(flight)+radial*radius-dir*(.06+.71*u*(1.-open))*unit;
      derivative=radius*tau*1.48*(-sin(a)*side+cos(a)*vertical)-dir*(.71+6.*phase)+radial*.52;
      size=.099*unit*max(.001,sin(u*3.141593));
      vis=smoothstep(.01,.123,dt)*(1.-smoothstep(.184,.34,dt))*${gates?'.5':'1.'};
      arcType=2.;`

const shockFront=(fronts) => `// Broken, curling shock fronts expand along the surface. The return
      // front bends toward the caster, not back through the shield.
      float v=sat(age-${fronts>1?'order0*.074':'.0'});
      float bend=1.-exp(-v*4.6);
      float a=tau*u+angle+.57*bend;
      float fluting=sin(9.*a+v*5.)+.72*cos(14.*a-v*8.);
      float radius=(.075+bend*(2.08-.53*order0))*(1.+.037*fluting*chaos)*(.79+.32*unit+.19*crack);
      vec3 radial=tangent*cos(a)+binormal*sin(a);
      float height=.072+(.177+.13*fluting)*bend+order0*.68*bend;
      point=anchor+radial*radius+n*height;
      derivative=binormal*cos(a)-tangent*sin(a);
      size=max(.015,.081+.257*(1.-bend)+.052*fluting)*(.73+.34*crack);
      vis=(.61+.28*cos(a*7.+angle+5.*v))*smoothstep(.0,.113,v)*(1.-smoothstep(.162,.87,v))*stress;
      arcType=0.;`

const rebound=(spin,water,electric) => `// Ballistic launch in the reflected half-space. Long, bright strokes
      // become thinner as they corkscrew away and settle under gravity.
      float lag=r3*.074;
      float lifespan=.49+.47*r2;
      float v=sat((age-lag)/lifespan);
      float f=max(0.,v-u*(.12+.32*r1)*(.58+.42*(1.-v)));
      float expansion=1.-exp(-f*2.83);
      float yaw=phi+expansion*${spin?'2.1':water?'.56':'.315'}*(r3-.28)*chaos;
      vec3 radial=tangent*cos(yaw)+binormal*sin(yaw);
      vec3 scatter=reflect(incoming,n);
      vec3 dir=radial*(.47+1.03*r3)+n*(.17+.73*r2)+scatter*(.31+.47*r0);
      float speed=(1.27+1.87*r1)*(.75+.33*unit+.34*crack);
      float gravity=${water?'2.95':spin?'.23':'1.42'};
      point=anchor+expansion*dir*speed;
      point.y+=f*(.36-f*gravity);
      point.xz+=wind*(.039*f*f);
      ${electric?'point+=.088*radial*chaos*(hash(floor(u*14.+clock*11.)+seq+i)-.5);':''}
      derivative=dir*(2.83*(1.-expansion)*speed);
      derivative.y+=.36-f*2.*gravity;
      size=(.031+.138*r0*r0)*unit*(1.-.86*u)*(.99+.83*crack);
      float cut=smoothstep(.0,.055,f)*(1.-smoothstep(.26,1.,v));
      vis=cut*stress*(.73+.33*r1);
      arcType=1.;`

// One shared path program for the filaments that wind into each launch,
// backscattered jets, and the expanding front. Each sample has an analytical
// age, even when the editor has just jumped from the last frame to the first.
export function compression(part,s,options){
  const {guard,gates}=options
  const lod=s.quality==='eco'?Math.max(2,s.lod|0):s.lod|0
  const film=s.style==='cinematic',native=s.style==='natural'
  const water=s.element==='Water'||s.element==='Ice'
  const electric=s.element==='Lightning'
  const spin=s.element==='Air'||s.element==='Arcane'||s.element==='Cosmos'
  const smoke=['Fire','Earth','Metal'].includes(s.element)
  const count=Math.max(1,s.count||1),scale=Math.min(1.7,Math.max(.15,s.density??1))
  const num=Math.max(4,Math.round((film?13:9)*scale*Math.min(1,Math.sqrt(12/count))))
  const colors=['#48d5ff','#b599ff','#ffbf56','#78d8ef','#c26dff']
  const tint=new T.Color(colors[['honeycomb','glass','sigil','frost','lattice'].indexOf(s.target)]||s.colors[1])
  const color='vec3('+tint.toArray().map(v=>v.toFixed(5)).join(',')+')'
  const pressure=`
    float stress=glyph.x,crack=glyph.y;
    vec3 anchor=travel(1.);
    vec3 incoming=forward(1.);
    vec3 n=${guard?'normalize(vec3(-.6,.0,.8))':'-incoming'};
    vec3 tangent=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
    vec3 binormal=cross(n,tangent);
    float hitTime=clock-glyph.w;
    float age=hitTime/min(.96,norm*.301);
  `
  // Pressure surfaces and grazing sparks are ribbons embedded in the
  // impact plane. A second family turns abruptly out into the volume.
  const fronts=lod===0?2:1,launch=lod>1?1:3
  const stride=lod>1?3:num
  const arcs=part(new T.PlaneGeometry(1,1,[60,42,26,15][lod],1),fronts+stride+launch,`
    ${pressure}
    bool charging=order0>=${fronts+stride}.;
    if(charging?(dt<.01||dt>.34):(age<=0.||age>=1.||stress<=.0)){
      vis=0.;gl_Position=vec4(2.,2.,2.,1.);return;
    }
    float u=uv.x,across=uv.y*2.-1.;
    float i=order0-${fronts}.;
    float r0=hash(21.*seq+.382*i),r1=hash(56.*seq+i*31.1+11.);
    float r2=hash(9.*seq+i*3.4+3.01),r3=hash(15.*seq+i*8.01+18.);
    float phi=(i+.78*r0)*tau/${stride}.;
    vec3 point,derivative;
    float size,arcType;
    if(i>=${stride}.){
      ${launchHelix(launch,gates)}
    }else if(i<0.){
      ${shockFront(fronts)}
    }else{
      ${rebound(spin,water,electric)}
    }
    vec4 projected=modelViewMatrix*vec4(point,1.);
    vec2 h=(modelViewMatrix*vec4(derivative,.0)).xy;
    vec2 perp=vec2(-h.y,h.x)/max(.0001,length(h));
    projected.xy+=perp*size*across*length(modelViewMatrix[0].xyz);
    vis*=smoothstep(.0,.23,point.y)*${native?'.69':'1.'};
    vState=vec4(u,across,arcType,r3);
    gl_Position=projectionMatrix*projected;
  `,`
    float r=abs(vState.y),u=vState.x;
    float roll=exp(-r*r*5.),core=exp(-r*9.);
    if(vState.z<.5){
      vec2 uv0=polar(tau*u)*4.1-clock*.94;
      float flame=${lod<2?'cloud(uv0+vState.y*.43)':'grain(uv0)'};
      float contour=abs(vState.y+(flame-.51)*.68);
      float caustic=.92*exp(-contour*14.)+.26*exp(-contour*3.);
      alpha=caustic*(.21+1.18*flame)*(1.-smoothstep(.68,1.,r));
      col=mix(${color},c2,.24+.19*core)*1.61;
    }else{
      float taper=1.-smoothstep(.11,.98,u);
      float drop=exp(-pow(9.*u,2.)-r*r*4.);
      float jet=(.71*roll+.72*core)*taper;
      alpha=vState.z>1.5?(.18*roll+.65*core)*sin(3.141592*u):jet+.54*drop;
      col=mix(c1,c2,.32+.43*core)*(1.36+.56*vState.w+drop);
      ${guard?'if(vState.z<1.5&&vState.w>.54)col=mix(col,'+color+'*1.66,.73);':''}
    }
  `,{order:7,additive:true})
  arcs.name='Reflected pressure · spiral charge'
  if(lod<2)secondaryPressure(part,{lod,smoke,color,pressure})
}

function secondaryPressure(part,{lod,smoke,color,pressure}){
  // Soft caustic light cast onto the ground under moving shots. The
  // footprint follows the analytical centre and expands at true contact.
  const cast=part(new T.PlaneGeometry(1,1),2,`
    ${pressure}
    bool trail=order0<.5;
    if(!trail&&(age<=0.||age>=1.||stress<=.0)){vis=0.;gl_Position=vec4(2.,2.,2.,1.);return;}
    float t=sat(age);
    float surge=(1.-exp(-t*7.7));
    vec3 center=trail?travel(phase):anchor;
    float height=max(.1,center.y);
    float radius=trail?1.18+height*.18:1.04+surge*(1.64+.88*crack);
    float modulation=1./(1.+.15*height*height);
    vec2 stretch=vec2(.9,1.39);
    vec2 spot=position.xy*2.*stretch*radius;
    center.xz+=vec2(.8*spot.x-.6*spot.y,.6*spot.x+.8*spot.y);
    center.y=.085;
    vis=trail?life*modulation*(.18+.21*charge)/sqrt(number):
      stress*smoothstep(.0,.09,t)*(1.-smoothstep(.17,.95,t))*(.32+.54*modulation)/max(1.,sqrt(number*.54));
    vState.x=order0;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(center,1.);
  `,`
    float g=grain(p*7.+seed+clock*.61);
    float glow=exp(-d*d*5.7);
    float band=exp(-abs(d-.54+.054*g)*21.);
    float ripple=exp(-abs(d-.53+.075*g)*5.);
    alpha=(.56*glow+.076*band+.139*ripple)*(.66+.51*g)*(1.-smoothstep(.71,.99,d));
    col=vState.x<.5?mix(c1,c2,.25):mix(c1,${color},.58);
  `,{order:1,additive:true})
  cast.name='Incident and reflected caustics'

  // Cold spray and hot dust linger after the hard pressure front, with an
  // open centre around the breach so the next volley remains legible.
  const smokeCount=lod===0?7:4
  const puff=part(new T.PlaneGeometry(1,1),smokeCount,`
    ${pressure}
    if(age<=0.||age>=1.||stress<=.0){vis=0.;gl_Position=vec4(2.,2.,2.,1.);return;}
    float id=seq*37.+order0;
    float time=sat(age);
    float turn=tau*(order0/${smokeCount}.+.15*hash(id)+.066*time);
    float reach=.19+(1.-exp(-time*3.7))*(.83+hash(id+1.1));
    float size=(.31+.91*time)*(.64+.55*hash(id+2.4))*(.71+.28*unit+.22*crack);
    vec3 P=anchor+reach*(cos(turn)*tangent+sin(turn)*binormal+n*.38);
    P.xz+=wind*.097*time*time;
    P.y+=time*(.17+.74*hash(id+3.1));
    vec4 proj=modelViewMatrix*vec4(P,1.);
    proj.xy+=position.xy*2.*size*length(modelViewMatrix[0].xyz);
    vis=stress*smoothstep(.005,.14,time)*(1.-smoothstep(.23,.99,time))*smoothstep(.0,.23,P.y);
    vState=vec4(hash(id),time,turn,crack);
    gl_Position=projectionMatrix*proj;
  `,`
    vec2 world=p*1.47+vState.x*39.-vec2(.29,.83)*vState.y;
    float billow=cloud(world-.37*grain(world*2.1));
    float sd=d-.39-(billow-.39)*.84;
    float frost0=1.-smoothstep(-.24,.32,sd);
    alpha=frost0*mix(.113,.49,billow)*(.75+.26*vState.w)*(1.-smoothstep(.71,1.,d));
    vec3 fog=${smoke?'mix(c0*.096,vec3(.13,.135,.18),billow)':'mix(c0*.43,'+color+'*.48,billow)'};
    vec3 highlight=mix(c1,c2,.54);
    col=fog+highlight*(.06+.42*exp(-abs(sd+.036)*13.))*exp(-vState.y*2.);
  `,{order:6,additive:false})
  puff.name='Rolling wake'
  puff.userData.afterContact=true
}
