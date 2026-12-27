import {classes} from '../../src/combat/space/classes.js'
import {combat} from '../../src/i18n/pl/combat.js'

// Questions describe what to inspect. The reviewer supplies the verdict.
const focus={
  caldera:'Smukły dziób łączy się z gondolami przez otwarte łuki. Wokół soczewki dalmierza obracają się dwie obręcze.',
  arbalest:'Długie szyny rozdzielają dziób. Po obu stronach wylotu poruszają się cewki, a wysokie ramiona spinają napęd.',
  vesper:'Dwie smukłe gondole osłaniają baterie burtowe. Pod działami kolejno otwierają się żaluzje chłodzenia.',
  rampart:'Przez środek rozciętego dziobu biegnie akcelerator. Dwie sekcje magnetyczne wirują wokół niego w przeciwnych kierunkach.',
  aerie:'Z przodu pokładu widać dwie katapulty. Ruchome podnośniki pracują przy odsłoniętych hangarach.',
  eclipse:'Pokład rozpięty jest między wygiętymi skrzydłami. Płetwy przy torach startowych zmieniają położenie falą.',
  meridian:'Płyty dziobu rozchodzą się wokół długiego grzbietu. Nad i pod kadłubem pracują przeciwbieżne pierścienie osobliwości.',
  monolith:'Wysoka, otwarta rama otacza krótki dziób. Od burty widać dwie współosiowe turbiny o różnym kierunku obrotu.',
  kestrel:'Wąskie skrzydła biegną wzdłuż kadłuba. Od rufy widać sześć ruchomych łopatek turbiny.',
  shrike:'Zachowany profil pierwszego myśliwca. Za końcówkami skrzydeł rozkłada się para hamulców, a dziób mieści Rooka.',
  manta:'Szeroki łuk obu skrzydeł otacza odsłonięte gondole. Ruch płetw przechodzi od kadłuba ku końcówkom skrzydeł.',
  heron:'Rozdzielone krawędzie podkreślają linię skrzydeł. Za wąską kabiną pracują dwa płaty na przegubach.',
  solstice:'Po obu stronach złotego szkieletu obracają się półksiężyce. Ich zwężone końce widać najlepiej od dziobu.',
  aureole:'Dwie obręcze poruszają się wokół kadłuba. W widoku z burty można sprawdzić prześwit między żaglami.',
  rivet:'Spłaszczony akcelerator odsłania prowadnicę. Między ramą a zakrzywionymi skrzydłami widać prześwity.',
  anvil:'Asymetryczne ramiona niosą dwie różne baterie. Od dziobu widać otwarte prowadnice i osłony dział.',
  crucible:'Szczelina w warstwach pancerza odsłania rozgrzany wirnik. Dwa ramiona osłaniają go po bokach.',
  lamprey:'Smukłe żuwaczki otaczają paszczę. W ruchu odcinają się od wygiętych odnóży.',
  thresher:'Szczypce i żebra tworzą otwartą pętlę. Widok w locie pokazuje, jak zmienia się jej profil podczas przechyłu.',
  leviathan:'Nad masywną płytą grzbietową wyrasta wachlarz prążkowanych płetw. Mniejsze odnóża poruszają się pod kadłubem.',
  splinter:'Trzy kryształowe ostrza schodzą się wokół emitera. Widok z góry pokazuje osobne krawędzie dziobu.',
  prisma:'Trzy rozdzielone kryształy osłaniają świetlisty rdzeń. W trakcie obrotu jego światło przechodzi przez szczeliny.',
  cathedra:'Pionowe iglice przecinają obręcze wokół rdzenia. Widok z burty pokazuje, jak wysoko sięgają nad pokład.'
}
const keys=[...new Set([...Object.keys(focus),...Object.keys(classes)])]
export const ships=keys.filter(key=>Object.hasOwn(classes,key)).map((key,i)=>{
  const {name,role,style,radii}=classes[key]
  return {key,name,reference:radii[1]>radii[2]?'side':'top',role:key==='meridian'?'Tytan':combat['fleet_'+role],yard:combat['fleet_'+style],style,
    number:String(i+1).padStart(2,'0'),focus:focus[key]??'Jak oceniasz kształt i proporcje kadłuba?'}
})
export const shipByKey=new Map(ships.map(row=>[row.key,row]))
export const validKey=key=>shipByKey.has(key)?key:ships[0].key
