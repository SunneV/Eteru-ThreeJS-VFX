import {loft} from '../../../../core/formKit/solids.js'
import {model} from '../../model.js'

export function head(d){
  const m=model(d)
  const jaws=loft([[-.234,0,.058,.077,.046],[-.188,.013,.123,.123,.081],
    [-.124,.011,.179,.168,.104],[-.04,.008,.222,.192,.129],
    [.041,0,.276,.179,.137],[.126,0,.246,.151,.133],[.17,0,.134,.123,.079],
    [.203,.013,.052,.056,.073]],{sides:d.pick(47,25,12)})
  m.add(0,jaws.rotateY(Math.PI*.5).rotateZ(Math.PI*.5).rotateY(Math.PI))
  m.hull(.1,[[.117,-.019,.156,.101,.092],[.175,-.018,.159,.05,.083],
    [.205,-.068,.137,.037,.047],[.224,-.091,.027,.028,.04]])
  m.oval(.2,[.136,-.167,0],[.058,.061,.092],.06)
  m.oval(.3,[.134,.129,0],[.062,.087,.07],.07)
  m.oval(2.2,[.176,.068,0],[.025,.022,.021])
  for(const s of [-1,1]){
    const path=(id,pts,radius,rows,sides)=>m.line(id,pts.map(([x,y,z])=>[x,y,z*s]),radius,rows,sides)
    m.oval(.7,[.009,.078,s*.231],[.164,.157,.129],.33,s*.111,d.pick(28,15,8))
    m.oval(2,[.063,.092,s*.262],[.142,.142,.118],.337,-.07*s,d.pick(38,23,11))
    path(.8,[[-.025,.14,.223],[-.036,.208,.278],[-.026,.256,.33]],v=>.085*(1-v)+.003)
    path(.4,[[.041,.149,.207],[.078,.164,.134],[.121,.173,.04],[.129,.226,0]],v=>.038-.028*v)
    path(.45,[[.081,.059,.293],[.139,-.043,.178],[.133,-.142,.126]],v=>.026-.017*v)
    m.oval(3,[.127,-.149,s*.099],[.074,.089,.056],.34,s*.14)
    path(3.1,[[.167,-.147,.104],[.217,-.204,.091],[.238,-.231,.023]],q=>.053-.046*q)
    path(3.4,[[.107,-.201,.131],[.137,-.257,.137],[.217,-.269,.083],[.242,-.246,.065]],v=>.017+.007*Math.cos(v*17))
    m.oval(.6,[.164,.11,s*.103],[.041,.039,.037])
    path(4,[[.157,.096,.1],[.239,.246,.177],[.328,.434,.291],[.477,.558,.475],
      [.639,.62,.627],[.768,.641,.716]],v=>(.014-.01*v)*(1+.12*Math.cos(141*v)),d.pick(113,44,21),d.pick(7,5,4))
  }
  return m.finish()
}

export const placeHead=`
uniform mat3 uFace;
uniform vec3 uTop;
void pose(inout vec3 p,inout vec3 n){
  if(part>=4.){
    float reach=max(0.,(p.x-.154)*1.57),s=sign(p.z);
    float swish=uTools.y+.108*sin(uJoints.z*5.7+s*1.51-reach*2.7);
    p.y+=swish*reach*reach;
    p.z+=s*reach*(.077*sin(uJoints.z*3.8-s-reach)-.095*reach);
    p.x+=.052*swish*reach;
  }else if(part>=3.){
    float probe=smoothstep(.132,.279,-p.y);
    float bite=sin(uT*35.+sign(p.z)*.81)*(.007+.024*smoothstep(8.42,9.23,uT));
    p.z+=sign(p.z)*bite*probe;
    p.x+=bite*probe;
  }
  p=uTop+uFace*p;
  n=uFace*n;
  carry(p,n);
}
`
