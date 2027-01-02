import {optics,contactStreak,pressedAir,shafts,surroundings} from './optics.js'

// The camera remains in linear light until the final tone mapping pass.
export const reduceLight=`
    uniform sampler2D image;
    uniform vec2 inv;
    uniform float threshold;
    void main(){
      vec2 uv=screenUV;
      vec3 c=texture2D(image,uv).rgb*.25;
      c+=.125*(texture2D(image,uv+inv*vec2(1.,1.)).rgb+texture2D(image,uv+inv*vec2(-1.,1.)).rgb+
               texture2D(image,uv+inv*vec2(1.,-1.)).rgb+texture2D(image,uv-inv).rgb);
      c+=.0625*(texture2D(image,uv+inv*vec2(2.,0.)).rgb+texture2D(image,uv-inv*vec2(2.,0.)).rgb+
                texture2D(image,uv+inv*vec2(0.,2.)).rgb+texture2D(image,uv-inv*vec2(0.,2.)).rgb);
      float y=max(max(c.r,c.g),c.b);
      if(threshold>0.)c*=smoothstep(threshold*.55,threshold*1.72,y);
      gl_FragColor=vec4(min(c,vec3(16.)),1.);
    }`

// Marched bodies and thin rags have no samples of their own along an outline.
// Two short averages along the edge, kept only where they stay in range. Light
// is weighed by its tone, or one spark would eat the pixels beside it.
export const smoothEdges=`
    uniform sampler2D image;
    uniform vec2 inv;
    // The hottest spot of a blow can be more than a half float holds.
    vec4 seen(vec2 d){return min(max(texture2D(image,screenUV+d),0.),vec4(6000.));}
    float tone(vec3 c){float y=dot(c,vec3(.3,.59,.11));return sqrt(y/(1.+y));}
    vec4 near(vec2 d){vec4 c=seen(d);return vec4(c.rgb/(1.+max(c.r,max(c.g,c.b))),c.a);}
    void main(){
      vec4 m=seen(vec2(0.));
      float a=tone(seen(inv*vec2(-1.,1.)).rgb),b=tone(seen(inv).rgb);
      float c=tone(seen(-inv).rgb),d=tone(seen(inv*vec2(1.,-1.)).rgb),y=tone(m.rgb);
      float low=min(y,min(min(a,b),min(c,d))),high=max(y,max(max(a,b),max(c,d)));
      gl_FragColor=m;
      if(high-low<max(.025,high*.1))return;
      vec2 way=vec2((c+d)-(a+b),(a+c)-(b+d));
      way=clamp(way/(min(abs(way.x),abs(way.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*inv;
      vec4 one=.5*(near(way*-.1667)+near(way*.1667)),two=.5*one+.25*(near(way*-.5)+near(way*.5));
      one.rgb/=max(.002,1.-max(one.r,max(one.g,one.b)));two.rgb/=max(.002,1.-max(two.r,max(two.g,two.b)));
      float t=tone(two.rgb);
      gl_FragColor=t<low||t>high?one:two;
    }`

const sampling=`
    uniform sampler2D image,m1,m2,m3,m4;
    uniform bool pixelCenters;
    uniform vec2 inv;
    uniform float exposure,glare,hot,phase,alphaMode,mode,impact,rush,fringe,softness,facets,sat,grade,vignette,outline,bands,economy,whiteout,bloomSpike,exposureBoost,impactInk,inkFlip,fadeBlack;
    ${contactStreak}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+1.),f.x),f.y);
    }
    vec3 wide(sampler2D tex,vec2 uv,float radius){
      vec2 r=inv*radius;
      return .25*(texture2D(tex,uv+r).rgb+texture2D(tex,uv-r).rgb+
                   texture2D(tex,uv+vec2(-r.x,r.y)).rgb+texture2D(tex,uv+vec2(r.x,-r.y)).rgb);
    }
    ${optics}
    ${pressedAir}
    ${surroundings}
    ${shafts}
    vec3 film(vec3 c){
      c=max(vec3(0.),c*exposure);
      // A soft shoulder preserves the chroma of the hottest portions.
      const float knee=.49;
      vec3 color=min(vec3(knee),c)+(1.-knee)*(1.-exp(-max(vec3(0.),c-knee)/(1.-knee)));
      return max(vec3(0.),color*1.024-.0038);
    }`

const lens=`
      // Lock directed captures to pixel centers before lens distortion. Even a
      // sub-texel interpolation difference can cross an HDR conversion boundary.
      vec2 uv=rippled(pixelCenters?gl_FragCoord.xy*inv:screenUV);
      if(impact>.001){
        vec2 d=uv-.5;
        float r=length(d);
        uv-=d*impact*.013*exp(-16.*abs(r-.26));
      }
      vec3 farField=economy>.5?texture2D(m4,uv).rgb:wide(m4,uv,14.);
      if(hot>.001){
        float magnitude=clamp(dot(farField,vec3(1.,.5,.15)),0.,1.);
        vec2 p=uv*vec2(49.,22.)-vec2(.73,3.8)*phase;
        vec2 v=vec2(noise(p),noise(p*1.9+21.33))-.5;
        uv+=v*.006*hot*magnitude;
      }
      vec4 front=reconstruct(uv,texture2D(image,uv));
      vec3 light=front.rgb;
      if(mode<.5 && fringe>.001){
        vec2 shift=(uv-.5)*inv*fringe*10.;
        light.rb=mix(light.rb,vec2(texture2D(image,uv+shift).r,texture2D(image,uv-shift).b),.73);
      }
      if(mode>.5 && mode<1.5 && softness>.001){
        vec3 softLight=wide(image,uv,1.3+1.5*softness);
        light=mix(light,softLight,softness*.63);
      }
      if(hot>.001){
        vec2 dx=vec2(inv.x*.94,0.),dy=vec2(0.,inv.y*.94);
        vec3 soft=(texture2D(image,uv+dx).rgb+texture2D(image,uv-dx).rgb+
                   texture2D(image,uv+dy).rgb+texture2D(image,uv-dy).rgb)*.25;
        float variance=abs(soft.r-light.r);
        light=mix(light,soft,.39*smoothstep(.02,.38,farField.r)*(1.-smoothstep(.7,1.8,variance)));
      }`

const bloomAndMotion=`
      vec3 halo=economy>.5?.21*texture2D(m1,uv).rgb+.29*farField:.108*wide(m1,uv,1.45)+.11*wide(m2,uv,3.1)+.127*wide(m3,uv,6.45)+.152*farField;
      light=depthLens(uv,light,farField);
      halo+=scatter(uv,farField);
      halo*=glare*(1.+.42*impact);
      // Preserve focus at the optical axis. Sample only the outer frame
      // during pursuit, leaving the charged core and the tip sharply defined.
      if(economy<.5 && alphaMode<.5 && rush+impact>.015){
        vec2 d=uv-.5;
        float speed=min(1.,rush+.62*impact);
        vec2 v=d*(dot(d,d)*.38+.015)*speed;
        vec3 streaks=(texture2D(image,uv-v*.28).rgb+texture2D(image,uv-v*.58).rgb+
          texture2D(image,uv-v*.82).rgb+texture2D(image,uv-v).rgb)*.25;
        light=mix(light,streaks,smoothstep(.04,.31,dot(d,d))*.61*speed);
        halo+=streaks*.046*speed;
      }
      light=hushed(impactLens(uv,light))*(1.+.55*crest);
      halo+=lightShafts(uv);`

const toneAndAlpha=`
      float alpha=1.;
      if(alphaMode>.5){
        float e=max(max(halo.r,halo.g),halo.b);
        alpha=clamp(max(front.a,1.-exp(-e*1.4)),0.,1.);
        alpha=max(alpha,min(1.,.4*max(light.r,max(light.g,light.b))));
        light=film((light+halo)/max(alpha,.0001));
      }else{
        float falloff=smoothstep(.17,.79,length(uv-.5));
        light=film((light+halo)*(1.-.23*vignette*falloff*falloff));
        light+=.0023*(hsh(gl_FragCoord.xy)-.5);
      }
      gl_FragColor=vec4(max(light,vec3(0.)),alpha);
      #include <colorspace_fragment>`

const displayGrade=`
      if(mode>1.5||outline>.001){
        vec3 col=gl_FragColor.rgb;
        vec3 cx=texture2D(image,uv+vec2(inv.x*1.35,0.)).rgb;
        vec3 cy=texture2D(image,uv+vec2(0.,inv.y*1.35)).rgb;
        float edge=length(abs(cx-front.rgb)+abs(cy-front.rgb));
        if(mode>1.5){
          col=pow(max(vec3(.0),col),vec3(.94,1.04,1.06));
          vec3 blocks=floor(col*8.+.5)/8.;
          col=mix(col,blocks,facets);
          col+=.071*outline*smoothstep(.13,.41,edge);
        }else{
          col=mix(col,vec3(.055,.041,.08),min(1.,.51*outline)*smoothstep(.15,.83,edge));
        }
        gl_FragColor.rgb=clamp(col,0.,1.);
      }
      float grey=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
      vec3 graded=mix(vec3(grey),gl_FragColor.rgb,sat);
      gl_FragColor.rgb=clamp((graded-.44)*grade+.44,0.,1.)*alpha;
      if(whiteout>.001)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),clamp(whiteout,0.,1.))*alpha;
      if(impactInk>.001){
        float ang=atan(uv.y-.5,uv.x-.5);
        float streaks=noise(vec2(ang*26.,length(uv-.5)*4.-phase*18.));
        float luma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        // A hit in the picture pulls the ink out of its own point.
        if(impactRay.z>.001){
          vec2 ray=uv-impactRay.xy,way=normalize(ray+.00001);
          streaks=.6*noise(way*23.+phase*31.)+.4*noise(way*61.-phase*17.);
          luma=0.;
          for(int i=0;i<8;i++){
            vec3 c=texture2D(image,uv-ray*(float(i)/7.)*(.08+.3*streaks)).rgb;
            float y=max(c.r,max(c.g,c.b));
            luma+=.125*y/(.62+y);
          }
        }
        float bw=smoothstep(.34,.46,luma+streaks*.35);
        bw=mix(bw,1.-bw,inkFlip);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(bw),clamp(impactInk,0.,1.))*alpha;
      }
      if(fadeBlack>.001)gl_FragColor.rgb*=(1.-clamp(fadeBlack,0.,1.));`

// Linear samples and bloom precede the output colour-space conversion.
export const finalGrade=`${sampling}
    void main(){${lens}${bloomAndMotion}${toneAndAlpha}${displayGrade}
    }`
