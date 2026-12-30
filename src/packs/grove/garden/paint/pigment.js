import {grit} from '../../../../core/matter/grit.js'
import {surface} from '../../light.js'
import {inked,shrubPaint,treePaint} from '../../shaders.js'
import {channel} from './surface.js'
import {sapLight} from './sap.js'
import {leafLight} from './bounce.js'
import {wood} from './timber.js'

const grove=`
  #ifdef CANOPY
    const vec2 form=vec2(.424,.18);
    #define rest localPos
    #define PAPER_LEAF
    #define patch_ mark
    #ifdef SHRUB
`+shrubPaint+`
    #else
`+treePaint+`
    #endif
    #undef patch_
    #undef rest
    #undef PAPER_LEAF
  #endif
`

const leaves=`
  vec3 foliage(vec4 texel,inout vec3 n,float lit,float value,out float pigment){
    float k=stroke.x;
    pigment=.71;
    float tone=.39+stroke.y+.36*lit+(value-.52)*.25;
    float border=0.;
    #ifdef CANOPY
      pigment=texel.r;
      vec3 detail=vec3(texel.r,texel.g,fract(card.y))-vec3(.72,.5,.5);
      n=normalize(n+detail*.58);
      lit=dot(n,sun);
      if(customInk.r<0.)return paint(texel,n,normalize(sight));
      tone+=(texel.r-.72)*.66+(texel.g-.5)*grain*.14;
      border=1.-smoothstep(.43,.75,texel.a);
    #endif
    #if defined(BLADE) || defined(ACCENT)
      float side=abs(mark.x*2.-1.);
      n=normalize(n+vec3(value-.52,sin(mark.y*91.+side*5.)*.26,mark.x-.5)*.24);
      float l=mark.y;
      float rib=1.-smoothstep(.0,.066,side);
      #ifdef BLADE
        #ifdef LAYERED
          if(k>5.85&&k<8.38){
            float wet=4.*l*(1.-l);
            float curve;
            // The broad shoulder of a birch leaf breaks into small
            // teeth and narrows to a long triangular drip tip.
            if(k>7.5){
              float saw=abs(fract(l*13.+.22*value)-.5);
              curve=min(.11+smoothstep(.0,.32,l),(1.-l)*(1.96-.82*l))*(.924+.152*saw);
            }else curve=k<6.55?wet*(1.07-.35*l):pow(max(.0,wet),.70)*(1.08-.32*l);
            float steps=fract(k+.03)>.15?2.:3.;
            float edge=side*(.43+.57*min(1.,min(l,1.-l)*steps));
            float vein=abs(fract(l*7.+.094*value-edge*.88)-.5);
            float margin=curve*(.97+.052*vein+.043*(value-.51));
            if(edge>margin)discard;
            float depth=edge/max(margin,.001);
            float ribs=(1.-smoothstep(.0,.11,vein))*depth*(1.-depth);
            tone+=.52*ribs-.073*depth+.093*step(.5,mark.x);
            n=normalize(n+vec3(.11*depth,.28*ribs,.085*sign(mark.x-.5)));
            border=smoothstep(.86,1.,depth);
          }else
        #endif
        if(abs(k-1.)<.1){
          float needle=abs(fract(l*14.-side*1.61+value*.27)-.5);
          if(side>.28+needle*1.51+value*.15)discard;
          tone+=needle*.37-.19+.14*l-.08*side;
        }else if(abs(k-4.)<.1){
          float stria=sin(237.*l-side*9.5+1.6*value);
          float cuticle=sin(363.*l-22.*side+.49*stria);
          tone+=.078*stria-.089*step(.5,mark.x)+.026*cuticle+.08*l-.086*side;
          n=normalize(n+vec3(.09*stria,.06*cuticle,.08*stria));
        }else if(abs(k-3.)<.1){
          tone+=sin(mark.x*20.)*.061-.072*side+.043*sin(l*47.-side*3.);
        }else if(side>.94+.065*value)discard;
        tone+=.13*rib;
        border=max(border,smoothstep(.91,1.,side));
      #else
        #ifdef LAYERED
          // Keep the notch and the pale margin when the cupped petal is
          // smaller than a few pixels. Narrow veins fan out from the tube.
          if(k>4.5){
            float d=side*side;
            float cleft=k>5.5?.046*(1.-smoothstep(.0,.28,side)):0.;
            float edge=1.-.23*d*d-cleft-.024*(.66-value);
            if(l>edge)discard;
            float streak=abs(fract(mark.x*7.+.06*value+.14*l)-.5);
            float highlight=smoothstep(.014,.128,edge-l);
            float fan=(1.-smoothstep(.0,.10,streak))*(1.-l);
            tone+=.15*fan+.105*(1.-highlight)+.067*side-.158*(1.-l);
          }
        #endif
        if(k>.5&&k<1.5){
          float cone=fract(8.*l+.12*cos(44.*mark.x+floor(l*8.)*3.14));
          tone+=cone*.42-.24;
        }else if(k>1.5)tone+=.19*mark.y-.09+.046*sin(mark.x*26.);
      #endif
    #endif
    vec3 cool=shade*vec3(.92,1.,1.10)+vec3(.007,.012,.018);
    tone+=.15*n.y-.08;
    vec3 c=mix(cool,body,smoothstep(.03,.54,tone));
    c=mix(c,light,smoothstep(.52,.94,tone));
    float rim=1.-abs(dot(n,normalize(sight)));
    c+=rim*rim*vec3(.022,.035,.036)*(.45+.44*shine)+light*shine*.15*smoothstep(.81,1.,tone);
    if(customInk.r>=0.){
      vec3 wash=mix(customInk*vec3(.26,.26,.45),customInk,smoothstep(-.19,.82,tone));
      c=mix(wash,mix(vec3(1.,.98,.83),customInk,.55),smoothstep(.7,1.08,tone));
    }
    return c*(1.-border*grain*.16);
  }
`

export const fragment=channel+inked+surface+grit+`
  uniform vec3 shade,body,light,glow,moss,umber,ochre,sun,seen;
  uniform sampler2D sheet;
  uniform float shine,grain,height,natural,gate,stump,snow,time;
`+wood+grove+leaves+sapLight+leafLight+`
  void main(){
    #ifdef CANOPY
      vec4 texel=texture2D(sheet,mark);
      if(texel.a<cut())discard;
    #else
      vec4 texel=vec4(0.);
    #endif
    vec3 p=localPos/height;
    #ifndef BARK
    if(p.y<-.001)discard;
    #endif
    // Sampling the rest volume keeps the wash attached as boughs bend.
    // The finer octave breaks up the repeating lattice in all directions.
    vec4 pool=grit(p*35.7);
    vec4 grain3=grit(139.4*p.yzx+1.83*pool.xyz);
    float value=pool.x*.64+.36*grain3.x;
    if(gate>.001){
      float taper=clamp(length((localPos-seen).xz)/height,0.,.86);
      if(localPos.y>stump&&gate>taper+.11*value)discard;
    }
    #ifdef DEPTH_ONLY
      gl_FragColor=vec4(0.);
      return;
    #endif
    vec3 n=outward/max(.0001,length(outward));
    float lit=dot(n,sun);
    vec3 viewDir=normalize(sight);
    float open=.19+.81*visibility.y,clear=.028+.972*visibility.x;
    float pass=clamp(.65*clear+.35*open,0.,1.);
    #ifdef BARK
      float white,seam;
      vec3 c=timber(value,n,viewDir,white,seam);
      lit=dot(n,sun);
      float relief=smoothstep(-.82,.79,lit+.13*value);
      float rim=1.-abs(dot(n,viewDir));
      float air=mix(pass,.74+.26*pass,white);
      c*=mix(vec3(.32,.43,.48),vec3(.81+.33*relief),air);
      c+=umber*rim*rim*.20;
      float bounce=visibility.z*(1.-pass)*(1.-white)*(.68+.32*rim);
      vec3 indirect=mix(ochre*vec3(.39,.34,.26),vec3(.19,.235,.30),n.y*.5+.5);
      c+=indirect*bounce*clamp(.66+.26*relief+.91*stroke.y-.78*seam,0.,1.);
      float foot=smoothstep(.0,.052,p.y);
      c*=mix(.54+.16*value,1.,foot);
      c+=vec3(.085,.091,.115)*(.3+.70*rim)*(1.-pass)*(.41+.59*max(-n.y,0.));
      #ifdef LAYERED
        c=reflectedWood(c,n,viewDir,pass,seam,value);
      #endif
      if(natural>0.){
        vec3 woodLight=inked(c*mix(1.38,.94,white)+.018);
        c=mix(c,natural_(woodLight,n,viewDir,sun,clear,open+.27*bounce,.78,0.),natural*.84);
      }
    #else
      float pigment_;
      vec3 c=foliage(texel,n,lit,value,pigment_);
      lit=dot(n,sun);
      float through=smoothstep(-.43,.95,lit)*pass;
      c*=mix(vec3(.47,.54,.67),vec3(.99,1.,.992),pass);
      c+=vec3(.014,.019,.027)*(.68+.32*open)+.025*c*through;
      if(natural>0.){
        vec3 albedo=c*.91+.012;
        #ifdef CANOPY
          vec3 tone=mix(mix(body,light,.30+.125*card.z),light,step(2.5,card.w)*step(card.w,4.5)*.6);
          if(customInk.x<0.)albedo=mix(albedo,tone,.83);
        #endif
        vec3 sunlit=natural_(inked(albedo)*(.55+.75*pigment_),n,viewDir,sun,clear,open*(.45+.55*pigment_),.48,.88);
        c=mix(c,sunlit,natural*.82);
      }
      #ifdef LAYERED
        c=bounced(c,n,viewDir,pass,clear,open,value,pigment_);
      #endif
    #endif
    #ifdef CANOPY
      // Retain the veins in direct light. Subtract the alpha-weighted
      // mean so texture filtering preserves the colour of the canopy.
      float fibre=texel.r-.80*texel.a;
      c*=1.+.72*fibre-.26*(1.-texel.a);
    #endif
    #ifdef SAP
      #ifdef BARK
        c+=warmWood(n,p,seam,value)*(.53+.81*shine);
      #else
        if(stroke.x>3.5)c=kernel(n,viewDir,(localPos-hearth.xyz)/hearth.w,value);
      #endif
    #endif
    float sky=clamp(.26+.75*p.y+.15*n.y,0.,1.);
    if(snow>0.){
      float crystals=pool.y*.38+grain3.y*.62;
      #ifdef LAYERED
        float flakes=.88*(value-.5)+.55*(crystals-.51);
        float thickness=stroke.z*(.68+.32*visibility.y)+flakes*smoothstep(.0,.32,stroke.z);
      #else
        float thickness=stroke.z*(.68+.32*visibility.y)+.88*(value-.5)+.55*(crystals-.51);
      #endif
      #ifdef BLADE
        #ifdef LAYERED
          // Broad pleated fans and palm pinnae are their own snow
          // surface. A film collects along the keel before the tips.
          bool wide=stroke.x>2.5&&stroke.x<4.5;
          float ridge=1.-abs(2.*mark.x-1.);
          // Both halves of a pleat can have opposite winding. Test the
          // transported upper normal, never the triangle winding.
          float upper=dot(viewDir,outward/max(.0001,length(outward)));
          thickness*=(wide?1.12+.09*ridge:.69)*smoothstep(-.075,.115,upper);
        #else
          thickness*=.69;
        #endif
      #endif
      #ifdef BARK
        thickness*=.64;
      #endif
      float frosting=smoothstep(.38,.76,thickness);
      #ifdef CAP
        if(thickness<.54)discard;
        frosting=1.;
      #endif
      float sunlight=.13+.22*lit+.14*sky+.11*open+.29*clear;
      float floc=.39*(value-.5)+.20*(crystals-.5);
      vec3 drift=mix(vec3(.29,.42,.653),vec3(1.,.99,.926),clamp(sunlight+floc,.09,1.));
      drift.b+=.083*(1.-clear)+.041*(1.-frosting);
      #ifdef LAYERED
        float ice=clamp(sunlight+.57*floc-.216*visibility.w,0.,1.);
        float lip=smoothstep(.04,.65,.62-thickness);
        vec3 blue=mix(vec3(.245,.336,.553),vec3(.666,.806,.948),smoothstep(.0,.68,ice));
        drift=mix(blue,vec3(1.,.992,.934),smoothstep(.49,1.,ice));
        drift+=vec3(.89,.94,1.)*(.44*floc+.037*lip);
        drift+=mix(body,light,.61)*lip*.071;
        drift+=vec3(.126,.145,.16)*smoothstep(.713,.872,crystals)*clear;
      #endif
      c=mix(c*mix(vec3(1.),vec3(.86,.95,1.08),snow),drift,frosting);
    }
    c+=(grain3.w-.5)*.042*grain;
    #ifdef LAYERED
      // A soft shoulder preserves warm fibres in white flowers and ice.
      float peak=max(max(c.r,c.g),c.b);
      float excess=max(0.,peak-.79);
      c*=1.-excess*excess/((.224+excess)*max(.79,peak));
    #endif
    gl_FragColor=vec4(inked(c),1.);
  }
`
