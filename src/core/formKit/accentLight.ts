import {AdditiveBlending} from 'three'
import {copiesOf,surface} from './parts.js'

// Light without a body, all of it in one draw. A light is
// {kind,spot,at,span,radius,power,tall}: `at` is its moment, `span` how many
// seconds it needs. While it is out its square has no area.
// A bead is a small ball of light that follows its spot.
const kinds={flash:0,ring:1,glow:2,gather:3,wheel:4,bead:5}

const shape=`uniform float life;
float clockAt(){return seat.y>2.5&&seat.y<3.5?ahead(life,seat.z)/seat.w:past(life,seat.z)/seat.w;}
vec3 surface(vec2 u){
  float k=seat.y,b=clockAt();
  vec3 c=spot(seat.x,k>2.5&&k<3.5||k>4.5?life:seat.z);
  if(k<1.5||k>2.5?b<0.||b>1.:ahead(life,seat.z)/seat.w>1.&&(b<0.||b>1.))return c;
  vec2 f=(u-.5)*2.*trait.x*size;
  if(k>.5&&k<2.5)return vec3(c.x+f.x,.024+.004*k,c.z-f.y);
  if(k>3.5&&k<4.5){vec3 x,z;square(axis,x,z);return c+x*f.x+z*f.y;}
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return c+toEye*.14+right*f.x+up*f.y;
}
`
const paint=`
uniform float life;
uniform vec3 deep,body,glow;
vec3 warm(float x){return mix(mix(deep,body,smoothstep(0.,.35,x)),glow,smoothstep(.3,1.,x));}
float jag(float x,float id){float i=floor(x),f=x-i;return mix(cellular(vec3(i,id,3.3)),cellular(vec3(i+1.,id,3.3)),f)-.5;}
// Rays of a flash: uneven tongues for fire, needles for frost, forks for lightning.
float raysOf(float a,float r,float grow,float id){
  vec3 d=vec3(cos(a),sin(a),0.);
  if(style>1.5&&style<2.5){
    float light=0.;
    for(int i=0;i<7;i++){
      float n=float(i)+id*7.,to=6.2832*(float(i)+.8*cellular(vec3(n,1.,2.)))/7.,far=grow*(.45+.55*cellular(vec3(n,5.,2.)));
      float off=(mod(a-to+3.1416,6.2832)-3.1416)*r+.16*r*jag(r*9.,n)+.05*jag(r*27.,n+3.);
      light+=smoothstep(far,far*.5,r)*(.0085/(abs(off)+.0055))*(.35+.65*cellular(vec3(n,8.,floor(id*50.+past(life,vSeat.z)*24.))));
    }
    return min(2.,light);
  }
  float broad=lattice(d*4.6+vec3(0.,0.,id*7.3+pattern)),fine=lattice(d*13.+vec3(3.,1.,id*5.1+pattern));
  if(style>.5&&style<1.5){
    float needle=pow(abs(cos(a*3.+id*6.)),70.)+.6*pow(abs(cos(a*4.+id*9.+1.)),160.)+.8*pow(fine,7.);
    return smoothstep(grow*(.35+.65*broad),0.,r)*min(1.3,needle*1.2);
  }
  float rays=pow(broad,2.4)*1.6+.7*pow(fine,4.),reach=grow*(.3+.9*rays);
  return smoothstep(reach,reach*.1,r)*(style>2.5?.55:1.);
}
vec4 flash(float r,float a,float b,float id,float power){
  float hit=exp(-4.6*b),grow=.34+.66*(1.-exp(-9.*b));
  float core=exp(-r*r*210.)*(.5+.9*hit)+exp(-r*11.)*(.1+.42*hit);
  float light=raysOf(a,r,grow,id)*(hit*.8+.25*(1.-b)*(1.-b))+core*(1.-b);
  return vec4(warm(light)*(1.+.6*core),min(1.,light*power)*smoothstep(1.,.7,r));
}
// Everything streams to the middle: threads that thicken and a growing heart.
vec4 gather(float r,float a,float k,float id,float power){
  vec3 d=vec3(cos(a+.5*turn*r*(1.-k)),sin(a+.5*turn*r*(1.-k)),0.);
  float run=k*(2.+2.*k),dash=smoothstep(.45,.8,lattice(d*9.+vec3(0.,0.,r*5.+run*5.+id*9.)));
  float thread=dash*(pow(lattice(d*31.+vec3(0.,0.,r*1.2+id*5.)),6.)*2.8+1.1*pow(lattice(d*14.+vec3(0.,0.,r+id*3.)),7.));
  float rim=smoothstep(1.,.35,r)*smoothstep(.02,.3,r),pulse=.8+.2*sin(k*k*60.);
  float heart=exp(-r*r*mix(120.,20.,k*k))*k*pulse+exp(-r*6.)*.6*k*k;
  float light=thread*rim*smoothstep(0.,.3,k)*(.35+.65*k)+heart*1.2;
  return vec4(warm(light),min(1.,light*power)*smoothstep(0.,.04,1.-k));
}
vec4 ring(float r,float a,float b,float id,float power,float drag){
  vec3 d=vec3(cos(a),sin(a),0.);
  float q=1.-exp(-3.2*b),bolt=style>1.5&&style<2.5?1.:0.,frost=style>.5&&style<1.5?1.:0.;
  float broad=strata(d*2.6+vec3(0.,0.,id*9.+pattern+b)),fine=lattice(d*23.+vec3(0.,0.,r*3.-b*5.+id*3.));
  float edge=.9*q*(1.+.13*(broad-.5))+bolt*(.05*jag(a*7.6394,id*9.+floor(b*9.))+.022*jag(a*25.465,id*5.+floor(b*13.)));
  float off=r-edge,thin=mix(.012,.02,b),front=exp(-abs(off)/thin)+.35*exp(-abs(off)/(thin*5.));
  // Behind the front its matter trails inwards in threads.
  float behind=step(off,0.)*exp(off*mix(5.,9.,drag))*pow(fine,mix(2.2,4.,frost))*1.5;
  float left=smoothstep(.25+.5*b,.6+.35*b,broad+.25*fine),fade=(1.-b)*(1.-b)*smoothstep(0.,.03,b);
  float light=(front*(.6+.6*fine)+behind)*left;
  return vec4(warm(light)*(1.+.5*front),min(1.,light*power)*fade*smoothstep(1.,.93,r));
}
vec4 pool(vec2 p,float r,float power){
  // A hair early: right at the moment the rounding of single pixels would show.
  float start=vSeat.z-4e-6,b=past(life,start)/vSeat.w,k=1.-ahead(life,start)/vSeat.w,after=b<0.||b>1.?0.:(.65*exp(-7.*b)+.55*exp(-1.6*b))*(1.-b*b),before=k<0.||k>1.?0.:.5*k*k;
  float n=strata(vec3(p*3.4,pattern)),grit=lattice(vec3(p*19.,pattern+3.)),light=(after+before)*pow(max(0.,1.-r),2.2)*(.35+.65*n)*(.55+.6*grit);
  return vec4(mix(deep,body,.4+.5*n)*(1.+after),min(1.,light*power));
}
vec4 bead(vec2 p,float r,float b,float id,float power){
  float n=strata(vec3(p*2.4,id*9.+life*cycle*4.)),beat=.8+.2*sin(life*cycle*31.+id*40.);
  float light=exp(-r*r*46.)*1.3*beat+exp(-r*8.)*.55+pow(max(0.,1.-r),2.)*.3*smoothstep(.35,.8,n);
  return vec4(warm(light)*(1.+.7*exp(-r*r*60.)),min(1.,light*power)*smoothstep(0.,.06,b)*smoothstep(1.,.86,b));
}
vec4 paint(Hit h){
  vec2 p=(h.uv-.5)*2.;
  float r=length(p),a=atan(p.y,p.x),k=h.seat.y,id=h.trait.y,power=h.trait.z;
  if(r>1.)discard;
  if(k>1.5&&k<2.5)return pool(p,r,power);
  if(k>2.5&&k<3.5)return gather(r,a,1.-ahead(life,h.seat.z)/h.seat.w,id,power);
  float b=past(life,h.seat.z)/h.seat.w;
  if(k>4.5)return bead(p,r,b,id,power);
  return k<.5?flash(r,a,b,id,power):ring(r,a,b,id,power,h.trait.w);
}
`
export function lights({group,uniforms,detail,at,roll},list){
  return surface(group,{name:'Light',columns:1,rows:1,uniforms,detail,order:7,transparent:true,blending:AdditiveBlending,
    copies:copiesOf(list.length,i=>{
      const {kind,spot=0,at:when=0,span=.6,radius=1.5,power=1,drag=0}=list[i]
      return [[spot,kinds[kind],when,span],[radius,roll.next(),power,drag]]
    }),shape:at+shape,paint:at+paint})
}
