"""Long video #1: What if you fell into every giant planet?  (16:9, ~9 min, v3)
Added in v3 (sources): Great Red Spot wider than Earth, watched since 1830, shrinking (NASA); Jupiter day 9h56m (NASA);
  shallow lightning + "mushballs" (Juno, Becker et al. / Guillot et al., Nature 2020); Juno radiation vault: ~1 cm titanium walls, ~200 kg (NASA/JPL);
  ring rain: Olympic pool every ~30 min, rings could be gone in < 100 Myr (O'Donoghue et al., Icarus 2018; NASA);
  Uranus found by Herschel 1781; H2S in Uranus clouds (Irwin et al., Nature Astronomy 2018); magnetic field ~59 deg tilt, offset, corkscrew tail (NASA);
  Voyager 2 saw a compressed magnetosphere present < 5% of the time (Jasinski et al., Nature Astronomy 2024; NASA/JPL);
  Neptune predicted by Le Verrier, found by Galle within ~1 deg, 23 Sep 1846; year 165 Earth years, first orbit since discovery July 2011 (NASA);
  true colour pale greenish blue similar to Uranus, Voyager images stretched (Irwin et al., MNRAS 2024, Oxford);
  Triton retrograde, likely captured Kuiper Belt object, orbit decaying, may be torn apart into a ring in billions of years (NASA).
  v3b: ~75-85 Jupiter masses needed for hydrogen fusion (Astronomy mag.; smallest known star EBLM J0555-57Ab ~85 MJ);
  comet Shoemaker-Levy 9, 21 fragments, 16-22 July 1994, fragment G scar outer ring ~12,000 km ~ Earth-sized (NASA/Hubble);
  Jupiter dilute "fuzzy" core from Juno gravity (Wahl et al. 2017), giant-impact idea (Liu et al., Nature 2019);
  Saturn's Great Storm began Dec 2010, encircled the planet by late Jan 2011 (NASA/JPL Cassini);
  Verona Rupes on Miranda ~20 km (estimate), fall ~12 min (NASA APOD; depth uncertain, 6-13 min);
  Neptune 30 AU, light time ~4.1 h; Triton plumes ~8 km high (Voyager 2, Soderblom et al., Science 1990).
Each segment = one shot.  say = narration (spoken + captions), shot = scene type for scenes3d/long1.js,
ttl / sub = on-screen title + subtitle, pill = orange pill title, card = chapter card.
Sources (fact-check):
  Jupiter: NASA Jupiter facts (1,300+ Earths; escape 59.5 km/s; g 2.53), Galileo probe 7 Dec 1995 (57.6 min of data), Juno dilute core.
  Saturn:  NASA Saturn facts (density 0.687; equatorial winds 500 m/s; rings to 282,000 km, ~10 m thick; dust- to house-sized chunks;
           hexagon ~30,000 km), Mankovich & Fuller 2021 (ring seismology, diffuse core ~60% radius), helium rain (Saturn interior review 2023),
           Cassini plunge 15 Sep 2017 at ~120,000+ km/h (NASA/JPL).
  Uranus:  NASA Uranus facts (tilt 97.77 deg; 21-year dark winter; methane colour; min −224 °C; icy fluid interior), escape 21.3 km/s, g 0.89,
           SLAC 2017 diamond rain experiment (polystyrene + lasers), Voyager 2 Jan 1986.
  Neptune: NASA Neptune facts (winds 2,000+ km/h; 30 AU -> ~1/900 sunlight), radiates ~2.6x the energy it receives, Voyager 2 Aug 1989,
           Great Dark Spot gone in Hubble images 1994.
"""
SEG = [
# ---------------- HOOK
dict(id="h1", shot="hook_fall", say="You're falling into Jupiter, and there's no ground to stop you.", ttl="THERE'S NO", big="GROUND"),
dict(id="h2", shot="cut_tease", say="No surface. No bottom. Just air, crushing you harder and harder.", ttl="NO SURFACE.", sub="NO BOTTOM."),
dict(id="h3", shot="lineup_names", say="Now do it four times. Jupiter, Saturn, Uranus, and Neptune."),
dict(id="h4", shot="wind_tease", say="Each planet kills you in a different way.", ttl="4 PLANETS", big="4 DIFFERENT DEATHS"),
dict(id="h5", shot="lineup", say="One of them is the worst. Stay to the end to see which.", ttl="ONE IS", big="THE WORST"),
dict(id="h6", shot="diamond_tease", say="And on two of them, it rains diamonds.", ttl="IT RAINS", big="DIAMONDS"),
dict(id="h7", shot="jump", say="Your suit can survive anything. For now. Let's jump.", ttl="SUIT INTEGRITY", big="100%"),
# ---------------- JUPITER
dict(id="j1", shot="jup_space", say="First, Jupiter.", card=("1", "JUPITER", "THE CRUSHER")),
dict(id="j2", shot="jup_earth", say="The biggest planet. More than thirteen hundred Earths could fit inside it.", ttl="1,300+ EARTHS", sub="COULD FIT INSIDE"),
dict(id="j2b", shot="jup_grs", say="Before you fall, look at that red storm. The Great Red Spot. It's wider than the entire Earth, and astronomers have watched it rage for nearly two hundred years.", ttl="THE GREAT RED SPOT", sub="WIDER THAN EARTH"),
dict(id="j2c", shot="jup_grs2", say="And it's shrinking. Nobody knows if it will ever disappear.", ttl="IT'S SHRINKING"),
dict(id="j2d", shot="jup_spin", say="Jupiter is also the fastest spinning planet. One day here lasts less than ten hours.", ttl="1 DAY = 9 h 56 min", sub="FASTEST-SPINNING PLANET"),
dict(id="j2e", shot="jup_star", say="It's made mostly of hydrogen and helium, like a star. But to start shining like one, it would need roughly eighty times more mass.", ttl="~80× MORE MASS", sub="TO SHINE LIKE A STAR"),
dict(id="j2f", shot="sl9", say="And you wouldn't be the first thing to fall in. In nineteen ninety-four, comet Shoemaker-Levy nine broke into more than twenty pieces, and slammed into Jupiter, one after another.", ttl="SHOEMAKER-LEVY 9", sub="JULY 1994 · 21 FRAGMENTS"),
dict(id="j2g", shot="sl9b", say="The impacts left dark scars in the clouds. Some as big as Earth. For weeks, people could see them from their backyards, with small telescopes.", ttl="SCARS AS BIG AS EARTH", sub="FRAGMENT G · HUBBLE"),
dict(id="j3", shot="jup_approach", say="Its gravity pulls you in so hard, you hit the top of the atmosphere at about sixty kilometres per second.", ttl="~60 km/s", sub="ENTRY SPEED · NO BRAKES"),
dict(id="j4", shot="la_ny", say="That's fast enough to cross from Los Angeles to New York in about a minute.", ttl="LA → NY IN", clock=66),
dict(id="j5", shot="jup_entry", say="The air in front of you is crushed so hard, it burns into glowing plasma.", ttl="PLASMA", sub="BRIGHTER THAN A SHOOTING STAR"),
dict(id="j6", shot="jup_dive1", say="You fall through clouds of ammonia ice,", ttl="AMMONIA ICE CLOUDS"),
dict(id="j7", shot="jup_dive2", say="then ammonium hydrosulfide,", ttl="AMMONIUM HYDROSULFIDE"),
dict(id="j8", shot="jup_dive3", say="then clouds of water.", ttl="WATER CLOUDS"),
dict(id="j8b", shot="jup_storm", say="Down here, the clouds flash with lightning. Juno even spotted lightning higher than expected, linked to slushy hailstones of ammonia and water, that scientists call mushballs.", ttl="MUSHBALLS", sub="AMMONIA + WATER HAIL · JUNO"),
dict(id="j9", shot="jup_dive4", say="Gravity here is two and a half times stronger than on Earth.", ttl="GRAVITY ×2.5", sub="YOU WEIGH 2.5× MORE"),
dict(id="j10", shot="jup_dive5", say="A thousand kilometres down, the pressure is worse than the bottom of our deepest ocean, and it's hotter than lava.", ttl="1,000 km DOWN", sub="WORSE THAN THE MARIANA TRENCH"),
dict(id="j11", shot="jup_liquid", say="Then the strangest thing happens. The gas around you slowly turns into a hot liquid.", ttl="GAS → LIQUID"),
dict(id="j12", shot="jup_liquid2", say="There's no line. No surface. No splash.", ttl="NO SURFACE", sub="NO SPLASH"),
dict(id="j13", shot="jup_cut", say="Keep falling, and the pressure squeezes hydrogen so hard, it becomes a metal.", ttl="METALLIC HYDROGEN"),
dict(id="j14", shot="jup_cut2", say="A liquid metal ocean, tens of thousands of kilometres deep, that powers Jupiter's giant magnetic field.", ttl="A LIQUID METAL OCEAN", sub="IT POWERS JUPITER'S MAGNETIC FIELD"),
dict(id="j15", shot="jup_cut3", say="Here's the crazy part. You would never hit the ground, because Jupiter doesn't have one.", pill="THE CRAZY PART", ttl2="NO GROUND"),
dict(id="j15b", shot="jup_core", say="Even at the very centre, Juno found no neat ball of rock. Jupiter's core seems fuzzy, blended with hydrogen. Maybe stirred up by a giant collision long ago.", ttl="A FUZZY CORE", sub="JUNO GRAVITY DATA"),
dict(id="j16", shot="galileo", say="And NASA actually did this. In nineteen ninety-five, the Galileo probe fell into Jupiter.", ttl="NASA DID THIS", sub="GALILEO PROBE · DEC 7, 1995"),
dict(id="j17", shot="galileo2", say="It sent back data for fifty-eight minutes, before the heat and pressure destroyed it.", ttl="DATA SENT FOR", clock2=58),
dict(id="j18", shot="juno", say="When NASA sent Juno to orbit Jupiter in twenty sixteen, the radiation was so intense, its computer had to ride inside a titanium vault.", ttl="JUNO", sub="ARRIVED JULY 2016"),
dict(id="j19", shot="juno2", say="Walls a centimetre thick. The whole box weighs about two hundred kilograms. You don't have one.", ttl="A TITANIUM VAULT", sub="~200 kg OF ARMOUR"),
# ---------------- SATURN
dict(id="s1", shot="sat_space", say="Next, Saturn.", card=("2", "SATURN", "THE SHREDDER")),
dict(id="s2", shot="sat_float", say="It's so light, that if you found a bathtub big enough, Saturn would float.", ttl="LIGHTER THAN WATER", sub="0.69 g/cm³  vs  WATER 1.00"),
dict(id="s3", shot="sat_rings_app", say="To reach it, you'd have to cross its rings.", ttl="FIRST: THE RINGS"),
dict(id="s4", shot="sat_rings_edge", say="They stretch two hundred eighty thousand kilometres from the planet. But in most places, they're only about ten metres thick.", ttl="282,000 km WIDE", sub="BUT ONLY ~10 m THICK"),
dict(id="s5", shot="sat_rings_in", say="Billions of chunks of ice. Some as small as dust. Some as big as a house.", ttl="BILLIONS OF ICE CHUNKS", sub="DUST-SIZED TO HOUSE-SIZED"),
dict(id="s5b", shot="sat_ringrain", say="And those rings are slowly dying. Ice from the rings rains down into Saturn. Enough to fill an Olympic swimming pool every half an hour.", ttl="RING RAIN", sub="AN OLYMPIC POOL EVERY 30 MIN"),
dict(id="s5c", shot="sat_ringrain2", say="Scientists estimate that in less than a hundred million years, the rings could be gone.", ttl="< 100 MILLION YEARS", sub="UNTIL THE RINGS COULD BE GONE"),
dict(id="s6", shot="sat_entry", say="You'd hit the atmosphere at about thirty-five kilometres per second.", ttl="~35 km/s"),
dict(id="s7", shot="sat_wind1", say="And here, the wind is the problem.", ttl="THE WIND"),
dict(id="s8", shot="sat_wind2", say="At the equator, it blows at eighteen hundred kilometres per hour.", ttl="1,800 km/h", sub="EQUATORIAL WINDS", bars=["earth", "saturn"]),
dict(id="s9", shot="sat_wind3", say="That's more than four times faster than the strongest hurricanes on Earth.", ttl="4× THE WORST HURRICANE", bars=["earth", "saturn"]),
dict(id="s10", shot="sat_pole", say="Now look at the north pole.", ttl="SATURN'S NORTH POLE"),
dict(id="s11", shot="sat_hex", say="A storm shaped like a perfect hexagon, wider than two Earths. It's been there since at least the Voyager flybys, more than forty years ago.", ttl="THE HEXAGON", sub="~30,000 km ACROSS"),
dict(id="s12", shot="sat_hex2", say="Scientists still don't fully know why it has six sides.", ttl="STILL A MYSTERY"),
dict(id="s12b", shot="sat_storm", say="And sometimes, Saturn erupts. In late twenty ten, a storm broke out here that grew so big, it wrapped all the way around the planet.", ttl="A STORM AROUND THE PLANET", sub="2010–2011 · CASSINI"),
dict(id="s13", shot="sat_deep", say="Fall deeper, and it starts to rain. But not water.", ttl="IT STARTS TO RAIN…"),
dict(id="s14", shot="sat_cut", say="Scientists think droplets of helium fall through Saturn's liquid metal interior, like rain through a sky.", ttl="HELIUM RAIN", sub="SCIENTISTS THINK"),
dict(id="s15", shot="sat_cut2", say="And at the centre, there's no solid core waiting for you.", ttl="NO SOLID CORE"),
dict(id="s16", shot="sat_cut3", say="And just like Jupiter, its core is fuzzy. Waves inside Saturn make its rings ripple, and those ripples reveal a core mixed with gas, reaching about halfway to the surface.", ttl="A FUZZY CORE", sub="READ FROM RIPPLES IN THE RINGS"),
dict(id="s17", shot="cassini", say="NASA did this too. In twenty seventeen, the Cassini spacecraft dived into Saturn,", ttl="CASSINI", sub="SEPT 15, 2017"),
dict(id="s18", shot="cassini2", say="at over one hundred twenty thousand kilometres per hour, sending data until the very end.", ttl="120,000+ km/h", sub="DATA TO THE LAST SECOND"),
# ---------------- URANUS
dict(id="u1", shot="ura_space", say="Two down, two to go. Now, Uranus. The strangest planet of all.", card=("3", "URANUS", "THE FREEZER")),
dict(id="u1b", shot="ura_space2", say="It was the first planet ever found with a telescope. William Herschel spotted it in seventeen eighty-one.", ttl="FOUND IN 1781", sub="FIRST PLANET FOUND BY TELESCOPE"),
dict(id="u2", shot="ura_tilt", say="It's tipped on its side. Tilted ninety-eight degrees, so it rolls around the Sun like a ball.", ttl="TILTED 98°"),
dict(id="u3", shot="ura_tilt2", say="Half the planet gets a dark winter that lasts twenty-one years.", ttl="A 21-YEAR WINTER"),
dict(id="u4", shot="ura_entry", say="You'd hit Uranus at about twenty-one kilometres per second.", ttl="~21 km/s"),
dict(id="u5", shot="ura_dive1", say="That's slower, and gravity here is actually a little weaker than on Earth.", ttl="GRAVITY ×0.9"),
dict(id="u6", shot="ura_dive2", say="But it's freezing. High in its atmosphere, it drops to minus two hundred twenty-four degrees Celsius.", ttl="−224 °C"),
dict(id="u7", shot="ura_dive3", say="The coldest air of any planet.", ttl="COLDEST AIR", sub="OF ANY PLANET"),
dict(id="u7b", shot="ura_smell", say="And the clouds here contain hydrogen sulfide. The gas that makes rotten eggs stink. If you could smell anything through your helmet, Uranus would stink.", ttl="HYDROGEN SULFIDE", sub="IT SMELLS LIKE ROTTEN EGGS"),
dict(id="u8", shot="ura_space2", say="That blue-green colour comes from methane gas, which soaks up the red part of sunlight.", ttl="METHANE", sub="ABSORBS RED LIGHT"),
dict(id="u9", shot="ura_cut", say="Fall a few thousand kilometres, and the gas thickens into a hot, dense ocean of water, ammonia, and methane.", ttl="A HOT, DENSE OCEAN", sub="WATER · AMMONIA · METHANE"),
dict(id="u10", shot="ura_cut2", say="Scientists call it an ice giant. Even though down there, it's thousands of degrees.", ttl="“ICE” GIANT", sub="THOUSANDS OF DEGREES"),
dict(id="u11", shot="diamond", say="And the pressure is so extreme, it may tear methane apart, and squeeze the carbon into diamonds.", ttl="DIAMOND RAIN"),
dict(id="u12", shot="lab", say="In twenty seventeen, scientists made this diamond rain in a lab, by blasting plastic with powerful lasers.", ttl="MADE IN A LAB", sub="SLAC NATIONAL ACCELERATOR LAB · 2017"),
dict(id="u13", shot="voy_uranus", say="Only one spacecraft has ever visited Uranus. Voyager two, in nineteen eighty-six.", ttl="VOYAGER 2", sub="JANUARY 1986"),
dict(id="u14", shot="ura_mag", say="It found a magnetic field that's a mess. Tilted fifty-nine degrees, and shifted off centre, so it twists like a corkscrew as Uranus spins.", ttl="MAGNETIC FIELD: 59° TILT", sub="AND OFF-CENTRE"),
dict(id="u15", shot="voy_uranus2", say="And in twenty twenty-four, scientists realised Voyager got unlucky. Days before it arrived, a blast of solar wind squashed Uranus's magnetic bubble. Something that happens less than five percent of the time.", ttl="BAD TIMING", sub="SOLAR WIND SQUASHED IT · <5% OF THE TIME"),
dict(id="u16", shot="ura_space", say="So some of what we thought we knew about Uranus may be wrong.", ttl="WE MAY HAVE IT WRONG"),
dict(id="u17", shot="miranda", say="Before you leave, one more drop. Uranus's moon Miranda has a cliff about twenty kilometres tall. In its weak gravity, a fall from the top could take around twelve minutes.", ttl="FALL TIME:", clock3=12, sub="VERONA RUPES · MIRANDA · ~20 km"),
# ---------------- NEPTUNE
dict(id="n1", shot="nep_space", say="Last, Neptune. The farthest planet from the Sun.", card=("4", "NEPTUNE", "THE STORM")),
dict(id="n1b", shot="nep_math", say="It's the only planet found by math. In eighteen forty-six, a French astronomer predicted where it should be. And astronomers found it within a degree of that spot.", ttl="FOUND BY MATH", sub="LE VERRIER & GALLE · 1846"),
dict(id="n1c", shot="nep_orbit", say="One year on Neptune lasts a hundred sixty-five Earth years. It only finished its first lap since being discovered, in twenty eleven.", ttl="1 YEAR = 165 YEARS"),
dict(id="n2", shot="nep_sun", say="It's thirty times farther from the Sun than Earth. Sunlight takes over four hours to get there, and it's about nine hundred times dimmer.", ttl="900× DIMMER", sub="SUNLIGHT AT NEPTUNE"),
dict(id="n2b", shot="nep_color", say="And forget the deep blue in old photos. In twenty twenty-four, scientists showed Neptune's real colour is a pale greenish blue, close to Uranus. The famous images were enhanced.", ttl="ITS REAL COLOUR", sub="PALE GREENISH BLUE · OXFORD 2024"),
dict(id="n3", shot="nep_entry", say="You'd hit it at about twenty-three kilometres per second.", ttl="~23 km/s"),
dict(id="n4", shot="nep_wind1", say="And then the wind hits you.", ttl="THE WIND"),
dict(id="n5", shot="nep_wind2", say="Neptune has the fastest winds in the solar system. Over two thousand kilometres per hour.", ttl="2,000+ km/h", sub="FASTEST WINDS IN THE SOLAR SYSTEM", bars=["earth", "saturn", "neptune"]),
dict(id="n6", shot="nep_wind3", say="Faster than the speed of sound on Earth.", ttl="SUPERSONIC", bars=["earth", "sound", "saturn", "neptune"]),
dict(id="n7", shot="nep_wind4", say="Clouds of frozen methane race across the sky.", ttl="FROZEN METHANE CLOUDS"),
dict(id="n8", shot="nep_heat", say="And here's something strange. Neptune gets almost no heat from the Sun. But it gives off more than two and a half times the energy it receives.", ttl="2.6× MORE ENERGY OUT", sub="THAN IT GETS FROM THE SUN"),
dict(id="n9", shot="nep_cut", say="Something deep inside is still hot. And scientists aren't sure why.", ttl="A HIDDEN HEAT SOURCE"),
dict(id="n10", shot="diamond2", say="Below the clouds, just like Uranus, a hot ocean of water, ammonia, and methane. With diamonds raining through it.", ttl="DIAMOND RAIN"),
dict(id="n11", shot="nep_cut2", say="Some scientists even think the diamonds could pile up into a layer, around the rocky core.", ttl="A LAYER OF DIAMOND?", sub="SOME SCIENTISTS THINK"),
dict(id="n12", shot="nep_spot", say="In nineteen eighty-nine, Voyager two flew past Neptune, and saw a storm as wide as Earth. The Great Dark Spot.", ttl="THE GREAT DARK SPOT", sub="VOYAGER 2 · AUGUST 1989"),
dict(id="n13", shot="nep_spot2", say="A few years later, when Hubble looked again, it was gone.", ttl="GONE BY 1994", sub="HUBBLE COULDN'T FIND IT"),
dict(id="n14", shot="triton", say="And Neptune has a moon that goes the wrong way. Triton orbits backwards, against Neptune's spin. Voyager two even saw geysers there, blasting dark plumes about eight kilometres high.", ttl="TRITON", sub="ORBITS BACKWARDS"),
dict(id="n15", shot="triton2", say="It was probably a world captured from the outer solar system. And it's slowly spiraling inward. In billions of years, Neptune may tear it apart, and get rings of its own.", ttl="TORN APART?", sub="IN BILLIONS OF YEARS"),
# ---------------- OUTRO
dict(id="o1", shot="lineup2", say="So, which one is the worst?", ttl="WHICH ONE IS", big="THE WORST?"),
dict(id="o2", shot="lineup_deaths", say="Jupiter crushes you. Saturn's winds tear you apart. Uranus freezes you. And Neptune blasts you, then buries you in diamonds."),
dict(id="o2b", shot="verdict", say="But my pick for the worst is Jupiter. Its gravity drags you in the fastest. Its radiation hits you before you even arrive. And it crushes you harder and deeper than any of the others.", ttl="THE WORST:", big="JUPITER"),
dict(id="o3", shot="lineup3", say="And none of them will ever let you touch the ground.", ttl="NO GROUND", sub="ANYWHERE"),
dict(id="o4", shot="rocky", say="But the rocky planets are even worse.", ttl="BUT THE ROCKY PLANETS…"),
dict(id="o5", shot="rocky2", say="In part two, we fall into Mercury, Venus, Mars, and the Sun. Subscribe, so you don't miss it.", pill="PART 2", ttl2="MERCURY · VENUS · MARS · THE SUN"),
dict(id="o6", shot="lineup4", say="Comment which planet you think you'd survive the longest.", ttl="WHICH WOULD YOU", big="SURVIVE LONGEST?"),
]
