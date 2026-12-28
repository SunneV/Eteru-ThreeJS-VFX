// Fire tears loose and climbs: rags of flame bend upwards while they burn out,
// the ground splits into a net of embers, sparks are carried up by the heat.
export const fire={
  picture:{dip:.34,flash:.16,bloom:.3,blur:1.7,impact:1.1},
  // A piece of the sun: cells that boil, dark where they sink.
  dome:{grain:2.6,shell:true,look:`
        float cell=fold*.5+small*.32+fine*.18,hot=(1.5-1.25*cell)*power*(.62+.75*deep);
        light=mix(uShade*.5,uBody,smoothstep(.1,.4,hot));
        light=mix(light,uEdge*1.5,smoothstep(.35,.75,hot));
        light=mix(light,uCore*2.2,smoothstep(.8,1.35,hot));
        alpha=mix(.86,1.,back)*smoothstep(0.,.3,face);light*=alpha;`},
  // Few and quick: the fire itself carries the blow, these only show how fast it is.
  spikes:{count:34,last:'(.16+.3*r.z)',place:`
    vec3 place(float y){
      float near=g_size*(.02+.7*pow(clamp(g_life*1.15,0.,1.),2.2));
      float far=max(g_size*(burst(g_t,34.)*.82+.18*burst(g_t,3.5)),near+.02*g_size);
      vec3 at=g_point+g_dir*mix(near,far,y);
      float climb=burst(g_t,3.2)*g_size;
      at.y+=climb*(.5*y*y+.1*g_life);
      at+=g_side*g_size*.05*sin(y*7.+g_t*13.+g_dice.x*40.)*y*burst(g_t,6.);
      return at;
    }`},
  // Black smoke with the fire still inside it.
  plume:{rise:1.25,dark:'vec3(.008,.007,.0085)',pale:'vec3(.036,.031,.032)',cap:1,power:4.1,char:2.9,lamp:5,cool:1.7,cover:1.6,puffs:8,throw:1.12},
  crown:{rise:.42,count:26,dust:'mix(vec3(.012,.01,.0095),vec3(.17,.135,.11),.15+.8*edge)',cover:.85},
  embers:{path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      vec3 at=from+v*(1.-exp(-drag*t))/drag;
      // Falls first, then the hot air takes it.
      at.y+=(-2.6+4.4*smoothstep(.2,.9,t)*step(.45,r.x))*t*t;
      at.xz+=vec2(sin(t*9.+r.y*40.),cos(t*8.+r.z*40.))*.16*t;
      return at;
    }`},
  scar:{ring:1,mark:`
      // Distance to the nearest border between two cells: the net of cracks.
      vec3 net(vec2 x){
        vec2 n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.);
        float best=8.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 g=vec2(float(i),float(j)),o=vec2(hash(n+g),hash(n+g+31.7));
          vec2 r=g+o-f;
          float d=dot(r,r);
          if(d<best){best=d;mr=r;mg=g;}
        }
        float edge=8.;
        for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
          vec2 g=mg+vec2(float(i),float(j)),o=vec2(hash(n+g),hash(n+g+31.7));
          vec2 r=g+o-f,d=r-mr;
          if(dot(d,d)>.0001)edge=min(edge,dot(.5*(mr+r),normalize(d)));
        }
        return vec3(edge,hash(n+mg),best);
      }
      // Burnt ground far beyond the light and a net of cracks: white, then its
      // own colour, then dark. Single plates go out one by one, the rim last.
      vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
        float inside=1.-smoothstep(limit*.7,limit,r+.09*(grain-.5));
        float soot=1.-smoothstep(limit*.55,limit*1.18,r+.16*(grain-.5));
        vec3 broad=net((at+.35*grain-.2)*.82+seedOf),fine=net((at+.35*grain-.2)*2.3+seedOf*3.1);
        float radial=pow(abs(sin(a*(4.+floor(seedOf*.05))+3.*(torn-.5)+seedOf)),18.)*smoothstep(1.,.1,r/max(.05,limit));
        float crack=exp(-broad.x*26.)*.95+exp(-fine.x*34.)*.5*step(.28,fine.y)+radial*.4;
        float cool=age*(.75+.75*broad.y)+.55*(1.-smoothstep(limit*.3,limit,r));
        float heat=exp(-max(0.,cool-.12)*1.35),flick=.82+.18*sin(age*17.+broad.y*40.);
        vec3 tone=mix(uTip*.35,uBody,smoothstep(.02,.3,heat));
        tone=mix(tone,uEdge,smoothstep(.3,.75,heat));
        tone=mix(tone,uCore,smoothstep(.78,1.,heat));
        vec3 light=tone*crack*inside*(.12+3.1*heat*heat+.8*heat)*flick;
        light+=mix(uBody,uEdge,heat)*exp(-abs(r-limit*.93)*19.)*exp(-age*2.1)*smoothstep(.38,.7,torn+.2*grain)*1.7;
        return vec4(light,soot*(.86-.2*grain));
      }`}
}
