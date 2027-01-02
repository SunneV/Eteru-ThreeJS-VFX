import {instancedFromOwned} from '../../core/geometry/instanced.js'
import * as T from 'three'

const contactFlash=`p.z=.53;
        float on=age<.0?0.:1.;
        float glint=charge*(1.-on);
        if(j<.5){
          intensity=sat(.38*glint+1.23*hit+.59*burst);
          extent=vec2(1.+6.*hit+3.*burst+1.53*glint);
        }else if(j<1.5){
          intensity=.71*hit+.23*burst;
          extent=vec2(13.,.6);
          angle=family==0.?.86-.13*edition:.0;
        }else{
          intensity=.31*glint+.57*hit;
          extent=vec2(7.5,.18);
          angle=1.45;
        }`

const orbitingDust=`// The dust velocities are functions of the master clock, including
        // the time-stop plateau. The orbit tightens during the intake.
        float q=fract(clock*.36+b);
        float radius=(1.-q)*3.02+.47+2.42*(1.-charge);
        radius+=sat(age)*2.1;
        float theta=spin+2.07*clock+5.*q;
        p+=vec3(cos(theta),.74*sin(theta),.72*cos(theta*1.3+b*8.))*radius;
        p.xz+=breeze*.044*q;
        angle=theta+1.57;
        intensity=(.39+b*.62)*sin(q*3.14159)*grow;
        extent=vec2(.034+.16*d*d,.015+b*.048);
        kind=1.;`

const flyingShards=`// Until release these quads have zero intensity and extent.
        if(age<.016*b){gl_Position=vec4(-2.,-2.,0.,1.);return;}
        float k=max(0.,age-(family==2.?.019:.14)*d);
        float speed=(1.2+5.7*b)*(family==2.?4.4:1.);
        float sweep=family==0.?mix(spin,.89+floor(a*2.)*3.14159+.44*(c-.6),.33):spin;
        float dr=(1.-exp(-k*2.7))*speed;
        if(family==6.)dr+=1.46*d;
        p+=vec3(cos(sweep),sin(sweep)*.73,(d-.36)*1.5)*dr;
        p.z+=.39;
        p.xz+=.129*breeze*k*k;
        p.y-=k*k*(family==2.?6.3:2.67);
        angle=sweep;
        intensity=(1.-smoothstep(.2+b*.4,1.3+b*.75,k))*smoothstep(.0,.17,p.y);
        if(c>.894||family==6.&&c>.73){
          kind=2.;
          angle+=k*(a-.5)*13.;
          float w=family==6.?.45:.24;
          extent=vec2(.11+w*d*d,.07+w*b*b)*intensity;
        }else{
          kind=1.;
          extent=vec2(.09+.65*b*exp(-k*2.),.024+.066*d)*intensity;
        }`

export function ejecta(draw,s){
  // IDs 0 and 1 belong to the impact star and to the charge. The rest are
  // fixed random lanes for orbital dust, needle trails and broken glass.
  const g=instancedFromOwned(new T.PlaneGeometry(1,1))
  const count=3+Math.max(70,Math.floor((s.density??1)*(s.lod<2?1350:750)))
  g.instanceCount=count
  const serial=new Float32Array(count)
  for(let i=0;i<count;i++)serial[i]=i
  g.setAttribute('serial',new T.InstancedBufferAttribute(serial,1))
  draw('Time glass and embers',g,`
    attribute float serial;
    varying vec4 dust;
    varying vec2 pt;
    void main(){
      float j=serial;
      float a=hash(vec2(j,seed)),b=hash(vec2(j,seed+7.)),c=hash(vec2(j,seed+23.17)),d=hash(vec2(j,seed+19.11));
      vec3 p=vec3(0.,2.7,0.);
      float intensity=0.,angle=0.,kind=0.;
      vec2 extent=vec2(0.);
      float spin=a*TAU;
      if(j<3.){
        ${contactFlash}
      }else if(c<.42){
        ${orbitingDust}
      }else{
        ${flyingShards}
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.xy+=rot(-angle)*(position.xy*extent)*length(modelViewMatrix[0].xyz);
      dust=vec4(intensity,kind,b,c);
      pt=2.*uv-1.;
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 dust;
    varying vec2 pt;
    void main(){
      if(dust.x<.005)discard;
      vec3 col=mix(plasma,sun,dust.z*.72);
      float alpha=dust.x*life;
      if(dust.y<.5){
        float r=length(pt);
        float core=line(r,.083)*2.1;
        float ray=line(min(abs(pt.x),abs(pt.y)),.017)*(1.-smoothstep(.07,.89,r));
        col=mix(plasma,sun,sat(core+ray));
        alpha*=core+ray+.58*line(r,.34)*(1.-smoothstep(.56,.96,r));
        col*=2.;
      }else if(dust.y<1.5){
        float r=length(pt);
        alpha*=line(r,.48)*(1.-smoothstep(.69,1.,r));
        col+=sun*line(r,.28)*1.24;
      }else{
        // Broken panes have unequal facets with a polished edge.
        float edge=max(abs(pt.y+.15*pt.x)-.53*(pt.x+1.),pt.x-.69+.34*pt.y);
        edge=max(edge,abs(pt.y)-.64+.1*pt.x);
        edge=max(edge,pt.x-.63-.5*pt.y);
        if(edge>.0)discard;
        float light=step(pt.y,.19*pt.x-.12)+.32*step(.07+pt.y*1.21,pt.x);
        col=mix(abyss,col,.11+.39*light+.21*dust.w)+sun*.78*line(edge,.089);
        alpha*=.36+.32*light;
      }
      gl_FragColor=vec4(grade(col),sat(alpha));
      FINAL
    }`,5)
}
