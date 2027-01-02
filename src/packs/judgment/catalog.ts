// Each group defines a distinct script, from the seal's architecture to
// fragment dynamics. The five flight formations each have a separate score.
const schools:[string,string,string,number,number,number,number][]=[
  ['Light','Gold rays carve a solar disc','dawn spreads along the ground',12,.45,.12,8],
  ['Ice','Crystal needles weave a snowflake','ice splinters cut the air',6,.49,.115,8.4],
  ['Lightning','Jagged runes conduct lightning','sparks race along the fault lines',9,.394,.096,6.8],
  ['Shadow','Eclipse rings close around the core','a dark crater consumes the light',7,.466,.15,9.2],
  ['Nature','Luminous petals unfold overhead','the earth scatters a cloud of seeds',8,.426,.16,8.7],
  ['Light','Gothic arches focus the light','a corona rises from the ground',10,.515,.092,8.2],
  ['Fire','Toothed rings heat to white','molten rock erupts from the crater',16,.423,.127,7.4],
  ['Water','Swirling wave crests form a seal','a breaker dissolves into spray',5,.432,.141,7.95]
]
const flights=[
  'A lance pierces the earth',
  'Two blades cross',
  'The helical braid tightens',
  'Pillars of light surround the target',
  'A double strike ruptures the crust'
]
const titles=`Judgment from Heaven|1463eb f8a833 fff7ce
Twin solstice|db440e ffc251 c7f9ff
Helix at dawn|ae3242 ff9553 fffbc2
Meridian halo|192bb4 f5b137 fff4ca
Second sun|cf2212 ffb013 fffbd4
Rime column|1048ce 4ad8fb ffffff
Glacier shears|903cec 80e2ff faffff
Heart of permafrost|2546da 7ac3ff f2ffff
Aurora splinters|0679dc 5cf6cb ddffff
Splitting floes|4730c3 7f9dff fdfbff
Wrath of the clouds|6411f5 4cafff d0fcff
Polar short circuit|122bc2 488fff ffd7af
Storm coil|8633d5 9383ff fffad9
Thunder towers|157ea5 48fdfa fffbcc
Thunderclap echo|3447ff ffd257 fffde4
Black meridian|6c0aca ce50ee f9e0ff
Moonless nights|5c0ba3 fc416b ffb6e3
Oblivion spiral|3311a1 c35bff dde2ff
Twilight prison|5349f9 b867ff ece5ff
Hunger of the abyss|4d127e de3159 ffc3f9
Spring spindle|039861 88f254 f8ffd6
Forking roots|12986c d3ec52 fefff4
Star ivy|247ad6 27e5bf dfffea
Comet garden|168758 ffaf82 fff7d7
Two seasons|148d96 83fc80 fbffd1
The great nave|fb7820 f6de88 f5ffff
Stained-glass blades|3153cf ffa877 ffffff
Prayer of light|bc63f5 fba9d5 ffffc8
Heavenly cloisters|7654fc b0cfff fffcdf
Dawn bell|178ccb ffce41 ffefbe
Star forge hammer|b71705 ff701c fffdb3
Smith’s tongs|a2122a fb602e fff2ab
Caldera drill|ae2616 eb9d1c fff5a9
Magma pillars|cd1e04 fa814a fff29b
Heart of the furnace|ba2338 ff5432 ffd891
Skyfall cataract|183dbc 2fcfff ddffff
Colliding currents|1b7abe 6dffdb efffff
Gale vortices|093cd2 5bbdfd ffffff
Tidal cage|105ac9 51fdd1 f6ffff
Second breaker|3a4ab2 2fbded ccf6ff`.trim().split('\n')
export function judgmentCatalog(){
  return titles.map((entry,i)=>{
    const [short,hex]=entry.split('|'),school=Math.floor(i/5),form=i%5
    const [element,start,finish,order,charge,dive,length]=schools[school]
    const launch=+(charge+[0,.02,-.018,.025,-.03][form]).toFixed(3)
    const hit=+(launch+dive+[0,.012,.024,.01,.002][form]).toFixed(3)
    const wave=+(hit+.07).toFixed(3),echo=+(hit+.092).toFixed(3)
    const duration=+(length+[0,.15,.45,.75,.22][form]).toFixed(2)
    const phases=[[0,'Incantation'],[.11,'Closing the seal'],[launch*.56,'Convergence'],[launch*.87,'Condensation'],[launch,'Beam flight'],[hit,'Impact'],[wave,'Shock wave'],...(form===4?[[echo,'Second pulse']]:[]),[.82,'Aftermath']]
    const contacts=[{at:hit,type:school===7?'splash':school===1?'quake':'blast',power:1.55,span:.38,x:0,y:-1},
      {at:wave,type:'wave',power:1.02,span:.53,x:.4,y:.4}]
    if(form===4)contacts.push({at:echo,type:'blast',power:1.12,span:.31,x:.12,y:-1})
    const baseRecord={id:4561+i,kind:'judgment',variant:i,cat:'sky-judgments',short,element,inspiration:'Sky Judgments',
      name:start+'. '+flights[form]+' and '+finish+'.',
      duration,loop:false,size:1,energy:1,scaleTag:'epic',mods:[],colors:hex.split(' ').map(x=>'#'+x),
      phases,contacts,
      cine:{rig:'judgment',height:14,launch,hit,wave,echo,school,form,order,
        turn:[0,.9,1.7,-1.36,-.57][form]*Math.PI,
        angle:i*2.39,lateral:[0,.46,.78,.28,.18][form]+[0,.25,.43,.27,.39,.18,.15,.37][school]}}
    const record:typeof baseRecord & {previewAt?:number}=baseRecord
    if(i===0)record.previewAt=1.18
    return record
  })
}
