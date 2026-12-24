import {countries,lightsOf} from '../../shared/flags/countries.js'
import {MIDDLE,SHOW} from './timing.js'

const first=4966
// Country, its name in the title, what one sees, and the words one looks for.
const flags=[
  ['Poland','Poland','Sparks climb out of the grass, break, and stream together to the white and red flag of Poland. It waves on a staff of gold until a second blow turns it into white and red rain.','polish polska white red eagle warsaw independence day november 11 constitution day may 3'],
  ['United States','the United States','Fifty burning stars and thirteen stripes of sparks gather in the night and wave as the American flag. Then the wind and one last blow carry every star away.','america american usa stars and stripes old glory red white blue fourth of july 4 independence day'],
  ['Germany','Germany','Smouldering embers, red fire and gold sparks line up as the flag of Germany. It flies in black, red and gold, and it comes down as a rain of gold.','german deutschland black red gold berlin unity day october 3'],
  ['United Kingdom','the United Kingdom','Sparks cross in the dark and weave the Union Jack, cross over cross. It waves in blue, white and red, and then it bursts from its middle.','british britain uk union jack england scotland wales northern ireland blue white red london king birthday'],
  ['Japan','Japan','A red sun of sparks rises on a field of pearl white: the flag of Japan. It waves slowly, breaks open, and red light falls through the night.','japanese nippon hinomaru rising sun circle white red tokyo foundation day february 11'],
  ['South Korea','South Korea','Red and blue sparks turn around each other in a field of pearl, and bars of night draw the four signs of South Korea. The flag breathes in, and everything flies apart.','korean korea taegukgi taegeuk trigrams white red blue black seoul liberation day august 15'],
  ['China','China','A great golden star and four small ones light up on a field of red sparks. The flag of China waves in the wind and comes down as red and golden glitter.','chinese five stars red gold yellow beijing national day october 1 golden week'],
  ['Spain','Spain','Red and golden sparks form the flag of Spain, with its arms and its two pillars. It glows like embers in the wind until it breaks into red and gold.','spanish espana rojigualda red gold yellow arms madrid fiesta nacional october 12'],
  ['Portugal','Portugal','Green and red sparks meet around a golden sphere and the shield of Portugal. The flag swings in the wind, opens with a blow, and rains down in green, red and gold.','portuguese green red gold armillary sphere shield lisbon portugal day june 10'],
  ['Brazil','Brazil','A golden diamond opens in a field of green sparks, and in it burns the starry sky over Rio. The flag of Brazil waves, bursts, and its stars fly off in all directions.','brazilian brasil green yellow blue stars diamond globe rio carnival independence day september 7'],
  ['France','France','Blue, white and red sparks stream out of one blow and stand side by side as the flag of France. A gust runs through all three colours before they fly apart.','french tricolore tricolour blue white red paris bastille day july 14'],
  ['Turkey','Turkey','A white crescent and its star light up on a field of red sparks. The flag of Turkey waves in the night wind and falls as red rain with white glitter.','turkish turkiye crescent moon star red white ankara istanbul republic day october 29'],
  ['Thailand','Thailand','Five stripes of red, white and blue sparks draw the flag of Thailand into the night. It waves in long folds, breaks, and its sparks hop over the ground.','thai trairanga red white blue stripes bangkok national day december 5'],
  ['Ukraine','Ukraine','Blue sparks over golden ones, like the sky over a field of wheat: the flag of Ukraine. It waves against the dark, and its light comes down in blue and gold.','ukrainian blue yellow gold wheat sky kyiv independence day august 24'],
  ['Italy','Italy','Green, white and red sparks leave one blow and settle side by side as the flag of Italy. It waves on its golden staff and opens like a bouquet of fire.','italian italia tricolore green white red rome republic day june 2'],
  ['Czechia','Czechia','A blue wedge of sparks drives between white and red ones and draws the flag of Czechia. It waves in the wind, then a blow from inside throws all three colours apart.','czech republic cesko blue wedge triangle white red prague independence day october 28'],
  ['Hungary','Hungary','Red, white and green sparks lie down in three rows as the flag of Hungary. It waves with slow folds and comes down as a glittering curtain of its colours.','hungarian magyar red white green budapest saint stephen day august 20'],
  ['Russia','Russia','White, blue and red sparks line up row over row as the flag of Russia. It waves above a fountain of gold, bursts, and snows down in three colours.','russian white blue red tricolour moscow russia day june 12']
]
export const names=flags.map(f=>f[0])
const at=t=>+(t/SHOW.last).toFixed(4)
const contact=([t,power,type,span])=>({at:at(t),type,power,span,x:0,y:MIDDLE,point:[0,MIDDLE,0]})
export const catalog=()=>flags.map(([,title,name,words],i)=>({id:first+i,cat:'flags',kind:'countryflag',country:i+1,short:'Flag of '+title,name,inspiration:'Flags',element:'Light',scaleTag:'epic',
  keywords:'flag country nation national day sparks fireworks celebration sport '+words,colors:lightsOf(countries[i]),size:1,energy:1,mods:[],loop:false,duration:SHOW.last,
  contacts:[[SHOW.blow,.8,'impact',.2],[SHOW.rip,1,'impact',.2]].map(contact),
  phases:[[0,'Gather'],[SHOW.climb,'Rise'],[SHOW.blow,'Bloom'],[SHOW.rip,'Impact'],[SHOW.rip+1.1,'Dissolve']].map(([t,label])=>[at(t),label])}))
