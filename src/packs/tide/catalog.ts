export function tideCatalog(){
  return ([
    ['Throat of the Ocean','Breaking crests spiral down a deep funnel as spray rises from the foam.',8,true,'03133b 0b9fd1 bffbff'],
    ['Waterspout','A narrow vortex lifts rotating streams of mist from the sea.',6,true,'041e38 168eae d2ffff'],
    ['Hot Springs','A pressure wave fans a geyser into separate jets. Droplets fall back to the surface.',3.8,false,'043455 13bad3 f5fbff'],
    ['Glacial Calving','Ice columns rise out of water and split into a cloud of falling crystals.',5.2,false,'101c4f 5298dd dcfbff'],
    ['Splash Crown','An impact lifts a crown of water that breaks into droplets and concentric waves.',3.2,false,'042456 148fc5 e7feff'],
    ['Breaking Swell','A curling wave rolls into a hollow barrel. Foam runs down its sloping face.',7,true,'001c35 03aaac dcfff1'],
    ['Tidal Sabre','A crescent blade of water cuts the air and scatters into a rain of shards.',2.6,false,'0a1956 258adc c5ffff'],
    ['Cataract','Uneven streams spill over a ledge and fall into clouds of mist.',6,true,'012b45 189cae f5ffff']
  ] as const).map(([short,name,duration,loop,colors],variant)=>{
    const baseEntry={id:4541+variant,cat:'ocean',kind:'tide',short,name,colors:colors.split(' ').map(x=>'#'+x),
      mods:[],size:1,energy:1,duration,loop,variant,element:variant===3?'Ice':'Water',scaleTag:'epic',inspiration:'Ocean'}
    const entry:typeof baseEntry & {whirlpoolRig?:boolean}=baseEntry
    if(variant===0)entry.whirlpoolRig=true
    return entry
  })
}
