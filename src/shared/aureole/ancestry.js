// Special glyphs for saved projects. Return line, junction and wash in
// separate channels to keep the fine tracery legible under bloom.
export const ancestry=`
vec3 emblem(float u,float v,float age){
  if(insignia==803.){
    // Six contiguous kite shields, linked by a gilded belt.
    vec2 q=vec2(fract(6.*u+.5)-.5,1.71*v-.58);
    float side=abs(q.x);
    float crest=max(side-.257,max(q.y-.29+.51*side,-q.y-.419+2.89*side*side));
    float inner=abs(crest+.071);
    float line=stroke(crest,.008)+.57*stroke(inner,.004);
    float clasp=lozenge(q,vec2(.079,.138));
    float spine=stroke(side,.005)*(1.-smoothstep(.17,.315,abs(q.y)));
    float cord=stroke(q.y+.063*cos(PI*q.x*2.),.004)*(1.-smoothstep(-.09,.025,-crest));
    float join=stroke(side-.49,.006)*smoothstep(.1,.45,q.y);
    float facet=.27*flare(crest,.041)+.12*flare(spine,.041)*step(0.,-crest);
    return vec3(line+spine+join+.56*cord+stroke(clasp,.009),.72*ray(q,.012),facet);
  }
  if(insignia==804.){
    // Segmented counter-rotating tracks.
    float angle=TAU*u;
    float r=1.-v;
    float seam=fract(5.*u+.283*zt)-.5;
    float waves=abs(r-.67-.085*seam)-.119;
    float field=smoothstep(.03,.065,-waves)*smoothstep(.05,.4,abs(seam));
    float rail=stroke(waves,.007)+.86*stroke(waves+.064,.004);
    float coil=stroke(r-.38-.087*sin(angle*7.-zt),.009);
    float ticks=stroke(fract(u*40.)-.5,.094)*(1.-smoothstep(.056,.076,abs(r-.871)));
    return vec3(rail+coil+ticks,stroke(r-.12,.009),.38*field+.47*flare(r,.132));
  }
  if(insignia==805.){
    vec2 q=wheel(u*TAU)*(1.-v);
    vec2 cruciform=vec2(abs(q.x),abs(q.y-.14));
    float crossMark=min(max(cruciform.x-.045,abs(q.y)-.506),max(cruciform.y-.045,cruciform.x-.287));
    float sun=stroke(crossMark,.008)+.31*stroke(crossMark-.064,.004);
    float crown=stroke(abs(q.y)-.24, .004)*(1.-smoothstep(.04,.31,abs(q.x)));
    return vec3(sun,.71*ray(q-vec2(0.,.14),.037)+.15*crown,.33*flare(crossMark,.051));
  }
  if(insignia==820.||insignia==822.){
    // Neighbouring fissures light in order as the rupture travels, and
    // knit in reverse order when the regeneration effect plays.
    vec2 joints=vec2(16.*u,10.*v);
    float ridge=cell(joints+.43*noise2(joints*2.7+seed))-.5;
    float mask=smoothstep(.33,.79,age);
    float crack=stroke(ridge,.022)*mask;
    float seal=flare(1.-v-tear,.079);
    return vec3(.67*crack,1.49*crack*seal,.23*mask*flare(ridge,.09));
  }
  if(insignia==839.){
    vec2 q=vec2(fract(7.*u+.5)-.5,2.1*v-.78);
    float moon=length(q)-.21,shadow=length(q-vec2(.08,.069))-.18;
    float line=stroke(moon,.006)+.42*stroke(moon-.053,.003);
    float hush=stroke(q.y+.4-.068*cos(u*TAU*14.),.005);
    float light=smoothstep(0.,.05,-moon)*smoothstep(-.024,.028,shadow);
    return vec3(line+.37*hush,.57*ray(q-vec2(.026,.043),.011),.42*light);
  }
  if(insignia==850.){
    vec2 q=vec2(fract(8.*u+.5)-.5,v*1.97-.74);
    float theta=atan(q.y,q.x+.00001);
    float r=length(q);
    float star=r-.21-.069*cos(4.*theta);
    float seal=stroke(star,.006)+.63*stroke(star-.06,.004);
    float lace=stroke(r-.36,.004)+.38*stroke(r-.391,.005);
    float border=stroke(abs(q.y)-.47,.007);
    return vec3(seal+lace+border,ray(q,.014),.29*flare(star,.051));
  }
  return vec3(0.);
}
`

