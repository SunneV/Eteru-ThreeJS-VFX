// The tangent of the world-space orbit is projected before extrusion.
// Width is in CSS pixels, independent of the 3D resolution budget.
export const vertex=`
  attribute vec4 ring,status,pigment,hint;
  uniform vec2 screenSize;
  uniform float arc;
  varying vec2 uv0;
  varying vec4 style,tone,cue;
  void main(){
    float theta=status.x+position.x*arc;
    vec2 axis=vec2(cos(theta),sin(theta));
    vec4 clip=projectionMatrix*viewMatrix*vec4(ring.xyz+ring.w*vec3(axis.x,0.,axis.y),1.);
    vec4 tangent=projectionMatrix*viewMatrix*vec4(-axis.y,0.,axis.x,0.);
    vec2 along=(tangent.xy*clip.w-clip.xy*tangent.w)*screenSize;
    vec2 normal=vec2(-along.y,along.x)/max(.0001,length(along));
    float radius=ring.w*projectionMatrix[1][1]*screenSize.y*.5/max(.1,clip.w);
    float weight=mix(.63,1.,smoothstep(27.,122.,radius));
    float size=weight*(status.w+hint.x*1.35+status.z*1.72);
    float reach=size+10.;
    clip.xy+=normal*position.y*reach*clip.w/screenSize;
    gl_Position=clip;
    uv0=vec2(position.x+.5,position.y*reach);
    style=vec4(status.yzw,size);
    tone=pigment;
    cue=hint;
  }`

export const fragment=`
  varying vec2 uv0;
  varying vec4 style,tone,cue;
  uniform float opacity,clock;
  void main(){
    float x=uv0.x,y=abs(uv0.y);
    float level=style.x,flash=style.y,width=style.w;
    float dx=max(.001,fwidth(x)),aa=max(.71,.48*fwidth(uv0.y));
    float border=1.-smoothstep(width+.7,width+2.6+aa,y);
    float line=1.-smoothstep(max(.0,width-aa),width+aa,y);
    float cap=smoothstep(.0,dx*1.32,min(x,1.-x));
    float live=1.-smoothstep(level-dx*.56,level+dx*.56,x);
    float empty=1.-step(.00001,level);
    float dash=smoothstep(.21,.41,fract(x*9.));
    float fill=live*(1.-empty);
    float track=mix(.22,.15+.42*dash,empty);
    float damage=max(.0,step(x,tone.w)-fill);
    float cursor=1.-smoothstep(.0,dx*2.35,abs(x-level));
    float focus=cue.x;
    vec3 tint=mix(vec3(.39,.46,.54),tone.rgb,cue.w);
    vec3 ice=mix(tint,vec3(1.),.78);
    // Five charge intervals and a separate outside strip for reinforcement.
    float unit=abs(fract(x*5.+.5)-.5);
    float notch=(1.-smoothstep(.0,min(.16,dx*5.7),unit))*smoothstep(.27,.73,y/width);
    float over=step(1.001,level)*step(x,(level-1.)*2.);
    float extra=over*(1.-smoothstep(.4,1.8+aa,abs(uv0.y-width-4.1)));
    float shine=1.-smoothstep(.0,.68*width,abs(uv0.y-width*.31));
    float pulse=1.-smoothstep(.0,.083,abs(x-fract(clock*1.42)));
    float charge=cue.y*pulse;
    float hit=flash*(1.-smoothstep(.0,.22,abs(abs(x-.5)-(1.-flash)*.57)));
    float hot=.19*shine+.18*focus+.25*cursor+.33*charge+.73*hit;
    vec3 powered=mix(tint,ice,clamp(hot,.0,1.));
    powered*=.9+.1*focus+.1*shine;
    float visible=mix(track,.93,fill);
    vec3 strip=mix(tint*track,powered,fill);
    strip=mix(strip,ice,damage*(.31+.52*flash));
    visible=max(visible,damage*(.52+.37*flash));
    strip*=1.-.69*notch;
    float halo=(1.-smoothstep(width,width+9.,y))*(.19+.23*focus+.45*flash)*fill;
    vec3 base=mix(tint,vec3(.008,.025,.05),border);
    vec3 lit=mix(base,strip,line);
    float alpha=mix(halo,.76,border);
    alpha=mix(alpha,max(visible,.62),line);
    lit=mix(lit,ice,extra);
    alpha=max(alpha,extra);
    gl_FragColor=vec4(lit,alpha*opacity*cap*cue.z);
  }`
