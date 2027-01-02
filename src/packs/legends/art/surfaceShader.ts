// The style is chosen per facet. Shared UVs and lighting preserve seams
// across neighboring surfaces in the single depth-writing batch.
const craters=`  // Each impact fits within its own cell. A raised lip catches the key light
  // and a shaded, recessed wall runs underneath it.
  float crater(vec2 st){
    vec2 cell=floor(st);
    vec2 center=.32+.36*vec2(hash(cell),hash(cell+33.));
    vec2 q=fract(st)-center;
    float r=length(q)/(.13+.135*hash(cell-76.));
    float lip=1.-smoothstep(.0,.17,abs(r-1.));
    float bowl=1.-smoothstep(.68,.95,r);
    return lip*.44-bowl*(.26+dot(q,vec2(-1.,1.4)));
  }
  vec2 polar(float radius){
    float angle=6.2831853*coord.y;
    return vec2(cos(angle),sin(angle))*radius;
  }`

const stone=`      // One continuous gold seam follows the stone across triangle boundaries.
      vec3 stone=modelPoint*3.1+seed;
      vec2 uv=stone.xz+stone.y*vec2(.73,.38);
      float rock=fbm(uv+fbm(stone.xy*2.));
      float dust=noise(stone.xy*12.+stone.z*5.);
      float vein=abs(rock-.51+.034*(dust-.5));
      color*=lit*(.21+1.12*rock)*(.47+.89*dust);
      color+=grade(.77)*(.07*(1.-smoothstep(.02,.11,vein))+
        (1.-smoothstep(.004,.023,vein))*(.67+1.25*dust));
      color+=high*spec*smoothstep(.61,.85,rock)*.53;`

const scalesAndVeins=`      float vein=1.-smoothstep(.0,.045,abs(fbm(p*1.35)-.51));
      color*=lit*(.62+noise(p*2.3))+.74*rim+.17*vein;
      color+=high*(spec*1.1+.08*vein);
    }else if(style<2.5||style>10.5&&style<11.5){
      // Offset rows wrap around the spine, including the turns of the neck.
      bool koi=style>10.5;
      float row=coord.y*(koi?17.:19.);
      float x=fract(row)-.5;
      float mark=fract(coord.x*(koi?31.:68.)+.5*floor(row)+1.55*x*x);
      float edge=smoothstep(.74,.97,mark);
      if(koi){
        float stain=fbm(vec2(coord.x*8.+seed,3.8*cos(6.283*coord.y)));
        float lacquer=smoothstep(.47,.53,stain+.14*(.74-paint.x));
        color=grade(mix(.96,.46,lacquer));
        color*=1.-.56*smoothstep(.74,.81,stain);
      }
      color*=lit*(.74+.34*mark)+.41*rim;
      color+=high*(.62*spec+edge*(.052+.25*rim));`

const moon=`      vec2 globe=polar(cos(1.570796*coord.x));
      vec2 map=vec2(globe.x,paint.x*sin(1.570796*coord.x))+seed;
      float sea=fbm(map*2.96);
      float relief=.57*crater(map*2.7)+.42*crater(map*8.9)+.34*crater(map*31.);
      float albedo=.4+.53*smoothstep(.24,.74,sea)+.55*fbm(map*17.)+relief;
      float maria=smoothstep(.28,.61,fbm(map*4.55+sea*1.72));
      color=grade(.23+.32*sea+.22*maria+.39*relief)*(.12+.57*lit)*albedo;
      color*=.56+.51*maria+.17*noise(map*134.);
      color+=mid*.65*rim+high*(.11*rim+.04*spec);`

const flame=`      // The flame's internal stripes travel with the sweep rather than the eye.
      float curl=fbm(vec2(p.x*1.75-t*9.,p.y*2.+t*4.2));
      float heat=smoothstep(.33,.79,curl+.29*noise(p*7.9+curl*2.45));
      color=grade(mix(.07,.91,heat)*.76+.24*paint.x)*(.22+face*.46+heat*.56);`

const basalt=`      // Cleaved lunar basalt, its fissures following a molten mantle.
      vec2 disk=polar(coord.x);
      float ore=fbm(disk*6.4+seed);
      float strata=coord.x+.092*ore;
      float core=1.-smoothstep(.17,.28,strata);
      float ring=1.-smoothstep(.0,.036,abs(strata-.73));
      float cracks=1.-smoothstep(.0,.023,abs(ore-.5));
      color=grade(.1+.29*ore)*(.16+lit*.58+noise(disk*73.)*.38);
      color+=grade(.74+.22*core)*(1.13*core+.75*ring+.45*cracks);`

const water=`      vec2 water=polar(coord.x);
      float caustic=fbm(water*9.+t*3.);
      float foam=1.-smoothstep(.0,.08,abs(caustic-.52));
      color*=.24+.78*lit+.4*caustic;
      color+=high*(.06*rim+.05*foam+.82*spec);
      if(style>11.5){
        float bank=coord.x+.21*(fbm(modelPoint.xz*6.2)-.5);
        if(bank>.938)discard;
        color+=high*.31*foam*smoothstep(.72,.93,bank);
      }`

const finsFurIceAndThread=`      float rayLine=pow(.5+.5*cos(coord.y*50.),4.);
      color*=.34+.42*lit+.12*rayLine;
      color+=high*(.14*rayLine+.23*rim+.21*smoothstep(.83,1.,coord.x));
    }else if(style<8.5){
      vec2 fur=vec2(p.x-t*4.4,p.y*10.+2.*sin(p.x*3.1-t*6.));
      float silk=fbm(fur);
      color=grade(.07+.37*silk+.29*paint.x+.33*smoothstep(.68,.92,coord.x+.12*silk));
      color*=.14+.52*lit+.72*rim+.63*silk;
      color+=high*(.5*spec+.22*smoothstep(.58,.8,silk));
    }else if(style<9.5){
      // Narrow bands sampled at two different offsets suggest inclusions
      // under the surface. The exposed face catches a blue-white reflection.
      vec2 frost=modelPoint.xy+modelPoint.z*vec2(.72,.39);
      float cold=fbm(frost*3.+seed);
      vec2 layers=frost*vec2(4.3,1.35)+.14*cold+seed;
      float fissure=abs(fbm(layers+normalView.xy*.26)-.51);
      float stress=1.-smoothstep(.0,.012,abs(fbm(layers*2.+.17*cold)-.5));
      float split=1.-smoothstep(.0,.023,fissure);
      color*=.19+.57*lit+.29*cold+.69*rim;
      color+=high*(.082*stress+.27*split+.93*spec+.15*rim);
      color+=mid*.32*smoothstep(.49,.84,cold)*(.4+lit);
    }else{
      float twine=sin(6.283*(coord.x*43.-coord.y*3.));
      float fiber=noise(vec2(coord.x*36.,coord.y*97.));
      color*=.26+lit*(.43+.22*twine+.51*fiber)+.28*rim;
      color+=high*(.23*spec+.38*smoothstep(.96,1.,twine)*lit);
    }`

const shade=materials=>`
${craters}
  void main(){
    vec3 normalView=n/max(length(n),.0001);
    vec3 ray=normalize(eye);
    normalView*=sign(dot(ray,normalView));
    vec3 sun=normalize(vec3(-.44,.78,.47));
    float face=clamp(dot(ray,normalView),0.,1.);
    float rim=pow(1.-face,3.);
    float diffuse=max(0.,dot(normalView,sun));
    float spec=pow(max(0.,dot(normalView,normalize(ray+sun))),30.);
    float lit=.32+.67*diffuse+.14*normalView.y;
    if(uLook>2.5)lit=.31+.23*floor(diffuse*3.98);
    float style=paint.z;
    vec3 color=grade(paint.x);
    vec2 p=coord*vec2(4.,2.)+seed;
${materials}
    gl_FragColor=vec4(color*paint.y,1.);
  }
`

// These two poses only submit the listed surface types. Keep all other
// poses on one shader so previews share a program across different legends.

export const fireSurface=shade(flame)

export const moonSurface=shade(`    if(style<.5){
${stone}
    }else if(style<3.5){
${moon}
    }else{
${basalt}
    }`)

export const surface=shade(`    if(style<.5){
${stone}
    }else if(style<1.5){
${scalesAndVeins}
    }else if(style<3.5){
${moon}
    }else if(style<4.5){
${flame}
    }else if(style<5.5){
${basalt}
    }else if(style<6.5||style>11.5){
${water}
    }else if(style<7.5){
${finsFurIceAndThread}`)
