import {leaders} from './stormBolt.js'
import * as T from 'three'

const {sin,cos,max,pow,PI}=Math,tau=2*PI

export function sphere(ctx){
  const {recipe,natural,detail,smooth,steps,uniform,base,mesh,assembly,flare,contact,motes}=ctx
  const dark=!!recipe.darkOrb,fluid=!!recipe.fluidOrb,stone=!!recipe.stoneOrb,fire=!!recipe.fireOrb
  const many=!!recipe.orbitMoons
  const r=dark?1.26:fluid?1.6:stone?1.39:recipe.smallOrb?.55:1.12
  const center=assembly()
  center.position.y=stone?r:2.43
  const expand=dark&&recipe.blackHoleOrb?2.82:1.77
  // Keep the material switches as uniforms. Constant folding changes the
  // accumulation order of the wisps and shifts the visible shell.
  mesh(center,new T.PlaneGeometry(expand*2,expand*2),`
      void main(){
        q=position.xy;
        vec4 mv=modelViewMatrix[3];
        mv.xy+=vec2(length(modelViewMatrix[0].xyz),length(modelViewMatrix[1].xyz))*position.xy;
        dataS=normalize(vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z));
        gl_Position=projectionMatrix*mv;
      }`,`
      float r=length(q);
      if(r>limit)discard;
      vec2 p=q;

      if(heartS>0.)p.y-=.53*sqrt(abs(p.x));
      vec2 uv=turn(t*.43)*p*vec2(1.,1.-.33*heartS);
      float z=sqrt(max(0.,1.-min(r*r,1.)));
      vec3 n=vec3(uv,z);
      vec3 angle=vec3(dataS.xy*.52,0.);
      vec3 f=n*2.17+angle+vec3(salt,t*.44,-t*.84);
      float a=clouds(f);
      float b=clouds(f*2.11+a*1.7+vec3(0.,-.63*t,.18*t));
      float warp=(a-.51)*.17+(b-.46)*.056;
      float d=length(p)-1.+warp*disorder;
      float inner=1.-smoothstep(-.042,.045,d);
      float shell=ridge(d,34.);
      float fringe=ridge(d,7.5);
      vec3 hot=mix(tint,high,.53);
      vec3 fieldColor=low*.13;
      float rim=pow(1.-z,2.);
      float tendrils=.0;
      if(d<.4){
        vec2 swirl=turn(2.*z+2.6*b+.46*t)*p;
        float wisps=fb(swirl*6.2+vec2(.0,t*.32));
        float c=fb(swirl*13.3+vec2(-1.6*t,a*3.5));
        float streak=abs(a*1.17+.28*b+.32*wisps-.85);
        float web=ridge(streak,47.)+ridge(c+.31*b-.65,52.)*.3;
        float corona=shell*(.52+.83*c)+.62*fringe*wisps;
        float stormy=sat(.49*a+.42*b+.29*wisps);
        ${detail?`
        float shellNoise=sample3(f*7.37+vec3(wisps*2.2,b*2.36,t));
        float ridged=ridge(shellNoise*.27+.73*wisps-.49,42.);
        web+=.32*ridged;
        corona+=.48*ridged*fringe;
        `:''}
        tendrils=web*fringe;
        vec3 plasma=low*.5*stormy+tint*(stormy*stormy+.21*web*web);
        plasma+=high*.16*web*web*wisps+tint*.29*wisps*wisps;
        vec3 core=high*exp(-r*4.2)*(1.1+2.35*stormy);
        fieldColor=plasma+core;
        if(fluid>.5||stone>.5){
          vec3 normalS=normalize(vec3(p,z)+vec3(a,b,c)*.23-.13);
          vec3 spec=normalize(vec3(-.43,.57,.67));
          float lens=pow(max(0.,dot(normalS,spec)),73.);
          float horizon=smoothstep(-.12,.03,normalS.y+b*.21-.1);
          float lines=ridge(b+.19*c-.62,43.);
          fieldColor=mix(low*.27,tint*.37,horizon)*(.17+.86*stormy);
          fieldColor+=high*(1.68*lens+.45*rim+.31*lines*lines);
          if(stone>.5){
            float rough=fb(p*58.+vec2(a,b)*3.);
            float facing=sat(dot(normalS,spec));
            fieldColor=mix(low,tint,sat(rough*1.3-.18))*(.13+facing*.88)*(.54+b-.53*lines);
          }
        }
        if(dark>.5)fieldColor=low*.03;
        if(eye>.5){
          float rad=length(p*vec2(2.8,.87));
          float iris=fb(vec2(atan(p.y,p.x+.0001)*29.,r*3.+t*.67));
          fieldColor=mix(vec3(.002),tint*iris+high*pow(iris,5.),smoothstep(.53,.59,rad));
        }
        float roughness=1.-.91*stone-.54*fluid;
        fieldColor*=inner;
        fieldColor+=hot*1.36*corona*roughness+high*1.47*web*fringe*roughness;
        fieldColor+=mix(tint,high,.32)*1.46*ridge(d-.1*(c-.57),88.)*roughness;
      }
      if(softS>.5&&dark<.5&&eye<.5){
        vec3 normalS=normalize(vec3(p,z)+vec3(a,b,a)*.22-.14);
        float diffuse=sat(dot(normalS,normalize(vec3(-.57,.79,.32))));
        float grain=fb(14.*uv+2.6*b+.38*t);
        vec3 body=mix(low,tint,sat(.14+grain*diffuse*1.23));
        fieldColor=mix(fieldColor,body*inner*(.29+1.6*grain),.51);
        fieldColor+=hot*pow(diffuse,42.)*.52;
      }
      col=fieldColor*powerS;
      alpha=max(inner*(1.-.39*fluid),sat(shell+fringe+tendrils));
      if(blackHole>.5){
        vec2 v=turn(-.21)*p;
        v.y+=.21*exp(-3.*abs(v.x))+.035*b;
        v.y+=.27*exp(-2.*abs(r-1.));
        float u=length(v*vec2(.62,2.83));
        float flow=fb(vec2(u*15.-t*1.3,atan(v.y,v.x+.0001)*1.75+t*.57));
        float disk=pow(flow+.13,3.)*ridge(.98-u,2.25)*smoothstep(.42,.9,r);
        disk+=ridge(v.y-.03*flow,36.)*(.34+.42*flow);
        vec3 diskC=mix(tint,high,sat(disk*.95));
        col+=diskC*disk*3.1+high*.61*pow(disk,3.);
        alpha=max(alpha,sat(disk*2.));
      }
      alpha*=1.-smoothstep(limit-.26,limit,r);
    `,{add:false,noisy:true,params:{dark:uniform(+dark),fluid:uniform(+fluid),stone:uniform(+stone),heartS:uniform(+!!recipe.heartOrb),
    eye:uniform(+!!recipe.eyeOrb),blackHole:uniform(+!!recipe.blackHoleOrb),limit:uniform(expand)},
    functions:'uniform float dark,fluid,stone,heartS,eye,blackHole,limit;'})
  if(!stone){
    motes(center,'corona',fire?456:335,1)
    if(!fluid&&!dark&&!natural)flare(0,.0,0,2.74,{intensity:.65,streak:.59,parent:center})
    if(fire&&!recipe.noOrbFilaments)leaders(ctx,'filaments',center)
  }
  const moons=[]
  if(many){
    const orbit=assembly()
    for(let j=0;j<5;j++)moons.push(flare(0,0,0,1.42,{intensity:1.5,streak:.29,parent:orbit}))
  }
  contact(2.7,.62)
  steps.push((t,wx,wz)=>{
    const age=(t*.41)%1
    const size=recipe.collapsingOrb?.16+.84*(1-smooth(age*1.18)):recipe.growingOrb?.51+.46*age:recipe.heartOrb?.95+.14*pow(max(0,sin(t*6.)),4):1.+.026*sin(2.7*t)
    center.scale.setScalar(r*size)
    center.position.y=stone?r*size:2.32+.14*sin(t*1.1)
    center.position.x=stone?(age-.5)*5.3:wx*.029
    center.position.z=wz*.028
    base.powerS.value=recipe.flickerOrb?.66+.27*sin(t*8.6):.96+.054*sin(t*3.46)
  })
  // Moons follow the center of the same pose. Reading it before the center
  // step ran made a seek depend on the previously shown time.
  moons.forEach((w,j)=>steps.push(t=>{
    const angle=t*1.36+tau*j/5
    const a=recipe.fastOrb?((t*.43+j/5)%1):1
    w.position.set(2.*cos(angle)*a,center.position.y+sin(angle*2.5+.43*t)*.92,sin(angle)*2.*a)
  }))
}
