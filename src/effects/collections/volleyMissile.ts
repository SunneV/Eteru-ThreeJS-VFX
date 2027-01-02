import {buildBody} from './volleyBody.js'

export function drawMissile(ctx){
  const {r,variant,guide,body,shape,gates,sword,ice,knife,film,detail,spin,round,stone,arrow,point,part,toon,paint,natural}=ctx
  const tip=sword?(variant===12?1.57:variant===20?1.44:1.75):arrow?.75:ice?.94:knife?.77:
    shape==='spear'||shape==='lance'?.84:.535
  const missile=buildBody(ctx)
  if(point)missile.computeBoundingBox()
  const socketTip=point?missile.boundingBox.max.x*(toon&&!guide?1.13:1):0
  part(missile,1,`
    vec3 loc=travel(phase),dir=forward(phase);
    vec3 side=normalize(cross(dir,vec3(.0,.0,1.)));
    vec3 up=cross(side,dir);
    ${gates?`
      vec3 launch=${guide?'dir':'actorTarget.w>.5?dir:normalize(vec3(-.69+.14*cos(angle),-.54,.67))'};
      float depart=smoothstep(.001,.27,phase);
      dir=normalize(mix(launch,dir,depart));
      loc+=launch*unit*.61*(1.-depart)*(1.-actorTarget.w);
      side=normalize(cross(dir,vec3(.0,.0,1.)));
      up=cross(side,dir);
    `:''}
    float tilt=clock*${spin?'13.5':stone?'4.2':point?'.69':'1.4'}+seq;
    ${sword?'tilt=.12*sin(seq+clock*2.9);':''}
    float c=cos(tilt),s=sin(tilt);
    mat3 turn=${spin?'mat3(vec3(c,s,0.),vec3(-s,c,0.),vec3(0.,0.,1.))':'mat3(vec3(1.,0.,0.),vec3(0.,c,s),vec3(0.,-s,c))'};
    mat3 basis=mat3(dir,-side,up)*turn;
    float factor=unit*life*(1.+.19*charge)*${toon?'1.25':paint?'1.12':natural?'.86':'1.'};
    ${gates?'factor*=1.32;':''}
    vec3 local=position;
    ${arrow&&body.variant===17?'local.yz*=1.46;local.y+=.063*sin(9.*local.x+clock*5.)*(1.-actorTarget.w*smoothstep(.57,.75,local.x));':''}
    ${toon&&!guide?'local.xy*=vec2(1.13,1.);':''}
    ${point?`
      if(actorTarget.w>.5){
        local.x-=${socketTip.toFixed(5)};
        factor*=.52+.48*smoothstep(.0,.32,phase);
      }${guide?`else local.x-=${tip.toFixed(3)}*smoothstep(.15,.83,phase);`:''}`:''}
    vec3 P=loc+basis*local*factor;
    vLocal=position;vNormal=normalMatrix*basis*normal;
    vec4 mv=modelViewMatrix*vec4(P,1.);
    vEye=-mv.xyz;
    vis=life;
    ${point?'if(actorTarget.w>.5&&dt<.18399)vis=0.;':''}
    gl_Position=projectionMatrix*mv;
  `,`
    vec3 V=normalize(vEye);
    vec3 N=normalize(vNormal);
    float facing=abs(dot(N,V));
    float spec=pow(max(0.,dot(N,normalize(vec3(-.25,.36,.91)))),28.);
    float edge=pow(1.-facing,2.);
    vec2 grid=(vLocal.xy+vec2(.4,.51)*vLocal.z)*6.1+variant;
    float light=dot(N,normalize(vec3(-.21,.71,.67)))*.5+.5;
    float ore=${detail?'cloud(grid+clock*.31)':'grain(grid)'};
    float grain2=${film?'cloud(grid*5.+ore*1.7)':paint?'grain(vec2(grid.x,grid.y*5.))':'grain(grid*3.)'};
    float line=exp(-abs(ore-.51)*34.);
    float intensity=.31+.44*light+.28*edge;
    ${round?`
      float spinNoise=cloud(grid*.69+vec2(1.,.51)*clock+grain2*1.26);
      intensity=.28+.64*spinNoise+.28*line+.31*edge;
      ${stone?'intensity=.03+.24*light+.54*line+.28*grain2+.31*edge;':''}
      ${shape==='shadow'?'intensity=.084+.81*edge+.23*line;':''}
    `:`intensity=.83*coord.x+.26*light+.33*edge+.23*grain2-.18;`}
    ${toon?'intensity=mix(.18,.84,step(.49,light))+.11*step(.81,light);intensity=mix(intensity,.017,step(.79,edge));':''}
    ${paint?'intensity=.76*intensity+.37*smoothstep(.35,.76,grain2);':''}
    col=heat(intensity+spec*.36)+c2*(spec*.42+edge*.25);
    ${ice?`
      vec3 frostColor=mix(vec3(.012,.13,.52),vec3(.53,.87,1.),sat(light*.64+spec+line*.29));
      col=frostColor*(.26+coord.x*.79)+vec3(.17,.43,.84)*edge+col*.038;
    `:''}
    ${knife?`
      vec3 metal=mix(vec3(.065,.13,.21),vec3(.87,.94,1.),light*light);
      col=vLocal.x<-.18?col*.49:metal+c2*(.11+.65*spec)+edge*.29;
    `:''}
    ${r.payload==='rock'?`
      float fissure=smoothstep(.46,.93,line)*(.5+grain2);
      col=vec3(.031,.024,.021)+vec3(.14,.11,.08)*light+col*.12+c1*(fissure+.16*edge);
    `:''}
    ${sword?`
      // The planes of the fuller, spine and cutting edge each reflect a
      // different band of a virtual studio sky. Use two-sided face normals
      // since the mirrored sections have opposite winding.
      vec3 n=dot(N,V)<0.?-N:N;
      vec3 R=reflect(-V,n);
      float mat=coord.x;
      float sunBand=pow(max(0.,dot(R,normalize(vec3(-.2,.53,.73)))),17.);
      float stripe=pow(.5+.5*cos(R.y*8.4+R.z*2.7+vLocal.x*1.1),5.);
      float brushed=grain(vec2(vLocal.x*19.,vLocal.y*361.+vLocal.z*46.));
      float sheen=sat(.21+.53*R.y+.27*R.z+.17*stripe+.36*sunBand+.09*brushed);
      float fire=pow(.5+.5*sin(vLocal.x*7.1-clock*6.8+vState.w*3.1),7.);
      float ridge=step(.0,vLocal.y);
      vec3 shade=mix(vec3(.016,.022,.038),vec3(.22,.31,.43),sheen);
      vec3 ivory=mix(vec3(.22,.26,.36),vec3(.81,.89,1.),sheen);
      vec3 yellow=mix(c1,c2,.19);
      vec3 gold=mix(c0*.33,yellow,.29+.57*sheen)+c2*(.22*stripe+.43*sunBand);
      vec3 gem=variant<15.?vec3(.17,.007,.5):variant<25.?vec3(.0,.28,.36):vec3(.59,.006,.052);
      if(mat<1.5)col=shade*.31;
      else if(mat<2.5)col=yellow*(1.16+.86*fire)+c2*.21;
      else if(mat<3.5)col=mix(gold*.66,shade,.43);
      else if(mat<4.5){
        col=mix(shade,ivory,.19+.52*ridge+.19*sheen);
        if(variant>25.)col=mix(shade*.72,col,.29);
        if(variant<15.)col=mix(col,gold,.19);
        col+=vec3(.11,.15,.22)*stripe+c2*sunBand*.38;
      }
      else if(mat<5.5)col=ivory*(.87+.28*(1.-ridge))+c2*(.14+.27*fire);
      else if(mat<6.5)col=gold*1.18;
      else if(mat<7.5)col=mix(c0*.28,gold,.32+.27*stripe);
      else if(mat<8.5)col=gem*(.26+2.42*sheen+1.6*fire)+vec3(.42,.63,1.)*pow(stripe,4.)*.52;
      else if(mat<9.5)col=mix(vec3(.012,.008,.013),c0*.27,brushed);
      else col=gold*.91+c2*(.11+.18*sheen);
      col+=c2*.17*pow(1.-facing,3.);
      ${toon?'col=mix(vec3(.045,.018,.006),floor(col*5.+.42)*.2,step(.18,facing));':''}
      ${paint?'col*=.73+.54*step(.48,sheen);':''}
    `:''}
    ${arrow?`
      vec3 nn=faceforward(N,-V,N);
      vec3 reflection=reflect(-V,nn);
      float polish=pow(sat(.5+.5*reflection.y),6.)+.27*pow(sat(.5+.5*reflection.x),4.);
      float fibre=grain(vec2(vLocal.x*4.,vLocal.y*245.+vLocal.z*103.));
      vec3 shaft=mix(c0*.33,vec3(.19,.084,.036),fibre)*(.5+light);
      vec3 steel=mix(vec3(.048,.09,.16),vec3(.76,.87,.94),sat(light*.79+polish));
      steel+=c2*(.22+spec)*coord.x+edge*c1*.7;
      float gold=step(.73,coord.x);
      float feathers=1.-step(-.4,vLocal.x);
      col=mix(shaft,mix(steel,mix(c1,c2,.4)*(.74+light),feathers),step(.29,coord.x));
      col=mix(col,mix(c1,c2,.24+.46*light)*(1.+polish),gold);
      col+=c2*step(.91,coord.x)*(.23+.62*spec);
      ${body.variant===17?'col=mix(c0*.28,c1,.23+edge*.69)+c2*(line+pow(facing,6.)*.92);':''}
    `:''}
    ${natural?'col=mix(col,vec3(dot(col,vec3(.24,.68,.08))),.24)*.73;':''}
  `,{order:5})
}
