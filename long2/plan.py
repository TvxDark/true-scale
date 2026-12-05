"""Long video #2: What if Earth had rings?  (16:9, ~8.5 min)
Each segment = one shot.  say = narration (spoken + captions), shot = scene type in scenes3d/long2_rings.js,
ttl / big / sub = on-screen title, pill + ttl2 = "crazy part" style, card = chapter card (num, name, tag).
Sources (fact-check):
  Ordovician ring: Tomkins, Martin & Cawood (2024), Earth and Planetary Science Letters 646, "Evidence suggesting that Earth had a ring in the
    Ordovician" (Monash University): 21 craters of the ~40 Myr Ordovician impact spike (~466 Ma) all within ~30 deg of the palaeo-equator,
    while ~70% of suitable crust lay outside that band; odds framed as a three-sided coin landing the same way 21 times; proposed asteroid
    break-up inside the Roche limit -> debris ring -> deorbiting debris; speculated ring shading -> Hirnantian icehouse (~445 Ma).
    Doubts on crater dating (Catlos, in Eos). Fossil L-chondrite meteorites in Ordovician limestone (Sweden).
  What rings would look like: Space.com / Live Science "What if Earth had rings?" (Choi, 2020): edge-on thin line at Quito, arch at temperate
    latitudes, hump near the Arctic Circle; never rise or set; rock not ice (ice would sublimate); inner edge above ~1,000 km; ISS (~400 km) below,
    geostationary (35,786 km) above; ring shadow on the winter hemisphere, ringshine, climate effect hard to pin down; Moon-sized body torn apart
    long-lasting rings unlikely while Earth keeps its large Moon (Scharf, in the same article);
    within ~11,850 km of the surface (Roche limit, ~18,000 km from the centre).
  Moon: 384,400 km mean distance, receding ~3.8 cm/yr (lunar laser ranging, NASA). Albedo ~0.12, "like worn asphalt" (NASA).
  Roche limit: Edouard Roche, 1848.
  O3b / O3b mPOWER internet satellites: equatorial MEO at ~8,000 km (SES; Wikipedia).
  Moon formation: giant impact with Mars-sized Theia (leading theory); Kegerreis et al. 2022, ApJL 937 L40 (NASA Ames): Moon may have formed in hours.
  Phobos: ~1.8-2 cm/yr closer (~2 m per century), break-up in ~30-50 Myr into a ring (Bills et al. 2005; Efroimsky & Lainey 2007; Black & Mittal 2015).
  Quaoar ring at ~7.4 Quaoar radii, far outside its Roche limit (Morgado et al., Nature, Feb 2023).
  Saturn's rings: almost pure water ice; mass ~1.5e19 kg (Iess et al. 2019, Cassini) vs Moon 7.35e22 kg -> ~4,800x;
    ring shadows on Saturn imaged by Cassini 2004-2017; Jupiter rings found by Voyager 1 (1979); Uranus rings found 1977 by stellar occultation (Elliot et al.), 5 dips before the planet; could be gone in < 100 Myr (O'Donoghue et al. 2018; NASA).
Orbital periods: 84.5 min x r^1.5 -> 1.2 R_E ~111 min, 2.35 R_E ~5.0 h.
Geometry check (rings 1.20-2.35 Earth radii, i.e. ~1,300-8,600 km up): visible up to ~65 deg latitude; winter-solstice noon shadow ~5-44 deg.
"""
SEG = [
# ---------------- HOOK
dict(id="h1", shot="ny_hook", say="Every night of your life, you've looked up at an empty sky.", ttl="EVERY NIGHT", sub="THE SAME EMPTY SKY", ex=0.7, cfg=0.4, pause=0.5),
dict(id="h1b", shot="ny_reveal", say="But what if, one night, it looked like this?", ttl="IF EARTH", big="HAD RINGS", ex=0.75, cfg=0.4),
dict(id="h2", shot="ny_hook2", say="A glowing arch, from one side of the sky to the other. It never rises. It never sets.", ttl="IT NEVER SETS", ex=0.65, cfg=0.45),
dict(id="h3", shot="hero_spin", say="And here's the part that gives me chills. This might not be fantasy.", ttl="NOT FANTASY?", ex=0.75, cfg=0.4),
dict(id="h4", shot="ancient_tease", say="Scientists have found clues that Earth really had a ring, four hundred sixty-six million years ago.", ttl="466 MILLION YEARS AGO", sub="EARTH MAY HAVE HAD A RING", ex=0.65, cfg=0.45),
dict(id="h5", shot="shadow_tease", say="A ring that may have darkened our planet, and helped plunge it into an ice age.", ttl="A RING SHADOW", big="AN ICE AGE?", ex=0.7, cfg=0.4),
dict(id="h6", shot="hero_push", say="So let's give Earth its rings back. Where would you see them? What would they do to us? And did it really happen?", ttl="LET'S GIVE", big="EARTH RINGS", ex=0.65, cfg=0.45),
# ---------------- 1 MAKING RINGS
dict(id="m1", shot="moon_far", say="First, how do you even get rings?", card=("1", "MAKING RINGS", "HOW A MOON DIES")),
dict(id="m2", shot="moon_far2", say="Take our Moon. It's about three hundred eighty-four thousand kilometres away. Now, drag it closer.", ttl="384,400 km", sub="THE MOON TODAY"),
dict(id="m3", shot="roche_tide", say="Earth's gravity pulls harder on the Moon's near side than on its far side. The closer it gets, the bigger that difference.", ttl="TIDAL STRETCH", sub="NEAR SIDE PULLED HARDER"),
dict(id="m4", shot="roche_line", say="Cross a line called the Roche limit, and the stretch wins. For a moon like ours, that line is roughly eighteen thousand kilometres from Earth's centre.", ttl="THE ROCHE LIMIT", sub="≈ 18,000 km FROM EARTH'S CENTRE"),
dict(id="m5", shot="roche_break", say="The Moon gets pulled apart, piece by piece.", ttl="TORN APART"),
dict(id="m6", shot="roche_spread", say="The pieces keep orbiting. They spread all the way around the planet, and flatten into a thin disc. A ring.", ttl="A RING IS BORN"),
dict(id="m6b", shot="roche_mass", say="And it would be a monster. Our Moon has nearly five thousand times more mass than all of Saturn's rings put together.", ttl="~5,000×", sub="THE MOON vs ALL OF SATURN'S RINGS"),
dict(id="m7", shot="roche_name", say="The line is named after Edouard Roche, a French astronomer who worked it out in eighteen forty-eight.", ttl="ÉDOUARD ROCHE", sub="1848"),
dict(id="m8", shot="moon_safe", say="Don't worry about our Moon, though. It's drifting away from us, about three point eight centimetres every year.", ttl="+3.8 cm EVERY YEAR", sub="THE MOON IS MOVING AWAY"),
dict(id="m9", shot="sat_compare", say="So let's cheat. Take Saturn's rings, shrink them to fit Earth, and switch them on.", ttl="SATURN'S RINGS", sub="SHRUNK TO FIT EARTH"),
dict(id="m10", shot="rings_on", say="There. In this video, the rings start about thirteen hundred kilometres up, above the thin top of the atmosphere, and reach out more than eight thousand kilometres.", ttl="1,300 → 8,600 km", sub="ABOVE THE GROUND"),
dict(id="m10b", shot="ring_speed", say="And these rocks would race. The inner edge would circle the Earth in under two hours. The outer edge, in about five. While the planet below takes a whole day to turn.", ttl="1 LAP < 2 HOURS", sub="THE INNER EDGE"),
dict(id="m10c", shot="ring_speed", say="So if you watched for a while, the clumps in the rings would slowly creep across the sky, because the rings orbit faster than Earth turns.", ttl="THE RINGS MOVE", sub="FASTER THAN EARTH TURNS"),
dict(id="m11", shot="ice_rock", say="But real rings here wouldn't look like Saturn's. Saturn's rings are almost pure water ice. This close to the Sun, ice would slowly turn to vapour, and vanish.", ttl="NO ICE", sub="TOO CLOSE TO THE SUN"),
dict(id="m12", shot="rock_ring", say="Earth's rings would be rock and dust. Darker, and greyer.", ttl="ROCK AND DUST"),
dict(id="m13", shot="moon_bright", say="But don't let that fool you. The Moon is about as dark as old asphalt, and it still lights up the night.", ttl="AS DARK AS ASPHALT", sub="AND STILL BRIGHT"),
dict(id="m14", shot="rock_glow", say="A ring of rock, lit by the Sun, would glow right across the sky.", ttl="IT WOULD STILL GLOW"),
# ---------------- 2 THE VIEW
dict(id="v1", shot="view_card", say="So what would you actually see? It depends on where you live.", card=("2", "THE VIEW", "IT DEPENDS WHERE YOU LIVE")),
dict(id="v2", shot="g_quito", say="Stand on the equator, in Quito, Ecuador, and you're looking at the rings edge-on. Just a thin, bright line, slicing across the sky, from east to west.", ttl="QUITO · 0°", sub="A THIN LINE"),
dict(id="v3", shot="g_quito2", say="And it passes right over your head.", ttl="STRAIGHT OVERHEAD"),
dict(id="v4", shot="g_ny", say="Move north, to New York, and the line opens up into a giant arch, across the southern sky.", ttl="NEW YORK · 41° N", sub="A GIANT ARCH"),
dict(id="v5", shot="g_ny2", say="And it never moves. Night after night, it hangs in exactly the same place.", ttl="IT NEVER MOVES"),
dict(id="v5b", shot="g_london", say="Every city would get its own version. From Miami, the arch would tower high in the sky. From London, it would hang much lower.", ttl="MIAMI vs LONDON", sub="HIGH ARCH · LOW ARCH"),
dict(id="v6", shot="g_sydney", say="In the southern half of the world, in Sydney, it's the same arch. But across the northern sky.", ttl="SYDNEY · 34° S", sub="THE ARCH IS IN THE NORTH"),
dict(id="v7", shot="g_arctic", say="Go far north, near the Arctic Circle, and the rings sink to a low hump on the horizon.", ttl="NEAR THE ARCTIC CIRCLE", sub="A HUMP ON THE HORIZON"),
dict(id="v8", shot="g_arctic2", say="Go any farther, and they disappear. Hidden behind the curve of the Earth.", ttl="GONE", sub="BEHIND EARTH'S CURVE"),
dict(id="v9", shot="compass", say="Here's the crazy part. The rings would work like a compass in the sky. The top of the arch always points toward the equator. And the higher it climbs, the closer to the equator you are.", pill="THE CRAZY PART", ttl2="A COMPASS IN THE SKY"),
dict(id="v10", shot="compass2", say="Sailors could find their latitude, just by looking up.", ttl="LATITUDE", sub="FROM ONE LOOK AT THE SKY"),
dict(id="v11", shot="g_day", say="In the daytime, you'd still see them. A pale band across the blue sky, like the Moon in the afternoon.", ttl="VISIBLE IN DAYLIGHT"),
dict(id="v11b", shot="g_dusk", say="And at sunset, something beautiful happens. The streets go dark, but the rings, thousands of kilometres up, are still in sunlight. They'd keep shining, long after the Sun is gone.", ttl="AFTER SUNSET", sub="THE RINGS STILL CATCH THE SUN", ex=0.65, cfg=0.45),
dict(id="v12", shot="g_night", say="But at night, they'd take over.", ttl="AT NIGHT…"),
dict(id="v13", shot="g_night_shadow", say="Look closely, and you'd see a dark gap in the arch, sliding along it through the night. That's Earth's own shadow, falling on the rings.", ttl="EARTH'S SHADOW", sub="ON THE RINGS"),
dict(id="v14", shot="ringshine", say="The rest of the rings would bounce sunlight down onto the night side. Nights could be brighter, and the faintest stars, harder to see.", ttl="RINGSHINE", sub="BRIGHTER NIGHTS"),
# ---------------- 3 THE SHADOW
dict(id="w1", shot="shadow_card", say="Now the part nobody thinks about. The rings would cast a shadow on Earth.", card=("3", "THE SHADOW", "A DARKER WINTER")),
dict(id="w2", shot="shadow_equinox", say="Earth's axis is tilted. Twice a year, in March and September, the Sun lines up with the rings, and their shadow shrinks to a thin line along the equator.", ttl="EQUINOX", sub="THE SHADOW IS A THIN LINE"),
dict(id="w3", shot="shadow_slide", say="But as winter comes, the shadow slides into the winter half of the planet.", ttl="WINTER", sub="THE SHADOW MOVES NORTH"),
dict(id="w4", shot="shadow_cities", say="With rings this big, by midwinter, it could darken a huge band of the north. Mexico City. Cairo. New Delhi. Shanghai.", ttl="IN THE SHADOW", sub="NOON · DECEMBER"),
dict(id="w5", shot="shadow_ground", say="For people living there, the Sun would slip behind the rings every day. Short winter days would get even darker.", ttl="THE SUN GOES", big="BEHIND THE RINGS"),
dict(id="w6", shot="shadow_flip", say="Six months later, the shadow flips to the southern half.", ttl="6 MONTHS LATER", sub="THE SOUTH GETS IT"),
dict(id="w6b", shot="saturn_shadow", say="And this isn't just theory. Saturn's rings throw giant shadows across the planet. NASA's Cassini spacecraft photographed them for thirteen years.", ttl="IT HAPPENS ON SATURN", sub="CASSINI · 2004–2017"),
dict(id="w7", shot="shadow_climate", say="Less sunlight could mean colder winters. But the rings would also reflect light onto the night side. So scientists say the overall effect on climate is hard to pin down.", ttl="COLDER WINTERS?", sub="HARD TO PIN DOWN"),
# ---------------- 4 LIVING WITH RINGS
dict(id="l1", shot="space_card", say="And then, there's space travel.", card=("4", "LIVING WITH RINGS", "SPACE GETS CROWDED")),
dict(id="l2", shot="orbit_iss", say="The International Space Station orbits about four hundred kilometres up. Below the rings. Safe.", ttl="ISS · 400 km", sub="BELOW THE RINGS"),
dict(id="l3", shot="orbit_geo", say="TV and weather satellites in geostationary orbit sit nearly thirty-six thousand kilometres up. Far above them.", ttl="GEOSTATIONARY · 35,786 km", sub="FAR ABOVE THE RINGS"),
dict(id="l4", shot="orbit_mid", say="But some internet satellites today orbit about eight thousand kilometres up, right above the equator. With these rings, that orbit would run straight through them.", ttl="~8,000 km · OVER THE EQUATOR", sub="STRAIGHT THROUGH THE RINGS"),
dict(id="l5", shot="orbit_rocket", say="And every rocket heading for the Moon or Mars would need a path that crosses the ring plane outside the rings.", ttl="MIND THE RINGS"),
dict(id="l5b", shot="astro_sky", say="And astronomers would hate them. A bright band would wash out part of the sky, every night, for every telescope on the ground.", ttl="BAD NEWS", sub="FOR ASTRONOMERS"),
dict(id="l6", shot="debris_fall", say="Rings don't last forever, either. Bits slowly drift down into the atmosphere, and fall. Most burn up as shooting stars. Some don't.", ttl="FALLING DEBRIS"),
dict(id="l7", shot="debris_hit", say="Over millions of years, chunks would keep hitting the ground. Mostly near the equator, right under the rings.", ttl="IMPACTS", sub="NEAR THE EQUATOR"),
dict(id="l8", shot="debris_clue", say="Remember that. It's the clue.", ttl="REMEMBER THIS"),
dict(id="l9", shot="ancient_tease", say="Because that's exactly the pattern scientists found, frozen in rocks four hundred sixty-six million years old.", ttl="THE SAME PATTERN", sub="IN 466-MILLION-YEAR-OLD ROCKS", ex=0.65, cfg=0.45),
# ---------------- 5 DID IT HAPPEN?
dict(id="d1", shot="ord_card", say="So, did Earth really have rings?", card=("5", "DID IT HAPPEN?", "THE CLUE IN THE CRATERS")),
dict(id="d2", shot="ord_time", say="Go back four hundred sixty-six million years. The Ordovician period. Life lived mostly in the oceans. There were no trees yet.", ttl="466 MILLION YEARS AGO", sub="THE ORDOVICIAN PERIOD"),
dict(id="d3", shot="ord_impacts", say="Around that time, Earth got hit by a burst of space rocks. Geologists even find fossil meteorites, buried in limestone from that era.", ttl="A BURST OF IMPACTS", sub="FOSSIL METEORITES IN LIMESTONE"),
dict(id="d4", shot="ord_craters", say="In twenty twenty-four, a team at Monash University in Australia took twenty-one craters from that burst, and worked out where each one was back then, when the continents sat in different places.", ttl="21 CRATERS", sub="MONASH UNIVERSITY · 2024"),
dict(id="d5", shot="ord_band", say="Every single one formed within about thirty degrees of the equator.", ttl="ALL NEAR THE EQUATOR"),
dict(id="d6", shot="ord_odds", say="Even though most of the land that could have kept craters lay outside that band. The team compares it to a three-sided coin, landing the same way twenty-one times in a row.", ttl="21 IN A ROW", sub="LIKE A 3-SIDED COIN"),
dict(id="d7", shot="ord_ring", say="Their explanation? A big asteroid passed too close to Earth, crossed the Roche limit, and broke apart. Its pieces spread into a ring around the equator.", ttl="AN ASTEROID", big="TORN APART"),
dict(id="d8", shot="ord_rain", say="And for millions of years, that ring rained down onto the planet, right below it.", ttl="THE RING FELL"),
dict(id="d9", shot="ord_ice", say="Here's the wild part. About twenty million years later, Earth plunged into one of the coldest periods of the last five hundred million years. The team suggests the ring's shadow may have helped cool the planet.", ttl="AN ICE AGE", sub="~445 MILLION YEARS AGO"),
dict(id="d10", shot="ord_doubt", say="Not everyone's convinced. Old craters are hard to date, and some might be from a different time. It's a hypothesis, not a proven fact. But it's a strong clue.", ttl="A HYPOTHESIS", sub="NOT PROVEN YET"),
dict(id="d10b", shot="moon_ring", say="So why don't we have rings today? One idea is our big Moon. Its gravity tugs on everything orbiting Earth, and it could stir up rings until they fall apart.", ttl="WHY NO RINGS TODAY?", sub="ONE IDEA: OUR MOON"),
dict(id="d11", shot="theia", say="And Earth may have had a ring even earlier. The leading theory says that four and a half billion years ago, a planet about the size of Mars smashed into the young Earth.", ttl="4.5 BILLION YEARS AGO", sub="A MARS-SIZED PLANET HITS EARTH"),
dict(id="d12", shot="theia_disk", say="The blast threw molten rock into orbit around us. And that debris came together into the Moon. One NASA simulation even suggests it could have happened in just a few hours.", ttl="THE MOON", sub="BUILT FROM THE DEBRIS"),
dict(id="d13", shot="phobos", say="And rings may come back. Just not here. Mars's moon Phobos is spiralling inward, about two metres closer every century.", ttl="PHOBOS", sub="~2 m CLOSER EVERY CENTURY"),
dict(id="d14", shot="phobos_ring", say="In thirty to fifty million years, Mars may tear it apart, and get a ring of its own.", ttl="MARS GETS A RING", sub="IN 30–50 MILLION YEARS"),
dict(id="d15a", shot="jup_rings", say="Rings aren't rare at all. All four giant planets have them. Jupiter's are faint and dusty, found by Voyager one, in nineteen seventy-nine.", ttl="ALL 4 GIANTS", sub="HAVE RINGS"),
dict(id="d15b", shot="uranus_rings", say="Uranus's rings were found in nineteen seventy-seven, when a star blinked off and on, five times, just before the planet passed in front of it.", ttl="A STAR BLINKED", sub="URANUS · 1977"),
dict(id="d15", shot="quaoar", say="Even tiny worlds can have rings. In twenty twenty-three, astronomers found a ring around the dwarf planet Quaoar. So far out that it should have clumped into a moon. Nobody's sure why it didn't.", ttl="QUAOAR'S RING", sub="FAR OUTSIDE THE ROCHE LIMIT"),
# ---------------- OUTRO
dict(id="o1", shot="out_saturn", say="So rings aren't forever. They come and go. Saturn's could be gone in less than a hundred million years.", ttl="RINGS COME AND GO"),
dict(id="o2", shot="out_hero", say="Earth may have had one. Mars will probably get one.", ttl="EARTH: MAYBE ONCE", sub="MARS: PROBABLY NEXT"),
dict(id="o2b", shot="ancient_tease", say="Think about that. Long before the dinosaurs, the creatures in Earth's shallow seas may have lived under a glowing arch, just like this one.", ttl="LONG BEFORE", sub="THE DINOSAURS", ex=0.7, cfg=0.4),
dict(id="o3", shot="out_ny", say="So tonight, when you look up at that empty sky, remember. It may not always have been empty.", ttl="LOOK UP TONIGHT", ex=0.7, cfg=0.4),
dict(id="o4", shot="out_q", say="Where would you want to live, to see them best? Tell me in the comments.", ttl="WHERE WOULD YOU", big="WANT TO LIVE?"),
dict(id="o5", shot="out_next", say="And next, we're falling into Mercury, Venus, Mars, and the Sun. Subscribe, so you don't miss it.", pill="NEXT", ttl2="FALLING INTO THE SUN"),
]
