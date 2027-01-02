import {bed} from '../../shared/meadow/level.js'

export const stemHeight=bed+.57
export const bloom={
  id:5192,form:'cornflower',short:'Cornflower · Pollen on the Wind',element:'Nature',
  colors:['#130f28','#eb9321','#fff495'],
  name:'A cornflower opens its fluted petals and bows under a gust. As the stem straightens, golden pollen streams from the florets and the petal tips keep trembling.',
  keywords:'cornflower knapweed centaurea cyanus pollen blossom flower chaber blawatek kwiat pylki',
  duration:9.6,hit:4.34,point:[0,stemHeight,0],previewAt:4.92,echoes:[[1.42,.51,[0,stemHeight,0],'wave']],
  phases:[[0,'Bloom'],[1.43,'Rise'],[2.62,'Gather'],[3.41,'Charge'],[4.34,'Impact'],[5.01,'Flight'],[8.17,'Dissolve']],
  seed:{count:[11,16],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.28,mirror:1,
  overview:[[.72,4.87,6.43],[0,1.26,0],42],
  camera:[
    [0,[-1.42,3.8,6.4],[0,1.22,0],40],
    [.15,[.55,2.11,6.33],[0,1.68,0],42],
    [.31,[2.19,7.79,2.77],[0,1.87,0],41],
    [.44,[3.17,2.41,5.63],[0,1.44,0],42],
    [.527,[1.54,3.16,6.27],[.25,2.15,0],41],
    [.698,[-1.05,4.23,6.52],[.35,2.26,0],44],
    [.803,[-2.42,5.36,6.51],[0,1.85,0],43],
    [.893,[-2.56,5.22,7.36],[0,1.79,0],46],
    [.948,[-2.23,4.52,7.181],[0,1.61,0],45],
    [1,[-1.42,3.8,6.4],[0,1.22,0],40]
  ]
}

export const dew={
  id:5193,form:'dewleaf',short:'Serrated Leaf · A Drop of Rain',element:'Nature',
  colors:['#081b24','#4baf52','#dcffae'],
  name:'Rain gathers along the toothed edges of a leaf until a heavy drop bows its midrib. The blade springs up, throwing beads of water into a fan of spray.',
  keywords:'leaf serrated foliage rain dew droplets garden blade lisc rosa deszcz krople',
  duration:9.2,hit:4.06,point:[.54,bed,0],previewAt:4.47,echoes:[[2.14,.42,[-.39,bed,.14],'wave']] as [number,number,number[],string][],
  phases:[[0,'Bloom'],[1.19,'Rise'],[2.14,'Gather'],[3.29,'Charge'],[4.06,'Impact'],[4.52,'Flight'],[7.93,'Dissolve']],
  seed:{count:[21,36],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.26,mirror:1,
  overview:[[.32,5.41,7.31],[0,1.43,0],43],
  camera:[
    [0,[-1.54,4.7,7.69],[0,1.15,0],39],
    [.199,[.45,6.83,5.02],[0,1.49,0],42],
    [.313,[1.97,4.42,4.76],[.04,1.56,0],39],
    [.439,[1.72,3.63,5.34],[.39,1.63,0],42],
    [.551,[.26,3.76,6.61],[.12,1.83,0],45],
    [.649,[-.39,3.23,5.92],[.86,1.56,0],39],
    [.732,[.56,2.52,4.83],[1.73,1.34,0],36],
    [.781,[.86,2.43,4.9],[1.84,1.18,0],37],
    [.887,[-.37,3.44,6.32],[.27,1.31,0],41],
    [1,[-1.54,4.7,7.69],[0,1.15,0],39]
  ]
}
export const records=[bloom,dew]
