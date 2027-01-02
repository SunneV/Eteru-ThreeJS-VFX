import {cutStone} from '../stone.js'
import {sealPaint} from '../../core/formKit/circle.js'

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
export const stone=({candle,moon=1.5,bay=12,row=11.4,glow=1,uniforms,defines,...rest}:
  Parameters<typeof cutStone>[0] & {candle:{value:number},moon?:number,bay?:number,row?:number})=>cutStone({...rest,glow,family:'cathedral',light:lit,
  uniforms:{candle,...uniforms},defines:{BAY:bay.toFixed(2),CANDLE:row.toFixed(2),MOON:moon.toFixed(2),...defines},
  shine:`totalEmissiveRadiance+=diffuseColor.rgb*(candleAt(vPlace)*${glow.toFixed(2)}+moonAt(vPlace,normalize(cross(dFdx(vPlace),dFdy(vPlace)))));`,
  air:`float aerial=1.-exp(-.021*max(0.,length(vViewPosition)-9.));
      outgoingLight=mix(outgoingLight,vec3(.024,.046,.092),aerial*.70);`})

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
