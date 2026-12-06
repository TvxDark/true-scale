"""Long video #4: What if you fell into a black hole?  (16:9, ~8.5 min)
Each segment = one shot. say = narration, shot = scene type in scenes3d/long4_blackhole.js, ttl / big / sub = titles, card = chapter card.
Sources (fact-check):
  Schwarzschild radius r = 2GM/c^2: Sun ~2.95 km (6 km across), Earth ~8.9 mm (a marble). Light cannot escape from inside.
  Stellar black holes form when the core of a star above ~20-25 solar masses collapses (NASA).
  Gaia BH1: ~10 solar masses, ~1,560 light-years, closest known (Gaia DR3, El-Badry et al. 2023). Gaia BH3: ~33 solar masses, ~1,926 ly (ESA, Apr 2024).
  Sagittarius A*: ~4.3 million suns, ~27,000 light-years; EHT image released 12 May 2022. Horizon radius ~12.7 million km (~18 Sun radii).
  M87*: ~6.5 billion suns, ~55 million light-years; first image of a black hole, EHT, 10 Apr 2019. Nov 2026: CSIRO's GenDIReCT re-imaging of the
    EHT data finds an almost identical ring (CSIRO news, 12 Nov 2026).
  TON 618: ~66 billion suns (Shemmer et al. 2004; Guinness); a later estimate ~40.7 billion (Ge et al. 2019). r_s(66e9) ~ 1.95e11 km ~ 1,300 AU
    ~ 40x Neptune's distance from the Sun; light needs ~7.5 days to cross its horizon radius... (1,300 AU / 173 AU per day ~ 7.5 days).
  Tidal forces ~ M / r^3: near a ~10-solar-mass black hole you are stretched apart ("spaghettified", term popularised by Hawking's
    A Brief History of Time) hundreds of km outside the horizon; at a supermassive black hole the tide at the horizon is gentle (r^3 ~ M^3).
  Photon sphere at 1.5 r_s: light can orbit the hole; in principle you could see the back of your own head (illustration).
  Time dilation: a distant observer sees an infalling clock slow and the image redden and fade; the faller crosses the horizon in finite proper
    time and notices nothing special locally. Inside, the singularity lies in the future: every path leads to it.
  From the horizon of Sgr A* to the centre: at most ~ pi*G*M/c^3 ~ 1 minute of proper time (for 4.3e6 suns: ~66 s max). For TON 618 ~ 11 days... (pi GM/c^3 = 15.5 us per solar mass -> 66e9 -> ~1.0e6 s ~ 12 days). We say "about a minute" and "more than a week".
  Hawking radiation (Hawking 1974): a black hole of the Sun's mass would take ~10^67 years to evaporate; the largest ~10^100 years.
  Quasars: TON 618 is a quasar, its disc outshining its whole galaxy. Most distant quasar reported Nov 2026: ~630 million years after the Big Bang
    (phys.org, Nov 2026). Gas in the accretion disc heats to millions of degrees and glows in X-rays.
"""
SEG = [
# ---------------- HOOK
dict(id="h1", shot="hook_stars", say="Every star you've ever seen will one day go dark.", ttl="EVERY STAR", sub="WILL GO DARK", ex=0.7, cfg=0.4),
dict(id="h2", shot="hook_reveal", say="But some of them leave something behind. Something even light can't escape.", ttl="EVEN LIGHT", big="CAN'T ESCAPE", ex=0.75, cfg=0.4),
dict(id="h3", shot="hook_fall", say="And today, we're going to fall into one.", ttl="WE'RE FALLING", big="IN", ex=0.75, cfg=0.35, pause=0.4),
dict(id="h4", shot="hook_spag", say="Into a small one, where you'd be stretched like spaghetti.", ttl="STRETCHED", sub="LIKE SPAGHETTI"),
dict(id="h5", shot="hook_ton", say="And into the biggest one we know, so huge you might not even notice when you cross the point of no return.", ttl="THE POINT OF", big="NO RETURN"),
dict(id="h6", shot="hook_push", say="What would you see? What would happen to time? And is there anything at the bottom? Let's find out.", ttl="WHAT IF YOU FELL INTO", big="A BLACK HOLE?"),
# ---------------- 1 WHAT IS IT
dict(id="w1", shot="star_big", say="It starts with a giant star, twenty times heavier than the Sun or more.", card=("1", "THE BIRTH", "HOW A STAR DIES")),
dict(id="w1b", shot="history", say="The idea is older than you'd think. In 1783, an English clergyman named John Michell imagined dark stars, so heavy that light couldn't leave them.", ttl="1783", sub="\"DARK STARS\""),
dict(id="w1c", shot="history2", say="Then in 1916, a German physicist named Karl Schwarzschild, while serving in the First World War, solved Einstein's new equations and found the edge of one.", ttl="1916", sub="KARL SCHWARZSCHILD"),
dict(id="w2", shot="star_burn", say="For millions of years, it fights its own gravity, pushing outward with the heat of the fusion in its core.", ttl="GRAVITY", sub="VS. FUSION"),
dict(id="w3", shot="star_collapse", say="Then the fuel runs out. And in less than a second, the core collapses.", ttl="LESS THAN", big="A SECOND"),
dict(id="w4", shot="star_nova", say="The outer layers explode as a supernova, shining brighter than a whole galaxy.", ttl="SUPERNOVA"),
dict(id="w4b", shot="neutron", say="If the core is a bit lighter, it stops as a neutron star. A teaspoon of it would weigh about a billion tonnes. But if it's heavy enough, nothing can stop it.", ttl="1 TEASPOON", sub="≈ 1 BILLION TONNES"),
dict(id="w5", shot="star_bh", say="And what's left of the core keeps shrinking, into a point. A black hole.", ttl="WHAT'S LEFT", big="A BLACK HOLE"),
dict(id="w6", shot="squeeze_sun", say="To turn the Sun into a black hole, you'd have to crush it down to just six kilometres across.", ttl="THE SUN", sub="CRUSHED TO 6 km"),
dict(id="w7", shot="squeeze_earth", say="To do it to Earth, you'd have to squeeze the whole planet into something the size of a marble.", ttl="EARTH", big="A MARBLE"),
dict(id="w7b", shot="escape", say="Here's another way to see it. To escape Earth, a rocket needs about eleven kilometres per second. To escape from the edge of a black hole, you'd need the speed of light.", ttl="ESCAPE SPEED", sub="EARTH: 11 km/s · BLACK HOLE: LIGHT"),
dict(id="w8", shot="horizon", say="Around it is a boundary called the event horizon. Cross it, and nothing gets back out. Not even light.", ttl="THE EVENT", big="HORIZON"),
dict(id="w9", shot="horizon2", say="That's why it looks black. It's not a hole in space. It's a place where all paths lead inward.", ttl="ALL PATHS", sub="LEAD INWARD"),
dict(id="w9b", shot="sun_bh", say="And here's a surprise. If the Sun turned into a black hole right now, Earth would keep orbiting exactly as before. Same pull, same path.", ttl="EARTH KEEPS", big="ORBITING"),
dict(id="w9c", shot="sun_bh2", say="We'd just lose the light. Eight minutes later, the sky would go dark, and Earth would slowly freeze.", ttl="8 MINUTES", sub="THEN DARKNESS", ex=0.65),
dict(id="w9d", shot="sun_bh3", say="Black holes don't suck things in like a vacuum cleaner. You have to fall in, just like you'd have to fall into a star.", ttl="NOT A", big="VACUUM CLEANER"),
# ---------------- 2 THE REAL ONES
dict(id="r1", shot="gaia", say="So where are they? The closest one we know is called Gaia BH1, about fifteen hundred light-years away.", card=("2", "THE REAL ONES", "CLOSER THAN YOU THINK")),
dict(id="r2", shot="gaia2", say="We can't see it. We only know it's there because a Sun-like star is circling around nothing.", ttl="A STAR", big="CIRCLING NOTHING"),
dict(id="r2b", shot="rogue", say="And it's not alone. There may be a hundred million black holes drifting through our galaxy. In 2022, astronomers found the first lone one, wandering through space, by the way it bent starlight.", ttl="100 MILLION", sub="IN OUR GALAXY (ESTIMATE)"),
dict(id="r2c", shot="cygnus", say="The first black hole ever identified, Cygnus X-1, is eating a giant companion star. Stephen Hawking once bet it wasn't a black hole. He lost.", ttl="CYGNUS X-1", sub="HAWKING LOST THE BET"),
dict(id="r3", shot="sgr", say="In the middle of our galaxy sits a much bigger one. Sagittarius A star. Four million times the mass of the Sun.", ttl="SAGITTARIUS A*", sub="4.3 MILLION SUNS"),
dict(id="r3b", shot="sgr_stars", say="How do we know it's there? Stars near the centre whip around it. One, called S2, swings past at almost eight thousand kilometres per second, around something we can't see.", ttl="S2", spd=27500000, sub2="AROUND SOMETHING INVISIBLE"),
dict(id="r3c", shot="sgr_stars2", say="Tracking those stars for decades won the 2020 Nobel Prize in Physics.", ttl="NOBEL PRIZE", sub="PHYSICS · 2020"),
dict(id="r3d", shot="sgr_flare", say="Right now, it's quiet. It barely eats. But in 2019, it suddenly flared to seventy-five times its normal brightness for a few hours. Something got too close.", ttl="75× BRIGHTER", sub="2019 · SOMETHING GOT TOO CLOSE"),
dict(id="r4", shot="sgr2", say="In 2022, we saw its shadow for the first time. A ring of glowing gas around a dark centre.", ttl="FIRST IMAGE", sub="MAY 2022 · EVENT HORIZON TELESCOPE"),
dict(id="r5", shot="m87", say="Three years earlier, the same telescope, made of radio dishes across the whole Earth, photographed this one. Em eighty-seven.", ttl="M87*", sub="6.5 BILLION SUNS"),
dict(id="r5b", shot="m87c", say="The data was so huge that it couldn't be sent over the internet. They flew hard drives, about half a tonne of them, to put the picture together.", ttl="HALF A TONNE", sub="OF HARD DRIVES"),
dict(id="r6", shot="m87b", say="And just last month, a team in Australia used a new method on the same data, and got almost the exact same ring.", ttl="CONFIRMED", sub="CSIRO · NOV 2026"),
dict(id="r6b", shot="ligo", say="And in 2015, we didn't just see black holes. We heard them. Two of them, crashing together one point three billion light-years away.", ttl="WE HEARD", big="THEM"),
dict(id="r6c", shot="ligo2", say="In a fraction of a second, they turned three times the mass of the Sun into ripples in space itself. By the time those ripples reached Earth, they stretched our detectors by less than the width of a proton.", ttl="3 SUNS", sub="TURNED INTO RIPPLES IN SPACE"),
dict(id="r6d", shot="ligo3", say="Since then, we've heard hundreds of these collisions. The biggest so far, announced in 2025, made a black hole about two hundred twenty-five times the mass of the Sun.", ttl="225 SUNS", sub="THE BIGGEST COLLISION YET"),
dict(id="r7", shot="ton", say="But the monster is TON six eighteen. One of the biggest black holes ever found.", ttl="TON 618", big="THE MONSTER"),
dict(id="r8", shot="ton2", say="Some estimates put it at sixty-six billion times the mass of the Sun.", ttl="66 BILLION", sub="SUNS"),
dict(id="r9", shot="ton3", say="If that's right, its event horizon is about forty times wider than the orbit of Neptune. Our whole solar system would be a speck inside it.", ttl="40× WIDER THAN", big="NEPTUNE'S ORBIT"),
dict(id="r10", shot="ton4", say="And the gas falling into it glows so brightly, it outshines its entire galaxy.", ttl="OUTSHINES", sub="ITS ENTIRE GALAXY"),
dict(id="r10b", shot="ton5", say="And its light is ancient. It left TON six eighteen about eleven billion years ago, long before the Earth even existed.", ttl="11 BILLION", sub="YEARS AGO"),
dict(id="r10c", shot="quasar_far", say="And last month, astronomers reported the most distant quasar yet, already shining just six hundred thirty million years after the Big Bang. How did they grow so big, so fast? Nobody knows.", ttl="630 MILLION YEARS", sub="AFTER THE BIG BANG"),
# ---------------- 3 FALL INTO A SMALL ONE
dict(id="f1", shot="small_app", say="So let's fall. First, into a small one. Ten times the mass of the Sun, and only sixty kilometres across.", card=("3", "THE SMALL ONE", "SPAGHETTI")),
dict(id="f2", shot="small_lens", say="As you get close, space starts to bend. The stars behind it smear into rings.", ttl="SPACE", big="BENDS"),
dict(id="f3", shot="small_tide", say="And your feet are closer than your head. So gravity pulls your feet harder.", ttl="FEET PULLED", sub="HARDER THAN YOUR HEAD"),
dict(id="f4", shot="small_tide2", say="Far away, that difference is tiny. But near a small black hole, it becomes violent.", ttl="TINY", sub="THEN VIOLENT"),
dict(id="f5", shot="spag", say="You get stretched, head to toe, and squeezed from the sides. Into a long, thin stream of atoms.", ttl="SPAGHETTI", big="FICATION"),
dict(id="f6", shot="spag2", say="Scientists actually call it spaghettification. And it happens hundreds of kilometres before you even reach the horizon.", ttl="BEFORE", sub="YOU EVEN REACH THE HORIZON"),
dict(id="f7", shot="spag3", say="You never get to see the inside. The small one kills you on the way in.", ttl="IT KILLS YOU", big="ON THE WAY IN", ex=0.7, cfg=0.4),
# ---------------- 4 FALL INTO A GIANT
dict(id="g1", shot="big_app", say="So let's try again. This time, a giant. Like the one at the centre of our galaxy.", card=("4", "THE GIANT", "THE POINT OF NO RETURN")),
dict(id="g1b", shot="big_app2", say="Its shadow looks bigger than it really is. Gravity bends light around it, so the dark patch appears about two and a half times wider than the horizon.", ttl="2.6×", sub="BIGGER THAN IT REALLY IS"),
dict(id="g2", shot="big_disk", say="Around it spins a disc of gas, heated to millions of degrees by friction, glowing in X-rays.", ttl="MILLIONS", sub="OF DEGREES"),
dict(id="g3", shot="big_disk2", say="Gravity bends its light, so you see the far side of the disc too, wrapped over the top and under the bottom.", ttl="LIGHT", big="BENT"),
dict(id="g3b", shot="big_disk3", say="One side of the disc shines brighter than the other. That's the gas rushing toward you, at a good fraction of the speed of light.", ttl="ONE SIDE", sub="RUSHES TOWARD YOU"),
dict(id="g3c", shot="big_spin", say="And most black holes spin. So fast, they drag space itself around with them, like a whirlpool.", ttl="SPACE", big="SPINS TOO"),
dict(id="g4", shot="big_ring", say="Closer still, there's a place where light itself goes into orbit. If you stopped here and looked sideways, you could see the back of your own head.", ttl="THE BACK OF", big="YOUR HEAD"),
dict(id="g5", shot="big_time", say="Now, something strange happens with time. To a friend watching from far away, your clock slows down.", ttl="TIME", big="SLOWS"),
dict(id="g5b", shot="big_time3", say="If you could hover just above the horizon with an impossibly powerful rocket, an hour for you could be years for everyone back home.", ttl="1 HOUR", sub="= YEARS BACK HOME"),
dict(id="g6", shot="big_time2", say="They see you slow, and redden, and fade. They never actually see you cross the horizon. You just freeze, and disappear.", ttl="YOU FREEZE", sub="AND FADE AWAY", ex=0.65),
dict(id="g7", shot="big_cross", say="But for you? You fall right through. Because this black hole is so big, the stretch is gentle. You feel nothing.", ttl="YOU FEEL", big="NOTHING"),
dict(id="g8", shot="big_cross2", say="No wall. No flash. No sign. You've just crossed the point of no return, and you can't even tell.", ttl="NO WALL", sub="NO SIGN"),
dict(id="g8b", shot="look_back", say="Look back, and the whole universe you came from squeezes into a shrinking circle of light behind you.", ttl="THE UNIVERSE", sub="SHRINKS BEHIND YOU", ex=0.65),
dict(id="g9", shot="inside", say="And inside, space and time trade places. The centre isn't a place in front of you anymore. It's in your future. Like tomorrow.", ttl="THE CENTRE IS", big="YOUR FUTURE"),
dict(id="g9b", shot="inside_sky", say="You can still see out. Light from the universe keeps falling in behind you. But nothing you do, no message, no light, can ever get back.", ttl="YOU CAN SEE OUT", sub="NOTHING GETS BACK"),
dict(id="g10", shot="inside2", say="You can't turn around, just like you can't go back to yesterday. Every direction leads inward.", ttl="NO WAY", big="BACK"),
dict(id="g11", shot="inside3", say="For the one in our galaxy, you'd have about a minute left. For TON six eighteen, more than a week. Falling, through the dark.", ttl="≈ 1 MINUTE", sub="TON 618: MORE THAN A WEEK"),
dict(id="g12", shot="single", say="And at the very centre? Our physics breaks down. Nobody knows what's really there.", ttl="NOBODY", big="KNOWS"),
dict(id="g12b", shot="wormhole", say="Could it lead somewhere else? On paper, Einstein's equations allow tunnels through space, called wormholes. But nothing says a real black hole is one.", ttl="A", big="WORMHOLE?"),
dict(id="g12c", shot="paradox", say="And what happens to everything that falls in? Is it destroyed forever? Physicists have argued about that question for fifty years, and they still don't agree.", ttl="50 YEARS", sub="OF ARGUING"),
# ---------------- OUTRO
dict(id="o1", shot="evap", say="But here's the most beautiful part. Black holes aren't forever.", ttl="NOT", big="FOREVER"),
dict(id="o1b", shot="eras", say="Right now, the universe is full of shining stars. But in about a hundred trillion years, the last ones will burn out.", ttl="100 TRILLION", sub="YEARS FROM NOW"),
dict(id="o2", shot="evap2", say="Stephen Hawking showed they slowly leak energy, and shrink. So slowly, a black hole like the Sun would take ten to the sixty-seven years.", ttl="HAWKING", sub="10⁶⁷ YEARS"),
dict(id="o3", shot="evap3", say="Long after the last star dies, black holes will be the last things left, glowing faintly in the dark. And then, one by one, they'll go out too.", ttl="THE LAST", big="LIGHTS", ex=0.7, cfg=0.4),
dict(id="o3b", shot="family", say="And here's something to think about. The iron in your blood, the calcium in your bones, were made inside stars that exploded. Some of those stars left black holes behind.", ttl="YOU'RE MADE", big="OF STARS", ex=0.65),
dict(id="o3c", shot="family2", say="So in a way, the black holes out there are family. Born from the same stars that made you.", ttl="THEY'RE", big="FAMILY", ex=0.7, cfg=0.4),
dict(id="o4", shot="end_q", say="So, which one would you fall into? The small one, or the giant? Tell me in the comments.", ttl="SMALL OR", big="GIANT?"),
dict(id="o5", shot="end_sub", say="And if you want to see what else is out there, subscribe. There's a lot more to fall into.", ttl="SUBSCRIBE", sub="THERE'S MORE TO FALL INTO"),
]

# ---------------------------------------------------------------- build config (build_long.py)
PROJ_NAME = "hf_long4"; SCENE = "long4_blackhole"
CHAPTERS = [("h1", None), ("w1", "THE BIRTH"), ("r1", "THE REAL ONES"), ("f1", "THE SMALL ONE"), ("g1", "THE GIANT"), ("o1", None)]
PAY = {"h1": "h2", "w1": "w5", "r1": "r7", "f1": "f5", "g1": "g8", "o1": "o3"}
HIT = {"w1": "w4", "r1": "r6c", "g1": "g7"}
REVEAL = "h2"
CALM = True  # user found flashes/shakes dizzying
SPARK = ["w9b", "r4", "r5", "g4", "o3b", "o3c"]
RUMB = [("h3", 0.2, 0.2), ("f2", 0.3, 0.2), ("g9", 0.2, 0.2)]
KEYW_EXTRA = """black hole holes light dark darkness horizon spaghetti spaghettification stretched gravity time freeze nothing
supernova neutron sagittarius ton monster billion trillion galaxy einstein hawking wormhole forever stars family giant small"""
NOTES = {"h1": "illustration", "h2": "ray-traced simulation (Schwarzschild)", "h3": "ray-traced simulation", "h4": "illustration",
         "h5": "ray-traced simulation · figure not to scale", "h6": "ray-traced simulation",
         "w1": "illustration", "w1b": "illustration", "w1c": "illustration", "w2": "illustration", "w3": "illustration", "w4": "illustration",
         "w4b": "illustration", "w5": "ray-traced simulation", "w6": "Schwarzschild radius of the Sun ≈ 3 km", "w7": "Schwarzschild radius of Earth ≈ 9 mm",
         "w7b": "illustration", "w8": "ray-traced simulation", "w9": "light paths computed with the photon orbit equation", "w9b": "orbit schematic",
         "w9c": "sunlight takes ≈ 8 min 20 s to reach Earth", "w9d": "schematic",
         "r1": "illustration", "r2": "Gaia BH1: El-Badry et al. 2023 · illustration", "r2b": "ray-traced simulation · estimate from population models",
         "r2c": "illustration", "r3": "Milky Way illustration", "r3b": "orbits schematic · S2 periapsis speed ≈ 7,650 km/s",
         "r3c": "orbits schematic", "r3d": "ray-traced simulation · flare reported 2019 (Do et al.)",
         "r4": "our simulation, not the EHT image", "r5": "our simulation, not the EHT image", "r5b": "EHT sites approximate",
         "r6": "our simulation, not the EHT image", "r6b": "illustration", "r6c": "illustration · GW150914", "r6d": "illustration",
         "r7": "ray-traced simulation", "r8": "mass estimates for TON 618 vary", "r9": "horizon and orbit sizes to scale (66 billion suns)",
         "r10": "illustration", "r10b": "illustration", "r10c": "illustration",
         "f1": "ray-traced simulation · figure not to scale", "f2": "ray-traced simulation", "f3": "illustration", "f4": "illustration",
         "f5": "ray-traced simulation · illustration", "f6": "illustration", "f7": "ray-traced simulation",
         "g1": "ray-traced simulation", "g1b": "shadow radius ≈ 2.6 × Schwarzschild radius", "g2": "ray-traced simulation · disc not to scale",
         "g3": "ray-traced simulation", "g3b": "ray-traced simulation with Doppler beaming", "g3c": "illustration (no frame-dragging in this simulation)",
         "g4": "ray-traced simulation from the photon sphere", "g5": "clocks illustrative", "g5b": "illustrative numbers",
         "g6": "illustration", "g7": "ray-traced simulation", "g8": "ray-traced simulation", "g8b": "illustration",
         "g9": "illustration", "g9b": "illustration", "g10": "illustration", "g11": "estimates for a free fall from the horizon",
         "g12": "illustration", "g12b": "illustration · hypothetical", "g12c": "illustration",
         "o1": "ray-traced simulation", "o1b": "illustration", "o2": "Hawking radiation · illustration", "o3": "illustration",
         "o3b": "illustration", "o3c": "illustration", "o4": "illustration", "o5": "ray-traced simulation"}
