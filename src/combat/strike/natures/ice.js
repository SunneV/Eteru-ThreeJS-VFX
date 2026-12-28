// Ice does not fly past, it grows and stands. Clear prisms shoot up in two
// frames, hold, then break into slabs. Frost creeps over the ground after it.
export const ice={
  // The picture goes cold and still. Nothing is smeared.
  picture:{dip:.24,flash:.1,bloom:.22,blur:.35,impact:.5},
  // A crystal that stood up in an instant. It breaks along its own faces.
  dome:{grain:2.,tear:1.12,detail:2,wobble:0,shell:true,look:`
        vec3 flat1=normalize(cross(dFdx(place1),dFdy(place1)));
        flat1*=sign(dot(flat1,ray));
        vec2 chip=broken(n*4.3+seed*1.7);
        float slant=1.-abs(dot(flat1,ray)),frost=smoothstep(.35,.8,a2.x*.6+a3.x*.4),seam=exp(-chip.x*34.)*.7;
        float shine=pow(max(0.,dot(flat1,normalize(ray+vec3(-.4,.8,.3)))),40.);
        light=mix(uShade,uBody,.3+.5*a1.x)*(.2+.5*power)+uEdge*(slant*slant*1.2+seam+frost*.35)*power+uCore*(shine*(.4+1.2*frost)+back*pow(face,3.)*1.3*power);
        alpha=min(1.,mix(.1+.75*slant*slant+.5*seam+.4*frost+shine*.5,.6,back));light*=mix(alpha,1.,back);
        eaten=.2+.8*chip.y;`},
  spikes:{count:72,last:'(1.02+.5*r.y)',segments:6,
    aim:`
      void aim(inout vec3 dir,inout float size,inout vec3 from){
        // Most of them grow out of the ground around the hit, leaning away.
        if(g_dice.w>.3){
          float ring=pow(g_dice.z,.7)*.5*g_reach;
          vec3 out3=normalize(vec3(dir.x,0.,dir.z)+g_front*.35+vec3(.0001,0.,0.));
          from=vec3(g_point.x,g_point.y*(1.-lowOf(g_point.y)),g_point.z)+out3*ring;
          dir=normalize(out3*(.25+.75*g_dice.z)+vec3(0.,.55+.7*g_dice.x,0.));
          // Tall in the middle, a hem of small ones around it.
          size=g_reach*(.1+.5*pow(1.-g_dice.z,1.6)*(.45+.55*g_dice.y));
          g_t-=.05*ring;
        }else size*=.6;
      }`,
    place:`
      vec3 place(float y){
        float grown=burst(max(0.,g_t),38.);
        vec3 at=g_point+g_dir*g_size*grown*y;
        // Slabs slip and drop once the crystal has broken.
        float fall=smoothstep(.72,1.,g_life);
        at.y-=fall*fall*(1.1+y)*1.4;
        return at;
      }`,
    girth:'g_size*(.06+.06*g_dice.y)*(.75+.25*burst(max(0.,g_t),12.))',
    fragment:`
      float outline(float x){
        float cap=.16+.12*roll.y;
        return min(1.,(1.-p.y)/cap)*(.9-.12*p.y)-abs(x+.12*(roll.x-.5)*p.y);
      }
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        // Three faces of one prism, each with its own light, and a lit edge.
        float x=p.x+.12*(roll.x-.5)*p.y,seam=-.3+.5*roll.z;
        float left=step(x,seam),step1=.32+.5*left+.22*step(.55,x);
        float line=exp(-abs(x-seam)*38.)+exp(-abs(x-.55)*46.)*.6;
        float rim=1.-smoothstep(0.,.13,inside);
        float vein=pow(1.-abs(noise(vec2(x*3.+roll.x*17.,p.y*6.+left*9.))*2.-1.),14.);
        float slab=hash(floor(vec2(p.y*(5.+6.*roll.w)+x*1.7,left+roll.x*31.)));
        float gone=smoothstep(.7,1.,life);
        float keep=step(gone,slab+.02);
        float crack=smoothstep(.58,.72,life)*exp(-abs(fract(p.y*(5.+6.*roll.w)+x*1.7)-.5)*9.);
        vec3 col=mix(uBody*.55,uEdge,step1*.55+.35*p.y)*(.35+.6*step1);
        col+=uCore*(rim*.75+line*.55+vein*.5+crack*.8+hot*1.1*(1.-p.y));
        float root=smoothstep(0.,.1,p.y);
        float body=mask.g*keep*root;
        return vec4(col*body,body*(.6+.3*rim));
      }`},
  // Cold air is heavy: it pours outwards and stays on the ground.
  plume:{tall:.55,rise:.3,spread:1.16,roll:1.7,cool:3.2,dark:'vec3(.012,.026,.045)',pale:'mix(vec3(.15,.225,.3),uEdge,.08)',power:.9,lamp:1.1,cover:1.1,puffs:9,cap:.25},
  crown:{shift:5.31,rise:.32,stop:2.4,dust:'mix(uBody*.5+uEdge*.25,uCore,.3+.5*edge)',cover:.46},
  rubble:{count:64,glass:1},
  embers:{count:170,path:`
    vec3 path(vec3 from,vec3 v,float t,float drag,vec4 r){
      vec3 at=from+v*(1.-exp(-drag*1.6*t))/(drag*1.6);
      at.y-=.5*t*t+.25*t;
      at.xz+=vec2(sin(t*3.+r.y*40.),cos(t*2.6+r.z*40.))*.1*t;
      return at;
    }`},
  scar:{mark:`
    // Frost: feathers that branch off the rays and creep outward.
    vec4 mark(vec2 q,vec2 at,float r,float a,float limit,float grain,float torn){
      float creep=limit*(.55+.62*(1.-exp(-age*2.6)))+.1*(torn-.5);
      float plume=0.;
      vec2 s=at*1.5+seedOf*vec2(.37,.71);
      float w=.55;
      for(int i=0;i<4;i++){
        float n=noise(vec2(cos(a),sin(a))*(4.+3.*float(i))+n1(s)*1.1+length(at)*(.3+.2*float(i)));
        plume+=w*pow(1.-abs(n*2.-1.),6.);
        s=s*2.1+3.7;w*=.62;
      }
      float needles=pow(1.-abs(noise(at*7.5+grain*3.)*2.-1.),9.);
      float inside=1.-smoothstep(creep*.72,creep,r+.12*(torn-.5));
      float front=exp(-abs(r-creep*.9)*15.)*exp(-age*2.4);
      float rime=inside*(.2+.62*plume+.3*needles);
      vec3 light=mix(uBody*.7,uEdge,plume)*rime*(.42+1.1*exp(-age*3.))+uCore*(plume*plume*.38*inside+front*.9*torn);
      return vec4(light,rime*.62);
    }`},
  flash:{look:`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      // A cut gem: six hard spokes, no glow around them.
      float turn=seed*.7,spoke=pow(abs(cos(a*3.+turn)),90.)+.6*pow(abs(cos(a*3.+turn+1.1)),160.);
      float on=exp(-age*24.);
      vec3 light=uCore*(exp(-r*r*(60.+500.*age))*2.6+spoke*exp(-r*(4.2+14.*age))*2.4)*on;
      return light+uEdge*spoke*exp(-r*2.7)*exp(-age*12.)*.7+uBody*exp(-r*4.)*exp(-age*6.)*.22;
    }`}
}
