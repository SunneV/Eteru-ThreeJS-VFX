import {grit} from '../../../../core/matter/grit.js'
import {inked} from '../../shaders.js'
import {opticalField} from './volume.js'

const varying=`
  varying vec3 localPos,outward;
  varying float pigment;
`
export const stoneVertex=varying+`
  attribute float mineral;
  void main(){
    localPos=position;
    outward=normal;
    pigment=mineral;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
export const stoneFragment=varying+opticalField+inked+grit+`
  uniform vec3 sun,socket;
  uniform float snow,height,grain;
  void main(){
    vec3 n=normalize(outward);
    vec3 p=(localPos-socket)/height;
    vec2 uv=vec2(p.x+p.z*.72,p.y+.13*p.x-.07*p.z);
    vec2 strata=vec2(p.z-.72*p.x,p.y-.04*p.z);
    float rock=noise(uv*vec2(54.,27.))*.61+noise(strata*vec2(68.,32.))*.39;
    float paper=noise(strata*143.),split=noise(uv*vec2(34.,7.));
    float crack=abs(noise(strata*vec2(23.,5.)+rock*.43)-.51);
    float layer=abs(fract(uv.y*22.+rock*.36+.09*paper)-.52);
    float dry=1.-smoothstep(.0,.075,layer);
    #ifdef LAYERED
      // Basalt laminae cut across adjacent columns. Sample the shared
      // spatial tile so the fracture is continuous from the side to the top.
      vec4 coarse=grit(p*vec3(48.,81.,48.));
      vec4 fleck=grit(p.yzx*158.+coarse.xyz*.78);
      float vein=abs(fract(uv.y*34.+.26*split+.21*coarse.x)-.5);
      float shelf=1.-smoothstep(.0,.118,vein);
      vec3 gradient=(coarse.zwy-.5)*.51+(fleck.xzy-.5)*.18;
      n=normalize(n+gradient-n*dot(n,gradient));
    #endif
    float sunlit=dot(n,sun);
    float tone=.31+.35*sunlit+.13*n.y+pigment+.24*(rock-.5)+.25*(split-.5);
    float open=lightAt(localPos+voxel*n*.41).y;
    vec3 stone=mix(vec3(.076,.097,.14),vec3(.445,.521,.57),smoothstep(.05,.73,tone));
    stone=mix(stone,vec3(.795,.722,.602),.76*smoothstep(.57,1.08,tone));
    stone*=.83+paper*.26-.18*dry-.26*(1.-smoothstep(.0,.059,crack));
    float rim=1.-smoothstep(.085,.44,-p.y);
    float moss=smoothstep(.42,.71,n.y*.26+.41*rock+.23*paper+.27*split)*rim;
    vec3 patina=mix(vec3(.078,.149,.095),vec3(.47,.56,.184),smoothstep(.05,.98,tone));
    stone=mix(stone,patina,moss);
    #ifdef LAYERED
      float glint=smoothstep(.71,.91,fleck.w)*smoothstep(-.1,.71,sunlit);
      float lichen=smoothstep(.60,.86,coarse.g*.68+.32*fleck.z)*rim;
      float lee=clamp(.52-.48*sunlit,0.,1.);
      stone=mix(stone,patina*1.36,lichen*.82);
      stone*=1.08+.31*(coarse.x-.5)-shelf*.32;
      stone+=vec3(.135,.154,.19)*(.52*lee+.17*open+.99*glint);
      stone+=vec3(.116,.083,.061)*smoothstep(.58,.78,coarse.y)*open;
    #endif
    float stain=smoothstep(.36,.64,snow*max(.0,n.y)+.64*(rock-.5)+.35*(paper-.5));
    stone=mix(stone,mix(vec3(.36,.50,.66),vec3(.95,.97,1.),tone),stain);
    float dark=1.-.41*exp(-dot(p,p)*37.);
    stone*=dark*(.57+.43*open);
    stone+=(noise(uv*431.)-.5)*.043*grain;
    gl_FragColor=vec4(inked(stone),1.);
  }
`
