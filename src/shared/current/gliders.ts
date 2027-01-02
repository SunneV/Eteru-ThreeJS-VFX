import {course} from './heart.js'

// The fins hinge around the moving spine and the forked tail amplifies its wave.
export const gliders=[
  `
    attribute vec2 part;
    varying vec4 skin;
    varying vec3 eye;
    ${course}
    void main(){
      float side=part.y,kind=part.x,u=uv.x;
      float v=uv.y*2.-1.,f=u;
      if(kind==1.)f=.76+.54*u;
      if(kind>=2.)f=.22+.32*u;
      // Derive the lag from the speed along the curve, including the climb.
      float speed=length(swimPath(seconds+.05,side)-swimPath(seconds-.05,side))*10.;
      float lag=clamp(1.69/max(.1,speed),.22,.55);
      float t=seconds-f*lag;
      vec3 p=swimPath(t,side),n=unit(swimPath(t+.012,side)-swimPath(t-.012,side));
      vec3 b=unit(cross(n,vec3(0.,1.,.04))),up=unit(cross(b,n));
      float flap=sin(f*7.7-beat*5.+side);
      float scale=(.65+.35*life)*(.96+.076*side);
      float radius=(.341-.29*f)*sqrt(bell(f));
      vec2 local=vec2(radius*cos(v*PI),radius*1.47*sin(v*PI));
      if(kind==1.){
        local=vec2(.113*v,.53*v*(u+.04))*(1.-.73*sq(1.-abs(v))*u);
        p+=n*(.38*sq(1.-abs(v))*u)*scale;
      }
      if(kind>=2.){
        float spread=kind==2.?1.:-1.;
        local=vec2(spread*(.16+.39*u*sqrt(bell(uv.y))),.15*v-.16*u+.12*flap);
      }
      p+=scale*(b*(local.x+.145*f*f*flap)+up*local.y);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      eye=mv.xyz;
      skin=vec4(u,v,kind,side);
      gl_Position=projectionMatrix*mv;
    }`,
  `
    varying vec4 skin;
    varying vec3 eye;
    void main(){
      vec3 n=unit(cross(dFdx(eye),dFdy(eye)));
      float edge=pow(1.-sat(abs(dot(unit(eye),n))),2.);
      float u=skin.x,v=skin.y;
      float wave=haze(skin.xy*vec2(4.,3.)+skin.w*5.);
      float ribs=.5+.5*cos(78.*u+7.*abs(v)+2.*wave);
      float line=exp(-54.*abs(sin(v*PI)-.12-.07*sin(u*11.)));
      bool fin=skin.z>.5;
      float light=.18+.49*sat(dot(n,unit(vec3(-.2,.78,.62))))+.41*wave;
      vec3 tint=skin.w<0.?mix(sea,white,.42):mix(vec3(1.,.26,.012),white,.08);
      vec3 col=mix(deep*.28,tint,light*light)*(.68+.19*ribs);
      float patches=smoothstep(.46,.69,wave+.12*sin(17.*u+v*5.));
      col=mix(col,white*.82,.64*patches);
      col+=tint*(line*.99+edge*1.58)+white*.42*pow(wave,3.);
      float alpha=.78;
      vec2 iris=vec2((u-.136)*6.7,sin(v*PI)-.31);
      float eyeSpot=length(iris);
      col+=tint*.38*exp(-270.*sq(eyeSpot-.158));
      col*=.091+.909*smoothstep(.108,.158,eyeSpot);
      col+=white*1.6*exp(-1170.*dot(iris+.042,iris+.042));
      if(fin){
        float ray=.5+.5*cos(v*40.+u*4.);
        col=mix(tint,white,.24*u)*(.61+ray*.72+edge);
        alpha=(1.-.76*u)*(.4+.56*ray)*fade(.92,1.,u);
      }
      gl_FragColor=vec4(grade(col),alpha*life);
      FINAL
    }`
]
