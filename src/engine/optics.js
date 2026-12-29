import {classicHash21} from '../core/glsl/hash.js'

// Only the affected frames sample along the ray to a world-space contact.
// The inner disk remains in focus on both landscape and portrait screens.
export const contactStreak=/* glsl */`
  ${classicHash21}
  uniform vec3 impactRay;
  vec3 impactLens(vec2 uv,vec3 light){
    if(impactRay.z<.001||alphaMode>.5)return light;
    vec2 ray=uv-impactRay.xy;
    float r=length(ray*vec2(inv.y/inv.x,1.));
    // Strongest around the hit. Far things keep their shape: a person at the
    // other end of the arena must not turn into a row of copies.
    float k=min(1.,impactRay.z*smoothstep(.05,.34,r)*(1.-.72*smoothstep(.42,1.05,r)));
    vec2 v=ray*(.085*k);
    float shift=hsh(gl_FragCoord.xy+floor(phase*60.)*7.)*.125;
    vec3 streak=vec3(0.);
    for(int i=0;i<8;i++)streak+=texture2D(image,uv-v*(float(i)*.125+shift)).rgb;
    return mix(light,streak*.125,.8*k);
  }
`

// Pressed air bends what lies behind it. ripple: where it started, how far its
// front has run in heights of the picture, how strong it is.
export const pressedAir=/* glsl */`
  uniform vec4 ripple;
  float crest;
  vec2 rippled(vec2 uv){
    crest=0.;
    if(ripple.w<.0004||alphaMode>.5)return uv;
    vec2 shape=vec2(inv.y/inv.x,1.),d=(uv-ripple.xy)*shape;
    float r=length(d)+1e-4,x=(r-ripple.z)/(.022+.085*ripple.z);
    // Steep in front, a long soft back, and a second weaker one that follows.
    float front=x>0.?exp(-x*x*3.4):exp(-x*x*.55),y=x+3.1,after=exp(-y*y*.9)*.35;
    crest=front*smoothstep(.004,.03,ripple.w);
    return uv-d/r/shape*ripple.w*(front-after)*smoothstep(0.,.05,r);
  }
`

// The surroundings of a spell go dark, the spell itself does not. What shines
// is told from what is lit by how bright it is before the exposure.
export const surroundings=/* glsl */`
  uniform float hush;
  vec3 hushed(vec3 c){
    float y=max(c.r,max(c.g,c.b));
    return c*mix(1.,mix(.13,1.,smoothstep(.2,1.05,y)),hush);
  }
`

// Light that stands in the dust around a blow. Every pixel looks towards the
// contact: a stone on the way takes its share of the light, so it throws a
// shadow through the air.
export const shafts=/* glsl */`
  uniform float shaft;
  vec3 lightShafts(vec2 uv){
    if(shaft<.002||impactRay.z<.001||alphaMode>.5||economy>.5)return vec3(0.);
    vec2 ray=impactRay.xy-uv;
    float r=length(ray*vec2(inv.y/inv.x,1.)),shift=hsh(gl_FragCoord.xy+floor(phase*60.)*5.);
    vec3 sum=vec3(0.);
    float w=1.;
    for(int i=0;i<14;i++){
      sum+=min(texture2D(m1,uv+ray*((float(i)+shift)*.0714*.94)).rgb,vec3(3.))*w;
      w*=.95;
    }
    return sum*(.071*shaft/(1.+5.5*r*r));
  }
`

// Reconstruct distance from the opaque pass. Transparent emission remains on
// the focus plane using the luminance guard. Pure-alpha captures have no sky.
export const optics=/* glsl */`
  uniform float resolve,lensBlur,air;
  uniform vec3 planes;
  uniform sampler2D zScene;
  float luma(vec3 x){
    // Compress HDR only for the edge metric. Keep light energy linear.
    float p=max(0.,dot(x,vec3(.25,.62,.13)));
    return sqrt(p/(1.+p));
  }
  vec4 reconstruct(vec2 uv,vec4 center){
    if(economy>.5||resolve<.001)return center;
    vec2 dx=vec2(inv.x,0.),dy=vec2(0.,inv.y);
    vec4 n=texture2D(image,uv+dy),s=texture2D(image,uv-dy);
    vec4 e=texture2D(image,uv+dx),w=texture2D(image,uv-dx);
    float a=luma(n.rgb),b=luma(s.rgb),c=luma(e.rgb),d=luma(w.rgb),m=luma(center.rgb);
    float low=min(m,min(min(a,b),min(c,d))),high=max(m,max(max(a,b),max(c,d)));
    float edge=smoothstep(.024,.135,high-low);
    vec4 blur=(n+s+e+w)*.25;
    // Follow the local tangent across high-contrast diagonals. Limit the
    // kernel at ridges, where a full one-pixel blend would erase filaments.
    vec2 axis=vec2(b-a,c-d);
    vec2 t=inv*axis/(.022+max(abs(axis.x),abs(axis.y)));
    vec4 along=.5*(texture2D(image,uv-.67*t)+texture2D(image,uv+.67*t));
    float peak=abs(.25*(a+b+c+d)-m)/max(.001,high-low);
    float thin=smoothstep(.41,.89,peak);
    vec4 aa=mix(along,blur,.31+.45*thin);
    return mix(center,aa,edge*resolve*(.72-.33*thin));
  }
  vec3 depthLens(vec2 uv,vec3 c,vec3 cloud){
    if(economy>.5||alphaMode>.5||lensBlur<.001)return c;
    float z=texture2D(zScene,uv).r;
    float dist=planes.x*planes.y/max(.0001,planes.y-z*(planes.y-planes.x));
    float coc=clamp((abs(dist-planes.z)-2.36)/max(1.,dist),0.,1.);
    float radius=min(3.,.0029/inv.y)*coc*lensBlur;
    float distant=smoothstep(.5,11.,dist-planes.z);
    float hold=(1.-smoothstep(.085,.51,luma(c)))*(1.-smoothstep(.05,.4,luma(cloud)));
    vec2 axis=inv*radius;
    vec3 outOfFocus=.25*(texture2D(image,uv+axis*vec2(.82,.43)).rgb+
      texture2D(image,uv-axis*vec2(.82,.43)).rgb+
      texture2D(image,uv+axis*vec2(-.43,.82)).rgb+
      texture2D(image,uv-axis*vec2(-.43,.82)).rgb);
    c=mix(c,outOfFocus,hold*min(.86,coc*1.63)*min(1.,lensBlur*1.86));
    // Retain a tinted black point behind bright objects, so the sky and
    // the near relief remain separated in a night shot.
    float density=hold*distant*min(lensBlur,1.)*.39;
    return mix(c,c*.48+vec3(.0018,.0032,.0052),density);
  }
  vec3 scatter(vec2 uv,vec3 bright){
    if(air<.001||economy>.5||mode>1.5)return vec3(0.);
    // The blurred light pyramid is a low-resolution integral of sources.
    // Its coarsest level is as soft as the steps are wide, so that the light
    // runs out to both sides and never stands there as a second picture.
    vec2 dir=vec2(1.,.017)*inv*(1./inv.y);
    vec3 sum=(texture2D(m4,uv+dir*.030).rgb+texture2D(m4,uv-dir*.030).rgb)*.084;
    sum+=(texture2D(m4,uv+dir*.072).rgb+texture2D(m4,uv-dir*.072).rgb)*.052;
    sum+=(texture2D(m4,uv+dir*.118).rgb+texture2D(m4,uv-dir*.118).rgb)*.031;
    return air*(min(sum,vec3(.68))*.31+bright*.073);
  }
`
