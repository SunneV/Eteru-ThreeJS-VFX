import {frame,skin} from './skin.js'

// Nacre Tide: a film of oil wells up where the shot lands, runs down the
// hull in fingers, creeps over the top, and drains off the keel.
const head=`
  uniform float fingers,bands,swirl;
`
const body=`
    vec2 around=normalize(dir.xz+vec2(.0001));
    float comb=n2(around*fingers+seed),comb2=n2(around*fingers*2.3-seed);
    float lap=atan(dir.z,dir.x+.00001),slosh=.075*sin(3.*lap+seed)+.045*sin(5.*lap-seed*2.);
    float finger=.68*comb+.32*comb2-.5;
    float cover=0.,lip=0.;
    for(int i=0;i<6;i++){
      float s=wakes[i].w,live=wakeForce[i];
      if(s<0.)break;
      vec3 at=wakes[i].xyz;
      float arc=wakeArc(dir,at),below=at.y-dir.y;
      float due=arc*(.125-.034*below)-.3*finger*min(1.,arc*1.3);
      float q=s-due;
      float drain=s-.62-linger-.55*(.5-.5*dir.y)+slosh;
      float dry=mix(1.-smoothstep(0.,.1,drain),1.,ruptured);
      cover+=live*smoothstep(0.,.05,q)*dry;
      lip+=live*step(0.,s)*(exp(-900.*q*q)*step(due,.6)+.8*exp(-1100.*(drain-.06)*(drain-.06))*step(.3,s)*(1.-ruptured))*(.4+.6*min(1.,arc*2.));
    }
    float lit=bare+hold*min(1.15,cover+rouse);
    vec2 turn=vec2(cos(cycle),sin(cycle));
    vec2 q=vec2(dir.x+.6*dir.z,dir.y*1.25-.4*dir.z)*swirl+turn*.35;
    q+=.95*vec2(n2(q*1.1+turn*.4),n2(q*1.3-turn*.5+7.));
    float film=n2(q)+.45*n2(q*2.3+3.)+.42*dir.y;
    float wind=6.2831853*(film*bands+.9*edgeLight);
    vec3 w=.5+.5*cos(wind-vec3(0.,2.0944,4.1888));
    w*=w;
    color=(ink*w.x+hue*w.y+pearl*w.z)/max(.3,w.x+w.y+w.z)*1.2;
    float gloss=pow(.5+.5*sin(wind*.5+dir.y*4.),22.);
    f=lit*((.1*w.z*w.z+.065*w.y+.045*w.x)*(.3+1.1*edgeLight)+.62*rim+.26*gloss)+.7*min(1.,lip);
    white=.6*gloss*lit+.6*min(1.,lip);
`
export function nacre(fx,rng){
  frame(fx.uniforms,{fingers:3.4+rng()*4,bands:1.25+rng()*1.2,swirl:1.5+rng()*1.1})
  skin(fx,'Oil film',{head,body})
  return []
}
