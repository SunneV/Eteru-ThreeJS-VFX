// Wind has no body of its own. It is seen by what it cuts and what it carries:
// thin crescents that race around an empty middle and dust drawn into a coil.
export const wind={
  picture:{dip:.1,bloom:.12,blur:2.1,impact:.5,rush:.85},
  // Air pressed until it can be seen: a clear ball, combed around its axis.
  dome:{grain:1.6,look:`
        vec3 side=normalize(cross(way,vec3(0.,1.,0.))+.0001),up=cross(side,way);
        float turn=atan(dot(n,up),dot(n,side)),along=dot(n,way);
        vec4 comb=grit(vec3(along*7.+(a1.x-.5)*2.5,sin(turn+along*2.2-t*9.)*1.6,cos(turn+along*2.2-t*9.)*1.6)+seed);
        float line1=pow(comb.x,3.)*2.2+pow(comb.y,5.)*2.2;
        light=(uBody*(.25+.5*line1)+uEdge*line1*.8+uCore*(line1*line1*.2+pow(face,3.)*.6))*power*deep*.8;
        alpha=min(1.,.24+.5*line1)*deep;`},
  spikes:{count:54,segments:14,last:'(.3+.5*r.z)',
    place:`
      vec3 place(float y){
        float turn=g_dice.x<.82?1.:-1.;
        vec3 n=normalize(g_front*.45+vec3(0.,1.,0.)+(g_dice.xyz-.5)*1.1);
        vec3 e1=normalize(cross(n,vec3(.31,.2,.93))),e2=cross(n,e1);
        float head=5.2*burst(g_t,7.)+1.6*g_t,tail=1.9*(1.-.6*g_life);
        float a=g_dice.w*6.2832+turn*(head-tail*(1.-y));
        float ring=g_size*(.3+.62*burst(g_t,7.)+.16*y);
        vec3 at=g_point+(e1*cos(a)+e2*sin(a))*ring;
        at.y=max(.05,at.y+g_size*.3*g_t*(g_dice.y-.2));
        return at;
      }`,
    girth:'g_size*(.016+.045*g_dice.y*g_dice.y)',
    fragment:`
      float outline(float x){
        float sickle=pow(max(0.,sin(3.1416*pow(max(0.,p.y),1.35))),.7);
        return sickle*(.86+.14*noise(vec2(p.y*21.,roll.x*37.)))-abs(x);
      }
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        // One hard cutting edge, behind it only drawn air.
        float x=p.x*(roll.x<.82?1.:-1.);
        float edge=exp(-max(0.,inside)*17.)*step(0.,x);
        float hair=pow(noise(vec2(p.x*9.+roll.y*23.,p.y*2.4)),3.);
        float gone=smoothstep(.35,1.,life)*1.1,keep=smoothstep(gone-.05,gone+.06,eaten);
        float lead=smoothstep(.05,.8,p.y);
        vec3 col=uCore*edge*1.7*lead+mix(uBody,uEdge,p.y)*(.75*hair+.16)*(.4+lead);
        float body=mask.g*keep;
        return vec4(col*body,body*(.1+.4*edge+.25*hair));
      }`},
  // Dust that the whirl has picked up, wound round an empty middle.
  plume:{rise:1.1,twist:4.2,roll:1.4,cool:3.6,dark:'vec3(.012,.022,.019)',pale:'mix(vec3(.05,.058,.053),uEdge*.25,.2)',power:.8,lamp:1.3,cover:.95,puffs:6,cap:0},
  crown:{shift:11.7,rise:1.05,swirl:2.3,hollow:.34,dust:'mix(uShade*.4+uBody*.12,vec3(dot(uEdge,vec3(.33))),.3+.45*edge)',cover:.8},
  rubble:{count:70,orbit:1},
  embers:{path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      float a=4.4*burst(t,3.)+t,c=cos(a),s=sin(a);
      vec3 way=v*(1.-exp(-drag*t))/drag;
      way.xz=mat2(c,s,-s,c)*way.xz;
      way.y+=.9*t*r.x;
      return from+way;
    }`},
  scar:{mark:`
    // The floor is swept: grooves that wind outward, bright for a breath only.
    vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
      float coil=a+2.3*log(.12+r)-1.7*exp(-age*5.);
      vec2 lane=vec2(cos(coil),sin(coil));
      float comb=noise(lane*7.+seedOf)*.55+noise(lane*19.+seedOf*1.3)*.45;
      float reachR=limit*1.12,inside=smoothstep(.1,.3,r)*(1.-smoothstep(reachR*.6,reachR,r+.2*(comb-.5)));
      float groove=smoothstep(.5,.74,comb)*inside;
      float fresh=exp(-age*4.2);
      vec3 light=mix(uBody,uEdge,comb)*groove*(.1+1.5*fresh)+uCore*pow(comb,5.)*inside*2.2*fresh;
      return vec4(light,smoothstep(.34,.6,comb)*inside*.5+groove*.12);
    }`},
  flash:{look:`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      // Two crossing sickles instead of a star.
      vec3 light=vec3(0.);
      for(int i=0;i<2;i++){
        float t=seed+float(i)*1.9+age*9.;
        vec2 q=mat2(cos(t),sin(t),-sin(t),cos(t))*p;
        float arc=abs(length(q-vec2(-.55,0.))-.62-age*1.2);
        float taper=smoothstep(.62,.05,abs(q.y));
        light+=(uCore*exp(-arc*(150.+300.*age))*2.6+uEdge*exp(-arc*26.)*.5)*taper*taper;
      }
      return light*exp(-age*13.);
    }`}
}
