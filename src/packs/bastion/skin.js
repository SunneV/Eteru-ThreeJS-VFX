const glassForms=new Set([3,4,5,9,10,12,16,17,26,34,35])
const design=[
  'float plate=0.36*edge+.57*cellLight;float trim=smoothstep(.64,.79,cellLight)*.16;',
  `float z=radius*3.; float orbit=fract(z-.2);
   float letters=abs(sin(theta*30.+floor(z)*43.+sin(clock))*sin(z*16.+sin(theta*27.)*2.6));
   float plate=.82*exp(-abs(orbit-.12)*43.)+.54*smoothstep(.55,.69,letters)*smoothstep(.0,.13,.29-abs(orbit-.58));
   float trim=.78*exp(-abs(length(p)-1.9)*69.)+.19*cellLight;`,
  `float lines=sin(14.*P.y+sin(P.x*1.72+clock)*2.+sin(P.z*3.-clock)+clock*3.);
   float plate=.39*pow(.5+.5*lines,4.)+.24*pow(.5+.5*cos(P.y*71.+lines*4.-clock*4.),7.);
   float trim=.35*edge;`,
  `float diamonds=abs(fract((P.x+P.z+P.y)*2.)-.5)+abs(fract((P.x+P.z-P.y)*2.)-.5);
   float plate=.82*exp(-diamonds*9.)+.36*exp(-abs(diamonds-.48)*43.);
   float trim=.48*edge+pow(.5+.5*cos(P.y*12.+clock),14.)*.5;`,
  `float plate=.19+.31*id+.47*cellLight+.25*sin(2.*theta+P.y*2.+clock);
   float trim=pow(sat(dot(normal,normalize(vec3(sin(clock),.8,.47)))),5.)*.9;`,
  `float lines=.5+.5*cos(theta*12.+radius*8.+sin(3.*P.y+clock)*3.+4.*clock);
   float plate=.65*pow(lines,5.)+.17*step(.46,lines);float trim=.35*cellLight+.32*edge;`
]
// These travelling signals act only on emission. The shell positions
// remain in the original coordinate frame, even under maximum wind.
const conduit=[
  'P.y*.36+.083*floor(field.x)+.026*field.y',
  'radius*.67+theta*.31830989',
  'P.y*.51+.087*sin(P.x*2.7+P.z+clock)',
  '(P.x+P.z)*.37+abs(P.y-2.67)*.31',
  'P.y*.26-P.x*.42+.075*id',
  'theta*.47746483+radius*.44+.061*sin(3.*P.y-clock)'
]

function movingLines({finish,raise,breaking}){
  return `
      // Short bright leading rail, a broader wake, and a counter-flow in
      // the cell boundaries. Each finish has its own propagation direction.
      float path=${conduit[finish]||conduit[0]};
      float band=abs(fract(path-2.*cycle+.5)-.5);
      float lead=1.-smoothstep(.007,.036+min(.045,fwidth(path)),band);
      float trail=exp(-14.*band);
      float runner=pow(.5+.5*cos(6.283185*(tile.x+tile.y+groupID*.23)-clock*3.),8.);
      float nodes=exp(-length(q)*18.)*pow(.5+.5*sin(clock*3.+id*31.),6.);
      float inkTrace=trail*(.17+.41*plate+.33*trim)+lead*(.18+.36*cellLight);
      bright+=inkTrace+edge*(.15+.95*runner)+nodes*.83;
      bright+=.08*sin(clock*2.+P.y+P.x*.42)*plate;
      ${raise?`
      float delay=.052+.69*sat((P.y+.21*P.x+.28*P.z)/6.43)+id*.13;
      delay*=1.-edge*.42;
      visibility=smoothstep(max(0.,delay-.05),delay+.094,build);
      bright+=1.17*exp(-abs(delay-build)*29.);
      `:''}
      ${breaking?`
      float release=.096+.46*sat(radius*.26)+.32*id+.08*hash(vec2(groupID,seed));
      visibility=1.-smoothstep(release-.041,release+.02,fracture);
      bright+=.91*exp(-abs(release-fracture)*39.);
      `:''}
      if(visibility<.002)discard;
      `
}

export function skinMaterial(add,surface,r,{form,steady,wrap,impact,raise,breaking,carried=''}){
  const finish=r.finish??0
  return add(surface,`
    varying vec3 viewer;${carried&&`
    varying vec3 bent;varying float heat;${carried}`}
    attribute float part;
    void main(){
      P=position;tile=uv;groupID=part;
      // Rigid in world space. Only released fragments can separate.
      vec3 pos=P;
      ${form===39&&(steady||r.shieldMode==='powered')?'pos.xy+=(P.xy-vec2(0.,2.73))*(.21+hash(vec2(part))*.32)*crack*crack;pos.z+=sin(part*53.)*crack;':''}${carried&&`
      pos=bent=poised(P,poise,hit);
      heat=ravenFlush(rowOf(P).x,poise);`}
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      viewer=-mv.xyz*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec3 viewer;${carried&&'varying vec3 bent;varying float heat;'}
    ${r.variationProfile?'uniform vec2 cellPattern;':''}
    float glow(float d,float width){return width/(abs(d)+width);}
    void main(){
      vec2 p=P.xy-vec2(0.,2.73);
      vec3 normal=normalize(cross(dFdx(${carried?'bent':'P'}),dFdy(${carried?'bent':'P'}))+vec3(.000001));
      vec3 eye=normalize(viewer);
      float fres=pow(max(0.,1.-abs(dot(normal,eye))),2.);
      vec3 reflected=reflect(-eye,normal);
      float sky=smoothstep(-.3,.7,reflected.y);
      float sun=pow(sat(dot(normalize(vec3(-.31,.53,.74)),reflected)),17.);
      float gleam=exp(-abs(reflected.y+.12+reflected.x*.23)*12.);
      float rim=exp(-abs(reflected.x-.79)*19.);
      float radius=length(p)+.0001,theta=atan(p.y,p.x+.00001);
      vec2 field=vec2(P.x+P.z*.577,P.y-P.z*.352)*2.65;
      ${r.variationProfile?'field=rot(cellPattern.y)*field*cellPattern.x;':''}
      vec2 scale=vec2(1.,1.732);
      vec2 g=mod(field,scale)-scale*.5,h=mod(field+scale*.5,scale)-scale*.5;
      vec2 q=dot(g,g)<dot(h,h)?g:h;
      float id=hash(floor((field-q)*3.+seed));
      q=abs(q);
      float hexd=.5-max(dot(q,vec2(.5,.866)),q.x);
      float cellLight=exp(-abs(hexd)*32.)*(.44+.36*sin(id*55.+clock*2.+P.y));
      vec2 sides=min(tile,1.-tile)/max(fwidth(tile),vec2(.0001));
      float edge=${!steady&&wrap?(form===16?'0.':'exp(-.81*sides.y)'):'exp(-.81*min(sides.x,sides.y))'};
      ${design[r.finish]||design[0]}
      vec3 offset=P-site;
      radius=length(offset)+.0001;
      theta=atan(offset.y,offset.x+.00001);
      float age=max(hit,0.);
      float ring=step(0.,hit)*exp(-age*1.67)*force;
      float shockDistance=radius/max(.25,reach);
      float front=shockDistance-age*6.4;
      float ignite=ring*exp(-abs(front)*3.6);
      float shock=ring*(1.06*glow(front,.071)+.56*glow(shockDistance-age*4.,.12)+1.71*exp(-radius*3.3));
      shock+=ignite*(.61*cellLight+.36*plate+.19*id)+ring*cellLight*glow(front+.71,.16);
      float relight=${impact?'smoothstep(.61,.79,cycle)*(1.-smoothstep(.89,.99,cycle))':'0.'};
      shock+=relight*glow(radius-16.*(.96-cycle),.134)*(.4+.58*cellLight);
      float damage=crack*smoothstep(-.6,.25,age*8.*reach-radius);
      float split=0.;
      if(damage>.001){
        float w=theta*2.069+seed+.096*sin(9.*radius+theta*7.)+.083*sin(19.*radius+theta*3.);
        float d=abs(fract(w)-.5)*radius;
        float crackLine=glow(d,.012+.24*min(.068,fwidth(d)))*smoothstep(1.3,1.9,damage+hash(vec2(floor(w),seed))+.6-.13*radius);
        float fissure=1.-smoothstep(.009,.058,hexd);
        split=damage*(crackLine*2.6+fissure*.56*step(.45,id));
        if(id>.94-.18*damage && hexd>.022 && radius<3.6*damage && age>.25+id*.43)discard;
      }
      float edgeGlint=(.13+.41*fres)*gleam+.35*sun+.13*rim;
      float bright=.057+.57*plate+.53*trim+.71*edge+.38*fres+.095*id+shock+split;
      bright+=.055*sky+edgeGlint+.33*cellLight*edgeGlint;${carried&&'\n      bright+=heat*(.10+.34*edge+.2*plate);'}
      float visibility=1.;
      ${steady?'':movingLines({finish,raise,breaking})}

      ${r.style==='toon'?'bright=floor(bright*4.)*.31;':r.style==='natural'?'bright*=.77;':r.style==='stylized'?'bright=.26*floor(4.*bright)+.12;':''}
      float pane=pow(sat(1.-2.*hexd),3.);
      vec3 rgb=mix(a,b,sat(bright*1.36))+c*(.32*trim+max(0.,bright-.65)*1.03);
      rgb+=c*(sun*.41+.14*gleam+.12*pane)+mix(a,b,.56)*sky*.23;
      rgb*=1.-.52*damage*exp(-radius*1.7);
      float glass=${glassForms.has(form)?'.82':'1.'};
      gl_FragColor=vec4(rgb,sat(bright*.73)*shine*visibility*(gl_FrontFacing?.93:.72)*glass);
    }`,4)
}
