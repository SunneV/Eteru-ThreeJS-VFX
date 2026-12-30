import {barkPaint} from '../../shaders.js'

// Surface gradient of the bark wash. The derivative basis follows the actual
// wood, even at a fork or at the seam in the cylindrical parametrisation.
export const wood=`
  #ifdef BARK
    #define wrap mark
    #define branch customInk
    #define rest (localPos*(7.4/height))
    #define bark mix(umber,vec3(.057,.092,.057),.44)
    #define pale vec3(.79,.83,.76)
    #define collar vec4(1.09,.054,.49,.136)
    #define top vec3(3.2,5.4,.24)
`+barkPaint+`
    #undef wrap
    #undef branch
    #undef rest
    #undef bark
    #undef pale
    #undef collar
    #undef top
    uniform sampler2D barkRelief;
    uniform float paleBase;
    vec3 grainNormal(vec3 n,vec2 slopes,float amount){
      vec3 u=dFdx(localPos),v=dFdy(localPos);
      vec2 s=dFdx(mark),t=dFdy(mark);
      float hand=sign(s.x*t.y-s.y*t.x);
      vec3 tangent=(u*t.y-v*s.y)*hand;
      vec3 across=(v*s.x-u*t.x)*hand;
      tangent-=n*dot(n,tangent);
      across-=n*dot(n,across);
      tangent/=max(.000001,length(tangent));
      across/=max(.000001,length(across));
      float normalZ=sqrt(max(.05,1.-dot(slopes,slopes)));
      return normalize(n*normalZ+(tangent*slopes.x+across*slopes.y)*amount);
    }
    vec3 timber(float value,inout vec3 n,vec3 eye,out float white,out float seam){
      float kind=stroke.x;
      bool silver=abs(kind-1.)<.1,green=abs(kind-4.)<.1||abs(kind-3.)<.1;
      float angle=mark.x*6.2831853;
      float rings=max(0.,customInk.x);
      float ramp=mark.y+sin(angle*2.+3.2*mark.y)*.0028;
      float grainScale=clamp(customInk.z*20.,.22,1.);
      vec2 pos=vec2(mark.x,mark.y*max(.88,-customInk.x));
      vec4 coarse=texture2D(barkRelief,pos);
      vec4 fine=texture2D(barkRelief,pos*vec2(3.,2.7)+.391);
      float line=ring(vec2(mark.x*8.,ramp*99.),8.);
      float dry=silver||green?.16:kind==2.?.41:1.;
      float fibers=mix(coarse.b,fine.b,.36);
      float crack=(coarse.a+.57*fine.a)*dry;
      seam=crack;
      float ringPos=fract(ramp*rings+.056*value);
      float joint=step(.5,rings)*(1.-smoothstep(.0,.13,ringPos));
      vec2 slopes=(coarse.rg-.5)*1.61+(fine.rg-.5)*.57;
      slopes.y+=.39*joint;
      n=grainNormal(n,slopes,dry*(.38+.51*grainScale));
      float lit=dot(n,sun);
      vec3 base;
      float paper;
      vec3 wash=paintBark(n,eye,lit,base,white,paper);
      float tone=.19+.42*lit+.39*(fibers-.55)+stroke.y;
      vec3 c=mix(umber,ochre,clamp(tone,0.,1.));
      if(silver){
        float oil=ring(vec2(mark.x*4.,ramp*43.),4.);
        c=mix(vec3(.33,.31,.36),vec3(.95,.94,.84),.40+tone*.84);
        c=mix(c,umber,smoothstep(.66,.88,line*.75+oil*.36)*.94);
        #ifdef LAYERED
          // Birch bark breaks into short, overlapping horizontal strips.
          // Let dark cambium show through at torn margins and near soil.
          float peel=ring(vec2(mark.x*7.+.06*value,ramp*87.+coarse.b*.36),7.);
          float sliver=ring(vec2(mark.x*4.,ramp*142.+fine.b*.43),4.);
          float torn=smoothstep(.71,.91,peel*.53+sliver*.39+.27*value);
          float seam_=smoothstep(.64,.82,line*.68+oil*.22+.27*coarse.b);
          float base_=1.-smoothstep(.0,.136,localPos.y/height);
          vec3 birch=mix(vec3(.29,.284,.34),vec3(.923,.91,.819),.37+.66*tone);
          birch+=vec3(.094,.088,.087)*(peel-.4)+.065*(fine.b-.52);
          // Overlapping paper lips catch warm light above short cool
          // shadows. A sheltered trunk takes some colour from its crown.
          float lip=smoothstep(.52,.89,peel+.31*(oil-.5));
          float patina=1.-smoothstep(.0,.32,localPos.y/height+.24*(fibers-.5));
          float seenSky=clamp(visibility.x*.67+visibility.y*.33,0.,1.);
          birch*=mix(vec3(.79,.86,.88),vec3(.95,.954,.93),seenSky);
          birch+=vec3(.127,.11,.08)*lip*(1.-torn)-.061*(1.-lip)*sliver;
          c=mix(birch,umber,clamp(.2*base_+.81*seam_+.53*torn,0.,.94));
          c=mix(c,c*vec3(.64,.74,.58),patina*(.57+.43*peel));
          white=.53+.21*seenSky;
        #else
          white=.79;
        #endif
      }else if(abs(kind-7.)<.1){
        c=mix(c,mix(vec3(.17,.21,.23),vec3(.76,.71,.64),tone),.58);
      }else if(green){
        c=mix(c,mix(body,light,tone),.72);
        white=0.;
      }else{
        float foot=kind==0.?.87:kind==5.?.42:.16;
        foot*=paleBase*(1.-.81*smoothstep(.032,.067,customInk.z));
        #ifdef LAYERED
          // Let warm bark show through the old lime wash, feathering it
          // along the longitudinal fibres instead of a horizontal band.
          float taper=1.-smoothstep(.002,.171,localPos.y/height+.15*(.5-fibers));
          foot*=.12+.32*taper;
          c=mix(c,wash,mix(.39,foot,white));
        #else
          c=mix(c,wash,mix(.41,foot,white));
        #endif
        white*=foot;
        if(abs(kind-6.)<.1)c*=.65;
      }
      float bevel=clamp(dot(n,sun)*.69+.38,0.,1.);
      float exposed=dry*grainScale;
      float edge=(1.-smoothstep(.0,.32,abs(fibers-.71)))*bevel;
      c*=1.+grain*(.24*(paper-.5)+.66*dry*(fibers-.5)-.71*crack)+.79*stroke.y-.49*joint;
      c+=ochre*(.142*edge-.065*crack)*exposed;
      if(rings>.5)c+=vec3(.12,.10,.079)*smoothstep(.85,1.,ringPos);
      #ifdef LAYERED
        // Tightly crossing red shoots and exposed root flares have a
        // deep contact shadow that goes away as the stems separate.
        float low=1.-smoothstep(.0,.27,localPos.y/height);
        float shelter=clamp(.19+.70*visibility.w+.26*(1.-visibility.y),0.,1.);
        c*=1.-low*shelter*(.28+.17*(1.-bevel));
        float field=coarse.b-.43;
        float split=clamp(.19+crack*1.14-.35*field,0.,1.);
        float sheen=abs(dot(n,eye));
        float ridges=exposed*(1.-smoothstep(.0,.14,abs(field-.26)));
        c*=1.+grain*exposed*(field*.36-.28*split);
        c+=ochre*(.09+.17*(1.-sheen))*ridges*(.53+.47*bevel);
      #endif
      return max(c,vec3(0.));
    }
  #endif
`
