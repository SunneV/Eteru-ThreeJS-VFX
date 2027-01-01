// Cell boundaries in span / chord coordinates. The vein radius is in
// physical units so the shorter cross veins stay thin in the close-up.
export const venation=`
float twig(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  vec2 q=p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return dot(q,q);
}
float cells(vec2 uv,float hind){
  vec2 p=uv*vec2(2.68,1.);
  vec2 a=vec2(.01,.43),b=vec2(.73,.317),c=vec2(1.19,.196);
  vec2 d=vec2(1.6,.245),e=vec2(1.92,.152),f=vec2(2.46,.125);
  vec2 g=vec2(.6,.713),j=vec2(1.061,.61),k=vec2(1.42,.552);
  vec2 l=vec2(1.706,.505),m=vec2(2.035,.469),r=vec2(2.451,.342);
  float q=min(twig(p,a,b),twig(p,b,c));
  q=min(q,min(twig(p,c,d),twig(p,d,e)));
  q=min(q,min(twig(p,e,f),twig(p,f,vec2(2.62,.02))));
  q=min(q,min(twig(p,a,g),twig(p,g,j)));
  q=min(q,min(twig(p,j,k),twig(p,k,l)));
  q=min(q,min(twig(p,l,m),twig(p,m,r)));
  q=min(q,min(twig(p,b,j),twig(p,c,vec2(1.46,.006))));
  if(hind<.5){
    q=min(q,min(twig(p,d,k),twig(p,l,e)));
    q=min(q,min(twig(p,e,vec2(2.21,.415)),twig(p,j,vec2(1.27,.975))));
    q=min(q,min(twig(p,vec2(1.19,.827),vec2(1.612,.758)),twig(p,vec2(1.612,.758),l)));
    q=min(q,min(twig(p,vec2(1.612,.758),vec2(2.25,.923)),twig(p,m,vec2(2.32,.767))));
  }else q=min(q,min(twig(p,c,k),twig(p,k,vec2(1.71,.985))));
  return sqrt(q);
}
`
