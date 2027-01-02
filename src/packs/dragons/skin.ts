import {DataTexture,DataUtils,HalfFloatType,NearestFilter,RGBAFormat,Vector3} from 'three'

// The skin of the wings as matter. Each of the four sails of a wing is a
// membrane that weighs something, is held by its bones and is free at its
// edge. It is pushed by the air it is drawn through, stays behind when the arm
// throws it, hangs loose while the fingers are closed and cracks tight when
// they open: then it can grow no longer and carries the whole dragon. Worked
// out once with the flight; the card reads how far it stands off its bones.
export const GRID=8,SAILS=4
export const SKIN_ROWS=2*SAILS*GRID*2
const SUB=4,LOOSE=1.05

// Where the skin would lie if it were a board, in the joints of one wing and
// two places on the flank. wings.js has the same in the language of the card.
export const skinPlace=`
vec3 F[2];
// Along finger k: from the wrist over its middle to its tip, without a corner.
vec3 finger(int k,float v){
  vec3 a=J[2],b=J[3+k],c=J[7+k],m=b*2.-.5*(a+c);
  return mix(mix(a,m,v),mix(m,c,v),v);
}
vec3 arm(float v){
  // From the wrist over the elbow to the shoulder.
  vec3 m=J[1]*2.-.5*(J[2]+J[0]);
  vec3 soft=mix(mix(J[2],m,v),mix(m,J[0],v),v),hard=v<.5?mix(J[2],J[1],v*2.):mix(J[1],J[0],v*2.-1.);
  return mix(hard,soft,.35);
}
vec3 flank(float v){return v<.3?mix(J[0],F[0],v/.3):mix(F[0],F[1],(v-.3)/.7);}
vec3 board(int k,float x,float v,float bow){
  float belly=4.*x*(1.-x);
  if(k<3){float w=v*(1.-bow*pow(belly,.75));return mix(finger(k,w),finger(k+1,w),x);}
  float w=v*(1.-1.35*bow*pow(belly,.8));
  vec3 low=mix(finger(3,1.),flank(1.),x);
  return mix(arm(x),low,w)+mix(finger(3,w),flank(w),x)-mix(mix(J[2],J[0],x),low,w);
}
`
export const FLANK:[string,number[]][]=[['chest',[.36,.14,-.35]],['hips',[.30,.12,-1.95]]]
// Air faster than this tears at the skin no harder: it would run away.
const BOW=.22,GALE=560
const mix=(a,b,u)=>a+(b-a)*u

// joints(i,w,out): the eleven joints of wing w at frame i, then the two places
// on the flank, as numbers in a row. rest: the same for a wing held wide open.
export function wingSkin({count,hz,joints,rest}){
  const N=GRID+1,data=new Uint16Array(count*SKIN_ROWS*4),J=new Float64Array(39),dt=1/(hz*SUB)
  const curve=(k,v,o)=>{const a=J[6+o],b=J[(3+k)*3+o],c=J[(7+k)*3+o],m=b*2-.5*(a+c);return mix(mix(a,m,v),mix(m,c,v),v)}
  const arm=(v,o)=>{const a=J[6+o],b=J[3+o],c=J[o],m=b*2-.5*(a+c),soft=mix(mix(a,m,v),mix(m,c,v),v);return mix(v<.5?mix(a,b,v*2):mix(b,c,v*2-1),soft,.35)}
  const flank=(v,o)=>v<.3?mix(J[o],J[33+o],v/.3):mix(J[33+o],J[36+o],(v-.3)/.7)
  const place=(k,i,j)=>{
    const x=i/GRID,v=j/GRID,belly=4*x*(1-x)
    if(k<3){const w=v*(1-BOW*belly**.75);return mix(curve(k,w,0),curve(k+1,w,0),x)}
    const w=v*(1-1.35*BOW*belly**.8),low=mix(curve(3,1,0),flank(1,0),x)
    return mix(arm(x,0),low,w)+mix(curve(3,w,0),flank(w,0),x)-mix(mix(J[6],J[0],x),low,w)
  }
  // Every place of the board is a sum of a few joints. How much of which one
  // never changes, so it is asked once and not in every frame.
  const shares=Array.from({length:SAILS},(_,k)=>{
    const from=[0],joint=[],much=[],all=new Float64Array(N*N*13)
    for(let c=0;c<13;c++){J.fill(0);J[c*3]=1;for(let j=0;j<N;j++)for(let i=0;i<N;i++)all[(j*N+i)*13+c]=place(k,i,j)}
    for(let q=0;q<N*N;q++){for(let c=0;c<13;c++)if(Math.abs(all[q*13+c])>1e-12){joint.push(c*3);much.push(all[q*13+c])}from.push(joint.length)}
    return {from:Int32Array.from(from),joint:Int32Array.from(joint),much:Float64Array.from(much)}
  })
  const board=(k,into)=>{
    const {from,joint,much}=shares[k]
    for(let q=0,at=0;q<N*N;q++,at+=3){
      let x=0,y=0,z=0
      for(let e=from[q],end=from[q+1];e<end;e++){const c=joint[e],m=much[e];x+=m*J[c];y+=m*J[c+1];z+=m*J[c+2]}
      into[at]=x;into[at+1]=y;into[at+2]=z
    }
  }
  const long3=(x,y,z)=>Math.sqrt(x*x+y*y+z*z)
  const across=(p,j)=>{const a=j*N*3,b=a+GRID*3;return long3(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])}
  for(let w=0;w<2;w++)for(let k=0;k<SAILS;k++){
    const s=w*2-1,wide=new Float64Array(N)
    let P=new Float64Array(N*N*3),Q=new Float64Array(N*N*3)
    J.set(rest(w));board(k,P)
    for(let j=0;j<N;j++)wide[j]=Math.max(.05,across(P,j)*LOOSE)
    const h=new Float64Array(N*N),speed=new Float64Array(N*N),lift=new Float64Array(N*N),V=new Float64Array(N*N*3),push=new Float64Array(N*N),normal=new Float64Array(N*N*3),flow=new Float64Array(N*N*3),pull=new Float64Array(N),most=new Float64Array(N)
    // Two waves of gusts run over the sail, each place in its own beat.
    const swing=new Float64Array(N*N*4),quick=19+3*k
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*1.1-i*.7+w*2,b=-j*1.7+i*.9+k,c=(j*N+i)*4;swing[c]=Math.cos(a);swing[c+1]=Math.sin(a);swing[c+2]=Math.cos(b);swing[c+3]=Math.sin(b)}
    joints(0,w,J);board(k,P)
    for(let f=0;f<count;f++){
      if(f+1<count){joints(f+1,w,J);board(k,Q)}
      for(let j=1;j<N;j++)for(let i=1;i<GRID;i++){
        const c=j*N+i,o=c*3,l=o-3,r=o+3,u=o-N*3,d=j<GRID?o+N*3:o
        const ax=P[r]-P[l],ay=P[r+1]-P[l+1],az=P[r+2]-P[l+2],bx=P[d]-P[u],by=P[d+1]-P[u+1],bz=P[d+2]-P[u+2]
        let nx=(by*az-bz*ay)*s,ny=(bz*ax-bx*az)*s,nz=(bx*ay-by*ax)*s
        const n=long3(nx,ny,nz)||1;nx/=n;ny/=n;nz/=n
        const vx=(Q[o]-P[o])*hz,vy=(Q[o+1]-P[o+1])*hz,vz=(Q[o+2]-P[o+2])*hz
        // Left behind when its bones are thrown, and its own weight.
        lift[c]=f?-((vx-V[o])*nx+(vy-V[o+1])*ny+(vz-V[o+2])*nz)*hz-9.8*ny*.6:0
        V[o]=vx;V[o+1]=vy;V[o+2]=vz
        // The air it is drawn through, across it and along it.
        push[c]=-(vx*nx+vy*ny+vz*nz)
        const la=ax*ax+ay*ay+az*az+1e-3,lb=bx*bx+by*by+bz*bz+1e-3,down=j<GRID?2:1
        flow[o]=-(vx*ax+vy*ay+vz*az)/la;flow[o+1]=-(vx*bx+vy*by+vz*bz)/lb*down/2;flow[o+2]=long3(vx,vy,vz)
        normal[o]=la;normal[o+1]=lb*4/(down*down)/4
      }
      for(let q=0;q<SUB;q++){
        const t=(f+q/SUB)/hz,s1=Math.sin(t*quick),c1=Math.cos(t*quick),s2=Math.sin(t*31),c2=Math.cos(t*31)
        for(let j=1;j<N;j++){
          let sum=0
          for(let i=1;i<GRID;i++){const a=h[j*N+i];sum+=a*a}
          const d=across(P,j),high=Math.sqrt(2*sum/GRID),rise=high/.425,long=Math.sqrt(d*d+rise*rise),tight=(long-wide[j])/wide[j]
          pull[j]=5+24000*Math.max(0,tight)
          most[j]=Math.min(.17*wide[j],.425*Math.sqrt(Math.max(0,wide[j]*wide[j]-d*d))+.035*wide[j])
          if(high>most[j]){const cut=1-.35*(1-most[j]/high);for(let i=1;i<GRID;i++){h[j*N+i]*=cut;speed[j*N+i]*=.97}}
        }
        for(let j=1;j<N;j++)for(let i=1;i<GRID;i++){
          const c=j*N+i,o=c*3,a=h[c-1],b=h[c+1],up=h[c-N],low=j<GRID?h[c+N]:h[c]+.5*(h[c]-up)
          // How much of its pull a small cell can take in one step.
          const kx=Math.min(.24/(dt*dt),pull[j]*4/normal[o]),kv=Math.min(.12/(dt*dt),pull[j]*.35/normal[o+1])
          const e=c*4,gust=flow[o+2]*.05*(s1*swing[e]+c1*swing[e+1]+s2*swing[e+2]+c2*swing[e+3])
          // The slope of the skin in the stream feeds its flutter.
          const air=Math.max(-GALE,Math.min(GALE,push[c]+gust-speed[c]+(b-a)*flow[o]*-1+(h[c]-up)*2*flow[o+1]*-1))
          const force=(a+b-2*h[c])*kx+(up+low-2*h[c])*kv+lift[c]+.40*air*Math.abs(air)
          speed[c]=(speed[c]+dt*force)/(1+dt*(3+.5*Math.abs(air)))
        }
        for(let c=N;c<h.length;c++)h[c]+=dt*speed[c]
      }
      for(let j=1;j<N;j++)for(let i=0;i<GRID;i++){
        const row=((w*SAILS+k)*GRID+j-1)*2+(i>>2)
        data[(row*count+f)*4+(i&3)]=DataUtils.toHalfFloat(i?h[j*N+i]:0)
      }
      [P,Q]=[Q,P]
      if(f+1<count)Q.set(P)
    }
  }
  const map=new DataTexture(data,count,SKIN_ROWS,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=NearestFilter
  map.needsUpdate=true
  return map
}

// How far the skin stands off the board at a place, softly between its marks.
export const skinRead=`
uniform highp sampler2D uSkin;
float skinMark(int side,int k,int i,int j){
  float s=1.;
  if(j<0){j=-j;s=-s;}
  if(i<0){i=-i;s=-s;}
  if(i>${GRID}){i=${GRID*2}-i;s=-s;}
  if(i==0||i==${GRID}||j==0)return 0.;
  int row=((side*${SAILS}+k)*${GRID}+min(j,${GRID})-1)*2+i/4,f=int(uFrame),c=i-(i/4)*4;
  return s*mix(texelFetch(uSkin,ivec2(f,row),0)[c],texelFetch(uSkin,ivec2(f+1,row),0)[c],uFrame-float(f));
}
float stands(int side,int k,float x,float v){
  vec2 g=vec2(x,v)*${GRID}.,o=floor(g+.5),f=g-o;
  vec3 a=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)),b=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
  float h=0.;
  for(int j=0;j<3;j++)for(int i=0;i<3;i++)h+=a[i]*b[j]*skinMark(side,k,int(o.x)+i-1,int(o.y)+j-1);
  return h;
}
`
export const skinBow=BOW
export const placeOf=(list)=>list.map(([bone,at])=>[bone,new Vector3(...at)])
