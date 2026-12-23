import * as T from 'three'
import {noise3} from '../../effects/formKit/glsl.js'
import {sealPaint} from '../../effects/formKit/circle.js'

// Light of the candles at the columns, worked out from the place alone: they
// stand in rows, so one formula serves all of them.
const lit=`
uniform float candle;
vec3 candleAt(vec3 p){
  float z=mod(p.z,BAY)-BAY*.5;
  vec3 d=vec3(abs(p.x)-CANDLE,p.y-3.1,z),c=p-vec3(0.,3.6,-43.);
  return vec3(1.,.50,.19)*candle*(1.9/(1.+.40*dot(d,d))+.85/(1.+.020*dot(c,c)));
}
// The moon falls through the tall lights on the left and paints their glass
// on whatever it meets.
vec3 moonAt(vec3 p,vec3 n){
  float s=(p.x+22.)/.80,face=dot(n,vec3(-.80,.58,-.14));
  if(s<0.||face<=0.)return vec3(0.);
  vec2 w=vec2(mod(p.z-.14*s,BAY)-BAY*.5,p.y+.58*s);
  float top=12.9+4.6*sqrt(max(0.,1.-abs(w.x)/3.7)),blur=.05+.012*s;
  float inside=smoothstep(3.7+blur,3.7-blur,abs(w.x))*smoothstep(3.9-blur,3.9+blur,w.y)*smoothstep(top+blur,top-blur,w.y);
  if(inside<=0.)return vec3(0.);
  float bars=1.-.8*smoothstep(.16+blur,.10,abs(abs(w.x)-1.233)),k=cellular(vec3(floor(w*vec2(.9,.5)),4.)),mist=lattice(vec3(w*1.6,2.));
  vec3 c=k<.55?vec3(.34,.60,1.):k<.78?vec3(.55,.80,1.):k<.90?vec3(1.,.30,.28):vec3(1.,.74,.32);
  return mix(vec3(.45,.66,1.),c,.75)*inside*bars*(.55+.7*mist)*face*MOON;
}
`
// Cut stone: courses of blocks with mortar, a tone for every block, worn
// edges, damp near the floor. style.blocks: width and height of a block,
// width 0 leaves the joints of a drum only.
export function stone({color,rough=.8,metal=.04,roughAt='',metalAt='',moon=1.5,double=false,blocks=[1.9,.86],dirt=1,moving=false,physical=false,extra='',extraHead='',uniforms={},key='stone',vertexHead='',vertex='',candle,bay=12,row=11.4,glow=1,defines={}}){
  const material=new (physical?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color,roughness:rough,metalness:metal,...(double?{side:T.DoubleSide}:{}),...(physical||{})})
  const own={candle,...uniforms}
  material.defines={...material.defines,BAY:bay.toFixed(2),CANDLE:row.toFixed(2),OCTAVES:3,MOON:moon.toFixed(2),...defines,...(moving?{STONE_MOVING:1}:{})}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,own)
    shader.vertexShader='varying vec3 vStone,vFace,vPlace;\n#ifdef STONE_MOVING\nattribute float own;varying float vOwn;\n#endif\n'+vertexHead+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 seated=vec4(transformed,1.);
      vStone=transformed;vFace=normal;
      #ifdef STONE_MOVING
        vOwn=own;
        vStone=transformed*length(instanceMatrix[1].xyz)+own*41.7;
      #endif
      ${vertex}
      #ifdef USE_INSTANCING
        #ifndef STONE_MOVING
          seated=instanceMatrix*seated;
          vStone=seated.xyz;vFace=mat3(instanceMatrix)*normal;
        #else
          seated=instanceMatrix*seated;
        #endif
      #endif
      vPlace=(modelMatrix*seated).xyz;
    `)
    shader.fragmentShader=`varying vec3 vStone,vFace,vPlace;
#ifdef STONE_MOVING
varying float vOwn;
#endif
`+noise3+lit+extraHead+`
float stoneHigh;
`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      stoneHigh=0.;
      {
        vec3 p=vStone,n=abs(normalize(vFace));
        float grain=lattice(p*9.),wide=strata(p*.42+7.),fine=lattice(p*27.);
        vec2 q=n.y>.72?p.xz:n.x>n.z?p.zy:p.xy,size=vec2(${blocks[0].toFixed(3)},${blocks[1].toFixed(3)});
        float joint=1.,own=.5;
        #ifndef STONE_MOVING
        if(size.y>0.){
          float course=floor(q.y/size.y);
          vec2 c=vec2(size.x>0.?q.x/size.x+.5*mod(course,2.)+.21*sin(course*4.1):.5,q.y/size.y),f=fract(c);
          vec2 d=min(f,1.-f)*vec2(size.x>0.?size.x:9.,size.y);
          joint=min(d.x,d.y);
          own=cellular(vec3(floor(c),3.));
        }
        #else
          own=vOwn;
          // Fresh faces are pale, their broken edges paler still.
          grain=lattice(p*17.);fine=lattice(p*46.);
          diffuseColor.rgb*=(.80+.34*strata(p*3.6))*(.80+.36*fine);
        #endif
        float px=fwidth(joint),fade=1.-smoothstep(.10,.40,px),edge=joint+.022*(grain-.5);
        float mortar=(1.-smoothstep(.014,.034+px,edge))*fade,worn=(1.-smoothstep(.02,.12,edge))*fade;
        stoneHigh=-.020*mortar-.010*worn+.0065*grain+.0028*fine;
        diffuseColor.rgb*=(.74+.34*own)*(.70+.62*wide)*(.90+.20*fine);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.37,.44),mortar);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.02,.86),.5*smoothstep(.45,.8,lattice(p*.21+3.)));
        ${dirt?`diffuseColor.rgb*=mix(.52,1.,smoothstep(-.1,3.8,vPlace.y+1.4*wide));
        float run=lattice(vec3(q.x*1.7,q.y*.16,5.));diffuseColor.rgb*=1.-.34*smoothstep(.55,.85,run)*smoothstep(.3,.7,wide)*step(n.y,.7);`:''}
      }
      ${extra}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+roughAt)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+metalAt)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);
        float det=dot(sx,a);
        vec2 slope=vec2(dFdx(stoneHigh),dFdy(stoneHigh))*(1.-smoothstep(.006,.035,length(fwidth(vPlace))));
        normal=normalize(abs(det)*normal-sign(det)*(slope.x*a+slope.y*b)*.85);
      }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(candleAt(vPlace)*${glow.toFixed(2)}+moonAt(vPlace,normalize(cross(dFdx(vPlace),dFdy(vPlace)))));`)
      .replace('#include <opaque_fragment>',`
      float aerial=1.-exp(-.021*max(0.,length(vViewPosition)-9.));
      outgoingLight=mix(outgoingLight,vec3(.024,.046,.092),aerial*.70);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'cathedral-'+key+'-'+blocks+dirt+glow
  return material
}

// The floor: every slab has its own marble, a polish that fails at the edges,
// brass let into the middle and cracks where a hit hurt it.
export const floorPaint={
  rough:'roughnessFactor=mix(.88,mix(.27,.30,brass),gloss);',metal:'metalnessFactor=mix(metalnessFactor,.9,brass);',vertexHead:'attribute vec2 seat;attribute float hurt;varying vec2 vSeat;varying float vHurt;\n',vertex:'vSeat=seat+transformed.xz;vHurt=hurt;',
  head:sealPaint+`
varying vec2 vSeat;varying float vHurt;
float crackedAt(vec2 p,float seed){
  // Distance to the border between the two nearest seeds of a loose grid.
  vec2 cell=floor(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 c=cell+vec2(float(x),float(y));
    float d=length(c+.12+.76*cellular3(vec3(c,seed)).xy-p);
    if(d<a){b=a;a=d;}else b=min(b,d);
  }
  return b-a;
}
`,
  body:`
  float gloss=1.,brass=0.;
  {
    vec2 p=vSeat;float id=cellular(vec3(floor(p/SLAB+.5),9.)),tint=cellular(vec3(floor(p/SLAB+.5),2.));
    float vein=abs(strata(vec3(p*1.5+id*31.,id*7.))-.5),thin=smoothstep(.022,.002,vein)*(.35+.65*lattice(vec3(p*1.9,3.)));
    float checker=mod(floor(p.x/SLAB+.5)+floor(p.y/SLAB+.5),2.);
    diffuseColor.rgb*=mix(vec3(.62,.70,.86),vec3(1.24,1.20,1.16),checker*.75+.25*tint);
    diffuseColor.rgb+=vec3(.10,.125,.165)*thin*(.35+.65*checker);
    vec2 d=.5*SLAB-abs(p-floor(p/SLAB+.5)*SLAB);
    float rim=min(d.x,d.y),px=fwidth(rim),chip=rim-.03*lattice(vec3(p*7.,1.));
    float gap=1.-smoothstep(.006,.022+px,chip);
    diffuseColor.rgb*=1.-.75*gap;
    stoneHigh=.0032*lattice(vec3(p*6.,2.))-.02*(1.-smoothstep(0.,.045,chip));
    vec2 q=p/8.4;
    if(length(q)<1.22){
      vec4 s=sealAt(q,12.,vec2(8.,3.),2.);
      brass=max(s.x,s.y*.9)*(1.-gap)*(.45+.55*smoothstep(.30,.55,strata(vec3(p*1.3,6.))));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.235,.095),brass);
    }
    float strip=1.-smoothstep(.03,.045,abs(abs(p.x)-8.95));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.235,.095),strip);
    brass=max(brass,strip);
    if(vHurt>.01){
      float big=crackedAt(p*.95+3.,4.),small=crackedAt(p*2.7+9.,8.),width=.085*vHurt;
      float crack=max(smoothstep(width,width*.25,big),smoothstep(width*.75,0.,small)*smoothstep(.35,.9,vHurt));
      diffuseColor.rgb*=1.-.88*crack;
      stoneHigh-=.05*crack;
      gloss*=1.-.75*crack;
      diffuseColor.rgb*=1.-.25*vHurt;
      gloss*=1.-.55*vHurt;
    }
    float damp=smoothstep(.40,.68,strata(vec3(p*.17,1.)));
    gloss*=.55+.45*damp;
  }`
}
