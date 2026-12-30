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
export const stoneFragment=varying+opticalField+inked+`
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
    float stain=smoothstep(.36,.64,snow*max(.0,n.y)+.64*(rock-.5)+.35*(paper-.5));
    stone=mix(stone,mix(vec3(.36,.50,.66),vec3(.95,.97,1.),tone),stain);
    float dark=1.-.41*exp(-dot(p,p)*37.);
    stone*=dark*(.57+.43*open);
    stone+=(noise(uv*431.)-.5)*.043*grain;
    gl_FragColor=vec4(inked(stone),1.);
  }
`
