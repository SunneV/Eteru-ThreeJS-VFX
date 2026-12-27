import {classes} from '../../src/combat/space/classes.js'
import {combat} from '../../src/i18n/pl/combat.js'

// Questions describe what to inspect. The reviewer supplies the verdict.
const focus={
  caldera:'Jak oceniasz podwójny grzbiet mostka i prześwit między silnikami a kadłubem fregaty?',
  arbalest:'Czy pionowy łuk napędu i rozcięta prowadnica działa wyróżniają niszczyciel?',
  vesper:'Jak wyglądają boczne baterie osadzone pomiędzy zaokrąglonymi gondolami?',
  rampart:'Czy rozdzielony dziób i żaluzje pancerza oddają ciężar pancernika?',
  aerie:'Czy z przodu da się odróżnić oba tory katapult od poszycia lotniskowca?',
  eclipse:'Jak z góry wypadają szerokie ramiona i otwarta przestrzeń między nimi?',
  meridian:'Czy światło reaktora i obracające się pierścienie oddają skalę Tytana?',
  monolith:'Czy pionową sylwetkę i dwa obracające się pierścienie widać z daleka?',
  kestrel:'Czy krótki kadłub i rozstaw skrzydeł pasują do maszyny przechwytującej?',
  shrike:'Jak wyglądają długie, wygięte w górę i w dół końcówki skrzydeł?',
  manta:'Czy szerokie skrzydło daje wrażenie cięższego bombowca?',
  heron:'Czy wygięte skrzydła i smukły dziób są czytelne w locie?',
  solstice:'Jak wypada ruch dwóch półksiężyców wokół złotego szkieletu?',
  aureole:'Jak oceniasz ruch obu obręczy i prześwit między żaglami?',
  rivet:'Czy mały myśliwiec zachowuje przemysłowy charakter Żelaznych?',
  anvil:'Czy asymetryczne działa i piece są dobrze widoczne od strony dziobu?',
  crucible:'Czy przez szczelinę pancerza dobrze widać rozgrzany wirnik?',
  lamprey:'Czy z przodu da się odczytać kształt paszczy i zakrzywionych odnóży?',
  thresher:'Czy szczypce i żebra zachowują czytelną sylwetkę przy skręcie?',
  leviathan:'Czy masywny grzbiet kontrastuje z ruchem mniejszych odnóży?',
  splinter:'Czy trzy ostrza tworzą charakterystyczny profil przechwytujący?',
  prisma:'Czy w ruchu widać rozdzielenie trzech kryształów i świecący rdzeń?',
  cathedra:'Czy wysokie iglice i otaczające rdzeń obręcze oddają skalę statku matki?'
}
const keys=[...new Set([...Object.keys(focus),...Object.keys(classes)])]
export const ships=keys.filter(key=>Object.hasOwn(classes,key)).map((key,i)=>{
  const {name,role,style,radii}=classes[key]
  return {key,name,reference:radii[1]>radii[2]?'side':'top',role:key==='meridian'?'Tytan':combat['fleet_'+role],yard:combat['fleet_'+style],style,
    number:String(i+1).padStart(2,'0'),focus:focus[key]??'Jak oceniasz kształt i proporcje kadłuba?'}
})
export const shipByKey=new Map(ships.map(row=>[row.key,row]))
export const validKey=key=>shipByKey.has(key)?key:ships[0].key
