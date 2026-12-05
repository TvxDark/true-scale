"""Long video #3 (Part 2): What if you fell into Mercury, Venus, Mars and the Sun?  (16:9, ~8.5 min)
Each segment = one shot. say = narration, shot = scene type in scenes3d/long3_rocky.js, ttl / big / sub = titles, card = chapter card.
Sources (fact-check):
  Mercury: NASA Mercury facts: day side ~430 C, night ~-180 C; solar day ~176 Earth days; Sun up to ~3x wider and ~7-11x brighter than from Earth;
    escape velocity 4.25 km/s (~15,300 km/h); no real atmosphere (exosphere). Equatorial circumference 15,329 km / 4,222 h -> terminator ~3.6 km/h
    at the equator (walking pace). At perihelion the Sun can appear to stop and go backwards from some longitudes (NASA).
    Water ice in permanently shadowed polar craters (MESSENGER, 2012). Caloris basin ~1,550 km. Contracting: radius down ~7 km (MESSENGER).
    BepiColombo: launched 20 Oct 2018, 9 flybys, orbit insertion 21 Nov 2026, burn cut short by a software fault -> 75 h orbit vs 58 h planned;
    MPO and Mio separate 9 Dec 2026 (ESA "Latest updates: BepiColombo's arrival at Mercury"; The Register 24 Nov 2026).
  Venus: NASA: surface ~465 C, pressure ~92x Earth (~900 m under the sea); sulfuric acid clouds ~48-70 km; at ~50-55 km pressure ~1 bar and
    0-50 C (NASA HAVOC concept); cloud tops super-rotate ~360 km/h, circling the planet in ~4 days; day 243 Earth days > year 225; spins backwards,
    Sun rises in the west. Venera 13: landed 1 Mar 1982, 127 min of contact (design 32 min), 457 C, ~89 atm, first colour photos from Venus' surface.
    Terminal velocity near the surface (air ~65 kg/m3, g 8.87): ~5-6 m/s, about 20 km/h (our estimate, labelled).
  Mars: NASA: atmosphere ~1% of Earth's pressure, mostly CO2, avg ~-60 C. Terminal velocity scales with sqrt(g/rho): ~5x Earth's skydiver
    (~200 km/h) -> ~950 km/h (estimate, labelled). Perseverance entry ~20,000 km/h, "seven minutes of terror", 18 Feb 2021 (NASA/JPL).
    Armstrong limit 6.3 kPa vs Mars ~0.6 kPa: body fluids boil at body temperature; unconsciousness within ~15 s (NASA).
    Olympus Mons ~22 km high (~2.5x Everest), ~600 km wide. Valles Marineris ~4,000 km long. Blue sunsets (Curiosity, 2015).
    Planet-wide dust storm 2018 ended Opportunity. Sapphire Canyon sample from "Cheyava Falls": potential biosignature (Hurowitz et al., Nature,
    10 Sep 2025; NASA: non-biological explanations not ruled out).
  Sun: Parker Solar Probe: ~6.2 million km from the surface at ~687,000 km/h (NASA, 2024-25); heat shield up to ~1,377 C on the front,
    instruments ~30 C behind (NASA). To fall into the Sun you must cancel Earth's ~107,000 km/h (~30 km/s) sideways speed; leaving the Solar
    System from Earth's orbit needs only ~12 km/s extra (delta-v comparison; NASA/JPL & Parker used 7 Venus flybys). If Earth stopped in its
    orbit it would fall into the Sun in ~65 days. Surface ~5,500 C; corona 1-2+ million C (coronal heating problem, NASA). Impact at ~618 km/s
    (Sun's escape velocity). Granules ~1,000-1,500 km across (size of Texas, NSF Inouye). Core ~15 million C. Fuses ~600 million tonnes of H each
    second, ~4 million tonnes turned to energy. Light takes ~10,000 to ~170,000 years to reach the surface from the core (NASA).
"""
SEG = [
# ---------------- HOOK
dict(id="h1", shot="hook_fall", say="Last time, we fell into the giant planets. And there was no ground to stop us.", ttl="LAST TIME", sub="THERE WAS NO GROUND", ex=0.65, cfg=0.45),
dict(id="h2", shot="hook_ground", say="This time, there is.", ttl="THIS TIME", big="THERE IS", ex=0.8, cfg=0.35, pause=0.4),
dict(id="h3", shot="hook_venus", say="A planet hot enough to melt lead.", ttl="HOT ENOUGH", sub="TO MELT LEAD", ex=0.65),
dict(id="h4", shot="hook_mars", say="A planet where the water in your body would boil.", ttl="YOUR BODY", sub="WOULD BOIL", ex=0.7, cfg=0.4),
dict(id="h5", shot="hook_sun", say="And a star that you can't even fall into, no matter how hard you try.", ttl="A STAR YOU", big="CAN'T HIT", ex=0.7, cfg=0.4),
dict(id="h6", shot="lineup", say="Mercury. Venus. Mars. And the Sun. Let's fall into every one of them, and see which one is the worst.", ttl="PART 2", sub="MERCURY · VENUS · MARS · THE SUN", marks=["Mercury", "Venus", "Mars", "Sun"]),
# ---------------- 1 MERCURY
dict(id="m1", shot="mer_space", say="We start with Mercury, the closest planet to the Sun.", card=("1", "MERCURY", "NO AIR, NO MERCY")),
dict(id="m2", shot="mer_sun", say="From here, the Sun looks up to three times wider than it does from Earth, and blazes up to eleven times brighter.", ttl="3× WIDER SUN", sub="UP TO 11× BRIGHTER"),
dict(id="m2b", shot="mer_year", say="A year on Mercury is only eighty-eight days. It races around the Sun faster than any other planet.", ttl="1 YEAR", sub="= 88 EARTH DAYS"),
dict(id="m3", shot="mer_fall", say="And here's the first problem. Mercury has almost no air.", ttl="ALMOST", big="NO AIR"),
dict(id="m4", shot="mer_fall2", say="No air means no drag. Nothing slows you down. No parachute can save you.", ttl="NO DRAG", sub="NO PARACHUTE WORKS"),
dict(id="m5", shot="mer_fall3", say="Fall from high above, and you'd hit the ground at over fifteen thousand kilometres an hour.", ttl="IMPACT SPEED", spd=15300),
dict(id="m6", shot="mer_crater", say="That's how Mercury got its face. Billions of years of rocks, hitting it at full speed, with nothing to stop them.", ttl="A FACE OF CRATERS"),
dict(id="m6b", shot="mer_caloris", say="One impact left a crater fifteen hundred kilometres wide, called Caloris. The shockwave travelled through the planet, and scrambled the ground on the exact opposite side.", ttl="CALORIS", sub="≈ 1,550 km WIDE"),
dict(id="m6c", shot="mer_core", say="And Mercury is mostly metal. A giant iron core fills most of the planet. As it cools, the whole planet is shrinking, and its crust cracks into cliffs hundreds of kilometres long.", ttl="IT'S", big="SHRINKING"),
dict(id="m7", shot="mer_day", say="So let's say you land softly, with rockets. On the day side, the ground is four hundred thirty degrees. Hot enough to melt lead.", ttl="430°C", sub="LEAD MELTS AT 327°C"),
dict(id="m8", shot="mer_night", say="On the night side, it's minus one hundred eighty. Same planet. A six-hundred-degree difference.", ttl="−180°C", sub="SAME PLANET"),
dict(id="m9", shot="mer_term", say="But here's the crazy part. Mercury spins so slowly, one day there lasts a hundred seventy-six Earth days.", pill="THE CRAZY PART", ttl2="1 DAY = 176 EARTH DAYS"),
dict(id="m9b", shot="mer_term2", say="That's longer than its whole year. One day on Mercury lasts two Mercury years. And from some spots, the Sun rises, stops, goes backwards, and rises again.", ttl="1 DAY = 2 YEARS", sub="THE SUN CAN GO BACKWARDS"),
dict(id="m10", shot="mer_walk", say="At the equator, the sunrise creeps toward you at about three and a half kilometres an hour. That's walking speed.", ttl="SUNRISE AT", big="WALKING SPEED"),
dict(id="m11", shot="mer_walk2", say="So on Mercury, you could stay alive by walking. Forever. Just keep the Sun below the horizon, and stay in the twilight.", ttl="KEEP WALKING", sub="STAY IN THE TWILIGHT", ex=0.65),
dict(id="m12", shot="mer_ice", say="And somehow, the closest planet to the Sun has ice. Hidden in craters at the poles, where sunlight never reaches.", ttl="ICE", sub="ON THE PLANET CLOSEST TO THE SUN"),
dict(id="m13", shot="mer_bepi", say="Right now, a spacecraft called BepiColombo has just arrived, after eight years of braking against the Sun's pull.", ttl="BEPICOLOMBO", sub="ARRIVED NOV 2026"),
dict(id="m14", shot="mer_bepi2", say="A software glitch cut its arrival burn short. It made it anyway, into a wider orbit. And on December ninth, it splits into two spacecraft.", ttl="GLITCH", sub="75 h ORBIT INSTEAD OF 58 h"),
# ---------------- 2 VENUS
dict(id="v1", shot="ven_space", say="Next, Venus. Earth's twin, the same size, the same rocky inside.", card=("2", "VENUS", "EARTH'S EVIL TWIN")),
dict(id="v1b", shot="ven_bright", say="After the Moon, it's the brightest thing in our night sky. Wrapped in clouds that hide the surface completely.", ttl="BRIGHTEST", sub="AFTER THE MOON"),
dict(id="v2", shot="ven_space2", say="And it is the hottest planet in the solar system. Hotter than Mercury, even though it's twice as far from the Sun.", ttl="HOTTER THAN", big="MERCURY"),
dict(id="v3", shot="ven_entry", say="This time, the air catches you. You hit the top of a thick, poisonous atmosphere and start to slow down.", ttl="THE AIR", sub="CATCHES YOU"),
dict(id="v4", shot="ven_wind", say="Up here, the clouds race around the planet at three hundred sixty kilometres an hour, all the way around in just four days.", ttl="360 km/h", sub="CLOUD-TOP WINDS"),
dict(id="v5", shot="ven_sweet", say="And then, about fifty kilometres up, something strange. The pressure is just like Earth's. The temperature, like a warm day.", ttl="50 km UP", sub="EARTH-LIKE PRESSURE · 0–50°C"),
dict(id="v6", shot="ven_sweet2", say="It's the most Earth-like place we know of, outside Earth. NASA has even sketched out floating cities up here.", ttl="FLOATING", big="CITIES?"),
dict(id="v7", shot="ven_acid", say="There's just one catch. You're falling through clouds of sulfuric acid.", ttl="SULFURIC", big="ACID"),
dict(id="v8", shot="ven_deep", say="Below the clouds, it gets dark, orange, and hot. Very hot. The deeper you go, the thicker the air gets.", ttl="DEEPER", sub="DARKER · HOTTER · THICKER"),
dict(id="v9", shot="ven_deep2", say="By the end, it's so thick that you'd drift down at about twenty kilometres an hour, like sinking in water.", ttl="FALLING AT", spd=20, sub2="LIKE SINKING IN WATER"),
dict(id="v10", shot="ven_surface", say="You touch down gently. And you'd never feel it. The ground is four hundred sixty-five degrees.", ttl="465°C", sub="AS HOT AS A PIZZA OVEN"),
dict(id="v11", shot="ven_press", say="And the pressure is ninety-two times Earth's. Like being nine hundred metres under the ocean.", ttl="92× PRESSURE", sub="≈ 900 m UNDER THE SEA"),
dict(id="v11b", shot="ven_volc", say="All around you, volcanoes. Venus has more of them than any other planet. And in 2023, old radar images revealed one that had changed shape. Venus may still be erupting.", ttl="STILL", big="ERUPTING?"),
dict(id="v12", shot="ven_venera", say="In 1982, a Soviet lander called Venera thirteen made it down here. It was built to survive thirty-two minutes.", ttl="VENERA 13", sub="MARCH 1, 1982"),
dict(id="v13", shot="ven_venera2", say="It lasted a hundred twenty-seven, and sent back the first colour photos from the surface of another planet. Then Venus crushed and cooked it.", ttl="127", big="MINUTES"),
dict(id="v14", shot="ven_green", say="Why so hot? Its air is almost all carbon dioxide. Sunlight gets in, but the heat can't get out. A runaway greenhouse.", ttl="RUNAWAY", big="GREENHOUSE"),
dict(id="v14b", shot="ven_ocean", say="And here's the sad part. Some models suggest Venus may once have had shallow oceans, maybe for billions of years. It might have looked a lot like home.", ttl="IT MAY HAVE HAD", big="OCEANS"),
dict(id="v14c", shot="ven_ocean2", say="Then the heat won. The oceans boiled away. Venus is what happens when a planet's greenhouse runs out of control.", ttl="A", big="WARNING", ex=0.65),
dict(id="v15", shot="ven_back", say="And one more strange thing. Venus spins backwards, and so slowly that its day is longer than its year. The Sun rises in the west.", ttl="DAY > YEAR", sub="THE SUN RISES IN THE WEST"),
# ---------------- 3 MARS
dict(id="r1", shot="mar_space", say="Now, Mars. The planet we dream of living on.", card=("3", "MARS", "WHERE YOU BOIL")),
dict(id="r1b", shot="mar_space2", say="A day there is only thirty-seven minutes longer than ours. But Mars lost its magnetic shield, and the Sun stripped most of its air away.", ttl="IT LOST", sub="ITS SHIELD AND ITS AIR"),
dict(id="r2", shot="mar_entry", say="Mars has air, but barely. About one percent of Earth's.", ttl="1% OF EARTH'S", sub="AIR PRESSURE"),
dict(id="r3", shot="mar_fall", say="Enough to make you glow as you hit it. But not enough to slow you down properly.", ttl="ENOUGH TO", big="BURN"),
dict(id="r4", shot="mar_fall2", say="Even skydiving through it, you'd reach about nine hundred fifty kilometres an hour. As fast as a jet airliner.", ttl="SKYDIVING AT", spd=950),
dict(id="r5", shot="mar_rover", say="That's why landing here is so hard. NASA's Perseverance hit the air at twenty thousand kilometres an hour, and had seven minutes to stop.", ttl="7 MINUTES", sub="OF TERROR"),
dict(id="r6", shot="mar_rover2", say="A heat shield, a supersonic parachute, rockets, and a sky crane. All on autopilot, because Earth is too far away to help.", ttl="HEAT SHIELD", sub="PARACHUTE · ROCKETS · SKY CRANE"),
dict(id="r7", shot="mar_stand", say="But say you land, and take off your helmet. It's about minus sixty. But that's not what gets you.", ttl="−60°C", sub="NOT THE WORST PART"),
dict(id="r8", shot="mar_boil", say="The air is so thin, the water in your body starts to boil, at body temperature. Your saliva bubbles. Your eyes, your skin.", ttl="YOUR BODY", big="BOILS"),
dict(id="r9", shot="mar_boil2", say="In about fifteen seconds, you'd black out.", ttl="15 SECONDS", ex=0.7, cfg=0.4),
dict(id="r9b", shot="mar_jump", say="With a pressure suit, though, Mars is almost friendly. Gravity is just thirty-eight percent of Earth's. You could jump nearly three times higher.", ttl="38% GRAVITY", sub="JUMP ~3× HIGHER"),
dict(id="r10", shot="mar_olympus", say="And the view would be unreal. Olympus Mons, a volcano two and a half times taller than Everest.", ttl="OLYMPUS MONS", sub="≈ 22 km HIGH"),
dict(id="r11", shot="mar_valles", say="A canyon so long it would stretch across the United States.", ttl="VALLES MARINERIS", sub="≈ 4,000 km LONG"),
dict(id="r12", shot="mar_sunset", say="And at the end of the day, the sunset on Mars is blue.", ttl="A BLUE", big="SUNSET"),
dict(id="r13", shot="mar_storm", say="Sometimes, dust storms swallow the whole planet for months. One of them ended NASA's Opportunity rover in 2018.", ttl="PLANET-WIDE", big="DUST STORMS"),
dict(id="r13b", shot="mar_lake", say="But Mars wasn't always a desert. Perseverance landed in Jezero crater, an ancient lake, with a dried-up river delta still visible from orbit.", ttl="JEZERO CRATER", sub="AN ANCIENT LAKE"),
dict(id="r14", shot="mar_life", say="And in 2025, NASA announced that Perseverance found a rock with leopard-like spots. Possibly a sign of ancient life.", ttl="SIGNS OF", big="LIFE?"),
dict(id="r15", shot="mar_life2", say="It's not proof. There are other ways those spots can form. But it's the strongest hint we've ever found.", ttl="NOT PROOF", sub="THE STRONGEST HINT YET"),
# ---------------- 4 THE SUN
dict(id="s1", shot="sun_space", say="And finally, the big one. The Sun.", card=("4", "THE SUN", "YOU CAN'T EVEN HIT IT")),
dict(id="s1b", shot="sun_size", say="It holds ninety-nine point eight percent of all the mass in the solar system. About 1.3 million Earths could fit inside it.", ttl="1.3 MILLION", sub="EARTHS WOULD FIT INSIDE"),
dict(id="s1c", shot="sun_flare", say="And it's not calm. In 1859, a solar storm hit Earth so hard, telegraph wires sparked. In May 2024, a smaller one painted auroras over Florida and Mexico.", ttl="1859", sub="TELEGRAPH WIRES SPARKED"),
dict(id="s2", shot="sun_miss", say="Here's the twist. Falling into the Sun is incredibly hard.", ttl="THE TWIST", sub="FALLING IN IS HARD"),
dict(id="s3", shot="sun_miss2", say="Earth carries you sideways at a hundred seven thousand kilometres an hour. Let go, and you don't fall in. You just keep circling.", ttl="107,000 km/h", sub="SIDEWAYS"),
dict(id="s4", shot="sun_miss3", say="To hit the Sun, you'd have to cancel almost all of that speed. It's easier to leave the solar system completely.", ttl="EASIER TO", big="LEAVE"),
dict(id="s4b", shot="sun_miss4", say="That's why Parker Solar Probe had to swing past Venus seven times, just to shed enough speed to get close.", ttl="7 VENUS FLYBYS", sub="JUST TO GET CLOSE"),
dict(id="s5", shot="sun_stop", say="But imagine you could. You stop dead. Then you fall, slowly at first, for about two months.", ttl="2 MONTHS", sub="OF FALLING"),
dict(id="s6", shot="sun_parker", say="On the way, you pass the fastest human-made object ever. NASA's Parker Solar Probe, at six hundred eighty-seven thousand kilometres an hour.", ttl="PARKER SOLAR PROBE", spd=687000),
dict(id="s7", shot="sun_parker2", say="Its heat shield faces nearly fourteen hundred degrees. Behind it, the instruments stay at about thirty. Like room temperature.", ttl="1,377°C", sub="BEHIND THE SHIELD: ≈30°C"),
dict(id="s8", shot="sun_corona", say="Then you enter the corona, the Sun's outer atmosphere. It's over a million degrees. Far hotter than the surface below.", ttl="1,000,000°C+", sub="THE CORONA"),
dict(id="s9", shot="sun_corona2", say="Nobody fully knows why. It's one of the biggest mysteries about our own star.", ttl="NOBODY", big="KNOWS WHY"),
dict(id="s10", shot="sun_surface", say="By now, you'd be long gone. But your atoms keep falling, at over six hundred kilometres per second.", ttl="618 km/s", sub="IMPACT SPEED"),
dict(id="s11", shot="sun_granule", say="Into a boiling surface of cells, each one about the size of Texas.", ttl="CELLS THE SIZE", sub="OF TEXAS"),
dict(id="s11b", shot="sun_spots", say="Dark sunspots drift across it, some of them wider than the whole Earth, where tangled magnetic fields hold the heat down.", ttl="SUNSPOTS", sub="WIDER THAN EARTH"),
dict(id="s12", shot="sun_core", say="Deep in the core, it's fifteen million degrees. Every second, the Sun turns four million tonnes of itself into pure energy.", ttl="15 MILLION °C", sub="4 MILLION TONNES → ENERGY, EVERY SECOND"),
dict(id="s13", shot="sun_core2", say="And the light from that core takes tens of thousands of years to get out. The sunlight on your face today started its journey before the pyramids.", ttl="THE LIGHT ON YOUR FACE", sub="STARTED BEFORE THE PYRAMIDS", ex=0.65),
dict(id="s13b", shot="sun_future", say="But the Sun won't last forever. In about five billion years, it will swell into a red giant, and swallow Mercury and Venus. Maybe even Earth.", ttl="RED", big="GIANT"),
# ---------------- OUTRO
dict(id="o1", shot="lineup2", say="So, which one is the worst?", ttl="WHICH ONE", big="IS THE WORST?"),
dict(id="o2", shot="lineup_deaths", say="Mercury hits you at full speed. Venus cooks and crushes you. Mars makes you boil. And the Sun vaporises you, if you can even reach it.", marks=["Mercury", "Venus", "Mars", "Sun"]),
dict(id="o3", shot="verdict", say="For me, it's Venus. It lets you think you're safe, in those gentle clouds. And then it takes its time.", ttl="THE WORST", big="VENUS", ex=0.65),
dict(id="o4", shot="earth_end", say="Across two videos, we fell into eight worlds. Not one of them would let you breathe. There's only one place where you can stand outside, and look up at the sky.", ttl="ONLY ONE PLACE", sub="WHERE YOU CAN BREATHE", ex=0.7, cfg=0.4),
dict(id="o5", shot="earth_end2", say="This one.", ttl="THIS", big="ONE", ex=0.75, cfg=0.35, pause=0.5),
dict(id="o6", shot="bh_tease", say="Next time, we fall into something with no surface, no bottom, and no way back. A black hole. Subscribe, so you don't miss it.", ttl="NEXT", big="BLACK HOLE"),
]

# ---------------------------------------------------------------- build config (build_long.py)
PROJ_NAME = "hf_long3"; SCENE = "long3_rocky"
CHAPTERS = [("h1", None), ("m1", "MERCURY"), ("v1", "VENUS"), ("r1", "MARS"), ("s1", "THE SUN"), ("o1", None)]
PAY = {"h1": "h2", "m1": "m5", "v1": "v13", "r1": "r8", "s1": "s4", "o1": "o3"}
HIT = {"m1": "m5", "r1": "r3", "s1": "s10"}
REVEAL = "h2"
SPARK = ["m12", "v6", "r12", "s13", "o5"]
RUMB = [("v3", 0.3, 0.25), ("h1", 0.2, 0.16), ("s8", 0.2, 0.18)]
KEYW_EXTRA = """mercury venus mars sun boil boils burn melt melts crush crushed acid oceans lava ice life cooked vaporised
ground hotter hottest twist leave cities glitch volcanoes greenhouse warning blue sunset storms oven pyramids giant"""
NOTES = {"h1": "illustration", "h2": "illustration", "h3": "simulated view · Venera 13 lander model", "h4": "simulated view",
         "h6": "sizes not to scale", "m2": "simulated view from Mercury's surface", "m2b": "orbit sizes not to scale",
         "m3": "simulated view", "m4": "simulated view", "m5": "estimate: free fall from far away ≈ escape speed (4.25 km/s)",
         "m6": "illustration", "m6c": "cross-section illustration", "m7": "simulated view", "m8": "simulated view",
         "m10": "simulated view · twilight", "m11": "simulated view", "m12": "ice deposit positions illustrative",
         "m13": "BepiColombo model: illustration", "m14": "illustration · ESA/JAXA mission",
         "v1": "sizes to scale", "v3": "simulated view", "v4": "simulated view", "v5": "simulated view",
         "v6": "illustration · NASA HAVOC concept (2015)", "v7": "simulated view", "v8": "simulated view", "v9": "estimate: terminal speed near the surface",
         "v10": "simulated view", "v11": "simulated view", "v11b": "simulated view · Magellan + Venus Express hints of recent lava",
         "v12": "Venera 13 model: illustration", "v13": "illustration", "v14": "illustration",
         "v14b": "illustration · early-ocean Venus is a hypothesis", "v15": "illustration",
         "r1b": "illustration", "r3": "simulated view", "r4": "estimate: terminal speed in Mars's thin air",
         "r5": "entry capsule: illustration", "r6": "illustration", "r7": "simulated view", "r8": "simulated view", "r9": "simulated view",
         "r9b": "illustration", "r10": "illustration", "r11": "illustration", "r12": "simulated view · Mars sunsets look blue (NASA rover images)",
         "r13": "illustration", "r13b": "illustration", "r14": "illustration · rock shape is not to scale", "r15": "NASA, Sept 2025",
         "s1b": "Earth to scale with the Sun", "s1c": "illustration", "s2": "orbit sizes not to scale", "s3": "illustration",
         "s4": "illustration", "s4b": "Parker Solar Probe orbits: schematic", "s5": "estimate: free fall from 1 AU ≈ 64.5 days",
         "s6": "Parker Solar Probe model: illustration", "s7": "illustration", "s8": "simulated view", "s9": "simulated view",
         "s10": "estimate: escape speed at the surface ≈ 618 km/s", "s11": "simulated granulation", "s11b": "spot size illustrative · Earth to scale",
         "s12": "cross-section illustration", "s13": "photon path: illustration", "s13b": "illustration · sizes not to scale",
         "o2": "sizes not to scale", "o6": "illustration"}
